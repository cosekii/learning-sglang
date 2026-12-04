## 第 1 步 · 各卡工作不均，补格变多

**一句话。** 四个 DP worker 只贡献八行真数据，但最大的本地批次让每张 GPU 的收集缓冲区装进 24 行，其中 16 行是补格。

### 图上是什么

- 这是四个 DP worker 的新构造例，本地行数为 `[6,1,1,0]`。
- 收集缓冲区保存共享 TP 计算前收到的行。蓝格是真激活行，灰格是补格。
- 动画依次显示 rank 0 的六行、rank 1 的一行、rank 2 的一行和 rank 3 的空闲零行。
- 最后一相把每份本地张量补到六行。rank 0 不用补，rank 1 和 rank 2 各补五行，rank 3 补六行。

### 公式与符号

$$L=\max_r n_r,\qquad B=L\times G,\qquad P=B-N$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n_r$ | rank $r$ 贡献的真数据行数 | 本例构造为 6、1、1、0 |
| $L$ | 每份本地张量补格后的行数 | $\max(6,1,1,0)=6$ |
| $G$ | DP worker 数和收集张量份数 | 四 |
| $N$ | 整个服务的真数据行数 | $6+1+1+0=8$ |
| $B$ | 每张 GPU 的收集缓冲区行数 | $L\times G=24$ |
| $P$ | 这个缓冲区里的补格行数 | $B-N=16$ |

### 代入图上的数

$$L=\max(6,1,1,0)=6,\qquad B=4\times6=24$$

$$N=6+1+1+0=8,\qquad P=24-8=16$$

各卡补格为 $0+5+5+6=16$，与整体减法一致。

### 范围

固定的 scheduler 对 prefill 位置和 decode 请求采用不同计数方式，本步直接给出计数结果。每行字节数、网络流量和耗时都不测量。

### 接下来

第 2 步用已经实现的 round-robin 分配器，让三个新请求形成同样的 `[6,1,1,0]` 布局。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/scheduler.py:405-443`、`python/sglang/srt/models/deepseek_v2.py:535-563`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:249-273,320-355`。

## 第 2 步 · round robin 先发一个，再前进一格

**一句话。** 已实现的分配器把 A、B、C 依次发给 rank 0、1、2；没有第四个请求时，rank 3 保持空闲。

### 图上是什么

- round robin 把请求发给当前 rank，然后让计数器前进；越过最后一个 rank 后回绕到 0。
- A、B、C 分别带有构造的 6、1、1 个 prompt 位置。请求卡从「等待」依次变成 `→ rank 0`、`→ rank 1`、`→ rank 2`。
- 三次发送后，计数器从 0 变为 1、2、3。没有第四个请求，所以 rank 3 空闲。
- 最后的 worker 行数与第 1 步相同：`[6,1,1,0]`。

### 公式与符号

$$r_i=i\bmod G,\qquad c_{i+1}=(c_i+1)\bmod G$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | 从 0 开始的请求序号 | A 为 0，B 为 1，C 为 2 |
| $G$ | DP worker 数 | 四 |
| $r_i$ | 请求 $i$ 选择的 rank | $i\bmod4$ |
| $c_i$ | 请求 $i$ 到来前的计数器 | 初始为 0，每次发送后加一 |

### 代入图上的数

$$r_A=0,\qquad r_B=1,\qquad r_C=2,\qquad c_3=3$$

所以本地行数为 $[6,1,1,0]$。计数器在发送后前进，它不表示队列长度或请求成本。

### 范围

这是固定 `round_robin_scheduler` 对三个构造 tokenized 请求的行为。controller 选择 rank 时不读取这些 prompt 大小。本步不迁移请求，也不生成均匀布局。

### 接下来

第 3 步保持两批各有八行，对照当前不均匀批次与另一批四个 2 行请求，不移动或拆分 A、B、C。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:35-177`、`python/sglang/srt/managers/scheduler.py:405-443`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:111-194,214-257`。

## 第 3 步 · 总行数相同，补格更少

**一句话。** 另一批构造的四个 2 行请求，把八行真数据装进每卡八个缓冲区格，比不均匀批次少 16 行补格。

### 图上是什么

- 两批构造请求各有八行真数据，共用一条 24 行刻度，不迁移也不拆分请求。
- 不均匀 panel 沿用第 2 步的 A、B、C，本地行数为 `[6,1,1,0]`。每份本地张量补到六行，每卡缓冲区有 24 行：八行真数据，16 行补格。
- A 不拆分就已经给一个 worker 贡献六行，所以 A、B、C 不能形成 `[2,2,2,2]`。均匀一侧改用另一批四个 2 行请求。
- 那批请求的每份本地张量本来就有两行，每卡缓冲区有八行：八行真数据，没有补格。
- 两个蓝色真数据段在同一刻度上等长。均匀轨道在八行结束，灰色只在不均匀一侧表示补格。

### 公式与符号

$$B_u=4\max(6,1,1,0)=24,\qquad B_e=4\max(2,2,2,2)=8$$

$$\Delta B=B_u-B_e$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B_u$ | 不均匀批次中每卡的缓冲区行数 | 第 1 步：24 |
| $B_e$ | 另一批均匀请求中每卡的缓冲区行数 | $4\times2=8$ |
| $\Delta B$ | 两批构造对照相差的缓冲区行数 | $24-8=16$ |

### 代入图上的数

$$B_u=24=8_{\text{真}}+16_{\text{补}},\qquad B_e=8=8_{\text{真}}+0_{\text{补}}$$

$$\Delta B=24-8=16\ \text{行 / 每卡}$$

两批都有八行真数据，所以减少的缓冲区行数正好等于删除的补格。

### 范围

均匀批次是另起的构造对照，不是从 A、B、C 变换来的。controller 既不迁移也不拆分这些请求，本步不声称 round robin 会重整现有批次。缓冲区行数不是网络字节或耗时，吞吐仍需另测。

### 接下来

第 4 步回到当前计数器，区分只进入一个 worker 的 tokenized 请求与会广播到所有 worker 的其他控制消息。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/models/deepseek_v2.py:535-563`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:259-355`。

## 第 4 步 · 一个请求，或一次广播

**一句话。** tokenized 请求只进入一个 worker；非 tokenized 的控制消息发给所有 worker，而且不让请求计数器前进。

### 图上是什么

- A、B、C 之后，计数器为 3。D 是新的 `TokenizedGenerateReqInput`，带有构造的两个 prompt 位置，不是迁移来的请求。
- D 只到 rank 3。这卡的本地行数变为 2，计数器回绕到 0。
- CTRL 表示一种不点名的消息，它不属于 `TokenizedGenerateReqInput` 或 `TokenizedEmbeddingReqInput`。它发往 rank 0、1、2、3，计数器保持 0。
- 蓝色 D 和橙色 CTRL 标记区分两条送达路径。

### 公式与符号

$$|\operatorname{dest}(D)|=1,\qquad |\operatorname{dest}(CTRL)|=G=4$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\operatorname{dest}(D)$ | 收到 tokenized 请求 D 的 worker | round-robin 分支：只有 rank 3 |
| $\operatorname{dest}(CTRL)$ | 收到其他控制消息的 worker | 广播分支：全部四个 |
| $G$ | DP worker 数 | 四 |

### 代入图上的数

$$r_D=3,\qquad c_{\mathrm{after\ D}}=(3+1)\bmod4=0$$

D 只把 rank 3 的本地行数从 0 改为 2。CTRL 有四个去处，不让请求计数器前进。

### 范围

本步不虚构具体的控制消息类型，只展示固定源码对两类 tokenized 请求之外消息采用的 `else` 分支。CTRL 不表示新增工作行，也不表示 scheduler 状态改变。

### 接下来

第 5 步选择另一个具名配置 `SHORTEST_QUEUE`，跟随第一个请求进入固定源码的失败分支。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:35-177`。

## 第 5 步 · 有名字，但没有实现的选项

**一句话。** 选择 `SHORTEST_QUEUE` 会绑定一个直接抛出 `NotImplementedError` 的函数，所以首个 tokenized 请求不会发给任何 worker。

### 图上是什么

- `LoadBalanceMethod` 有 `SHORTEST_QUEUE` 这个名字，初始化又从 dispatch 查找表选中 `shortest_queue_scheduler`。这些操作只选择函数。
- 首个 `TokenizedGenerateReqInput` 到达 `event_loop`，调用选中的函数。
- 函数体只有 `raise NotImplementedError()`。四个 worker 的收到请求数都为 0，没有发生队长比较。
- 外层 runner 捕获 `Exception`，调用 `logger.error(msg)`，然后调用 `kill_parent_process()`。

### 公式与符号

$$\operatorname{shortest\_queue\_scheduler}(req)\rightarrow \operatorname{NotImplementedError}$$

$$\operatorname{received}_r=0\quad(r=0,1,2,3)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $req$ | 首个 tokenized generate 请求 | 触发固定分支的构造例 |
| $\operatorname{received}_r$ | 这次调用发给 rank $r$ 的请求数 | 每卡都为 0 |

### 代入图上的数

这里没有队长算式可代入。函数没有队列测量、比较或 worker 发送。图上的有效计数是四个 worker，四次送达均为 0。

### 范围

本步不推测 shortest-queue 应该怎样工作，也不虚构退出码或声称父进程已经退出。这里只展示异常离开 `event_loop` 后，固定源码依次调用 `logger.error` 和 `kill_parent_process`。

### 接下来

第 6 步把已实现的 round-robin 路径、补格算式与这个未实现选项放在同一张决策图上收尾。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:35-177`，重点是 `shortest_queue_scheduler`、`event_loop` 和 `run_data_parallel_controller_process`。

## 第 6 步 · 看实现状态，也看批次形状

**一句话。** 已实现的 round robin 分配请求并广播控制消息，最大本地行数决定补格，具名 shortest-queue 选项则直接报错，不能分配请求。

### 图上是什么

- 缓冲区图标明「D 之前」，沿用第 1–3 步的同一条 24 行刻度：A、B、C 每卡产生 24 行和 16 行补格，另一批四个 2 行请求产生八行且不用补格。两批各有八行真数据。
- dispatch 图显示 round-robin 路径的 A→0、B→1、C→2，计数器为 3。另一配置 `SHORTEST_QUEUE` 的首个请求抛出 `NotImplementedError`，没有请求送达。
- 回到 round-robin 路径，消息图显示 D 只到 rank 3，计数器回绕到 0；随后 CTRL 到全部四个 worker，计数器不变。
- 最后一行标明固定源码中 round-robin 送达已实现，shortest-queue 路由会报错。速度仍未测量。

### 公式与符号

$$r_i=i\bmod4,\qquad B=4\max_r n_r,\qquad P=B-8$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r_i$ | 请求 $i$ 的 round-robin 去处 | 第 2 步 |
| $B$ | 每张 GPU 的缓冲区行数 | 第 1、3 步 |
| $P$ | 每张 GPU 的补格行数 | 不均匀为 16，均匀为 0 |

### 代入图上的数

$$r_A=0,\quad r_B=1,\quad r_C=2,\qquad B_u=24,\quad B_e=8$$

D 有一个去处，CTRL 有四个去处。未实现选项成功送达数为 0。本步不推导耗时结果。

### 范围

这是固定初版 controller 的构造总结，不是生产配置建议。均匀批次另起一批请求，不由拆分或迁移 A、B、C 得到。本章不声称 round robin 会衡量请求成本或提高吞吐。

### 接下来

本章回答开头的问题：round robin 先发送再前进，最大本地行数决定补格，`SHORTEST_QUEUE` 能选中函数，但这个函数在固定源码中只有 `raise`，没有路由实现。不留下下一章问题。

来源：`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:35-177`、`python/sglang/srt/models/deepseek_v2.py:535-563`。
