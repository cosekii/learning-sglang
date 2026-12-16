## 第 1 步 · 裁剪后的 token 计算量

**一句话。** 本次构造裁剪后，接下来 32 轮共处理 360,000 个 token，平均每轮 11,250 个。

### 图上是什么

- 前两行先解释术语，再出现成本公式。每个 token 都有 key 和 value 向量，合称 KV。Cache 保存先前计算的 K/V 对。Prefill 为没有有效缓存对的 token 计算 K/V。
- 构造时间线先有 24,000 个 system prompt 和工具指南 token，再追加 `3,000 × 120` 个 token，装满 384,000 的窗口，随后删除 96,000 个旧 token。Window 是 prompt 的 token 容量。
- 裁剪后留下 288,000 个 token：24,000 个不动，264,000 个左移。Re-prefill 是重新计算 KV，不是读取已经保存的副本。
- 左面板是本次裁剪前的 32 个追加轮，此时 prompt 还有空间。右面板是本次裁剪后的 32 轮。这里不是让已经装满的窗口在不裁剪的情况下再装 32 轮。
- 两幅面板用同一柱长表示相同 token 数。蓝色是 96,000 个新生成的 token，橙色是 264,000 个保留但位置移动的 token。

### 公式与符号

$$S=0.75W-P,\qquad T=Nn+S,\qquad \bar{T}=T/N,\qquad Q=\bar{T}/n$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W$ | Prompt 窗口 | 本构造例为 384,000 个 token |
| $P$ | 未移动的 system prompt 和工具指南前缀 | 本构造例为 24,000 个 token |
| $N$ | 一个周期的轮数 | 本构造例为 32 |
| $n$ | 每轮新增的 token 数 | 3,000 |
| $S$ | 保留但位置移动、需要新 KV 的 token 数 | $0.75W-P=264{,}000$ |
| $T$ | 下一周期送入 prefill 的 token 总数 | $Nn+S$ |
| $\bar{T}$ | 平均每轮 prefill 的 token 数 | $T/N$ |
| $Q$ | 平均成本相对之前追加轮的倍数 | $\bar{T}/n$ |

### 代入图上的数

$$S=384{,}000\times0.75-24{,}000=264{,}000$$
$$T=32\times3{,}000+264{,}000=360{,}000$$
$$\bar{T}=360{,}000/32=11{,}250,\qquad Q=11{,}250/3{,}000=3.75$$

之前的追加周期只 prefill $32\times3{,}000=96{,}000$ 个 token，平均每轮 3,000 个。这里只比较 token 数，不预测秒数，也不代表官方 harness 行为。

### 接下来

第 2 步说明普通追加轮为什么只需为 3,000 个新 token 做 prefill。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dots3-note/readme-en.md:129-139`。精确前缀、百分比和周期均为本章构造。

## 第 2 步 · 接上尾部，复用旧 KV

**一句话。** 裁剪前，每轮保留旧 prompt 的 KV，只为 3,000 个新尾部 token 做 prefill。

### 图上是什么

- 前几行重复术语定义：KV 是每个 token 的 key 和 value 向量，cache 保存 K/V 对，prefill 为没有有效缓存对的 token 计算 K/V。
- 构造窗口容纳 384,000 个 token，初始 24,000 个 token 是 system prompt 和工具指南。Prefix reuse 是直接读旧 KV，不再重算。
- 蓝色柱是已缓存的 prompt KV，窄橙色柱是 3,000 个新尾部 token。所有柱用同一长度表示相同 token 数。
- 第 1 轮从这个非零前缀开始。第 120 轮到达窗口，在新尾部之前已有 381,000 个 token 被缓存。
- 两轮都只 prefill 3,000 个 token，不是整个 prompt。

### 公式与符号

$$L_r=P+ra,\qquad W_r=a$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P$ | 已缓存的初始 prompt 前缀 | 本构造例为 24,000 个 token |
| $a$ | 每轮新增的 token 数 | 3,000 |
| $r$ | 追加的轮数 | 图上的 1 和 120 |
| $L_r$ | 第 $r$ 轮后的 prompt 总长度 | $P+ra$ |
| $W_r$ | 第 $r$ 轮新增的 prefill 工作 | 没有有效缓存对的尾部 $a$ |

### 代入图上的数

非零前缀检查中，$P>0$、$r=1$ 得到 $L_1=24{,}000+3{,}000=27{,}000$，不能只写 3,000 的尾部。不过 $W_1=3{,}000$，因为 24,000 个前缀 token 都已有有效缓存对。

第 120 轮，$L_{120}=24{,}000+120\times3{,}000=384{,}000$。这轮尾部之前，缓存已有 $L_{119}=381{,}000$ 个 token。再追加一轮会请求 387,000，超出窗口。

### 接下来

第 3 步删掉旧推理，保留满窗口的 75%，为后续 32 轮腾出空间。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dots3-note/readme-en.md:135-139`；Learning SGLang 第 8 章第 1–5 步的 prefix reuse。初始前缀和轮数为构造值。

## 第 3 步 · 保留 75%，腾出 32 轮空间

**一句话。** 这次构造裁剪删除 96,000 个旧 token，保留 288,000 个，恰好留出 32 轮空间。

### 图上是什么

- Window 是一个 prompt 最多能装的 token 数。裁剪前后的柱使用同一 token 比例。
- 裁剪前把满窗口分成 p0 处的 24,000 个未移动 token、p24,000 处的 96,000 个 `CUT_OLD` token，以及 p120,000 处的 264,000 个 `PREVIOUS_NEW` token。三段是 `[24,000 | 96,000 | 264,000]`。
- 同一块橙色 `PREVIOUS_NEW` 区域从裁剪前的 p120,000 移到裁剪后的 p24,000，淡色副本留在原位置方便对照。24,000 个前缀 token 不动，删除的 96,000 个位置在 p288,000 变成 `FREE`。`NEXT_NEW` 是以后可以使用这些空位的新 token。
- 算式同时推出保留数和周期长度：96,000 个空位除以每轮 3,000 个新 token，得到 32 轮。
- 75% 是精确的构造规则，不是 NL2repo 官方规则。官方配置保留近期消息和完整工具调用对，不是这个固定百分比。

### 公式与符号

$$R=rW,\qquad F=W-R,\qquad N=F/a$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W$ | Prompt 窗口 | 384,000 个 token |
| $r$ | 本次构造裁剪的保留比例 | 0.75 |
| $R$ | 保留的 token 数 | $rW=288{,}000$ |
| $F$ | 裁剪后的空位 | $W-R=96{,}000$ |
| $a$ | 每轮新增的 token 数 | 第 2 步的 3,000 |
| $N$ | 空位再次装满所需轮数 | $F/a=32$ |

### 代入图上的数

$$R=384{,}000\times0.75=288{,}000$$
$$F=384{,}000-288{,}000=96{,}000$$
$$N=96{,}000/3{,}000=32$$

删除的 96,000 个 token 和空出的 96,000 个位置是同一份容量在两个状态下的样子，不是两份不同预算。Position 标签给出各段起点：`CUT_OLD` 从 p24,000 开始，`PREVIOUS_NEW` 从 p120,000 开始，移动后缀在裁剪后从 p24,000 开始，`FREE` 从 p288,000 开始。

### 接下来

第 4 步跟随具体 token 经过中间删除，看看哪些保留 token 的位置会改变。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dots3-note/readme-en.md:131-139`。NL2repo 官方配置见第 131–133 行；这里的 75% 精确裁剪为构造例。

## 第 4 步 · token 没变，位置变了

**一句话。** 删除中间两个 token 后，其他 token 本身不变，后面的 token 都向左移动两位。

### 图上是什么

- Position 是 token 在 prompt 里从 0 开始的位置编号。卡内写 token ID，卡下的 `pN` 写 position，内容和位置是两个字段。
- `SYS` 和 `A` 组成未移动前缀，`old 1` 和 `old 2` 是 `CUT_OLD`，`tool` 和 `answer` 组成移动后缀。
- 上排保留原来的 position 0 到 5。下排中，`old 1` 和 `old 2` 消失。`tool` 先从一个相位里的 p4 移到 p2，`answer` 再在下一相位从 p5 移到 p3。它们的 token 本身没有改变。
- 蓝色卡未移动，橙色卡位置移动，灰色卡被删除。两个虚线位置 p4 和 p5 是留给 `NEXT_NEW` 的 `FREE`，对应第 3 步的空闲区域。

### 公式与符号

$$p'_i=p_i-c\ \text{for tokens after the cut},\qquad p'_i=p_i\ \text{for tokens before it}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | 裁剪点之后的一个保留 token | `tool` 或 `answer` |
| $p_i$ | 它原来的零基 position | 上排 |
| $c$ | 它前面删除的位置数 | 小图中为 2 |
| $p'_i$ | 卡片左移后的新 position | 下排 |

### 代入图上的数

`tool` 的 $p'_{\text{tool}}=4-2=2$。`answer` 的 $p'_{\text{answer}}=5-2=3$。`SYS` 和 `A` 前面没有删除项，所以仍在 position 0 和 1。

在大的构造裁剪中，同一规则让保留后缀移动 96,000 个位置。六卡小图只删除两个位置，方便看清移动。

### 接下来

第 5 步检查为什么旧 position 写入的 KV 不能用于同一个 token 的新 position。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dots3-note/readme-en.md:137-139`。六张 token 卡为构造例。

## 第 5 步 · 新位置需要新的 key

**一句话。** 一个二维构造例说明，`tool` 移到 p2 后，p4 的缓存 key 会算出错误的分数。

### 图上是什么

- RoPE 按 token 位置旋转 query 和 key，V 装内容且不旋转。构造例把 RoPE 前的 key 投影设为 $k_{tool}=(1,0)$，角度为 $\theta(p)=p\times45^\circ$。
- 另一个 query $q_0=(1,0)$ 固定在 p0。它的 RoPE 角度是 0°，旋转后仍是 $(1,0)$。两次分数检查都用这个固定的 query，不是让 `tool` 的 query 跟着 key 一起换位置。
- 同一个 key 元素先显示 p4 的缓存值，再移到 p2 面板并改变数值，旧的 p4 数值留在原处方便对照。在 p4，$K_{tool}(p4)=(-1,0)$ 与 $V_{tool}$ 一起保存，$q_0\cdot K(p4)=1\times(-1)+0\times0=-1$。
- 在 p2，key 变为 $K_{tool}(p2)=(0,1)$，$q_0\cdot K(p2)=1\times0+0\times1=0$。小写 $k_{tool}$ 是 RoPE 前的投影，大写 $K_{tool}(p)$ 是存入 cache 的旋转 key。
- p0 的 `SYS` 和 p1 的 `A` 没有移动，缓存 key 仍有效。`tool` 若复用旧对，就会把 p4 的 key 错用于 p2，分数随之改变。

### 公式与符号

$$\theta(p)=45^\circ p,\qquad K(p)=\begin{pmatrix}\cos\theta(p)&-\sin\theta(p)\\\sin\theta(p)&\cos\theta(p)\end{pmatrix}k,\qquad s(p)=q_0\cdot K(p)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $p$ | `tool` 的 key 所在的 position | 裁剪前为 p4，裁剪后为 p2 |
| $k$ | `tool` 在 RoPE 前的 key 投影 | 构造值 $(1,0)$ |
| $q_0$ | 固定在 p0 的另一个 query | 构造值 $(1,0)$；p0 的 RoPE 不改变它 |
| $\theta(p)$ | key 的旋转角度 | 每个 position 构造为 $45^\circ$ |
| $K(p)$ | 为 position $p$ 缓存的旋转 key | 对 $k$ 施加旋转 |
| $s(p)$ | 与固定 query 的点积分数 | $q_0\cdot K(p)$ |

### 代入图上的数

在 p4，$\theta(4)=180^\circ$，所以 $K(4)=(-1,0)$，$s(4)=1\times(-1)+0\times0=-1$。在 p2，$\theta(2)=90^\circ$，所以 $K(2)=(0,1)$，$s(2)=1\times0+0\times1=0$。

RoPE 改 K，不改 V。这对缓存 K/V 仍不能原样移到 p2，因为其中的 K 属于 p4。Prefill 会在新位置计算一对新的 K/V。这里的向量值是教学构造，不是模型实测。

### 接下来

第 6 步把这条规则代回大数例，并分开一对 K/V 的存储地址和 token position。

来源：`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/layers/rotary_embedding.py:206-254`；`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dots3-note/readme-en.md:137-139`。

## 第 6 步 · 复用 24,000，重算 264,000

**一句话。** 最终账本复用 24,000 个未移动前缀 token，重算 264,000 个移动 token，平均每轮 prefill 11,250 个。

### 图上是什么

- 保留柱把 288,000 个 token 分成 24,000 个未移动前缀和 264,000 个移动后缀。蓝色表示复用缓存，橙色表示 prefill 工作。
- 下一周期柱明确标为「本次裁剪后 · 接下来 32 轮」。它包含同样的 264,000 个移动 token，再加接下来 32 轮产生的 96,000 个新 token。两条柱用同一长度表示相同 token 数。
- 最后的算式得到下一周期 360,000 个 prefill token、每轮 11,250 个，是之前追加轮的 3.75 倍。
- 存储地址是字节存放处，token position 是 RoPE 使用的 p。p2 请求若读到 slot 17 里的 `K_tool(p4) + V_tool`，就发生了位置不匹配。
- 把这 pair 搬到构造的 slot 99，也不会改变 key 的 p4 旋转，用于 p2 仍然错误。保留 token 中只有移动后缀需要新 KV。

### 公式与符号

$$R=U+S,\qquad T=S+Na,\qquad \bar{T}=T/N,\qquad Q=\bar{T}/a$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 裁剪后保留的 token 数 | 第 3 步的 288,000 |
| $U$ | 未移动、KV 仍有效的前缀 | 24,000 |
| $S$ | 位置移动、需要新 KV 的后缀 | 264,000 |
| $N$ | 下一周期的轮数 | 32 |
| $a$ | 每轮新增的 token 数 | 3,000 |
| $T$ | 这一周期的 prefill 总量 | $S+Na=360{,}000$ |
| $\bar{T}$ | 平均每轮 prefill 的 token 数 | $T/N=11{,}250$ |
| $Q$ | 平均成本相对之前追加轮的倍数 | $\bar{T}/a=3.75$ |

### 代入图上的数

$$R=24{,}000+264{,}000=288{,}000$$
$$T=264{,}000+32\times3{,}000=360{,}000$$
$$\bar{T}=360{,}000/32=11{,}250,\qquad Q=11{,}250/3{,}000=3.75$$

原文讨论的是重算整个保留上下文。本构造例明确复用未移动的 24,000 个前缀 token，所以只重算移动后缀，不沿用原文约 12,200 个 token 或 4.1 倍的估算。Slot 17 和 99 是构造的存储地址，只用于说明搬动数据不会改变 RoPE position。

### 本章收尾

追加轮复用旧 KV。中间裁剪保留 token 本身，却改变位置，所以移动后缀需要新 KV。存储地址不是 token position，把 KV 搬到另一个 slot 也不能消除这种不匹配。其他 KV 存储布局、提前 compact 和耗时预测均**不在本深入讲解展开**。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/dots3-note/readme-en.md:137-141`；`sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的 `python/sglang/srt/layers/rotary_embedding.py:206-254`。
