## 第 1 步 · self-attention 看不到 encoder

> **一句话：** decoder 的 2 对 K/V 没有 encoder 位置，所以第二个 attention 读取器负责读取 3 个 encoder 状态。

### 图上是什么

- 这是一个构造的翻译例。`I`、`like`、`cats` 是三个 source 位置的标签。encoder 已经把它们算成三个输出状态，记作 `E0`、`E1`、`E2`。encoder 是读取 source 序列的部分，decoder 是写出目标序列的部分。
- decoder 前缀包含 `<start>` 和「我」。它的 self-attention 恰好有 2 对 K/V，每个前缀位置一对。self-attention 表示 Q、K、V 来自同一条序列，第 1 本 Ch. 2 已经讲过。这里的序列是 decoder 前缀，所以三个 encoder 状态不在其中。图上写成 `共有 encoder 位置 = 0`。
- 随后，第二个读取器的卡片出现在两块面板之间。它让 decoder 读取全部 3 个 encoder 状态。末相把两组读取对象分开：self-attention 读取 2 个 decoder 位置，第二个读取器读取 3 个 encoder 状态。本步还没有推出 encoder 的 K/V。
- 蓝色只标当前讲解的记录。末相和 reduced-motion 都保留三个 encoder 状态、两对 decoder K/V、零个共有位置和第二个读取器的路径。手机把同样的记录改成上下排列。

### 公式 + 符号表

$$D=\{d_{start},d_{\text{我}}\},\qquad E=\{e_{I},e_{like},e_{cats}\}$$

$$|D|=2,\qquad |E|=3,\qquad D\cap E=\varnothing$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $D$ | decoder 前缀里的位置身份集合 | `<start>` 和「我」卡片 |
| $d_{start},d_{\text{我}}$ | 两个 decoder 位置身份 | decoder 前缀 |
| $E$ | encoder 输入里的位置身份集合 | `I`、`like`、`cats` 卡片 |
| $e_{I},e_{like},e_{cats}$ | 三个 encoder 位置身份 | source 序列 |
| $D\cap E$ | 两个集合共有的位置身份；这里为空 | 共有位置计数 |
| $|\cdot|$ | 集合里的元素个数 | 数量 2 和 3 |

两个集合都只装位置身份，不装向量或 K/V。空交集说明哪些位置没有进入这个 self-attention 集合，不比较向量是否相等，也不衡量模型质量。

### 代入图上的数

| 记录 | 数量 | 谁使用 |
|---|---:|---|
| encoder 输出状态 | 3 | 第二个 attention 读取器 |
| decoder 前缀 K/V | 2 对 | decoder self-attention |
| 与该 self-attention 集合共有的 encoder 位置 | 0 | 在第二个读取器加入前没有消费者 |
| 第二个读取器读取的 encoder 状态 | 3 / 3 | decoder 后续计算 |

这些数量说明为什么要补一条读取路径，不是翻译模型的计时或实测结果。

### 出处与边界

独立的 encoder–decoder attention 子层来自 [Attention Is All You Need 的 §3.1、§3.2.3](https://arxiv.org/html/1706.03762v5#S3.SS1)。Q/K/V 的基本轮廓也见 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `transformers/attention/cross_attention_en.md:26-42`。词语、数量和 K/V 记录都是构造例。

**不在本步深入展开：**投影矩阵、多头、原始 Transformer 之外的 encoder–decoder 模型、翻译质量、复杂度和实测性能。本例没有运行 tokenizer、模型或 GPU。

### 接下来

第 2 步把这个读取器命名为 cross-attention，让当前 decoder 状态产生一个 Q，再从 encoder 状态得到三对 K/V，并给出本例后面使用的具体向量。

## 第 2 步 · Q 和 K/V 来自不同序列

> **一句话：** cross-attention 从当前 decoder 状态得到一个 Q，从 encoder 状态得到三对 K/V。

### 图上是什么

- cross-attention 就是第 1 步的第二个读取器。它读取另一条序列：decoder 提供 query，encoder 提供 key 和 value。
- 左卡从当前 decoder 状态产生 `Q = [√2, 0]`。这里只有一个 query，不是每个 encoder 位置各有一个。
- 三张 encoder 卡随后依次填入。`E0` 提供 `K0 = [-1, 0]` 和 `V0 = [0, 2]`；`E1` 提供 `K1 = [1, 0]` 和 `V1 = [2, 0]`；`E2` 提供 `K2 = [0, 1]` 和 `V2 = [-2, 0]`。
- 蓝色只标当前读取的来源。末相和 reduced-motion 保留 Q、全部三对 K/V 及来源关系。手机标题标明这是单头构造例，手机把同样的记录排成四张竖卡。

### 公式 + 符号表

$$q=W_Qd,\qquad k_j=W_Ke_j,\qquad v_j=W_Ve_j,\qquad j\in\{0,1,2\}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $d$ | 当前 decoder 状态 | 左卡 |
| $e_j$ | source 位置 $j$ 的 encoder 状态 | 第 1 步的 `E0`、`E1`、`E2` |
| $W_Q,W_K,W_V$ | 产生 Q、K、V 的投影矩阵 | 原始 Transformer 的 attention 层 |
| $q$ | 本构造例使用的一个 query | decoder 卡 |
| $k_j,v_j$ | source 位置 $j$ 的 key 和 value | 三张 encoder 卡 |
| $j$ | source 位置编号 | `I = 0`、`like = 1`、`cats = 2` |

图上展示投影后的向量，没有画出或训练投影矩阵。

### 代入图上的数

| 记录 | 向量 | 谁产生 | 第 3 步谁使用 |
|---|---|---|---|
| Q | $[\sqrt2,0]$ | 当前 decoder 状态 | 三次 query–key 点积 |
| K0、V0 | $[-1,0]$、$[0,2]$ | `I` 的状态 `E0` | 第一个分数和第一份 value 贡献 |
| K1、V1 | $[1,0]$、$[2,0]$ | `like` 的状态 `E1` | 第二个分数和第二份 value 贡献 |
| K2、V2 | $[0,1]$、$[-2,0]$ | `cats` 的状态 `E2` | 第三个分数和第三份 value 贡献 |

这些是构造的单头向量，不是 tokenizer 输出，也不是 T5 的实测值。

### 出处与边界

[Attention Is All You Need 的 §3.2.3](https://arxiv.org/html/1706.03762v5#S3.SS2.SSS3) 让 query 来自前一个 decoder 层，让 memory key 和 value 来自 encoder 输出。`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `transformers/attention/cross_attention_en.md:26-42` 也写出同样的 Q/K/V 来源分工。

**不在本步深入展开：**投影矩阵训练、多头、relative position bias、模型质量和实测性能。本例没有运行模型或 GPU。

### 接下来

第 3 步保留这个 Q 和三个 key，算出三个缩放后的分数，再把它们变成三个 softmax 权重。

## 第 3 步 · 缩放分数变成 softmax 权重

> **一句话：** 每个 query–key 点积先除以 √2，再由 softmax 变成三个总和为 1 的权重。

### 图上是什么

- 顶卡保留第 2 步的 `Q = [√2, 0]`。每个 key 也有 2 个数，所以 `d_k = 2`，每个点积都除以 `√2`。
- 三个 source 行依次算出 `score0 = -1`、`score1 = 1`、`score2 = 0`。每行都写出 `Q · Kj ÷ √2` 的完整代入，不只给一张结果卡。
- 每个 source 标题随后把分数和 softmax 分子连起来：`e^-1 = 0.3679`、`e^1 = 2.7183`、`e^0 = 1.0000`。这些代入在末相和 reduced-motion 都留在 K 向量旁边。
- 分母卡写出 `0.3679 + 2.7183 + 1.0000 = 4.0862`。三行各用自己的分子除以这个分母，得到 `w0 = 0.0900`、`w1 = 0.6652`、`w2 = 0.2447`。
- 蓝色只标当前计算。末相和 reduced-motion 保留全部三行分数与权重算式，并指出 `like` 的分数最大、权重约为三分之二。手机用紧凑竖排保留同样的记录。
- 未取整的权重总和为 1。图上三个四位小数相加是 `0.9999`，末相同时写出这两个总和，不把取整后的显示值当成精确值。

### 公式 + 符号表

$$s_j=\frac{q\cdot k_j}{\sqrt{d_k}},\qquad d_k=2$$

$$Z=\sum_{m=0}^{2}e^{s_m},\qquad w_j=\frac{e^{s_j}}{Z}$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $q$ | decoder 的 query $[\sqrt2,0]$ | 第 2 步 |
| $k_j$ | source 位置 $j$ 的 encoder key | 第 2 步 |
| $j$ | source 位置编号：0、1 或 2 | `I`、`like`、`cats` |
| $d_k$ | 每个 key 里的数的个数；这里是 2 | 两格 key 向量 |
| $s_j$ | source 位置 $j$ 的缩放分数 | 本步的 query–key 计算 |
| $e^{s_j}$ | 位置 $j$ 的正数 softmax 分子 | source 行的 `e^score = 数值` 代入 |
| $Z$ | 三个 softmax 分子的总和 | 分母卡 |
| $m$ | 求和时使用的位置编号 | source 位置 0、1、2 |
| $w_j$ | 位置 $j$ 分到的总权重比例 | 本步除以 $Z$ |

第 1 本 Ch. 2 Step 4 已讲过点积：逐项相乘，再全部相加。Ch. 2 Step 5 已讲过 softmax：把分数变成正数权重，且总和为 1。本步把这两步用在三个 encoder key 上。

key 向量变长时，点积可能变大，所以要用除法抵消这种增长。否则一个很大的分数可能让几乎全部权重落到一个 source 上。这里 `d_k = 2`，所以每个点积先除以 `√2`，再做 softmax。

### 代入图上的数

| source | 缩放分数的代入 | softmax 分子 | 权重 |
|---|---|---:|---:|
| `I`，$j=0$ | $s_0=(\sqrt2\times(-1)+0\times0)/\sqrt2=-1$ | $e^{-1}\approx0.3679$ | $w_0\approx0.3679/4.0862=0.0900$ |
| `like`，$j=1$ | $s_1=(\sqrt2\times1+0\times0)/\sqrt2=1$ | $e^1\approx2.7183$ | $w_1\approx2.7183/4.0862=0.6652$ |
| `cats`，$j=2$ | $s_2=(\sqrt2\times0+0\times1)/\sqrt2=0$ | $e^0=1.0000$ | $w_2\approx1.0000/4.0862=0.2447$ |

精确分母是 $e^{-1}+e^1+e^0\approx4.0861612696$，图上写成 `4.0862`。组件先算权重，再把显示值取整。三个权重分别保留四位小数后是 $0.0900+0.6652+0.2447=0.9999$，未取整的总和则恰好是 1。最大的权重 `0.6652` 接近 $2/3$。

### 出处与边界

[Attention Is All You Need 的 §3.2.1](https://arxiv.org/html/1706.03762v5#S3.SS2.SSS1) 把 scaled dot-product attention 定义为 $\operatorname{softmax}(QK^T/\sqrt{d_k})V$。`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `transformers/attention/cross_attention_en.md:26-42` 给出同一公式。本步只讲分数和权重，第 4 步再把权重乘到 V 上。

**不在本步深入展开：**多头、投影训练、数值稳定的 softmax 实现、翻译质量和实测性能。向量是构造的，本例没有运行模型或 GPU。

### 接下来

第 4 步保留这三个权重和第 2 步的三份 value，把每份 value 乘上对应权重，再把三份贡献相加。

## 第 4 步 · 加权 value 合成一个 decoder 输入

> **一句话：** 每份 encoder value 乘自己的 softmax 权重，再把三份贡献相加交给 decoder。

### 图上是什么

- 每个 source 行保留第 2 步的 value 和第 3 步的权重。权重现在显示 8 位小数，方便核对图上的乘法；组件仍用未取整的权重计算。
- 三行依次算出 `C0 ≈ [0, 0.1801]`、`C1 ≈ [1.3305, 0]`、`C2 ≈ [-0.4895, 0]`。每行都写出完整的「权重 × value」代入。
- 输出卡把向量相同位置的数相加。第一格是 `0 + 1.3305 + (-0.4895) = 0.8410`，第二格是 `0.1801 + 0 + 0 = 0.1801`。
- 得到的 `out = [0.8410, 0.1801]` 交给 decoder 后续计算。这是一个 cross-attention 输出向量，不是选出的词，也不代表翻译质量。
- 蓝色只标当前输入或计算。末相和 reduced-motion 保留全部 value、权重、贡献、输出算式和 decoder 消费者。手机用三行紧凑卡片保留同样的记录。

### 公式 + 符号表

$$c_j=w_jv_j,\qquad out=\sum_{j=0}^{2}c_j$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $j$ | source 位置编号：0、1 或 2 | `I`、`like`、`cats` |
| $w_j$ | source 位置 $j$ 的 softmax 权重 | 第 3 步 |
| $v_j$ | source 位置 $j$ 的两格 encoder value | 第 2 步 |
| $c_j$ | 两格贡献 $w_jv_j$ | 本步的 source 行 |
| $out$ | 交给 decoder 后续计算的 cross-attention 输出 | 三个 $c_j$ 向量相加 |

本例中，$w_j$ 是标量，$v_j$ 和 $c_j$ 都是两格向量。$out$ 与每份 $v_j$ 一样，也有两格。

### 代入图上的数

| source | 贡献的代入 | 图上贡献 |
|---|---|---:|
| `I`，$j=0$ | $c_0=0.09003057\times[0,2]$ | $[0,0.1801]$ |
| `like`，$j=1$ | $c_1=0.66524096\times[2,0]$ | $[1.3305,0]$ |
| `cats`，$j=2$ | $c_2=0.24472847\times[-2,0]$ | $[-0.4895,0]$ |

把图上三份贡献逐项相加：

$$out[0]=0+1.3305+(-0.4895)=0.8410$$

$$out[1]=0.1801+0+0=0.1801$$

这里的 8 位小数权重就是第 3 步的同一组权重，不是另一组权重。

### 图外推导 · 不画在图上

组件用未取整的值算出 $out\approx[0.8410249694,0.1800611463]$，图上显示为 `[0.8410, 0.1801]`。

### 出处与边界

[Attention Is All You Need 的 §3.2](https://arxiv.org/html/1706.03762v5#S3.SS2) 把 attention 输出定义为 value 的加权和，§3.2.1 写出完整的 $\operatorname{softmax}(QK^T/\sqrt{d_k})V$。`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `transformers/attention/cross_attention_en.md:26-42` 也给出同一公式，并说明合并 encoder value 交给 decoder。

**不在本步深入展开：**decoder 的输出投影、残差连接、后续 layer、多头、选词、翻译质量和实测性能。向量是构造的，本例没有运行模型或 GPU。

### 接下来

第 5 步在 encoder 状态不变时产生另一个 decoder query，对照复用 cross-attention K/V 与新增一对 decoder self-attention K/V。

## 第 5 步 · cross K/V 复用，self K/V 增长

> **一句话：** `use_cache=True` 且 encoder 不变时，下一个 query 复用 cross-attention K/V，decoder self-attention 新增一对 K/V。

### 图上是什么

- T5 是一种 encoder–decoder 模型。两块面板先有 2 对 decoder self-attention K/V 和 3 对 encoder cross-attention K/V。`use_cache=True` 会把它们保存给下一次 decoder 调用。
- 这个 T5 layer 先运行 self-attention，为构造的 token「喜欢」追加一对 K/V，self-attention 数量变成 `2 → 3`。
- 随后 cross-attention 收到 `Q′ = [0, √2]`。encoder 没有变化，长度也与保存长度相同，所以 cross-attention 读取保存的 K/V：`3 → 3`，新的 encoder K/V 计算次数为 `0`。
- 第 3 步使用原始 Transformer 的 `√d_k` 除数。T5 不把 query–key 点积除以 `√2`，所以原始分数是 `0, 0, √2`，softmax 后得到 `0.1636, 0.1636, 0.6728`。K/V 记录不变，新 query 改变了权重。
- 蓝色只标当前缓存事件。末相和 reduced-motion 保留 self 先追加、两个 query、全部三对 encoder K/V、长度相同的条件、零次新计算、原始分数、新权重和两个最终数量。手机用两块紧凑面板保留同样的记录。

### 公式 + 符号表

$$K'^{cross}=K^{cross},\qquad V'^{cross}=V^{cross}$$

$$K'^{self}=\operatorname{concat}(K^{self},k_{new}),\qquad V'^{self}=\operatorname{concat}(V^{self},v_{new})$$

$$q'=[0,\sqrt2],\qquad s'=(0,0,\sqrt2),\qquad w'\approx(0.1636,0.1636,0.6728)$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $K^{cross},V^{cross}$ | cross-attention 保存的三对 encoder key/value | 第 2 步 |
| $K'^{cross},V'^{cross}$ | 下一个 query 读取的同样三对 K/V | 本步复用卡 |
| $K^{self},V^{self}$ | `<start>` 和「我」的两对 decoder self-attention K/V | 第 1 步 |
| $k_{new},v_{new}$ | 「喜欢」的一对 self-attention K/V | 本步追加卡 |
| $K'^{self},V'^{self}$ | 拼接后的三对 decoder K/V | 本步 `2 → 3` 计数 |
| $\operatorname{concat}$ | 把新一对接在保存的 K/V 后面 | T5 的 `torch.cat` 路径 |
| $q'$ | 下一个 decoder query | 本步 query 卡 |
| $s'$ | $q'$ 与同样的 key 得到的三个未缩放原始分数 | 本步分数卡 |
| $w'$ | $s'$ 经 softmax 得到的三个权重 | 本步权重卡 |

cross-attention 的等式有两个前提：encoder 不变，而且 encoder 长度与保存长度相同。如果传入的 encoder 长度不同，T5 会重算 cross-attention K/V；本例不走那个分支。

### 代入图上的数

| 记录 | 下一个 query 前 | 下一个 query 后 | 谁使用 |
|---|---:|---:|---|
| cross-attention K/V | 3 对 | 3 对 | 下一个 decoder query |
| 复用路径的 encoder K/V 新计算 | — | 0 次 | 没有；直接读取保存的 K/V |
| decoder self-attention K/V | 2 对 | 3 对 | 后续 decoder self-attention |
| 第二个 query 的原始分数 | — | `0, 0, √2` | softmax |
| 第二个 query 的权重 | — | `0.1636, 0.1636, 0.6728` | 第二个 query 的 value 混合 |

未取整的第二组权重总和为 1。这些是构造的单头数值，不是 T5 的实测结果。

### 出处与边界

固定的 `huggingface/transformers@53fad641cfdb5105e2470bcf3ef17ea8e25cc300` 在 `src/transformers/models/t5/modeling_t5.py` 中实现了这条路径：

- 第 485–509 行对 self-attention 拼接过去和新的 K/V；当保存长度与 encoder 状态长度相同时，cross-attention 直接复用 `past_key_value`。
- 第 513–526 行直接计算 query 与 key 的点积，没有除以 `√d_k`；第 553–556 行再对这些原始分数做 softmax。因此，第 5 步不沿用第 3 步的 `0, 0, 1` 分数。
- 第 568 行在 `self.is_decoder and use_cache` 为真时返回当前 K/V。
- 第 673–683 行把保存的 tuple 拆成 self-attention 和 cross-attention 两部分；第 741 行再把当前的两部分接回去。

**不在本步深入展开：**多个 decoder layer、多头、变化的 encoder 输入、prefix tuning、缓存淘汰、复杂度、翻译质量和实测性能。本例没有运行模型或 GPU。

### 接下来

本步回答了全章的缓存问题，五步链到此闭合。当前 roster 没有下一章可以承接收尾问题，因此 Ch.50 保持 `ready:false`，不编造新的章间接棒。
