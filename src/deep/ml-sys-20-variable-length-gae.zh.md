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
