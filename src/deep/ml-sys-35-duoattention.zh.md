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

第 2 步用同一份 8 token 构造 prompt，比较 retrieval head 和 streaming head 各读哪些位置。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/light-duoattention/light-duoattention.md:7`。Retrieval heads、streaming heads、sink token、recent window、KV 裁剪和 chunked prefill 不在开场步展开。

## 第 2 步 · 一类 head 读 8 格，另一类读 5 格

**一句话。** 面对同一个 query 和 8 token prompt，retrieval head 读所有位置，streaming head 只读开头 2 个和最近 3 个。

### 图上是什么

- 两张面板都给出同一个 token 7 query 的 key 位置 0 到 7。每格是一个 key 位置，不是 tokenizer 生成的 token ID。
- Retrieval head 面板把它定义为读完整 prompt 的 head；streaming head 面板把它定义为只读开头和最近 token 的 head。
- 蓝格是 head 读取的位置，灰格是跳过的位置。两张面板使用同样的 8 个位置和格宽。
- 动画先填满 retrieval head 的 8 格，再把 streaming head 的 0、1、5、6、7 填蓝，留下 2、3、4 为灰格。随后出现计数和「为什么保留开头 2 个 token」的问题。

### 公式与符号

$$C_{\mathrm{retrieval}}=n$$
$$C_{\mathrm{stream}}=f+r$$
$$C_{\mathrm{skip}}=n-C_{\mathrm{stream}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 这个构造 prompt 的 key 位置数 | 构造的 8 个位置，编号 0 到 7 |
| $f$ | streaming head 读取的开头位置数 | 本构造例取 2 |
| $r$ | streaming head 读取的最近位置数 | 本构造例取 3 |
| $C_{\mathrm{retrieval}}$ | retrieval head 读取的位置数 | 全部 $n$ 个位置 |
| $C_{\mathrm{stream}}$ | streaming head 读取的位置数 | 开头 $f$ 个加最近 $r$ 个 |
| $C_{\mathrm{skip}}$ | streaming head 跳过的位置数 | 剩下的中间位置 |

### 代入图上的数

$$C_{\mathrm{retrieval}}=8$$
$$C_{\mathrm{stream}}=2+3=5$$
$$C_{\mathrm{skip}}=8-5=3$$

Retrieval head 读位置 0 到 7。Streaming head 读 0、1、5、6、7，跳过 2、3、4。这里只数上下文位置，不推断耗时、显存、速度或准确率。

### 本步不展开

来源通过训练确定真实 head 的类型。本步使用构造分配，不讲这项训练。Attention sink、recent window 的更新、KV 裁剪和 chunked prefill 留给后续步骤。

### 接下来

第 3 步保留 sink 0、1；token 8 到来后，recent window 从 5、6、7 滑到 6、7、8。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/light-duoattention/light-duoattention.md:27,35`。来源把 retrieval head 定义为读取完整上下文，把 streaming head 定义为读取 sink 和最近 token。图上的 8 个位置与 2 + 3 的拆分是教学构造例。

## 第 3 步 · sink 保留，recent window 向前滑

**一句话。** Streaming head 保留开头 sink 0、1；token 8 到来后，最近窗口丢掉最旧的 5，收进 8。

### 图上是什么

- 两张面板都接着第 2 步的同一个 streaming head，表示更新前后，不表示 retrieval head 和 streaming head 各占一半。
- 蓝格是 sink，橙格是 recent，灰格不保留。橙色虚线 8 表示窗口更新前的新到 token。
- 前图保留 sink 0、1 和 recent 5、6、7。第 1 相的后图先保留同一组位置，并标出新到 8；第 2 相把 recent 改成 6、7、8，5 变灰，sink 仍是蓝色。
- 第 3 相的前图显示 `2 sink + 3 recent = 保留 5`，后图显示 `5 离开 · 仍保留 5`，下方汇总同一次更新。第 4 相问 chunked prefill 怎样填入这 5 格。来源只说 retrieval head 占全部 head 的一小部分，这段没有给具体比例。

### 公式与符号

$$K_q=S\cup R_q$$
$$R_q=\{q-r+1,\ldots,q\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $q$ | 当前 query 的位置 | 构造续例中，前图为 7，后图为 8 |
| $S$ | 继续可读的 attention sink 位置 | 第 2 步的 $\{0,1\}$ |
| $r$ | recent window 的大小 | 第 2 步的 3 个位置 |
| $R_q$ | query 为 $q$ 时最近的 $r$ 个位置 | 图上的滑动窗口 |
| $K_q$ | query 为 $q$ 时 streaming head 保留的位置 | $S\cup R_q$ |

### 代入图上的数

$$R_7=\{5,6,7\}$$
$$R_8=\{6,7,8\}$$
$$K_7=\{0,1,5,6,7\}$$
$$K_8=\{0,1,6,7,8\}$$
$$|K_7|=|K_8|=2+3=5$$

Token 8 到来后，token 5 离开 recent window。两个 sink 加三格最近窗口，使保留数量仍是 5。这些是构造的上下文位置，不是实测注意力分数或性能结果。

### 本步不展开

这段来源没有给 retrieval head 的具体比例。本步不讲 sink 分数测量、head 类型训练、sink 和 recent 重叠的短 prompt、KV cache 布局或 chunked prefill 实现。

### 接下来

这是当前最后一步。后续第 4 步将展示 chunked prefill 怎样填入保留集合并裁剪 streaming head 的 KV；该步尚未写入本章。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/light-duoattention/light-duoattention.md:11,27,57-67`。来源把 attention sink 描述为持续获得注意力的开头 token，streaming cache 同时保留 sink 和 recent token。图上的 7→8 变化是第 2 步的构造续例。
