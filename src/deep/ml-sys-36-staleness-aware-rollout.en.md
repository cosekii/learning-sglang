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
