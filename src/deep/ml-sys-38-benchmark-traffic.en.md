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
