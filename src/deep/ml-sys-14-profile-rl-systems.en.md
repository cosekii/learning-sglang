## Step 1 · Open one step on the dashboard

**One sentence.** The dashboard keeps one time per training step, but inside one rollout step 80% of the requests finish in the first 40% of the time, and the step ends only when the slowest request ends.

### On the stage

- The grey card is the dashboard's view: one wide bar and one number per step, with nothing visible inside.
- The blue card opens one rollout step. Eight short bars are early-finishing requests; none passes the dashed 40% line of the step's total time.
- The orange card holds the tail: two long bars that run to the end of the step. The step cannot close before them.
- Bar lengths are illustrative; the 80% and 40% shares are the reported values named in the formulas below.

### Formula and symbols

$$T_{\text{step}}=\max_r T_r$$

| Symbol | Meaning | Source |
|---|---|---|
| $r$ | One rollout request in the step | This step |
| $T_r$ | Wall time from the step's start until request $r$ returns | This step |
| $T_{\text{step}}$ | The step's total rollout time | The maximum over all $r$ |

### The numbers on the stage

The report's run shows 80% of the requests finishing within the first 40% of $T_{\text{step}}$. The remaining 20% stretch the other 60% of the time. Ch. 5 Step 4 showed the same shape for serving: a batch waits for its slowest member.

### Next

One number per step cannot say which part inside is slow. The next step times every event as it happens.

Sources: `cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/tool_examples/profile.md:187-213`.

## Step 2 · Time every event as it happens

**One sentence.** About fifty added lines wrap each event between two GPU-synchronized clocks and append one JSON line per event to one file per worker per step.

### On the stage

- The first orange card syncs the GPU and reads the start clock. `torch.cuda.synchronize()` waits until queued GPU work has finished; without it, `time.time()` would read a clock while the GPU is still computing.
- The blue middle card runs the event — here an engine generate call — between two tick marks. The bar between them is its duration.
- The last blue card appends one JSON object to `step_N/worker_M.jsonl`. Forced synchronous writes keep each worker's records in its own file, so slow workers and requests can be found later instead of interleaving in one compressed log.

### Formula and symbols

$$d=t_{\text{end}}-t_{\text{start}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_{\text{start}}$ | `time.time()` read after a `torch.cuda.synchronize()` before the event | The logger on the stage |
| $t_{\text{end}}$ | The same pair of calls after the event | The logger on the stage |
| $d$ | The event's duration in seconds, written as `duration_sec` | This step |

### The numbers on the stage

Each JSON line carries `timestamp`, `event`, `duration_sec`, `workid` and `step`. The article's example rollout calls the logger 36 times along the path, and the whole logger is about 50 lines. The granularity is one step × one rollout worker × one request × one turn × one event — far below the dashboard's one number per step.

### Next

With every event timed, one step can be added up by event. The next step asks which events cost the most.

Sources: `cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/tool_examples/profile.md:11-15,126-181`; `PrinsYin/verl@f1c6ee60ae701789875b00616e45bd0ae5cb171c`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py` (`SGLangLogManager`, `generate_sequences`).

## Step 3 · Three events hold 99% of the time

**One sentence.** Adding up one run's requests leaves three visible events: generation at 74.05%, preprocessing at 18.57% and the barrier wait at 6.39%.

### On the stage

- Each card holds one bar on the same track, and the track is 100% of the run's total time. The bars are the three largest per-event shares.
- `async_generate` is the model writing tokens: 74.05%.
- `preprocessing` prepares each request before generation: 18.57%. Its cost is near-constant per step and does not grow with response length, so it can be computed once when the dataset is built.
- `barrier_wait` is a finished worker waiting for the slowest worker: 6.39%. It is the orange card because nobody computes during it.

### Formula and symbols

$$S_g+S_p+S_b=74.05+18.57+6.39=99.01\%$$

| Symbol | Meaning | Source |
|---|---|---|
| $S_g$ | Average share of total time in `async_generate` | The report's event table |
| $S_p$ | Average share in `preprocessing` | The report's event table |
| $S_b$ | Average share in `barrier_wait` | The report's event table |

### The numbers on the stage

The remaining eight events — broadcast, data extraction, cache flush, padding, sorting and three construction steps — share the leftover 0.99%. These shares are averages over one run's requests; they say nothing about any single step.

### Next

Averages hide a single slow step. The next step opens the worst one the report found.

Sources: `cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/tool_examples/profile.md:263-285`.

## Step 4 · One slow step holds seven workers waiting

**One sentence.** In one anomalous step, worker 0 returns about 400 requests in 25 seconds and then goes silent for 150 seconds, while seven finished workers wait at the barrier.

### On the stage

- The first card is worker 0's timeline for step 67. The dense blue ticks on the left are about 400 requests completing within 25 seconds; the dashed orange block is 150 seconds with no completions at all; the last requests arrive only after it.
- The middle card holds the seven other workers. Each finished its own requests early — solid blue bars — and then waited at the barrier, drawn as dashed orange extensions, because training cannot start until every worker returns.
- The last card opens two outlier requests. In one, turn 1 generated for 20 seconds but turn 2 for 150 seconds, on the same scale. In another, the reward call was slow even though this reward is a CPU string compare.

### Formula and symbols

$$R=\frac{B \times n}{W}$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Training batch size in prompts: 256 | The report's config |
| $n$ | Samples per prompt: 16 | The report's config |
| $W$ | Rollout workers: 8 | The report's run |
| $R$ | Requests per worker | This step |

### The numbers on the stage

$$R=\frac{256 \times 16}{8}=512$$

Worker 0 held 512 requests; roughly 400 completed in the first 25 seconds. The turn-2 outlier took $150/20=7.5$ times its own turn 1. The authors repeated the experiment six more times and never saw this peak again, so it stays an observed anomaly, not a diagnosed cause; the request-level log is what made it visible at all.

### Next

If a long tail of requests stretches the step, one candidate fix is to shorten the requests — changing exactly one variable. The next step runs that comparison.

Sources: `cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/tool_examples/profile.md:215-259`.

## Step 5 · Cut the cap, keep the reward

**One sentence.** Lowering the max response length from 1,000 to 600 cuts the tail requests, and the reported reward converges the same while each step gets faster.

### On the stage

- Both cards plot the same shape of reward curve in blue: with cap 1,000 on the left and cap 600 on the right, the reward converges the same.
- The orange bar under each curve is the time per step, on one scale. The cap-600 bar is shorter, and the report says the gain was stable across steps.
- The mean response length stayed around 500 in the reward-rising phase, yet every step had some request reaching the 1,000 cap — those tail requests are exactly what Step 1 showed stretching the step.
- The two cards differ in one variable only: the configured max response length.

### Formula and symbols

$$\text{cap}: 1000 \rightarrow 600,\quad \bar{L}\approx 500$$

| Symbol | Meaning | Source |
|---|---|---|
| $\bar{L}$ | Mean response length during the reward-rising phase | The report's curves |
| cap | Configured max response length | The report's experiment |

### The numbers on the stage

Caps 500, 600, 700 and 800 all converged like 1,000. Even 400 converged: step 0's reward dropped by 0.1 — the step-0 mean already exceeded 420 — yet the run still reached 0.95, and the mean never pressed against 400 again. From 600 down to 400, however, the time per step did not improve further, so the report kept 600 as the useful cut.

### Next

The timeline names the slow event. When that is not proof enough — say a slow engine call needs its kernels inspected — the next step captures a trace without restarting the server.

Sources: `cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/tool_examples/profile.md:194-213`.

## Step 6 · Capture a trace without a restart

**One sentence.** A running SGLang server starts and stops the torch profiler over two HTTP calls, and nsys offers the same start/stop control, so a trace covers exactly the window being investigated.

### On the stage

- The first orange card is `POST /start_profile`. Optional fields pick the activities (`CPU`, `GPU`, `MEM`, `RPD`), an output directory, a `start_step` to skip warm-up, and `num_steps` to stop automatically; without `num_steps`, profiling runs until told to stop.
- The blue middle card is the server: it keeps serving while recording, for N steps or until the stop call.
- The last card is `POST /end_profile`. Each rank writes one `*.trace.json.gz` file; `merge_profiles` can merge all ranks into one. In the viewer (perfetto or Nsight Systems), pinning a row keeps one rank's kernel line fixed so ranks can be compared while zooming.
- The nsys variant — nsys is the NVIDIA Nsight Systems command-line profiler — launches the server with `nsys profile --start-later`, then `nsys start` and `nsys stop` on the session; the server keeps running between captures.

### On the map of tools

Step 2's event log answers *which event, which request, which turn* is slow. This step's trace answers *what the GPU executed* inside one such window. Ch. 1 Step 4's benchmark numbers answer *how fast the service is* end to end. The three measure different layers; this chapter's comparison in Step 5 changed one variable and read the same kind of measurement before and after.

### Next

Every tool in this chapter measures time. None of them shows GPU memory that was allocated and never freed — the next chapter finds that with memory snapshots.

Sources: `cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/interactive-profiling/Interactive_Profiling_cn.md:21-133,175-214`.

Further reading: [zero-to-sglang Part IV Chapter 2: Profiling and Trace Analysis](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter2_Profiling-and-Trace-Analysis.html).
