## Step 1 · Four results versus waiting for all six

**One sentence.** A target count can end the wait for unfinished requests, but reaching the target is only the start of cancellation and result collection.

### On the stage

- Six request bars share one time scale. A, B, C and D finish at 1, 2, 3 and 4 seconds; E and F finish at 8 and 9 seconds in this constructed schedule.
- The target card marks the fourth result at 4 seconds. The monitor notices it at the next constructed poll, 4.1 seconds.
- The wait-for-all card marks the sixth result at 9 seconds. The two cards compare completion times, not total rollout runtime.
- The phase changes first reveal the four early completions, then the two late completions, then the two stopping rules.

### Formula and symbols

$$t_i=\text{completion time of request }i,\qquad t_4=4\ \mathrm{s},\qquad p=4.1\ \mathrm{s},\qquad t_6=9\ \mathrm{s}$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_i$ | Constructed completion time for request $i$ | This step's six input times |
| $t_4$ | Time when the target of four results arrives | D, the fourth request |
| $p$ | Next monitor poll after the target | Constructed from the implementation's 0.1-second polling interval |
| $t_6$ | Last completion time when waiting for all six | F, the sixth request |

### The numbers on the stage

| Rule | Requests that must finish | Time shown on the stage |
|---|---|---:|
| Target four | A, B, C, D | $t_4=4$ s; monitor poll $p=4.1$ s |
| Wait for all six | A through F | $t_6=9$ s |

The last result comes $9-4=5$ seconds after the fourth result. This does not claim five seconds of total runtime savings. `run_with_cancellation` still waits for task cancellation, engine abort handling, padding construction and `asyncio.gather` before returning.

### Source boundary

The source uses a real 0.1-second polling interval, while the six completion times and the 4.1-second poll are constructed for this example. The article motivates over-sampling with long-tail waits but supplies no reproducible timing table. This chapter does not repeat its unsupported speed claim.

### Next

Step 2 starts six request tasks and one monitor, and derives the target of four from a non-default sampling rate.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1155-1177,1179-1213`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/release_log/over_sample.md`, design section.

## Step 2 · Start six tasks and one monitor

**One sentence.** The experiment wraps each request in a monitored task, adds one count watcher, and derives how many completed tasks it wants.

### On the stage

- A task is one request's work from start to finish. Six request cards change from waiting to running.
- The monitor is a separate task that watches `completed_count`; it is not a seventh user request.
- The target card evaluates `int(6 × 0.8) = 4`. This constructed rate is not the pinned default.
- The final phase has six request tasks and one monitor, with the counter still at zero.

### Formula and symbols

$$T=\operatorname{int}(N_{req}\times r)$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Target number of completed request tasks | `target_completion` |
| $N_{req}$ | Number of request tasks | Six input requests |
| $r$ | Over-sample rate read from the environment | Constructed as 0.8 for this chapter |
| $\operatorname{int}$ | Truncate toward zero | Python `int()` in the pinned implementation |

### The numbers on the stage

$$T=\operatorname{int}(6\times0.8)=\operatorname{int}(4.8)=4$$

The pinned default is $r=1$, which would give $T=6$. This chapter deliberately uses 0.8 to leave two requests unfinished at the target. The implementation does not clamp the rate: a sufficiently small positive rate can produce $T=0$. That invalid configuration is **not expanded in this deep dive**.

### Next

Step 3 uses `completion_lock` to serialize the count check and increment, then shows a late success becoming padding.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:86,1102-1106,1179-1186`.
