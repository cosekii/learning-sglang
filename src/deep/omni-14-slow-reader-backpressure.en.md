## Step 1 · Generation finished, audio still waits

> **In one line:** Six seconds of unread audio leaves 576,000 bytes waiting in the API process.

### On the stage

- The generator made ten seconds of audio and has finished. Its stream messages enter the coordinator queue inside the API process. Blue bytes in this queue count toward the backlog.
- `Coordinator.stream(): queue.get()` takes the next message from that queue and yields it to the internal client. The HTTP runtime and its socket buffer carry the response onward to the client; those bytes no longer count in the coordinator ledger.
- The reader took four seconds through `queue.get()`, leaving six seconds in the coordinator queue. Grey marks audio already read. Delivery to the HTTP runtime or client is not playback: this slide does not observe the speaker.
- The formula uses the coordinator's internal 24 kHz float32 payload. HTTP output is mono 16-bit, so the byte count is not a raw PCM delivery count. On phones, the blue swatch labels waiting audio and the grey swatch labels audio already read.
- This is a constructed example, not a latency measurement. Ch. 8 Step 3 showed playback timing. Socket buffering means bytes already handed to the operating system or HTTP runtime; those bytes wait outside the coordinator's ledger.

### Formula

$$
Q_{audio}=r_{audio}\times b_{sample}\times(G_{audio}-R_{audio})
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $Q_{audio}$ | Queued audio bytes | 576,000 B | This step |
| $r_{audio}$ | Internal coordinator audio samples per second | 24,000 | Qwen3-TTS tuning guide |
| $b_{sample}$ | Bytes per internal float32 sample | 4 B | Same guide |
| $G_{audio}$ | Generated audio duration | 10 s | Constructed example |
| $R_{audio}$ | Audio duration the reader took | 4 s | Constructed example |

float32 is the format that stores one internal audio sample in the coordinator queue. Each float32 sample occupies 4 B in this example. HTTP sends mono 16-bit audio instead, so do not apply the 96,000 B/s figure to raw HTTP delivery.

### The numbers on the stage

$$
Q_{audio}=24{,}000\times4\times(10-4)=576{,}000\ \text{B}
$$

One second contains $24{,}000\times4=96{,}000\ \text{B}$. Six queued seconds contain six copies of that amount.

### Boundary and sources

A finished request releases generation capacity, while unread streamed audio can remain in the API process (`docs/cookbook/qwen3_tts/tuning.md:22-26`). The coordinator records undelivered bytes for each stream (`sglang_omni/pipeline/coordinator.py:103-109,213-223`). `Coordinator.stream()` creates the queue, calls `queue.get()`, subtracts the payload and yields the message (`sglang_omni/pipeline/coordinator.py:497-520`); the internal `Client.generate()` iterates those messages (`sglang_omni/client/client.py:181-195`). Bytes already handed to the operating system or HTTP runtime are socket-buffered and stay outside that ledger. Delivery is not playback.

### Next

The next step puts one shared byte cap on all waiting payloads in this API process.

## Step 2 · All streams share one payload-byte total

> **In one line:** One API process caps every top-level `bytes` value together; 1 GiB holds about 3.1 hours of aggregate unread internal audio.

### On the stage

- `stream_delivery.max_total_backlog_bytes` is the most queued payload bytes all streams in this process may hold together. Its default is 1 GiB; `none` disables the cap.
- The counting rule is `COUNT = every top-level bytes value · key name irrelevant · nested values excluded`. Phones shorten this to `COUNT = top-level bytes · any key · nested excluded` without changing the records. Blue marks counted binary payloads and grey marks excluded values.
- Stream A has a direct `audio_waveform: 6 B`, 100 text characters and `nested.audio_waveform: 6 B`. Only the direct binary value counts, so the three rows contribute `6 + 0 + 0 = 6 B`.
- Stream B uses the different key `other_binary` for 10 B. Its key name does not matter, so the final total is `6 + 0 + 0 + 10 = 16 B`. The animation counts A first, then adds B, then highlights the shared total.
- The rate line derives `96,000 B/s = 24,000 samples/s × 4 B/sample`. The default cap therefore corresponds to about 3.1 hours of aggregate unread internal 24 kHz float32 audio. One unread stream has about 3.1 hours available; N equal unread streams have about `3.1/N` hours each. This is not a request deadline. HTTP output is mono 16-bit, so this is not a raw-delivery duration.

### Formula

$$
T_{queue}=\sum_{s=1}^{N_{streams}}Q_{queue,s},\qquad R_{audio}=r_{audio}\times b_{sample}
$$

$$
H_{cap}=\frac{C_{cap}}{R_{audio}\times3600},\qquad H_{equal}=\frac{H_{cap}}{N_{equal}}
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $T_{queue}$ | Total queued payload bytes | 16 B | Constructed example |
| $s$ | Stream index from 1 to $N_{streams}$ | 1 or 2 | This step |
| $N_{streams}$ | Stream count in the byte example | 2 | This step |
| $Q_{queue,s}$ | Counted payload bytes in stream $s$ | 6 B or 10 B | Constructed example |
| $R_{audio}$ | Internal audio bytes per second | 96,000 B/s | Step 1 |
| $H_{cap}$ | Default cap as aggregate audio hours | About 3.1 h | This step |
| $C_{cap}$ | Default shared cap | 1,073,741,824 B | Config default |
| $r_{audio},b_{sample}$ | Sample rate and bytes per sample | 24,000 and 4 B | Step 1 |
| $N_{equal}$ | Equal unread streams in a separate share comparison | $N_{equal}\geq1$ | Constructed comparison |
| $H_{equal}$ | Audio hours available to each equal stream | About $3.1/N_{equal}$ h | This step |

“Top-level” means directly inside the message, not inside a nested value. The implementation sums every top-level `bytes` value, including non-audio binary payloads; it does not check for an audio key.

### The numbers on the stage

$$
R_{audio}=24{,}000\times4=96{,}000\ \text{B/s},\qquad T_{queue}=6+0+0+10=16\ \text{B}
$$

$$
H_{cap}=\frac{1{,}073{,}741{,}824}{96{,}000\times3600}\approx3.1\ \text{hours},\qquad H_{equal}\approx\frac{3.1}{N_{equal}}\ \text{hours}
$$

A separate equal-share comparison with $N_{equal}=2$ gives about 1.55 hours per stream. It does not reuse the unequal 6 B and 10 B streams as an equal-share example. With no streams, the queued total is 0 B and a per-stream share has no meaning; the formula requires $N_{equal}\geq1$.

This is not a total-process-memory measurement. Socket buffers contain bytes already handed to the operating system or HTTP runtime; those bytes also wait for the client but do not belong to this coordinator ledger. Another API process has its own cap. The 3.1-hour comparison conveys aggregate capacity only; it is not a request deadline.

### Boundary and sources

The default and config type are in `sglang_omni/config/schema.py:641-648,793-796`. The per-process boundary and `none` behavior are in `docs/cookbook/qwen3_tts/tuning.md:24-28`. The accounting function is in `sglang_omni/pipeline/coordinator.py:91-100`.

### Next

When the total crosses the cap, the coordinator needs a rule for choosing a stream. The next step defines its reader-idle clock.

## Step 3 · Only reading resets the idle clock

> **In one line:** `queue.get()` resets the idle clock. A new chunk adds bytes without proving that the reader took old messages.

### On the stage

- Step 1's chain stays on the stage: generator → coordinator queue (inside the API process, counted) → `Coordinator.stream(): queue.get()` → HTTP/socket (not counted) → client. A **chunk** is one newly arrived queue message. Step 2's rule counts its top-level `bytes`. Both panels start with two constructed 4 B messages, `old-1` and `old-2`, a last read at time 0 and a current time of 2 seconds.
- On the left, the highlighted `queue.get()` takes `old-1`. Only `old-2` remains, so the queue falls to 4 B. The last-read time becomes 2 and idle time becomes 0.
- On the right, `new-3` arrives with 4 B of top-level bytes. `old-1` and `old-2` still wait, so the queue rises to 12 B. The last-read time stays 0 and idle time stays 2 seconds.
- A chunk's arrival does not prove that the reader took old messages, so it does not reset the clock. Delivery is not playback, and this clock does not observe the playback position. Phones keep the same message identities and times in compact rows.

### Formula

$$
I_{idle}=t_{now}-t_{last}
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $I_{idle}$ | Reader-idle duration | 0 or 2 s | This step |
| $t_{now}$ | Current monotonic time | 2 s | Constructed time |
| $t_{last}$ | Last queue-read time | 0 or 2 s | Constructed time |

A monotonic clock moves forward and measures intervals. It is not calendar time.

### The numbers on the stage

- Initially, `old-1` and `old-2` contribute $4+4=8\ \text{B}$, and $I_{idle}=2-0=2\ \text{s}$.
- After `queue.get()` takes `old-1`, $8-4=4\ \text{B}$ remains and $I_{idle}=2-2=0\ \text{s}$.
- After `new-3` arrives, $8+4=12\ \text{B}$ waits. The unread `old-1` and `old-2` still have $t_{last}=0$, so $I_{idle}=2-0=2\ \text{s}$.

When an empty backlog receives its first message, the producer sets the clock's starting point. A new backlog therefore has an idle timestamp even without an earlier read.

### Boundary and sources

Read-side accounting and clock resets are in `sglang_omni/pipeline/coordinator.py:497-520`. Producer behavior and the empty-backlog start are in the same file at `1088-1096`. The unit test is `tests/unit_test/pipeline/test_coordinator.py:1599-1620`.

### Next

The next step gives two streams different idle durations and backlog sizes to show which one the coordinator chooses.

## Step 4 · The longest-idle reader fails first

> **In one line:** `req-behind` triggers the overflow, but the coordinator fails `req-idle` because its queue-read timestamp is oldest.

### On the stage

- The cap is 12 B. A trigger is the stream whose new bytes cross that cap. Candidates are streams with unread bytes. The rule picks the oldest `reader_idle_since_s`, and the trigger can fail too.
- Initially `req-idle` holds 4 B with 100 idle seconds, while `req-behind` holds 8 B with 2 idle seconds. They total exactly 12 B.
- `req-behind` adds 4 B, making `12 + 4 = 16 B` and crossing the cap. Its trigger identity and larger backlog do not decide who fails.
- The selection phase compares the same two candidates. Since 100 idle seconds exceeds 2, it picks `req-idle`.
- Orange marks `req-idle` failing and its 4 B leaving the shared total. Blue marks `req-behind` staying because its queue read is fresher. Removing 4 B returns the total to 12 B. Phones show one changing panel and retain the same records in a two-row recap. Step 8 covers queue and ID cleanup.

### Formula

$$
F=\operatorname{argmin}_{s:Q_s>0}R_s,\qquad T_{queue,after}=T_{queue,before}+A_{added}-Q_{failed}
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $F$ | Stream selected to fail | `req-idle` | Selection rule |
| $s$ | Candidate stream | `req-idle` or `req-behind` | This step |
| $Q_s$ | Candidate's undelivered bytes, required to be positive | 4 B or 12 B after the addition | Unit test |
| $R_s$ | Candidate's `reader_idle_since_s` timestamp | Older for `req-idle` | Unit test with adjusted times |
| $T_{queue,before}$ | Shared backlog before the new message | 12 B | Unit test |
| $A_{added}$ | Added audio | 4 B | Unit test |
| $Q_{failed}$ | Backlog removed with the failed stream | 4 B | Longest-idle `req-idle` |
| $T_{queue,after}$ | Shared backlog after removal | 12 B | This step |
| $C_{cap}$ | Shared cap in this example | 12 B | Unit test |

### The numbers on the stage

At one current time, 100 idle seconds is older than 2 idle seconds, so $R_{req\text{-}idle}<R_{req\text{-}behind}$ and $F=req\text{-}idle$.

$$
T_{queue,after}=12+4-4=12\ \text{B}\leq C_{cap}=12\ \text{B}
$$

Selection runs only while $T_{queue}>C_{cap}$, so equality does not trigger it. A consistent ledger cannot have an empty candidate set while its total exceeds the cap. The implementation's `min` has no empty-set default. On a tie, Python's `min` returns the first stream encountered in the backlog dictionary's insertion order. There is no exemption for the trigger: if that stream also has the oldest timestamp, the same rule selects it. This example gives no broader fairness guarantee.

### Boundary and sources

The selection and accounting loop is in `sglang_omni/pipeline/coordinator.py:1102-1131`. The values reproduce `tests/unit_test/pipeline/test_coordinator.py:1516-1539`, whose test adjusts the idle timestamps.

### Next

If removing the longest-idle stream still leaves too many bytes, the coordinator repeats the same choice on the remaining streams.

## Step 5 · Fail another stream until the total fits

> **In one line:** The coordinator repeats the longest-idle rule until the shared total no longer exceeds the cap.

### On the stage

- The delivery chain stays above all three panels: generator → coordinator queue (inside the API process, counted) → `Coordinator.stream(): queue.get()` → HTTP/socket (not counted) → client. Delivery is not playback.
- All three panels keep the same order: `req-oldest`, `req-older`, `req-fresh`. The eviction loop runs inside the coordinator, before a reader can take these queued messages with `queue.get()`.
- Initially the first two hold 2 B and 4 B. `req-fresh` grows from 4 B by 6 B to 10 B, making 16 B in total.
- The first eviction removes `req-oldest` and its 2 B. `req-fresh` still holds 10 B, so 14 B remains and still exceeds 12 B.
- The second removes `req-older` and its 4 B. Only the fresh stream's 10 B remains, so the loop stops with two failed streams.

### Formula

$$
T_{queue,0}=16\ \text{B},\qquad T_{queue,1}=T_{queue,0}-Q_{oldest},\qquad T_{queue,2}=T_{queue,1}-Q_{older}
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $T_{queue,0}$ | Total after the new message | 16 B | Unit test |
| $Q_{oldest}$ | Longest-idle stream's backlog | 2 B | `req-oldest` |
| $T_{queue,1}$ | Total after the first eviction | 14 B | This step |
| $Q_{older}$ | Next longest-idle stream's backlog | 4 B | `req-older` |
| $T_{queue,2}$ | Total after the second eviction | 10 B | This step |

### The numbers on the stage

$$
16-2=14\ \text{B}>12\ \text{B},\qquad14-4=10\ \text{B}\leq12\ \text{B}
$$

Each iteration finds the longest-idle stream among the remaining streams with at least 1 B waiting. The loop neither assumes one eviction is enough nor sorts streams by size.

### Boundary and sources

The `while` loop and failure count are in `sglang_omni/pipeline/coordinator.py:1102-1131`. The values and two-abort order reproduce `tests/unit_test/pipeline/test_coordinator.py:1544-1569`.

### Next

The next step separates what failure stops in the generator from what it stops in delivery.

## Step 6 · Fail the whole stream, abort only running work

> **In one line:** A cap failure ends the whole stream; generation needs an abort only while it is still running.

### On the stage

- Both panels follow a constructed `req-1` with 12 B of queued audio. This step's cap is 10 B, so `12 B > 10 B`. The eviction drains the queued audio to 0 B before the failure-completion path runs.
- Here the generator means the stages making `req-1` audio. On the left, generation is still running. `abort(req-1) → every stage` shows the coordinator broadcasting an `AbortMessage` that carries `req-1`. Unfinished stages stop future `req-1` work.
- On the right, generation has finished. No unfinished `req-1` work remains to stop, and finished stages make no more `req-1` audio. Both readers still receive a stream failure after the queued audio leaves.
- The coordinator does not drop an arbitrary chunk. A missing middle piece breaks the ordered sound.

### Formula

$$
Q_{after}=Q_{before}-Q_{removed}=12-12=0\ \text{B}
$$

$$
A=\begin{cases}
\text{broadcast }req\text{-}1,&G=\text{running}\\
\text{no abort},&G=\text{finished}
\end{cases}
$$

| Symbol | Meaning | Value | Source |
|---|---|---:|---|
| $G$ | Generation state in one branch | `running` or `finished` | Running/finished unit-test rule |
| $Q_{before}$ | Unread audio before eviction | 12 B | Constructed value |
| $Q_{removed}$ | Unread audio removed by eviction | 12 B | Constructed value |
| $Q_{after}$ | Unread audio after eviction | 0 B | This step |
| $A$ | Abort action for this branch | Broadcast or none | Coordinator's conditional failure path |

### The numbers on the stage

The constructed arithmetic is `12 B > 10 B` and `12 − 12 = 0 B`. The branch rule then gives these two outcomes:

| State | Abort target and effect | Queued audio | Reader |
|---|---|---|---|
| Generation running | Broadcast `req-1` to every stage; unfinished stages stop future `req-1` work | 12 B → 0 B | Stream failure |
| Generation finished | No unfinished `req-1` work to stop | 12 B → 0 B | Stream failure |

A terminal message containing audio passes through the same accounting function. Finished generation therefore does not rule out a later delivery-cap failure. A successful abort releases request ownership; Step 8 covers retention after an abort-transport failure.

### Boundary and sources

This is a constructed composite, not one test's literal input record. The running/finished branch rule and 10 B cap come from `tests/unit_test/pipeline/test_coordinator.py:1465-1505`. That test uses `req-stalled` with 8 B before `req-reading` adds 4 B; it does not use the stage's `req-1` or 12 B. A separate terminal-waveform test uses `req-1` and 12 B only for a finished-generation branch in `1738-1762`; this step does not attribute its running branch to that test.

Queue draining is in `sglang_omni/pipeline/coordinator.py:1102-1131`. The failure-completion path and conditional abort are in `940-967,1098-1144`. `CoordinatorControlPlane.broadcast_abort` publishes to every stage in `sglang_omni/pipeline/control_plane.py:485-489`. A stage records the request ID, clears its request state and calls its scheduler's abort in `sglang_omni/pipeline/stage/runtime.py:2679-2687`. The figure does not expand TP fanout or per-stage cleanup. Terminal-waveform accounting is in `1691-1715`.

### Next

The reader now has a failed stream. The next step shows how each connection type reports that failure.

## Step 7 · Failure output before and after the response starts

> **In one line:** HTTP SSE and raw audio return JSON 503 before the HTTP response starts; after partial audio, SSE marks its error `partial_audio=true, action=discard`, while a raw response stream ends early.

### On the stage

- The top line follows `request accepted → first audio ready → HTTP response starts`. Before that response starts, HTTP SSE and raw audio both return a JSON HTTP 503.
- An event envelope is a named message wrapped around data. After the HTTP SSE response starts, its panel sends an `error` beside audio and reports `The request queue is full.`
- The next phase marks the following two fields **SSE only**: `partial_audio=true` says audio already went out, and `action=discard` tells this reader to discard the incomplete audio.
- The separate Speech WebSocket card does not use HTTP response timing. It sends the same error event, then `audio.done = completion · error=true`. Its payload has no `partial_audio` or `action` fields. Those fields belong to the SSE panel only.
- The raw panel carries only audio samples after its response starts. With no general error envelope, the response stream ends early. Orange marks failure output in every panel.
- `The request queue is full.` alone cannot identify the queue. Admission rejection and delivery-cap eviction share that message, so the reader needs the request and response timeline as well as the text.

### The exits

| Connection and timing | How the reader sees the failure |
|---|---|
| HTTP SSE, before the HTTP response starts | JSON HTTP 503 |
| Raw HTTP audio, before the HTTP response starts | JSON HTTP 503 |
| HTTP SSE, after the response starts | `error` event; after audio, SSE-only `partial_audio=true` and `action=discard` |
| Speech WebSocket | `error` event, then `audio.done` with `error=true`; no SSE-only fields |
| Raw HTTP audio, after the response starts | Response stream ends early; no general error envelope |

The WebSocket close-code and realtime-session output-budget paths are deliberately not expanded. This cap does not refuse new requests at admission.

### Boundary and sources

The pre-response JSON 503 paths are in `sglang_omni/serve/openai_api.py:2202-2260,1945-1967`. The response body yields the first audio bytes and returns the streaming response in `sglang_omni/serve/openai_api.py:2271-2336`; shared error mapping is in `sglang_omni/serve/speech_errors.py:126-138`. The SSE error frame and partial-audio markers are in `sglang_omni/serve/speech_streaming.py:202-228`. The WebSocket error payload has only its own fields in `sglang_omni/serve/speech_errors.py:78-93`; the generation failure and `audio.done` sequence is in `sglang_omni/serve/speech_ws.py:339-364`. The protocol exits, shared queue-full message and admission boundary are also documented in `docs/cookbook/qwen3_tts/tuning.md:22-28`.

### Next

The next step separates queue cleanup from request-ID release.

## Step 8 · One retained request record holds its ID

> **In one line:** An undelivered abort can retain `req-1` and reject another request with that name until external code releases the record.

### On the stage

- Every card follows the same constructed `req-1`. Card 1 creates it: `requests[req-1]` moves from `PENDING` to `RUNNING`, and `requests` means work records. `completion_futures[req-1]` is its result-wait record, and `stream_queues[req-1]` is its output queue map. `partial_results` is absent, the stream queue holds 0 B, and `delivered = 0 B` means the reader has taken no output. Delivery is not playback.
- Card 2 advances past one terminal result and later chunks. A terminal is a stage's finished message. The request is still running, `partial_results[req-1] = output` now exists, and the stream queue holds 12 B unread. The reader still has taken 0 B.
- Card 3 applies the cap failure. The same record changes from `RUNNING` to `FAILED`, and eviction drains the payload from 12 B to 0 B and removes the completion future. The stream-queue registration stays. `partial_results` still holds the output at this point.
- Card 4 makes the abort transport unavailable. Transport is the message channel. This is the first failure's constructed cause, not a general claim about every abort. The broadcast fails before failure handling removes the `req-1` entry from `partial_results`. The `FAILED` record and stream-queue registration remain.
- Card 5 takes the error or closes the reader. Reader cleanup retries the abort, which also fails in this example, then removes `stream_queues[req-1]`. The `FAILED` request record remains.
- Card 6 tries to create `req-1` again, and the reservation check rejects the duplicate. Card 7 presents two different operations. `await abort("req-1") · this request only` releases this request. The alternative, `or stop coordinator · shutdown path`, fails every request it still owns, not only `req-1`; `stop clears requests + partial_results`. No background release runs before the chosen path finishes. Card 8 removes the request record after the queue and future are already gone. The four owners are the records or tasks that keep the ID reserved. All four are then empty, so `request_id_is_reserved("req-1")` becomes false.
- Desktop and phone change one rendered `req-1` record through the same eight states. Desktop uses eight detailed recap rows. Phone uses a two-column eight-entry recap, and its final current record retains the creation, partial-result, abort and cleanup details.

### Formula

The coordinator reserves a request ID while any owner still holds it:

$$
\begin{gathered}
\operatorname{reserved}(q) \iff {}\\
q \in R \lor q \in F \lor q \in Q \lor q \in T
\end{gathered}
$$

| Symbol | Meaning | Source |
|---|---|---|
| $q$ | Request ID | Constructed `req-1` |
| $R$ | `requests`, the work records | Card 1 |
| $F$ | `completion_futures`, the result-wait records | Cards 1 and 3 |
| $Q$ | `stream_queues`, the streaming output queues | Card 1 |
| $T$ | `abort_tasks`, cancellation tasks still running | Derived · not drawn |

Ch. 3 Step 3 introduced requests and completion_futures. This step introduces stream_queues and abort_tasks. Card 1 draws `stream_queues`. `abort_tasks` stays derived and not drawn because a running cancellation also reserves the ID.

### The numbers on the stage

- Creation: $R=\{req\text{-}1\}$ moves from `PENDING` to `RUNNING`, the future and stream-queue registration exist, `partial_results` is absent, and the queue holds 0 B. `delivered = 0 B`, and the reservation is true.
- After one terminal result and later chunks: the request is still running, `partial_results[req-1] = output` now exists, and the queue holds 12 B. The reader still has taken 0 B.
- Cap failure: `RUNNING → FAILED`, the payload changes from 12 B to 0 B, and the completion future is removed. The stream-queue registration and `partial_results = output` remain.
- Failed abort and reader cleanup: the failed broadcast precedes removal of the `req-1` entry from `partial_results`. Reader cleanup then removes `stream_queues[req-1]`, while the `FAILED` record keeps $\operatorname{reserved}(req\text{-}1)=\mathrm{true}$. The duplicate submission is rejected.
- External release: the reservation remains true until cleanup finishes. With all four owners empty, $\operatorname{reserved}(req\text{-}1)=\mathrm{false}$.

### Explicit release retry

- The unavailable transport is only this example's first failure cause. Failure handling sets `FAILED`, awaits the broadcast, then removes `req-1` from `partial_results`. Reader cleanup calls `abort()` again before its `finally` removes the stream queue and any remaining submission records. This example keeps the transport unavailable for that retry too, so the request record remains after the queue is gone. There is no background release after cleanup, so external code must call `abort()` again or stop the coordinator.
- A `FAILED` request whose abort was not delivered is eligible for another `abort()` call. A successful `run_abort` broadcasts the abort, marks the request `ABORTED`, and removes `requests[req-1]` and `partial_results[req-1]`. Its done callback removes the abort task. With reader cleanup already complete, all four owners are then empty.
- `stop()` is an alternative release path, not a successful abort delivery. It fails every request it still owns and clears `requests` and `partial_results`. The stage contrasts that coordinator-wide shutdown path with `await abort("req-1")`, which covers this request only. The rest of shutdown is not expanded.
- An already `COMPLETED` or `ABORTED` request needs no release retry, so `abort()` returns false for those states.

### Boundary and sources

Creation allocates the work record, result-wait future and stream queue with an empty backlog in <code>sglang_omni/pipeline/<wbr>coordinator.py:628-708</code>. `partial_results` is populated only after a terminal result in `1006`. Cap-failure handling and the remaining failed record are in `940-958,1098-1144`, with tests in <code>tests/unit_test/pipeline/<wbr>test_coordinator.py:1465-1505,1643-1664</code>. Partial-result cleanup after one of two terminals is tested at `1667-1688`. Reader cleanup and its `finally` removal are in `497-553`, with the early-close test at `1625-1638`.

Duplicate submission checks the reservation and raises `ValueError` in <code>sglang_omni/pipeline/<wbr>coordinator.py:560-577</code>. Reservation ownership is in `733-740`, the explicit retry is in `761-844`, and the stop path is in `250-281`. The displayed eight-state sequence is constructed from these implementation branches, not from a timing measurement or a dedicated retry unit test.

### Next

A public URL is the address clients use for requests. Chapter 15 puts two API processes behind one public URL and follows the router as it chooses a process for the next request.
