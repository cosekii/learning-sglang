## 第 1 步 · 打开训练面板上的一步

**一句话。** 训练面板只给每一步训练记一个时间，但在一步 rollout 里，80% 的请求在前 40% 的时间里就完成了，这一步要等到最慢的请求才结束。

### 图上是什么

- 灰色卡片是面板的视角：一步只有一条宽条和一个数字，看不到里面。
- 蓝色卡片打开一步 rollout。八根短条是早结束的请求，都没有超过这一步总时间的 40% 虚线。
- 橙色卡片是长尾：两根长条一直跑到这一步的末尾，它们不结束，这一步就不能结束。
- 条形长度是示意；80% 和 40% 是下面算式里写出的报告数值。

### 公式

$$T_{\text{step}}=\max_r T_r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | 这一步里的一条 rollout 请求 | 本步 |
| $T_r$ | 从这一步开始到请求 $r$ 返回的墙钟时间 | 本步 |
| $T_{\text{step}}$ | 这一步的 rollout 总时间 | 所有 $r$ 的最大值 |

### 代入图上的数

报告的运行里，80% 的请求在 $T_{\text{step}}$ 的前 40% 内完成，剩下 20% 的请求占去了另外 60% 的时间。第 1 本 Ch. 5 Step 4 在服务里也见过同一个形状：一批请求等最慢的那个。

### 接下来

每步一个数字说不出慢在哪一段。下一步给每个事件当场计时。

出处：`cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`，`rlhf/verl/multi-turn/tool_examples/profile.md:187-213`。

## 第 2 步 · 给每个事件当场计时

**一句话。** 约五十行新代码把每个事件夹在两次 GPU 同步的时钟之间，每个 worker 每一步把每个事件写成一行 JSON。

### 图上是什么

- 第一张橙色卡片先同步 GPU 再读起点。`torch.cuda.synchronize()` 等到排队的 GPU 工作算完；少了它，`time.time()` 读到的是 GPU 还在计算时的时钟。
- 中间的蓝色卡片在两个刻度之间运行事件——这里是一次 engine generate。两个刻度之间的条就是它的时间。
- 最后一张蓝色卡片把一行 JSON 追加到 `step_N/worker_M.jsonl`。强制同步写入让每个 worker 的记录留在自己的文件里，之后才能找到慢的 worker 和请求，而不是混在一条压缩日志里。

### 公式

$$d=t_{\text{end}}-t_{\text{start}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $t_{\text{start}}$ | 事件之前，先 `torch.cuda.synchronize()` 再读 `time.time()` | 图上的计时器 |
| $t_{\text{end}}$ | 事件之后，同样两个调用 | 图上的计时器 |
| $d$ | 事件秒数，写作 `duration_sec` | 本步 |

### 代入图上的数

每行 JSON 含 `timestamp`、`event`、`duration_sec`、`workid`、`step`。文章示例在 rollout 路径上记了 36 处事件，整个计时器约 50 行。粒度是一个 step × 一个 rollout worker × 一条请求 × 一轮 × 一个事件，远比面板上每步一个数字细。

### 接下来

每个事件都有了时间，就能按事件把一步加起来。下一步看哪些事件最花时间。

出处：`cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`，`rlhf/verl/multi-turn/tool_examples/profile.md:11-15,126-181`；`PrinsYin/verl@f1c6ee60ae701789875b00616e45bd0ae5cb171c`，`verl/workers/rollout/sglang_rollout/sglang_rollout.py`（`SGLangLogManager`、`generate_sequences`）。

## 第 3 步 · 三个事件占了 99% 的时间

**一句话。** 把一次运行的请求加起来，只剩下三个显眼的事件：生成 74.05%、预处理 18.57%、barrier 等待 6.39%。

### 图上是什么

- 每张卡片在同一根轨道上放一根条，轨道是这次运行总时间的 100%。三根条是最大的三个事件占比。
- `async_generate` 是模型在写 token：74.05%。
- `preprocessing` 在生成前准备每条请求：18.57%。它每步接近常数，不随响应长度增长，所以可以在构造数据集时就算好。
- `barrier_wait` 是做完的 worker 在等最慢的 worker：6.39%。它是橙色，因为这段时间没有人在计算。

### 公式

$$S_g+S_p+S_b=74.05+18.57+6.39=99.01\%$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $S_g$ | `async_generate` 占总时间的平均比例 | 报告的事件表 |
| $S_p$ | `preprocessing` 的平均比例 | 报告的事件表 |
| $S_b$ | `barrier_wait` 的平均比例 | 报告的事件表 |

### 代入图上的数

其余八个事件——broadcast、data extraction、cache flush、padding、sorting 和三个构造步骤——合计占剩下的 0.99%。这些比例是一次运行里所有请求的平均值，说不出任何一个单独的 step。

### 接下来

平均数会盖住单个慢 step。下一步打开报告找到的最慢的一个。

出处：`cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`，`rlhf/verl/multi-turn/tool_examples/profile.md:263-285`。

## 第 4 步 · 一个慢 step 让七个 worker 空等

**一句话。** 在一个异常的 step 里，0 号 worker 用 25 秒返回了约 400 条请求，然后 150 秒没有动静，其余七个做完的 worker 在 barrier 等它。

### 图上是什么

- 第一张卡片是 0 号 worker 在第 67 步的时间线。左边密集的蓝色刻度是 25 秒内完成的约 400 条请求；橙色虚线块是 150 秒没有任何一条完成；最后的请求在它之后才到。
- 中间卡片是其余七个 worker。每个都早早做完了自己的请求——实心蓝条——然后在 barrier 等待，画成橙色虚线延长，因为所有 worker 都返回之前训练不能开始。
- 最后一张卡片打开两条异常请求。一条的第 1 轮生成了 20 秒、第 2 轮 150 秒，画在同一把尺上。另一条的 reward 调用很慢，尽管这个 reward 只是 CPU 字符串比较。
- 边界行写明这次运行使用上限 600、第 2 轮响应长度未报告，下一步是独立上限实验，并未展示 CPU reward 修复。手机用三行紧凑记录保留同一组对象，并在下面保留这些边界行；颜色含义直接写在行里，不另画图例行。

### 公式

$$R=\frac{B \times n}{W}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 训练 batch 的 prompt 数：256 | 报告的配置 |
| $n$ | 每个 prompt 的采样数：16 | 报告的配置 |
| $W$ | rollout worker 数：8 | 报告的运行 |
| $R$ | 每个 worker 的请求数 | 本步 |

### 代入图上的数

$$R=\frac{256 \times 16}{8}=512$$

0 号 worker 有 512 条请求，其中约 400 条在前 25 秒完成。那条异常请求的第 2 轮是自己第 1 轮的 $150/20=7.5$ 倍。这次调查使用上限 600，但原文没有给那条请求的响应长度，所以 150 秒不能证明它顶到了上限。作者又重复了六次实验，这个尖峰再也没出现，所以它只是一个观察到的异常，不是确诊的原因；能看到它，靠的正是请求级日志。

### 接下来

下一步回到原文另一组响应长度上限实验。它没有确诊这两条异常请求，也不能证明慢 CPU reward 已修好。

出处：`cosekii/Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`，`rlhf/verl/multi-turn/tool_examples/profile.md:215-259`。

## 第 5 步 · 砍长度上限，保住 reward

**一句话。** 在独立于第 4 步异常的实验里，把响应长度上限从 1,000 降到 600，长尾请求被砍掉，报告里的最终 reward 相近，每步时间也更短。

### 图上是什么

- 先出现上限 1,000 的卡。蓝色路径从左向右上升：横方向是训练步，纵方向是 reward。平均约 500 只属于这次运行的 reward 上升期，不是两次运行共有的数值。
- 随后上限 600 的卡标出唯一改动。末相才出现它的蓝色路径和橙色「更快」标签。两条路径是概括，不是相同轨迹；原文说最终 reward 一样好，第 80 步以后上限 600 还可能更好。
- 橙色标签写明报告里的方向：上限 1,000 较慢，上限 600 较快。两个标签同宽，不表示时长；原文没有给逐次时间或加速比。
- 两次运行都有响应顶到各自的上限。第 1 步里把一步拉长的，就是这些长尾请求。
- 副标题和边界行写明这是独立上限实验，不能证明第 67 步顶到上限或 CPU reward 已修好。手机用两行紧凑的上限记录保留相同数值和相位顺序，再在下面重复这条边界。

### 公式

$$\text{cap}: 1000 \rightarrow 600,\quad \bar{L}_{1000}\approx 500$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\bar{L}_{1000}$ | 上限 1,000 的运行在 reward 上升期的平均响应长度 | 报告里上限 1,000 的曲线 |
| cap | 配置的响应长度上限 | 报告的实验 |

### 代入图上的数

图上给出上限 1,000 → 600；平均响应长度约 500 只指上限 1,000 的 reward 上升期。报告说上限 600 的最终 reward 相近，每步更快。橙色标签没有给每步秒数或加速比可供计算。

### 报告曲线 · 不在图上

原文还列了上限 500、700、800，最终 reward 都相近。上限 1,000 的运行在第 0 步就有超过 420 的平均响应长度。上限 400 的第 0 步 reward 下降 0.1，最终达到 0.95；这一节没有定义 reward 的分值范围，所以这些只作为报告读数，不画成本步的坐标或数字。这次上限 400 的运行中，平均响应长度一直没有顶到 400；从 600 降到 400 也没有继续变快。这些曲线细节都不在本步图上。原文没有给逐次时间，本章不根据上限数值或标签宽度推导时间比例。

### 证据边界

原文先讲这组上限对照，再讲后来的第 67 步调查。第 67 步使用上限 600，但原文没有给 150 秒那一轮的响应长度，所以不能断定它顶到上限。最终 reward 相近和每步更快只属于这组上限对照，不能证明第 67 步的慢生成或慢 CPU reward 已修好；原文没有提供第 67 步前后 trace 或 reward 修复测量。

### 接下来

时间线指出了慢的事件。当这还不够——比如一次很慢的 engine 调用需要看它的 kernel——下一步在不重启服务的情况下抓一段 trace。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，<code>rlhf/<wbr>verl/<wbr>multi-turn/<wbr>tool_examples/<wbr>profile.md:194-213</code>。

## 第 6 步 · 不重启服务抓一段 trace

**一句话。** 正在运行的 SGLang 服务用两次 HTTP 调用就能启停 torch profiler，nsys 也有同样的 start/stop 控制，trace 正好盖住要查的那一段。

### 图上是什么

- 第一张橙色卡片是 `POST /start_profile`。可选字段包括活动类型（`CPU`、`GPU`、`MEM`、`RPD`）、输出目录、跳过 warm-up 的 `start_step` 和自动停止的 `num_steps`；不设 `num_steps` 就一直抓到手动停止。
- 中间的蓝色卡片是服务本身：一边继续服务一边记录，抓 N 步或者抓到停止调用为止。
- 最后一张卡片是 `POST /end_profile`。每个 rank 写一个 `*.trace.json.gz`；`merge_profiles` 可以把所有 rank 合并成一个文件。在查看器（perfetto 或 Nsight Systems）里 pin 住一行，就能在缩放时对照各个 rank 的 kernel 行。
- nsys（NVIDIA Nsight Systems 的命令行 profiler）的做法是启动服务时加 `nsys profile --start-later`，之后对会话执行 `nsys start` 和 `nsys stop`；两次抓取之间服务不停。

### 工具的分工

第 2 步的事件日志回答*哪个事件、哪条请求、哪一轮*慢。本步的 trace 回答在这段时间窗里 *GPU 执行了什么*。第 1 章第 4 步的 benchmark 数字回答服务端到端*有多快*。三者各测一层；本章第 5 步的对照只改一个变量，前后读的是同一种测量。

### 来源覆盖 · 不在图上

- **turn distribution · 不画到台上。** 固定原文的 `Turn 分析` 一节说，绝大多数请求只有 1–2 轮。这里只记录这个结论，不重画各轮次数占比的图。

### 接下来

只有说清楚 trace 来自哪套配置、哪份负载，别人才能复查。下一步把这些证据放进同一份 benchmark 记录。

出处：<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>，<code>sglang/<wbr>interactive-profiling/<wbr>Interactive_Profiling_cn.md:21-133,175-214</code>。

延伸阅读：[zero-to-sglang 第 1 部分第 5 章：Benchmark 入门](https://zero-to-sglang.datawhale.cc/ch/part1/%E7%AC%AC5%E7%AB%A0_Benchmark%E5%85%A5%E9%97%A8.html)；[第 4 部分第 2 章：Profiling 与 Trace 分析](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC2%E7%AB%A0_Profiling%E4%B8%8ETrace%E5%88%86%E6%9E%90.html)。

## 第 7 步 · 记下精确重跑需要的信息

**一句话。** benchmark 记录把问题、配置、负载、逐次结果和正确性检查放在一起，没记录的字段就留白。

### 图上是什么

- 第一张卡先说明要回答什么。本章的训练运行比较 reward 和每步时间，没有报告服务的 TTFT 或 Goodput；那是另一种测量目标。
- 第二张卡把本章已经展示的事实填进记录。蓝色两行是报告的负载和概括结果，橙色一行是本章没记的配置与逐次证据。
- 最后一张卡回答别人现在能否精确重跑。配置、确切输入和每次结果仍有问号，所以还不能。
- 蓝色表示本章已报告的事实，橙色表示精确重跑需要、但本章没记的字段。空白不是 0，也不表示原作者在别处没有记录。

### 公式

$$R=(Q,S,W,M,C)$$

这个元组表示「把这些字段放在一起」，不是算术加法。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 一份可复现的 benchmark 记录 | 本步 |
| $Q$ | 问题和测量目标 | 模型能力、服务性能、事件或 trace |
| $S$ | 运行配置 | run commit（确切的代码版本）、完整命令、硬件、模型、精度、并发、warm-up 和 seed（固定随机选择） |
| $W$ | 负载 | 请求集及其输入、输出长度分布 |
| $M$ | 测量结果 | 成功次数和每次指标，包括波动 |
| $C$ | 正确性证据 | reward、期望回答或其他输出检查 |

### 代入图上的数

报告的配置给出 $256\times16=4{,}096$ 份响应，分给 8 个 worker 就是 $4{,}096÷8=512$ 份。第 4 步已用同一组输入得到每个 worker 512 份。报告比较响应上限 1,000 和 600，并把它称为只改一个变量的对照；报告说 reward 收敛相同、每步更快。本章没有逐次时间，画不出结果的波动。

完整记录还要检查这些字段：

- **目标和层次。** 模型能力、端到端服务、事件计时和 kernel trace 分开记。服务运行按第 1 章的定义记录 TTFT、TPOT、ITL、E2E 百分位，以及 Throughput 和 Goodput；事件日志或 trace 不能替代这些测量。
- **配置和负载。** 记下代码 commit、完整命令、硬件、模型、精度、并发或请求速率、warm-up 和 seed。两边使用同一个请求集，并固定输入、输出长度分布。
- **逐次结果和正确性。** 记下成功次数、每次测量和波动，不只报平均数。使用 profiler 做对照后，关闭 profiler 再测端到端结果。速度旁边还要保留 reward 或期望回答检查。

橙色空白只表示本章没记这些字段，提醒读者还要补什么；空白不把未报告的值变成 0，也不表示实验失败。

### 测量控制 · 背景，不在图上

`Awesome-ML-SYS-Tutorial/sglang/sglang-omni/batch.md` 区分独立实验重复和同一轮里的多个请求，并比较逐轮波动。`cpu-first-class-citizen-zh.md` 说明同一个 commit 在其他任务争用 CPU 时也会变慢。这两篇文章提醒我们在真实验证记录里写明独立重复、离散程度和 CPU 争用控制。本章没有重跑这些实验，也没有把它们的测量值画到这一步。

### 接下来

这份记录分清了计时证据和缺失证据。下一步先看两段 trace 窗口要对齐哪些字段，才能比较其中的局部时长。

出处：[zero-to-sglang 第 1 部分第 5 章：Benchmark 入门](https://zero-to-sglang.datawhale.cc/ch/part1/%E7%AC%AC5%E7%AB%A0_Benchmark%E5%85%A5%E9%97%A8.html) §§2、4–5；[第 4 部分第 2 章：Profiling 与 Trace 分析](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC2%E7%AB%A0_Profiling%E4%B8%8ETrace%E5%88%86%E6%9E%90.html) §2。GSM8K 报告数值来自 [`Awesome-ML-SYS-Tutorial@d1f309b4`](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/tree/d1f309b46f81a23e8b6ca0718c05bc897fafacf7)，`rlhf/verl/multi-turn/tool_examples/profile.md:187-259`。测量控制背景来自 `sglang/sglang-omni/batch.md:119-139,221-235` 和 `sglang/sglang-omni/cpu-first-class-citizen-zh.md` 的 CI 争用与生产边界小节。

## 第 8 步 · 比较同一段 trace 窗口

**一句话。** 两段 trace 的请求和执行窗口一致后才能比较，最后的速度和正确性检查要在 profiler 外完成。

### 图上是什么

- `第 1 次运行 · 窗口` 和 `第 2 次运行 · 窗口` 是构造对照计划里的两次运行，不是原文提供的文件。这里的执行窗口是一个请求在一个 worker、一个训练步、一个轮次里选的事件。两张卡都写请求 A、worker 0、第 67 步和第 2 轮，窗口卡里没有 cap。这个计划里，第 1 次运行对应 cap 1,000，第 2 次运行对应 cap 600。对应关系由对照卡的 config 字段给出，不属于窗口定义。
- 对照卡先把 `config: cap 1000 → 600` 标为唯一计划改动。下一相第一行蓝字逐项核对请求、worker、step 和 turn，第二行蓝字写出目标事件和代码位置。橙色一行随后走到 trace 外：关闭 profiler，再检查 reward。
- 图上的算式写出 `async_generate` 和 `sglang_rollout.py`，让被比较的事件有名字和来源。原文没有提供前后 trace 文件和逐次结果，所以舞台不声称提速。
- 蓝色表示保持相同的字段，橙色表示最后检查。cap 只在对照卡上标为计划改动，不属于窗口字段，也不使用相同字段的颜色。

### 公式

$$W=(q,r,s,u,e),\qquad W_1=W_2$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W$ | 被比较的执行窗口 | 本步 |
| $q$ | 请求身份 | 构造标签：请求 A |
| $r$ | 运行请求的 worker 或 rank | 第 4 步：worker 0 |
| $s$ | 训练步 | 第 4 步：第 67 步 |
| $u$ | 请求里的模型／工具轮次 | 第 4 步的异常请求：第 2 轮 |
| $e$ | 目标事件 | 第 2 步计时器记录的 `async_generate` |

cap 是有意改变的实验条件，不属于识别同一执行窗口的字段。真实对照还要固定请求正文和其他所有配置。

### 代入图上的数

第 4 步给出 worker 0、第 67 步和第 2 轮，第 5 步给出上限 1,000 和 600。请求 A 只是选一个请求的占位符，不是原文的请求编号。两个窗口没有时长，因此算不出局部或端到端加速比。

这份对照记录有四道检查：

1. 对齐请求、worker 或 rank、训练步、轮次和目标事件。`async_generate` 对应第 2 步 `sglang_rollout.py` 里的事件计时器。
2. 只在同一窗口里比较局部事件。局部事件变短，不等于整次运行变快。
3. 关闭 profiler，再测端到端结果并保留逐次时间。时间旁边保留 reward 或期望回答检查。
4. 写清缺失证据。本章没有前后 trace 文件和逐次结果，不能根据这个构造计划声称实测提速。

### 工具分工 · 背景，未全部画出

- **benchmark** 测端到端行为，**profiler** 记录执行过程，**trace** 保存记录下来的事件，**viewer** 把事件显示出来。舞台展示了 benchmark 检查和 profiler／trace 流程；viewer 是第 6 步的背景，没有台上对象。
- 这里的 profiler trace 不是 Dynamo 的请求 tracing。后者不在本步使用，也没有画出。
- 第 7 步的完整配置字段——commit、命令、硬件、模型、精度、并发、warm-up 和 seed——属于 benchmark 记录，本步没有重画。两个窗口都要带上同一份记录。

### 接下来

第 9 步用一个真实 PR 做对照，把局部 trace 的变短和全部四行端到端结果放在一起，不再根据上面的构造计划声称提速。

出处：[zero-to-sglang 第 4 部分第 2 章：Profiling 与 Trace 分析](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC2%E7%AB%A0_Profiling%E4%B8%8ETrace%E5%88%86%E6%9E%90.html) §§2.1–2.3；[第 1 部分第 5 章：Benchmark 入门](https://zero-to-sglang.datawhale.cc/ch/part1/%E7%AC%AC5%E7%AB%A0_Benchmark%E5%85%A5%E9%97%A8.html) §§4–5。窗口标签复用 [`profile.md:187-259`](https://github.com/cosekii/Awesome-ML-SYS-Tutorial/blob/d1f309b46f81a23e8b6ca0718c05bc897fafacf7/rlhf/verl/multi-turn/tool_examples/profile.md)；计时器位置为 `PrinsYin/verl@f1c6ee60` 的 [`sglang_rollout.py`](https://raw.githubusercontent.com/PrinsYin/verl/f1c6ee60ae701789875b00616e45bd0ae5cb171c/verl/workers/rollout/sglang_rollout/sglang_rollout.py)。

## 第 9 步 · 局部与整个服务

**一句话。** PR #13587 从一小段 GPU 工作里删掉独立的 padding 填充，作者的端到端表格则说明：局部省下的 16.7%，放到整个服务里只剩很小的增益。

### 图上是什么

- 标题点名真实 PR #13587，并说明它换成另一个实验，不再接着第 8 步的构造计划。桌面写全请求 A 的计划，手机标题缩成「第 8 步计划」。PR 作者的局部 trace 和服务结果都不属于请求 A 的上限 1,000 → 600 实验。
- 这组修改前后只讲旧实现里元素数大于 4,096 的大 buffer 分支。更小的 buffer 早已在 alignment 内补格。
- **修改前**有两张操作卡。`fill_` 是独立的 GPU 操作，负责把无效 ID 写进多余位置。`alignment` 是已有的操作，负责排列专家计算所需的 token 位置。
- 随后出现**修改后**。虚线 `消失` 表示独立调用被删掉，`align+pad` 则保留必需的工作：alignment 仍会写入同一个无效 ID。操作卡只表示顺序，不表示每个操作各占多长时间。
- 两根时长条共用一把尺。这段局部工作从 7.854 μs 降到 6.544 μs，省下 1.310 μs。
- 一个构造的补格记录在两种状态里保持不变：真实 ID `[0,1,2]` 加无效 ID 3，得到 `[0,1,2,3]`。这里 `numel = 3`，表示输入 token 数，所以最后的 3 是无效标记，不是第四个真实 token。这个记录只解释机制，不是 trace 数据。
- 随后逐行展示作者报告的全部四组服务 benchmark。`c` 是最大并发数，也就是服务同时处理多少条请求。`修改前 → 修改后` 比较输出吞吐，单位是每秒 token 数。计划的 prompt 数 5、20、80、160 写在测量边界里。
- 最后一相说明删掉的 fill 只是一小段，其他工作仍在。示意条把一小格橙色 fill 放在剩下的 attention、专家计算和通信旁边。条长不是实测的总步占比。因此局部省下 16.7%，不会让整个服务也快 16.7%。
- 橙色表示独立 fill 调用，蓝色表示 alignment 仍填额外位置。桌面用红色表示当前卡片；手机紧凑布局直接标记操作。所有操作卡都是重新画的示意，不是作者原始截图。

### 公式

$$\Delta t=7.854-6.544=1.310\ \mu s,\qquad p_{local}=\frac{1.310}{7.854}\times100\%=16.7\%$$

$$p_c=\left(\frac{T^{PR}_c}{T^{main}_c}-1\right)\times100\%$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\Delta t$ | 选中的局部工作省下的时间 | PR 的 trace 选区 |
| $p_{local}$ | 这段工作省下的百分比 | $\Delta t$ 除以修改前的时长 |
| $c$ | 一组 benchmark 的最大并发数 | 作者的 benchmark 命令 |
| $T^{main}_c$ | 并发为 $c$ 时，修改前的输出吞吐 | 作者的 `ds_r1_main` 汇总 |
| $T^{PR}_c$ | 并发为 $c$ 时，修改后的输出吞吐 | 作者的 `ds_r1_pr` 汇总 |
| $p_c$ | 并发为 $c$ 时的吞吐变化 | 由两个报告值算出 |

### 代入图上的数

- $c=1$，5 个 prompt：$105.806\rightarrow105.542$ token/s，即 −0.25%。
- $c=4$，20 个 prompt：$372.914\rightarrow373.976$ token/s，即 +0.28%。
- $c=16$，80 个 prompt：$1{,}049.407\rightarrow1{,}060.126$ token/s，即 +1.02%。
- $c=32$，160 个 prompt：$1{,}657.395\rightarrow1{,}675.659$ token/s，即 +1.10%。

对较大的两档并发，图上分别算出 $1{,}060.126÷1{,}049.407-1=+1.02\%$ 和 $1{,}675.659÷1{,}657.395-1=+1.10\%$。并发 1 的负结果和并发 4 的小幅正结果也保留，不能只挑有利行。

prompt 数是计划输入数，不是报告的成功数／总数。来源没有分类 null 或无穷样本，也没有逐次重复运行的分布，所以这些行不能证明每种负载都能稳定获益。

### 测量边界

作者的命令使用 DeepSeek-R1、TP8、随机输入和输出长度 1,000、`random-range-ratio=1`，每档配置有 5 次 warm-up。局部 trace 和全部四行服务结果都来自作者报告，本章没有重跑。attention、专家计算和通信仍占着模型其余的执行时间，所以局部百分比不能直接当成整个服务的百分比。

**Mean TPOT · 不画到台上。** 同一来源给四档配置的 mean TPOT 分别为 9.067 → 9.164、10.243 → 10.211、14.590 → 14.482 和 18.158 → 18.030 ms。本步只比较输出吞吐，这些 TPOT 数值不画到台上。

合并 diff 给 `pad_sorted_token_ids` 传入 `True`。同一版本的 `sgl-kernel/csrc/moe/moe_align_kernel.cu` 在 `if (pad_sorted_token_ids)` 里给 padding 区域写入 `numel`。因此图上说的是独立调用消失，padding 工作仍保留。

### 正确性证据 · 不在图上

PR 还报告了一次完成 1,319 道题的 GSM8K 运行，accuracy 为 0.938，invalid 为 0。它没有给出配对的 main／PR accuracy，不能据此证明两版输出等价。这项证据不画到本步。

### 接下来

收尾回顾第 1 步的长尾和第 8 步的对齐窗口：先确认必要工作仍完成，再比较局部与端到端结果。下一章改看另一种资源：请求结束，allocated 回到原值，reserved 却继续增长。

出处：[zero-to-sglang 第 4 部分第 2 章 §3](https://zero-to-sglang.datawhale.cc/ch/part4/%E7%AC%AC2%E7%AB%A0_Profiling%E4%B8%8ETrace%E5%88%86%E6%9E%90.html)；[SGLang PR #13587](https://github.com/sgl-project/sglang/pull/13587) 及其 [benchmark 评论](https://github.com/sgl-project/sglang/pull/13587#issuecomment-3558359315)；合并提交 [<code>bfcf15a<wbr>129fd4e26ef8d4af140f30cbcf02a6696</code>](https://github.com/sgl-project/sglang/commit/bfcf15a129fd4e26ef8d4af140f30cbcf02a6696)，<code>python/sglang/srt/layers/moe/<wbr>fused_moe_triton/<wbr>moe_align_block_size.py:69-81</code> 与 <code>sgl-kernel/csrc/moe/<wbr>moe_align_kernel.cu</code> 的 `pad_sorted_token_ids` 分支。
