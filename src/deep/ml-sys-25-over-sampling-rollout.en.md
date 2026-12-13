## Step 1 · Four results versus waiting for all six

**One sentence.** In this failure-free run, over-sampling starts six requests to keep four real results for reward and training without waiting for E and F to finish naturally, but cancellation and result collection still come first.

### On the stage

- Over-sampling starts extra requests toward a target count of task endings. This failure-free example starts six and keeps four real results. A request takes one prompt in and returns one response. Rollout means that the current model writes responses, as defined in Ch. 6 Step 3.
- The locator reads `PROMPT BATCH → ROLLOUT → REWARD → TRAINER`. Ch. 6 Steps 1–4 established the prompt, rollout and reward parts. Ch. 6 Step 7 shows the trainer consuming scored records.
- Six request bars share one time scale. A, B, C and D finish at 1, 2, 3 and 4 seconds; E and F finish at 8 and 9 seconds in this constructed schedule.
- The target card marks the fourth task ending at 4 seconds and points to reward and the trainer. All four endings are real results in this failure-free run. The monitor notices the target at the next constructed poll, 4.1 seconds.
- The wait-for-all card marks the sixth result at 9 seconds. Only this rule waits for E and F to finish naturally. The two cards compare completion times, not total rollout runtime.
- The phase changes first reveal the four early completions, then the two late completions, then the consumer locator and the two stopping rules.

### Formula and symbols

$$t_i=\text{completion time of request }i,\qquad t_4=4\ \mathrm{s},\qquad p=4.1\ \mathrm{s},\qquad t_6=9\ \mathrm{s}$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_i$ | Constructed completion time for request $i$ | This step's six input times |
| $t_4$ | Time when the fourth task ending reaches the target | D, the fourth request |
| $p$ | Next monitor poll after the target | Constructed from the implementation's 0.1-second polling interval |
| $t_6$ | Last completion time when waiting for all six | F, the sixth request |

### The numbers on the stage

| Rule | Requests that must finish | Time shown on the stage |
|---|---|---:|
| Target four endings | A, B, C, D | $t_4=4$ s; monitor poll $p=4.1$ s |
| Wait for all six | A through F | $t_6=9$ s |

The last result comes $9-4=5$ seconds after the fourth result. This does not claim five seconds of total runtime savings. `run_with_cancellation` still waits for task cancellation, engine abort handling, padding construction and `asyncio.gather` before returning.

The locator names the consumers; it does not say that reward or training starts at 4.1 seconds. Steps 4–7 show the gather, padding, masks and reward filtering that must happen first. The trainer consumes the resulting scored records through the RL path established in Ch. 6.

### Source boundary

The source uses a real 0.1-second polling interval, while the six completion times and the 4.1-second poll are constructed for this example. The article motivates over-sampling with long-tail waits but supplies no reproducible timing table. This chapter does not repeat its unsupported speed claim.

### Next

Step 2 starts six request tasks and one monitor, and derives the target of four task endings from a non-default sampling rate.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1155-1177,1179-1213`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/release_log/over_sample.md`, design section.

## Step 2 · Start six tasks and one monitor

**One sentence.** The experiment starts six request tasks and one monitor, then derives a target of four counted task endings rather than four real results.

### On the stage

- A task is one request's work. Six request cards change from waiting to running. The constructed rate 0.8 is the target share of task endings.
- The target card evaluates `int(6 × 0.8) = 4`. The pinned default rate is 1, which targets all six task endings.
- `completed_count` counts task endings, not real results. An ordinary exception is a task error. The monitor is a separate task that watches this counter, not a seventh user request.
- Before the target, a success or ordinary exception increments the counter. A success after the target and a cancellation do not increment it. The real-result count is a separate quantity.
- The final phase has six request tasks and one monitor, with the counter still at zero.

### Formula and symbols

$$T=\operatorname{int}(N_{req}\times r)$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Target number of task endings counted toward stopping | `target_completion` |
| $N_{req}$ | Fixed number of request tasks | Six input requests |
| $r$ | Target share of task endings | Constructed as 0.8; the pinned environment default is 1 |
| $\operatorname{int}$ | Truncate toward zero | Python `int()` in the pinned implementation |

### The numbers on the stage

$$T=\operatorname{int}(6\times0.8)=\operatorname{int}(4.8)=4$$

The pinned default is $r=1$, which would give $T=6$. This chapter deliberately uses 0.8 to leave two requests unfinished at the target. The implementation does not clamp the rate: a sufficiently small positive rate can produce $T=0$. That invalid configuration is **not expanded in this deep dive**.

### Counter boundary

At `sglang_rollout.py:1127-1153`, success and ordinary exception paths increment `completed_count` only while it is below target. A success at or above target returns padding without another increment. `asyncio.CancelledError` returns padding without incrementing the counter. These are pinned implementation branches, not a claim that the source article intended failures to satisfy the target.

### Next

Step 3 uses `completion_lock` to serialize the count check and increment, then shows a late success becoming padding.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:86,1102-1106,1127-1153,1179-1186`.

## Step 3 · Four real results, late L as padding

**One sentence.** A lock serializes the successful workers' count checks, so the first four through that section keep their results; in a separate race, late L becomes padding.

### On the stage

- `completion_lock` allows one task to check and increment `completed_count` at a time. The constructed entry order is A, B, C, D.
- Each of those four rows changes from running to a real result while the count rises from 0 to 4.
- E and F stay running in the main example. Neither becomes padding here.
- L belongs to a separate late-success race. Its card first reads `late success`, then changes to `padding = placeholder` while the main count stays at 4. Step 4 continues with main-example E and F, not L.

### Formula and symbols

$$\text{output}=\begin{cases}\text{real result},&c<T\\\text{padding},&c\ge T\end{cases}$$

$$c<T\implies c\leftarrow c+1$$

| Symbol | Meaning | Source |
|---|---|---|
| $c$ | `completed_count` before the worker's locked check | Shared counter in `process_request_with_monitoring` |
| $T$ | Target count | Four from Step 2 |
| output | Real request result or its padding replacement | Return value of the monitored worker |

### The numbers on the stage

| Locked successful worker | Count before | Count after | Returned value |
|---|---:|---:|---|
| A | 0 | 1 | Real A |
| B | 1 | 2 | Real B |
| C | 2 | 3 | Real C |
| D | 3 | 4 | Real D |
| L, separate late race | 4 | 4 | Padding |

The lock orders the check-and-increment sections, not the engines' completion timestamps. The monitor reads the counter without acquiring this lock; cooperative execution on one event loop is **not expanded in this deep dive**. Exception handling is deliberately deferred to Step 6.

### Next

Step 4 reaches the monitor's next poll, requests cancellation for unfinished E and F, and follows their workers into padding and the completed gather.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1124-1140,1155-1158`.

## Step 4 · Request cancellation, then gather results

**One sentence.** The monitor only requests cancellation for E and F; their workers later catch `CancelledError` and return padding before `gather` can complete, while a separate engine call aborts unrelated work.

### On the stage

- At 4.1 seconds, the monitor wakes with `completed_count = 4 / 4`.
- E and F first change from running to `cancel requested`, one at a time. `task.cancel()` asks Python to throw `CancelledError` into the coroutine on a later event-loop turn; it does not prove that the task has finished.
- The engine separately receives `abort_request(abort_all=True)`. X is an unrelated request on the same engine, and it changes to aborted. This engine path does not mark E or F complete.
- E and F then catch `CancelledError`, one at a time, and each worker returns its own padding request. Their orange requested cards become grey padding cards. The red engine card belongs to the separate abort path.
- Only after both workers have returned padding and the other task results are ready does the stage say `gather completed · 4 real + 2 padding`. `gather` means collecting every task result.

### Formula and symbols

$$E,F\xrightarrow{task.cancel()}\mathrm{cancel\ requested}\xrightarrow{catch\ CancelledError}\mathrm{return\ padding}$$

$$X\xrightarrow{abort\_all=True}\mathrm{aborted}$$

| Symbol | Meaning | Source |
|---|---|---|
| $E,F$ | Unfinished tasks in this batch | Step 3 |
| $\mathrm{cancel\ requested}$ | A request for later cooperative cancellation, not a completed task | CPython 3.12 `Task.cancel` |
| $\mathrm{return\ padding}$ | The worker catches `CancelledError` and returns `_create_padding_request(req)` | `sglang_rollout.py:1141-1145` |
| $X$ | Unrelated work on the same engine | Constructed to show the engine-wide boundary |

### The numbers on the stage

| Order on the stage | Actor | Action | Visible result |
|---|---|---|---|
| Before Step 4 | D | Fourth real result | `count = 4` |
| 4.1 s | Monitor | `task.cancel()`: E → F | 2 cancellation requests; neither task is marked complete |
| Next phase | Monitor and engine | `abort_all=True` | X is aborted on the separate engine path |
| Following phases | E worker, then F worker | Catch `CancelledError` | 2 padding results returned |
| Final phase | `asyncio.gather` | Collect all task results | 4 real + 2 padding = 6 gathered results |

### Source boundary · not drawn on the stage

CPython 3.12 documents that `Task.cancelled()` does not become true immediately after `Task.cancel()`. The wrapped coroutine can clean up, return a value, or raise a different exception. This pinned worker uses the `CancelledError` handler to append the request ID to `aborted_requests` and return padding. The outer gather then collects the six results; its later `isinstance(result, Exception)` fallback handles remaining ordinary exceptions, not this worker's already-returned padding.

The normal request path calls `tool.calc_reward` and `tool.release`, but that sequence has no surrounding `finally`. A cancelled or failed request can bypass it. Tool cleanup and tool-level cancellation are **not expanded in this deep dive**. The stage shows the worker's cancellation-to-padding path, not tool cleanup.

### Next

Step 5 inspects the six gathered rows in original request order, reads the padding masks, and stops the monitor in `finally`.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:175-188,1007-1020,1127-1145,1163-1174,1188-1200`; CPython 3.12 `Lib/asyncio/tasks.py:210-228`.

## Step 5 · Six rows: four real, two padding

**One sentence.** Gathering preserves request positions, replaces cancelled work with masked padding, connects those masks to the model and training loss, and cleans up the monitor without shrinking the batch.

### On the stage

- A through D remain real results. E and F arrive from Step 4's completed gather as padding, so this step starts with six rows in request order and inspects their fields.
- Each padding row has four pad IDs in this constructed example, plus `response_attention_mask = [0,0,0,0]` and `response_loss_mask = [0,0,0,0]`. Four is this example's configured response length, not a universal request length.
- The first consumer chain reads `response_attention_mask → attention_mask → model`. The rollout worker concatenates response attention with prompt attention, and the actor's model reads the combined mask. Its zeros hide these four padding positions.
- The second chain reads `response_loss_mask → final response_mask → training loss`. The rollout batch assigns `response_loss_mask` to `response_mask`; the stage calls it final to match Ch. 21 Step 6. Zero positions contribute no policy-loss terms. This step does not claim another mask multiplication.
- `Ch. 21 Step 6` is the visible reference for both consumers and for the worker multiplication shown there. Zero masks do not prove every loss aggregator ignores the whole row.
- The final `finally` cancels and awaits the monitor. The batch itself is not reduced to four rows.

### Formula and symbols

$$R=R_{real}+R_{pad}=4+2=6$$

$$\mathbf{a}_{pad}=\mathbf{l}_{pad}=\mathbf{m}_{pad}=[0,0,0,0]$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Output rows after gathering | Six original request positions |
| $R_{real}$ | Rows containing real results | A through D |
| $R_{pad}$ | Rows replaced by padding | E and F |
| $\mathbf{a}_{pad}$ | Response attention for a padding row | `_create_padding_request` |
| $\mathbf{l}_{pad}$ | Response loss mask for a padding row | `_create_padding_request` |
| $\mathbf{m}_{pad}$ | Final `response_mask` delivered to training loss | Rollout batch assignment from `response_loss_mask` |

### The numbers on the stage

| Field | Real row | Padding row |
|---|---|---|
| Response | Request result | Four pad IDs: `p p p p` |
| `response_attention_mask` | Real response positions | `0 0 0 0` |
| `response_loss_mask` | Supervised positions | `0 0 0 0` |
| Final `response_mask` | Positions entering policy loss | `0 0 0 0` |
| Row count | 4 | 2 |

At `sglang_rollout.py:1302-1307,1341-1371`, response attention joins prompt attention in `attention_mask`, and `response_loss_mask` becomes the batch's `response_mask`. The actor reads that combined attention at `dp_actor.py:237-263` and passes `response_mask` into policy loss at `:405-434`. The loss implementation multiplies per-token losses by this mask at `core_algos.py:703-736,764-765`. These are the two consumers named on the stage; Ch. 21 Step 6 introduced the same paths with its worker multiplication.

`asyncio.gather` preserves input task order, and the implementation then sorts by `(batch_data_id, rollout_offset)`. Cancelled workers catch `asyncio.CancelledError` and return padding themselves; ordinary exceptions also become padding in the worker. The outer `isinstance(result, Exception)` fallback is not a claim about `CancelledError`, which derives from `BaseException` in the pinned Python era.

### Source boundary

This constructed run uses `calculate_log_probs=False`. Padding sets `output_token_ids` and `rollout_log_probs` to `None`, but the enabled batching path slices those fields. The chapter does not claim that path succeeds. Loss aggregation and GRPO group-size effects are **not expanded in this deep dive**.

### Next

Step 6 uses a separate failure example to show an ordinary exception incrementing the target counter before cancellation.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1127-1153,1182-1215,1279-1282,1302-1307,1341-1371,1402-1478`, `verl/workers/actor/dp_actor.py:237-263,405-434`, and `verl/trainer/ppo/core_algos.py:703-736,764-765`; Python 3.10 `asyncio.CancelledError` documentation.

## Step 6 · Count 4, but only 3 real results

**One sentence.** An ordinary exception counts as a completed task before the target, so four counted terminal events can contain only three real results.

### On the stage

- This is a separate constructed failure example. A succeeds, B raises an exception, C and D succeed, and the counter reaches 4.
- B becomes padding and still increments the count from 1 to 2. The counter measures terminal events, not successful results.
- E and F are cancelled after the target and become padding too. The final six rows contain three real results and three padding rows.
- A success or ordinary exception after the target would not increment the counter. Cancellation never increments it. This example places B before the target.

### Formula and symbols

$$c<T,\quad \text{success}\implies(c\leftarrow c+1,\ \text{real})$$

$$c<T,\quad \text{exception}\implies(c\leftarrow c+1,\ \text{padding})$$

| Symbol | Meaning | Source |
|---|---|---|
| $c$ | Count before the terminal event | `completed_count` |
| $T$ | Target count | Four from Step 2 |
| success | `_async_rollout_a_request` returned a result | Real-result branch |
| exception | Ordinary exception raised by request work and caught by `except Exception` | Exception handler |

### The numbers on the stage

| Terminal event | Count after | Real rows so far | Returned value |
|---|---:|---:|---|
| A succeeds | 1 | 1 | Real A |
| B raises an exception | 2 | 1 | Padding |
| C succeeds | 3 | 2 | Real C |
| D succeeds | 4 | 3 | Real D |
| E and F are cancelled | 4 | 3 | Two more padding rows |

The final output is $3$ real $+3$ padding $=6$ rows. The target was 4 terminal events, not 4 real results. This is an implementation edge case, not evidence that the article intended failures to satisfy the target.

### Next

Step 7 returns to the failure-free run and calculates the implemented reward mean from the four non-empty responses.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1127-1153`.

## Step 7 · Four rows enter the reward mean

**One sentence.** The implemented training reward mean sums rewards only from rows with response tokens, so its denominator is four rather than six.

### On the stage

- This returns to the failure-free run: A, B, C and D have four constructed response tokens each, while padding rows E and F have none.
- The 1 and 0 rewards are constructed answer-quality scores. They reuse Ch. 6 Step 4's `answer + label → reward` relationship: a checker compares the answer with its expected label. This step supplies the teaching values directly; it does not run that checker.
- `critic/rewards/mean` is a logging metric key for the mean calculated here. It is not a critic model's output or a training loss.
- The filter keeps a row when its `response_attention_mask` sum is positive. E and F change from padding to excluded; their rewards do not enter this mean.
- The pinned metric sums the four real rewards, $1+0+1+0=2$, and divides by four non-empty rows to get $0.50$.
- The separate $2\div6\approx0.33$ card is a counterfactual: it would apply only if the two padding rows contributed zero rewards to the same denominator. It is **not the pinned metric**.
- The final question asks whether this completed-only mean can describe all six requests.

### Formula and symbols

$$\ell_i=\sum_j a_{ij},\qquad K=\{i:\ell_i>0\}$$

$$\bar r_K=\frac{\sum_{i\in K}r_i}{|K|}$$

| Symbol | Meaning | Source |
|---|---|---|
| $a_{ij}$ | Response attention at token $j$ of row $i$ | `attention_mask`, sliced by `_compute_response_info` |
| $\ell_i$ | Number of response tokens in row $i$ | Sum of that row's response attention |
| $K$ | Rows included in the score and reward statistics | `non_aborted_mask` |
| $r_i$ | Constructed answer-quality reward for row $i$; the implementation sums `token_level_rewards` | This step's 1/0 teaching values; Ch. 6 Step 4's answer-plus-label relationship; `sequence_reward` |
| $\bar r_K$ | Mean reward over non-empty rows | Logging key `critic/rewards/mean`, not critic output or loss |

### The numbers on the stage

| Case | Response tokens | Reward calculation |
|---|---|---|
| Pinned metric | A–D: 4 each; E–F: 0 and excluded | $(1+0+1+0)\div4=0.50$ |
| Counterfactual | All six rows counted; E–F assigned zero reward | $(1+0+1+0+0+0)\div6\approx0.33$ |

The implementation computes `sequence_reward` before selecting `non_aborted_sequence_reward`. It uses response attention to find empty responses; this filter is not a claim about every loss aggregator.

### Empty-set and interpretation boundaries

If $K=\varnothing$, the pinned code provides no default reward. It computes the score statistics first: `score_max = torch.max(non_aborted_sequence_score)` at line 134 raises on the empty selection before the reward reductions run. No `critic/rewards/mean` result is returned, so this chapter does not invent zero or another fallback. The stage keeps four non-empty rows.

Other metrics, validation behavior and loss aggregation are **not expanded in this deep dive**.

### Next

Step 8 asks what the completed-only mean can say about all six requests when the excluded requests may be harder.

Sources: `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/trainer/ppo/metric_utils.py:59-76,104-139`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/release_log/over_sample.md`, design section, metric discussion item 3.

## Step 8 · What the completed mean leaves out

**One sentence.** A completed-only mean can overstate all six requests when the excluded requests have lower rewards.

### On the stage

- The four completed rewards remain $1,0,1,0$, so the implemented metric remains $2\div4=0.50$.
- E and F have no real results. Their true rewards are unknown; the pinned metric excludes them.
- The all-six formula $(2+r_E+r_F)\div6$ is an interpretation aid, not a second implemented metric.
- The constructed zero case sets $r_E=r_F=0$, producing $2\div6\approx0.33<0.50$. It demonstrates a possible direction, not a measured result.
- If the excluded pair's mean is below $0.50$, the all-six mean is below $0.50$ too.

### Formula and symbols

$$\bar r_K=0.50,\qquad \bar r_6=\frac{2+r_E+r_F}{6}$$

$$\bar r_6<0.50\iff r_E+r_F<1\iff\frac{r_E+r_F}{2}<0.50$$

| Symbol | Meaning | Source |
|---|---|---|
| $\bar r_K$ | Mean over the four non-empty rows | Step 7's implemented metric |
| $r_E,r_F$ | Unobserved real rewards for the cancelled requests | Unknown in this constructed run |
| $\bar r_6$ | Counterfactual mean over all six real rewards | Interpretation aid, not the pinned metric |

### The numbers on the stage

| Case | Excluded rewards | Result |
|---|---|---|
| Pinned metric | Excluded | $2\div4=0.50$ |
| All six, unknown | $r_E,r_F$ not observed | $(2+r_E+r_F)\div6$ is unknown |
| Constructed zero case | $r_E=r_F=0$ | $2\div6\approx0.33<0.50$ |

For the threshold, $(2+r_E+r_F)\div6<0.50$ is equivalent to $r_E+r_F<1$. Dividing that pair sum by two gives the equivalent condition that the excluded pair's mean is below $0.50$.

### Interpretation boundary

The source article says aborted requests often have more turns and may be harder, with lower rewards than completed requests. Dropping that non-random subset can make the training reward look too high. The zero case illustrates this direction; it does not assign real zero rewards to E and F or claim the pinned metric includes them.

The article's claimed validation alignment has no reproducible measurement table here and is not presented as a verified result. Other selection mechanisms and validation behavior are **not expanded in this deep dive**.

### Next

The chapter closes on the distinction between an implemented completed-only metric and the unobserved all-six result. It makes no performance or production recommendation.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/release_log/over_sample.md`, design section, metric discussion item 3; `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/trainer/ppo/metric_utils.py:124-139`.
