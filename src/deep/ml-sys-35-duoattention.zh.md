## 第 1 步 · token 64 倍，分数对 4,096 倍

**一句话。** 一个全注意力 prompt 从 2k 增至 128k 时，分数对数量增至 4,096 倍。

### 图上是什么

- 每幅面板表示一个 attention head。蓝色轴表示 token 数，橙色面积表示 query-key 分数对。一次 query-key 比较就是一个分数对。
- 两张橙色网格中，每 1k token 使用相同的 SVG 单位，所以边长比为 64:1，面积比为 4,096:1。2k 的小正方形用描边保持可见，不使用人为最小宽度。
- 动画先显示 token 长度，再加入第二条 token 轴和空网格，随后填满网格并给出精确总数，最后出现问题。动画时长不表示计算耗时。

### 公式与符号

$$P(n)=n\times n=n^2$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 一个 prompt 的 token 数 | 来源例中的 2k 或 128k |
| $k$ | 精确数值使用的计数约定 | $1{,}024$ 个 token |
| $P(n)$ | 完整网格中的 query-key 分数对数量 | 完整 $n\times n$ 模型，不是因果 mask 三角形 |

### 代入图上的数

$$n_{short}=2\times1{,}024=2{,}048,\qquad n_{long}=128\times1{,}024=131{,}072$$
$$P(2{,}048)=2{,}048^2=4{,}194{,}304$$
$$P(131{,}072)=131{,}072^2=17{,}179{,}869{,}184$$
$$\frac{131{,}072}{2{,}048}=64,\qquad \frac{P(131{,}072)}{P(2{,}048)}=\frac{17{,}179{,}869{,}184}{4{,}194{,}304}=64^2=4{,}096$$

这里只比较分数对数量，不推断整模型 FLOP、耗时、显存或收益。

### 接下来

这是当前最后一步。后续第 2 步将比较不同 attention head 读取的内容；该步尚未写入本章。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/light-duoattention/light-duoattention.md:7`。Retrieval heads、streaming heads、sink token、recent window、KV 裁剪和 chunked prefill 不在开场步展开。
