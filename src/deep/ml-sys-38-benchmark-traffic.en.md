## Step 1 · Same server, two client rules

> **In one line:** The same four requests take 900 ms or 1,800 ms because the client chooses different arrival times.

### On the stage

- Both panels show requests A, B, C and D. A, C and D take 300 ms; B takes 600 ms, so B's bar is twice as long on the shared 0–2,000 ms scale.
- The blue **closed-loop** panel starts two requests at 0 ms. A completion releases one of two slots, so C starts at 300 ms and D at 600 ms. Its total is 900 ms.
- The orange **trace** panel starts requests at 0, 500, 1,000 and 1,500 ms. A request can start while an earlier one is still running. Its total is 1,800 ms, twice 900 ms.
- The animation fills the closed-loop panel first, then adds trace requests one at a time. Only the client’s arrival rule changes.

### Formula

$$t_{\mathrm{done},i}=t_{\mathrm{start},i}+d_i$$

| Symbol | What it means | From where |
|---|---|---|
| $t_{\mathrm{start},i}$ | The actual start time of request $i$ | The start list in the matching panel |
| $t_{\mathrm{done},i}$ | The completion time of request $i$ | Start time plus that request's fixed duration |
| $d_i$ | The duration of request $i$: 300 ms for A, C and D; 600 ms for B | This chapter’s teaching inputs, not measurements |

### The numbers on the stage

- Closed-loop: A ends at $0+300=300$, B at $0+600=600$, C at $300+300=600$, and D at $600+300=900\ \mathrm{ms}$.
- Trace: the four completion times are $300,1100,1300,1800\ \mathrm{ms}$.
- The shared scale makes the trace’s 1,800 ms bar span twice the closed-loop’s 900 ms duration.

### Measurement boundary

Closed-loop means a completion releases a concurrency slot and lets a waiting request start. Trace mode instead uses planned arrival times. These are different workloads for the client to generate, even when every request keeps the same duration in both runs. The chapter constructs both timelines and does not run a server benchmark.

### Next

The closed-loop total comes from two slots and four completions. The next step follows C and D as they leave the waiting queue and enter those slots.

## Step 2 · A completion opens a slot

> **In one line:** Two concurrency slots process four fixed-duration requests in 900 ms because each completion lets one waiting request start.

### On the stage

- Slot 1 holds A, then C. Slot 2 holds B, then D. A, C and D take 300 ms; B takes 600 ms.
- At first, C and D sit in the dashed waiting area because `max_concurrency = 2` allows only two active requests.
- At 300 ms, A finishes and C moves from the queue into slot 1. The counters become one completed and two active.
- At 600 ms, B and C finish and D moves into slot 2. The counters become three completed and one active.
- D finishes at 900 ms. The final counters are four completed and zero active.

### Formula

$$t_{\mathrm{start\ of\ waiting}}=t_{\mathrm{completion\ that\ releases\ a\ slot}}$$

| Symbol | What it means | From where |
|---|---|---|
| $t_{\mathrm{start\ of\ waiting}}$ | The time when one queued request may start | The completion event shown in this step |
| $t_{\mathrm{completion\ that\ releases\ a\ slot}}$ | The time when an active request returns and releases its semaphore slot | A at 300 ms; B and C at 600 ms |
| `max_concurrency` | The largest number of active requests, two here | The client configuration shown above the lanes |

### The numbers on the stage

- A runs from 0 to 300 ms, and B runs from 0 to 600 ms. Their bar lengths match those durations.
- C takes A’s slot at 300 ms and finishes at $300+300=600\ \mathrm{ms}$.
- D takes a free slot at 600 ms and finishes at $600+300=900\ \mathrm{ms}$.
- The active counts are $2\to2\to1\to0$; the completed counts are $0\to1\to3\to4$.

### Implementation boundary

Pinned `serving.py:1441-1452` constructs the semaphore and keeps `async with semaphore` around the awaited request. A return or exception releases the slot. `serving.py:1603-1643` creates tasks in generator order and gathers their outputs in that same order. It does not make the first input finish first.

The constructed bars use fixed per-request durations. They do not claim that real requests share these durations or that the benchmark exports this timeline.

### Next

Closed-loop timing depends on completions. The next step replaces that rule with absolute trace times, so later requests do not wait for earlier ones to finish.

## Step 3 · The clock sends the next request

> **In one line:** Trace mode starts requests at 0, 500, 1,000 and 1,500 ms, whether or not earlier requests have finished.

### On the stage

- The subtitle’s `slowdown = 1` means original-speed replay: the trace gaps stay unchanged. All targets refer to one replay start.
- The orange planned card lists `trace = [0, 500, 1000, 1500] ms` and the absolute target formula. The closing note contrasts `2`: it doubles the wait between requests.
- A starts at 0 ms and finishes at 300 ms. B starts at 500 ms and finishes at 1,100 ms because B takes 600 ms.
- C starts at 1,000 ms while B is still active, then finishes at 1,300 ms. D starts at 1,500 ms and finishes at 1,800 ms.
- The active counts are $0\to1\to1\to2\to1$ as each start appears. Dashed vertical marks retain the planned targets; solid orange bars show actual work.

### Formula

$$t_{\mathrm{target},i}=t_{\mathrm{replay\ start}}+(t_{\mathrm{trace},i}-t_{\mathrm{trace},0})\times s$$

| Symbol | What it means | From where |
|---|---|---|
| $t_{\mathrm{target},i}$ | The planned start time of request $i$ | The orange planned card |
| $t_{\mathrm{replay\ start}}$ | The shared clock origin for this replay | The trace implementation |
| $t_{\mathrm{trace},i}-t_{\mathrm{trace},0}$ | Request $i$’s offset from the first trace record | 0, 500, 1,000 and 1,500 ms here |
| $s$ | The slowdown factor: `1` keeps the original trace gaps; `2` doubles them | The subtitle and closing note |

### The numbers on the stage

- The four target offsets are $0,500,1000,1500\ \mathrm{ms}$ because $s=1$. Multiplying by 1 changes neither the offsets nor the gaps between them.
- Completion adds the same durations as Step 1: A $0+300=300$, B $500+600=1100$, C $1000+300=1300$, D $1500+300=1800\ \mathrm{ms}$.
- C’s start at 1,000 ms precedes B’s completion at 1,100 ms, so two requests are active in that phase.

### Implementation boundary

Pinned `serving.py:1097-1119` sorts trace records and computes absolute target times from one replay start. If a target is already late, the generator yields without sleeping; it does not add that lateness to later targets. `serving.py:1603-1643` creates the request tasks and gathers them later.

This step does not use `--request-rate`. That separate path samples exponential intervals after each yield rather than replaying these exact timestamps.

### Next

The planned targets are fixed, but a busy client can still start a request late. The next step records planned time, actual start and their difference.

## Step 4 · Measure dispatch lateness

> **In one line:** Dispatch lateness is actual client-side start minus planned start, and C’s 60 ms delay does not move D’s target.

### On the stage

- The table keeps Step 3’s planned times in one column and fills actual start and lateness row by row.
- A has planned 0 ms and actual 20 ms, so it is 20 ms late. B has planned and actual 500 ms, so its lateness is zero.
- C has planned 1,000 ms and actual 1,060 ms, so it is 60 ms late. D still has planned and actual 1,500 ms.
- The final formula keeps C’s subtraction beside D’s unchanged 1,500 ms target. Orange marks a positive delay; blue marks on time.

### Formula

$$\mathrm{lateness}_i=t_{\mathrm{actual},i}-t_{\mathrm{planned},i}$$

| Symbol | What it means | From where |
|---|---|---|
| $\mathrm{lateness}_i$ | How late request $i$ starts on the client | The rightmost column |
| $t_{\mathrm{actual},i}$ | The constructed client-side start timestamp | The actual column |
| $t_{\mathrm{planned},i}$ | The absolute target from Step 3 | The planned column |

### The numbers on the stage

- A: $20-0=20\ \mathrm{ms}$.
- B: $500-500=0\ \mathrm{ms}$.
- C: $1060-1000=60\ \mathrm{ms}$.
- D: $1500-1500=0\ \mathrm{ms}$. C’s lateness does not change this subtraction.

### Instrumentation boundary

Pinned `serving.py:1097-1119` computes absolute trace targets. Semaphore waiting can delay actual execution without moving later targets (`serving.py:1448-1452`). The input record keeps a timestamp (`serving.py:95,1634`), and request output has a client-side `start_time` (`serving.py:111`).

The pinned file does not export `planned_arrival`, `actual_send` or `dispatch_lateness`. The values on this slide are constructed instrumentation inputs, not output from an SGLang benchmark. A real investigation must record the planned and actual client timestamps itself before subtracting them.

### Next

The next step adds a failed request. It shows which records enter latency statistics and which still consume benchmark wall time.

## Step 5 · Failures and metric denominators

> **In one line:** B’s failure supplies no latency sample, but the benchmark’s full 1,800 ms still belongs in the throughput denominator.

### On the stage

- At 500 ms, A already has `START = 20`, `END = 320`, `success` and `E2E = 300`. B has `START = 500`, but its other cells show that it is still waiting. C and D are marked `not sent`.
- C starts at 1,060 ms. At 1,100 ms, B changes to `failed · terminal` after $1100-500=600$ ms elapsed. `Terminal` means no more events; B's E2E cell says `no sample`. The successful/total record keeps four as the total, while throughput keeps the full wall time as its denominator.
- C ends at 1,360 ms and adds its 300 ms sample, so the list becomes `[300, 300]`. D starts at 1,500 ms, then ends at 1,800 ms and adds the third sample.
- Only after D completes does the stage show the final `[300, 300, 300] ms` list and 3/4 succeeded. It then reveals the median, meaning the middle value, as 300 ms; next `wall = 1,800 ms`; and finally $3÷1.8=1.67$ requests/s.
- Blue rows mark successes, orange rows mark requests still waiting, the red row marks B's failure, and dashed rows have not started. B is never converted to 0, null or infinity.
- The subtitle defines `E2E = END − START`. All views show the same `START`, `END`, `OUTCOME` and `E2E` records in the same event order. Phones use compact rows and keep the wall time beside the final success count.

### Formula

$$\mathrm{E2E}_i=t_{\mathrm{end},i}-t_{\mathrm{actual},i}$$

$$\mathrm{throughput}=\frac{N_{\mathrm{success}}}{t_{\mathrm{wall}}}$$

| Symbol | What it means | From where |
|---|---|---|
| $\mathrm{E2E}_i$ | End-to-end latency of a successful request $i$ | Completion timestamp minus actual start timestamp |
| $t_{\mathrm{end},i}$ | Terminal timestamp of request $i$: completion for a success, failure for B | 320, 1,100, 1,360 and 1,800 ms in this constructed run |
| $t_{\mathrm{actual},i}$ | Actual client-side start from Step 4 | 20, 500, 1,060 and 1,500 ms |
| $N_{\mathrm{success}}$ | The number of successful requests, 3 here | The outcome line |
| $t_{\mathrm{wall}}$ | Total benchmark wall time, 1.8 s here | The full constructed run, including the failed request’s elapsed time |
| $\mathrm{throughput}$ | Successful requests per second | The blue result card |

### The numbers on the stage

- A: $320-20=300\ \mathrm{ms}$; C: $1360-1060=300\ \mathrm{ms}$; D: $1800-1500=300\ \mathrm{ms}$. Each value enters the list only when that request completes.
- B's terminal timestamp is 1,100 ms, not 600 ms. Its $1100-500=600\ \mathrm{ms}$ is elapsed time before failure, so it supplies no E2E sample.
- After D completes, the successful list is $[300,300,300]\ \mathrm{ms}$ and its middle value is $300\ \mathrm{ms}$.
- Next, $t_{\mathrm{wall}}=1800\ \mathrm{ms}=1.8\ \mathrm{s}$. Finally, $\mathrm{throughput}=3÷1.8=1.666\ldots\approx1.67\ \mathrm{requests/s}$. B adds no numerator and no latency sample, but its place in the four-request total and the full wall clock remain.

### Implementation boundary

Pinned `serving.py:1162-1201` adds latency values only for `output.success`. Failed outputs append zero output lengths but no E2E value. `serving.py:1275-1281` divides successful work by `dur_s`; `serving.py:1570-1689` measures that duration across request generation and completion. `serving.py:1718` prints the successful count.

The constructed median uses the three successful values shown on the slide. It does not demonstrate the all-failed case, empty-sample behavior or a production SLO.

### Next

The final step hands a reviewer the client rule, request records and metric denominators together, so the result cannot be read as server speed alone.

## Step 6 · Set the client controls from the question

> **In one line:** Set a concurrency cap to limit active requests, add trace timestamps to replay planned arrivals, and keep the client records beside the result.

### On the stage

- The first phase introduces two independent controls: a concurrency cap and trace replay. A client can use both in one run.
- The closed-loop card allows at most two active requests. A completion frees a slot, and a waiting request takes it. Its report keeps actual starts `0, 0, 300, 600 ms`, four successes out of four and 900 ms of wall time.
- The trace card replays four exact arrival times. The clock releases each request at its target, and semaphore waiting can make the actual start later. Its report keeps planned and actual starts, dispatch lateness, three successes out of four and 1,800 ms of wall time.
- The final action gives the reading order: client rules, request records, successful count divided by total count, and wall time. The note says that a cap and trace can combine, and that these runs did not measure server speed.
- Phones condense the two panels into shorter rows. They keep the two control goals, the release rules, timestamps in milliseconds, successful counts, total counts and wall times.

### Formula

$$\mathrm{lateness}_i=t_{\mathrm{actual},i}-t_{\mathrm{planned},i}$$

$$\mathrm{throughput}=\frac{N_{\mathrm{success}}}{t_{\mathrm{wall}}}$$

| Symbol | What it means | From where |
|---|---|---|
| $t_{\mathrm{actual},i}$ | The actual client-side start of request $i$ | The trace card's actual row |
| $t_{\mathrm{planned},i}$ | The planned client-side start of request $i$ | The trace card's planned row |
| $N_{\mathrm{success}}$ | Successful requests in this report | Three for the trace report |
| $t_{\mathrm{wall}}$ | Full wall time of the client run | 1,800 ms for the trace report |

### The numbers on the stage

- Closed-loop starts are $0,0,300,600\ \mathrm{ms}$. Its report shows $4/4$ successes and a $900\ \mathrm{ms}$ wall clock.
- Trace lateness is $20-0=20$, $500-500=0$, $1060-1000=60$ and $1500-1500=0\ \mathrm{ms}$.
- The trace report shows $3/4$ successes and $1800\ \mathrm{ms}=1.8\ \mathrm{s}$ of wall time.

### Derived · not drawn

Step 5 used those last two trace values to calculate $3÷1.8=1.67\ \mathrm{requests/s}$. Step 6 keeps the inputs beside the client rule rather than adding another result card.

### Measurement boundary

Zero-to-sglang §4.2 says to fix concurrency or request rate, and §5.1 says to check the conditions before comparing results. This chapter replays exact timestamps with `--use-trace-timestamps` (`serving.py:1097-1119`), not the exponential intervals from `--request-rate`. The pinned client applies the semaphore independently, so a trace run can also have a concurrency cap (`serving.py:1441-1452,1585-1643`).

The two reports on this slide isolate the two controls for teaching. The trace report also includes B's constructed failure. These reports do not isolate a server-speed difference. No server benchmark ran for this chapter.

Sources: [zero-to-sglang Part I Chapter 5: Introduction to Benchmark](https://zero-to-sglang.datawhale.cc/eng/part1/Chapter5_Introduction_to_Benchmark.html), §§4.2 and 5.1; `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`, `python/sglang/benchmark/serving.py`.

### Next

This closes the chapter. Before interpreting a benchmark, name who releases each request and inspect the records behind the metrics. A server-speed claim needs a separate controlled run that holds the client controls and workload fixed.
