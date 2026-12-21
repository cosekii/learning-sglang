## 第 1 步 · 请求记住选中的副本

> **一句话：** 两个 `talker_ar` 副本从第 0 份开始轮流接收 A、B、C，所以分别选中第 0、1、0 份；A 的计算记录留在第 0 份，下次照绑定才能找到它。

### 图上是什么

- 上一章第 1 步已经把 `talker_ar` 复制成两份。本步只画这一个多副本进程，避免把多个进程各自的计数混在一起。
- 图中箭头表示请求去了哪一份。A、B、C 是三个请求的名字，按这个顺序进入。**协调器负责给每个到来的请求分副本**。它从第 0 份开始，让第 0、1 份轮流接收，所以 A 去第 0 份，B 去第 1 份，C 又去第 0 份。
- **binding（绑定）**：这是请求记住的副本选择。图里的 `A → talker_ar: 0` 表示请求 A 对应 `talker_ar` 的第 0 份；编号从 0 开始。
- 最下面用同一布局对照两种去向。A 算到一半的记录留在第 0 份：照绑定去第 0 份能找到记录；假如改去第 1 份，那里没有 A 的记录。本步不展开具体报错或恢复方式。

### 公式

设请求按 A、B、C 到达，分别取到达序号 $i=0,1,2$。副本数 $N=2$，选中的副本编号为：

$$r_i=i\bmod N$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | 从 0 开始的到达序号 | 本步构造的 A、B、C 顺序 |
| $N$ | 这个进程的副本数 | 本步构造的 2 份 |
| $r_i$ | 请求绑定的副本编号 | 默认 round-robin 策略的余数 |

### 代入图上的数

$$
\begin{aligned}
r_0&=0\bmod2=0,\\
r_1&=1\bmod2=1,\\
r_2&=2\bmod2=0
\end{aligned}
$$

所以三个请求的 `talker_ar` 绑定依次是 0、1、0。这些数字来自教学构造和源码规则，不是流量实测。

### 源码怎样保存并使用

协调器在请求进入时调用 `assign_replica_bindings`。默认策略为每个多副本进程各留一个计数器，从 0 开始，每次加 1，再对副本数取余。不同多副本进程分别选择，不能把它们想成一个全局大副本组。第 2 步展示同一次选择怎样写到进程里的每个 stage 上。

每份副本各自保存请求状态，例如 KV cache 和 sampler state；另一份副本不会自动持有同一份记录。本图把这些算到一半的记录简写为「A 的记录」，用来解释为什么后续交接要沿用旧副本。

协调器把 `{stage名: 副本编号}` 放进 `SubmitMessage`。stage 收到后按 request id 保存这份字典；以后解析目标实例和发送交接时读取同一字典，并把它继续交给下游。因此“固定”指运行时用请求已经携带的绑定，不是每次交接重新轮流。

### 边界与出处

本步只讲单个多副本进程的绑定与复用，不讲完成、取消、释放、并发到达的实际排序或负载均衡效果。并发程序里“轮流”按进入选择代码的先后计数，不等于按请求名字母排序。

以下来源位于 <code>sglang-omni origin/main@<wbr>52aab78e<wbr>85f15da0<wbr>e85d1dbd<wbr>ee3bfe6f<wbr>fc7cbc84</code>：

- [绑定覆盖请求生命周期、默认按进程轮流及每份副本各自保存请求状态：`docs/basic_usage/process_topology.md:55-66,144-151`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/docs/basic_usage/process_topology.md#L55-L66)。
- [默认使用 round-robin：`sglang_omni/pipeline/coordinator.py:131-143,193`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L131-L143)。
- [进入时分配并随提交消息发送：`sglang_omni/pipeline/coordinator.py:560-674`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L560-L674)。
- [按进程计数、取余并写到成员 stage：`sglang_omni/pipeline/replicas.py:304-356`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/replicas.py#L304-L356)。
- [stage 按 request id 保存绑定并解析目标：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:232-271</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage/runtime.py#L232-L271)。
- [后续交接继续使用并传递同一绑定：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:2027-2088</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage/runtime.py#L2027-L2088)。

### 接下来

下一步沿用第 2 章第 2 步的两个 stage 组成的 `tail` 进程，看一次副本选择怎样管住两个 stage，并随请求完成它们的交接。

## 第 2 步 · 一次进程选择管住每个成员 stage

> **一句话：** 一次选择把 `tail` 里的每个 stage 绑定到同一份，所以 req0 走 `decode@r0 → postprocess@r0`，req1 的两个 stage 都走第 1 份。

### 图上是什么

- 本例沿用第 2 章第 2 步的独立 CPU 测试。一个 `tail` 逻辑进程包含 `decode → postprocess`，展开成 `tail@r0` 和 `tail@r1`。测试给出两份绑定字典，不提供执行轨迹或计数；计数来自策略。本步不讲 GPU 工作或耗时。
- **进程选择计数**记录为 `tail` 选了几次副本，不是记录 stage 跑了几次。计数从 0 开始。第一个请求 req0 选中第 0 份，保存 `decode: 0 · postprocess: 0`，计数变成 1。
- req0 进入 `decode@r0`。交接时读取保存的绑定，把第二个 stage 解析为 `postprocess@r0`。这里没有第二次选择，计数仍是 1。
- 第二个请求 req1 选中第 1 份，保存 `decode: 1 · postprocess: 1`。它的两个 stage 都走第 1 份，计数变成 2。
- 蓝框和蓝色箭头表示保存的绑定及它选中的路线。灰色 stage 表示对应请求还没用到它。

### 公式

对请求 $q$，$B(\mathrm{tail},q)$ 为整个进程选出一份。每个成员 stage $s$ 都保存同一个结果：

$$
\begin{aligned}
r_q&=B(\mathrm{tail},q),\\
b_{q,s}&=r_q\qquad(s\in S_{\mathrm{tail}})
\end{aligned}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $q$ | request id | 固定测试里的 `req0` 或 `req1` |
| $B(\mathrm{tail},q)$ | 这个逻辑进程的一次 round-robin 选择 | `RoundRobinBindingPolicy.bind` |
| $r_q$ | 请求 $q$ 选中的副本编号 | 进程选择计数 |
| $S_{\mathrm{tail}}$ | `{decode, postprocess}` | 第 2 章第 2 步 |
| $b_{q,s}$ | 请求 $q$ 在 stage $s$ 保存的副本编号 | `assign_replica_bindings` |

### 代入图上的数

| 成员 stage $s$ | req0 的 $b_{0,s}$ | req1 的 $b_{1,s}$ |
|---|---:|---:|
| `decode` | 0 | 1 |
| `postprocess` | 0 | 1 |

req0 进入时，计数从 $0\to1$；交接时仍是 1；req1 进入时再从 $1\to2$。同一请求经过两个 stage，也只选一次进程副本。

### 消息细节 · 图外说明

协调器把按 stage 名记录编号的字典放进 `SubmitMessage`。接收方 stage 用 `setdefault` 按 request id 保存副本。解析目标时读取目标 stage 在这份字典里的编号，本地交接再把同一份字典传给下游。图画的是保存的值和走出的路线，不画这些消息类。

### 边界与出处

本例只讲一个多副本进程。另一个多副本进程有自己的计数器，图中未画。本例不声称生产环境的请求一定依次到达，也不测量负载均衡效果。

以下来源位于 <code>sglang-omni origin/main@<wbr>52aab78e<wbr>85f15da0<wbr>e85d1dbd<wbr>ee3bfe6f<wbr>fc7cbc84</code>：

- [固定 CPU 测试给出的 req0、req1 绑定：`tests/unit_test/pipeline/test_replicas.py:334-363`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/tests/unit_test/pipeline/test_replicas.py#L334-L363)。
- [每个多副本进程只选一次，再写到每个成员 stage：`sglang_omni/pipeline/replicas.py:304-356`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/replicas.py#L304-L356)。
- [进入时分配，以及字典随 `SubmitMessage` 发送：`sglang_omni/pipeline/coordinator.py:610-620,667-674`](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L610-L674)。
- [按请求保存、解析目标及本地交接传递：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:232-271,2027-2033</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/stage/runtime.py#L232-L271)。

### 接下来

下一步回到请求 A，看正常完成：结果已经出来以后，名字 A 为什么还不能马上给新请求用。

## 第 3 步 · 正常完成后，请求名字何时可复用

> **一句话：** A 做完只删掉工作记录；调用方取走结果并清掉剩下的登记后，名字 A 才能给新请求用。

### 图上是什么

- **request id** 是请求的名字，本例用 A。图只画协调器以这个名字保存的登记，不画副本里的 KV cache 或显存。
- 「工作记录」对应 `requests[A]`；「等结果记录」对应 `completion_futures[A]`。蓝色边框表示记录还在，灰色虚线和 — 表示记录已清空。
- 第 1 格正在算：两张记录都在，名字 A 被占用。第 2 格结果已出：工作记录删掉，等结果记录还在，所以名字 A 仍被占用。第 3 格结果取走：两张记录都清空，新请求才能使用名字 A。
- 本例走非流式 `submit()`；`stream_queues` 和 `abort_tasks` 始终为空。本步不画主动取消、多个终端或 GPU 内存清理。

### 公式

协调器用四张表判断 request id 是否仍被占用：

$$
\begin{gathered}
\operatorname{occupied}(A) \iff {}\\
A \in R \lor A \in F \lor A \in Q \lor A \in T
\end{gathered}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 本例的 request id | 第 1 步的请求 A |
| $R$ | `requests`，仍在跟踪的工作记录 | 协调器 |
| $F$ | <code>completion_<wbr>futures</code>，等待结果的记录 | 协调器 |
| $Q$ | `stream_queues`，流式结果的队列 | 协调器；本例为空 |
| $T$ | `abort_tasks`，仍在执行的取消任务 | 协调器；本例为空 |

### 代入图上的数

| 图上的状态 | $R$ | $F$ | $Q$ | $T$ | 名字 A 被占用？ |
|---|---|---|---|---|---|
| 正在算 | $\{A\}$ | $\{A\}$ | $\varnothing$ | $\varnothing$ | 是 |
| 结果已出 | $\varnothing$ | $\{A\}$ | $\varnothing$ | $\varnothing$ | 是 |
| 结果取走 | $\varnothing$ | $\varnothing$ | $\varnothing$ | $\varnothing$ | 否 |

结果已出时，删除 `requests[A]` 已经释放这个请求的准入槽；但 `completion_futures[A]` 还在，所以同名新请求仍不能进入。准入槽和 request id 可复用是两件事。

### 源码里的删除顺序

终端 stage 发出 `CompleteMessage`。协调器的 `handle_completion` 先把结果交给 future，再删除 `requests[request_id]`。因此图的第 2 格表示完成处理已经结束，而不是结果刚算出来的一瞬间。

非流式 `submit()` 的调用方取到结果后，在 `finally` 里运行 `release_submission`，删除 future、流式队列和积压记录。正常完成时，`requests[request_id]` 已经不存在，收尾里的 `abort()` 会直接返回，不会向 stage 广播取消。

### 边界与出处

本步只说明正常非流式请求何时能复用 request id，不声称结果一出就释放全部资源，也不说明副本内部或网络传输已经清理。

以下来源位于 <code>sglang-omni origin/main@<wbr>52aab78e<wbr>85f15da0<wbr>e85d1dbd<wbr>ee3bfe6f<wbr>fc7cbc84</code>：

- [四张表共同决定 request id 是否被占用：<code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:733-740</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L733-L740)。
- [正常完成先交付结果，再删除工作记录：<code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:984-1001</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L984-L1001)。
- [`submit()` 取到结果后在 `finally` 收尾：<code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:485-495</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L485-L495)。
- [剩余登记的删除，以及正常完成时取消直接返回：<code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:703-727,776-778</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L703-L727)。
- [准入计数只看 `requests`：<code>sglang_omni/<wbr>pipeline/<wbr>coordinator.py:589-593</code>](https://github.com/sgl-project/sglang-omni/blob/52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84/sglang_omni/pipeline/coordinator.py#L589-L593)。

### 接下来

下一步看 A 没做完就被取消时，协调器会多发什么消息，哪些记录仍需等收尾。

## 第 4 步 · 取消后，同名请求不能直接进入

> **一句话：** 取消会清掉 A 的工作记录，但每个 stage 都留下 A 的取消标记；同名 A 再来会被拒绝，要换新的 request id。

### 图上是什么

- **abort（主动取消）**：请求还没正常做完就让它停止。**取消标记**是 stage 记下的「这个 request id 已取消」，对应源码里的 `aborted` 集合。
- 第 1 格接着前两步：协调器有 A 的工作记录 `requests[A]`，A 的副本记录在第 0 份；两个副本都还没有 A 的取消标记。
- 第 2 格是两份都处理完广播消息后的快照，不是只处理绑定的第 0 份。工作记录清掉，两份都记下 A 已取消。图中还把 `comm.cleanup(A)` 解释为清理 A 的数据。这不表示 stage 回了确认，也不表示协调器等待确认。
- 第 3 格再用名字 A，stage 查到取消标记并拒绝。D 是没有用过的新 request id，能通过这项名字检查；图中不表示 D 已开始运行。同名请求可能轮到任一份，所以两份都拒绝旧名字，旧活晚到也不会算给新 A。
- 蓝框表示对应记录还在，灰色虚线和 — 表示没有这条记录。图中不画临时取消任务、流式队列或物理 GPU 页操作。

### 公式

单个 stage 收到提交时，先用取消标记做这项检查：

$$\mathrm{reject}(id)\iff id\in\mathrm{aborted}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $id$ | 待检查的 request id | 本步的 A 或 D |
| $\mathrm{aborted}$ | 这个 stage 保存的已取消 request id 集合 | stage runtime |
| $\mathrm{reject}(id)$ | 是否因取消标记拒绝这个 id | 本步定义 |

### 代入图上的数

取消后，$A\in\mathrm{aborted}$，所以 $\mathrm{reject}(A)$ 成立。$D\notin\mathrm{aborted}$，所以 D 不会被这项 stage 名字检查拒绝。本例不说明 D 是否通过队列准入、`max_in_flight` 或注册，也不说明它是否会执行。

### 源码里的广播与清理

`AbortMessage` 只带 `request_id`，不带第 1 步的副本绑定。协调器通过 PUB/SUB 把它广播给所有 stage，因此两个副本都会收到。等待消息发布不等于等待每个 stage 回复「已经停完」。

协调器随后把请求标成 `ABORTED`，让等待结果的 future 收到取消错误，并删除 `requests[A]` 和部分结果。等待结果的调用方收尾时，会删除 `completion_futures[A]` 这张等结果记录。取消运行期间，`abort_tasks[A]` 仍会暂时占住这个名字；任务结束后才删除。本图没有画这项短暂状态，因为后面的 stage 取消标记仍会拒绝 A。

每个 stage 收到消息后，把 A 加入 `aborted`，调用 `comm.cleanup(A)`，清理请求状态和副本绑定，再调用 scheduler 的取消逻辑。之后同名 A 提交时，`on_submit` 会返回「use a fresh request ID」。这就是第 3 格的拒绝。

**通信清理边界。** 第 5 步跟随一条已经发出 `DataReady` 的出站 paged-KV 传输。取消会在两边请求清理，但发送方要等接收方返回终态 ACK，再由 `watch_pending` 在 `finally` 中删除 pending、释放页租约。取消不会立刻释放所有在途缓冲区。

### 边界与出处

取消标记不是永久记录：集合超过 10,000 个 id 时会裁剪到 5,000 个。这两个阈值是实现里选定的常数，不是从本例数字算出来的。裁剪按集合迭代顺序删除，不按 id 新旧选择。如果 A 的标记被删掉，这项检查就不再拒绝 A，靠标记防止新旧混淆的保护也随之结束。第 6 步在在途清理后画出这条规则和两份独立集合。TP 拆分的工作可能仍跑完本次集合通信。图中标出请求数据清理，但不展开物理 GPU 页操作；正常 SHM/ACK 路径见第 5 章。

以下来源位于 <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>：

- [取消消息只带 request id：`sglang_omni/proto/messages.py:300-311`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/proto/messages.py#L300-L311)。
- [协调器通过 PUB/SUB 广播取消：<code>sglang_omni/<wbr>pipeline/<wbr>control_<wbr>plane.py:425-491</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/control_plane.py#L425-L491)。
- [取消任务、协调器清理及任务记录删除：`sglang_omni/pipeline/coordinator.py:761-843`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L761-L843)。
- [调用方收尾时删除等结果记录：`sglang_omni/pipeline/coordinator.py:703-740`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L703-L740)。
- [stage 记录取消、通信清理、状态清理及有界集合：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:2603-2687</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L2603-L2687)。
- [请求级通信清理与待收尾出站的边界：<code>sglang_omni/<wbr>comm/<wbr>engine.py:839-881</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L839-L881)。
- [终态 ACK、pending 删除与 lease 释放：<code>sglang_omni/<wbr>comm/<wbr>engine.py:1210-1264</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L1210-L1264)。
- [同名提交被明确拒绝：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:732-743</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L732-L743)。

### 接下来

下一步跟随 A 已发布的 KV 页，看发送方清理、接收方取消和失败终态 ACK 的先后顺序。

## 第 5 步 · 最终 ACK 后才释放共享页

> **一句话：** 取消在两边标记 A 的传输要清理；失败终态 ACK 到达后，发送方 watcher 先清除传输记录、释放共享的两页，再返回。

### 图上是什么

- 这个构造传输接着第 4 步的 A 取消。发送方是 `thinker:0`，接收方是 `talker_ar:0`。**KV 页**是 A 保存的 attention 数据切成的页。本例用 **CUDA IPC**（GPU 之间的复制路径）传第 3、4 页。
- **`DataReady`** 是发送方发出的「这些页可以读了」通知。**`ACK`** 是接收方最后的读取结果。**lease（租约）**是发送方对共享页的预留：接收方可能还在读，这些页就不能先释放。**`pending`** 是发送方未完成的传输记录，**`inbound`** 是接收方的复制记录，**`watch_pending`** 是发送方的后台清理任务。
- **相位 0：** `DataReady` 已交给接收方，接收方已开始复制。发送方有 `pending[A:kv:0]`，租约仍在。
- **相位 1：** 两边都执行 A 的通信清理。发送方设置 `cleanup_requested=true`，把 A 记入 `aborted_kv_requests`。接收方记下 `abort_error`，复制仍在进行。pending 和租约都保留。
- **相位 2：** 已开始的复制结束，但不提交（接收）目标页。接收方取消目标页，删除复制记录 `inbound[A:kv:0]`，发回失败终态 ACK。失败 ACK 也是最终回复。
- **相位 3：** 发送方处理最终 ACK，标记接收方已到终态，让 `watch_pending` 继续等传输操作收尾。此时 pending 和租约仍在。
- **相位 4：** watcher 进入 `finally`，先删除 pending、释放租约，再返回。`send_kv_pages` 随后继续执行并抛出 `KVTransferCancelled`，stage 继续运行。两边的通信取消记录仍在，A 仍不能直接用旧名字回来。
- 蓝色表示记录或预留仍保留。橙色表示取消和读取失败。灰色虚线与 — 表示已经释放或清空。

### 公式

在这条取消路径上，令 $C$ 表示已请求清理，$T$ 表示发送方已处理终态 ACK，$F$ 表示传输操作已收尾。三项都成立时，watcher 在 `finally` 中释放租约 $L$，然后才返回。

$$\operatorname{release}(L)\iff C\land T\land F$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $L$ | 发送方两页共享数据的预留 | `pending.lease` |
| $C$ | 取消是否已请求出站清理 | `pending.cleanup_requested` |
| $T$ | 发送方是否已处理成功或失败的终态 ACK | `pending.receiver_terminal` |
| $F$ | 接收方状态与传输操作等待是否已收尾 | `watch_pending()` 进入 `finally` 前 |

### 代入图上的数

表中的 1 表示成立，0 表示不成立。

| 相位 | pending | $C,T,F$ | 租约 |
|---|---|---|---|
| 0 · 复制中 | 等待 ACK | 0,0,0 | 保留 |
| 1 · 已取消 | 等待 ACK | 1,0,0 | 保留 |
| 2 · 失败 ACK | 等待 ACK | 1,0,0 | 保留 |
| 3 · 处理 ACK | 收尾中 | 1,1,0 | 保留 |
| 4 · 已清理 | — | 1,1,1 | 释放 |

本例有两页和一个传输 id `A:kv:0`。相位 1 的 $T$ 和 $F$ 仍为 False，所以取消刚到时不能释放租约。

### 源码行为与其他清理分支

在这个版本中，paged-KV 传输只支持 CUDA IPC。`send_kv_pages` 在发布 `DataReady` 前登记 pending，并设置 `retain_pending_on_failure=true`。此后 pending 持有租约，即使发布或调用方被取消也一样。

对于已经在 pending 里的出站传输，`CommEngine.cleanup(A)` 把 A 记入 `aborted_kv_requests`，设置 `cleanup_requested`，但不会在这里删除 pending 或释放租约。

主图画的是接收方已经开始复制的分支。清理先保存 `abort_error`，保留入站记录，等复制等待结束。读取随后抛出这个错误，调用 `receiver.abort` 而不是 `commit`，删除 inbound，再发送 `DataAckMessage(success=false)`。

**其他分支，图外说明。** 尚未开始复制时，清理会直接取消预留的目标页并删除 inbound。取消后的 `DataReady` 不读取数据，直接回失败 ACK。如果在接收方 ready 回复前取消，prepare future 会收到 `KVTransferCancelled`。

`ack_transfer` 收到成功或失败 ACK 都会设置 `receiver_terminal`。在这条失败 ACK 路径上，`watch_pending` 标记接收方失败并等待操作收尾。随后 `finally` 先删除 pending、释放租约，watcher 再返回 `true`。这时 `send_kv_pages` 才继续执行并抛出请求级 `KVTransferCancelled`，不会把它当成整个 stage 的致命错误。

本地发送方失败且没有终态 ACK 是另一种情况：接收方可能仍在读，watcher 会保留 KV pending。第 5 章第 6 步画这个保留分支，第 5 章第 5 步画正常 SHM 成功路径。

### 边界与出处

图上的数字和相位是照源码构造的教学例，不是实测传输，也不表示取消会打断已经开始的 GPU 复制。图中不画实际复制耗时和其他 transport。

以下来源位于 <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>：

- [pending 登记、租约归属、`DataReady`、watcher 启动及请求级取消：`sglang_omni/comm/engine.py:533-581`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L533-L581)。
- [接收方取消检查与失败终态 ACK：`sglang_omni/comm/engine.py:642-674`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L642-L674)。
- [已开始复制的错误、目标页取消、不提交及 inbound 删除：`sglang_omni/comm/engine.py:756-821`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L756-L821)。
- [请求级清理与 pending 租约边界：`sglang_omni/comm/engine.py:839-881`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L839-L881)。
- [终态 ACK 处理：`sglang_omni/comm/engine.py:930-964`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L930-L964)。
- [watcher 收尾、pending 删除、租约释放及终态前保留：`sglang_omni/comm/engine.py:1210-1264`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L1210-L1264)。

### 接下来

下一步看留下的两份取消记录。它们各自裁剪，所以最后留下的 id 可以不同。

## 第 6 步 · 两份取消记录各自裁剪

> **一句话：** 两份记录加入 B 后都有 10,001 个 id，各自按读取顺序删除 5,001 个；本例中，A 离开 stage 记录，但仍在 KV 记录里。

### 图上是什么

- **`Stage.aborted`** 是第 4 步那份 stage 取消 id 集合。同名请求再来时，只要 id 还在这里，名字标记检查就会拒绝。**`CommEngine.aborted_kv_requests`** 是第 5 步通信引擎自己的取消 id 集合。KV 发送和接收检查到这里的 id 就会取消。
- **裁剪规则**在集合超过 10,000 个 id 时启动。**读取顺序**是程序逐项读取 id 的顺序，不是到达先后，也不是 id 新旧。集合按这个顺序删除 5,001 个，留下其余 5,000 个，删除和保留都约占一半。两份集合各自裁剪，删掉的 id 可以不同。
- **相位 0：** 两份集合都有 A 和另外 9,999 个取消 id，共 10,000 个。**相位 1：** stage 清理加入 B，变成 10,001 个；KV 集合仍是 10,000 个。
- **相位 2：** stage 集合按读取顺序删除前 5,001 个，留下 5,000 个。构造的读取顺序例子在删除区域以 `C → A → D → …` 开始，在保留区域以 `… → Z` 结束，所以 A 被删除。源码不保证 A 一定是这个结果。
- **相位 3：** 通信清理向 KV 集合加入 B，变成 10,001 个；stage 集合仍是 5,000 个。**相位 4：** KV 集合裁剪到 5,000 个。它的例子在删除区域以 `D → C → …` 开始，在保留区域以 `… → A → Z` 结束，所以 A 保留。
- **相位 5：** A 只通过 stage 的名字标记检查，不表示协调器会准入或执行。KV 集合仍有 A，所以 A 的 KV 传输仍取消。
- 蓝色表示 id 保留，灰色虚线区域表示 id 删除，橙色表示 KV 传输取消。添加和裁剪的相位拆开同步调用，不表示别的线程一定会看到 10,001 这个稳定状态。

### 公式

加入新 id 后，令 $n$ 为集合大小，$k$ 为保留数量，$r$ 为删除数量：

$$n=10{,}001,\qquad k=5{,}000,\qquad r=n-k=5{,}001$$

裁剪后的集合是：

$$S_{\mathrm{after}}=S\setminus\operatorname{take}(\operatorname{iter}(S),r)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $S$ | 加入 B 后的一份取消 id 集合 | `Stage.aborted` 或 `CommEngine.aborted_kv_requests` |
| $n$ | $S$ 里的 id 数 | 图上的 10,001 |
| $k$ | 裁剪后保留的 id 数 | 实现常量 5,000 |
| $r$ | 删除的 id 数 | $n-k$ |
| $\operatorname{iter}(S)$ | 集合自己的迭代顺序，不是 id 新旧顺序 | 源码的 `iter(ids)` 或 `list(set)` |
| $\operatorname{take}(Q,r)$ | 从序列 $Q$ 取前 $r$ 项 | 源码的删除切片 |
| $S_{\mathrm{after}}$ | 裁剪后留下的 5,000 个 id | 本步结果 |

### 代入图上的数

| 相位 | stage 的 id 数和 A | KV 的 id 数和 A |
|---|---|---|
| 0 · 两次清理前 | 10,000；保留 | 10,000；保留 |
| 1 · stage 加入 B | 10,001；裁剪前仍在 | 10,000；保留 |
| 2 · stage 裁剪后 | 5,000；删除（构造） | 10,000；保留 |
| 3 · KV 加入 B | 5,000；已删除 | 10,001；裁剪前仍在 |
| 4 · KV 裁剪后 | 5,000；已删除 | 5,000；保留（构造） |
| 5 · 检查 | 仅标记检查通过 | KV 传输取消 |

两份集合都删除 5,001 个，约占各自 10,001 个 id 的一半。具体的 `C, A, D, …, Z` 和 `D, C, …, A, Z` 读取顺序例子说明，同一个裁剪操作可以产生不同的 A 结果。它们是构造的迭代输入，不是按新旧排序的记录，也不是保证的运行顺序。

### 源码行为与边界

`Stage.record_bounded_request_id()` 先加入 id。超过 10,000 个时，计算 `excess = len(ids) - 5000`，从 `iter(ids)` 取这么多个并从集合删除。`CommEngine.cleanup()` 独立地加入 `aborted_kv_requests`，再删除 `list(self.aborted_kv_requests)[:excess]` 里的 id。两处都不按请求新旧排序，也不协调删除对象。

`Stage.on_abort()` 先记录 stage 标记，再调用 `comm.cleanup()`。图中相位把这些操作拆开讲。每次添加并裁剪的调用都会先完成再返回，所以 10,001 那一格是内部操作状态，不是协议对外可见的检查点。

`on_submit()` 只检查 `Stage.aborted`。通过这项检查不证明协调器准入、路线选择或执行。`send_kv_pages()` 在准备前、接收方 ready 回复后和发布前检查 `aborted_kv_requests`，接收路径也会检查。A 仍在这里时，这些 KV 路径仍取消 A。A 从任一份集合删除后，那份记录提供的新旧隔离保护就结束了。

10,000 和 5,000 是实现里选定的常数，不是从本例数字算出来的。固定源码中没有找到直接覆盖这条裁剪规则的单测。本例是按源码构造的教学例，不是实测，也不声称集合顺序是确定的。

以下来源位于 <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>：

- [stage 取消集合的添加、裁剪及清理顺序：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:2665-2687</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L2665-L2687)。
- [只有 stage 标记仍在时才拒绝同名提交：<code>sglang_omni/<wbr>pipeline/<wbr>stage/<wbr>runtime.py:732-743</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/stage/runtime.py#L732-L743)。
- [独立的 KV 取消集合裁剪：`sglang_omni/comm/engine.py:839-844`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L839-L844)。
- [KV 发送和接收的取消检查：`sglang_omni/comm/engine.py:433-436,504-519,642-647`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/comm/engine.py#L433-L436)。

### 接下来

下一步给 A 两个末端结果，看第一份先存在哪里、第二份怎样凑成合并结果，以及取消会清掉什么。

## 第 7 步 · 两份末端结果合并或清空

> **一句话：** 第一份末端结果先存进 `partial_results`；第二份到齐后合成一个字典，取消则把部分结果清空。

### 图上是什么

- **末端 stage** 负责交出调用方要等的一份结果。本例构造两个末端 stage，名叫 `audio` 和 `text`，结果值分别是 `A0` 和 `A1`。
- **`partial_results`** 是协调器保存部分结果的字典：其他末端还没交齐时，先到的结果放在这里。两条分支都从 `partial_results[A] = {audio: A0}` 和 `requests[A] = A` 开始。
- 正常分支里，`text: A1` 到达。协调器交出 `{audio: A0, text: A1}`，再删除部分结果和工作记录。
- 取消分支里，`abort(A)` 还没到时，部分结果仍然保留。取消广播完成后，`abort(A)` 删掉两张记录。之后晚到的 `A1` 找不到活跃的 A，因此被忽略。
- 蓝色表示结果已到。橙色表示取消或晚到结果，合并无法完成。— 表示记录为空。

### 公式

令 $P$ 表示 `partial_results[A]`，$E$ 表示这个请求等待的末端 stage 集合：

$$E=\{\mathrm{audio},\mathrm{text}\},\qquad P_0=\varnothing,\qquad P_1=\{\mathrm{audio}:A0\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E$ | 本例要求交结果的末端 stage | 图上的两个 stage 名 |
| $P$ | 按末端 stage 名保存的部分结果 | `partial_results[A]` |
| $P_0$ | 没有结果到达时的空字典 | 图上的初始状态 |
| $P_1$ | `audio` 到达后的部分结果 | 图上的第一份结果 |

正常完成条件和合并结果是：

$$E\subseteq\operatorname{keys}(P)\implies \operatorname{result}(A)=\operatorname{dict}(P)$$

取消则执行 $P\mapsto\varnothing$，并删除 `requests[A]`。之后到达的非活跃请求结果会被忽略。

### 代入图上的数

| 分支 | 第一份后保存什么 | 第二个事件 | 调用方最后得到什么 |
|---|---|---|---|
| 正常 | $\{\mathrm{audio}:A0\}$ | $\mathrm{text}:A1$ 到达 | $\{\mathrm{audio}:A0,\mathrm{text}:A1\}$ |
| 取消 | $\{\mathrm{audio}:A0\}$ | 先 `abort(A)`，再晚到 $\mathrm{text}:A1$ | 没有合并结果，晚到结果被忽略 |

两个字典键来自构造的两个末端名。合并是把已保存条目变成字典，不是把 `A0` 和 `A1` 拼接起来。

### 图外的源码行为

请求等待多个末端时，`handle_completion` 按逻辑末端名保存每个成功结果。只有保存的键覆盖全部预期末端，协调器才把合并结果交给调用方。`run_abort` 先广播取消，再删除 `requests[A]` 和 `partial_results[A]`。

非活跃请求的完成消息会被忽略。如果被丢结果列出了已保存的媒体文件，协调器还会删除这些文件。图上没有画媒体文件或删除动作。

### 边界与出处

这是两个末端的构造例，不表示每条 pipeline 都有 `audio` 和 `text` 末端。单末端请求走前面的直接完成路径。失败和流式积压处理不在本步展开。

以下来源位于 <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>：

- [非活跃完成消息与已保存媒体清理：`sglang_omni/pipeline/coordinator.py:47-70,881-908`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L47-L70)。
- [多末端收集、合并及工作记录删除：`sglang_omni/pipeline/coordinator.py:984-1029`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L984-L1029)。
- [取消清掉工作和部分结果：`sglang_omni/pipeline/coordinator.py:802-835`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/coordinator.py#L802-L835)。

### 接下来

一个请求的结果交齐后，后续输入可以通过 session 复用同一条固定路线。路上的一个 stage 副本叫 **owner**。下一步解析这条路线，引入 `opened` 作为打开尝试的记录。

## 第 8 步 · 先记录打开尝试，再等回复

> **一句话：** 两个例子都先记录 owner，再等待打开结果；`ok` 在两次确认后返回 session 身份，`reused` 反序清理后返回原打开错误。

### 图上是什么

- **session** 让后续输入复用同一条固定路线。**owner** 是这条路线上的一个 stage 副本。例子只解析一次 `source → sink`。sink 在下游，使用 source 的输出，所以清理时先关 sink。
- **`opened`** 是打开尝试的记录。协调器在等待 owner 回复前，先把它追加到列表里，因为它可能在回复丢失前已经分配资源。这个列表不表示这些 owner 都打开成功。
- **成功对照 · `ok`**：`open_route(ok)` 从 `opened=[]` 开始。它先记录 `[source]`，再等 source 回复；随后记录 `[source,sink]`，再等 sink 回复。两次打开都确认后，调用方收到 `ok` 的 session 身份，session 就绪。这是源码推演的对照例，不是另一项实测。
- **公开部分打开测试 · `reused`**：`opened=[]` 先变成 `[source]`，再等 source 的回复。source 确认后，`opened=[source,sink]` 出现，再等 sink 的回复。sink 打开失败。反序清理先确认没有保存 hook 打开状态的 sink 关闭，再确认 source 关闭。协调器删除 `sessions[reused]`，返回原打开错误，并允许再次开场。
- 蓝色表示打开或关闭已确认。橙色表示操作失败。灰色表示 owner 尚未回复。

### 公式

令 $O$ 为固定 owner 元组，$U$ 为已记录但关闭仍未确认的 owner：

$$O=(\mathrm{source},\mathrm{sink}),\qquad \operatorname{cleanup}(O)=\operatorname{reverse}(O)$$

每次关闭确认就从 $U$ 删除对应 owner。本例最后 $U=\varnothing$，所以协调器删除 session。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $O$ | 按打开顺序排列的固定 owner | 解析出的 `source → sink` 路线 |
| $U$ | 已记录但关闭仍未确认的 owner | `unconfirmed = list(session.opened)` |

### 代入图上的数

两个例子的 `opened` 都按 `[] → [source] → [source,sink]` 变化。第二次记录后，两个例子的回复和调用方结果开始不同。

| 相位 | `ok` 的事件与调用方结果 | `reused` 的事件与调用方结果 |
|---|---|---|
| 0 | `open_route(ok)` 开始 | 路线只解析一次 |
| 1 | 等 source 回复前，先保存它的尝试 | 等 source 回复前，先保存它的尝试 |
| 2 | source 确认；等 sink 回复前，先保存它的尝试 | source 确认；等 sink 回复前，先保存它的尝试 |
| 3 | sink 确认；`open_route(ok)` 把 `ok` 的 session 身份交给调用方 | sink 打开失败 |
| 4 | 已返回的身份和就绪 session 保持在图上 | sink 的未知 session 关闭确认，$U=[\mathrm{source}]$ |
| 5 | 已返回的身份和就绪 session 保持在图上 | source 关闭确认，$U=\varnothing$，删除 session，返回原打开错误 |

### 源码行为与边界

`open_route` 在打开 owner 前创建 `sessions[id]`。全部 owner 确认后，它提交末端 owner 的 read，启动 session pump，再把 `session.session_identity` 交给调用方。read 和 pump 没有画在图上。打开出错时，它等待受保护的清理，再抛出原来的错误。只有清理本身没有错误，协调器才删除 session。

关闭未知 session 会按空操作返回成功。sink 在保存 hook 打开状态前失败，所以它的关闭不执行 hook 关闭也能确认。source 真正打开过，随后也真正关闭。打开早期失败时还没有 pump，不会唤醒 session 重试等待者。

本步只讲部分打开后的清理。关闭失败时的容量保留和旧票号身份检查放在第 9 步。本步不讨论 GPU 显存，也不把限制扩大到所有副本。

以下来源位于 <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>：

- [固定 owner 解析、先记录再等待、成功打开及错误清理：`sglang_omni/pipeline/sessions.py:347-389`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L347-L389)。
- [反序关闭、确认后移除及删除：`sglang_omni/pipeline/sessions.py:1012-1027`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L1012-L1027)。
- [owner 本地释放、打开失败清理及未知关闭空操作：<code>sglang_omni/<wbr>scheduling/<wbr>session.py:595-616,663-695,710-715</code>](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/scheduling/session.py#L595-L616)。
- [部分打开后的释放与重开：`tests/unit_test/pipeline/test_session_lifecycle.py:183-196`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/tests/unit_test/pipeline/test_session_lifecycle.py#L183-L196)；[sink 在保存 hook 状态前失败：`tests/unit_test/fixtures/session_pipeline.py:173-179`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/tests/unit_test/fixtures/session_pipeline.py#L173-L179)。

### 接下来

下一步跟随三个固定 owner 的完整关闭，看关闭失败时的容量保留和旧开场编号失效。

## 第 9 步 · session 关闭 owner，旧票号失效

> **一句话：** session 按相反顺序关闭固定 owner，全部确认后才删除记录；同名的新开场会让旧票号失效。

### 图上是什么

- **session** 让一串输入使用同一条固定路线。**owner** 是这条路线固定打开的 stage 副本。本例依次打开 `thinker:0`、`talker_ar:0` 和 `code2wav:0`。
- `S#7` 由 session 名 `S` 和开场编号 7 组成。之后同名 S 再次开场时，编号用来区分新旧两次。
- 关闭时先丢弃排队输出、清空待处理输入，再依次关闭 owner 3、owner 2、owner 1。确认关闭的计数从 0 增至 3。
- 三次确认全部完成后，`sessions[S]` 清空，保留的容量释放。之后 `S#8` 开场，再次占用容量。下一份构造输入是请求 A，固定走 `thinker:0`。
- 旧票号 `S#7` 不能向 `S#8` 追加输入：7 不等于 8，旧引用已过期，因此被拒。
- 蓝色表示开着的 owner 或当前票号。灰色虚线卡表示已关闭。橙色表示旧票号。

### 公式

令 $O$ 为按打开顺序排列的 owner 元组，$r=(id,k)$ 为由名字 $id$ 和开场编号 $k$ 组成的 session 身份：

$$O=(1,2,3),\qquad \operatorname{close}(O)=\operatorname{reverse}(O)=(3,2,1)$$

$$\operatorname{valid}(r)\iff \operatorname{sessions}[r.id].\operatorname{identity}=r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $O$ | 按打开顺序排列的固定 owner | 图上的三个 owner |
| $r$ | 一张 session 票号 | 图上的 `S#7` 或 `S#8` |
| $id$ | session 名 | `S` |
| $k$ | 开场编号 | 旧开场为 7，新开场为 8 |

### 代入图上的数

三个 owner 按 3、2、1 的顺序关闭。确认关闭数从 0 开始，依次变成 1、2、3。只有到 3 时，`sessions[S]` 才删除，本例容量才释放。

对旧票号 $r=(S,7)$，当前身份是 $(S,8)$。因为 $(S,7)\ne(S,8)$，所以 $\operatorname{valid}(r)$ 不成立，旧票号的 append 被拒。

### 源码行为与失败边界

第 8 步已经展示 `open_route` 怎样解析一次路线并记录每次尝试。`cleanup_session` 按 `session.opened` 的相反顺序关闭，让下游消费者先于上游生产者关闭。待处理输入和排队输出会被清掉，不会继续交付。

只有清理没有错误时，协调器才删除 `sessions[S]`。如果某个 owner 没有确认，未确认的 owner 会标成不可用，容量继续保留。`close_session` 也会报告清理未完成。因此图上在全部关闭成功前一直显示 `capacity = reserved`。

`get_session` 会拒绝未知身份和与当前开场不符的身份。关闭未知 id 会直接返回；用不符的旧开场关闭则报 `stale session reference`。输出消费者断开也会启动 session 清理。图节点 session 和额外的转发任务没有画出。

### 出处

以下来源位于 <code>sglang-omni origin/main@<wbr>91d06c70<wbr>b00746c0<wbr>b2b84db1<wbr>2a318240<wbr>db360f1d</code>：

- [未知和旧身份检查：`sglang_omni/pipeline/sessions.py:269-275,938-951`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L269-L275)。
- [固定 owner 解析与顺序打开：`sglang_omni/pipeline/sessions.py:328-389`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L328-L389)。
- [输出隔离、倒序关闭、删除及失败保留：`sglang_omni/pipeline/sessions.py:955-1032`](https://github.com/sgl-project/sglang-omni/blob/91d06c70b00746c0b2b84db12a318240db360f1d/sglang_omni/pipeline/sessions.py#L955-L1032)。

### 接下来

下一章沿用 `S#8` 和请求 A，问绑定的 `thinker:0` 何时能把 A 交给 scheduler。交给 scheduler 仍不等于开始 prefill。
