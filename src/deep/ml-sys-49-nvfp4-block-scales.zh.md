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

## 第 3 步 · 累加四组贡献

> **一句话：** 四组分别贡献 16、32、32、16，所以 C=4 累加成 D=100。

### 图上是什么

- 输出格一开始已有 `C=4`，也就是加入这四个 K 组之前保存的值。`P_sfk` 表示一组的贡献。第一相还没有加入任何组，当前合计为 4。
- 每张分组卡保留自己的 `sfk`、K 范围和 16 对输入。等待中的卡列出原始的 `A_low`、`B_low`、`SFA` 和 `SFB`。轮到这组时，卡片计算 `A_real = A_low × SFA` 和 `B_real = B_low × SFB`，再写出准确贡献 `P_sfk = 16 × A_real × B_real`。
- 每加入一组，当前合计依次变为 `4 → 20 → 52 → 84 → 100`。这是帮助读算式的教学中间值，不表示另有一个硬件寄存器，也不规定硬件执行顺序。
- 蓝色只标出当前的起点或分组卡。末相和减少动态效果的画面保留四张完成的卡片、当前合计链 `4→20→52→84→100`、`D = C + P0 + P1 + P2 + P3`、求和 `16+32+32+16=96` 和 `D=4+96=100`。手机用较短行保留同样的记录和算式。

### 公式和符号

$$P_s=\sum_{j=16s}^{16s+15}A_{real}[m,j]B_{real}[j,n]$$

$$D=C+\sum_{s=0}^{3}P_s$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $s$ | scale block 编号，就是第 1 步的 `sfk`；取 0、1、2 或 3 | 每张分组卡 |
| $j$ | 第 $s$ 组内的全局 K 位置，从 $16s$ 到 $16s+15$ | 每张卡的 K 范围 |
| $m,n$ | 所跟踪输出格的 A 行和 B 列 | 第 2 步对输出格的定义 |
| $A_{real},B_{real}$ | 乘上本组 SFA 和 SFB 后的输入 | 每张卡上变化的算式 |
| $P_s$ | 第 $s$ 组 16 对输入的贡献 | 完成卡片上的 `P_sfk` |
| $C$ | 加入这些组之前输出格已有的值；本例为 4 | 起点卡 |
| $D$ | 加入四组贡献后同一输出格的最终值；本例为 100 | 最后的求和卡 |

图上按 `0 → 1 → 2 → 3` 的顺序累加，方便看清每一步。精确实数加法不要求这个顺序，本步也不声明硬件调度顺序。

### 代入图上的数

| 分组 | A 缩放 | B 缩放 | 16 对输入的贡献 | 当前合计 |
|---|---|---|---|---:|
| 起点 | — | — | — | 4 |
| `sfk=0` | `2×1=2` | `1×0.5=0.5` | `16×2×0.5=16` | `4+16=20` |
| `sfk=1` | `1×0.5=0.5` | `2×2=4` | `16×0.5×4=32` | `20+32=52` |
| `sfk=2` | `1×2=2` | `1×1=1` | `16×2×1=32` | `52+32=84` |
| `sfk=3` | `2×0.5=1` | `2×0.5=1` | `16×1×1=16` | `84+16=100` |

四组贡献合计 `16+32+32+16=96`。加上初始值得到 `D=C+96=4+96=100`。

### 来源和边界

公式 `D = C + A_real × B_real` 来自 [Modern GPU Programming for ML Systems 的「Broadcasting Scale Factors Across Warps in TMEM」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`，以及 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:238-246`。输入值、C=4 和当前合计序列组成构造的精确算术算例。

**不在本步深入展开：** 舍入、累计精度、物理累计顺序、TMEM 位置、指令调度和性能。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 4 步换一个新的存储算例，把来源中的 `M=128`、`SF_K=4` SFA 装进一个 32-lane base tile，并核对两边的字节数。

## 第 4 步 · 把 128 行 SFA 分进 32 个 lane

> **一句话：** `128×4` 的 SFA 和 `.32x128b` base tile 都是 512 B，每个 lane 用四个 TCol 格放四组行。

### 图上是什么

- 这是一个新的存储算例，与前面的 D=100 算术分开。`M=128` 是 A 的行数。每行都有第 1 步的 `SF_K=4` 个 scale block，每个 scale factor 占 1 B。`SFA[m,sfk]` 表示 A 第 m 行、第 sfk 组的乘数。
- 逻辑 SFA 卡计算 `128 行 × 4 个乘数 × 1 B = 512 B`。随后出现 base tile 卡。base tile 是为 `tcgen05.cp` 排好的块；`.32x128b` 给出 32 个 lane，每个 lane 有 128 bit，也就是 16 B，所以总数同样是 `32 × 16 B = 512 B`。
- lane 是这 32 个行位置之一，沿用第 44 章第 1 步已经见过的坐标。TCol 是一个 lane 内的 4 B 列格。图上用白话「行组」表示 32 个连续 A 行，装箱规则是 `lane = m % 32`、`行组 = m // 32` 和 `TCol = 行组`；来源把前两个结果称为 `local_lane` 和 `Mgroup`。`%` 保留余数；`//` 丢掉余数，第 1 步已经用过 `//`。
- 四相依次跟随代表行 `m=0,32,64,96`。它们的 lane 都是 0，行组依次为 0、1、2、3。每一行的四个字节 `SFA[m,0:4]` 分别填满该 lane 的 TCol 0、1、2、3。左侧保留完整范围 `m=0…31`、`32…63`、`64…95`、`96…127`；每个范围提供分布在 lane 0…31 上的 32 行，不是把 32 行都放进 lane 0。手机在每条代表行 `SFA[m,0:4]` 旁也写出 `32 rows → lanes 0…31`。
- 蓝色只标出当前字节账或行组。末相和减少动态效果的画面保留四个范围、四个 TCol 去向，以及收尾的 `128 rows = 32 lanes × 4 row groups` 和 `32 lanes × 4 TCol × 4 B = 512 B`。手机用较短标签保留同样的记录。

### 公式和符号

$$B_{logical}=M\times SF_K\times1\,\mathrm{B}=128\times4=512\,\mathrm{B}$$

$$B_{tile}=32\times\frac{128\,\mathrm{bits}}{8}=32\times16\,\mathrm{B}=512\,\mathrm{B}$$

$$\mathrm{local\_lane}=m\bmod32,\qquad Mgroup=\left\lfloor\frac{m}{32}\right\rfloor,\qquad TCol=Mgroup$$

$$m=32\times Mgroup+\mathrm{local\_lane}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $M$ | 新 SFA 存储算例的 A 行数，128 | 逻辑 SFA 卡 |
| $SF_K$ | 每行的 scale block 数，4 | 第 1 步的 `64 ÷ 16 = 4` 和本步标题 |
| $B_{logical}$ | 完整逻辑 SFA 的字节数，512 B | 左侧字节账 |
| $B_{tile}$ | 一个 `.32x128b` base tile 的字节数，512 B | 右侧字节账 |
| $m$ | 一个逻辑 A 行编号，从 0 到 127 | 每张变化的代表行卡 |
| $\mathrm{local\_lane}$ | 来源对图上 lane 的称呼：32-lane tile 内的行位置，从 0 到 31 | 来源公式和图上的 `m % 32` |
| $Mgroup$ | 来源对图上行组的称呼：32 个连续 A 行组成的一组，从 0 到 3 | 来源公式和图上的 `m // 32` |
| $TCol$ | 由 Mgroup 选择的 4 B 列格 | 去向卡 |

### 代入图上的数

| 代表行 | `m // 32` | `m % 32` | 这一行的四个 scale 字节去哪里 |
|---:|---:|---:|---|
| `m=0` | 行组 0 | lane 0 | TCol 0 |
| `m=32` | 行组 1 | lane 0 | TCol 1 |
| `m=64` | 行组 2 | lane 0 | TCol 2 |
| `m=96` | 行组 3 | lane 0 | TCol 3 |

每个行组有 32 行，所以每组有 `32 × 4 B = 128 B`。四组覆盖 `4 × 32 = 128` 行，没有缺口或重叠。每个 lane 的四个 TCol 格共有 `4 × 4 B = 16 B`；32 个 lane 合计 `32 × 16 B = 512 B`。

### 来源和边界

M=128、SF_K=4 的算例、两笔 512 B 账、`.32x128b` base shape，以及 `local_lane = m % 32`、`Mgroup = m // 32`、`TCol = Mgroup` 的装箱规则来自 [Modern GPU Programming for ML Systems 的「Broadcasting Scale Factors Across Warps in TMEM」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`，以及 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:248-276`。来源的完整指令是 `tcgen05.cp.32x128b.warpx4`；本步只使用其中的 `.32x128b` base shape。代表行也来自来源，本步只做精确的布局算术。

**不在本步深入展开：** `byte = sfk`、`byte_offset`、SFB、`.warpx4` 复制、四个物理 TMEM 地址、指令执行和性能。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 5 步沿用同一个 base tile，跟着 `SFA[64,2]` 找到 local lane 0 的 TCol 2、第 2 字节和 offset 10。

## 第 5 步 · 把 SFA[64,2] 定位到 byte offset 10

> **一句话：** `SFA[64,2]` 选中 local lane 0、TCol 2 和第 2 字节，所以它在这个 lane 内的 offset 是 `2×4+2=10 B`。

### 图上是什么

- 本步沿用第 4 步的存储算例，并放大 local lane 0。`SFA[64,2]` 是 A 第 `m=64` 行、第 `sfk=2` 组的 scale factor。第一相先点名这个逻辑字节，再开始定位。
- 下一相计算 `64 % 32 = 0` 和 `64 // 32 = 2`，得到 `local_lane=0` 和 `Mgroup=TCol=2`，所以目标是 TCol 2 这个四字节格。桌面卡写出来源名 `local_lane` 和 `Mgroup`；手机卡简写成 `lane` 和 `TCol`，数值不变。
- 字节规则是 `byte = sfk`。第 2 相把每个 TCol 内的四个位置标成第 0、1、2、3 字节，再选中 TCol 2 的第 2 字节。offset 是一个 local lane 内的字节位置，不是另一份副本，也不是整个 TMEM 的一维地址。
- 第 3 相计算 `byte_offset = TCol×4 + byte = 2×4+2 = 10 B`。乘法先跳过两个完整的四字节 TCol 格，再加上第 2 字节，选中 TCol 2 内的第三个字节。目标格保留 `byte 2 · 10 B`。
- 第 4 相对照 `SFA[0,2]`、`SFA[32,2]`、`SFA[64,2]` 和 `SFA[96,2]`。它们的 `sfk=2`、local lane 都是 0，但 TCol 分别为 0、1、2、3，所以 offset 分别为 2、6、10、14 B。这是四个不同的格，不是四份副本。
- 蓝色只标当前的来源、坐标、字节、公式或对照。末相和减少动态效果的画面保留四个 TCol 网格、字节标签、四个 sfk=2 的 offset，以及完整目标链 `SFA[64,2] → lane 0 → TCol 2 → byte 2 → 10 B`。当前图例消失，还没有出现副本。收尾追问这个字节怎样到达四个 TMEM partition。

### 公式和符号

$$\mathrm{local\_lane}=m\bmod32,\qquad Mgroup=\left\lfloor\frac{m}{32}\right\rfloor,\qquad TCol=Mgroup$$

$$\mathrm{byte}=\mathrm{sfk},\qquad \mathrm{byte\_offset}=TCol\times4+\mathrm{byte}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $m$ | 逻辑 A 行编号；目标为 64，对照还包含 0、32、96 | 来源和对照记录 |
| $\mathrm{sfk}$ | 第 1 步的 scale block 编号；每个对照行都为 2 | `SFA[m,2]` |
| $\mathrm{local\_lane}$ | 32-lane base tile 内的行位置；四个对照行都为 0 | `m % 32` |
| $Mgroup$ | 来源对行组的称呼；目标为 2 | `m // 32` |
| $TCol$ | 由 Mgroup 选出的四字节列格；目标为 2 | 第 4 步的装箱规则 |
| $\mathrm{byte}$ | TCol 格内的字节位置，等于 sfk；本例为 2 | 第 2 相的字节标签 |
| $\mathrm{byte\_offset}$ | 跳过完整 TCol 格后，在一个 local lane 内的字节位置；目标为 10 B | 第 3 相的公式 |
| $4$ | 一个 TCol 格的字节数，来自第 4 步 | `4 B cell` 标签 |

### 代入图上的数

目标字节的坐标为：

$$64\bmod32=0,\qquad \left\lfloor\frac{64}{32}\right\rfloor=2$$

$$\mathrm{byte\_offset}=2\times4+2=10\,\mathrm{B}$$

| 逻辑 scale 字节 | `m % 32` | `m // 32 = TCol` | `byte = sfk` | `byte_offset = TCol×4 + byte` |
|---|---:|---:|---:|---:|
| `SFA[0,2]` | 0 | 0 | 2 | `0×4+2 = 2 B` |
| `SFA[32,2]` | 0 | 1 | 2 | `1×4+2 = 6 B` |
| `SFA[64,2]` | 0 | 2 | 2 | `2×4+2 = 10 B` |
| `SFA[96,2]` | 0 | 3 | 2 | `3×4+2 = 14 B` |

四个来源字节不共用一个 TMEM 格。虽然 sfk 和 local_lane 没变，TCol 不同仍使它们的 offset 不同。

### 来源和边界

规则 `byte = sfk`、`byte_offset = TCol·4 + byte`、目标 `SFA[64,2]`，以及与第 0、32、64、96 行的对照来自 [Modern GPU Programming for ML Systems 的「Broadcasting Scale Factors Across Warps in TMEM」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`，以及 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:276-292`。图上逐项代入并计算这些值。

**不在本步深入展开：** `.warpx4`、四个 TMEM partition、`R[4 : 32@TLane]` 复制项、SFB、指令执行和性能。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 6 步沿用同一个逻辑字节，跟随 `.warpx4` 计算它的四个物理 `(TLane,TCol,byte)` 地址，并与第 5 步的四个不同来源格对照。

## 第 6 步 · 把一个字节复制到四个 TMEM partition

> **一句话：** `.warpx4` 把 `SFA[64,2]` 复制到四个 32-lane partition，TLane 变为 0、32、64、96，TCol 和 byte 仍为 2。

### 图上是什么

- 第 5 步的来源卡保留一个逻辑字节：`SFA[64,2]` 位于 `local_lane=0`、`TCol=2`、`byte=2`、`byte_offset=10 B`。TMEM 用 lane 和 column 坐标定位，第 44 章第 1 步已经介绍。offset 是一个 local lane 内的位置，不是整个 TMEM 的一维地址。
- 开头始终点明消费者：block-scaled MMA 通过四个 partition 读取 TMEM。partition 是一个 32-lane 区域，第 48 章第 4 步已经见过；每个区域都要提供完整的 scale tile。第 1 相高亮 `.warpx4` 规则，它把装好的 base tile 组播到全部四个区域。组播表示把同一份输入复制到每个目的地。
- 随后四相把同一条记录写入 `p=0,1,2,3` 四个 partition。它们的 TLane 范围是 `0…31`、`32…63`、`64…95`、`96…127`。每行完成后计算 `TLane = local_lane + 32·p`，并显示得到的 `(TLane,TCol,byte)` 地址：`(0,2,2)`、`(32,2,2)`、`(64,2,2)`、`(96,2,2)`。TCol、byte 和局部 offset 10 B 都不变。
- 进度卡把已完成的物理副本从 0/4 计到 4/4，逻辑来源卡始终只有一个。蓝色只标当前的来源、复制规则或目的地。等待中的行没有目标坐标元组；每个坐标在自己的副本写入时才出现。
- 末相和减少动态效果的画面保留来源、四个地址、`TLane = local_lane + 32·p`、`R[4:32@TLane]` 和 `1 个逻辑字节 → 4 个物理副本`。第 44 章第 3 步已经用 R 记号记录物理副本。收尾对照指出，第 5 步的四个格装着不同 TCol 上的不同来源字节，第 6 步则在不同 TLane 上保存同一个来源字节的副本。现在每个 partition 都能在 TCol 2、byte 2 读取同一个乘数。手机用较短行保留同样的记录和坐标。

### 公式和符号

$$\mathrm{TLane}=\mathrm{local\_lane}+32p$$

$$\mathrm{R}[4:32@\mathrm{TLane}],\qquad r\in\{0,1,2,3\}$$

四个副本编号产生 TLane 位移 `0, 32, 64, 96`。R 项记录物理位置，不增加逻辑 scale factor。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\mathrm{local\_lane}$ | 这个字节在装好的 base tile 内的行位置，0 | 第 5 步的来源卡 |
| $p$ | partition 编号，0、1、2 或 3 | 每个目的地行 |
| $\mathrm{TLane}$ | 复制后的物理 TMEM lane 坐标 | 每个完成行的 `local_lane + 32·p` |
| $TCol$ | 四字节列格，仍为 2 | 第 5 步和每个目的地行 |
| $\mathrm{byte}$ | TCol 格内的字节位置，仍为 2 | 第 5 步和每个目的地行 |
| $\mathrm{byte\_offset}$ | 每个 local lane 内的字节位置，仍为 10 B | 第 5 步的 `2×4+2=10 B` |
| $r$ | R 记号使用的独立副本编号 | 第 44 章第 3 步和最后的 R 记录 |
| $\mathrm{R}[4:32@\mathrm{TLane}]$ | 相隔 32 个 TLane 行的四个物理副本 | 最后的复制账 |

### 代入图上的数

| partition $p$ | 这个 partition 的 TLane 范围 | 计算 $\mathrm{TLane}=0+32p$ | 物理 `(TLane,TCol,byte)` | 局部 offset |
|---:|---|---|---|---:|
| 0 | `0…31` | `0+32×0=0` | `(0,2,2)` | 10 B |
| 1 | `32…63` | `0+32×1=32` | `(32,2,2)` | 10 B |
| 2 | `64…95` | `0+32×2=64` | `(64,2,2)` | 10 B |
| 3 | `96…127` | `0+32×3=96` | `(96,2,2)` | 10 B |

四个 partition 覆盖 `4 × 32 = 128` 个 TLane 行。它们保存一个逻辑 scale 字节的四个物理副本，不是四个新乘数，也不是第 5 步的四个不同行 `m=0,32,64,96`。

### 来源和边界

四个 partition 的消费者规则、`.warpx4` 组播、`TLane = local_lane + 32·p`、四个地址和 `R[4:32@TLane]` 来自 [Modern GPU Programming for ML Systems 的「Broadcasting Scale Factors Across Warps in TMEM」和「Representing Multiple Physical Locations with Replication」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`，以及 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:289-322`。图上逐项计算这条布局规则，不报告指令运行结果。

**不在本步深入展开：** SFB 装箱、`scale_vec` 选择器、指令完成协议、物理复制耗时和性能。本例没有运行指令、kernel、模型或 GPU。

### 接下来

规划中的六步链条到此闭合：K 分组、A／B 分别缩放、D=100、base-tile packing、offset 10 和四个物理副本。本章仍是草稿，没有 ready 的后续章，台上也不留下推迟回答的问题。
