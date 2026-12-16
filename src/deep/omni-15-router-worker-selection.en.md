## Step 1 · One URL does not make workers interchangeable

**One sentence.** Two workers can share one router URL while only one accepts the request's input form.

### On the stage

- A `worker` is one Omni server the router can call. The `router` owns the shared URL and chooses a worker for each request.
- The request names model M and carries one image. Worker A accepts only text, so it cannot take this request. Worker B accepts image input and can take it.
- Both workers begin as candidates. The image check removes A and leaves one candidate. It then confirms B before the blue dispatch path appears. The dashed path to A is not a dispatch.
- The counts are two configured workers, one image request and one remaining compatible worker. They are constructed, not a benchmark.
- A separate final set of worker capabilities keeps the same POST but makes B text-only too. Both workers are removed, leaving `0 compatible`. The client receives `422`, error type `invalid_request_error`, code `no_compatible_worker`.
- An `AdmissionLease` is a router-capacity slot acquired before worker selection. The failed selection drops it, shown as `1 → 0`. No worker is selected, so worker `active` stays `0 → 0` rather than increasing.

### What compatibility means here

A `service profile` is a worker's advertised combination of request capabilities. Compatibility starts with that configured combination, not the worker's current speed. Later steps add health and active-request counts. A worker that is fast but cannot accept the input form is still not a candidate.

The router checks profiles before health. Zero matching profiles returns `NoEligibleProfile`, which the relay maps to `NoCompatibleWorker`; the HTTP response is `422 invalid_request_error` with code `no_compatible_worker`. This differs from having compatible profiles with no healthy worker in Step 4.

The request acquires its global and service-class `AdmissionLease` before dispatch. Returning the dispatch error drops that lease and releases both permits. `RequestLease` is created only after a worker is selected, so this failure never increments worker active load.

The router's typed-image integration test uses the same boundary: the image request reaches only the worker whose profile supports typed image input.

### Next

The router needs request facts before it can filter profiles. The next step shows when it can reuse a known contract and when it must classify the body.

Sources: <code>sglang_omni_router/<wbr>tests/<wbr>chat_http.rs:1075-1098</code>; <code>sglang_omni_router/<wbr>src/<wbr>worker_pool/<wbr>mod.rs:338-373,544-578</code>; <code>sglang_omni_router/<wbr>src/<wbr>worker_pool/<wbr>admission.rs:49-88</code>; <code>sglang_omni_router/<wbr>src/<wbr>http_relay/<wbr>mod.rs:392-397</code>; <code>sglang_omni_router/<wbr>src/<wbr>error.rs:191-196</code>.

## Step 2 · Learn routing facts before selection

**One sentence.** Homogeneous workers can share a direct routing contract; heterogeneous workers need the router to classify each request body first.

### On the stage

- `Classify` means reading the body for routing facts: model, content forms, input and output modalities, response format and stream mode. It does not mean full application validation.
- The direct panel requires one concrete default model and equivalent generation profiles across the worker group. A `generation profile` is a supported combination of request abilities. The router already knows that every eligible worker accepts the same requests, so it selects and then streams the body.
- The classified panel has different worker contracts. The router reads the body once, finishes classification, selects a worker, then forwards the original bytes.
- Both paths choose only after their routing facts are settled. The classified path does not hold an upstream connection while it classifies.

### Why two paths exist

Body classification has a memory and CPU cost. A homogeneous cohort can prove at startup that request content cannot change its compatible worker set, so it avoids that per-request work. Worker count alone does not decide the path.

The direct path does not skip compatibility or health. It reuses a proven shared contract, then applies the same health checks, selection policy and worker-load accounting.

### Next

The classified facts must match one worker profile. The next step shows why a worker cannot combine pieces from different profile rows.

Sources: `sglang_omni_router/src/http_generation/mod.rs:82-153`; `sglang_omni_router/src/http_generation/classify.rs:48-120`; `sglang_omni_router/src/worker_pool/mod.rs:804-840`.

## Step 3 · Require one complete profile row

**One sentence.** A worker is compatible only when one profile row satisfies every routing fact in the request.

### On the stage

- A `profile row` is one supported combination of model, modalities, response format and stream mode. It is not a menu from which the router may choose separate cells.
- The request needs model M, image input, WAV output and streaming. Model N is a different model.
- A's first row has M but accepts text and does not stream. A's second row has the requested media and stream mode but uses N. Neither row matches, so A has $0+0=0$ matching rows.
- B's single row contains all four facts, so B has one matching row. Extra capabilities on that row would also be allowed; missing required capabilities would not.

### The numbers on the stage

| Worker | Row 1 | Row 2 | Matching rows |
|---|---|---|---:|
| A | Misses input, output and stream facts | Misses model M | $0+0=0$ |
| B | Matches every fact | Not needed | $1$ |

The router uses an any-row check: one complete matching row is enough. It never takes a union across rows, because the worker did not advertise that combined execution path.

### Next

A compatible profile is static configuration. The next step adds the changing health signal that can temporarily remove a compatible worker.

Sources: `sglang_omni_router/src/worker_pool/profile.rs:754-904,1129-1131,1311-1334`.

## Step 4 · Filter by health

**One sentence.** A compatible worker enters selection only after enough consecutive successful health probes.

### On the stage

- A `health probe` is an HTTP GET to the worker's configured health URL. Any 2xx status, meaning every HTTP status from 200 through 299, counts as success. Another status or a timeout counts as failure. A timeout means the worker has not replied by the probe deadline.
- Every worker starts `UNKNOWN`, which is not selectable. The left panel reaches `HEALTHY` after two consecutive 200 responses. The right panel reaches `UNHEALTHY` after three consecutive failures.
- Only `HEALTHY` enters selection. `UNKNOWN` and `UNHEALTHY` are both excluded.
- Two successes and three failures are shipped defaults, not fixed protocol rules. Operators can configure both thresholds.
- A separate final run keeps Step 1's image POST and compatible profiles, but has `0 healthy` workers. The client receives `503`, error type `server_error`, code `router_unavailable`.
- As in Step 1, the acquired `AdmissionLease` is dropped and shown as `1 → 0`. No worker is selected, so worker `active` stays `0 → 0`.

### Probe rules behind the stage · not drawn

This implementation view adds both streak columns, their reset rules and transport errors. The stage shows only the current streak in each panel and does not draw a transport error. A transport error also counts as a failed probe.

| Probe result | Success streak | Failure streak | State |
|---|---:|---:|---|
| Start | 0 | 0 | UNKNOWN |
| 200 | 1 | 0 | UNKNOWN |
| 200 | 2 | 0 | HEALTHY |
| 503 after a separate start | 0 | 1 | UNKNOWN |
| Timeout | 0 | 2 | UNKNOWN |
| 503 | 0 | 3 | UNHEALTHY |

A success resets the failure streak to zero. A failure resets the success streak to zero. After a worker becomes unhealthy, one success leaves it unhealthy until the success threshold is reached. After it becomes healthy, one failure leaves it healthy until the failure threshold is reached.

Application responses do not directly set these states. A transport or protocol failure can request an immediate probe, but the ordinary probe thresholds decide health.

Profile filtering runs before health filtering. The separate run has matching profiles but no healthy worker, so dispatch returns `Unavailable`, mapped to `RouterUnavailable`. The HTTP response is `503 server_error` with code `router_unavailable`. If no profile matched, Step 1's `422` would win before this health check.

The already-acquired `AdmissionLease` is dropped with this error, releasing its global and service-class permits. No `RequestLease` or worker-load guard is created, so active load does not increase.

### Next

The remaining workers are compatible and healthy. The next step uses round robin to rotate through them without comparing active-request counts.

Sources: <code>sglang_omni_router/<wbr>src/<wbr>worker_pool/<wbr>health.rs:10-17,211-308</code>; <code>sglang_omni_router/<wbr>src/<wbr>worker_pool/<wbr>mod.rs:124-126,544-578</code>; <code>sglang_omni_router/<wbr>src/<wbr>worker_pool/<wbr>admission.rs:49-88</code>; <code>sglang_omni_router/<wbr>src/<wbr>config.rs:290-325</code>; <code>sglang_omni_router/<wbr>src/<wbr>http_relay/<wbr>mod.rs:188-226,392-397</code>; <code>sglang_omni_router/<wbr>src/<wbr>error.rs:191-196</code>.

## Step 5 · Rotate with round robin

**One sentence.** Round robin selects the first eligible worker in one shared recency list and moves that worker to the back.

### On the stage

- A, B and C are compatible and healthy. The first three rows show the recency list before and after each selection: $[A,B,C]\rightarrow[B,C,A]\rightarrow[C,A,B]\rightarrow[A,B,C]$.
- The selected worker moves behind every other worker, including workers that are not eligible for the current request. The others keep their relative order.
- Six requests select A, B, C, A, B and C. None of the six has finished in this constructed example, proving that unfinished requests do not change round-robin turns.

### The sequence on the stage

$$\text{selections}=(A,B,C,A,B,C)$$

There is one recency list for the whole worker pool, not an independent cursor for each request type. A sparse set of eligible workers uses the same list, and skipped workers keep their relative order. If a scan finds no eligible worker, it returns no selection and does not rotate the list.

Round robin is the default routing policy. It rotates only among compatible healthy workers after the filters from Steps 3 and 4.

### Next

Rotation can send work to a worker with more active requests. The next policy, least requests, compares those counts and rotates only through workers tied at the minimum.

Sources: `sglang_omni_router/src/worker_pool/selection.rs:14-23,49-60`; `sglang_omni_router/src/worker_pool/mod.rs:1263-1356`; `sglang_omni_router/src/config.rs:262-276`.

## Step 6 · Choose the least active work

**One sentence.** Least requests compares active counts, and its selector lock lets one concurrent chooser read and update those counts before another chooser enters.

### On the stage

- `Active requests` are selected responses that have not finished. These are the router's held admission credits, not GPU utilization or the worker's internal queue.
- This is a fresh example with initial recency (the turn order) $[A,B,C]$, not a continuation of Step 5. R1 and R2 arrive together. The `worker pool` is the group of workers the router chooses from, here A, B and C. A `selector lock` lets only one chooser read and update this group at a time; it is not a global scheduling lock. Blue marks a held lock and the writes made under it.
- R1 takes the lock first while R2 waits. R1 reads A, B and C, finds the minimum, scans recency, writes B's $0\rightarrow1$ count and the new recency, then releases the lock. R2 can enter only after those writes. It reads the fresh $[2,1,0]$, not R1's old $[2,0,0]$, then writes C's $0\rightarrow1$ count and releases. R3 and R4 repeat the same locked read and update.
- B and C initially tie at zero, so recency selects B. C is then the unique minimum at zero. They tie at one in row 3, so B goes before C again.
- The separate rotated-tie card uses active counts $[2,1,1]$ with recency $[A,C,B]$. B and C tie at one, so C wins. This is not a fifth request in the sequence above.
- A has two active requests throughout and never enters the minimum set in these rows. With the same initial recency $[A,B,C]$ and loads $[2,0,0]$, round robin selects A, while least requests selects B.

### Formula and symbols

$$m=\min(L_A,L_B,L_C),\qquad \mathcal C=\{w\mid L_w=m\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $L_w$ | Active admission credits on worker $w$ | The row on the stage |
| $m$ | Smallest eligible active count | Calculated for each row |
| $\mathcal C$ | Workers tied at that minimum | Calculated for each row |

### The numbers on the stage

| Request | Loads A, B, C before | Minimum set | Choice | Loads after |
|---:|---|---|---|---|
| 1 | 2, 0, 0 | B and C | B | 2, 1, 0 |
| 2 | 2, 1, 0 | C | C | 2, 1, 1 |
| 3 | 2, 1, 1 | B and C | B | 2, 2, 1 |
| 4 | 2, 2, 1 | C | C | 2, 2, 2 |
| Separate rotated example | 2, 1, 1 | B and C | C | Not changed on the stage |

The selector lock covers recency, load observation, selection and the following reservation. Here `reservation` means recording the selected worker's active +1 for this request, not reserving a GPU. R2's fresh $[2,1,0]$ read is the counterexample to two choosers reserving from the same stale counts, where `stale` means R1's old counts before B's increment. The lock belongs to this worker pool's selector; it does not stop work inside a worker or lock the whole scheduler. A speech batch uses item-weighted credits instead of one credit per envelope; the stage uses ordinary one-credit requests.

### Next

The count rises before dispatch. The next step follows the lease that keeps it held through response headers and releases it only at a terminal event.

Sources: `sglang_omni_router/src/worker_pool/mod.rs:565-605,1358-1439`; `sglang_omni_router/src/worker_pool/selection.rs:7-12`; `sglang_omni_router/src/worker_pool/admission.rs:49-88`.

## Step 7 · Hold active +1 until the response ends

**One sentence.** A `RequestLease` is a token that holds the chosen worker's active +1; response end, error, or cancellation releases it.

### On the stage

- This is a fresh single-request example. Selection changes the chosen worker's active count from 0 to 1 before dispatch, which means sending the request to that worker.
- Upload and response headers leave the count at 1. Headers begin the downstream response; they do not end the upstream work or release the lease.
- The release card covers response EOF, meaning the end of the response, an upstream error and downstream cancellation or another dropped response. Each path drops the lease once and returns the count to 0.
- One ordinary request holds one credit.

### The numbers on the stage

| Boundary | Active count | Why |
|---|---:|---|
| Before selection | 0 | No worker lease exists |
| After selection, before dispatch | 1 | `RequestLease::new` adds one credit |
| Response headers arrive | 1 | The lease moves into `DirectResponseBody` |
| EOF, error or cancellation | 0 | Dropping the body drops the lease once |

The same lease owns admission permits and any optional WebSocket session permit. Dropping it releases those too. Cumulative dispatch counters remain unchanged; only active load decreases.

For HTTP, this active count is not a per-worker request cap. It feeds least-requests selection, while the worker still owns its execution and queue capacity.

### Source background · not drawn

A speech batch holds item-weighted credits, so three items would add 3 at selection and subtract 3 at release. This three-item example is not drawn; the stage animates only the ordinary request's `0→1→0` sequence.

### Next

The ordinary HTTP count is only one routing input. The next step maps service classes, session capacity and fixed targets before the failure boundary.

Sources: `sglang_omni_router/src/worker_pool/admission.rs:49-88`; `sglang_omni_router/src/http_relay/mod.rs:151-233`; `sglang_omni_router/src/http_relay/response_body.rs:16-101`; `sglang_omni_router/tests/chat_http.rs:901-939,1282-1336,1419-1432`.

## Step 8 · Service classes, session slots and fixed targets

**One sentence.** `ServiceClass` selects the admission bucket, WebSocket sessions also need a free per-worker slot, and a fixed target bypasses the selection policy.

### On the stage

- `ServiceClass` is the request's service type. It maps to the same-named `CapacityClass`, which owns that service's admission permits. The six types are `generation_http`, `speech_http`, `speech_batch`, `transcription_http`, `speech_websocket` and `realtime_websocket`.
- The first four types use ordinary HTTP dispatch. After profile and health filters, round robin or least requests chooses a worker. Active load guides that policy; it is not a per-worker request cap.
- The two WebSocket types use session dispatch. A compatible healthy worker also needs a free session permit before it enters the policy's eligible set. Session occupancy and active-request load are separate counts.
- In the constructed example, A has less active work but its one session slot is full, so the router skips it. B has three active requests and one of two session slots occupied, so B is eligible and selected. Selection changes B to four active requests and two occupied session slots. `RequestLease` holds the second slot.
- An uploaded-voice request goes to the configured voice owner instead of the policy. A follow-up that names a worker goes to that pinned worker. The uploaded-voice owner still needs a matching profile and good health; a session also needs its free slot. A pinned worker must be healthy.

### Formula and symbols

$$F_w=C_w-U_w$$

| Symbol | Meaning | Source |
|---|---|---|
| $C_w$ | Configured session capacity on worker $w$ | The denominator on the stage |
| $U_w$ | Sessions already using that capacity | The numerator on the stage |
| $F_w$ | Free session slots | $C_w-U_w$ |

A worker enters session selection only when $F_w>0$, after the profile and health checks. The active count used by least requests does not replace $F_w$.

### The numbers on the stage

| Worker | Active before | Session used / limit | Free slots | Eligible | Active after | Session after |
|---|---:|---:|---:|---|---:|---:|
| A | 0 | 1 / 1 | $1-1=0$ | No | 0 | 1 / 1 |
| B | 3 | 1 / 2 | $2-1=1$ | Yes, selected | 4 | 2 / 2 |

B's lease owns both its ordinary active +1 and the additional session permit. Dropping the lease releases them together. The displayed counts are constructed to show why a lower active count cannot override a full session pool.

### Next

This example selects WebSocket worker B. B's lease holds active +1 and the second session permit. The last step starts a separate ordinary HTTP example: it selects C, then follows C through a post-commit reset.

Sources: `sglang_omni_router/src/worker_pool/profile.rs:15-82,133-139`; `sglang_omni_router/src/worker_pool/mod.rs:338-463,499-541,635-644,792-801,942-977`; `sglang_omni_router/src/worker_pool/admission.rs:66-87`.

## Step 9 · Selection does not prevent a later failure

**One sentence.** The router selects one compatible healthy worker, but it does not move that request to another worker if the selected worker fails mid-response.

### On the stage

- This is a new example with constructed loads, not a continuation of Step 6's final 2, 2, 2 or Step 7's fresh single request.
- A has the wrong profile, so it is not a candidate. B and C are compatible and healthy with active counts 2 and 1. Least requests selects C and increments C to 2 before dispatch.
- C then sends `200 OK` and `data: one` before a constructed reset, meaning the connection breaks. B remains healthy, but no path continues this response on B.
- The reset drops the response-body lease. C's active count visibly falls from 2 to 1; this cleanup does not complete the truncated response.
- C's selection-time health does not guarantee the whole response. A transport or body error can request an immediate health probe; later eligibility still waits for the configured thresholds.
- The closing lines separate two boundaries: RESET releases this response's lease, while later selections still depend on health probes. Neither boundary resumes the response on B.

### The numbers on the stage

| Worker | Profile | Health at selection | Active before | Active after selection | Active after RESET |
|---|---|---|---:|---:|---:|
| A | Does not match | Not used | Not used | Not selected | Not selected |
| B | Matches | HEALTHY | 2 | 2 | 2 |
| C | Matches | HEALTHY | 1 | 2 | 1 |

The upstream HTTP client disables retries, and the relay performs one send to the selected target. There is no alternate-dispatch loop. The response-body lease still terminates and releases its count, as the final $2\rightarrow1$ shows, but that cleanup does not turn the partial response into a complete one.

### Serving part boundary and next

This chapter closes the serving part. Selection chooses one target, terminal cleanup releases its lease, and health probes govern later selections. The stage has answered the lease-cleanup part of the reset; it does not promise a completed response.

If a cough produces no words, can the interrupted reply resume? Chapter 16 Step 1 starts a new constructed reply A with three audio chunks. The cough interrupts A, and A2 and A3 never reach the listener. The empty final does not restart A on the ordinary path.

Sources: `sglang_omni_router/src/worker_pool/resolver.rs:108-125`; `sglang_omni_router/src/http_relay/mod.rs:151-209`; `sglang_omni_router/src/http_relay/response_body.rs:38-72`; `sglang_omni_router/tests/chat_http.rs:1419-1432`.
