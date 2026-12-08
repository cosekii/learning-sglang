## Step 1 · Same server, two client rules

> **In one line:** Four identical requests take 900 ms or 1,800 ms because the client chooses different arrival times.

### On the stage

- Both panels show requests A, B, C and D. Every blue or orange bar has the same length: 300 ms on the shared 0–2,000 ms scale.
- The blue **closed-loop** panel starts two requests at 0 ms. A completion releases one of two slots, so C starts at 300 ms and D at 600 ms. Its total is 900 ms.
- The orange **trace** panel starts requests at 0, 500, 1,000 and 1,500 ms. A request can start while an earlier one is still running. Its total is 1,800 ms, twice 900 ms.
- The animation fills the closed-loop panel first, then adds trace requests one at a time. Only the client’s arrival rule changes.

### Formula

$$t_{\mathrm{done},i}=t_{\mathrm{start},i}+300\ \mathrm{ms}$$

| Symbol | What it means | From where |
|---|---|---|
| $t_{\mathrm{start},i}$ | The actual start time of request $i$ | The start list in the matching panel |
| $t_{\mathrm{done},i}$ | The completion time of request $i$ | Start time plus the fixed service time |
| $300\ \mathrm{ms}$ | The constructed service time of every request | This chapter’s teaching input, not a measurement |

### The numbers on the stage

- Closed-loop: A ends at $0+300=300$, B at $0+300=300$, C at $300+300=600$, and D at $600+300=900\ \mathrm{ms}$.
- Trace: the four completion times are $300,800,1300,1800\ \mathrm{ms}$.
- The shared scale makes the trace’s 1,800 ms bar span twice the closed-loop’s 900 ms duration.

### Measurement boundary

Closed-loop means a completion releases a concurrency slot and lets a waiting request start. Trace mode instead uses planned arrival times. These are different workloads for the client to generate, even when the server spends the same 300 ms on each request. The chapter constructs both timelines and does not run a server benchmark.

### Next

The closed-loop total comes from two slots and four completions. The next step follows C and D as they leave the waiting queue and enter those slots.
