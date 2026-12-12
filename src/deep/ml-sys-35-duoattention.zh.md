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

第 4 步把同样的 9 个位置分成三个 query chunk，应用因果 streaming mask，并在每个完整块结束后裁剪 cache。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/light-duoattention/light-duoattention.md:11,27,57-67`。来源把 attention sink 描述为持续获得注意力的开头 token，streaming cache 同时保留 sink 和 recent token。图上的 7→8 变化是第 2 步的构造续例。

## 第 4 步 · 计算三个 chunk，再逐块裁剪 cache

**一句话。** 一个 streaming head 依次处理三个 query chunk，遮住 10 个过去的分数对，最后保留 5 个逻辑 KV 位置。

### 图上是什么

- 图中只有一个 streaming head，不代表整个模型。构造 prompt 含位置 0 到 8，每块处理 3 个 query。`position_ids` 给出 query 的绝对位置，所以新块的局部第 0 行不会把 recent window 重新从 0 算起。
- 网格纵轴是 query，横轴是 key。Query 不读未来 key。蓝格同时被全因果注意力和这里的 streaming mask 保留；灰格是全因果注意力能读、这里遮住的过去分数对。空心格等待所属 chunk，斜线格是未来分数对。桌面显示全部 9 个 query 行；手机显示出现全部 10 个遮住分数对的 q5 到 q8，各块计数仍保留在卡片上。
- 每张 chunk 卡标明 query 位置、保留数与全因果数，以及块中或块后的逻辑 cache。桌面写出 `position_ids`，手机用范围表示同一组位置。橙格是所写时刻的缓存位置。
- 裁剪发生在整个 chunk 算完后，不在块内 query 之间。Q5 虽然遮住位置 2，q3、q4 仍需要它；q6、q7 也仍需要位置 4、5。
- 第一块后的 cache 只有 3 格，因为 sink 与 recent 重叠。后两块各有 5 格。桌面末相网格给出 `45 个因果对 = 保留 35 + 遮住 10`；手机写 `q0–4:15+q5–8:20=35 · 45−35=10`，明确总数也包括未画出的前 5 行。末相保留各块和 cache 的证据，再问 token 9 decode 时会发生什么。

### 公式与符号

$$A_q=\{k\mid k\le q\ \text{且}\ (k\in S\ \text{或}\ q-r+1\le k\le q)\}$$
$$C_j=S\cup R_{q_j},\qquad R_q=\{q-r+1,\ldots,q\}$$
$$F=\sum_{q=0}^{8}(q+1),\qquad A=\sum_{q=0}^{8}|A_q|,\qquad M=F-A$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $q$ | Query 的绝对位置 | Chunk 卡上的 `position_ids` |
| $k$ | 候选 key 位置 | 网格横轴的 0 到 8 |
| $S$ | Sink 位置 | 第 2 步的 $\{0,1\}$ |
| $r$ | 包含当前 query 的 recent window 大小 | 第 2 步的 3 |
| $A_q$ | 因果 streaming mask 允许 query $q$ 读取的 key | `light-duoattention.md:71-77,91-105` |
| $R_q$ | Query 为 $q$ 时最近的 $r$ 个位置 | 第 3 步的滑动窗口 |
| $q_j$ | 第 $j$ 块的最后一个 query | 本例的 2、5、8 |
| $C_j$ | 第 $j$ 块全部 query 算完后的逻辑 cache | $S\cup R_{q_j}$；并集避免重复计算重叠位置 |
| $F$ | 全因果分数对数量 | 所有 $k\le q$ 格 |
| $A$ | 保留的分数对数量 | 蓝格 |
| $M$ | 遮住的过去分数对数量 | 灰格，$F-A$ |

### 代入图上的数

| Chunk | `position_ids` | 保留 / 全因果 | 块中 cache | 块后 cache | 块后裁掉 |
|---|---|---:|---|---|---|
| A | 0、1、2 | 6 / 6 | 0、1、2 | 0、1、2 | 无 |
| B | 3、4、5 | 14 / 15 | 0、1、2、3、4、5 | 0、1、3、4、5 | 2 |
| C | 6、7、8 | 15 / 24 | 0、1、3、4、5、6、7、8 | 0、1、6、7、8 | 3、4、5 |

逐 query 的完整代入如下：

| Query $q$ | 保留的 key $A_q$ | 保留数 | 遮住的过去 key |
|---|---|---:|---|
| 0 | 0 | 1 | 无 |
| 1 | 0、1 | 2 | 无 |
| 2 | 0、1、2 | 3 | 无 |
| 3 | 0、1、2、3 | 4 | 无 |
| 4 | 0、1、2、3、4 | 5 | 无 |
| 5 | 0、1、3、4、5 | 5 | 2 |
| 6 | 0、1、4、5、6 | 5 | 2、3 |
| 7 | 0、1、5、6、7 | 5 | 2、3、4 |
| 8 | 0、1、6、7、8 | 5 | 2、3、4、5 |

$$F=1+2+\cdots+9=\frac{9\times10}{2}=45$$
$$A=6+14+15=35,\qquad M=45-35=10$$

斜线未来区有 $9+8+\cdots+1=36$ 格，所以完整 $9\times9$ 网格验算为 $45+36=81$。10 个遮住的分数对不等于删除 10 个 token，4 个裁掉的位置也不等于 4 个遮住的分数对。

以 `position_ids` 为例，C 块的局部第 0 行是绝对 q6。它的 recent 集合是 $\{4,5,6\}$，不是 $\{0,1,2\}$。Sink 判断看 key 位置，query 位置决定因果边界和 recent 边界。

### 本步不展开

这些是按所述 mask 和块后裁剪规则得到的逻辑位置，不是物理 cache 地址、真实 kernel tile 读取次数、FLOP、耗时、字节数或整模型显存总量。Retrieval head 仍使用全注意力。本步不讲 head 类型训练、权重重排、kernel 工作区或性能结论。Learning SGLang 第 6 章第 6 步讲调度器的 chunk 边界；本步讲一个 head 内的 streaming mask 与 cache 集合。

### 接下来

第 5 步从最后的 streaming cache `{0,1,6,7,8}` 继续，decode token 9，把 Q、K、V 按 retrieval 和 streaming head 切片，再把两类输出拼接后送入输出投影。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/light-duoattention/light-duoattention.md:37,71-77,91-105,120-122`。来源给出 chunked prefill、因果的 sink 或 recent mask，以及绝对 `position_ids`。9 个位置、3 个 chunk、精确分数对计数和块后 cache 集合均为教学构造例。

## 第 5 步 · decode 拆分 Q、K、V，再拼接 head 输出

**一句话。** Token 9 让 retrieval 读取全部历史，让 streaming 读取 sink 和最近位置，再把两类 head 输出拼接后送入输出投影。

### 图上是什么

- 这是同一层从第 4 步继续的 decode 构造例。`decode token 9` 是在 9 位置 prompt 后再加 1 个 token。`head slice` 指一组 head 对应的 Q、K、V 列。两组不是两个单独的 head、两个模型，也不表示全部 head 各占一半。
- 桌面上，橙色填充表示已缓存 KV 格，蓝色描边表示 q9 读取的格子，灰色表示 token 9 后不读的格子。Streaming 的位置 6 被裁剪时变成灰色虚线格；其他灰格此前就不在 streaming cache 中。手机用文字面板改变同样的 cache、读取、裁剪和输出记录，不为未画出的对象配置颜色图例。
- 八相始终沿用同一份记录：更新前的 cache、Q/K/V 拆分、加入 K/V 9、q9 的两组读取集合、裁掉 streaming 位置 6、产生两类注意力输出、完成 concat 而 O projection 仍等待，最后进入 O projection。
- Retrieval 从位置 0–8 变为 0–9，读取全部 10 格。Streaming 从 `{0,1,6,7,8}` 变为 `{0,1,6,7,8,9}`，读取 `{0,1,7,8,9}`，随后丢掉位置 6，cache 回到 5 格。Q9 的最近 3 格是 `{7,8,9}`。
- `y_R` 和 `y_S` 是两类注意力输出。`concat` 把它们按 head 维度并排拼接。已有 O projection 把拼接结果变成 `layer output 9`。末相保留拆分、cache 变化、读取集合、输出和投影，不抛出新的章节问题。

### 公式与符号

$$C_R^-(9)=\{0,\ldots,8\},\qquad C_R(9)=C_R^-(9)\cup\{9\}$$
$$C_S^-(9)=\{0,1,6,7,8\},\qquad C_S^+(9)=C_S^-(9)\cup\{9\}$$
$$A_9=S\cup R_9,\qquad R_9=\{7,8,9\}$$
$$C_S(9)=A_9,\qquad P_9=C_S^+(9)\setminus C_S(9)$$
$$y=\operatorname{concat}_{\mathrm{head}}(y_R,y_S),\qquad z=W_Oy$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_R^-(9)$ | Token 9 前的 retrieval cache | 全部位置 0–8；第 4 步只裁剪 streaming 示例 |
| $C_R(9)$ | 加入 token 9 后的 retrieval cache | 全部位置 0–9 |
| $C_S^-(9)$ | Token 9 前的 streaming cache | 第 4 步最后的 `{0,1,6,7,8}` |
| $C_S^+(9)$ | 加入后、裁剪前的 streaming cache | 第 4 步的 cache 加位置 9 |
| $S$ | Sink 位置 | 第 2 步的 `{0,1}` |
| $R_9$ | Q9 最近 3 个位置 | 第 3 步滑动规则得到的 `{7,8,9}` |
| $A_9$ | Streaming q9 读取的位置 | $S\cup R_9$ |
| $C_S(9)$ | Token 9 后的 streaming cache | 本稳定状态例中的 $A_9$ |
| $P_9$ | Token 9 后裁掉的位置 | $C_S^+(9)\setminus C_S(9)$ |
| $y_R,y_S$ | Retrieval 和 streaming 的注意力输出 | 图上的两个输出标签 |
| $y$ | 按 head 维度拼接的输出 | 图上的 `concat` |
| $W_O$ | 已有输出投影权重 | 图上的 `O projection`；`light-duoattention.md:189-197` |
| $z$ | 本层对 token 9 的输出 | 图上的 `layer output 9` |

### 代入图上的数

| Head 组 | 之前 | 加入后 | q9 读取 | Token 9 之后 | 裁掉 |
|---|---|---|---|---|---|
| Retrieval | `0–8 · 9 格 KV` | `0–9 · 10 格 KV` | `0–9 · 10 个位置` | `0–9 · 10 格 KV` | 无 |
| Streaming | `{0,1,6,7,8} · 5 格 KV` | `{0,1,6,7,8,9} · 6 格 KV` | `{0,1,7,8,9} · 5 个位置` | `{0,1,7,8,9} · 5 格 KV` | `{6}` |

因此，retrieval 的位置数是 `9 → 10`，streaming 是 `5 → 6 → 5`。`drop position 6` 是只丢掉位置 6 这一格，不是丢掉 6 个 token。10 与 5 的对比不能证明整模型显存节省 50%：head 数、head 维度、K 和 V、其他层、权重与物理分配都不在这个例子里。

### 实现背景 · 不画到台上

部署前，实现会重排 Q、K、V 投影权重的输出行，让 retrieval 和 streaming head 各自形成连续分组。对 GQA，它用 `repeat_interleave` 把 KV head 分配扩展到 Q head，并按同一 head 顺序重排 O projection 的输入列（`light-duoattention.md:128-132,139-197`）。这项预处理避免这些切片和拼接使用 scatter/gather，但不会删除注意力、切片或 `torch.cat`，也不会在每个 decode token 上重新运行。

集成段落提到 `enable_duo_attn`，以及在 `FlashAttentionBackend.forward_extend` 中替换原生 prefill（`:124-126`）。这段没有证明当前 upstream 的默认值，也没有说明同一个 flag 的 decode 路径，所以本章不作这两种声明。

### 本步不展开

舞台不讲训练得到的 head 分配、retrieval head 的具体比例、物理 cache 布局、kernel 工作区、准确率或性能。Light-DuoAttention 面向 SM90，并在 H800 上验证；作者称它为实验项目，可能不适合生产（`:47-53`）。简单性能评估使用一张 H800、`sink_size=128` 和 `recent_token=256`（`:206-210`），与本章构造的 2 + 3 例子不同。这段文章没有给出足够的测量协议，不能据此声称生产环境提速。

### 接下来

本章到此结束。本层输出继续进入模型后续计算。读完五步，读者可以分清全注意力的分数对增长、retrieval 与 streaming 的读取集合、滑动的 sink + recent cache、chunked prefill 的块后裁剪，以及 decode 的拆分与拼接路径。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/light-duoattention/light-duoattention.md:35,47-53,124-132,139-197,206-210`。来源给出 decode 的两份 cache、Q/K/V head 切片、拼接、权重重排和集成边界。Token 9 与图上的 cache 集合都是教学构造值，不是服务器实测。
