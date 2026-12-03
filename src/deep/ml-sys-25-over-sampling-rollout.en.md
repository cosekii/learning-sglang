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
