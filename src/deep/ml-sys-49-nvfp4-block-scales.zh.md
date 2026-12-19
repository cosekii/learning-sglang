## 第 1 步 · 16 个 K 值共用一个乘数

> **一句话：** 四个具体输入分别计算 `k // 16`，再进入四个不同的 NVFP4 scale block。

### 图上是什么

- 一个输出格有 64 对输入，记为 `K=64`。相乘前，每个输入都要用自己所在组的乘数。NVFP4 用更少 bit 存值，每 16 个值共用一个 scale factor。scale factor 是共用的乘数；scale block 是里面的值共用这个乘数的一组。
- 输入卡会改变具体的值和算式，依次显示 `k=0`、17、33、63。每相计算 `k // 16`，把整数商作为 `sfk`，同时写出余数。`//` 旁标明它丢掉余数。
- 四张分组卡保存 K 范围 `0…15`、`16…31`、`32…47`、`48…63`。接受的输入会进入算出的那一组。各组的入组记录依次从空变为 `0`、`17`、`33`、`63`。蓝色只标出正在接收当前输入的组。
- `SF_K = 64 ÷ 16 = 4` 是 scale block 的总数，不是已揭示卡片数，所以在每相都为 4。末相和减少动态效果的画面都保留四个输入算式、四个入组值、范围和总数。没有当前组时，当前组图例会消失。手机用较短行保留同样的值和算式。
- 收尾追问一组的乘数要乘哪些值。本步还没有引入 SFA 和 SFB。

### 公式和符号

$$\mathrm{sfk}=k//K_{blk}$$

$$SF_K=K/K_{blk}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $k$ | 沿 K 的一个输入位置；K 是这个输出格的配对输入方向 | 变化的输入卡 |
| $K$ | 本构造例的配对输入总数，64 | 标题和总数算式 |
| $K_{blk}$ | 共用一个乘数的 K 值数量；NVFP4 为 16 | 卡片上方的 NVFP4 定义 |
| $\mathrm{sfk}$ | 从 0 开始的 scale block 编号 | 输入卡上的整数商 |
| $SF_K$ | scale block 总数；本例始终为 4 | 分组下方的 `64 ÷ 16 = 4` |
| // | 整数除法，丢掉余数 | 输入卡上的白话说明 |

公式每次只代入一个标量输入。范围本身不是 `//` 的操作数；范围内的每个 $k$ 都要分别计算。

### 代入图上的数

| 输入 $k$ | 精确计算 | 余数 | 入组 |
|---:|---|---:|---|
| 0 | `0 // 16 = 0` | 0 | `sfk=0` |
| 17 | `17 // 16 = 1` | 1 | `sfk=1` |
| 33 | `33 // 16 = 2` | 1 | `sfk=2` |
| 63 | `63 // 16 = 3` | 15 | `sfk=3` |

总组数为：

$$SF_K=64\div16=4$$

四组共有 `4 × 16 = 64` 个位置，没有缺口或重叠。这些输入用来检查组内位置和最后边界，不是 64 个位置之外新增的值。

### 来源和边界

NVFP4 每组 16 个值以及 `sfk = k // K_blk` 来自 [Modern GPU Programming for ML Systems 的「Broadcasting Scale Factors Across Warps in TMEM」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`，以及 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:228-246`。K=64 和四个输入组成构造的精确算术算例。

**不在本步深入展开：** MXFP8、E4M3／E2M1 位编码、SFA／SFB 选择、具体乘数、`scale_vec` 选择器、指令执行和性能。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 2 步使用第 0 组，引入 SFA 和 SFB，先分别乘上两个乘数，再计算 16 对 A／B 的乘积和。

## 第 2 步 · A 和 B 先分别缩放

> **一句话：** 第 0 组的 16 对输入分别乘 SFA=1 和 SFB=0.5，得到 16，而不是未缩放的 32。

### 图上是什么

- 标题对照同样的 16 对输入：未缩放为 32，按块缩放为 16。SFA 乘 A 输入，SFB 乘 B 输入。两块面板上方写出 `A_real = A_low × SFA` 和 `B_real = B_low × SFB`。
- 实际面板先有 16 个 `A_low=2` 和 16 个 `B_low=1`。`SFA[m,0]=1` 把每个 A 变为 `A_real=2×1=2`。随后 `SFB[n,0]=0.5` 把每个 B 变为 `B_real=1×0.5=0.5`。这里 m 是这个输出格的 A 行，n 是 B 列，0 是第 1 步的 `sfk`。
- 两个变化完成后，实际贡献为 `16 × 2 × 0.5 = 16`。反事实面板保留同样的原始输入，但把两个乘数都设为 1，得到 `16 × 2 × 1 = 32`。这只是算术对照，不是另一种格式或硬件结果。
- 蓝色标出当前记录。末相和减少动态效果的画面保留两块面板、两个独立缩放过程和两个乘积。手机用两块窄面板保留同样的 A、B、乘数和贡献。收尾追问四组合起来给 D 加多少。

### 公式和符号

$$A_{real}[m,k]=A_{low}[m,k]\times SFA[m,k//16]$$

$$B_{real}[k,n]=B_{low}[k,n]\times SFB[n,k//16]$$

$$P_0=\sum_{j=0}^{15}A_{real}[m,j]B_{real}[j,n]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $m,n$ | 所跟踪输出格的 A 行和 B 列 | 实际面板 |
| $j$ | 第 0 组内的位置，从 0 到 15 | 16 对输入 |
| $A_{low},B_{low}$ | 缩放前保存的低精度输入；本例为 2 和 1 | 原始输入行 |
| $SFA[m,0],SFB[n,0]$ | A 侧和 B 侧在第 0 组的乘数；1 和 0.5 | 两条乘数记录 |
| $A_{real},B_{real}$ | 乘上各自乘数后的值；2 和 0.5 | 实际面板 |
| $P_0$ | 第 0 组给输出格的贡献，16 | 实际贡献卡 |

### 代入图上的数

| 输入或操作 | 反事实：乘数都为 1 | 实际按块缩放记录 |
|---|---|---|
| A 值 | 16 个 2 | 16 个 2 |
| A 乘数 | `SFA=1` | `SFA=1` |
| 缩放后的 A | `2×1=2` | `2×1=2` |
| B 值 | 16 个 1 | 16 个 1 |
| B 乘数 | `SFB=1` | `SFB=0.5` |
| 缩放后的 B | `1×1=1` | `1×0.5=0.5` |
| 贡献 | `16×2×1=32` | `16×2×0.5=16` |

两本账只有 B 乘数不同，所以实际结果是反事实结果的一半。

### 来源和边界

A 侧和 B 侧分别缩放的公式来自 [Modern GPU Programming for ML Systems 的「Broadcasting Scale Factors Across Warps in TMEM」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`，以及 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:238-246`。这些值和乘数为 1 的反事实组成构造的精确算术算例，不是报告的硬件结果。

**不在本步深入展开：** 位模式、缩放后的舍入、累计精度、另外三个 K 组、`scale_vec`、指令调度和性能。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 3 步对四组使用同一规则。缩放后的贡献合计 96，C=4 使最终 D=100。
