## 第 1 步 · 同一段历史，保存四份

**一句话。** 四张 GPU 各自保存全部四个请求，所以 4 GB 不同的 attention 历史占了 16 GB 实际 KV cache。

### 图上是什么

- TP 把同一层的工作分给多张 GPU，同一批请求会到达每张 GPU。
- KV cache 是留给后续 token 的 attention 历史。这个模型让每个 token 共用一份压缩历史，这套 TP 设置把它复制到每张 GPU。
- 动画每相给每张 GPU 加入同一个请求，所以 A、B、C、D 最终都出现四次。
- 每个请求在全模型的 KV 是构造的 1 GB。蓝格表示保存下来的副本，不是不同历史。

### 公式与符号

$$M_{physical}=R\times K\times G,\qquad M_{unique}=R\times K$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 不同请求的数量 | 构造的 A–D 四个请求 |
| $K$ | 一个请求在全模型的 KV 字节数 | 本例构造为 1 GB |
| $G$ | 每个请求的实际副本数 | 初版例中的四张 GPU |
| $M_{physical}$ | 所有 GPU 加起来的 KV 占用 | $R\times K\times G$ |
| $M_{unique}$ | 每个请求只算一次的 KV 占用 | $R\times K$ |

### 代入图上的数

$$M_{physical}=4\times1\ \mathrm{GB}\times4=16\ \mathrm{GB}$$

$$M_{unique}=4\times1\ \mathrm{GB}=4\ \mathrm{GB}$$

动画每相增加 4 GB 实际 KV，依次是 4、8、12、16 GB。末相的不同历史仍只有 4 GB。

### 范围

固定来源把这份共用压缩历史称为 MLA 的 latent entry。KV head 足够的模型可以分片保存这些 head，不必复制。16 GB 的账只针对这条初版 MLA 复制路径，不是所有模型或当前配置的通则。权重副本和临时缓冲区不在这笔只算 KV 的账里。

### 接下来

第 2 步给每张 GPU 分配一个不同请求，并删除这个请求在另外三卡上的副本。

来源：`zero-to-sglang/course-material/ch/part3/第4章_横向扩展.md:36-80`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:26-58`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/models/deepseek_v2.py:325-465`。

## 第 2 步 · 不同请求，分给不同 GPU

**一句话。** DP attention 在本例给每张 GPU 分配一个请求，所以每卡只保留这个请求的 1 GB 历史。

### 图上是什么

- DP attention 表示每张 GPU 处理自己请求的 attention。本例仍使用同样四张 GPU。
- 每张卡上半部保留第 1 步的四份重复历史，下半部每次改变一张 GPU。
- GPU $r$ 接到请求后，另外三行变成「删除」，只有本地请求留蓝。
- 总量从 16 GB 开始，每次分配减少 3 GB，末相为 4 GB。

### 公式与符号

$$M_p=16-3p,\qquad M_{dp}=\sum_{r=0}^{3}K_r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $p$ | 已分配的请求数 | 图上的第 0–4 相 |
| $M_p$ | 分配 $p$ 个请求后的实际 KV | $16-3p$ |
| $K_r$ | 分配后 GPU $r$ 保留的 KV | 本地一个请求，1 GB |
| $M_{dp}$ | 全部分配后的实际 KV 总量 | 四张 GPU 求和 |

### 代入图上的数

| 已分配请求 $p$ | 实际 KV $16-3p$ |
|---:|---:|
| 0 | 16 GB |
| 1 | 13 GB |
| 2 | 10 GB |
| 3 | 7 GB |
| 4 | 4 GB |

最后 $M_{dp}=1+1+1+1=4$ GB。每次分配删掉一个 1 GB 请求的三份额外副本，不是删掉 3 GB 不同历史。

### 范围

这是初版 PR1970 中 DP 数等于 TP 数的安排。四个 worker 仍是同样四张 GPU，不是十六张。本例的请求留在自己的 attention worker，不展开请求迁移、共享前缀和 attention 权重显存。

### 接下来

第 3 步沿用 1 GB 请求和每卡 4 GB 的 KV 预算比较请求容量，不据此推断吞吐。

来源：`zero-to-sglang/course-material/ch/part3/第4章_横向扩展.md:52-72`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:58-95,139-192`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:81-110,149-168`。

## 第 3 步 · 能装更多请求，不代表更快

**一句话。** 每张 GPU 只保存本地 KV 后，一卡能装四个本地请求，但这笔容量账不说明吞吐量。

### 图上是什么

- 两个 panel 用同一条 4 GB 轨道表示一卡的 KV 预算。TP 用满 4 GB。DP 从第 2 步每卡一个本地请求的 1 GB 开始。
- TP panel 在每卡都保存 A、B、C、D，所以整个服务只有四个不同请求。
- 每相给每张 GPU 增加一个不同本地请求。每卡 KV 从 1 增至 4 GB，服务请求数依次是 4、8、12、16。
- 末相并列 `4 → 16 个不同请求` 与 `容量 ×4 · 吞吐 = ?`。

### 公式与符号

$$Q_{dp}=G\times\frac{B}{K}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $G$ | 持有本地请求集合的 GPU 数 | 本例四张 |
| $B$ | 每张 GPU 的 KV 预算 | 本例构造为 4 GB |
| $K$ | 一个请求需要的 KV | 本例构造为 1 GB |
| $Q_{dp}$ | 在这些前提下服务能容纳的不同请求数 | $G\times B/K$ |

### 代入图上的数

$$Q_{dp}=4\times\frac{4\ \mathrm{GB}}{1\ \mathrm{GB}}=16$$

TP 基线中每卡都重复 A–D，所以只有四个不同请求。DP 则能在四卡各放四个本地请求。预算可以整除，本例不需要取整规则。

### 范围

这是请求等长、分配均匀的 KV 容量账。attention 权重副本、临时缓冲区、请求长度差异、计算和通信会改变容量或时间。若基线本来就分片 KV 而非复制，也不能删除四倍副本。吞吐可能更低、不变、更高，甚至恰好是 4 倍；本步没有测量，不能区分这些结果。

### 接下来

第 4 步构造一个混合批次，数出 prefill、decode 与空闲 worker 各自贡献的激活行数。

来源：`zero-to-sglang/course-material/ch/part3/第4章_横向扩展.md:74-88`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:14-16,52`。

## 第 4 步 · 各卡批次不同，激活行数也不同

**一句话。** 四个 worker 分别贡献 3、1、0、2 行激活，因为 prefill 数 prompt 位置，decode 数请求，空闲没有本地请求。

### 图上是什么

- 这是独立于第 1–3 步的新构造例。舞台写明归属：E→rank 0，F→rank 1，G+H→rank 3，rank 2 空闲。
- 一行激活保存一个 token 位置当前的数。历史 KV 仍留在请求的 attention worker 上。蓝色小格逐行表示激活，KV 工作另用文字表示，不共用一张蓝卡。
- rank 是 GPU worker 编号。动画依次出现 prefill E、decode F、空闲和 decode G+H。prefill E 写入三份新历史，每个 decode 请求追加一份。
- 空闲卡有 0 行，没有本地 KV 工作，但它的 0 仍属于共享计数列表。每相把一个 rank 的计数写进四份列表，包括 rank 2 的 0。完整列表为 `global_num_tokens = [3,1,0,2]`，合计六行。

### 公式与符号

$$n_r=\begin{cases}e_r,&\text{prefill}\\b_r,&\text{decode}\\0,&\text{idle 或无本地批次}\end{cases},\qquad N=\sum_{r=0}^{3}n_r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | GPU worker rank | 构造批次的 0–3 |
| $e_r$ | 一个 prefill 批次的 prompt 位置数 | 请求 E 的三个位置 |
| $b_r$ | 一个 decode 批次的请求数 | F 为 1，G+H 为 2 |
| $n_r$ | rank $r$ 贡献的新激活行数 | scheduler 按模式计算的 token 数 |
| $N$ | 补格前的有效行总数 | 四个计数之和 |

### 代入图上的数

| rank | 模式 | $n_r$ | 本地 KV 工作 |
|---:|---|---:|---|
| 0 | prefill E | $e_0=3$ | 写入三份新历史 |
| 1 | decode F | $b_1=1$ | 读 F 并追加一份 |
| 2 | 空闲 | 0 | 没有本地 KV 工作 |
| 3 | decode G+H | $b_3=2$ | 读 G、H，各追加一份 |

所以 $N=3+1+0+2=6$。没有本地批次时与图上的空闲行一样取 0。

### 范围

这是初版 scheduler 的非投机 decode 计数规则，不是实际时间安排，也不代表所有后续配置。舞台只讲 scheduler 的计数 all-gather，不展开激活补格，也不对全空轮次作结论。

### 接下来

本章在此明确六个有效行，并展示每卡都收到同一份计数列表，不展开激活缓冲区布局。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:196-257`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/scheduler.py:405-443`。
