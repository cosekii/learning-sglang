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
