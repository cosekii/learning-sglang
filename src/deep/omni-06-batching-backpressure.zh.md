## 第 1 步 · 一张请求地图和一次共享权重读取

> **一句话：** 第 5 章第 7 步留下的 KV 传输不会变成就绪工作；另起就绪的 Llama 例子，A、B 共用一次 16 GB 权重读取，再展开本章的语音请求队列地图。

### 图上是什么

- Omni 第 5 章第 7 步留下的 KV 传输不会重跑或变成就绪工作，它的租约也不计入权重流量。上方对照另起 Learning SGLang 第 5 章第 2 步的就绪 Llama-3-8B/H100 例子。分开读取两次 16 GB，权重流量是 32 GB；A、B 共用一次读取则是 16 GB，两个 token 仍共用一个 4.8 ms 的步。这是机制示例，不是 Omni 实测。
- 实现地图跟随一条构造语音请求，从 Router／coordinator 准入，经过 `audio_encoder`、`thinker + talker_ar`（`OmniScheduler`）、`code2wav` 和 `DirectResponseBody`，最后回到客户端。`SimpleScheduler` 收集现成工作，`OmniScheduler` 保留 running 和 waiting 行，`DirectResponseBody` 转发客户端 poll。FIFO 表示先到先处理。
- 步号标出后续每个机制的位置：第 2 步收集，第 3 步 AR，第 4 步可选参考编码，第 5 步音频编码，第 6 步完整请求和流式 Code2Wav，第 7 步 FIFO 实测，第 8 步准入，第 9 步响应 poll。地图明确标出第 2 步的 5 ms 反事实、第 4 步的教学上限 4、第 6 步的构造选择器、第 8 步的教学上限 2 和 no-fail-fast 虚线（假想的队列），以及第 9 步的假设 pump。测量卡上的 B 表示 batch 上限，不是请求 B：B1 每次调用一条，B8 每次最多八条。
- 地图使用真实实现名称和构造的 A、B。可选参考编码是侧边输入；历史 FIFO 测量是 batching 的证据，不是请求路线里的另一个 stage。

### 代入图上的数

设借用例子中一次模型 pass 读取的权重为 $W=16\,\mathrm{GB}$，这一步耗时为 $T=4.8\,\mathrm{ms}$。A、B 分开读取得到：

$$2W=2\times16=32\,\mathrm{GB}$$

共享读取则为 $W=16\,\mathrm{GB}$，少读 $32-16=16\,\mathrm{GB}$；图上的这一步仍为 $T=4.8\,\mathrm{ms}$。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W$ | 一次模型 pass 读取的权重字节 | Learning SGLang 第 5 章第 2 步 |
| $T$ | 该例中共享一步的耗时 | Learning SGLang 第 5 章第 2 步 |

### 路线边界与出处

地图不声称每个模型都启用每条可选路径。`ReferenceEncodeService` 在第 4 步的对照需要支持列表的 batch hook。第 6 步把完整请求和流式 vocoder 状态分开。第 7 步的 B1／B8 数字属于后面的历史 H200 设置。

- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:45-80,148-197</code>：地图中 encoder 和完整请求 vocoder 使用的一次性收集。
- <code>sglang_omni/scheduling/<wbr>omni_scheduler.py:566-617</code>：AR scheduler 的 running 和 waiting 集合。
- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:139-196</code>：可选参考编码和能力检查。
- <code>sglang_omni/models/minicpm_o/<wbr>stages.py:166-202,397-465</code>：音频编码和完整请求 Code2Wav。
- <code>sglang_omni/scheduling/<wbr>streaming_vocoder.py:776-817</code>：流式 vocoder 路径。
- <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:75-101</code>：直接响应 poll。

### 接下来

第 2 步从 `SimpleScheduler.collect_batch` 开始：现成工作可以立即运行，也可以等到收集截止点。

## 第 2 步 · 凑批等待会把计算往后推

> **一句话：** 出厂的零等待路径立即收集 A、B；教学对照等到 5 ms 才收集，而 C 在 6 ms 才到，仍然没赶上。

### 图上是什么

- 两幅图使用同一份输入：四个调度 batch 空位，A 在 0 ms 首到，B 也已就绪，C 在 6 ms 到达。
- 左图是出厂路径，`max_batch_wait_ms=0`。它先播放，立即收集现成的 A、B，剩余两格空着，计算从 0 ms 开始。
- 右图是教学对照，`max_batch_wait_ms=5` 且 `batch_wait_when_idle=true`。A 在 0 ms 首到，把截止时间设为 $0+5=5$ ms。到期仍只有 A、B，于是计算从 5 ms 开始。
- 动画先完成出厂收集，再把对照面板的游标推进到截止点。随后 C 在 6 ms 到达，两次都没赶上。
- 手机先显示出厂面板，再显示教学面板，末相用两张紧凑卡保留两条开始时间、idle 标志、出厂路径的空位和 C 晚到。
- 蓝色表示已经排队、可以执行的工作，橙色表示为了凑批额外等待。C 的刻度在 6 ms，两次收集都没有把它收进去。
- 这里只比较收集策略，不画 GPU 计算耗时、前一批占用、网络传输或其他队列。两幅图的差别只有主动收集等待。

### 代入图上的数

设主动等待预算为 $W=5\,\mathrm{ms}$，零等待预算为 $W_0=0\,\mathrm{ms}$。在其他时间都不画的教学例子里，A、B 开始计算的额外延迟为：

$$\Delta t=W-W_0=5-0=5\,\mathrm{ms}$$

batch 上限为 $B=4$，现成请求数为 $N=2$，未填的空位数为：

$$E=B-N=4-2=2$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W$ | 对照面板的主动收集预算 | 教学构造的 5 ms |
| $W_0$ | 出厂路径的收集预算 | 出厂零等待设置 |
| $\Delta t$ | 本例仅由收集预算带来的开始时间差 | 5 ms 减 0 ms |
| $B$ | 一次调度收集的容量上限 | 教学构造的四个位置 |
| $N$ | 收集开始时已经到达的请求数 | A、B 两条 |
| $E$ | 没有请求填入的位置数 | 四格减两条请求 |

这些数字只描述构造时间线。$5\,\mathrm{ms}$ 不是实测延迟，$B=4$ 也不是本章声称的模型默认值。实际请求的完成时间还包括计算和其他等待。

### 零等待究竟去掉了什么

`SimpleScheduler.collect_batch()` 先拿第一条消息。配置了 `batch_compute_fn` 且上限大于 1 时，它继续用 `get_nowait()` 取现成消息；队列为空且等待预算为 0，就立即停止收集。因此「上限为 4」不等于「必须凑够 4 条」。

当 `batch_wait_when_idle=true` 时，首条消息会建立一个等待截止时间。队列暂时为空时，代码用剩余预算做阻塞 `get(timeout=remaining)`。本例没有新请求在 5 ms 内到达，所以等待只推迟了 A、B，没有换来更大的 batch。

### 边界与出处

本步只讲 `SimpleScheduler` 的一次性 `new_request` 收集，不把它套到 AR（自回归）的持续运行 batch；后者每轮给每个未完成请求生成下一个 token。`batch_wait_when_idle=false` 时，第一条消息不会建立空闲等待截止；收到第二条后才可能开始等待。图中没有展开这个分支，也没有展开按 `max_batch_cost` 拒绝超预算消息的逻辑。

- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:45-80</code>：`batch_compute_fn`、`max_batch_size`、`max_batch_wait_ms` 和 `batch_wait_when_idle` 的构造参数。
- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:148-197</code>：先取首项、按上限收集、空闲时按剩余预算等待，以及零等待退出。
- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:248-280</code>：批量调用 `batch_fn`，再按消息顺序逐项返回结果。

行号对应 <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>。

### 接下来

第 3 步应用这条 AR 规则。running batch 跨轮保留这些请求，并在空位出现后补入等待者。

## 第 3 步 · running batch 会跨轮保留请求

> **一句话：** 第 1 轮 A、B 各加一个 token，A 结束；C 通过行数和 token 检查后先单独计算一次，再和 B 一起进入下一轮 decode。

### 图上是什么

- 一个 running row 是一个未完成请求跨轮保留的位置。本教学例子有两行和 14 个 token 的预算。一轮普通 decode 给本次处理的每行各加一个 token。
- 开场 A 在 row 0，有 5 个 token；B 在 row 1，有 7 个。C 有 3 个 prompt token，正在等待。此时没有空行，教学 token 账也是 $12+3=15>14$。
- 第 1 轮 A 从 5 变为 6，B 从 7 变为 8。A 结束并释放 row 0，B 仍留在 row 1。C 现在有空行，$8+3=11\leq14$ 也有 token 空间。
- C 的首次计算是 prefill：读取 C 的 3 个 prompt token，产生第一个新 token，所以 C 从 3 变为 4。这个独立过程中 B 停在 8。C 补进 row 0，B 保持 row 1。
- 第 2 轮 B、C 一起 decode。B 从 8 变为 9，C 从 4 变为 5，最后 $9+5=14\leq14$。
- 蓝色表示 running row，橙色表示 waiting request，灰色表示 finished。底部逐相保留行号和 token 算式。手机一次只显示正在变化的面板。末相先列第 1 轮 A／B decode，下一行再列 C 的独立首次计算和第 2 轮 B／C decode，同时保留复用的行和三组 token 总数。

### 代入图上的数

设请求行数上限为 $R=2$。第 1 轮开始时有 $U_1=2$ 条运行请求：

$$F_1=R-U_1=2-2=0$$

A 结束后、C 补入前，$U_2=1$：

$$F_2=R-U_2=2-1=1$$

教学 token 检查中，设预算为 $T=14$，$E$ 是 running batch 仍保存的 token 数，$I=3$ 是 C 新带来的 prompt token 数。本例要求 $E+I\leq T$：

$$\text{开场：}E+I=(5+7)+3=15>14\Rightarrow C\text{ 等待}$$

$$\text{A 结束后：}E+I=8+3=11\leq14\Rightarrow C\text{ 可开始}$$

C 的 prefill 产生一个 token，得到 $8+4=12$。下一轮 decode 给每行各加一个 token，得到 $9+5=14$。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 请求行数上限 | 教学构造的 2 行 |
| $U_1,U_2$ | A 结束前、后的运行请求数 | 2，随后 1 |
| $F_1,F_2$ | A 结束前、后的空行数 | $R-U$，得到 0，随后 1 |
| $T$ | 教学 token 预算 | 构造值 14 |
| $E$ | running batch 仍保存的 prompt 和输出 token 总数 | 开场 12；A 结束后只剩 B 的 8 |
| $I$ | 简化检查中新请求的 prompt token 数 | C 的构造值 3 |

这些 token 数是教学抽象，不是实现完整的准入公式。pinned 普通分页路径会通过剩余容量体现已分配 KV，预留估计的未来 decode token 和其他开销，并使用严格 `<` 比较。图上的 `existing + incoming ≤ token budget` 只用于这个构造例子。

### 与一次性收集的差别

第 2 步的 `SimpleScheduler` 对一批输入调用一次 `batch_fn`，逐项返回结果。AR 请求则要在多轮 prefill/decode 中前进。`OmniScheduler` 因此同时保存 `waiting_queue` 和 `running_batch`，并在每轮重新判断可否接纳 prefill。

这种让未完成请求留在运行集合、结束请求释放位置、等待请求补位的做法叫 continuous batching。这里的「continuous」描述调度集合跨轮延续，不表示 GPU 永不空闲，也不表示每条请求同时只执行一个 kernel。

### 为什么 C 先单独计算一次

scheduler 选择 C 做 prefill 时，B 已有的 decode batch 等待。C 的 prefill 返回后，它的行才加入 running batch；下一次选择才能让 B、C 一起 decode。动画依次画出这三个状态，不让 C 凭空出现在共同 decode 中。

「每轮加一个 token」只指本例普通、非推测的 decode 处理行。中间一段 chunked prefill 可以不产出 token，speculative decoding 可以一次提交多个 token，没有被本次选中的行也不产出 token。

### 配置助手 · 不画在图上

`build_generation_batch_overrides()` 归一化 `max_running_requests`，在未显式给出时让 `cuda_graph_max_bs` 和 `torch_compile_max_bs` 跟随它，并构造 CUDA Graph batch ladder。`validate_generation_batch_policy()` 再检查正值、graph 上限和 model buffer 是否覆盖运行上限。

这些函数创建并校验 `ServerArgs`。它们没有 `waiting_queue.append`、`running_batch.reqs` 或逐轮调度循环，不能把配置助手画成实际排队者。MiniCPM-o talker 工厂当前传入的运行上限为 32，并另设 `max_total_tokens = 32 * max_seq_len`；本图的两行不是这份默认值。

### 边界与出处

本步画正常完成、C 的 prefill 和补位，不展开 priority、preemption、session 行复用、chunked prefill 或可选 prefill coalescing。当前 `OmniScheduler` 确实还有按配置启用的 prefill 等待窗口，不能从本图推出「AR 永远不会主动等待」。

- <code>sglang_omni/scheduling/<wbr>omni_scheduler.py:566-617</code>：从 model runner 读取运行上限，初始化 `waiting_queue` 和 `running_batch`。
- <code>sglang_omni/scheduling/<wbr>omni_scheduler.py:2764-2805</code>：判断 running batch 是否接受 prefill，并同时检查可分配请求数。
- <code>sglang_omni/scheduling/<wbr>generation_batch_policy.py:229-290</code>：构造运行、CUDA Graph 和 torch.compile 的 batch 配置；`363-461`：校验这些限制。
- <code>sglang_omni/models/minicpm_o/<wbr>stages.py:251-307</code>：MiniCPM-o talker 使用 32 的默认运行上限并调用配置校验。
- `python/sglang/srt/managers/scheduler.py:3934-4003`：合回上一个 extend batch，并先选择 prefill，再选择已有 decode batch。
- `python/sglang/srt/managers/scheduler_components/batch_result_processor.py:1029-1049,1111-1131`：普通、非推测 decode 的每个处理行产出一个 token。
- `python/sglang/srt/managers/schedule_policy.py:673-680,733-737,1404-1439` 和 `python/sglang/srt/mem_cache/prefill_budget.py:91-130`：剩余容量、未来预留、其他开销和严格 token 比较。

Omni 行号对应 <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>。SGLang 行号对应其 pinned `sglang==0.5.23` 源码 `297e54fd105e974cdf401e5b4d20253a22c16f90`。

### 接下来

第 4 步回到一次性工作，看 `ReferenceEncodeService` 怎样只取队列里已经存在的编码请求，以及为什么只调大上限还不足以启用 batch。

## 第 4 步 · 先看出厂逐条调用，再看可选的一次批调用

> **一句话：** 出厂上限 1 需要三次直接 `encode_one()`，教学上限 4 且 hook 支持批处理时只需一次 `encode_batch()`；两条路都在 D 到达前返回 A、B、C 的结果。

### 图上是什么

- 两幅图从相同的 A、B、C 就绪输入、零收集等待和晚到的 D 开始。先播出厂路径：上限为 1，`batch_queue = None`，三行是直接调用 `encode_one(A)`、`encode_one(B)`、`encode_one(C)`。A→B→C 只是构造的播放顺序，不是服务的串行保证；不同调用方的直接调用可以并行。
- hook 是模型自己的编码实现。`hook.can_encode_batch() = true` 表示这个实现能接收一组请求。教学面板保留相同的三行，上限为 4，所以 `batch_queue` 用 `get_nowait()` 收走三条请求。一次 `encode_batch([A, B, C])` 给三行分别送回结果，四个位置中有一个留空。
- 出厂动画依次播放 A 的调用和结果、B 的调用和结果、C 的调用和结果，随后 D 才到。教学动画随后收走三条、执行一次调用、返回三份结果，再让 D 到达。D 因此错过两条路上已经完成的工作。
- 两幅图末相都是 `3/3 results returned`。左边的 D 进入下一次 `encode_one`，右边的 D 进入下一次收集。两条路都不保留 AR running batch。
- 桌面图中，蓝色表示编码工作，橙色表示晚到的 D。手机使用不带这套颜色图例的中性卡。播放时只显示正在变化的面板，末相用两张紧凑卡保留调用次数、三份结果和两条路上的晚到 D。

### 代入图上的数

设已就绪请求数为 $N=3$，出厂上限为 $B_0=1$。出厂路径需要：

$$C_0=N/B_0=3/1=3\text{ 次直接调用}$$

教学上限为 $B=4$ 时，实际收集数和剩余空位为：

$$K=\min(B,N)=\min(4,3)=3,\qquad E=B-K=4-3=1$$

这 $K=3$ 条请求共用一次批调用，所以 $C_1=1$。两条路都返回 $R=3$ 份结果。D 不属于 $N$，因为它在两条路的调用完成后才到达。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 每条路开始时的就绪请求数 | A、B、C；D 尚未到达 |
| $B_0$ | 出厂请求上限 | 构造函数默认值 1 |
| $C_0$ | 出厂路径的直接调用数 | 三条请求除以每次一条 |
| $B$ | 教学请求上限 | 构造的 4 |
| $K$ | 教学批次实际收集的请求数 | 4 和 3 取较小值 |
| $E$ | 教学批次没有使用的位置 | 四格减三条，得到一格 |
| $C_1$ | 教学路径的调用数 | 一次 `encode_batch()` |
| $R$ | 每条路返回的完整结果数 | A.result、B.result、C.result |

### 默认路径与可选批处理

`ReferenceEncodeService` 的构造函数把默认上限设为 1、默认等待设为 0。只有 `max_batch_size > 1` 且 `hook.can_encode_batch()` 返回真，才创建 `queue.Queue` 和批量 worker。出厂上限下，`encode_leader()` 看到 `batch_queue = None`，直接调用 `hook.encode_one(item)`。这里不获取顺序锁，不同调用方的直接调用可以并行；图上的 A→B→C 只是为了让调用次数容易读。

批量 worker 先用阻塞 `get()` 取得第一条。首条到来前没有工作，因此这条等待不是「为了凑大批而推迟已有工作」。拿到首条后，代码先按剩余容量做 `get_nowait()`；只有配置了正等待预算，才可能在队列暂时为空时继续等到截止时间。本步保持等待为 0，所以只取现成三条。

批计算返回 `list[ArtifactT | BaseException]`。worker 逐项把产物或异常写进该请求自己的 `Future`。批量 hook 抛出普通异常时，`encode_batch()` 会退回逐条 `encode_one()`，因此一条失败不必拖垮同批其他请求。

### 边界与出处

本步不声称某个 MiniCPM-o 模型已默认启用这个参考编码 batch，也不把 4 当成推荐值。它只对照出厂直接路径与当前服务提供的可选机制。请求取消、底层 hook 的具体并发实现和算子内部怎样 padding 都不在图中。

- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:139-196</code>：默认上限、零等待、hook 能力检查，以及批量队列和 worker 的创建条件。
- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:222-229</code>：没有 batch queue 时直接调用 `hook.encode_one(item)`。
- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:231-290</code>：首条获取、非阻塞收集、可选剩余时间等待、单批计算和逐项写回 `Future`。
- <code>sglang_omni/scheduling/<wbr>reference_encoder.py:317-342</code>：调用批量 hook，并在普通异常时退回逐条编码。

行号对应 <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>。

### 接下来

第 5 步给请求加上 mel 帧成本：即使条数还没达到上限，下一项若会超出成本预算，也要留到下一批。

## 第 5 步 · 条数没满，声音帧预算也可能先满

> **一句话：** A、B 合计 21000 帧，再加 C 会变成 27000 帧；虽然三条少于八条上限，C 仍要留到下一批。

### 图上是什么

- 顶部是 MiniCPM-o `audio_encoder` 的真实配置：最多 8 条请求、零主动收集等待、每批最多 24000 个计费 mel 帧。
- 一个 mel 帧可以想成声音特征矩阵里的一小列。换算带先把 30 秒音频变成 3000 列，再放大其中一列：一列装 10 ms 的 mel 特征，所以每秒有 100 列。
- 教学例子让 A 计 5 个完整窗口，B、C 各计 2 个。每个完整窗口按 3000 帧计，所以三条分别是 15000、6000、6000 帧。
- 桌面两图从同一原点起，共用 0–27000 帧的比例尺。24000 帧虚线上限的位置相同，所以同样的 A、B 在两图里一样宽。
- 左图收集 A、B，共 21000 帧，还剩 3000。右图试着加入 C，总成本变成 27000 帧，虚线的 24000 帧上限被越过。
- 动画先让 C 在 `pending_messages` 等待，再显示等宽的试算段和 27000 帧总数，最后把暂缓的 C 改成虚线，并用 `appendleft()` 放回队首。试算段留在图上，27000 的算式才有看得见的来源。
- scheduler 不把 C 塞进这批，而是把它放回 `pending_messages` 的队首并结束本次收集。C 是在 scheduler 内部留到下一批，不是向客户端返回拒绝。请求条数上限和帧成本上限必须同时通过。
- 手机用 `1 mel 帧 = 1 列` 对齐 caption 和图上的单位。一次只显示正在变化的面板，末相用两张紧凑卡保留 A+B 装得下、C 留到下一批和同一组算式。

### 代入图上的数

换算带使用每秒列数 $r=100\,\mathrm{columns/s}$，由 $1000\,\mathrm{ms}\div10\,\mathrm{ms}=100$ 得出：

$$30\,\mathrm{s}\times r=30\times100=3000\,\mathrm{columns}$$

设完整窗口的计费帧数为 $F=3000$。A、B、C 的窗口数分别为 5、2、2，因此：

$$C_A=5F=15000,\qquad C_B=2F=6000,\qquad C_C=2F=6000$$

只收集 A、B 时：

$$C_{AB}=C_A+C_B=15000+6000=21000\leq24000$$

再加入 C 时：

$$C_{ABC}=C_{AB}+C_C=21000+6000=27000>24000$$

超出量为：

$$O=C_{ABC}-24000=27000-24000=3000$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | 每秒的 mel 列数 | 1000 ms 除以每列 10 ms |
| $F$ | 一个完整音频窗口的计费帧数 | 30 秒乘每秒 100 列 |
| $C_A,C_B,C_C$ | 三条教学请求的调度成本 | 5、2、2 个完整窗口乘 3000 |
| $C_{AB}$ | A、B 同批的总成本 | 15000 加 6000 |
| $C_{ABC}$ | 假设三条同批的总成本 | 21000 加 6000 |
| $O$ | 三条同批会超出的帧数 | 27000 减 24000 |

这里的 5、2、2 个窗口是教学构造。真实上限的确等价于 $8\times3000=24000$ 个完整窗口，但不代表任何八条短请求都一定占满预算，也不代表帧数与延迟严格成正比。

### 成本从哪里来

`request_mel_frame_cost()` 从请求构造出 encoder 输入。可跳过编码的请求成本为 0；其余请求按「窗口数乘最大窗口帧数」收费。代码刻意按完整窗口计费，用来约束跨请求 padding 后的工作量，而不是只按有效声音长度求和。

`create_encoder_executor()` 把这个函数作为 `request_cost_fn` 交给 `SimpleScheduler`，并把 `max_batch_mel_frames` 交给 `max_batch_cost`。真正批量计算时，不同长度的输入还会 pad 到本批最大帧数，再做一次 encoder 调用。

收集循环同时检查两个条件：`len(batch) < max_batch_size`，以及加入下一项后 `batch_cost + msg_cost <= max_batch_cost`。条数通过而成本不通过时，下一项通过 `appendleft()` 留回 pending，不会在这批后面继续寻找更小的请求。

### 边界与出处

首条消息先进入 batch，后续消息才做超预算检查。因此一条自身就超过预算的请求仍可单独执行，不会被成本检查永久卡住。本步没有展开这个分支，也不把成本预算说成精确的显存或 FLOP 测量。

- <code>sglang_omni/models/minicpm_o/<wbr>config.py:57-70</code>：当前 audio encoder 的 8 条、零等待和 24000 帧配置。
- <code>sglang_omni/models/minicpm_o/<wbr>stages.py:166-202</code>：完整窗口成本函数，以及它与 `SimpleScheduler` 的接线。
- <code>sglang_omni/scheduling/<wbr>simple_scheduler.py:148-197</code>：条数与成本双上限、超预算时 `appendleft()` 并停止收集。
- <code>sglang_omni/models/minicpm_o/<wbr>audio_encoder_batching.py:85-112</code>：跨请求 padding 和一次批量 encoder 调用。

行号对应 <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>。

### 接下来

第 6 步看 Code2Wav 的一次性 batch 与流式 vocoder 的跨请求合步。两者都能让多条请求一起计算，但消息路径并不相同。

## 第 6 步 · 同一组流状态连续走三轮

> **一句话：** 每段新到的 audio-code chunk 都先 ingest 进各自状态；同一组 A、B 先不运行，再共享一次计算，最后只让 A 单跑。

### 图上是什么

- 左边保留 MiniCPM-o Code2Wav 的完整请求路径：上限 16、零等待、`batch_wait_when_idle=false`。`SimpleScheduler.collect_batch()` 收走 A、B，再由 `vocode_and_release([A, B])` 分别返回结果。
- 右边始终使用同一个 A 状态和同一个 B 状态。fresh chunk 指已经存进状态、还没有解码的 chunk。教学选择器规定，存够两个 fresh chunk 的请求才就绪。
- 第 1 轮 ingest A 的 `[1]` 和 B 的 `[10]`。两边都只有 1 个 fresh chunk，所以 `select_step_participants()` 返回 `[]`，不调用 `run_step`。
- 第 2 轮 ingest A 的 `[2]` 和 B 的 `[20]`。两边都达到 2 个 fresh chunk，一次 `run_step([A, B])` 解出 A 的 `[1, 2]` 和 B 的 `[10, 20]`。
- 第 3 轮 ingest A 的 `[3, 4]` 和 B 的 `[30]`。A 有 2 个 fresh chunk，B 只有 1 个，所以 `run_step([A])` 只解出 A 的 `[3, 4]`；B 的 1 个 fresh chunk 继续留着。
- 动画先演左边，再逐相改变一张轮次卡：先 ingest，再选择，有参与者才调用。末相保留每轮输入、状态计数、选择结果和输出。手机用三张紧凑卡展示同一份记录，左路径缩成一行。
- 蓝色表示流状态和选择，橙色表示真正发生的 `run_step`。没有选中参与者的轮次不会变橙。

### 代入图上的数

设教学就绪阈值为 $T=2$。第 $r$ 轮选择前，请求 $x$ 已存未解码的 chunk 数记为 $F_{r,x}$。选择结果和调用次数为：

$$P_r=\{x\mid F_{r,x}\geq T\},\qquad C_r=\begin{cases}0&P_r=\varnothing\\1&\text{其他情况}\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T$ | 教学选择器要求的 fresh chunk 数 | 公开测试 fake 的阈值 2 |
| $F_{r,x}$ | 第 $r$ 轮选择前已存未解码的 chunk 数 | 公开 fake 的 `frames.length - decoded_upto` |
| $P_r$ | 本轮选中的参与者 | 先为空，再是 A、B，最后只有 A |
| $C_r$ | 本轮 `run_step` 调用次数 | 空集为 0，否则为 1 |

初始 $F_{0,A}=F_{0,B}=0$。每次选择前都先 append 新 chunk：

- **第 1 轮：** $F_{1,A}=0+1=1$，$F_{1,B}=0+1=1$。$P_1=\varnothing$，所以 $C_1=0$，两个 chunk 都留在状态里。
- **第 2 轮：** $F_{2,A}=1+1=2$，$F_{2,B}=1+1=2$。$P_2=\{A,B\}$，所以 $C_2=1$。这次调用解出两边存着的各两个 chunk，fresh 计数归零。
- **第 3 轮：** $F_{3,A}=0+2=2$，$F_{3,B}=0+1=1$。$P_3=\{A\}$，所以 $C_3=1$。A 解出两个 chunk，B 的 fresh 计数仍为 1。

桌面汇总因此是 $0+1+1=2$ 次调用。输出共有 $2+2+2=6$ 个构造 audio-code 数值。这些计数只描述本例，不是延迟或吞吐测量。

### 就绪规则从哪里来

公开 coalescing fake 给每条请求分别保存 `frames` 和 `decoded_upto`。它选择至少有两个未解码项的请求，`run_step` 再消费这些选中请求的 fresh 项。公开测试先给 A、B 各一项，没有输出；再各给第二项，观察到一次 plan 和一次共享 step。第 3 轮是对同一规则另加的构造输入。

`StreamingVocoderBase` 先 ingest 图中这些 audio-code chunk，再由 `pump_one_step()` 选择参与者。空选择会在构造计划和解码前返回。非空选择会构造计划、调用一次 `run_step()`，再按 request id 发出返回的 waveform。

`pump_streams()` 在仍有就绪积压时可以再次选择。这里一轮指一次 `pump_one_step()`。每轮展示完空调用、共享调用或单请求调用后，都没有请求达到立即再跑一轮的阈值。

### 边界与出处

两个 fresh chunk 的规则属于公开教学 fake，不是 MiniCPM-o 或所有子类的统一规则。DotsTTS 还检查 slot 资格、按兼容帧数分组并应用上限。通用 `run_step` 可以让某个参与者暂时没有 waveform；图中输出只属于这个构造例。一次 `run_step` 不等于一个 GPU kernel。

- <code>sglang_omni/models/minicpm_o/<wbr>config.py:144-176</code>：MiniCPM-o Code2Wav 的 16 条、零等待和 idle=false 配置。
- <code>sglang_omni/models/minicpm_o/<wbr>stages.py:397-465</code>：Code2Wav 的完整请求 `SimpleScheduler` 路径。
- <code>sglang_omni/scheduling/<wbr>streaming_vocoder.py:347-365,617-682</code>：先把交付的 audio-code chunk ingest 到请求各自状态，再 pump。
- <code>sglang_omni/scheduling/<wbr>streaming_vocoder.py:776-817</code>：空选择、一次 plan 和 `run_step`、按请求输出，以及重复 pump。
- <code>tests/unit_test/scheduling/<wbr>test_streaming_vocoder.py:34-39,92-100,136-173</code>：fake 的请求状态、阈值、ingest 和按请求输出。
- <code>tests/unit_test/scheduling/<wbr>test_streaming_vocoder.py:545-561,598-625</code>：无就绪与共享 step 测试，以及同一骨干上的单请求选择。
- <code>sglang_omni/models/dots_tts/<wbr>vocoder.py:364-381,413-432</code>：生产子类额外的分组条件和共享 pool step。

行号对应 <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>。

### 接下来

第 7 步加入历史 H200 对照数字：batch 可能提高吞吐，但结果只属于当时的代码、模型和实验条件，不能当成当前主线的普遍承诺。

## 第 7 步 · 历史实验里的收益有适用边界

> **一句话：** 在那组 H200、200 条请求、并发 16、零等待的 FIFO 对照里，B8 吞吐比 B1 高约 37.9%；这不是当前主线或任意负载的保证。

### 图上是什么

- 本步引用历史文章和 PR #2271 的受控实验，没有在本机重新跑模型。FIFO 表示先到先处理。吞吐表示每秒完成多少条请求，柱越高表示同样一秒完成越多。
- B1 每次 scheduler 调用处理一条请求。B8 让一次调用最多收集八条，这些请求可以分摊调用和启动成本。上限为 8 不等于一个处理八条请求的 GPU kernel；实验也没有单独验证这个可能的机制就是 37.9% 的原因。
- 两根柱只改变 FIFO 的 Code2Wav 收集上限：B1 为 4.100 requests/s，B8 为 5.652 requests/s。本例的 B 是 batch 上限，不是某条请求的名字。
- 动画先显示 B1，再在同一根 0–6 轴上显示 B8，最后计算差值和百分比。它只是重现两个历史平均值，不是新的请求轨迹或 benchmark。
- 实验使用单张 H200、SeedTTS 完整 EN 前 200 条、客户端并发 16、零主动等待。参考声音是用来定输出音色的声音样本。这 200 条请求包含 131 段不同的参考音频。「混合参考音频」表示请求使用不同的参考声音。同一组混合参考音频配置跑三次，展示逐次差异。这里只比较公开的平均值，不展开每次运行的数值。每次启动先运行 50 条预热请求，计时时不计入它们。实验还固定 CPU 核区并检查争用。
- 右侧 scope 卡把结论限制在这份旧代码和这组负载。它不把 B8 说成所有 GPU、所有请求分布或当前主线的最优配置。
- 历史代码的 Code2Wav 上限为 8；本章固定的当前主线配置为 16，且实现已经改变。两个数字不能直接拼成一次新的性能对比。

### 代入图上的数

设 B1 吞吐为 $T_1=4.100\,\mathrm{requests/s}$，B8 吞吐为 $T_8=5.652\,\mathrm{requests/s}$。每秒多完成的请求数为：

$$\Delta T=T_8-T_1=5.652-4.100=1.552\,\mathrm{requests/s}$$

相对 B1 的提升比例为：

$$G=\frac{T_8-T_1}{T_1}\times100\%=\frac{5.652-4.100}{4.100}\times100\%\approx37.9\%$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_1$ | 历史 FIFO B1 平均吞吐 | H200 对照表中的 4.100 requests/s |
| $T_8$ | 历史 FIFO B8 平均吞吐 | 同一对照表中的 5.652 requests/s |
| $\Delta T$ | 每秒多完成的请求数 | 5.652 减 4.100，得到 1.552 |
| $G$ | B8 相对 B1 的吞吐提升 | 差值除以 B1，约 37.9% |

37.9% 的比较对象明确是同一表的 FIFO B1，不是 reference-aware、A800 或当前主线。不同表格和不同实验轮的数字不能混用分母。

### 为什么还需要看实验条件

客户端并发 16 不表示 Code2Wav 队列始终有 16 条。请求可能在网络、预处理、Thinker 或 Talker 中，真正到达本 stage 的现成工作决定了实际 batch。GPU kernel 是一批 GPU 工作。调度上限 8 也不表示模型内部一定有一次八条请求的 GPU kernel；历史实现还会按 reference 等条件分组。

零主动等待只去掉「为了更多请求而空等」的窗口。前一批计算、组内串行、整批统一返回和上游供给不足的等待仍可能存在。因此，B8 在这组实验中胜出是测量结果，不是从零等待配置逻辑推出的定理。

历史记录还包含 A800 上不同现象的观察。文章明确指出硬件、host 和流程没有完全对齐，不能仅凭卡名把差异归因于 GPU 架构。本步不把两组异环境数字放到同一根轴上。

### 边界与出处

本步没有重跑实验，也不评价历史 reference-aware 或 early-emit 方案。当前主线 `code2wav` 的上限已是 16；旧实现的参考分组、返回路径与当前代码不能混为一谈。要做当前配置决策，必须用当前代码、目标负载和受控环境重新测量。

- <code>Awesome-ML-SYS-Tutorial/sglang/<wbr>sglang-omni/batch.md:5-16</code>：开篇 FIFO B1/B8 数字与 H200、200 条、并发 16、零等待、预热和重复条件。
- <code>Awesome-ML-SYS-Tutorial/sglang/<wbr>sglang-omni/batch.md:27-35</code>：客户端并发、调度 batch、模型内部计算 batch 与零等待的区别。
- <code>Awesome-ML-SYS-Tutorial/sglang/<wbr>sglang-omni/batch.md:119-139</code>：样本、CPU 控制、日志解释和调用数边界；第 121 行给出 131 段参考音频。
- <code>Awesome-ML-SYS-Tutorial/sglang/<wbr>sglang-omni/batch.md:143-164</code>：另一轮 batch-size 实验的独立条件，以及不能宣布普遍最优的限制。
- 历史实验代码参考：`89e60d0bf216bacd0e072d79f969550469614662`；讨论记录：PR #2271。
- 当前主线对照：<code>sglang_omni/models/minicpm_o/<wbr>config.py:144-176</code> 的上限 16。

当前主线行号对应 <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>。

### 接下来

第 8 步从「怎样算得更多」转到「满了怎样拒绝」：router、worker 和 coordinator 各有容量边界，背压让等待和错误显式返回客户端。

## 第 8 步 · fail-fast 在两个边界拒绝新请求

> **一句话：** Router 满了会在发往 worker 前返回 HTTP 429，coordinator 满了会在交给 pipeline 前返回 HTTP 503，C 和 D 都不会加入等待队列。

### 图上是什么

- fail-fast 表示容量满了就立即拒绝新请求，不让它继续排队。两幅图是独立例子，不表示同一条请求会先收 429 再收 503。
- 左图的链是 `client → Router → worker`。A、B 占满全局许可和服务类别许可，两组教学上限都是 2。C 从 client 移到发往 worker 前的橙色边界，随后收到 HTTP 429。D 之后走同一条路线，也收到同样的错误。
- 右图的链是 `client → Router → coordinator → pipeline`。A、B 占满 `max_in_flight` 的两个 pipeline 槽位，也就是可以同时进入 pipeline 的两个位置。C 移到 pipeline submit 前的橙色边界，随后收到 HTTP 503。D 之后走同一条路线，也收到同样的错误。
- pending 表示已接受但未完成。每个边界构造的 pending 集合起初只有处理中的 A、B，所以初始数量是 2。虚线 `NO FAIL-FAST` 假设边界超过上限也接受 C、D，让它们等待，数量因此先变成 3，再变成 4。`SHIPPED · FAIL-FAST` 路线拒绝 C、D，已接受集合里仍只有 A、B。
- 每幅图严格按这个顺序播放：C 检查边界，C 收到错误，假设接受 C（`2 → 3`），D 在 client 出现，假设接受 D（`3 → 4`），D 检查边界，D 收到错误。左图先播完 D 的响应，独立的右图再从 C 位于 client 开始。末相保留两条路线、两个错误和假设路线完整的 `2 → 3 → 4`。
- 桌面图中，蓝色表示处理中的 A、B，橙色表示新到的 C、D、它们的路线和错误响应，灰色虚线表示假设队列。手机使用不带这套颜色图例的中性紧凑文字卡。播放时只显示正在变化的面板，末相用两张紧凑卡保留相同的链路、上限、错误和 pending 数。
- Router 许可和 worker load guard 会持有到响应 EOF、上游错误或下游取消。发出响应头不会提早释放它们。coordinator 只累加 `counts_toward_admission` 为真的请求。

### 代入图上的数

每次检查一条新请求。设教学准入上限为 $L=2$，仍在处理的请求数为 $U=2$，本次新到请求数为 $N=1$。剩余许可为：

$$F=L-U=2-2=0$$

若接受 C 或 D 中的任意一条，占用数都会变成：

$$U+N=2+1=3>L=2$$

在假设的 no-fail-fast 路线里，$P_k$ 表示第 $k$ 条新请求到达后的「已接受但未完成」数量。处理中的 A、B 给出初始数量，C 是第 1 条新请求，D 是第 2 条：

$$P_0=2,\qquad P_1=P_0+1=3,\qquad P_2=P_1+1=4$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $L$ | 每幅图各自的教学准入上限 | 构造的 2，不是部署默认值 |
| $U$ | 当前仍占容量的请求数 | A、B 两条 |
| $N$ | 本次检查的一条新请求 | C 或 D，每次一条 |
| $F$ | 每条新请求到达前的剩余许可 | 上限 2 减占用 2，得到 0 |
| $U+N$ | 假设接受一条新请求后的占用数 | 2 加 1，得到 3，超过上限 |
| $P_k$ | 第 $k$ 条新请求到达后的假设「已接受但未完成」数量 | 处理中的 A、B，再到虚线路线假设接受的 C、D |

$F=0$ 解释每次为什么拒绝，不表示真实部署应把上限设为 2。pending 序列数的是构造的「已接受但未完成」集合。超过上限也接受 C、D 是反事实，不是实际 Router 或 coordinator 里藏着的队列。Router 服务类别可以使用加权 credits；coordinator 也可配置为不设 `max_in_flight`，本图不展开这些分支。

### Router 的 fail-fast 准入

`AdmissionController.try_admit_envelope()` 使用 `try_acquire_owned()` 获取全局许可，`try_admit_class()` 再获取服务类别许可。没有许可时返回 `AdmissionError::Overloaded`，HTTP 错误表把 `RouterOverloaded` 映射为 429。HTTP media 路径在 dispatch 前完成准入，所以左图把橙色边界画在 Router 和 worker 之间。

准入成功后，`RequestLease` 同时持有 admission、可选 worker capacity 与 worker load guard。`DirectResponseBody` 持有这个 lease，并在完成、上游错误或 body 被丢弃时释放。正常流式响应因此会一直占许可，直到响应真正终止。

### Coordinator 的 pipeline 入口检查

`submit_request()` 在构造 pipeline 输入之前，累加现有请求里 `counts_toward_admission` 的值。若结果已经大于或等于 `max_in_flight`，且本次没有显式绕过准入，就抛出 `QueueFullError`。图中 $U=2$ 已达到上限，所以 C、D 都不会进入 pipeline。右图因此把橙色边界画在 coordinator 和 pipeline 之间。

`generation_error_status_code()` 识别 `QueueFullError` 后返回 503。这个状态来自 worker 内部的容量边界；左图的 429 来自 Rust Router。真实请求也可能遇到其他 stage 的容量错误，本步只画这两条已经核对的路径。

### 边界与出处

教学上限、请求 ID 和 pending 数不是配置建议，也不是实测容量。no-fail-fast 虚线路线只用于让同一组输入与队列增长做对照。Router 的 worker 选择另有健康、兼容性与 session capacity 检查；coordinator 也另有保留 request id、session 和 stage 级拒绝。本步不展开这些分支。

coordinator 对可选 `stream_queue` 另有一条容易混淆的要求：若调用方传入该队列，它必须是无界队列，避免一条请求塞满队列后卡住共享 completion loop。这不取消前面的请求数准入，也不表示所有响应路径都有无界应用队列。第 9 步只讲 Rust Router 的直接响应 body。

- <code>docs/basic_usage/<wbr>omni_router.md:240-251</code>：fail-fast、许可持有到响应终止，以及 worker 仍负责自己的执行与队列容量。
- <code>sglang_omni_router/src/worker_pool/<wbr>admission.rs:143-188</code>：全局和分类许可的非阻塞获取，以及无许可时的 `Overloaded`。
- <code>sglang_omni_router/src/http_media/<wbr>mod.rs:299-317,373-378</code>：worker dispatch 前的准入。
- <code>sglang_omni_router/src/worker_pool/<wbr>admission.rs:49-103</code>：worker load guard 与 `RequestLease` 的持有关系。
- <code>sglang_omni_router/src/<wbr>error.rs:181-199</code>：`RouterOverloaded` 映射为 HTTP 429。
- <code>sglang_omni/pipeline/<wbr>coordinator.py:560-601</code>：pipeline submit 前的 `max_in_flight` 检查与 `QueueFullError`。
- <code>sglang_omni/serve/<wbr>openai_errors.py:104-111</code>：`QueueFullError` 映射为 HTTP 503。
- <code>sglang_omni/<wbr>admission.py:9-32</code>：队列满错误及其跨 IPC 文本匹配。

行号对应 <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>。

### 接下来

第 9 步看已接收请求的响应。客户端通过 poll 逐个来取 HTTP body frame，也就是一段响应数据。$Q$ 表示 adapter 队列，EOF 表示响应结束。Router 的 `DirectResponseBody` 转发这些 poll，不另建 body pump 或应用队列。

## 第 9 步 · 响应帧由下游逐次拉取

> **一句话：** 同一个客户端暂停时，实际 `DirectResponseBody` 不再向上游 poll，adapter 队列仍为空；假设的 body pump 会继续 poll，并攒下两帧。

### 图上是什么

- 第 8 步已经定义 `poll` 是「来取下一帧」，$Q$ 是 adapter 队列，HTTP body frame 是一段响应数据，EOF 是响应结束。图上的「还没数据」对应 Rust `Pending`，表示现在没有就绪的数据帧，和第 8 步「已接受但未完成」的 pending 不是一回事。
- 两个独立例子的起点相同：第 1 帧已交付，第 2、3 帧还在上游。蓝色是实际 direct body，橙色是假设的 body pump，也就是不等客户端也能 poll 的假想读取任务。桌面图用粗边框标出当前变化的面板。
- direct 例子中，客户端先暂停，poll 数为 0。恢复后先收到一次「还没数据」，再收到第 2、3 帧，最后收到 EOF。poll 数从 0 到 4，交付数从 1 到 3，$Q$ 始终为 0。
- body pump 例子中，客户端仍在暂停，假想的后台读取任务先返回一次「还没数据」，再读第 2 帧和第 3 帧。队列从空变成 `[2]`，再变成 `[2, 3]`。
- 客户端恢复后取走第 2、3 帧，队列从 2 降到 1 再到 0。后台第 4 次 poll 随后收到 EOF。
- 动画每相只改变一个面板。两个面板都保留过程记录，末相仍能看到「还没数据」、两帧、队列增长和取空，以及 EOF。
- 手机只显示当前变化的面板。末相用两张紧凑卡同时保留两份记录，计数和过程不变。

### 代入图上的数

两个例子都有总帧数 $T=3$、初始交付数 $D_0=1$，初始上游帧数 $U_0$ 为：

$$U_0=T-D_0=3-1=2$$

direct 例子的客户端暂停时：

$$P_{down}=P_{up}=0,\qquad Q_{max}=0$$

恢复后的第 1 次 poll 返回 `Pending`，所以 $P_{down}=P_{up}=1$、$F=0$、$D=1$。第 2、3 次 poll 各交付一帧：

$$(P_{up},D)=(2,2)\rightarrow(3,3)$$

第 4 次 poll 返回 EOF，不新增数据帧。

假设 body pump 的客户端暂停时，一次 `Pending` 加两次数据读取得到：

$$P_{up}=3,\qquad Q:0\rightarrow0\rightarrow1\rightarrow2,\qquad Q_{max}=2$$

客户端恢复后直接取走队列里的两帧，不需要再读上游：

$$Q:2\rightarrow1\rightarrow0,\qquad D:1\rightarrow2\rightarrow3$$

body pump 第 4 次后台 poll 返回 EOF。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P_{down}$ | direct 例子的客户端 poll 数 | 暂停为 0，恢复后逐次增加 |
| $P_{up}$ | 上游 poll 数 | 暂停的 direct 为 0，暂停的假设 pump 为 3 |
| $F$ | 一次 poll 返回的数据帧数 | `Pending` 为 0，一个就绪数据帧为 1 |
| $Q$ | adapter 自己队列里的帧数 | direct 始终为空；假设 pump 最高为 `[2, 3]` |
| $D$ | 已交给客户端的帧数 | 初始为 1，两帧交付后为 3 |
| $T$ | 构造的 HTTP body frame 总数 | 三帧 |

direct 例子的 $Q=0$ 只描述这个 adapter 的结构，不表示整个网络栈没有缓冲。body pump 是反事实对照，不是另一种实际实现，也不是性能测量。

### 代码怎样直接转发 poll

router 收到上游响应后，保留状态码和清理后的 headers，用 `DirectResponseBody::new(body, lease, metrics)` 包装上游 body，再构造下游 `Response<axum::Body>`。这条路径没有另开任务先把全部响应读进内存。

`DirectResponseBody.poll_frame()` 在尚未终止时，对 `inner` 调用一次 `Pin::new(inner).poll_frame(cx)`。若内部返回 `Pending`，它也返回 `Pending`；若返回一个数据 frame，它把这个 frame 交给下游；若返回 EOF 或上游错误，就进入终止处理。

下游没有调用时，这个 adapter 就没有 poll 可以转发。它自己也没有应用队列或后台 body pump。因此 direct 面板暂停时，上游 poll 为 0，$Q=0$。

终止处理会 drop 内部 body 和 request lease。正常 EOF、上游错误与下游取消因此都能释放第 8 步的准入资源，同时记录相应的 body termination。

### 背压不等于所有缓冲消失

HTTP 框架、TCP socket、操作系统和 worker 内部仍可能缓冲数据。本步只保证这个 router 响应 adapter 没再添加一套 body pump、应用队列和 relay task，不能把 $Q=0$ 扩大成「系统零拷贝」或「worker 立刻停产」。

这条路径也不描述分类上传。需要按 body 内容分类的请求仍有独立的有界缓冲预算；第 8 步提到的 coordinator `stream_queue` 又属于另一层。本图只对应 Rust router 的响应 body 转发。

### 边界与出处

三帧和 body pump 都是构造的教学例子，不是吞吐测量或实际配置。一次 poll 不一定有数据，上游没准备好时返回 `Pending` 很正常。出现 trailers 时，这个 adapter 按上游协议错误处理。backpressure 的传播粒度和实际等待还取决于 HTTP 运行时与网络。

- <code>docs/basic_usage/<wbr>omni_router.md:240-251</code>：许可生命周期，以及 request/response body 不使用 body pump、应用队列或额外 relay task 的直接背压。
- <code>sglang_omni_router/src/http_relay/<wbr>mod.rs:219-233</code>：把上游 body 包装成 `DirectResponseBody`，再构造下游响应。
- <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:16-35</code>：adapter 持有内部 body、request lease 和终止状态。
- <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:38-72</code>：终止时释放内部 body 与 lease，以及 drop 时的处理。
- <code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:75-101</code>：一次下游 poll 对应一次内部 poll，以及数据、`Pending`、EOF 和错误分支。

行号对应 <code>origin/main@<wbr>21a6d229c3d2075da5e97848f94e0d2ac8a2781a</code>。

### 接下来

第 10 步先把这份直接 poll 记录用于慢读者判断，同时回收共享计算、空位等待和容量上限，再问已准入工作需要多少显存。

## 第 10 步 · 进入显存预算前的四条判断

> **一句话：** 共享可以减少重复工作，但空位、预算和慢读者仍会带来等待；接下来要问已准入工作需要多少显存。

### 图上是什么

- **共享现成工作 · 第 4、6 步：**三次 `encode_one` 可以变成一次 `encode_batch`，一次 `run_step([A, B])` 可以服务两个就绪流状态。
- **有空位也可能等待 · 第 2 步：**两条就绪请求留下两个空位，教学收集仍从 0 等到 5 ms，没有多收到请求。出厂零等待路径立即开始。
- **每种上限都能暂缓 · 第 5、8 步：**27,000 个计费帧超过 24,000 帧预算，C 回到 pending。准入边界满了会返回 HTTP 429 或 503，不再接受新工作。
- **慢读者让直接 poll 停止 · 第 9 步：**客户端暂停时，直接上游 poll 为 0，adapter 队列为空。另一个明确标为假设的 pump 才涨到 Q2，不是实际代码。
- 每张卡分两个相位改变自己的记录：先出现初始值，再在同一张卡上得到结果。末卡引入新构造的 A、B 进入下一章的显存问题：weights + KV = ? GB。四张卡只回收本章，不增加新 benchmark。

### 判断规则与图上证据

| 问题 | 图上证据 | 步号 |
|---|---|---|
| 就绪请求能共享调用吗？ | 三次直接调用变成一次批调用；两个流状态共享一步 | 第 4、6 步 |
| 有空位就等于立即工作吗？ | 两个空位与 5 ms 收集等待同时存在 | 第 2 步 |
| 什么阻止更多工作进入？ | 帧成本超限、Router 许可满和 pipeline 槽位满 | 第 5、8 步 |
| 客户端停止读取会怎样？ | 直接 poll 停止；只有标为假设的 pump 攒到 Q2 | 第 9 步 |

### 边界与出处

这些判断来自本章构造例子和引用测量，不是普遍吞吐或延迟承诺。5 ms 等待、27,000 帧总量和 body pump 都是教学构造。H200 对照仍只属于它的历史配置。

- 第 4 步：<code>sglang_omni/scheduling/<wbr>reference_encoder.py:231-290</code>。
- 第 5 步：<code>sglang_omni/scheduling/<wbr>simple_scheduler.py:148-197</code>。
- 第 6 步：<code>sglang_omni/scheduling/<wbr>streaming_vocoder.py:776-817</code>。
- 第 8 步：<code>sglang_omni/pipeline/<wbr>coordinator.py:560-601</code> 和 <code>sglang_omni_router/src/worker_pool/<wbr>admission.rs:143-188</code>。
- 第 9 步：<code>sglang_omni_router/src/http_relay/<wbr>response_body.rs:75-101</code>。

### 接下来

第 7 章第 1 步用该章新构造的请求核算权重和存活请求 KV 的 GPU 预算，在 worker 进程启动前检查声明的布局能否装下。
