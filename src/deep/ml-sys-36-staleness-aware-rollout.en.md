## Step 1 · Generation and training overlap

**One sentence.** The producer and trainer work at the same time, so an admission gate limits accepted-plus-running work; five accepted and three running tasks leave four of twelve slots.

### On the stage

- The opening map follows `producer → admission gate → runner → results → trainer → weight update`. **Async** means the producer can keep generating while the trainer works. The warning line makes the risk explicit: without the gate, `A+R` can keep growing before a weight update.
- `A (accepted)` is the cumulative count of completed, accepted trajectories. It does not decrease when the trainer consumes a result. `R (running)` counts submitted but unfinished tasks. `E (enqueued)` counts pending inputs that are not running yet.
- The producer submits t1–t5 while the trainer works. They become accepted results, then t6–t8 start under version 0. The final frame has `A=5`, `R=3`, `E=0`, and `A+R=8`.
- The capacity phase writes two limits in plain labels: `concurrent left` is the remaining execution room, and `version left` is the remaining accepted-or-running allowance. `capacity` takes the smaller value. The next phase reveals only t9.
- t9 is only an incoming card. It has not entered the pending-input queue and does not change `E`, `R`, or capacity. The phone stage carries the same map, counter definitions, task IDs, and ledger in compact rows. Its top line expands `B`, `C`, and `eta`; its compact phase line shows the unbounded-`A+R` risk, the version limit, admitted count, and remaining capacity.

The gate bounds admitted work only. This step makes no claim about training quality or an optimal version-lag setting.

### Formula and symbols

$$c=\min\bigl(C-R,\;(\eta+v+1)B-(A+R)\bigr)$$

This constructed example has $B=4>1$ and $C=10>1$, so the source's $\max(1,B)$ and $\max(1,C)$ simplify to $B$ and $C$.

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Consumer batch size, 4 in this constructed manager | `StalenessManager` argument `consumer_batch_size` |
| $C$ | Maximum concurrent rollouts, 10 | `max_concurrent_rollouts` argument |
| $\eta$ | Allowed version lag, 2 | `max_staleness`, populated from `max_head_offpolicyness` |
| $v$ | Current policy version | The rollout engine's `VersionProvider` |
| $A$ | Cumulative accepted completions | `RolloutStat.accepted` |
| $R$ | Submitted but unfinished tasks | `RolloutStat.running` |
| $c$ | New submissions currently allowed | `StalenessManager.get_capacity()` |

### The numbers on the stage

The empty-state inset is $c=\min(10,(2+0+1)\times4)=10$. The current state has $A+R=5+3=8$, concurrent left $=10-3=7$, and version left $=(2+0+1)\times4-8=4$, so $c=4$ and four slots remain.

A fifth hypothetical submission beyond the four available slots would make $A+R=13$ and version left $=12-13=-1$. This counterfactual is not drawn. The producer admits only while $c>0$; the source does not clamp a negative result to zero.

### Next

The next step follows t9 through a failed and a successful `runner.submit`. Only the successful path moves it from `enqueued` to `running`.

Sources: `areal/core/staleness_manager.py:77-111,121-128`; `areal/core/workflow_executor.py:306-338,865-980`; `areal/experimental/trainer/rl.py:263-297,345-346`; `areal/api/io_struct.py:221-226`; `areal/tests/test_staleness_manager.py:58-75`; `Awesome-ML-SYS-Tutorial/rlhf/areal/code-walk-through_EN.md:129-225,746-822`. All are pinned to `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b` except the Awesome guide.

## Step 2 · Successful submission spends the slots

**One sentence.** Only a successful `runner.submit` moves a pending input into `running`; four successful submissions spend the four available slots.

### On the stage

- `submit_task_input(t9)` first appends t9 to `_pending_inputs` and increments `E`. This does not change `R` or capacity.
- The constructed runner input queue reaches its separate `max_queue_size`, which is not the `C=10` rollout concurrency cap. The branch raises `TaskQueueFullError`. The dispatcher returns t9 with `appendleft`, so `E=1` and `R=3` remain. No `on_rollout_submitted` callback occurs.
- The retry succeeds, then `on_rollout_submitted` decrements `E` and increments `R`. t10, t11, and t12 repeat that successful transition.
- The final frame has `A=5`, `R=7`, `E=0`, and `capacity=0`. The four slots are consumed only after all four submissions succeed. The compact phone stage keeps the same counters, capacity terms, action, and all four new task cards above the caption and controls. The closing note distinguishes t12's state: it is running, not accepted, so cumulative `A` stays 5.

### Formula and symbols

$$E_{after}=E_{before}-1,\qquad R_{after}=R_{before}+1\qquad\text{only after a successful submit}$$

| Symbol | Meaning | Source |
|---|---|---|
| $E$ | Inputs waiting in `_pending_inputs` | `on_rollout_enqueued` and `on_rollout_submitted` |
| $R$ | Tasks successfully submitted and unfinished | `on_rollout_submitted` |
| $c$ | Current admission capacity | Step 1's two-term formula |

A failed submit performs none of these manager transitions. Enqueueing changes only $E$, which is absent from the capacity formula.

### The numbers on the stage

The failure holds $(E,R)=(1,3)$. The first success changes it to $(0,4)$. The next three successes produce $(E,R)=(1,4)\rightarrow(0,5)$, $(1,5)\rightarrow(0,6)$, and $(1,6)\rightarrow(0,7)$. Capacity therefore goes $4\rightarrow3\rightarrow2\rightarrow1\rightarrow0$.

### Next

Rejecting t12 frees one staleness slot. The next step refills it with t13, then shows why accepted completions do not reopen admission.

Sources: `areal/core/workflow_executor.py:306-338,384-399,473-487`; `areal/core/staleness_manager.py:113-128`; `areal/core/async_task_runner.py:490-539`. All are pinned to `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`.

## Step 3 · Rejection frees one slot

**One sentence.** Rejecting t12 opens one slot for t13; accepting t6–t10 only moves tasks from `running` to cumulative `accepted`.

### On the stage

- Rejecting t12 returns `None`, meaning that no usable training result was returned. `on_rollout_rejected` decrements `R` and increments `J`, giving `A=5,R=6,J=1` and `capacity=1`. The rejected t12 card remains visible through every later phase.
- t13 enters pending input and then submits successfully, returning to `R=7` and `capacity=0`. The two cards make the replacement visible: t12 was rejected, then t13 took the open slot.
- Accepting t6, t7, t8, t9, and t10 increments `A` and decrements `R` each time. `A+R` stays 12 and version left stays 0, although concurrent left rises. The accepted lane puts the newest card first so the current transition stays visible. The running lane keeps the remaining IDs and marks omitted cards with `+N`.
- The final frame has `A=10`, `R=2`, and `J=1`. t11 and t13 are still running. t10 is the first accepted card, the rejected t12 card stays beside them, and the closing note preserves `t12 submitted → rejected None → t13 refilled the slot`.

### Formula and symbols

$$R_{reject}=R-1,\qquad J_{reject}=J+1,\qquad A_{reject}=A$$
$$R_{accept}=R-1,\qquad A_{accept}=A+1,\qquad A_{accept}+R_{accept}=A+R$$

| Event | Effect on capacity | Source |
|---|---|---|
| Reject one running result | Frees one unit in both capacity terms | `on_rollout_rejected` |
| Accept one running result | Frees concurrency only; `A+R` is unchanged | `on_rollout_accepted` |
| Submit a replacement | Consumes the reopened unit in both terms | Step 2's successful-submit rule |

### The numbers on the stage

Before rejection, $c=\min(10-7,12-(5+7))=0$. After rejection, $c=\min(10-6,12-(5+6))=1$. Refilling t13 returns $c$ to 0. Acceptance then walks $(A,R)$ from $(5,7)$ to $(10,2)$, so every state has $A+R=12$ and version left $=0$.

### Next

The next step sorts results by task `create_time`, selects the oldest four, requeues the excess, and shuffles only the selected four. Consuming them does not decrement `accepted`.

Sources: `areal/core/staleness_manager.py:121-146`; `areal/core/workflow_executor.py:865-980`; `areal/tests/test_staleness_manager.py:560-581`. All are pinned to `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`.

## Step 4 · Oldest first, shuffle only the batch

**One sentence.** A direct `rollout.wait(4)` selects the four oldest results by task `create_time`, requeues seven, and shuffles only the selected four without decrementing `accepted`.

### On the stage

- Eleven results arrive in constructed completion order `t3,t1,t5,t2,t4,t12,t6,t7,t8,t9,t10`. The t12 result is `None`; t11 and t13 are still running and are absent.
- `wait_results(count=4)` drains the results and sorts them by the runner task's `create_time`, giving `t1,t2,t3,t4,t5,t6,t7,t8,t9,t10,t12`. This is not completion order.
- The oldest four are t1–t4. The other seven requeue in sorted order: t5–t10 and t12.
- A constructed permutation `[2,0,3,1]` changes only the selected order to `[t3,t1,t4,t2]`. The direct wait returns those four accepted trajectories. `A=10` and `R=2` remain unchanged.
- The closing notes preserve three distinctions: `11 results = 10 accepted + t12 None`; selecting four leaves seven pending while cumulative `A` stays 10; oldest-first chooses the members and the shuffle changes only their internal order. A separate note labels this as a constructed direct wait, not the trainer's usual one-result-at-a-time path that skips `None`.

### Formula and symbols

$$D=\operatorname{sort}_{create\_time}(R_{completed}),\qquad selected=D[:4],\qquad requeued=D[4:]$$
$$A_{after}=A_{before}=10,\qquad |requeued|=11-4=7$$

| Symbol | Meaning | Source |
|---|---|---|
| $D$ | Results sorted by runner task creation time | `BatchTaskDispatcher.wait_results` |
| $selected$ | Oldest four results | $D[:B]$ with $B=4$ |
| $requeued$ | Excess results restored in sorted order | $D[B:]$ |
| $[2,0,3,1]$ | Constructed stand-in for selected-only `random.shuffle` | Teaching permutation, not a seeded run |

### The numbers on the stage

The selected input is `[t1,t2,t3,t4]`. Applying index 2, then 0, 3, and 1 gives `[t3,t1,t4,t2]`. The requeued list stays `[t5,t6,t7,t8,t9,t10,t12]`. Result storage drops from 11 to 7, but cumulative `accepted` stays 10.

The stage uses a **constructed direct `rollout.wait(4)`** to expose selection. `PPOTrainer.train` instead calls `actor.prepare_batch`, which reaches `active_submit_and_wait`, normally calls `wait_results(count=1)`, and skips `None` until it has enough accepted results. The stage does not claim that the trainer fetches four results, including `None`, as one PPO batch.

### Next

In the chapter's constructed handoff, the trainer receives `[t3,t1,t4,t2]` as its input. The next step shows that input being consumed, then pauses rollout, updates weights, and sets version 1. The version increment, not result consumption, opens four new slots.

Sources: `areal/core/workflow_executor.py:489-611,1017-1038`; `areal/core/async_task_runner.py:34-50,440-466`; `areal/experimental/trainer/rl.py:193-204`. All are pinned to `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`.

## Step 5 · Set the version, then resume

**One sentence.** `set_version(1)` raises the cumulative allowance by four while submission is paused; `resume` reopens submission, and result draining follows.

### On the stage

- The first direct wait has already reduced pending results from 11 to 7. In the constructed handoff, `actor.ppo_update` consumes `[t3,t1,t4,t2]`; cumulative `accepted` stays 10.
- `rollout.pause()` blocks new submissions without cancelling t11 or t13. `actor.update_weights` completes with `v=0`, `A=10`, `R=2`, and seven pending results unchanged.
- t11 and t13 then finish accepted at constructed points. The manager reaches `A=12,R=0`, but their results are `done-awaiting-drain`, not new entries in the result queue.
- `rollout.set_version(1)` changes `v` and raises the cumulative allowance from 12 to 16, giving capacity 4 while `paused=true`. It does not wake the producer. `resume` first clears pause and reopens submission with seven results still pending; capacity 4 came from `set_version`, not `resume`.
- The runner and fetch loop then drain t11 and t13, appending them after the old seven in the pending-results queue: `7+2=9`. The final frame retains the consumed input, the version allowance, and all nine pending results. The pinned trainer also saves, checkpoints, evaluates, and logs statistics between version setting and resume. Those operations stay off the stage.

### Formula and symbols

$$L(v)=(\eta+v+1)B,\qquad L(1)-L(0)=B=4$$

| Symbol | Meaning | Source |
|---|---|---|
| $L(v)$ | Accepted-plus-running ceiling at version $v$ | `StalenessManager.get_capacity` |
| $v$ | Rollout policy version | `RemoteInfEngine.set_version` |
| `done-awaiting-drain` | Workflow finished and manager updated, result not yet drained | `AsyncTaskRunner._run_async_loop` |
| `paused` | New submission and runner-side completion processing are held | Dispatcher and runner pause state |

### The numbers on the stage

The first direct wait leaves $11-4=7$ pending results. Weight loading leaves $v=0$ and $(A,R)=(10,2)$ unchanged. The two completions then produce $(A,R)=(12,0)$, so $c=\min(10,(2+0+1)\times4-12)=0$ before the version change.

`set_version(1)` raises $L(0)=12$ to $L(1)=16$, so $c=\min(10,(2+1+1)\times4-12)=4$ even while submission is paused. It resets no counter and does not wake the producer. Immediately after `resume`, seven results remain pending. Draining then appends t11 and t13 after the old seven: $7+2=9$.

### Next

Version 1 admits t14–t17. Their submissions fill the allowance, and their accepted completions keep it full while bringing `A` to 16.

Sources: `areal/experimental/trainer/rl.py:263-297,345-346`; `areal/core/workflow_executor.py:435-452`; `areal/core/async_task_runner.py:343-368,641-657`; `areal/core/remote_inf_engine.py:441-449,535-558`; `areal/core/staleness_manager.py:97-111`. All are pinned to `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`.

## Step 6 · Four new tasks fill the version-1 allowance

**One sentence.** Version 1 admits t14–t17, whose submissions fill the allowance; their accepted completions raise cumulative `A` to 16 while keeping capacity at 0.

### On the stage

- The producer submits t14, t15, t16, and t17 one at a time. `A` stays 12 while `R` rises to 4 and capacity falls from 4 to 0.
- Accepting those four tasks moves each one from `R` to cumulative `A`. `A+R` stays 16, so version left and capacity remain 0. Submissions filled the allowance; completions keep it full.
- The final frame has `A=16`, `R=0`, and 13 pending results: nine old results plus t14–t17.

### Formula and symbols

$$A_{final}=12+4=16,\qquad R_{final}=4-4=0,\qquad \text{version left}=(2+1+1)\times4-16=0$$

| State | Meaning | Source |
|---|---|---|
| $A=12,R=4$ | Four new submissions have spent the allowance | Successful-submit callback |
| $A=16,R=0$ | All four have finished accepted | Acceptance callback |
| 13 results | Nine old results and four new accepted results | Result queue after resume and the four completions |

### The numbers on the stage

Submission walks $R$ from 0 to 4 and capacity from 4 to 0. Acceptance then walks $(A,R)$ through $(13,3)$, $(14,2)$, $(15,1)$, and $(16,0)$. Every acceptance preserves $A+R=16$ and version left $=0$.

### Next

A second direct wait selects t5–t8 and shuffles them to `[t7,t5,t8,t6]`. The trainer consumes that accepted batch before version 2 opens another four slots.

Sources: `areal/core/staleness_manager.py:97-111,121-146`; `areal/core/workflow_executor.py:306-338,865-980`. All are pinned to `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`.

## Step 7 · Consumption does not open slots

**One sentence.** The trainer consumes the next four accepted results, and version 2 opens four new slots while cumulative `accepted` stays 16.

### On the stage

- Thirteen results wait under version 1. A second constructed direct `rollout.wait(4)` sorts them by task `create_time`, selects t5–t8, and requeues nine results in sorted order.
- The same constructed permutation `[2,0,3,1]` shuffles only the selected four to `[t7,t5,t8,t6]`. The direct wait returns those accepted trajectories; `A=16`, `R=0`, and capacity 0 do not change. Rejected t12 remains among the other nine results as `None`, which the trainer path skips.
- In the constructed handoff, `actor.ppo_update` consumes that input. Consumption leaves cumulative `accepted` at 16, so it does not reopen the staleness gate.
- The trainer pauses rollout and updates weights while the version remains 1. `set_version(2)` then raises the allowance from 16 to 20 and opens four slots while submission is still paused. `resume` reopens submission with nine results still pending.
- The closing frame keeps the causal chain visible: selected results become trainer input, consumption leaves `A=16`, and the version update opens capacity. The version ceilings are 12, 16, and 20 for v0, v1, and v2.
- A constructed trace records version age. t1–t4 were generated under v0 and consumed while rollout was at v0, so their training-time lag was 0. t5–t8 were also generated under v0, but the trainer consumed them while rollout was at v1, so their lag was 1. t9 remains pending; its row uses the current rollout version, so `set_version(2)` changes its lag from 1 to 2. The consumed rows keep their historical training-time versions instead of advancing with t9.
- The final t9 row names `token x` as the token Ch. 37 takes from this pending result. The final footnote asks how its v0 generation and v2 score lead to loss.
- The swatch key gives each colour one meaning: blue sorts results, orange marks results selected for training, red marks weights or the version, and grey marks queued results.

### Formula and symbols

$$A_{after}=A_{before}=16,\qquad |results_{after}|=13-4=9$$
$$L(2)-L(1)=(2+2+1)B-(2+1+1)B=B=4$$
$$\mathrm{lag}=v_{\mathrm{rollout}}-v_{\mathrm{generated}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $A$ | Cumulative accepted completions, including consumed results | `RolloutStat.accepted` |
| $L(v)$ | Accepted-plus-running ceiling at version $v$ | Step 1's capacity formula |
| $B$ | Trainer batch size, 4 in this manager | `consumer_batch_size` |
| $results$ | Pending results before the second direct wait | Step 6's nine old results plus t14–t17 |
| $\mathrm{lag}$ | Rollout version minus the version that generated the result | Constructed trace on this step |

### The numbers on the stage

The second wait selects four of thirteen results and requeues $13-4=9$. Before the version update, $c=\min(10,(2+1+1)\times4-16)=0$. After `set_version(2)`, $c=\min(10,(2+2+1)\times4-16)=4$. Consumption alone leaves the first calculation unchanged.

The constructed trace gives t1–t4 a lag of $0-0=0$, t5–t8 a lag of $1-0=1$, and pending t9 a final lag of $2-0=2$. These are training-time or pending versions from this teaching trace, not a general proof about staleness.

The direct wait is a **constructed selection example**, not a claim that `actor.prepare_batch` fetches four results in one call. The pinned `PPOTrainer.train` path uses `active_submit_and_wait`, normally waiting for one accepted result at a time and skipping `None`. Saving, evaluation, statistics, off-policy loss, and partial-request lifecycle handling are not expanded in this chapter.

### Next

Ch. 37 Step 1 takes `token x` from pending result t9 and answers the stage's v0→v2 loss question. This chapter's admission account closes with two separate events: trainer consumption removes results from pending storage but does not reduce `accepted`; a weight-version update increases the accepted-plus-running ceiling by $B$ and can reopen submission after `resume`.

Sources: `areal/core/workflow_executor.py:489-611,1017-1038`; `areal/experimental/trainer/rl.py:193-297,345-346`; `areal/core/staleness_manager.py:97-111`; `Awesome-ML-SYS-Tutorial/rlhf/areal/code-walk-through_EN.md:129-225,504-611,746-822`. All code paths are pinned to `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`; the guide is a reading aid.
