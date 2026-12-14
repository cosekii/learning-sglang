## 第 1 步 · 请求成行，再一起做 TP 计算

**一句话。** A、B、C 带来 6、1、1 个 prompt 位置；每卡的原始接收缓冲区预留 24 行，但只有八行真数据进入共享 TP MLP，随后各卡取回自己的 local slice。

### 图上是什么

- 这是固定 DeepSeek-V2 DP-attention 路径上的新构造 prefill 批次。第一相先显示等待中的 A、B、C 和它们的 6、1、1 个 prompt 位置，此时尚未分配 worker。本例中，一个 prefill 位置是一行，也是一格；decode 时，一个活跃请求贡献一行。
- `DP worker r = rank r = GPU r` 用三个名字指同一个 worker。请求卡接到形状为 `[6,H]`、`[1,H]`、`[1,H]`、`[0,H]` 的本地张量；$H$ 是每个激活行里的数值个数。
- 蓝格是真激活行，灰格是补格。每份本地张量都在真数据格右侧补到 $L=6$ 行。四个 rank 的补格数分别为 0、5、5、6。
- all-gather 把每份补格后的本地张量复制到每张 GPU。每张卡都有自己的原始 `[4L,H]=[24,H]` 接收缓冲区，里面保留四段本地数据：`AAAAAA | Bppppp | Cppppp | pppppp`。这里不是先合并 A、B、C，再统一补一条 16 格的尾巴。
- concat 删除补格，按 rank 顺序只拼接真数据：`[6,H]+[1,H]+[1,H]=[8,H]`。第 27 章第 2 步的共享 TP MLP 读取完整的 `[8,H]`，不读那 16 行补格。随后每卡从 MLP 输出取回自己的 `[n_r,H]`：rank 0 取 `[0:6]`，rank 1 取 `[6:7]`，rank 2 取 `[7:8]`，rank 3 取空的 `[8:8]`。

### 公式与符号

$$[n_r,H]\rightarrow[L,H],\qquad L=\max_r n_r$$

$$B=L\times G,\qquad N=\sum_r n_r,\qquad P=B-N$$

$$E=G\times\max_r n_r\times H,\qquad \frac{E}{N\times H}=\frac{24H}{8H}=3$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n_r$ | rank $r$ 贡献的真数据行数 | 构造请求：6、1、1、0 |
| $H$ | 每个激活行里的数值个数 | 共用形状符号，不假定具体宽度 |
| $L$ | 每份本地张量补格后的行数 | $\max(6,1,1,0)=6$ |
| $G$ | DP worker 数和接收缓冲区数 | 四 |
| $B$ | 每张 GPU 的原始接收缓冲区行数 | $L\times G=24$ |
| $N$ | 整个服务的真数据行数 | $6+1+1+0=8$ |
| $P$ | 每个原始接收缓冲区里的补格行数 | $B-N=16$ |
| $E$ | 每个原始接收缓冲区预留的元素数 | $4\times\max_r n_r\times H=24H$ |

### 代入图上的数

$$L=\max(6,1,1,0)=6,\qquad B=4\times6=24$$

$$N=6+1+1+0=8,\qquad P=24-8=16$$

$$E=4\times\max(6,1,1,0)\times H=24H,\qquad \frac{24H}{8H}=3\times$$

原始缓冲区里的补格为 $0+5+5+6=16$ 行。每份真数据元素对应三个缓冲区元素槽位。concat 留下 $6+1+1=8$ 行真数据交给 MLP；MLP 输出再按 6、1、1、0 行切回 rank 0、1、2、3。

### 范围

scheduler 对 prefill 位置和 decode 请求采用不同计数方式，图上分别定义了本例的两种对应关系。每行字节数、$H$ 的具体数值、网络流量、耗时和吞吐都不测量。$3\times$ 只比较元素槽位，不表示字节或速度。缓冲区、MLP 和 local slice 这条路径属于固定 DeepSeek-V2 实现，不是所有模型的通则。

### 接下来

第 2 步用已经实现的 round-robin 分配器得到同样的 A→0、B→1、C→2，再让这些本地行走过同样的补格、all-gather 和真行 concat 路径。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/scheduler.py:405-443`、`python/sglang/srt/models/deepseek_v2.py:535-563,650-678`、`python/sglang/srt/model_executor/forward_batch_info.py:226-232`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:249-273,320-355`。

## 第 2 步 · round robin 先发一个，再前进一格

**一句话。** 已实现的分配器按到达顺序把 A、B、C、D 发给 rank 0、1、2、3，每次发送后推进 counter，并在 D 后回绕到 0。

### 图上是什么

- 常驻规则写明：只有请求到达序号决定 rank，prompt 大小不参与。A、B、C 分别带有构造的 6、1、1 个 prompt 位置，D 带两个。
- 每张请求卡都写出发送前后的 counter：`c=0 → 发 A 到 rank 0 → c=1`、`c=1 → 发 B 到 rank 1 → c=2`、`c=2 → 发 C 到 rank 2 → c=3`。全局 `c` 在同一批相位里逐步变化。
- 随后 D 带着 `c=3` 到来。请求卡变成 `c=3 → 发 D 到 rank 3 → c=0`，rank 3 收到两行。按四取模的 counter 已回绕。
- 收尾缓冲区路径明确标为「D 之前」，保留第 1 步的 `[6,1,1,0]`：本地 `[n_r,H]` 张量补到六行，all-gather 让每卡得到 `[24,H]` 接收缓冲区，concat 只把八行真数据 `[8,H]` 交给共享 TP 计算。D 后来的到达不改写这笔旧账。

### 公式与符号

$$r_i=i\bmod G,\qquad c_{i+1}=(c_i+1)\bmod G$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | 从 0 开始的请求序号 | A 为 0，B 为 1，C 为 2，D 为 3 |
| $G$ | DP worker 数 | 四 |
| $r_i$ | 请求 $i$ 选择的 rank | $i\bmod4$ |
| $c_i$ | 请求 $i$ 到来前的计数器 | 初始为 0，每次发送后加一 |

### 代入图上的数

$$r_A=0,\quad r_B=1,\quad r_C=2,\quad r_D=3,\qquad c_0=0,\quad c_1=1,\quad c_2=2,\quad c_3=3,\quad c_4=0$$

D 之前的本地行数为 $[6,1,1,0]$。补格把它们变成四份 `[6,H]` 张量；all-gather 让每卡得到 `[24,H]`，真行 concat 得到交给共享 TP 计算的 `[8,H]`。计数器在发送后前进，它不表示队列长度、prompt 大小或请求成本。

### 范围

这是固定 `round_robin_scheduler` 对四个构造 tokenized 请求的行为。函数先发给当前 counter 指向的 worker，再让 counter 按 worker 数取模前进。选择 rank 时不读取 prompt 大小。本步不迁移请求，也不生成均匀布局。

### 接下来

第 3 步保持两批各有八行，对照当前不均匀批次与另一批 E/F/G/H 四个 2 行请求，不移动或拆分 A、B、C。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:35-177`、`python/sglang/srt/managers/scheduler.py:405-443`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:111-194,214-257`。

## 第 3 步 · 两批不同请求，各有八行

**一句话。** 另一批 E/F/G/H 把八行真数据装进每卡八个缓冲区格；A/B/C 这批需要 24 格，其中有 16 行补格。

### 图上是什么

- 标题和「不是把 A/B/C 重新均衡」的标签先说明这是两批不同的构造请求。两批各有八行真数据，共用一条 24 行刻度。
- 第 1 批保留完整的 A、B、C，分配为 A→0、B→1、C→2，本地行数为 `[6,1,1,0]`。每份本地张量补到六行，每卡缓冲区有 24 行：八行真数据，16 行补格。
- 第 2 批引入新请求 E、F、G、H，分配为 E→0、F→1、G→2、H→3。每个请求贡献两行，本地行数为 `[2,2,2,2]`，每卡缓冲区有八行，没有补格。
- A 不拆分就已经给一个 worker 贡献六行，所以 A、B、C 不能形成第 2 批的布局。两批之间没有请求移动。
- 两个蓝色真数据段在同一刻度上等长。第 2 批的轨道在八行结束，灰色只在第 1 批表示补格。

### 公式与符号

$$B_u=4\max(6,1,1,0)=24,\qquad B_e=4\max(2,2,2,2)=8$$

$$\Delta B=B_u-B_e$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B_u$ | A/B/C 批次中每卡的缓冲区行数 | 第 1 步：24 |
| $B_e$ | 另一批 E/F/G/H 中每卡的缓冲区行数 | $4\times2=8$ |
| $\Delta B$ | 两批构造对照相差的缓冲区行数 | $24-8=16$ |

### 代入图上的数

$$B_u=24=8_{\text{真}}+16_{\text{补}},\qquad B_e=8=8_{\text{真}}+0_{\text{补}}$$

$$\Delta B=24-8=16\ \text{行 / 每卡}$$

两批都有八行真数据，所以减少的缓冲区行数正好等于删除的补格。

### 范围

E、F、G、H 是另起的构造对照，不是从 A、B、C 变换来的。controller 既不迁移也不拆分这些请求，本步不声称 round robin 会重整现有批次。缓冲区行数不是网络字节或耗时，吞吐仍需另测。

### 接下来

第 4 步回到当前计数器，区分只进入一个 worker 的 tokenized 请求与会广播到所有 worker 的其他控制消息。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/models/deepseek_v2.py:535-563`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:259-355`。

## 第 4 步 · 消息类别决定分配路径

**一句话。** 两个 tokenized 请求类经 `dispatching` 只进一个 rank；其他消息类遍历所有 worker，不调用 `round_robin_scheduler`，所以 counter 不前进。

### 图上是什么

- `message class` 是消息的 Python 类型。本步从第 2 步的 D 即将发送前的状态重放，当时 counter 为 3。这是同一个构造的 `TokenizedGenerateReqInput`，带两个 prompt 位置，不是第二个请求。
- `TokenizedGenerateReqInput` 和 `TokenizedEmbeddingReqInput` 都进入 `dispatching`。在当前 round-robin 配置下，这会调用 `round_robin_scheduler`：D 只到 rank 3，这卡的本地行数变为 2，counter 从 3 回绕到 0。
- CTRL 是不属于这两个类的不具名消息。它的分支遍历每个 worker，把 CTRL 发给 rank 0、1、2、3。这个分支既不调用 `dispatching`，也不调用 `round_robin_scheduler`，所以请求 counter 保持 0。
- 蓝色 D 和橙色 CTRL 标记区分两条送达路径。手机紧凑卡片保留两个类名、两条分支、函数名和不变的 counter。

### 公式与符号

$$\operatorname{dest}(D)=\{3\},\qquad \operatorname{dest}(CTRL)=\{0,1,2,3\},\qquad \Delta c_{\mathrm{CTRL}}=0$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\operatorname{dest}(D)$ | 收到 tokenized 请求 D 的 worker | `dispatching` 选择 round-robin 的 rank 3 |
| $\operatorname{dest}(CTRL)$ | 收到其他消息类的 worker | `else` 循环发给全部四个 worker |
| $\Delta c_{\mathrm{CTRL}}$ | CTRL 引起的 counter 变化 | 零，因为该分支不调用 `round_robin_scheduler` |
| `dispatching` | 按负载均衡配置选出的函数 | 这里是 `round_robin_scheduler` |

### 代入图上的数

$$r_D=3,\qquad c_{\mathrm{after\ D}}=(3+1)\bmod4=0,\qquad c_{\mathrm{after\ CTRL}}=0$$

D 只把 rank 3 的本地行数从 0 改为 2。CTRL 有四个去处。它的 `else` 分支没有 counter 递增操作，所以 D 写下的 0 保持不变。

### 范围

本步不虚构具体的控制消息子类型，也不解释为什么要发给全部 worker。这里只展示固定源码对两类 tokenized 请求之外消息采用的 `else` 分支。CTRL 不表示新增工作行，也不表示 scheduler 状态改变。

### 接下来

第 5 步选择另一个具名配置 `SHORTEST_QUEUE`，跟随第一个请求进入固定源码的失败分支。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:35-177`，重点是 `event_loop` 和 `round_robin_scheduler`。

## 第 5 步 · 有名字，但没有实现的选项

**一句话。** `SHORTEST_QUEUE` 下的首个 tokenized 请求抛出 `NotImplementedError`，没有 worker 收到；随后外层 controller runner 记录异常并调用 `kill_parent_process()`。

### 图上是什么

- `LoadBalanceMethod.SHORTEST_QUEUE` 通过 `dispatching` 选中 `shortest_queue_scheduler`。查找只选择函数，并不实现函数。
- 首个 `TokenizedGenerateReqInput` 进入 `event_loop`，再调用选中的函数。同一张请求状态卡在外层 runner 出现后仍保持 `raise NotImplementedError()`，请求卡不含清理调用。台上先给出 `r0=0`、`r1=0`、`r2=0`、`r3=0`，再出现外层 runner。
- 第二个面板随后写出 `run_data_parallel_controller_process`。process 是正在运行的程序。运行 `launch_engine` 的进程是 DP controller 的实际 parent；DP controller 则是自己启动的 `run_scheduler_process` worker 的 parent。
- 只有外层 runner 展示 catch → log → kill：捕获 `Exception`，调用 `logger.error(msg)`，再调用 `kill_parent_process()`。scheduler worker 不执行这些调用。

### 公式与符号

$$\operatorname{shortest\_queue\_scheduler}(req)\rightarrow \operatorname{NotImplementedError},\qquad (d_0,d_1,d_2,d_3)=(0,0,0,0)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $req$ | 首个 tokenized generate 请求 | 触发固定分支的构造例 |
| $d_r$ | 这次 dispatch 发给 rank $r$ 的请求数 | 选中函数在发送前抛错，所以为 0 |
| `launch_engine process` | 启动 DP controller 的进程 | `server.py` 用 `mp.Process` 创建 controller |
| `parent(DP controller)` | kill helper 查到的实际 parent | `utils.py` 的 `current_process.parent()` |

### 代入图上的数

$$d_0+d_1+d_2+d_3=0+0+0+0=0$$

这里没有队长算式可代入。函数没有队列测量、比较或 worker 发送。图上先列出四个 rank 的送达数都为 0，再展示外层 catch。

### 范围

本步不推测 shortest-queue 策略、退出码或 launcher、controller、worker 的进程终态，只展示固定源码中的 parent 关系和调用顺序。调用 `kill_parent_process()` 不证明任何进程已经退出。

### 接下来

第 6 步用两个分配结果和缓冲行数规则收尾，不再重放前面的消息分支。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:35-214` 给方法选择、worker 创建和 catch 顺序；`python/sglang/srt/server.py:361-417` 给 `launch_engine` 启动 controller；`python/sglang/srt/utils.py:354-394` 给 controller 的 parent 查询和 kill 调用。

## 第 6 步 · 只有 ROUND_ROBIN 能送达；输入形状决定缓冲行数

**一句话。** 固定源码的两个 tokenized 请求分配选项里，只有 `ROUND_ROBIN` 能送达，它只用 counter，不读取负载；每卡 buffer 行数是 `4×max(本地行数)`，`SHORTEST_QUEUE` 则抛错。

### 图上是什么

- 缓冲区图在同一条 24 行刻度上比较两种构造输入形状。A/B/C 的本地行数是 `[6,1,1,0]`，所以每卡 `4×6=24` 行，其中 16 行补格。E/F/G/H 是 `[2,2,2,2]`，所以每卡 `4×2=8` 行，不用补格。两批都有八行真数据。常驻规则是 `每卡 buffer 行数 = 4×max(本地行数)`。
- E/F/G/H 明标为独立输入形状对照，不是调度结果。消费者链是 `原始 [24,H] → 只拼接真数据 [8,H] → MLP [8,H] → local slice [n_r,H]`。不均匀批次的每卡原始缓冲区预留 `4×max(n_r)×H=24H` 个元素，是真数据元素槽位的 `24÷8=3×`。补格不进入 MLP。
- dispatch 图只讲固定源码的两个 tokenized 请求选项。`ROUND_ROBIN` 把 A 送到 rank 0，是唯一能送达的选项；counter 选择 rank，不检查负载。`SHORTEST_QUEUE` 在发送前抛出 `NotImplementedError`，送达数为 0。最后的记录是两个选项，一个能送达，一个抛错。

### 公式与符号

$$B=4\max_r n_r,\qquad P=B-8$$

$$E=4\max_r n_r\times H=24H,\qquad \frac{E}{8H}=3$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n_r$ | rank $r$ 贡献的真数据行数 | 构造输入形状：`[6,1,1,0]` 和 `[2,2,2,2]` |
| $B$ | 每张 GPU 的缓冲区行数 | $4\max_r n_r$ |
| $P$ | 每张 GPU 的补格行数 | 不均匀为 16，均匀为 0 |
| $E$ | 不均匀批次中每卡原始接收缓冲区的元素数 | $4\times6\times H=24H$ |

### 代入图上的数

$$B_u=4\max(6,1,1,0)=4\times6=24,\qquad B_e=4\max(2,2,2,2)=4\times2=8$$

$$P_u=24-8=16,\qquad P_e=8-8=0$$

$$E=4\times\max(6,1,1,0)\times H=24H,\qquad \frac{24H}{8H}=3\times$$

`ROUND_ROBIN` 记录下 A 到 rank 0 的一次送达；`SHORTEST_QUEUE` 的送达数为 0。MLP 只读取拼接后的 `[8,H]` 真数据行，再切回本卡。本步不推导耗时结果。

### 范围

E/F/G/H 是另起的构造输入形状对照，不是 scheduler 的输出，也不是拆分或迁移 A、B、C 得到的布局。这里只讲固定初版 controller 和 DeepSeek-V2 decoder 路径，不给生产建议，也不推广到其他模型。$3\times$ 只比较元素槽位，不是字节、流量、耗时或吞吐实测。`ROUND_ROBIN` 不检查负载，本章不声称它会均衡请求成本。

### 接下来

本章回答开头的问题：只有 `ROUND_ROBIN` 能送达且不检查负载，`4×max(本地行数)` 决定每卡 buffer 行数，`SHORTEST_QUEUE` 在固定源码中抛错。不留下下一章问题。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:35-177`、`python/sglang/srt/managers/scheduler.py:405-443`、`python/sglang/srt/models/deepseek_v2.py:535-563,650-678`、`python/sglang/srt/model_executor/forward_batch_info.py:226-232`。
