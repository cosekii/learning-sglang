## 第 1 步 · TP 部分积求和与 MLA 历史副本

**一句话。** row-parallel TP 把四个激活部分积求和；这条按 head 分片的 MLA 路径则把同一份 latent 历史存到每个 rank。

### 图上是什么

- column-cut panel 是另一个两卡示意图。它切开权重矩阵的输出列。每个 rank 留下不同的符号输出切片 $y_0$ 或 $y_1$，所以这种切法没有部分积求和。
- row-cut panel 切开权重矩阵的输入行和对应的输入特征。图上把 $x$ 写成输入的数，把 $w$ 写成教学权重。rank $r$ 把一个构造输入标量乘一个教学权重标量，得到 $p_r$。第 1–4 相依次显示 $1,4,9,16$，第 5 相加成 $30$。
- 第 6 相显示 latent 链；手机上，MLA panel 替换 TP panel。DeepSeek-V2 每 token 产生一个 latent K/V 向量，也就是压缩的 attention 历史。query heads 是读取这段历史的 attention 部分，它们共用这份向量。链条是 `token A → 一个 latent K/V → 四个 rank 副本`，只指这条固定的按 head 分片 TP 路径。
- 第 7–10 相把 A、B、C、D 复制到四张 GPU。蓝格是一个请求在全模型的构造 KV 总量，不是单 token latent 向量的大小。桌面每格写 `1 GB`。手机进入复制相时，把前面的 panel 换成请求 × rank 矩阵，并保留求和行、latent 链和同一行 1 GB 说明。末相是 16 GB 实际 KV，只装着 4 GB 不同历史。

### 公式与符号

$$p_r=x_rw_r,\qquad y=\sum_{r=0}^{3}p_r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | 一个 TP rank | 本例四个 rank |
| $x_r$ | 切分输入特征后 rank $r$ 持有的输入标量 | 构造的 $x=[1,2,3,4]$ |
| $w_r$ | rank $r$ 持有的教学权重标量 | 构造的 $w=[1,2,3,4]$，不是真实模型权重 |
| $p_r$ | rank $r$ 产生的激活部分积 | $x_rw_r$ |
| $y$ | 四个激活部分积求和后的标量输出 | $\sum_rp_r$ |

$$M_{physical}=R\times K\times G$$

$$M_{unique}=R\times K$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 不同请求的数量 | 构造的 A–D 四个请求 |
| $K$ | 一个请求在全模型的 KV 字节数 | 本例构造为 1 GB |
| $G$ | 每个请求的实际副本数 | 固定例中的四个 rank |
| $M_{physical}$ | 所有 GPU 加起来的 KV 占用 | $R\times K\times G$ |
| $M_{unique}$ | 每个请求只算一次的 KV 占用 | $R\times K$ |

### 代入图上的数

$$p_0=1\times1=1,\qquad p_1=2\times2=4$$

$$p_2=3\times3=9,\qquad p_3=4\times4=16$$

$$y=1+4+9+16=30$$

$$M_{physical}=4\times1\ \mathrm{GB}\times4=16\ \mathrm{GB}$$

$$M_{unique}=4\times1\ \mathrm{GB}=4\ \mathrm{GB}$$

复制动画每相增加 4 GB 实际 KV，依次是 4、8、12、16 GB。row-cut 算例相加的是激活，不是权重。

### 图外实现

`RowParallelLinear` 切开输入维度，可以对输出部分积做 all-reduce；`ColumnParallelLinear` 改为切开输出维度（`layers/linear.py:252-389,1001-1146`）。固定的 attention 模块中，`q_b_proj` 和 `kv_b_proj` 用 column parallelism，`o_proj` 用 row parallelism。不是所有 TP 子层都做同一种归约。

MLA 的 `kv_a_proj_with_mqa` 产生 `latent_cache`，forward 把同一份 latent 作为 K、V 输入（`deepseek_v2.py:502-515`）。按 head 分片时 `num_local_heads = num_heads // tp_size`，attention cache 则设置 `num_kv_heads=1`（`:325-465`）。DeepSeek-V2 的公式从共享压缩 latent $\mathbf{c}_t^{KV}$ 生成各 head 的 key 和 value。四份副本的账只属于这个实现，不表示每种 MLA 或 TP 配置都必须复制 KV。

不在本步深入展开：latent 的具体宽度、RoPE、up-projection 折叠、权重字节、临时缓冲区和耗时。

### 接下来

第 2 步给每张 GPU 分配一个不同请求，并删除这个请求在另外三卡上的副本。

来源：[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html)，`course-material/ch/part3/第4章_横向扩展.md:19-80`；[DeepSeek-V2 Technical Report §2.1.2](https://arxiv.org/html/2405.04434v5#S2.SS1.SSS2) 公式 9–11；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:26-58`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/layers/linear.py:252-389,641-700,1001-1146` 和 `python/sglang/srt/models/deepseek_v2.py:325-465,502-515`。

## 第 2 步 · 不同请求，分给不同 GPU

**一句话。** DP attention 在本例给每张 GPU 分配一个请求，所以每卡只保留这个请求的 1 GB 历史。

### 图上是什么

- DP attention 表示每张 GPU 处理自己请求的 attention。rank 是 GPU worker 编号。同样四张 GPU 随后用 TP 做 MLP/MoE，也就是 attention 后的矩阵块及其 expert 路由形式。
- 舞台把 decoder layer 解释为 attention 加后面的矩阵块，并在路径旁把激活解释为当前的数，把 all-gather 解释为每份本地激活都发到每卡，把本地 slice 解释为本卡自己的行。路径是 `本地 attention (DP) → 激活 all-gather → TP MLP/MoE → 本地 slice → 下一次本地 attention`。
- 桌面把每张卡的 TP 副本放在 DP 行上方；手机逐卡展示，让路径、caption 和控件留在同一屏。GPU $r$ 接到请求后，另外三行变成「删除」或暗叉，只有本地请求留蓝。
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

这是初版 PR1970 中 DP 数等于 TP 数的安排。controller 设置 `tp_rank = dp_rank`，所以四个 worker 仍是同样四张 GPU，不是十六张。decoder 的 DP 分支用 `all_gather` 收集激活，用 `self.mlp` 计算，再用 `[start_idx:end_idx]` 切回本地。本例的请求留在自己的 attention worker，不展开请求迁移、共享前缀和 attention 权重显存。

### 接下来

第 3 步沿用 1 GB 请求和每卡 4 GB 的 KV 预算比较请求容量，不据此推断吞吐。

来源：[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html)，`course-material/ch/part3/第4章_横向扩展.md:52-72`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:58-95,139-192`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/data_parallel_controller.py:81-110,149-168` 和 `python/sglang/srt/models/deepseek_v2.py:650-678`。

## 第 3 步 · 能装更多请求，不代表更快

**一句话。** 每张 GPU 只保存本地 KV 后，一卡能装四个本地请求，但这笔容量账不说明吞吐量。

### 图上是什么

- decoder 地图在容量账之前保持可见。KV 留在本地 attention owner，当前激活仍要跨卡经过 `激活 all-gather → TP MLP/MoE → 本地 slice → 下一次本地 attention`。
- 桌面的两个 panel 用同一条 4 GB 轨道表示一卡的 KV 预算。TP 用满 4 GB。DP 从第 2 步每卡一个本地请求的 1 GB 开始。手机用一个紧凑 panel 展示同一条 TP 轨道和四条 DP 轨道。
- TP panel 在每卡都保存 A、B、C、D，所以整个服务只有四个不同请求。每相给每张 GPU 增加一个不同本地请求。每卡 KV 从 1 增至 4 GB，服务请求数依次是 4、8、12、16。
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

这是请求等长、分配均匀的 KV 容量账。删掉 KV 副本并不会删掉 decoder 地图中的激活交换，本步没有测量交换的字节或时间。attention 权重副本、临时缓冲区、请求长度差异和计算也会改变容量或时间。若基线本来就分片 KV 而非复制，也不能删除四倍副本。吞吐可能更低、不变、更高，甚至恰好是 4 倍；本步没有测量，不能区分这些结果。

### 接下来

第 4 步构造一个混合批次，数出 prefill、decode 与空闲 worker 各自贡献的激活行数。

来源：[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html)，`course-material/ch/part3/第4章_横向扩展.md:74-88`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:14-16,52,73-95`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/models/deepseek_v2.py:668-676`。

## 第 4 步 · 各卡批次不同，激活行数也不同

**一句话。** 四个 worker 分别贡献 3、1、0、2 行激活，因为 prefill 数 prompt 位置，decode 数请求，空闲没有本地请求。

### 图上是什么

- 这是独立于第 1–3 步的新构造例。舞台写明归属：E→rank 0，F→rank 1，G+H→rank 3，rank 2 空闲。rank 是 GPU worker 编号，同样四张 GPU 兼做 DP attention 和 TP MLP/MoE。
- decoder 地图先于激活行数。本步高亮本地 attention 和 TP MLP/MoE 之间的 `激活 all-gather`，本地 slice 再交回下一次本地 attention。
- 一行激活保存一个 token 位置当前的数。历史 KV 仍留在请求的 attention worker 上。桌面用蓝色小格逐行表示激活；手机逐卡显示同一行数，KV 工作写成文字。
- 动画依次出现 prefill E、decode F、空闲和 decode G+H。prefill E 写入三份新历史，每个 decode 请求追加一份。空闲卡有 0 行，没有本地 KV 工作，但它的 0 仍属于共享计数列表。每相把一个 rank 的计数写进四份列表，包括 rank 2 的 0。完整列表为 `global_num_tokens = [3,1,0,2]`，合计六行。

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

这是初版 scheduler 的非投机 decode 计数规则，不是实际时间安排，也不代表所有后续配置。decoder 地图预览第 5–6 步展开的激活 all-gather 和 TP 工作，本步只讲 scheduler 的计数 all-gather，不展开激活补格，也不对全空轮次作结论。

### 接下来

第 5 步沿用同一计数，把四份本地张量补格后收集到四个 12 行缓冲区，再按 rank 顺序留下六个有效行。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:196-257`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/managers/scheduler.py:405-443`、`python/sglang/srt/managers/data_parallel_controller.py:149-168` 和 `python/sglang/srt/models/deepseek_v2.py:668-676`。

## 第 5 步 · 先补格，再收集，最后去掉补格

**一句话。** 每份本地张量补到 3 行，四张 GPU 都收到这些张量，再按 rank 顺序留下六个有效行。

### 图上是什么

- 本地卡沿用第 4 步的 `[3,1,0,2]`。`max(3,1,0,2)=3`，所以每份张量需要 3 格，补格数分别是 0、2、3、1。
- 蓝格是真激活行，灰格是补格。hidden size 为 2，每个 BF16 数占 2 字节，所以一行占 4 字节。
- 补格后的每相点名一个 sender，并在每张 GPU 的 `gathered_buffer` 里填入它的 3 格。rank 2 贡献三格补格。
- 每个缓冲区有 12 行。去掉补格后按 rank 顺序留下 `E1,E2,E3,F,G,H`，缓冲区则是六行真数据和六行补格。

### 公式与符号

$$L=\max_r n_r,\qquad B_{buffer}=L\times G\times H\times b,\qquad B_{valid}=N\times H\times b$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n_r$ | rank $r$ 的有效行数 | 第 4 步的 3、1、0、2 |
| $L$ | 每份本地张量补格后的行数 | $\max(3,1,0,2)=3$ |
| $G$ | GPU 数和补格张量份数 | 四 |
| $H$ | 每行激活包含的数的个数 | 构造 hidden size 为 2 |
| $b$ | 每个 BF16 数的字节数 | 2 字节 |
| $N$ | 整批有效行数 | $3+1+0+2=6$ |
| $B_{buffer}$ | 每张 GPU 的补格缓冲区字节数 | $L\times G\times H\times b$ |
| $B_{valid}$ | 去掉补格后的字节数 | $N\times H\times b$ |

### 代入图上的数

$$B_{buffer}=3\times4\times2\times2\ \mathrm B=48\ \mathrm B$$

$$B_{valid}=6\times2\times2\ \mathrm B=24\ \mathrm B$$

补格共有 $3\times4-6=6$ 行。有效顺序是 rank 0 的 E1–E3、rank 1 的 F 和 rank 3 的 G,H；rank 2 没有有效行。

### 范围

这些是张量和缓冲区大小，不是网络流量或耗时实测。计数列表有四项，包括空闲卡的 0，所以 `max` 有值。全零列表会得到 `max=0`，其执行路径不在本例展开。

### 接下来

第 6 步先把六个有效行映射到真实 dense FFN 的矩阵分片，再用教学标量核对同样的归约、切片顺序，包括 rank 2 的空切片。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:259-355`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/model_executor/forward_batch_info.py:218-235`、`python/sglang/srt/models/deepseek_v2.py:535-563`。

## 第 6 步 · 真实 FFN 部分积，教学归约，再切回本地

**一句话。** dense FFN 的 row-parallel `down_proj` 让每卡产生一个 6 行激活部分矩阵，all-reduce 把这些输出相加，再由各卡留下自己的切片。

### 图上是什么

- 真实 dense FFN 图从 column-parallel `gate_up_proj` 开始，台上解释为第一个 FFN 矩阵。每卡得到不同的中间切片，所以这个投影不做跨卡求和。经过本地逐值变换后得到激活切片 $X_r[6,h/4]$。台上把 $h$ 定义为本形状图的矩阵全宽，把 $P_r$ 定义为 6 行激活部分矩阵。
- row-parallel `down_proj` 是最后一个 FFN 矩阵，$W_r$ 是本卡的权重分片。它计算 $X_r[6,h/4]\times W_r[h/4,h]\rightarrow P_r[6,h]$。每个 $P_r$ 都是一卡算出的 6 行激活输出。四个可见小格把 $P_0$–$P_3$ 与四个教学部分积一一对应。
- all-reduce 计算 $Y=P_0+P_1+P_2+P_3$，每卡都收到求和后的激活输出；权重本身没有相加。
- 教学图只类比同样的「先归约、再切片」顺序，不是真实 FFN 权重矩阵。每个教学 $p_r=(r+1)x$ 代表一个真实 $P_r$。输入从 `x=[1,2,3,4,5,6]` 开始，对应第 5 步的 `E1,E2,E3,F,G,H`，归约得到 `y=10x`。
- 台上写明 `起点 = 前面行数之和`、`终点 = 起点 + 本地行数`。本地切片为 `[0,3)`、`[3,4)`、`[4,4)`、`[4,6)`，内容分别是 `[10,20,30]`、`[40]`、`[]`、`[50,60]`。rank 2 没有输出行，仍参加归约。下一个 decoder layer 读取各卡的本地切片，历史 KV 留在各自 owner。

### 公式与符号

$$X_r[6,h/4]\times W_r[h/4,h]\rightarrow P_r[6,h]$$

$$Y=\sum_{r=0}^{3}P_r=P_0+P_1+P_2+P_3$$

$$p_{r,j}=w_r x_j,\qquad y_j=\sum_{r=0}^{3}p_{r,j}=\left(\sum_{r=0}^{3}w_r\right)x_j$$

$$s_r=\sum_{k<r}n_k,\qquad e_r=s_r+n_r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $X_r$ | rank $r$ 经过 `gate_up_proj` 和 `act_fn` 后的本地激活切片 | 6 行、$h/4$ 列 |
| $W_r$ | rank $r$ 的 row-parallel `down_proj` 权重分片 | $h/4$ 行、$h$ 列 |
| $P_r$ | rank $r$ 的 6 行激活部分矩阵 | $X_rW_r$ |
| $Y$ | 每卡收到的归约激活输出 | $\sum_rP_r$ |
| $h$ | 台上形状图的矩阵全宽 | 台上定义 |
| $x_j$ | 第 $j$ 个有效行的教学标量 | 1、2、3、4、5、6 |
| $w_r$ | rank $r$ 的教学标量分片 | 1、2、3、4 |
| $p_{r,j}$ | $P_r$ 中一个元素的教学类比 | $w_r x_j$ |
| $y_j$ | 第 $j$ 行的教学归约输出 | 四份教学部分积之和 |
| $n_r$ | rank $r$ 拥有的有效行数 | 第 4 步的 3、1、0、2 |
| $s_r,e_r$ | 本地切片的起止索引 | 前缀和与 $s_r+n_r$ |

### 代入图上的数

矩阵形状让每卡都保留六个有效行。四个宽 $h/4$ 的输入切片产生四个 $[6,h]$ 激活部分矩阵，求和后的形状仍是 $[6,h]$。权重本身没有相加。

$$y_j=(1+2+3+4)x_j=10x_j$$

| rank | 起点计算 | 切片 | 数值 | 行数 |
|---:|---|---|---|---:|
| 0 | $0=0$ | $[0,3)$ | 10、20、30 | 3 |
| 1 | $3=3$ | $[3,4)$ | 40 | 1 |
| 2 | $3+1=4$ | $[4,4)$ | 空 | 0 |
| 3 | $3+1+0=4$ | $[4,6)$ | 50、60 | 2 |

六个输出先产生，再做本地切片。rank 2 的起止索引相等，所以区间为空，不是缺少归约。

### 范围

台上用同一个 $h$ 表示两个矩阵全宽，突出怎样分片。固定的 dense MLP 把 down 投影的完整输入宽度叫 `intermediate_size`，输出宽度叫 `hidden_size`，两者可以不同。它的 `act_fn` 是 `SiluAndMul`；台上只写「本地逐值变换」，不写这个代码名。教学标量只检查数据怎样移动，不代表真实 FFN 的权重、形状或耗时。固定的 MoE 也归约激活输出，但 expert 内部不展开。初版随后在本地切片，不做第二次 scatter 集合通信。历史 KV 迁移不展开。

### 接下来

第 7 步把省下的 12 GB KV 与仍存在的 attention 权重副本、补格缓冲区和归约依赖放在一起，收尾时不推断加速比。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:73-95,320-355`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/models/deepseek_v2.py:57-88,91-158,668-674`、`python/sglang/srt/layers/linear.py:252-389,1001-1146`。

## 第 7 步 · KV 收益与代价

**一句话。** 本例 DP attention 删除 12 GB 重复 KV，但增加 attention 权重副本，并新增两种 all-gather 和每卡六行补格。

### 图上是什么

- 台上保留同样四张 GPU 和权重白话：分片是一块权重，完整副本是整个权重矩阵。
- 两条 KV 柱共用 16 GB 刻度。DP 从 16 GB 降到 4 GB，得到 `16 − 4 = 省下 12 GB`。
- 投影表逐项对照 TP 与 DP，并写清每个投影产出什么。`q_a+kv_a · 输入` 保持 `完整副本 → 完整副本`；`q_b/q_proj · query` 和 `kv_b · 键和值` 从 `分片 → 完整副本`；`o_proj · 输出` 从 `分片 + 归约 → 完整 · 不归约`。
- 机制表把计数 all-gather 从 `无 → 有`，激活 all-gather 从 `无 → 有`，每卡补格从 `0 → 6 行 · 24 B`。FFN 归约保持 `有 · 4/4 → 有 · 4/4`，因为 FFN 权重仍按 TP 分片。
- 收尾问题固定本地行数 `[6,1,1,0]` 和每卡收集到的 24 行，问其中多少行是补格。第 28 章第 1 步回答这个计数。

### 公式与符号

$$\Delta M=M_{tp}-M_{dp}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\Delta M$ | DP attention 删除的实际 KV | 台上两条 KV 柱 |
| $M_{tp}$ | 重复保存 KV 的 TP 构造例总量 | 第 1 步：16 GB |
| $M_{dp}$ | 请求分给本地 owner 后的 KV 总量 | 第 2 步：4 GB |

### 代入图上的数

$$\Delta M=16\ \mathrm{GB}-4\ \mathrm{GB}=12\ \mathrm{GB}$$

台上投影名使用缩写。有 `q_lora_rank` 时，`q_a_proj` 先压缩用于 query 的隐藏输入；`kv_a_proj_with_mqa` 产生共享的 latent K/V 输入。随后 `q_b_proj` 从压缩后的 query 输入产生每个 head 的 query。没有 `q_lora_rank` 时，`q_proj` 直接产生 query，所以这两个名字是两种配置中的替代项，不是同一配置里的两个投影。`kv_b_proj` 保存每个 head 的 key 和 value 投影权重。`o_proj` 把 attention 输出映射回这一层的隐藏宽度。

下表给出固定实现中的完整名字和机制变化。

| 投影或机制 | TP attention | DP attention |
|---|---|---|
| `q_a_proj`（有 `q_lora_rank` 时） | `ReplicatedLinear` | `ReplicatedLinear` |
| `kv_a_proj_with_mqa` | `ReplicatedLinear` | `ReplicatedLinear` |
| `q_b_proj`；没有 `q_lora_rank` 时为 `q_proj` | `ColumnParallelLinear` | `ReplicatedLinear` |
| `kv_b_proj` | `ColumnParallelLinear` | `ReplicatedLinear` |
| `o_proj` | `RowParallelLinear`；输出归约 **有** | `ReplicatedLinear`；输出归约 **无** |
| 计数 all-gather | **无** | **有** |
| 激活 all-gather | **无** | **有** |
| 每卡补格行数 | **0** | **6** |
| FFN 归约 | **有**，等四个部分结果 | **有**，等四个部分结果 |

### 图外验算

第 5 步把每行 BF16 激活构造成 $2\times2=4$ 字节。因此 DP 的六行补格占每卡 $6\times4=24$ 字节，与末行表格一致。这是缓冲区大小，不是网络流量实测。

### 范围

不能笼统说两种模式都使用 `ReplicatedLinear`。`q_a_proj` 和 `kv_a_proj_with_mqa` 在两种模式中都复制；`q_b_proj` 或 `q_proj`、`kv_b_proj` 和 `o_proj` 只在 DP attention 分支复制。TP 分支对前两者使用 `ColumnParallelLinear`，对 `o_proj` 使用 `RowParallelLinear`。权重字节、网络流量、耗时、集合通信时长和吞吐量均未实测。

### 接下来

收尾问题问：本地行数为 `[6,1,1,0]`、每卡收集 24 行时，有多少行是补格？第 28 章第 1 步回答 `24 − 8 = 16`，随后跟随 A、B、C 经过 round-robin 分配，并比较另一批均匀请求。

来源：[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §§3.2、3.3、6；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dp-attention/readme.md:73-95,275-355`；`sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4` 的 `python/sglang/srt/models/deepseek_v2.py:325-442,535-563,668-674`、`python/sglang/srt/managers/scheduler.py:405-443`。
