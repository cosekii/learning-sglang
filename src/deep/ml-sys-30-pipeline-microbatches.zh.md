## 第 1 步 · 两段流水线轮流工作

**一句话。** 一组请求一次只让一段工作，另一张 GPU 在等待。

### 图上是什么

- 模型有八层。GPU 0 持有 PP stage 0，即第 1–4 层；GPU 1 持有 PP stage 1，即第 5–8 层。每段保存自己层的权重和 KV。
- A 是一组请求。激活是层算完后、跨过边界交给下一段的输出。
- 时间片 1，stage 0 计算 A，stage 1 空闲。时间片 2，stage 1 计算 A，stage 0 空闲。动画重播这次交接。
- 最后数出两格计算、两格空闲，共四个 stage 格。蓝色表示计算，灰色表示空闲。

### 公式 + 符号表

$$C=P\times S,\qquad U=P,\qquad I=C-U$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $P$ | PP stage 数 | 两段：stage 0 和 stage 1 |
| $S$ | 一组请求穿过两段的时间片 | 本构造例为两片 |
| $C$ | 可用的 stage 格 | $P\times S=4$ |
| $U$ | 有效计算格 | 每段一格，所以 $P=2$ |
| $I$ | 空闲格 | $C-U=2$ |

### 代入图上的数

$$C=2\times2=4,\qquad U=2,\qquad I=4-2=2$$

这些数只描述这张图。教学假设每段计算都是一片，边界通信不占时间片。

### 说明

Pipeline parallelism（PP）把模型的连续几层划成 stage。PP stage 是同一个模型的一段，不同于 SGLang-Omni 的 runtime stage；后者可以是 thinker 或 talker 这样的处理部件。本章只有前向，不展开反向、训练日程、1F1B 或 virtual pipeline。

### 接下来

第 2 步让四组请求依次走完两段，不重叠计算，再数清整个基线的计算格和空闲格。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`，zero-to-sglang 第 3 部分第 4 章 §5.1–5.2，`course-material/ch/part3/第4章_横向扩展.md:132-148`。PP stage 与 Omni stage 的边界区别见 `src/components/viz/StagesSchedulers.svelte:24,165-227`。
