## 第 1 步 · 已准入的工作也会占用额度

**一句话。** 5 个 accepted 和 3 个 running 已占 v0 十二格中的八格，所以新提交需要闸门。

### 图上是什么

- `running` 是 runner 已接收但尚未完成的任务。`accepted` 累计已经接受的完成结果，trainer 消费后也不减。`enqueued` 是等待提交的输入，记作 `E`。
- producer 在 trainer 工作时提交 t1–t5。它们成为 accepted 结果，随后 t6–t8 在 v0 下启动。末相为 `A=5`、`R=3`、`A+R=8`。
- 末相账本写出两项限制。`run` 是还能并发执行的任务数，`stale` 是当前版本额度还能容纳的 accepted 或 running 工作数，`capacity` 取两者较小值。
- t9 只是一张新请求卡。它尚未进入 pending-input 队列，不改变 `E`、`R` 或 capacity。

### 公式与符号

$$c_{run}=\max(1,C)-R,\qquad c_{stale}=(\eta+v+1)\max(1,B)-(A+R),\qquad c=\min(c_{run},c_{stale})$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 消费者批次大小，本例为 4 | `StalenessManager` 的 `consumer_batch_size` 参数 |
| $C$ | 最大并发 rollout 数，本例为 10 | `max_concurrent_rollouts` 参数 |
| $\eta$ | 允许的版本差，本例为 2 | `max_staleness`，来自 `max_head_offpolicyness` |
| $v$ | 当前 policy 版本 | rollout engine 的 `VersionProvider` |
| $A$ | 累计 accepted 完成数 | `RolloutStat.accepted` |
| $R$ | 已提交但未完成数 | `RolloutStat.running` |
| $c$ | 当前还能提交多少任务 | `StalenessManager.get_capacity()` |

### 代入图上的数

空历史的插图给出 $c=\min(10,(2+0+1)\times4)=10$。当前状态为 $c_{run}=10-3=7$，$c_{stale}=(2+0+1)\times4-(5+3)=4$，所以 $c=4$。

若假想再提交第 5 个任务，$A+R$ 会达到 13，$c_{stale}=12-13=-1$。这个反例没有画出。producer 只在 $c>0$ 时提交；源码不会把负数截成 0。

### 接下来

下一步跟随 t9 经历一次失败和一次成功的 `runner.submit`。只有成功路径会把它从 `enqueued` 移入 `running`。

来源：`areal/core/staleness_manager.py:77-111,121-128`；`areal/api/io_struct.py:221-226`；`areal/tests/test_staleness_manager.py:58-75`；`Awesome-ML-SYS-Tutorial/rlhf/areal/code-walk-through_EN.md:129-225,746-822`。除 Awesome 导读外，均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。
