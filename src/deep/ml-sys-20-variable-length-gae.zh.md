## 第 1 步 · 不等长回答多出 3 个填充格

**一句话。** 三条回答共有 9 个真实 token，排成四列的矩形批次需要 12 格，因此多出 3 个填充格。

### 图上是什么

- A、B、C 三行分别有 2、3、4 个真实回答 token。蓝格保留行内身份，例如 A0 和 A1。
- 横轴是回答中的位置。三行移到共同的列上，下方括号标出 $T=\max(2,3,4)=4$。
- 灰色虚线格是 padding，也就是为了让每行都长到 $T$ 而后补的格子。A 补两格，B 补一格，C 不用补。
- 计数按单个输入 tensor 计算，不把 reward 和 value 两个 tensor 合起来。最后的账是 $9+3=12$ 格。

### 公式与符号

$$B=n,\qquad T=\max(L_0,\ldots,L_{n-1})$$
$$N_{\mathrm{real}}=\sum_{i=0}^{n-1}L_i,\qquad N_{\mathrm{batch}}=B T,\qquad N_{\mathrm{pad}}=N_{\mathrm{batch}}-N_{\mathrm{real}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 回答列表的数量 | 本例构造：3 |
| $L_i$ | 第 $i$ 条回答的真实长度 | 本例构造：2、3、4 |
| $B$ | 批次的行数 | 列表数量 |
| $T$ | 矩形批次的共同长度 | 最长回答的长度 |
| $N_{\mathrm{real}}$ | 单个输入 tensor 的真实格数 | 各长度之和 |
| $N_{\mathrm{pad}}$ | 单个输入 tensor 的填充格数 | 矩形格数减真实格数 |

### 代入图上的数

$$B=3,\qquad T=\max(2,3,4)=4$$
$$N_{\mathrm{real}}=2+3+4=9$$
$$N_{\mathrm{batch}}=3\times4=12,\qquad N_{\mathrm{pad}}=12-9=3$$

这个构造批次非空，每条回答的长度也都大于 0。固定 wrapper 没有为空批次定义可用的 `max(response_lengths)` 缺省值，本章不自行补一个。

### 接下来

下一步给两个输入 tensor 的三个空格填数，并展示 wrapper 在哪里调用一次合批 GAE。

来源：`THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py:321-355`。把逐回答扫描改成补零合批的历史动机，也见固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:28-43`。

## 第 2 步 · 靠左复制，右侧填 0，调用一次 GAE

**一句话。** wrapper 把每条回答复制到补零 tensor 的左侧，保留真实的零输入，再调用一次合批 GAE。

### 图上是什么

- `full_rewards` 和 `full_values` 是两个独立的 $3\times4$ tensor。`row[i, :L] = input[i]` 把每条回答复制到左侧。
- 两个 tensor 都先复制 A，再复制 B 和 C。蓝格和蓝色 0 都是真实输入，例如 A0 的 reward 就是真实 0。
- 随后，每个 tensor 的三个灰色虚线格显示 0。颜色把这些填充 0 和真实 reward 0 分开。
- 两个 tensor 指向一个 <code>get_<wbr>advantages_<wbr>and_<wbr>returns_<wbr>batch</code> 框。框内调用一次合批 GAE，使用 `chunked=True`，不传 `chunk_size`。
- 这是 CP1 分支。每条回答都保持完整，不需要 context-parallel gather。

### 公式与符号

$$R'_{i,:L_i}=R_i,\qquad V'_{i,:L_i}=V_i$$
$$R'_{i,t}=V'_{i,t}=0\quad\text{for }L_i\le t<T$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R_i,V_i$ | 第 $i$ 条回答的 reward 和 value 列表 | 构造输入 |
| $R',V'$ | 矩形 `full_rewards` 和 `full_values` | 先分配零 tensor，再靠左复制 |
| $L_i$ | 要复制的真实格数 | 第 1 步：2、3、4 |
| $T$ | 两个 tensor 的宽度 | 第 1 步：4 |

### 代入图上的数

| 行 | `full_rewards` | `full_values` |
|---|---|---|
| A | $[0,4,0,0]$ | $[1,2,0,0]$ |
| B | $[0,1,6,0]$ | $[1,2,3,0]$ |
| C | $[0,1,2,8]$ | $[1,2,3,4]$ |

每条 reward 行的第一个 0 都是蓝色，因为它属于真实输入。只有 A 的最后两格和 B 的最后一格是灰色填充。复制循环结束后，wrapper 调用一次 `vanilla_gae` 或 `chunked_gae`，不是每条回答调用一次。

### 接下来

下一步沿反向依赖图穿过灰色 0，并把 9 个真实优势分与逐回答单独计算的结果对照。

来源：`THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py:346-370`。

## 第 3 步 · 右侧填充格的优势分为 0

**一句话。** 反向扫描先遇到右侧填充格，reward 和 value 都是 0，所以这些格子的优势分为 0，不会改变真实结果。

### 图上是什么

- 顶部公式定义一步差值 $\delta_t=r_t+\gamma V_{t+1}-V_t$ 和优势分递推 $A_t=\delta_t+0.5A_{t+1}$。本例 $\gamma=1$、$\lambda=0.5$，所以衰减系数是 0.5。
- A 行的输入条保留 reward $[0,4,0,0]$ 和 value $[1,2,0,0]$。大网格从补零后的 $\delta$ 开始。
- 橙色标出正在扫描的列。扫描依次经过第 3、2、1、0 列，从右往左。每个扫过的格子保留 $\delta$，再显示 $A$。
- 灰格是回答末尾的填充。扫描到达 A 的真实部分前，A3 和 A2 已经是 0。蓝格是真实输入和输出。
- A 行验算依次计算 A3、A2、A1 和 A0，并用 `return = advantage + value` 得到 $[2+1,2+2]=[3,4]$。
- 最后的卡片说明，`numbers.ts` 已把 9 个真实优势分与逐回答单独扫描的结果逐项对照。这是构造算式的检查，不是上游测试运行记录。
- 这张图展示依赖关系。`vanilla_gae` 按这个顺序执行；默认 chunked 路径通过 Chunk-Scan 计算同一个递推，不运行这个 Python 循环。

### 公式与符号

$$\delta_t=r_t+\gamma V_{t+1}-V_t,\qquad V_T=0$$
$$A_t=\delta_t+wA_{t+1},\qquad A_T=0,\qquad w=\gamma\lambda=0.5$$
$$\mathrm{return}_t=A_t+V_t$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r_t,V_t$ | 位置 $t$ 的 reward 和 value | 第 2 步的构造 tensor |
| $\gamma$ | 下一个 value 的折扣 | 本例构造：1 |
| $\lambda$ | GAE 的混合参数 | 本例构造：0.5 |
| $\delta_t$ | 一步差值 | 上方公式 |
| $A_t$ | 位置 $t$ 的优势分 | 反向递推 |
| $w$ | 下一个优势分的衰减系数 | $1\times0.5=0.5$ |

### 代入图上的数

A 行右侧两个填充格给出 $A_3=A_2=0$。真实部分随后得到：

$$A_1=2+0.5\times0=2,\qquad A_0=1+0.5\times2=2$$
$$\mathrm{returns}_A=[2+1,2+2]=[3,4]$$

| 行 | 真实优势分 | 真实 returns |
|---|---|---|
| A | $[2,2]$ | $[3,4]$ |
| B | $[2.75,3.5,3]$ | $[3.75,5.5,6]$ |
| C | $[3.25,4.5,5,4]$ | $[4.25,6.5,8,8]$ |

对任意末尾填充格，零 reward 加零下一个 value，再减零 value，得到零 $\delta$。末尾优势分从 0 开始，因此每个末尾填充格都让传入值保持 0。最后一个真实 token 看到的边界与不补零时相同。

### 接下来

下一步移走灰色输出格，得到长度分别为 2、3、4 的两组不等长列表。

来源：`THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py:402-423`（`vanilla_gae`）。wrapper 的默认 chunked 分支在第 357–370 行，等价的 Chunk-Scan 递推在第 467–476 行。

## 第 4 步 · 把每行输出切回原长度

**一句话。** CP1 下，wrapper 只保留每行输出的前 $L_i$ 格，用两组不等长列表返回 9 个优势分和 9 个 returns。

### 图上是什么

- `full_advantages` 和 `full_returns` 是两个 $3\times4$ 输出。每行仍使用输入时的回答长度。
- 蓝格保留，灰格是每个输出 tensor 的三个回答填充格，切片时淡出。
- 第 1 相把 A 放进两个值的列表，第 2 相把 B 放进三个值的列表，第 3 相把 C 放进四个值的列表。两个输出在同一相切同一行。
- `advantages_list[i] = full_advantages[i, :L]` 和对应的 returns 算式把每组列表对应到 wrapper 的切片操作。
- 最后两种输出各有 $2+3+4=9$ 个值，两组不等长列表共有 18 个真实输出值。
- 图上只展开 CP1，不讲 CP>1 的 gather 和按 rank 切片。

### 公式与符号

$$A^{(i)}=A'_{i,:L_i},\qquad R^{(i)}=R'_{i,:L_i}$$
$$\mathrm{return}_t=A_t+V_t$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A'_{i,:L_i}$ | 补零后第 $i$ 行的前 $L_i$ 个优势分 | 第 3 步的完整输出 |
| $A^{(i)}$ | 第 $i$ 条回答的不等长优势分列表 | CP1 切片 |
| $R'_{i,:L_i}$ | 补零后第 $i$ 行的前 $L_i$ 个 returns | `advantages + values` |
| $R^{(i)}$ | 第 $i$ 条回答的不等长 returns 列表 | CP1 切片 |
| $L_i$ | 要保留的输出格数 | 输入回答长度：2、3、4 |

### 代入图上的数

| 行 | `advantages_list` | `returns_list` |
|---|---|---|
| A | $[2,2]$ | $[3,4]$ |
| B | $[2.75,3.5,3]$ | $[3.75,5.5,6]$ |
| C | $[3.25,4.5,5,4]$ | $[4.25,6.5,8,8]$ |

$$N_A=N_R=2+3+4=9$$

A 在两个完整输出里各移走两格，B 各移走一格，C 不移走。保留下来的值在切片时不变。

### 接下来

wrapper 不暴露 `chunk_size`。下一步在同一个矩形输入上单独调用 `chunked_gae(..., chunk_size=3)`，看这个函数内部的第二种填充。

来源：`THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py:393-399`（CP1 输出切片）。第 375–391 行的 CP>1 分支不展开。

## 第 5 步 · C=3 在反转后补零

**一句话。** 直接调用 `chunked_gae(..., chunk_size=3)`，把 4 个 delta 位置反转，再加两个 chunk 填充格，让每条回答行变成两个三格 chunk。

### 图上是什么

- 顶部写明这是直接教学调用。输入仍是第 2 步的矩形 tensor；wrapper 自己没有传 `chunk_size=3`。
- `反转时间` 是从右往左读每一行。正常时间的 delta 行淡出，同一组值按相反顺序出现在下方。
- 蓝格是真实 delta。灰色虚线的回答填充格在反转后移到左边。A 行从 $[1,2,0,0]$ 变成 $[0,0,2,1]$。
- 深色交叉格是 chunk 填充，和回答填充不是同一种格子。每个反转行右侧新增两格，变成 6 格。
- 橙色分隔线把位置 0–2 划为 chunk 0，把位置 3–5 划为 chunk 1。一个 row-chunk 是一条回答行里的一个 chunk，因此共有 $3\times2=6$ 个。
- 最后的卡片分开两笔账：第 1 步整个批次有 3 个回答填充格，这里新增 $3\times2=6$ 个 chunk 填充格。

### 公式与符号

$$p=(C-(T\bmod C))\bmod C,\qquad T_{\mathrm{pad}}=T+p,\qquad n_{\mathrm{chunks}}=T_{\mathrm{pad}}/C$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T$ | wrapper 补零后的 delta 位置数 | 第 2 步：4 |
| $C$ | 直接教学调用的 `chunk_size` | 本例构造：3 |
| $p$ | 反转后追加的零格数 | 让 $T$ 能被 $C$ 整除 |
| $T_{\mathrm{pad}}$ | chunk 填充后的反转行长度 | $T+p$ |
| $n_{\mathrm{chunks}}$ | 每条回答行的 chunk 数 | $T_{\mathrm{pad}}/C$ |

这个取模公式也覆盖刚好整除的情况。若 $T=6$、$C=3$，则 $p=0$，不会新增格子。

### 代入图上的数

$$p=3-(4\bmod3)=2\quad\text{每行}$$
$$T_{\mathrm{pad}}=4+2=6,\qquad n_{\mathrm{chunks}}=6/3=2$$
$$B\times n_{\mathrm{chunks}}=3\times2=6\ \text{个 row-chunk},\qquad B\times p=3\times2=6\ \text{个 chunk 填充格}$$

A 行先从 $[1,2,0,0]$ 变成 $[0,0,2,1]$，再变成 $[0,0,2,1,0,0]$。前两格是第 2 步的回答填充，后两格是新的 chunk 填充。

### 接下来

下一步把 6 个 row-chunk 展平，用一个矩阵算式计算它们的局部扫描结果。

来源：`THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py:464-490`（delta 构造、反转和 chunk 填充）。直接调用的 $C=3$ 是本章构造值，不是 wrapper 的选项。

## 第 6 步 · 6 个 row-chunk 共用一次矩阵乘法

**一句话。** 直接 $C=3$ 调用把 6 个 row-chunk 展平成一个 $6\times3$ 输入，用一次矩阵乘法表示 6 个局部扫描。

### 图上是什么

- 六个输入行是 A·c0、A·c1、B·c0、B·c1、C·c0 和 C·c1。每行装第 5 步的三个反转 delta。
- 展平后，回答组之间的空隙消失，得到形状为 $[6,3]$ 的 `deltas_flat`。这是形状变化，不是分别调用 6 次。
- 随后出现共享的 $3\times3$ 矩阵 $M$。对角线及其上方有 $M_{i,j}=0.5^{j-i}$，下方为 0。
- 每一相出现一行局部结果。橙格是下一步要用的值。每个第二个 chunk 的两个灰格由矩阵算出，但不会写入 `S_rev`。
- `effectiveLengths=[3,1]` 表示 chunk 0 使用全部三个局部值，chunk 1 只使用第一个。舞台把另外两个标为不使用，不让读者以为它们也进入传递计算。
- 最后写的是 `6 个局部扫描 · 一次 @`，对应 `deltas_flat @ M`，不是耗时或 kernel 启动次数。

### 公式与符号

$$M_{i,j}=\begin{cases}w^{j-i},&j\ge i\\0,&j<i\end{cases},\qquad w=0.5$$
$$S_{\mathrm{local\_flat}}=\mathrm{deltas\_flat}\,@\,M$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| `deltas_flat` | 六个反转 row-chunk | 第 5 步得到的 $[6,3]$ 形状 |
| $M$ | 共享的局部扫描权重 | $w=\gamma\lambda=0.5$ |
| $S_{\mathrm{local\_flat}}$ | 每个 row-chunk 的局部结果 | 形状 $[6,3]$ |
| $i,j$ | chunk 内的输入、输出位置 | 矩阵坐标：0、1、2 |
| `effectiveLengths` | 后续从每个 chunk 写入的值数 | 固定实现：本例为 $[3,1]$ |

### 代入图上的数

| row-chunk | 反转 delta 输入 | 局部输出 |
|---|---|---|
| A·c0 | $[0,0,2]$ | $[0,0,2]$ |
| A·c1 | $[1,0,0]$ | $[1,0.5,0.25]$ |
| B·c0 | $[0,3,2]$ | $[0,3,3.5]$ |
| B·c1 | $[1,0,0]$ | $[1,0.5,0.25]$ |
| C·c0 | $[4,3,2]$ | $[4,5,4.5]$ |
| C·c1 | $[1,0,0]$ | $[1,0.5,0.25]$ |

以 C·c0 为例，第一个输出是 $4$，第二个是 $3+0.5\times4=5$，第三个是 $2+0.5\times3+0.25\times4=4.5$。`numbers.ts` 还把每一行矩阵结果与独立的正向递推逐项对照。

### 接下来

局部扫描没有前一块的状态。下一步让每条回答从 chunk 0 向 chunk 1 传入一个值，还原 9 个真实优势分。

来源：`THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6` 的 `slime/utils/ppo_utils.py:493-534`（共享矩阵、局部扫描和有效长度）。

## 第 7 步 · 3 次传递补全 9 个优势分

**一句话。** 每条回答把 chunk 0 最后使用的值传入 chunk 1，三条修正后的扫描还原出 9 个真实优势分。

### 图上是什么

- 画面仍按反转时间排列。第 5 步已经给出 delta 顺序：chunk 0 装着较后的三个位置，chunk 1 从最早的真实 delta 开始。本步的局部结果框沿用这个顺序。
- chunk 0 最后使用的局部值成为 `s_prev`。A 传入 2，B 传入 3.5，C 传入 4.5。
- 因为 `effectiveLengths=[3,1]`，chunk 1 只使用第一个局部值。舞台给它加上 $0.5s_{\mathrm{prev}}$。第 6 步已经展示另外两个局部值和两个 chunk 填充格，它们在这里不使用。
- 每一相修正一条回答。箭头标出状态越过 chunk 边界，蓝格显示反转回来并保留前 $L$ 格后的不等长优势分列表。
- 最后的卡片逐项核对第 3 步的 9 个值。三条回答各有两个 chunk，因此需要 $3(2-1)=3$ 次传递。

### 公式与符号

$$S_{c,t}=L_{c,t}+w^{t+1}s_{\mathrm{prev}},\qquad s_{\mathrm{prev}}=S_{c-1,C-1}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $L_{c,t}$ | chunk $c$ 内位置 $t$ 的局部结果 | 第 6 步的矩阵输出 |
| $S_{c,t}$ | 加入传入状态后的结果 | 固定实现的 `S_global` |
| $s_{\mathrm{prev}}$ | 前一个 chunk 最后使用的结果 | 固定实现的递推状态 |
| $w$ | 反转后相邻位置的衰减系数 | $\gamma\lambda=0.5$ |
| $C$ | 直接教学调用的 chunk 长度 | 本例构造：3 |

### 代入图上的数

| 行 | chunk 0 的传入值 | chunk 1 第一格的修正 | 反转并切片后的优势分 |
|---|---|---|---|
| A | $2$ | $1+0.5\times2=2$ | $[2,2]$ |
| B | $3.5$ | $1+0.5\times3.5=2.75$ | $[2.75,3.5,3]$ |
| C | $4.5$ | $1+0.5\times4.5=3.25$ | $[3.25,4.5,5,4]$ |

`numbers.ts` 对照图上每一行，并把直接 $C=3$ 的结果与反向递推逐项对照。

### 图外推导

A 的 chunk 0 在反转时间下写入 $[0,0,2]$，chunk 1 写入 $[2]$。去掉 chunk 填充再反转得到中间行 $[2,2,0,0]$，保留前两格得到图上显示的 $[2,2]$。这些中间写入值和反转后的完整行是推导过程，不在本步舞台上。

### 接下来

下一步固定输入和最终结果，对照直接 $C=3$ 与 wrapper 默认 $C=128$ 的形状。

来源：<code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code> 的 `slime/utils/ppo_utils.py:540-570`（`S_global`、`s_prev`、去除填充和最终反转）。

## 第 8 步 · 优势分同为 9 个，chunk 形状不同

**一句话。** 直接 $C=3$ 和 wrapper 默认 $C=128$ 返回相同的 9 个优势分，新增示意再把它们接到 actor loss、梯度和权重更新。

### 图上是什么

- 两个面板从每行相同的 4 个 delta 位置开始。直接教学调用使用 $C=3$，wrapper 使用默认 $C=128$。
- 先出现直接调用的账：每行从 4 补到 6，分成两个 chunk，需要一次传递。三行合计 6 个 chunk 填充格、6 个 row-chunk 和 3 次传递。
- 随后出现默认调用的账：每行从 4 补到 128，仍只有一个 chunk。三行合计 372 个 chunk 填充格、3 个 row-chunk，不需要传递。
- 最后的蓝色卡片说明两次调用的 9 个优势分一致，并写明输入和递推相同。新增的消费者示意再把其中一组 9 个优势分接入 Ch. 8 Step 4 展示过的同类型 actor loss 输入，随后得到梯度并更新权重。
- 示意没有把这些构造优势分写进 Ch. 8 的既有记录，也没有运行训练。只有 GAE 输出相同，不能推出完整训练结果相同。小小的 $T=4$ 形状对照不测量哪种形状更快，也不推荐 chunk size。

### 公式与符号

$$p=(C-(T\bmod C))\bmod C,\qquad T_{\mathrm{pad}}=T+p,\qquad n=T_{\mathrm{pad}}/C$$
$$N_{\mathrm{row\text{-}chunks}}=Bn,\qquad N_{\mathrm{carries}}=B(n-1),\qquad N_{\mathrm{chunk\ pads}}=Bp$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T$ | 每行的输入位置数 | 第 2 步：4 |
| $C$ | chunk 长度 | 直接调用 3；固定 wrapper 默认 128 |
| $p$ | 每行的 chunk 填充格数 | 让 $T$ 能被 $C$ 整除 |
| $n$ | 每行的 chunk 数 | $T_{\mathrm{pad}}/C$ |
| $B$ | 回答行数 | 本例构造：3 |

### 代入图上的数

| 数量 | 直接 $C=3$ | wrapper 默认 $C=128$ |
|---|---:|---:|
| $T_{\mathrm{pad}}$ | $4+2=6$ | $4+124=128$ |
| 三行的 chunk 填充格 | $3\times2=6$ | $3\times124=372$ |
| 每行 chunk 数 | $2$ | $1$ |
| row-chunk 数 | $3\times2=6$ | $3\times1=3$ |
| 传递次数 | $3(2-1)=3$ | $3(1-1)=0$ |
| 一致的真实优势分 | $9/9$ | $9/9$ |

$C=128$ 时，一个 chunk 覆盖整个补零行，没有 chunk 边界，也不需要传递。`numbers.ts` 独立检查这个默认形状，并把两种调用的最终优势分都与反向递推对照。

### 接下来

本章到此结束。直接 $C=3$ 和 wrapper 默认值展示形状差异；第 19 章另行讲来源报告的 GAE 计时。actor loss 接口、梯度和权重更新是参照 Ch. 8 Steps 4–5 的消费者示意，不是训练运行记录，也不表示 GAE 相同就会有相同的完整训练结果。

来源：<code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code> 的 `slime/utils/ppo_utils.py:426`（默认 `chunk_size=128`）和第 480–570 行（填充、递推和输出）。
