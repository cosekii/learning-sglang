## Step 1 · Work already admitted uses an allowance

**One sentence.** Five accepted results and three running tasks already occupy eight of the twelve version-0 slots, so new submissions need a gate.

### On the stage

- `running` means a task that the runner accepted but has not finished. `accepted` counts completed trajectories cumulatively, even after a trainer consumes them. `enqueued` counts pending inputs and is named `E`.
- The producer submits t1–t5 while the trainer works. They become accepted results, then t6–t8 start under version 0. The final frame has `A=5`, `R=3`, and `A+R=8`.
- The last ledger writes both limits. `run` counts remaining concurrent executions; `stale` counts remaining accepted-or-running work under the version allowance. `capacity` takes the smaller value.
- t9 is only an incoming card. It has not entered the pending-input queue and does not change `E`, `R`, or capacity.

### Formula and symbols

$$c_{run}=\max(1,C)-R,\qquad c_{stale}=(\eta+v+1)\max(1,B)-(A+R),\qquad c=\min(c_{run},c_{stale})$$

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

The empty-state inset is $c=\min(10,(2+0+1)\times4)=10$. The current state is $c_{run}=10-3=7$ and $c_{stale}=(2+0+1)\times4-(5+3)=4$, so $c=4$.

A fifth hypothetical submission beyond the four available slots would make $A+R=13$ and $c_{stale}=12-13=-1$. This counterfactual is not drawn. The producer admits only while $c>0$; the source does not clamp a negative result to zero.

### Next

The next step follows t9 through a failed and a successful `runner.submit`. Only the successful path moves it from `enqueued` to `running`.

Sources: `areal/core/staleness_manager.py:77-111,121-128`; `areal/api/io_struct.py:221-226`; `areal/tests/test_staleness_manager.py:58-75`; `Awesome-ML-SYS-Tutorial/rlhf/areal/code-walk-through_EN.md:129-225,746-822`. All are pinned to `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b` except the Awesome guide.

## Step 2 · Successful submission spends the slots

**One sentence.** Only a successful `runner.submit` moves a pending input into `running`; four successful submissions spend the four available slots.

### On the stage

- `submit_task_input(t9)` first appends t9 to `_pending_inputs` and increments `E`. This does not change `R` or capacity.
- The constructed full-runner branch raises `TaskQueueFullError`. The dispatcher returns t9 with `appendleft`, so `E=1` and `R=3` remain. No `on_rollout_submitted` callback occurs.
- The retry succeeds, then `on_rollout_submitted` decrements `E` and increments `R`. t10, t11, and t12 repeat that successful transition.
- The final frame has `A=5`, `R=7`, `E=0`, and `capacity=0`. The four slots are consumed only after all four submissions succeed.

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
