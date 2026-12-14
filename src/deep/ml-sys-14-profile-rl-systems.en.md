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
- The boundary lines state that this run used cap 600, the turn-2 response length is unreported, and the next cap experiment is separate rather than a shown CPU-reward fix. Phones keep the same three records in compact rows and print these boundary lines below them; the rows carry the colour meanings directly, without a separate legend line.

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

Worker 0 held 512 requests; roughly 400 completed in the first 25 seconds. The turn-2 outlier took $150/20=7.5$ times its own turn 1. This investigation used cap 600, but the report gives no response length for that outlier, so the 150 seconds do not prove a cap hit. The authors repeated the experiment six more times and never saw this peak again, so it stays an observed anomaly, not a diagnosed cause; the request-level log is what made it visible at all.

### Next

The next step returns to the article's separate response-cap experiment. It does not diagnose these two outliers or prove that the slow CPU reward was fixed.

Sources: `cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/tool_examples/profile.md:215-259`.

## Step 5 · Cut the cap, keep the reward

**One sentence.** In a separate experiment from Step 4's anomaly, lowering the max response length from 1,000 to 600 cuts the tail requests, and the report reaches a similar final reward while steps stay faster.

### On the stage

- The cap-1,000 card appears first. Its blue path rises from left to right: the horizontal direction is training steps, and the vertical direction is reward. The mean of about 500 belongs to this run's reward-rising phase, not to both runs.
- The cap-600 card then names the only changed setting. In the final phase, its blue path and orange faster-step label appear. The paths are schematic summaries, not identical trajectories; the report says the final reward is similarly good and can be better with cap 600 after step 80.
- The orange labels report slower steps with cap 1,000 and faster steps with cap 600. Their equal widths are labels, not durations; the report supplies no per-run times or speedup ratio.
- Each run has responses that reach its own cap. Those tail requests are what Step 1 showed stretching a step.
- The subtitle and boundary line mark this as a separate cap experiment, not evidence of a Step-67 cap hit or a CPU-reward fix. Phones use two compact cap rows with the same values and phase order, then repeat the boundary below them.

### Formula and symbols

$$\text{cap}: 1000 \rightarrow 600,\quad \bar{L}_{1000}\approx 500$$

| Symbol | Meaning | Source |
|---|---|---|
| $\bar{L}_{1000}$ | Mean response length in the cap-1,000 run's reward-rising phase | The report's cap-1,000 curve |
| cap | Configured max response length | The report's experiment |

### The numbers on the stage

The stage names cap 1,000 → 600 and a mean response length around 500 only for the cap-1,000 reward-rising phase. It reports a similar final reward and faster steps with cap 600. The orange labels give no step durations or speedup ratio to calculate.

### Report curves · not drawn

The report also says caps 500, 700 and 800 reach a similar final reward. The cap-1,000 run already has a mean response length above 420 at step 0. With cap 400, step-0 reward falls by 0.1 and final reward reaches 0.95; the cited section does not define the reward scale, so these values stay report readings rather than stage axes. The mean never reaches 400 during that cap-400 run, and cutting 600 to 400 gives no further speedup. None of these curve details appears on this slide. The report supplies no per-run times, so this chapter does not derive a time ratio from the cap values or the label widths.

### Evidence boundary

The article presents this cap comparison before the later Step-67 investigation. Step 67 used cap 600, but the report does not give the 150-second turn's response length, so it does not establish a cap hit. Similar final reward and faster steps belong only to this cap comparison. They do not show that Step 67's slow generation or slow CPU reward was fixed; no before/after Step-67 trace or reward-repair measurement is supplied.

### Next

The timeline names the slow event. When that is not proof enough — say a slow engine call needs its kernels inspected — the next step captures a trace without restarting the server.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, <code>rlhf/<wbr>verl/<wbr>multi-turn/<wbr>tool_examples/<wbr>profile.md:194-213</code>.

## Step 6 · Capture a trace without a restart

**One sentence.** A running SGLang server starts and stops the torch profiler over two HTTP calls, and nsys offers the same start/stop control, so a trace covers exactly the window being investigated.

### On the stage

- The first orange card is `POST /start_profile`. Optional fields pick the activities (`CPU`, `GPU`, `MEM`, `RPD`), an output directory, a `start_step` to skip warm-up, and `num_steps` to stop automatically; without `num_steps`, profiling runs until told to stop.
- The blue middle card is the server: it keeps serving while recording, for N steps or until the stop call.
- The last card is `POST /end_profile`. Each rank writes one `*.trace.json.gz` file; `merge_profiles` can merge all ranks into one. In the viewer (perfetto or Nsight Systems), pinning a row keeps one rank's kernel line fixed so ranks can be compared while zooming.
- The nsys variant — nsys is the NVIDIA Nsight Systems command-line profiler — launches the server with `nsys profile --start-later`, then `nsys start` and `nsys stop` on the session; the server keeps running between captures.

### On the map of tools

Step 2's event log answers *which event, which request, which turn* is slow. This step's trace answers *what the GPU executed* inside one such window. Ch. 1 Step 4's benchmark numbers answer *how fast the service is* end to end. The three measure different layers; this chapter's comparison in Step 5 changed one variable and read the same kind of measurement before and after.

### Source coverage · not drawn

- **turn distribution · omitted from the stage.** The pinned article's `Turn 分析` section says most requests have only one or two turns. This chapter names that finding here but does not redraw the turn-count plots.

### Next

A trace is useful only when another reader can tell which setup and workload produced it. The next step keeps that evidence in one benchmark record.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, <code>sglang/<wbr>interactive-profiling/<wbr>Interactive_Profiling_cn.md:21-133,175-214</code>.

Further reading: [zero-to-sglang Part I Chapter 5: Introduction to Benchmark](https://zero-to-sglang.datawhale.cc/eng/part1/Chapter5_Introduction_to_Benchmark.html) and [Part IV Chapter 2: Profiling and Trace Analysis](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter2_Profiling-and-Trace-Analysis.html).

## Step 7 · Record what an exact rerun needs

**One sentence.** A benchmark record keeps the question, setup, workload, per-run results and correctness checks together, and leaves unrecorded fields blank.

### On the stage

- The first card names the question. This chapter's training run compares reward and time per step; it does not report serving TTFT or Goodput. Those belong to a different benchmark target.
- The second card turns facts already shown in this chapter into a record. Blue rows hold the reported load and the summarized result. The orange row marks setup and per-run evidence that this chapter has not recorded.
- The last card answers whether another person can exactly rerun the comparison yet. The question marks remain because the record does not contain the full setup, exact inputs and every run's result.
- Blue means a fact reported in this chapter. Orange means a field needed for an exact rerun but not recorded here. A blank is not zero and does not claim that the original authors never logged the field elsewhere.

### Formula and symbols

$$R=(Q,S,W,M,C)$$

Here the tuple means “keep these fields together,” not arithmetic addition.

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | One reproducible benchmark record | This step |
| $Q$ | Question and measurement target | Capability, service performance, an event or a trace |
| $S$ | Runtime setup | Run commit (the exact code version), full command, hardware, model, precision, concurrency, warm-up and seed (fixed random choices) |
| $W$ | Workload | Request set and its input/output length distribution |
| $M$ | Measurements | Success count and every run's metrics, including variation |
| $C$ | Correctness evidence | Reward, expected answers or another output check |

### The numbers on the stage

The reported configuration gives $256\times16=4{,}096$ responses across 8 workers, or $4{,}096÷8=512$ responses per worker. Step 4 used the same inputs to derive 512. The report compares response caps 1,000 and 600 and describes this as its one-variable comparison. It reports the same reward convergence and faster steps, but this chapter has no per-run times to show their spread.

A complete record also checks these fields:

- **Target and layer.** Keep model capability, end-to-end serving, event timing and kernel traces separate. A serving run records TTFT, TPOT, ITL and E2E percentiles together with Throughput and Goodput, using the definitions from Chapter 1. An event log or trace does not replace those measurements.
- **Setup and workload.** Record the code commit, full command, hardware, model, precision, concurrency or request rate, warm-up and seed. Keep the exact request set and both length distributions fixed between the two sides.
- **Runs and correctness.** Record successful runs, every run's measurements and their spread rather than only a mean. For a profiling comparison, repeat the end-to-end measurement with profiling disabled. Keep the reward or expected-answer check beside the speed result.

The orange blanks cover fields not recorded in this chapter. They identify what a reader still needs; they do not convert an unreported value into a zero or a failed experiment.

### Measurement controls · background, not drawn

`Awesome-ML-SYS-Tutorial/sglang/sglang-omni/batch.md` separates independent experiment repeats from requests within one run and compares run-to-run spread. `cpu-first-class-citizen-zh.md` shows that the same commit can slow when other work contends for CPU. These articles motivate recording independent repeats, spread and CPU-contention controls in a real verification record. This chapter did not run those experiments and does not draw their measurements on this step.

### Next

The record now separates timing evidence from missing evidence. The next step asks which fields two trace windows must share before their local durations can be compared.

Sources: [zero-to-sglang Part I Chapter 5: Introduction to Benchmark](https://zero-to-sglang.datawhale.cc/eng/part1/Chapter5_Introduction_to_Benchmark.html), §§2, 4–5; [Part IV Chapter 2: Profiling and Trace Analysis](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter2_Profiling-and-Trace-Analysis.html), §2. The reported GSM8K values come from [`Awesome-ML-SYS-Tutorial@d1f309b4`](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/tree/d1f309b46f81a23e8b6ca0718c05bc897fafacf7), `rlhf/verl/multi-turn/tool_examples/profile.md:187-259`. The measurement-control background comes from `sglang/sglang-omni/batch.md:119-139,221-235` and `sglang/sglang-omni/cpu-first-class-citizen-zh.md`, its CI contention and production-boundary sections.

## Step 8 · Compare the same trace window

**One sentence.** Two traces can be compared only after their request and execution window match, and the final speed and correctness checks happen outside the profiler.

### On the stage

- `RUN 1 · WINDOW` and `RUN 2 · WINDOW` are two runs in a constructed comparison plan, not files supplied by the report. Here, an execution window is one request's selected event on one worker, in one step and turn. Both cards name request A, worker 0, step 67 and turn 2. Neither window card contains a cap. For this plan, RUN 1 uses cap 1,000; RUN 2 uses cap 600. Those assignments belong to the comparison card's config field, not to the window definition.
- The comparison card first labels `config: cap 1000 → 600` as the only planned change. Its first blue row then checks request, worker, step and turn explicitly. The second blue row names the target event and its code location. The orange row moves outside the trace: disable the profiler and recheck reward.
- The formulas name `async_generate` and `sglang_rollout.py`, so the compared event has an identity and a producer. The report supplies no actual before/after trace files or per-run results, so the stage makes no speed claim.
- Blue marks fields held fixed. Orange marks the final checks. The cap appears only on the comparison card as the planned change, not as a window field or a matching-field colour.

### Formula and symbols

$$W=(q,r,s,u,e),\qquad W_1=W_2$$

| Symbol | Meaning | Source |
|---|---|---|
| $W$ | Execution window being compared | This step |
| $q$ | Request identity | Constructed label: request A |
| $r$ | Worker or rank running the request | Step 4: worker 0 |
| $s$ | Training step | Step 4: step 67 |
| $u$ | Model/tool turn inside the request | Step 4's outlier: turn 2 |
| $e$ | Target event | `async_generate`, logged by the Step 2 logger |

The cap is the intended experimental difference, not part of the fields used to identify the same execution window. A real comparison would also keep the request payload and every other setting fixed.

### The numbers on the stage

Step 4 supplies worker 0, step 67 and turn 2. Step 5 supplies cap 1,000 and cap 600. Request A is a placeholder for one chosen request, not an identifier from the report. No durations are assigned to these windows, so there is no local or end-to-end speedup to calculate.

The comparison record has four checks:

1. Match the request, worker or rank, training step, turn and target event. `async_generate` maps to the event logger in `sglang_rollout.py` from Step 2.
2. Compare that local event only inside the same window. A shorter local event does not prove a faster whole run.
3. Disable the profiler, then repeat the end-to-end measurement with per-run times. Keep the reward or expected-answer check beside those times.
4. Name missing evidence. This chapter has no before/after trace files and no per-run results, so it cannot claim a measured improvement from this constructed plan.

### Tool map · background, not all drawn

- A **benchmark** measures end-to-end behavior. A **profiler** records execution. A **trace** contains the recorded events. A **viewer** displays those events. The stage shows benchmark checks and the profiler/trace workflow; the viewer is background from Step 6 and has no stage object.
- This profiler trace is not Dynamo's request tracing. That separate system is not drawn or used in this step.
- Step 7's full setup fields — commit, command, hardware, model, precision, concurrency, warm-up and seed — belong to the benchmark record but are not redrawn on this slide. The same record must accompany both windows.

### Next

Step 9 gives the comparison a real PR. It connects a shorter local trace to all four end-to-end rows instead of claiming a speedup from this constructed plan.

Sources: [zero-to-sglang Part IV Chapter 2: Profiling and Trace Analysis](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter2_Profiling-and-Trace-Analysis.html), §§2.1–2.3; [Part I Chapter 5: Introduction to Benchmark](https://zero-to-sglang.datawhale.cc/eng/part1/Chapter5_Introduction_to_Benchmark.html), §§4–5. The window labels reuse [`profile.md:187-259`](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/blob/d1f309b46f81a23e8b6ca0718c05bc897fafacf7/rlhf/verl/multi-turn/tool_examples/profile.md); the logger location is [`sglang_rollout.py`](https://raw.githubusercontent.com/PrinsYin/verl/f1c6ee60ae701789875b00616e45bd0ae5cb171c/verl/workers/rollout/sglang_rollout/sglang_rollout.py) at `PrinsYin/verl@f1c6ee60`.

## Step 9 · Measure one segment and the whole service

**One sentence.** PR #13587 removes a standalone padding fill from one GPU segment, and the author's end-to-end table shows the 16.7% local saving beside much smaller whole-service gains.

### On the stage

- The header names real PR #13587 and marks it as a different experiment from Step 8's constructed plan. Desktop spells out the request-A plan; the phone title shortens this to `Step 8 plan`. The PR author's local trace and serving rows do not continue request A's cap 1,000 → 600 experiment.
- This BEFORE/AFTER pair covers the old large-buffer branch above 4,096 elements. Smaller buffers already used alignment's internal padding.
- **BEFORE** contains two operation cards. `fill_` is the separate GPU operation that writes an invalid ID into an unused slot. `alignment` is the existing operation that arranges token slots for expert computation.
- **AFTER** appears next. The dashed `gone` card marks the removed standalone call. `align+pad` keeps the required work: alignment still writes the same invalid ID. The operation cards show order, not individual durations.
- The duration bars use one scale. The selected local segment falls from 7.854 μs to 6.544 μs, saving 1.310 μs.
- A constructed padding record stays unchanged across the two states: real IDs `[0,1,2]` plus invalid ID 3 produce `[0,1,2,3]`. Here `numel = 3`, the input token count, so the final 3 is the invalid sentinel rather than a fourth real token. This record explains the mechanism; it is not trace data.
- The service comparison then reveals all four author-reported benchmark rows. `c` is the maximum concurrency, meaning how many requests the server handles together. `before → after` compares output throughput in tokens per second. The planned prompt counts — 5, 20, 80 and 160 — appear with the measurement boundary.
- The final phase says that the removed fill is only a small piece and other work still runs. A schematic bar keeps a small orange fill piece beside the remaining attention, expert computation and communication. Its lengths are illustrative, not measured total-step shares. This is why the local 16.7% saving does not become a 16.7% whole-service gain.
- Orange marks the separate fill call. Blue marks alignment filling the extra slot. Desktop uses red for the current card; the compact phone layout labels the operations directly. All operation cards are redrawn schematics, not the author's screenshots.

### Formula and symbols

$$\Delta t=7.854-6.544=1.310\ \mu s,\qquad p_{local}=\frac{1.310}{7.854}\times100\%=16.7\%$$

$$p_c=\left(\frac{T^{PR}_c}{T^{main}_c}-1\right)\times100\%$$

| Symbol | Meaning | Source |
|---|---|---|
| $\Delta t$ | Time saved in the selected local segment | The PR's trace selections |
| $p_{local}$ | Percentage saved in that segment | $\Delta t$ divided by the before duration |
| $c$ | Maximum concurrency for one benchmark row | The author's benchmark commands |
| $T^{main}_c$ | Output throughput before the change at $c$ | The author's `ds_r1_main` summary |
| $T^{PR}_c$ | Output throughput after the change at $c$ | The author's `ds_r1_pr` summary |
| $p_c$ | Throughput change at $c$ | Derived from the two reported values |

### The numbers on the stage

- $c=1$, 5 prompts: $105.806\rightarrow105.542$ token/s, or −0.25%.
- $c=4$, 20 prompts: $372.914\rightarrow373.976$ token/s, or +0.28%.
- $c=16$, 80 prompts: $1{,}049.407\rightarrow1{,}060.126$ token/s, or +1.02%.
- $c=32$, 160 prompts: $1{,}657.395\rightarrow1{,}675.659$ token/s, or +1.10%.

For the two larger configurations, the stage evaluates $1{,}060.126÷1{,}049.407-1=+1.02\%$ and $1{,}675.659÷1{,}657.395-1=+1.10\%$. It keeps the negative concurrency-1 result and the small concurrency-4 result instead of selecting only favorable rows.

The prompt counts are planned inputs, not reported successful/total counts. The source does not classify null or infinite samples, and it gives no repeated-run distribution. These rows therefore do not establish a stable gain for every workload.

### Measurement boundary

The author's commands use DeepSeek-R1 with TP8, random input and output lengths of 1,000, `random-range-ratio=1`, and five warm-up requests per configuration. The local trace and all four serving rows are author-reported values, not a local rerun. Attention, expert computation and communication still occupy the rest of the model's execution, so the local percentage cannot become the whole-service percentage by itself.

**Mean TPOT · not drawn.** The same source reports 9.067 → 9.164, 10.243 → 10.211, 14.590 → 14.482 and 18.158 → 18.030 ms for the four configurations. This slide compares output throughput only; those TPOT values stay off the stage.

The merge diff passes `True` for `pad_sorted_token_ids`. At the same revision, `sgl-kernel/csrc/moe/moe_align_kernel.cu` fills the padding region with `numel` inside `if (pad_sorted_token_ids)`. This is why the stage says the separate call disappears while the padding work remains.

### Correctness evidence · not drawn

The PR also reports one GSM8K run that completed 1,319 questions with accuracy 0.938 and invalid rate 0. It supplies no paired main/PR accuracy comparison, so it does not prove output equivalence. This evidence stays off the slide.

### Next

The closing recap returns to Step 1's slow tail and Step 8's matched window: check that required work remains, then compare local and end-to-end results. The next chapter changes the resource being measured: requests end and allocated memory returns to its baseline, but reserved memory keeps growing.

Sources: [zero-to-sglang Part IV Chapter 2 §3](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter2_Profiling-and-Trace-Analysis.html); [SGLang PR #13587](https://github.com/sgl-project/sglang/pull/13587) and its [benchmark comment](https://github.com/sgl-project/sglang/pull/13587#issuecomment-3558359315); merge commit [<code>bfcf15a<wbr>129fd4e26ef8d4af140f30cbcf02a6696</code>](https://github.com/sgl-project/sglang/commit/bfcf15a129fd4e26ef8d4af140f30cbcf02a6696), <code>python/sglang/srt/layers/moe/<wbr>fused_moe_triton/<wbr>moe_align_block_size.py:69-81</code> and <code>sgl-kernel/csrc/moe/<wbr>moe_align_kernel.cu</code>, the `pad_sorted_token_ids` branch.
