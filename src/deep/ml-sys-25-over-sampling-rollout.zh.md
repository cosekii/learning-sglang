## 第 1 步 · 只要 4 份结果与等待全部 6 份

**一句话。** 无失败例中，超额采样启动 6 个请求，保留 4 份真实结果供 reward 和 trainer 使用，不必等 E、F 自然完成，但仍要先取消工作并收集结果。

### 图上是什么

- 超额采样会多启动请求，以 task 结束事件数为目标。这个无失败例启动 6 个，保留 4 份真实结果。request 输入一个 prompt，输出一份回答。rollout 是当前模型写回答，与第 6 章第 3 步的定义相同。
- 导读链写着 `PROMPT BATCH → ROLLOUT → REWARD → TRAINER`。第 6 章第 1–4 步建立 prompt、rollout 和 reward 的部分，第 7 步展示 trainer 使用打分后的记录。
- 6 个请求共用一把时间尺。A、B、C、D 分别在 1、2、3、4 秒完成；E、F 在这个构造例里分别在 8、9 秒完成。
- 目标卡标出第 4 次 task 结束在 4 秒到达，并指向 reward 和 trainer。这个无失败例的 4 次结束都是真实结果。监控在构造的下一次轮询，即 4.1 秒，发现目标已经达成。
- 等待全部结果的卡片标出第 6 份结果在 9 秒到达。只有这种规则要等 E、F 自然完成。两张卡比较的是完成时刻，不是 rollout 总运行时间。
- 动画先出现较早完成的 4 个请求，再出现较晚完成的 2 个请求，最后出现消费者导读链和两种停止规则。

### 公式与符号

$$t_i=\text{第 }i\text{ 个请求的完成时刻},\qquad t_4=4\ \mathrm{s},\qquad p=4.1\ \mathrm{s},\qquad t_6=9\ \mathrm{s}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $t_i$ | 第 $i$ 个请求的构造完成时刻 | 本步输入的 6 个时间 |
| $t_4$ | 第 4 次 task 结束到达目标的时刻 | 第 4 个请求 D |
| $p$ | 达到目标后的下一次监控轮询 | 按实现的 0.1 秒轮询间隔构造 |
| $t_6$ | 等待全部请求时最后一份结果的时刻 | 第 6 个请求 F |

### 代入图上的数

| 规则 | 必须完成的请求 | 图上时刻 |
|---|---|---:|
| 目标 4 次结束 | A、B、C、D | $t_4=4$ 秒；轮询 $p=4.1$ 秒 |
| 等待全部 6 份 | A 到 F | $t_6=9$ 秒 |

最后一份结果比第 4 份结果晚 $9-4=5$ 秒。这不等于总运行时间节省 5 秒。`run_with_cancellation` 返回前仍要等待任务取消、engine abort 处理、padding 构造和 `asyncio.gather`。

导读链只点名消费者，不表示 reward 或 trainer 在 4.1 秒就开始工作。第 4–7 步会展示之前必须完成的 gather、padding、mask 和 reward 过滤。trainer 沿第 6 章建立的 RL 路径使用这些打分后的记录。

### 来源边界

实现使用真实的 0.1 秒轮询间隔；6 个完成时刻和 4.1 秒这次轮询都是本例构造的。来源文章用长尾等待说明超额采样的动机，但没有给出可复现的计时表。本章不采用其中没有测量依据的提速说法。

### 接下来

第 2 步启动 6 个请求任务和 1 个监控任务，并用一个非默认采样率算出目标 4 次结束。

来源：`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1155-1177,1179-1213`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `rlhf/verl/multi-turn/release_log/over_sample.md` 设计思路节。

## 第 2 步 · 启动 6 个任务和 1 个监控

**一句话。** 实验启动 6 个请求任务和 1 个监控，算出目标是 4 次计数结束，不是 4 份真实结果。

### 图上是什么

- task 是一个请求的工作。6 张请求卡从等待启动变成运行中。构造比率 0.8 是目标结束事件的比例。
- 目标卡计算 `int(6 × 0.8) = 4`。固定源码的默认比率是 1，目标是全部 6 次 task 结束。
- `completed_count` 记录 task 结束事件，不是真实结果数。普通异常是 task 出错。monitor 是另一个盯着这个计数的 task，不是第 7 个用户请求。
- 达到目标前，成功或普通异常会增加计数。达到目标后的成功和取消都不增加计数。真实结果数是另一份账。
- 末相有 6 个请求任务和 1 个监控任务，计数仍为 0。

### 公式与符号

$$T=\operatorname{int}(N_{req}\times r)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T$ | 触发停止的目标 task 结束事件数 | `target_completion` |
| $N_{req}$ | 固定的请求任务数 | 输入的 6 个请求 |
| $r$ | 目标结束事件的比例 | 本章构造为 0.8；固定环境默认是 1 |
| $\operatorname{int}$ | 向零截断 | 固定实现中的 Python `int()` |

### 代入图上的数

$$T=\operatorname{int}(6\times0.8)=\operatorname{int}(4.8)=4$$

固定默认值是 $r=1$，会得到 $T=6$。本章特意使用 0.8，让达到目标时还剩两个请求未完成。实现没有限制比率范围：足够小的正数可以得到 $T=0$。这个无效配置**不在本步展开**。

### 计数边界

`sglang_rollout.py:1127-1153` 的成功和普通异常分支只在计数低于目标时增加 `completed_count`。达到目标后的成功会返回 padding，不再增加计数。`asyncio.CancelledError` 也返回 padding，但不增加计数。这些是固定实现的分支，不证明来源文章希望失败也满足目标。

### 接下来

第 3 步用 `completion_lock` 让检查并更新计数的过程逐个执行，再展示晚到的成功结果变成 padding。

来源：`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/workers/rollout/sglang_rollout/sglang_rollout.py:86,1102-1106,1127-1153,1179-1186`。

## 第 3 步 · 4 份真实结果，晚到 L 变 padding

**一句话。** 锁让成功 worker 逐个检查计数，前 4 个通过检查的 worker 保留结果；独立竞态中，晚到的 L 变成 padding。

### 图上是什么

- `completion_lock` 每次只允许一个 task 检查并增加 `completed_count`。构造的进锁顺序是 A、B、C、D。
- 这 4 行依次从运行中变成真实结果，计数也从 0 增加到 4。
- E 和 F 在主例中继续运行，这一步都不会变成 padding。
- L 属于独立的晚到成功竞态。它的卡片先写 `late success`，随后变成 `padding = 占位`，主例计数保持 4。第 4 步接着处理主例的 E 和 F，不是 L。

### 公式与符号

$$\text{output}=\begin{cases}\text{真实结果},&c<T\\\text{padding},&c\ge T\end{cases}$$

$$c<T\implies c\leftarrow c+1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c$ | worker 在锁内检查前的 `completed_count` | `process_request_with_monitoring` 的共享计数 |
| $T$ | 目标数量 | 第 2 步算出的 4 |
| output | 真实请求结果或替换它的 padding | 受监控 worker 的返回值 |

### 代入图上的数

| 进锁的成功 worker | 检查前计数 | 检查后计数 | 返回值 |
|---|---:|---:|---|
| A | 0 | 1 | 真实 A |
| B | 1 | 2 | 真实 B |
| C | 2 | 3 | 真实 C |
| D | 3 | 4 | 真实 D |
| L，独立晚到竞态 | 4 | 4 | padding |

锁决定的是检查并增加计数的执行顺序，不是 engine 的完成时间顺序。监控读取计数时并不获取这把锁；单事件循环里的协作式执行**不在本步展开**。异常处理留到第 6 步。

### 接下来

第 4 步到达监控的下一次轮询，请求取消未完成的 E 和 F，再跟随 worker 返回 padding，直到 gather 收齐结果。

来源：`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1124-1140,1155-1158`。

## 第 4 步 · 请求取消，再收集结果

**一句话。** 监控只请求取消 E、F；worker 随后捕获 `CancelledError` 并返回 padding，gather 才能收齐结果。另一个 engine 调用单独中止无关工作。

### 图上是什么

- 4.1 秒时，监控醒来并看到 `completed_count = 4 / 4`。
- E 和 F 先逐个从运行中变成「已请求取消」。`task.cancel()` 让 Python 在后续事件循环里向 coroutine 抛出 `CancelledError`，不能证明 task 已完成。
- engine 单独收到 `abort_request(abort_all=True)`。X 是同一 engine 上的无关请求，也会变成已中止。这条 engine 路径不会把 E 或 F 标成完成。
- E 和 F 随后逐个捕获 `CancelledError`，每个 worker 返回自己的 padding 请求。橙色的请求取消卡变成灰色的 padding 卡。红色 engine 卡属于另一条 abort 路径。
- 两个 worker 都返回 padding，其他 task 结果也准备好后，舞台才显示 `gather completed · 4 real + 2 padding`。`gather` 就是收齐每个 task 的结果。

### 公式与符号

$$E,F\xrightarrow{task.cancel()}\mathrm{cancel\ requested}\xrightarrow{catch\ CancelledError}\mathrm{return\ padding}$$

$$X\xrightarrow{abort\_all=True}\mathrm{aborted}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E,F$ | 本批未完成的 task | 第 3 步 |
| $\mathrm{cancel\ requested}$ | 请求后续协作取消，不表示 task 已完成 | CPython 3.12 的 `Task.cancel` |
| $\mathrm{return\ padding}$ | worker 捕获 `CancelledError`，返回 `_create_padding_request(req)` | `sglang_rollout.py:1141-1145` |
| $X$ | 同一 engine 上的无关工作 | 为展示 engine 全量边界而构造 |

### 代入图上的数

| 图上顺序 | 执行者 | 动作 | 可见结果 |
|---|---|---|---|
| 第 4 步之前 | D | 第 4 份真实结果 | `count = 4` |
| 4.1 秒 | 监控 | `task.cancel()`：E → F | 2 次取消请求；两个 task 都没有标成完成 |
| 下一相 | 监控与 engine | `abort_all=True` | X 在独立的 engine 路径上被中止 |
| 随后两相 | E worker，再是 F worker | 捕获 `CancelledError` | 返回 2 份 padding 结果 |
| 末相 | `asyncio.gather` | 收齐所有 task 结果 | 4 份真实结果 + 2 份 padding = 6 份结果 |

### 来源边界 · 不画在图上

CPython 3.12 明确说明，调用 `Task.cancel()` 后，`Task.cancelled()` 不会立即变为 true。被包裹的 coroutine 可以清理、返回一个值，或抛出另一种异常。本固定 worker 在 `CancelledError` 处理分支里把请求 ID 加入 `aborted_requests`，再返回 padding。随后 gather 收齐 6 份结果；后面的 `isinstance(result, Exception)` 兜底处理剩余的普通异常，不再处理这个 worker 已返回的 padding。

正常请求路径会调用 `tool.calc_reward` 和 `tool.release`，但这段顺序没有外层 `finally`。取消或失败的请求可能绕过它。tool 清理和 tool 层取消**不在本步展开**。舞台展示的是 worker 从取消到 padding 的路径，不声称 tool 已清理。

### 接下来

第 5 步按原请求顺序检查 gather 收齐的 6 行，读取 padding 的 mask，并在 `finally` 中停止监控。

来源：`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/workers/rollout/sglang_rollout.py:175-188,1007-1020,1127-1145,1163-1174,1188-1200`；CPython 3.12 的 `Lib/asyncio/tasks.py:210-228`。

## 第 5 步 · 6 行：4 行真实结果，2 行 padding

**一句话。** 收集结果时保留请求位置，用带零 mask 的 padding 替换取消的工作，把两种 mask 接到 model 和 training loss，并清理监控；批次行数不减少。

### 图上是什么

- A 到 D 仍是真实结果。E 和 F 从第 4 步完成的 gather 中作为 padding 到来，所以本步一开始就有按请求顺序排列的 6 行，再检查各字段。
- 本例每行 padding 有 4 个 pad ID，并有 `response_attention_mask = [0,0,0,0]` 和 `response_loss_mask = [0,0,0,0]`。4 是本例配置的 response 长度，不是所有请求的固定长度。
- 第一条消费链是 `response_attention_mask → attention_mask → model`。rollout worker 把 response attention 和 prompt attention 拼起来，actor 的 model 读取合并后的 mask。其中的 0 让这 4 个补格不参与 attention。
- 第二条消费链是 `response_loss_mask → final response_mask → training loss`。rollout batch 把 `response_loss_mask` 赋给 `response_mask`；舞台按第 21 章第 6 步的叫法把它标为 final。为 0 的位置不产生 policy-loss 项。本步不声称这里又做了一次 mask 相乘。
- 图上的 `Ch. 21 Step 6` 回指两条消费路径和该步展示的 worker 相乘。mask 为 0 不能证明每种 loss 聚合都会忽略整行。
- 最后的 `finally` 取消并等待监控。批次不会缩成 4 行。

### 公式与符号

$$R=R_{real}+R_{pad}=4+2=6$$

$$\mathbf{a}_{pad}=\mathbf{l}_{pad}=\mathbf{m}_{pad}=[0,0,0,0]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 收集后的行数 | 原来的 6 个请求位置 |
| $R_{real}$ | 含真实结果的行 | A 到 D |
| $R_{pad}$ | 被 padding 替换的行 | E 和 F |
| $\mathbf{a}_{pad}$ | padding 行的 response attention | `_create_padding_request` |
| $\mathbf{l}_{pad}$ | padding 行的 response loss mask | `_create_padding_request` |
| $\mathbf{m}_{pad}$ | 交给 training loss 的最终 `response_mask` | rollout batch 从 `response_loss_mask` 赋值 |

### 代入图上的数

| 字段 | 真实行 | padding 行 |
|---|---|---|
| Response | 请求结果 | 4 个 pad ID：`p p p p` |
| `response_attention_mask` | 真实 response 位置 | `0 0 0 0` |
| `response_loss_mask` | 参与监督的位置 | `0 0 0 0` |
| 最终 `response_mask` | 进入 policy loss 的位置 | `0 0 0 0` |
| 行数 | 4 | 2 |

`sglang_rollout.py:1302-1307,1341-1371` 把 response attention 和 prompt attention 拼进 `attention_mask`，并把 `response_loss_mask` 赋给 batch 的 `response_mask`。actor 在 `dp_actor.py:237-263` 读取合并后的 attention，在 `:405-434` 把 `response_mask` 交给 policy loss。loss 实现在 `core_algos.py:703-736,764-765` 用这份 mask 乘逐 token loss。这就是图上点名的两个消费者；第 21 章第 6 步用 worker 相乘介绍过同样的路径。

`asyncio.gather` 保持输入 task 顺序，实现随后按 `(batch_data_id, rollout_offset)` 排序。取消的 worker 自己捕获 `asyncio.CancelledError` 并返回 padding；普通异常也会在 worker 内变成 padding。外层 `isinstance(result, Exception)` 兜底并不涵盖 `CancelledError`，因为在对应的 Python 版本里它继承自 `BaseException`。

### 来源边界

构造例使用 `calculate_log_probs=False`。padding 把 `output_token_ids` 和 `rollout_log_probs` 设为 `None`，但启用该选项的合批路径会切取这些字段。本章不声称那条路径能成功。loss 聚合和 GRPO 组大小变化**不在本步展开**。

### 接下来

第 6 步用独立失败例展示普通异常如何在取消前增加目标计数。

来源：`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1127-1153,1182-1215,1279-1282,1302-1307,1341-1371,1402-1478`、`verl/workers/actor/dp_actor.py:237-263,405-434` 和 `verl/trainer/ppo/core_algos.py:703-736,764-765`；Python 3.10 的 `asyncio.CancelledError` 文档。

## 第 6 步 · 计数到 4，却只有 3 份真实结果

**一句话。** 普通异常在达到目标前也算一个已结束的 task，所以 4 次计数结束可能只有 3 份真实结果。

### 图上是什么

- 这是独立的构造失败例。A 成功，B 抛出异常，C 和 D 成功，计数达到 4。
- B 变成 padding，仍把计数从 1 增加到 2。这个计数量记录结束事件，不是成功结果数。
- E 和 F 在达到目标后被取消，也变成 padding。最后 6 行有 3 行真实结果和 3 行 padding。
- 达到目标后的成功或普通异常都不会增加计数，取消也不会增加计数。本例把 B 放在目标之前。

### 公式与符号

$$c<T,\quad \text{success}\implies(c\leftarrow c+1,\ \text{real})$$

$$c<T,\quad \text{exception}\implies(c\leftarrow c+1,\ \text{padding})$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c$ | 结束事件前的计数 | `completed_count` |
| $T$ | 目标数量 | 第 2 步算出的 4 |
| success | `_async_rollout_a_request` 返回结果 | 真实结果分支 |
| exception | 请求工作抛出、由 `except Exception` 捕获的普通异常 | 异常处理分支 |

### 代入图上的数

| 结束事件 | 结束后计数 | 目前真实行数 | 返回值 |
|---|---:|---:|---|
| A 成功 | 1 | 1 | 真实 A |
| B 抛出异常 | 2 | 1 | padding |
| C 成功 | 3 | 2 | 真实 C |
| D 成功 | 4 | 3 | 真实 D |
| E 和 F 被取消 | 4 | 3 | 再增加 2 行 padding |

最终输出是 $3$ 行真实结果 $+3$ 行 padding $=6$ 行。目标是 4 次结束事件，不是 4 份真实结果。这是实现里的边界情况，不证明来源文章希望失败也满足目标。

### 接下来

第 7 步回到无失败主例，用 4 个非空 response 计算实现中的奖励均值。

来源：`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1127-1153`。

## 第 7 步 · 4 行进入奖励均值

**一句话。** 实现中的训练奖励均值只累加有 response token 的行，所以分母是 4，不是 6。

### 图上是什么

- 本步回到无失败主例：A、B、C、D 各有 4 个构造的 response token，padding 行 E、F 一个也没有。
- 1 和 0 是构造的回答质量分。它们沿用第 6 章第 4 步的 `answer + label → reward` 关系：检查器把回答和标准答案核对。本步直接给出教学值，没有运行这个检查器。
- `critic/rewards/mean` 是这里计算的均值的日志指标键，不是 critic 模型的输出，也不是 training loss。
- 过滤规则保留 `response_attention_mask` 之和大于 0 的行。E、F 从 padding 变为已排除，它们的奖励不进入这个均值。
- 固定实现把 4 份真实奖励相加，$1+0+1+0=2$，再除以 4 个非空行，得到 $0.50$。
- 单独的 $2\div6\approx0.33$ 卡片是反事实：只有让两行 padding 以零奖励进入同一个分母，才会这样算。它**不是固定实现的指标**。
- 最后的问题追问：这个只算完成行的均值能否代表全部 6 个请求。

### 公式与符号

$$\ell_i=\sum_j a_{ij},\qquad K=\{i:\ell_i>0\}$$

$$\bar r_K=\frac{\sum_{i\in K}r_i}{|K|}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $a_{ij}$ | 第 $i$ 行第 $j$ 个 token 的 response attention | `_compute_response_info` 切出的 `attention_mask` |
| $\ell_i$ | 第 $i$ 行的 response token 数 | 该行 response attention 之和 |
| $K$ | 进入 score 和 reward 统计的行 | `non_aborted_mask` |
| $r_i$ | 第 $i$ 行构造的回答质量分；实现中对 `token_level_rewards` 求和 | 本步的 1/0 教学值；第 6 章第 4 步的回答与标准答案关系；`sequence_reward` |
| $\bar r_K$ | 非空行的平均奖励 | 日志指标键 `critic/rewards/mean`，不是 critic 输出或 loss |

### 代入图上的数

| 情况 | response token | 奖励计算 |
|---|---|---|
| 固定实现 | A–D：各 4 个；E–F：0 个并排除 | $(1+0+1+0)\div4=0.50$ |
| 反事实 | 计算全部 6 行；E–F 奖励设为 0 | $(1+0+1+0+0+0)\div6\approx0.33$ |

实现先计算 `sequence_reward`，再选出 `non_aborted_sequence_reward`。它用 response attention 找出空 response；这个过滤规则不代表每种 loss 聚合都采用相同规则。

### 空集与解释边界

如果 $K=\varnothing$，固定代码没有给出缺省奖励。它先计算 score 统计：第 134 行的 `score_max = torch.max(non_aborted_sequence_score)` 会在空选集上抛错，后面的 reward 归约不会执行。实现不会返回 `critic/rewards/mean`，所以本章不虚构 0 或其他兜底结果。舞台上的例子保留 4 个非空行。

其他指标、validation 行为和 loss 聚合**不在本步展开**。

### 接下来

第 8 步追问：被排除的请求可能更难时，只算完成行的均值能怎样代表全部 6 个请求。

来源：`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/trainer/ppo/metric_utils.py:59-76,104-139`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `rlhf/verl/multi-turn/release_log/over_sample.md` 设计思路节，指标讨论第 3 点。

## 第 8 步 · 完成行均值漏掉了什么

**一句话。** 如果被排除请求的奖励更低，只算完成请求的均值就可能高估全部 6 个请求。

### 图上是什么

- 4 份完成奖励仍是 $1,0,1,0$，所以实现中的指标仍是 $2\div4=0.50$。
- E、F 没有真实结果，真实奖励未知；固定指标排除它们。
- 全部 6 行的公式 $(2+r_E+r_F)\div6$ 只是解释工具，不是另一个实现指标。
- 构造零奖励例设 $r_E=r_F=0$，得到 $2\div6\approx0.33<0.50$。它展示一种可能方向，不是实测结果。
- 如果被排除两行的均值低于 $0.50$，全部 6 行的均值也低于 $0.50$。

### 公式与符号

$$\bar r_K=0.50,\qquad \bar r_6=\frac{2+r_E+r_F}{6}$$

$$\bar r_6<0.50\iff r_E+r_F<1\iff\frac{r_E+r_F}{2}<0.50$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\bar r_K$ | 4 个非空行的均值 | 第 7 步的实现指标 |
| $r_E,r_F$ | 被取消请求未观测到的真实奖励 | 本构造例中未知 |
| $\bar r_6$ | 全部 6 份真实奖励的反事实均值 | 解释工具，不是固定指标 |

### 代入图上的数

| 情况 | 被排除奖励 | 结果 |
|---|---|---|
| 固定指标 | 排除 | $2\div4=0.50$ |
| 全部 6 行，未知 | 未观测到 $r_E,r_F$ | $(2+r_E+r_F)\div6$ 未知 |
| 构造零奖励例 | $r_E=r_F=0$ | $2\div6\approx0.33<0.50$ |

阈值推导中，$(2+r_E+r_F)\div6<0.50$ 等价于 $r_E+r_F<1$。把这个两行之和除以 2，就得到等价条件：被排除两行的均值低于 $0.50$。

### 解释边界

来源文章说，被 abort 的请求往往有更多轮，也可能更难，奖励低于已完成请求。排除这个不是随机抽出的子集，会让训练奖励看起来偏高。零奖励例展示这个方向，但不把 E、F 的真实奖励设为 0，也不声称固定指标会计算它们。

文章声称的 validation 对齐没有可复现的测量表，本章不把它写成已验证结果。其他选择机制和 validation 行为**不在本步展开**。

### 接下来

本章在两种结果的区别处收尾：实现给出完成行指标，全部 6 行的真实结果则未观测到。本章不作性能或生产建议。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `rlhf/verl/multi-turn/release_log/over_sample.md` 设计思路节，指标讨论第 3 点；`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/trainer/ppo/metric_utils.py:124-139`。
