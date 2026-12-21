## 第 1 步 · 生成和训练同时工作

**一句话。** producer 和 trainer 同时工作，所以要用准入闸门限制 accepted + running；5 个 accepted 和 3 个 running 占掉 12 格中的 8 格，还剩 4 格。

### 图上是什么

- 章首地图依次画出 `producer → 准入闸门 → runner → 结果 → trainer → 权重更新`。异步就是 producer 能在 trainer 工作时继续生成。警告行明说风险：没有闸门，`A+R` 会在权重更新前不断增长。
- `A (accepted)` 是累计已接受的完成结果，trainer 消费后也不减。`R (running)` 是已提交但未完成的任务。`E (enqueued)` 是尚未运行的待提交输入。
- producer 在 trainer 工作时提交 t1–t5。它们成为 accepted 结果，随后 t6–t8 在 v0 下启动。末相为 `A=5`、`R=3`、`E=0`、`A+R=8`。
- capacity 相位用白话写出两项限制。`concurrent left` 是还能并发执行的任务数，`version left` 是当前版本额度还能容纳的 accepted 或 running 工作数，`capacity` 取两者较小值。下一相只揭示 t9。
- t9 只是一张新请求卡。它尚未进入 pending-input 队列，不改变 `E`、`R` 或 capacity。手机舞台用紧凑行保留同一张地图、同一组计数定义、任务 ID 和账本。顶行解释 `B`、`C`、`eta`；紧凑相位行写出 `A+R` 无界增长的风险、版本额度、已准入数和剩余 capacity。

闸门只限制已准入的工作量。本步不判断训练质量，也不推荐版本差的最佳设置。

### 公式与符号

$$c=\min\bigl(C-R,\;(\eta+v+1)B-(A+R)\bigr)$$

本例有 $B=4>1$、$C=10>1$，所以源码里的 $\max(1,B)$ 和 $\max(1,C)$ 可简化为 $B$ 和 $C$。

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

空历史的插图给出 $c=\min(10,(2+0+1)\times4)=10$。当前状态有 $A+R=5+3=8$，concurrent left $=10-3=7$，version left $=(2+0+1)\times4-8=4$，所以 $c=4$，还剩 4 格。

若假想再提交第 5 个任务，$A+R$ 会达到 13，version left $=12-13=-1$。这个反例没有画出。producer 只在 $c>0$ 时提交；源码不会把负数截成 0。

### 接下来

下一步跟随 t9 经历一次失败和一次成功的 `runner.submit`。只有成功路径会把它从 `enqueued` 移入 `running`。

来源：`areal/core/staleness_manager.py:77-111,121-128`；`areal/core/workflow_executor.py:306-338,865-980`；`areal/experimental/trainer/rl.py:263-297,345-346`；`areal/api/io_struct.py:221-226`；`areal/tests/test_staleness_manager.py:58-75`；`Awesome-ML-SYS-Tutorial/rlhf/areal/code-walk-through_EN.md:129-225,746-822`。除 Awesome 导读外，均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 2 步 · 提交成功才会占用名额

**一句话。** 只有 `runner.submit` 成功才把 pending 输入移入 `running`；四次成功提交用完剩余四格。

### 图上是什么

- `submit_task_input(t9)` 先把 t9 加到 `_pending_inputs`，让 `E` 加 1，不改变 `R` 或 capacity。
- 构造的 runner 输入队列达到单独的 `max_queue_size`，它不是 `C=10` 这个 rollout 并发上限。该分支抛出 `TaskQueueFullError`。dispatcher 用 `appendleft` 把 t9 放回队首，所以 `E=1`、`R=3` 不变，也不执行 `on_rollout_submitted`。
- 重试成功后，`on_rollout_submitted` 让 `E` 减 1、`R` 加 1。t10、t11、t12 重复同样的成功转换。
- 末相为 `A=5`、`R=7`、`E=0`、`capacity=0`。四次提交都成功后，四格才全部用完。紧凑手机舞台在 caption 和控件之前保留同一组计数、capacity 两项、动作和四张新任务卡。末行点明 t12 仍在 running，尚未 accepted，所以累计 `A` 仍为 5。

### 公式与符号

$$E_{after}=E_{before}-1,\qquad R_{after}=R_{before}+1\qquad\text{仅在提交成功后}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E$ | `_pending_inputs` 中等待的输入 | `on_rollout_enqueued` 与 `on_rollout_submitted` |
| $R$ | 已成功提交但未完成的任务 | `on_rollout_submitted` |
| $c$ | 当前接纳容量 | 第 1 步的两项公式 |

提交失败不执行这些 manager 转换。入队只改变 $E$，而 $E$ 不在 capacity 公式中。

### 代入图上的数

失败时 $(E,R)=(1,3)$ 不变。第一次成功后变为 $(0,4)$。后三次成功依次为 $(E,R)=(1,4)\rightarrow(0,5)$、$(1,5)\rightarrow(0,6)$、$(1,6)\rightarrow(0,7)$。capacity 因而是 $4\rightarrow3\rightarrow2\rightarrow1\rightarrow0$。

### 接下来

拒绝 t12 会释放一个 staleness 名额。下一步用 t13 补上，再展示 accepted 完成为什么不会重新打开闸门。

来源：`areal/core/workflow_executor.py:306-338,384-399,473-487`；`areal/core/staleness_manager.py:113-128`；`areal/core/async_task_runner.py:490-539`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 3 步 · 拒绝释放一个名额

**一句话。** 拒绝 t12 为 t13 释放一格；接受 t6–t10 只把任务从 `running` 移到累计 `accepted`。

### 图上是什么

- 拒绝 t12 会返回 `None`，意思是没有返回可用于训练的结果。`on_rollout_rejected` 让 `R` 减 1、`J` 加 1，得到 `A=5,R=6,J=1`、`capacity=1`。之后的每一相都保留这张被拒绝的 t12 卡。
- t13 先进入 pending 输入，再成功提交，回到 `R=7`、`capacity=0`。两张卡画出替换顺序：t12 先被拒绝，t13 再补上释放的名额。
- 接受 t6、t7、t8、t9、t10 时，每次 `A` 加 1、`R` 减 1。`A+R` 始终为 12，version left 始终为 0，尽管 concurrent left 变大。accepted 栏把最新一张放在最前，让读者看到当前移动的任务；running 栏保留其余 ID，并用 `+N` 标出没画出的卡。
- 末相为 `A=10`、`R=2`、`J=1`。t11 和 t13 仍在运行，t10 是 accepted 栏的第一张卡，被拒绝的 t12 卡也留在旁边。末行保留 `t12 提交成功 → 拒绝并返回 None → t13 补入` 的顺序。

### 公式与符号

$$R_{reject}=R-1,\qquad J_{reject}=J+1,\qquad A_{reject}=A$$
$$R_{accept}=R-1,\qquad A_{accept}=A+1,\qquad A_{accept}+R_{accept}=A+R$$

| 事件 | 对 capacity 的影响 | 从哪来 |
|---|---|---|
| 拒绝一个 running 结果 | 两项 capacity 都释放 1 | `on_rollout_rejected` |
| 接受一个 running 结果 | 只释放并发名额，`A+R` 不变 | `on_rollout_accepted` |
| 提交替代任务 | 两项都重新占用 1 | 第 2 步的成功提交规则 |

### 代入图上的数

拒绝前 $c=\min(10-7,12-(5+7))=0$。拒绝后 $c=\min(10-6,12-(5+6))=1$。补入 t13 后 $c$ 回到 0。随后 $(A,R)$ 从 $(5,7)$ 走到 $(10,2)$，每相都有 $A+R=12$、version left $=0$。

### 接下来

下一步按任务的 `create_time` 排序，取最老的 4 个，重新放入其余结果，只打乱选中的 4 个。消费这些结果不会减少 `accepted`。

来源：`areal/core/staleness_manager.py:121-146`；`areal/core/workflow_executor.py:865-980`；`areal/tests/test_staleness_manager.py:560-581`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 4 步 · 先取最老，只打乱本批

**一句话。** direct `rollout.wait(4)` 按任务 `create_time` 取最老的 4 个结果，放回其余 7 个，只打乱选中的 4 个，且不减少 `accepted`。

### 图上是什么

- 11 份结果按构造完成顺序 `t3,t1,t5,t2,t4,t12,t6,t7,t8,t9,t10` 到达。t12 是 `None`；t11 和 t13 仍在运行，不在结果队列。
- `wait_results(count=4)` 取出结果并按 runner 任务的 `create_time` 排序，得到 `t1,t2,t3,t4,t5,t6,t7,t8,t9,t10,t12`。这不是完成顺序。
- 最老的 4 个是 t1–t4。其余 7 个按排序放回：t5–t10 和 t12。
- 构造排列 `[2,0,3,1]` 只把选中项改为 `[t3,t1,t4,t2]`。direct wait 返回这 4 条 accepted trajectory。`A=10`、`R=2` 不变。
- 末行保留三组区别：`11 份结果 = 10 份 accepted + t12 None`；选出 4 份后剩 7 份待取，累计 `A` 仍为 10；最老优先决定选谁，打乱只改变选中项的内部顺序。另一条说明标明这是构造的 direct wait，不是 trainer 通常每次取一份并跳过 `None` 的路径。

### 公式与符号

$$D=\operatorname{sort}_{create\_time}(R_{completed}),\qquad selected=D[:4],\qquad requeued=D[4:]$$
$$A_{after}=A_{before}=10,\qquad |requeued|=11-4=7$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $D$ | 按 runner 任务创建时间排序的结果 | `BatchTaskDispatcher.wait_results` |
| $selected$ | 最老的 4 个结果 | $D[:B]$，其中 $B=4$ |
| $requeued$ | 按排序放回的多余结果 | $D[B:]$ |
| $[2,0,3,1]$ | 替代选中项 `random.shuffle` 的构造排列 | 教学排列，不是一次 seed 运行 |

### 代入图上的数

选中输入为 `[t1,t2,t3,t4]`。依次取索引 2、0、3、1 得 `[t3,t1,t4,t2]`。放回列表保持 `[t5,t6,t7,t8,t9,t10,t12]`。结果存储从 11 减到 7，但累计 `accepted` 仍为 10。

台上用**构造的 direct `rollout.wait(4)`** 单独展示选择过程。`PPOTrainer.train` 调用 `actor.prepare_batch`，后者走 `active_submit_and_wait`，通常每次 `wait_results(count=1)` 并跳过 `None`，直到收齐 accepted 结果。台上不声称 trainer 会把含 `None` 的 4 份结果取成一个 PPO batch。

### 接下来

在本书构造的交接中，trainer 收到 `[t3,t1,t4,t2]` 作为输入。下一步展示这批输入被消费，随后暂停 rollout、更新权重并设置 version 1。打开 4 个新名额的是版本增加，不是结果消费。

来源：`areal/core/workflow_executor.py:489-611,1017-1038`；`areal/core/async_task_runner.py:34-50,440-466`；`areal/experimental/trainer/rl.py:193-204`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 5 步 · 先设版本，再恢复提交

**一句话。** `set_version(1)` 在提交仍暂停时把累计额度提高 4 格；`resume` 重新开放提交，随后才取出结果。

### 图上是什么

- 第一次 direct wait 已把待取结果从 11 减到 7。在构造的交接中，`actor.ppo_update` 消费 `[t3,t1,t4,t2]`，累计 `accepted` 仍为 10。
- `rollout.pause()` 阻止新提交，但不取消 t11 或 t13。`actor.update_weights` 完成时，`v=0`、`A=10`、`R=2` 和 7 份待取结果都不变。
- 随后 t11 和 t13 在构造时刻被接受。manager 达到 `A=12,R=0`，但结果处于 `done-awaiting-drain`，尚未进入结果队列。
- `rollout.set_version(1)` 把 `v` 改为 1，累计额度从 12 升至 16，所以在 `paused=true` 时 capacity 为 4。它不会唤醒 producer。`resume` 先清除暂停、重新开放提交，此时仍有 7 份待取结果；capacity 4 来自 `set_version`，不是 `resume`。
- runner 和 fetch loop 随后取出 t11 和 t13，把它们接在原来的 7 份后面，得到 `7＋2＝9` 份待取结果。末相保留已消费输入、版本额度和全部 9 份待取结果。固定 trainer 在设置版本和恢复之间还执行保存、checkpoint、评估和统计。这些操作不画进舞台。

### 公式与符号

$$L(v)=(\eta+v+1)B,\qquad L(1)-L(0)=B=4$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $L(v)$ | 版本 $v$ 的 accepted + running 上限 | `StalenessManager.get_capacity` |
| $v$ | rollout policy 版本 | `RemoteInfEngine.set_version` |
| `done-awaiting-drain` | 工作流已完成且 manager 已更新，结果尚未取出 | `AsyncTaskRunner._run_async_loop` |
| `paused` | 新提交和 runner 侧的完成处理都被按住 | dispatcher 与 runner 的暂停状态 |

### 代入图上的数

第一次 direct wait 留下 $11-4=7$ 份待取结果。加载权重后仍是 $v=0$、$(A,R)=(10,2)$。两个任务随后完成，$(A,R)$ 变为 $(12,0)$，所以版本改变前 $c=\min(10,(2+0+1)\times4-12)=0$。

`set_version(1)` 把 $L(0)=12$ 提高到 $L(1)=16$，所以即使提交仍暂停，也有 $c=\min(10,(2+1+1)\times4-12)=4$。它不重置计数，也不唤醒 producer。刚执行 `resume` 时仍有 7 份待取结果。随后取出的 t11 和 t13 接在原来的 7 份后面：$7+2=9$。

### 接下来

version 1 接纳 t14–t17。提交占满额度，接受完成让 `A` 达到 16，同时让额度保持占满。

来源：`areal/experimental/trainer/rl.py:263-297,345-346`；`areal/core/workflow_executor.py:435-452`；`areal/core/async_task_runner.py:343-368,641-657`；`areal/core/remote_inf_engine.py:441-449,535-558`；`areal/core/staleness_manager.py:97-111`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 6 步 · 四个新任务占满 v1 额度

**一句话。** version 1 接纳 t14–t17，提交占满额度；接受完成让累计 `A` 达到 16，同时让 capacity 保持为 0。

### 图上是什么

- producer 依次提交 t14、t15、t16、t17。`A` 保持 12，`R` 增至 4，capacity 从 4 降到 0。
- 这 4 个任务被接受后，各自从 `R` 移到累计 `A`。`A+R` 保持 16，所以 version left 和 capacity 始终为 0。提交占满额度，接受完成让额度保持占满。
- 末相为 `A=16`、`R=0`，有 13 份待取结果：9 份旧结果加 t14–t17。

### 公式与符号

$$A_{final}=12+4=16,\qquad R_{final}=4-4=0,\qquad \text{version left}=(2+1+1)\times4-16=0$$

| 状态 | 是什么 | 从哪来 |
|---|---|---|
| $A=12,R=4$ | 四次新提交已用完额度 | 成功提交回调 |
| $A=16,R=0$ | 四个任务都已被接受 | 接受回调 |
| 13 份结果 | 9 份旧结果和 4 份新 accepted 结果 | resume 后及四次完成后的结果队列 |

### 代入图上的数

提交让 $R$ 从 0 增至 4，capacity 从 4 降到 0。接受时 $(A,R)$ 依次变为 $(13,3)$、$(14,2)$、$(15,1)$、$(16,0)$。每次接受都保持 $A+R=16$、version left $=0$。

### 接下来

第二次 direct wait 选择 t5–t8 并打乱为 `[t7,t5,t8,t6]`。trainer 消费这批 accepted 结果，然后 version 2 再打开 4 个名额。

来源：`areal/core/staleness_manager.py:97-111,121-146`；`areal/core/workflow_executor.py:306-338,865-980`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 7 步 · 消费结果不会释放名额

**一句话。** trainer 再消费 4 条 accepted 结果，version 2 打开 4 个新名额，累计 `accepted` 仍为 16。

### 图上是什么

- v1 下有 13 份结果待取。第二次构造的 direct `rollout.wait(4)` 按任务 `create_time` 排序，选择 t5–t8，其余 9 份按排序放回。
- 同一个构造排列 `[2,0,3,1]` 只把选中的 4 个打乱为 `[t7,t5,t8,t6]`。direct wait 返回这些 accepted trajectory；`A=16`、`R=0` 和 capacity 0 都不变。被拒绝的 t12 以 `None` 留在其余 9 份结果中，trainer 路径会跳过它。
- 在构造的交接中，`actor.ppo_update` 消费这批输入。消费不会让累计 `accepted` 减少，所以不会重新打开 staleness 闸门。
- trainer 暂停 rollout 并更新权重时，版本仍为 1。随后 `set_version(2)` 把额度从 16 提高到 20，在提交仍暂停时打开 4 格。`resume` 重新打开提交，仍有 9 份结果待取。
- 末相保留这条因果链：选中结果成为 trainer 输入，消费后 `A=16`，版本更新打开 capacity。v0、v1、v2 的版本额度分别是 12、16、20。
- 构造 trace 记录版本年龄。t1–t4 在 v0 生成，并在 rollout 仍为 v0 时被消费，所以训练时的 lag 为 0。t5–t8 也在 v0 生成，但 trainer 在 rollout 为 v1 时消费它们，所以 lag 为 1。t9 仍在待取队列；它这一行使用当前 rollout 版本，因此 `set_version(2)` 把它的 lag 从 1 改为 2。已消费的两行保留各自训练时的历史版本，不跟着 t9 一起增长。
- 末相的 t9 行把这份待取结果里的 token 命名为 `token x`，第 37 章接着使用它。末尾脚注提出它从 v0 生成到 v2 打分后怎样计算 loss。
- 色块图例给每种颜色一个含义：蓝色是排序结果，橙色是交给 trainer 的结果，红色是权重或版本，灰色是待取结果。

### 公式与符号

$$A_{after}=A_{before}=16,\qquad |results_{after}|=13-4=9$$
$$L(2)-L(1)=(2+2+1)B-(2+1+1)B=B=4$$
$$\mathrm{lag}=v_{\mathrm{rollout}}-v_{\mathrm{generated}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 累计 accepted 完成数，包含已消费结果 | `RolloutStat.accepted` |
| $L(v)$ | 版本 $v$ 的 accepted + running 上限 | 第 1 步的 capacity 公式 |
| $B$ | trainer 批大小，本例为 4 | `consumer_batch_size` |
| $results$ | 第二次 direct wait 前的待取结果 | 第 6 步的 9 份旧结果加 t14–t17 |
| $\mathrm{lag}$ | rollout 版本减去生成该结果时的版本 | 本步的构造 trace |

### 代入图上的数

第二次 wait 从 13 份结果中选 4 份，放回 $13-4=9$ 份。版本更新前 $c=\min(10,(2+1+1)\times4-16)=0$。`set_version(2)` 后 $c=\min(10,(2+2+1)\times4-16)=4$。单靠消费，第一道算式不变。

构造 trace 给出 t1–t4 的 lag 为 $0-0=0$，t5–t8 为 $1-0=1$，待取的 t9 最后为 $2-0=2$。这些是这个教学 trace 中训练时或待取时的版本，不证明一般 staleness。

direct wait 是**构造的选择示例**，不表示 `actor.prepare_batch` 一次取 4 份结果。固定 `PPOTrainer.train` 路径使用 `active_submit_and_wait`，通常每次等待一条 accepted 结果并跳过 `None`。本章不展开保存、评估、统计、off-policy loss 或 partial-request 生命周期。

### 接下来

第 37 章第 1 步从待取结果 t9 中取出 `token x`，回答图上从 v0 到 v2 的 loss 问题。本章的准入账到此闭环：trainer 消费会把结果移出待取存储，但不减少 `accepted`；权重版本更新把 accepted + running 的上限增加 $B$，并能在 `resume` 后重新打开提交。

来源：`areal/core/workflow_executor.py:489-611,1017-1038`；`areal/experimental/trainer/rl.py:193-297,345-346`；`areal/core/staleness_manager.py:97-111`；`Awesome-ML-SYS-Tutorial/rlhf/areal/code-walk-through_EN.md:129-225,504-611,746-822`。代码路径均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`；导读只作阅读辅助。
