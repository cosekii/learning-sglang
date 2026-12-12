## 第 1 步 · 三个 checkpoint 张量需要一个 fused 参数槽

> **一句话：** 这一层的 Q、K、V 在 bf16 下共占 12 MiB，因此 fused `qkv_proj` 参数需要恰好装下同样的值。

### 图上是什么

- Checkpoint 面板点名一个 Llama attention 层，并把 TP1 解释为不拆到多张 GPU。面板依次揭示 Q、K、V。每张卡写出张量名、`[输出行 × 输入列]`、值的数量和 bf16 字节数。
- Q 的形状是 `[2048 × 2048]`，占 8 MiB；K 和 V 都是 `[512 × 2048]`，各占 2 MiB。蓝、橙、红只区分三个张量，还不表示它们进入哪些行。末相另给出 `Q = 4 × K = 4 × V`，同时比较值数和字节数。
- 模型面板先显示未知参数槽，随后写出 `qkv_proj.weight`，推出 `2048 + 512 + 512 = 3072` 个输出行，形状为 `[3072 × 2048]`。
- 中性的末相账目把 12 MiB 存储量与 12 MiB fused 参数槽容量对齐。问题「Q、K、V 分别进入哪些行？」仍未回答，本步没有复制数值。

### 公式与符号

$$N_i=r_i\times c,\qquad B=b\sum_{i\in\{q,k,v\}}N_i$$

$$r_{qkv}=r_q+r_k+r_v$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | Q、K、V 中的一个 | 三张 checkpoint 卡 |
| $r_i$ | 张量 $i$ 的输出行数 | 来源形状：2048、512、512 |
| $c$ | 输入列数，2048 | 同一个 Llama attention 层 |
| $N_i$ | 张量 $i$ 存储的值数 | $r_i\times c$ |
| $b$ | 每个 bf16 值的字节数，2 | 来源模型的加载 dtype |
| $B$ | 三个张量的总字节数 | 三个张量求和 |
| $r_{qkv}$ | fused 参数所需的输出行数 | $r_q+r_k+r_v$ |

### 代入图上的数

- Q：$N_q=2048\times2048=4{,}194{,}304$ 个值；$4{,}194{,}304\times2=8{,}388{,}608\ \text{B}=8\ \text{MiB}$。
- K 和 V：$N_k=N_v=512\times2048=1{,}048{,}576$ 个值；各占 $2{,}097{,}152\ \text{B}=2\ \text{MiB}$。
- 三者合计：$B=(4{,}194{,}304+1{,}048{,}576+1{,}048{,}576)\times2=12{,}582{,}912\ \text{B}=12\ \text{MiB}$。
- Fused 形状：$r_{qkv}=2048+512+512=3072$，所以 $3072\times2048=6{,}291{,}456$ 个值，与 checkpoint 总数一致。

### 实现边界

来源文章在 `sglang/how-model-is-loaded/readme.md:21-29` 打印三个线性层及其输入、输出大小。SGLang 在 `python/sglang/srt/models/llama.py:168-222` 构造一个 `QKVParallelLinear` 作为 `qkv_proj`。形状与字节数由本章计算；来源没有报告这个例子的加载耗时。

本步只讲 TP1、未量化的一层，不展开模型其余部分、名称映射、实际行复制、TP 切分、量化重打包或其他 checkpoint 格式。

### 接下来

第 2 步使用 `stacked_params_mapping`，把每个 checkpoint 名称改成 fused 参数名，并附上正确的 shard ID。
