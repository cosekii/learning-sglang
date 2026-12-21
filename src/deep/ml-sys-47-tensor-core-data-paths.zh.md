## 第 1 步 · 一个公式，三条数据路径

> **一句话：** Ampere、Hopper、Blackwell 都计算 `D0 = 2 × 3 + 4 = 10`，但矩阵指令读写这些值时经过的存储不同。

### 图上是什么

- 开场先给出放错位置的后果：一个值放错位置，就会被读成另一个矩阵元素，结果也会算错。手机标题用同一条「放错位置 → 读成另一元素 → 结果出错」链。
- 开场卡片固定逻辑运算：`D = A × B + C`。A、B 是输入的小块数，它们的乘积产生新的结果值。C 是原累计结果，D 是更新后的累计结果。构造的数值记录固定 `A0 = 2`、`B0 = 3`、`C0 = 4`，所以三代 GPU 都算 `D0 = 2 × 3 + 4 = 10`。这张地图只改变存储位置，不改变公式和值。
- 三个面板是本章的地图。**Ampere** 是较早的 GPU 代，`mma.sync` 从 register 读取 A0、B0、C0，再把 D0 写回 register。**Hopper** 是 H100 的 GPU 代，`wgmma.mma_async` 从 SMEM 读取 B0，A0 可来自 register 或 SMEM，C0 来自 register，D0 也写入 register。**Blackwell** 是较新的 GPU 代，常见路径从 SMEM 读取 A0、B0，从 TMEM 读取 C0。`tcgen05.mma` 把 D0 写入 TMEM，随后 `tcgen05.ld` 把同一个 D0 装入 register 做输出处理。
- 存储标签沿用前章的含义。register 是每个 lane 自己的小存储。SMEM 是芯片内共享存储，也是第 46 章搬运 tile 的目的地。TMEM 用 lane 和 column 两个坐标定位，第 44 章第 1 步已经介绍。Blackwell 的脚注限定了地图范围：有些模式改从 TMEM 读取 A。
- 动画让同一组记录沿路径前进。A0、B0、C0 先出现在来源标签旁，再移到指令行。算出的 D0 随后出现在这一代的累计结果存储里。Blackwell 再多走一步：D0 的位置从 TMEM 变为 register，同时显示 `tcgen05.ld`。手机用较短的三行保留同样的记录、状态变化和存储定义。末相和减少动态效果的画面也保留 `D0=10→registers`；Blackwell 在装入前先显示 `D0=10→TMEM`。减少动态效果时直接显示完整地图。
- 收尾的 Ampere 例子把 `16 × 8` 的结果 tile 记为 128 个值，并把 32 个 lane 解释为 32 个计算单元，再算 `128 ÷ 32 = 每个 lane 4 个结果值`。收尾问题问每个结果值属于哪个 lane，准确坐标规则留给第 2 步。

### 公式和符号

$$D=AB+C$$

$$D_0=A_0B_0+C_0=2\times3+4=10$$

$$V=16\times8=128,\qquad L=32,\qquad q=\frac{V}{L}=\frac{128}{32}=4$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A,B$ | 相乘的两个矩阵 | 图上的固定逻辑运算 |
| $A_0,B_0$ | 构造的一对输入值：2 和 3 | 每代 GPU 路径上的数值记录 |
| $C$ | 与乘积相加的原累计结果 | 图上的 `原累计结果` 标签 |
| $C_0$ | 构造的原累计值 4 | 每代 GPU 路径上的数值记录 |
| $D$ | 更新后的累计结果 | 图上的 $AB+C$ |
| $D_0$ | 构造的输出 $2\times3+4=10$ | 每个面板的算式和结果记录 |
| $V$ | Ampere `m16n8k16` 例子的 C/D 值数 | 图上的 $16\times8$ |
| $L$ | 分担这些值的 lane 数 | 一个 Ampere warp 有 32 个 lane |
| $q$ | 每个 lane 持有的 C/D 值数 | 图上的 $V/L=4$ |

### 代入图上的数

每条路径都用同样的输入 $A_0=2$、$B_0=3$、$C_0=4$。

| GPU 代 | A0 = 2 | B0 = 3 | C0 = 4 | D0 = 10 |
|---|---|---|---|---|
| Ampere | register | register | register | register |
| Hopper | register 或 SMEM | SMEM | register | register |
| Blackwell 常见路径 | SMEM | SMEM | TMEM | TMEM，随后装入 register 做输出处理 |

每一行都算 $D_0=A_0B_0+C_0=2\times3+4=10$。算式不变，存储路径改变。

Ampere 预览把 128 个结果值分给 32 个 lane，每个 lane 持有 4 个值：$128\div32=4$。这笔计数描述数据分配，不表示耗时或吞吐量。

### 来源和边界

数据路径来自 [Modern GPU Programming for ML Systems 的「The Evolution of Tensor Core Data Layouts」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。文中的三代对照表给出 register、SMEM、TMEM 的位置；Blackwell 一节给出 `tcgen05.ld` 的结果路径；Ampere 一节给出 `16 × 8` 的 C/D 形状、32 个 lane 和每个 lane 4 个值。图上的「累计结果」解释来源中的 **accumulator**：C 是输入的 accumulator，D 是更新后的 accumulator。2、3、4、10 是构造的教学数值记录，不是来源报告的指令运行结果。

**不在本步深入展开：** 准确 PTX 操作数、A/B fragment 映射、`ldmatrix`、矩阵 descriptor、异步完成、scale factor 和性能。这些机制需要各自的 slide。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 2 步留在 Ampere 的 `16 × 8` 结果 tile，推出 lane 5 持有的四个 C/D 坐标：`(1,2)`、`(1,3)`、`(9,2)`、`(9,3)`，再接到 32-lane fragment 地图。

## 第 2 步 · lane 5 的四个 C/D 值

> **一句话：** lane 5 所在的组选出第 1、9 行，组内位置选出第 2、3 列，合起来得到四个 C/D 坐标。

### 图上是什么

- `16 × 8` 网格有 128 个格子，每个格子放一个 C/D 值。格中数字是持有该值的 lane ID，C 和 D 共用这张所有者地图。左侧数字标行，顶部数字标列。手机把同样的格子排成第 0–7 行和第 8–15 行两张网格，所有者和坐标不变。
- 第一条规则把每四个连续 lane 分成一组。图上写 `g = lane // 4`，`//` 表示只要整组数、不要余数。代入 lane 5 得 `5 // 4 = 1`。第 1 组持有第 1 行和 `1 + 8 = 9` 行，蓝色行选择标出这两行。
- 第二条规则找 lane 在四人小组里的位置。图上写 `t = lane % 4`，`%` 表示分完整组后剩下的个数。代入 lane 5 得 `5 % 4 = 1`。位置 1 持有相邻的第 `2 × 1 = 2` 列和第 `2 × 1 + 1 = 3` 列，蓝色列选择标出这两列。
- 通用坐标规则一直和网格同屏，手机上位于两张八行网格下方：两行是 `g` 和 `g + 8`，两列是 `2t` 和 `2t + 1`。每个坐标都按（行，列）书写。选中的行和列相交时，同四格变成蓝色，答案出现：lane 5 持有 C 和 D 的 `(1,2)`、`(1,3)`、`(9,2)`、`(9,3)`。
- 动画保留网格和两条通用规则，依次代入分组、代入组内位置，再揭示交点。末相仍保留规则、选中格和坐标。减少动态效果时直接显示完整映射。
- 收尾一行继续关注 lane 5，问它的八个 A 值和四个 B 值在哪里。本步没有展示 A、B 的坐标规则。

### 公式和符号

$$g=l\mathbin{//}4,\qquad t=l\bmod4$$

$$\operatorname{rows}(l)=\{g,g+8\},\qquad \operatorname{columns}(l)=\{2t,2t+1\}$$

$$F(l)=\{(g,2t),(g,2t+1),(g+8,2t),(g+8,2t+1)\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $l$ | 要找四个 C/D 值的 lane ID | 本例用 lane 5 |
| $g$ | 这个 lane 所在的四人小组 | 图上的 $g=l\mathbin{//}4$ |
| $t$ | 这个 lane 在组内的位置 | 图上的 $t=l\bmod4$ |
| $//$ | 整组数，舍去余数 | 图上的「整组数」解释 |
| $\bmod$ | 分完整组后的余数 | 图上的「余数」解释 |
| $8$ | 同一组两行之间的行号差 | 16 行的一半 |
| $F(l)$ | lane $l$ 持有的四个（行，列）坐标 | 图上的坐标卡 |

### 代入图上的数

代入 $l=5$：

$$g=5\mathbin{//}4=1,\qquad t=5\bmod4=1$$

$$\operatorname{rows}(5)=\{1,1+8\}=\{1,9\}$$

$$\operatorname{columns}(5)=\{2\times1,2\times1+1\}=\{2,3\}$$

$$F(5)=\{(1,2),(1,3),(9,2),(9,3)\}$$

还可以在网格里复查：这四格的所有者 ID 都是 5。整张图中，每个 lane ID 都出现四次，所以 $32\times4=128$ 个值不重不漏。

### 来源和边界

映射来自 [Modern GPU Programming for ML Systems 的「A Concrete Fragment Mapping」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#a-concrete-fragment-mapping)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。来源指定 `mma.sync.aligned.m16n8k16`、八个四人小组、第 $g$ 和 $g+8$ 行、第 $2t$ 和 $2t+1$ 列。这里的 lane 5 算例与来源给出的四个坐标相同。

**不在本步深入展开：** A、B fragment 映射、32-bit 打包 register、`ldmatrix`、矩阵 descriptor、异步完成和性能。收尾问题写出了 A、B 的值数，但本步不推导它们的坐标。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 3 步继续关注 lane 5，推出它的八个 A 坐标和四个 B 坐标，再展示 `ldmatrix` 怎样把 shared memory 中的值装进指令要求的 register fragment。

## 第 3 步 · lane 5 的 A/B fragment 与 ldmatrix

> **一句话：** lane 5 持有八个 A 值和四个 B 值；在 `ldmatrix` 中，提供行地址和接收值是两件事。

### 图上是什么

- 开头标签把例子限定为 `mma.sync.m16n8k16`、按行排列的 A、按列排列的 B，以及 `fp16` 或 `bf16` 输入。每个输入值是 16 bit，因此一个 32-bit register 能装两个值。手机用短标签写出指令和精度，A、B 卡片都标明排列方式。
- A 卡使用 `(m,k)` 坐标：m 是行，k 是输入索引。第 2 步的 `g = 1`、`t = 1` 选出第 `g`、`g + 8` 行，再选出从 `2t`、`2t + 8` 开始的相邻对，每对包含 start 和 start + 1。四个 register 行依次是 `r0 = (1,2) (1,3)`、`r1 = (9,2) (9,3)`、`r2 = (1,10) (1,11)`、`r3 = (9,10) (9,11)`，共八个 A 值。
- B 卡使用 `(k,n)` 坐标：k 是同一个输入索引，n 是输出列。这里 `g = 1` 选出唯一的 N 列，两段 K 分别从 `2t = 2` 和 `2t + 8 = 10` 开始。两个 register 行是 `r0 = (2,1) (3,1)` 和 `r1 = (10,1) (11,1)`，共四个 B 值。B 的坐标在 A 之后出现。
- `ldmatrix.x1` 面板明确写 `SMEM → register`：把一个 `8 × 8` shared-memory tile 搬进 register fragment，不是完整的 A 或 B 操作数。lane 0–7 指出八行各自从哪里开始，因此 lane 5 指出第 5 行的起始位置。
- 接收规则是另一件事：`row = lane // 4`，`columns = 2t, 2t + 1`，其中 `t = lane % 4`。lane 5 收到第 1 行、第 2 和 3 列。提供第 5 行地址，不代表 lane 5 收到第 5 行的值。
- 通用的地址和接收规则从一开始就可见。动画依次展示 A 的坐标、B 的坐标、lane 5 的具体地址结果和具体接收结果。蓝色标出当前记录，手机会实际改变当前角色的文字颜色。末相保留全部坐标和两条 `ldmatrix` 规则。减少动态效果时直接显示同一末相。

### 公式和符号

A 使用 $g=1$、$t=1$：

$$r_0=(g,2t+\{0,1\}),\quad r_1=(g+8,2t+\{0,1\}),\quad r_2=(g,2t+8+\{0,1\}),\quad r_3=(g+8,2t+8+\{0,1\})$$

B 使用：

$$r_0=(2t+\{0,1\},g),\qquad r_1=(2t+8+\{0,1\},g)$$

对一个 `ldmatrix.x1` tile 和 lane $l$：

$$\operatorname{address\ row}(l)=l\quad(l\in[0,7]),\qquad \operatorname{receive\ row}(l)=l\mathbin{//}4,\qquad \operatorname{receive\ columns}(l)=\{2(l\bmod4),2(l\bmod4)+1\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $m,n$ | A 的行和输出列 | 卡片上的坐标标签 |
| $k$ | A、B 共用的输入索引 | 卡片上的坐标标签 |
| $g,t$ | lane 5 所在的四人小组和组内位置 | 第 2 步的 $5\mathbin{//}4=1$ 和 $5\bmod4=1$ |
| $r_0\ldots r_3$ | fragment 卡上的 register 行 | 固定的 A/B fragment 映射 |
| K pair | 两个相邻输入索引：start 和 start + 1 | 图上的 `+0,1` 标签 |
| `.x1` | `ldmatrix` 搬运的一个 `8 × 8` 矩阵 | 图上的 `ldmatrix.x1` 面板 |

### 代入图上的数

A 的坐标是 `(1,2) (1,3) (9,2) (9,3) (1,10) (1,11) (9,10) (9,11)`。B 的坐标是 `(2,1) (3,1) (10,1) (11,1)`。固定映射把每个相邻对装进一个 32-bit register。桌面卡片写出这条打包规则；较小的手机卡片保留同样的 register 和坐标，省略这句重复说明。

在 `ldmatrix.x1` 中，lane 5 属于提供地址的 lane 0–7，所以它提供第 5 行起始地址。接收时，$5\mathbin{//}4=1$、$5\bmod4=1$，因此 lane 5 收到第 1 行、第 $2\times1=2$ 列和第 $2\times1+1=3$ 列。

### 来源和边界

A/B 映射以及地址与接收的区别来自 [Modern GPU Programming for ML Systems 的「A Concrete Fragment Mapping」和「ldmatrix: Building a Fragment from Shared Memory」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#a-concrete-fragment-mapping)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。来源把映射限定为 `mma.sync.aligned.m16n8k16`、按行排列的 A、按列排列的 B 和 `fp16` 或 `bf16` 输入，并给出相同的八个 A 坐标、四个 B 坐标，以及 `row = lane // 4`、`columns = 2t, 2t + 1` 的分配规则。普通 load 和 register 操作也能构造同样的 fragment，本步没有说 `ldmatrix` 是唯一路径。

**不在本步深入展开：** `.x2`、`.x4` 的完整过程、`.trans`、`stmatrix`、Hopper descriptor、Blackwell 完成等待、scale factor 和性能。`x1` 例子没有搬完整的 A 或 B 操作数。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 4 步转到 Hopper。64 位矩阵 descriptor 告诉 `wgmma.mma_async` 怎样在 shared memory 中找到 B，累计结果仍留在 register。

## 第 4 步 · Hopper 用 descriptor 找到 B，结果留在 register

> **一句话：** 64 位 descriptor 告诉 WGMMA 矩阵 B 在哪里、按什么布局存放。128 个线程一起执行，把 D 分布在各自的 register 中。

### 图上是什么

- 开场问题很具体：`B0=3` 在 shared memory 中，`wgmma.mma_async` 需要它的地址和布局。B 不再装进 register fragment。
- **矩阵 descriptor** 是放在 register 里的 64 位寻址说明。卡片列出 `start = 0x0000`、`ldo = 1`、`sdo = 64`、`base offset = 0` 和 `swizzle = 128 B`。start、leading-dimension 和 stride-dimension 三个地址字段都按 16 字节编码。descriptor 本身不是矩阵数据。TMA 和 WGMMA 各用一份 descriptor，但这份 WGMMA descriptor 必须重复第 46 章第 5 步 TMA 写入的 128 B 物理排布。
- 构造 tile 使用 K-major 布局：K 沿每行向右，M 沿列向下。一组就是一个八行 swizzle 块，每行 128 字节，所以一组占 `8 × 128 B = 1,024 B`。这种 K-major 布局的 `ldo` 固定编码为 1，描述组内怎样移动。下一组八行从 `0x0400` 开始；图上高亮这一组，并代入 `sdo × 16 B = 64 × 16 B = 1,024 B`。
- descriptor 卡还保留第 46 章第 5 步的通用规则和另一个具体坐标。对第 1 行的逻辑 3 号块，`槽号 = 3 XOR（1 mod 8）= 2`。构造值是逻辑 3 号块 `B0=3`、逻辑 2 号块 5。因此，这一行的物理 3 号槽装的是逻辑 2 号块的 5，不是逻辑 3 号块。
- 两张面板比较同一个 WGMMA 请求，A0=2、C0=4 不变。**错用无 swizzle** 的 descriptor 读 3 号槽，拿到逻辑 2 号块的 5，算出 `Dwrong = 2 × 5 + 4 = 14 ≠ 10`。**匹配 128 B** 的 descriptor 读 2 号槽，取回逻辑 3 号块 `B0=3`，算出 `D0 = 2 × 3 + 4 = 10`。这是构造反例，不是硬件故障或实测指令结果。
- 指令路径把 `A0=2` 和 `C0=4` 留在 register。B0 留在 shared memory，WGMMA 按匹配的 descriptor 找到它。这是来源中的 **RS** 形式：A 来自 register，B 来自 shared memory。来源还允许 **SS**，即 A 也来自 shared memory；图中没有展开这条替代路径。
- 匹配面板还写出执行范围。**warpgroup** 是连续四个 warp，每个 warp 有 32 个线程，所以 `4 × 32 = 128` 个线程一起执行 WGMMA。C 和 D 仍分布在这些线程的 register fragment 中。手机保留 `warpgroup 4×32=128` 和同一组算术。
- 最后的记录是 `D0 = 2 × 3 + 4 = 10 → register → 输出处理`。descriptor 不会变成累计结果。动画用六相依次展示 descriptor、下一组、错误模式读取、匹配读取、warpgroup 范围和正确结果。末相和减少动态效果的画面都保留两张对照面板与 warpgroup 算式。

### 公式和符号

$$T=4\times32=128$$

$$G=R\times b=8\times128\ \mathrm{B}=1{,}024\ \mathrm{B}$$

$$a_1=a_0+\mathrm{sdo}\times u=\mathrm{0x0000}+64\times16\ \mathrm{B}=\mathrm{0x0400}$$

$$s=c\oplus(r\bmod8)=3\oplus(1\bmod8)=2$$

$$D_{\mathrm{wrong}}=A_0\times5+C_0=2\times5+4=14\neq10$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T$ | 一个 warpgroup 中一起执行 WGMMA 的线程数 | 匹配面板上的 $4\times32=128$ |
| $R$ | 一组的行数 | 固定 K-major 例子中的八行 |
| $b$ | 每行字节数 | 八行 swizzle 组中的 128 字节 |
| $G$ | 一组八行占的字节数 | $R\times b=1{,}024\ \mathrm{B}$ |
| $a_0$ | 构造的矩阵起始地址 | `0x0000` |
| $a_1$ | 下一组八行的起始地址 | $a_0+G=\mathrm{0x0400}$ |
| $\mathrm{sdo}$ | 到下一组的编码步距 | $G/u=1{,}024/16=64$ |
| $u$ | 地址编码单位 | 16 字节 |
| `ldo` | 组内移动方式，编码为 leading-dimension 偏移 | 这种 swizzled K-major 布局固定为 1 |
| `base offset` | 矩阵在重复 swizzle 图案内的起点 | 构造起点按图案边界对齐，所以为 0 |
| `swizzle` | 每个八行组内存储槽位的物理换位方式 | 128 字节，与第 46 章第 5 步一致 |
| $c,r$ | 逻辑块号和行号 | 构造请求使用 $c=3$、$r=1$ |
| $s$ | 匹配的 128 B 规则选出的物理槽号 | 图上的 $s=c\oplus(r\bmod8)=2$ |
| $\oplus$ | 按位 XOR，与第 46 章第 5 步相同 | 图上写成 `XOR` |
| $D_{\mathrm{wrong}}$ | 无 swizzle 反例读到逻辑 2 号块的 5 后得到的结果 | 错误模式面板中的 $2\times5+4=14$ |

### 代入图上的数

descriptor 自身占 64 bit，这不是 tile 的大小。三个地址字段按 16 字节编码。本例选择起始地址 0 和 base offset 0。

匹配面板代入 $T=4\times32=128$ 个线程。它们一起执行 WGMMA，D0 仍分布在各自的 register 中。

$$G=8\times128\ \mathrm{B}=1{,}024\ \mathrm{B},\qquad \mathrm{sdo}=G/16=64$$

$$\mathrm{next}=0x0000+64\times16\ \mathrm{B}=0x0000+1{,}024\ \mathrm{B}=0x0400$$

在 swizzle 对照中，$c=3$、$r=1$。匹配模式选择 $s=3\oplus1=2$，该槽装着逻辑 3 号块的 3。无 swizzle 模式选择 3 号槽。物理 tile 使用 $s=c\oplus r$，所以该槽装着逻辑 $3\oplus1=2$ 号块，构造值为 5。因此两个输出分别是 $D_0=2\times3+4=10$ 和 $D_{\mathrm{wrong}}=2\times5+4=14$。

算术沿用第 1 步的标量记录：$A_0=2$、$B_0=3$、$C_0=4$，所以 $D_0=10$。A、C 使用 register，WGMMA 按 descriptor 在 shared memory 中找到 B，D 留在 register。

### 来源和边界

descriptor 规则来自 [Modern GPU Programming for ML Systems 的「How a Matrix Descriptor Locates a Tile」和「Accumulators Remain in Registers」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#how-a-matrix-descriptor-locates-a-tile)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。来源给出 64 位 descriptor、字段含义、16 字节地址单位、K-major 的固定 `ldo=1`、按八行前进的 `sdo`，以及留在 register 的累计结果。[「WGMMA: Four Warps Cooperate on One MMA」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#wgmma-four-warps-cooperate-on-one-mma) 固定连续四个 warp，即 128 个线程一起执行 `wgmma.mma_async`。来源还要求 WGMMA descriptor 的 swizzle 模式与 TMA 写入的物理 tile 一致。第 46 章第 5 步已经推导过本章使用的 128 字节 swizzle 例子。这里的地址和标量都是构造值，不是实测结果。

**不在本步深入展开：** descriptor 的位打包、SS 替代路径中的 A descriptor、其他 major 或 swizzle 模式、下一步要讲的 async 完成机制、scale factor 和性能。本例没有编码 descriptor，也没有运行指令、kernel、模型或 GPU。

### 接下来

第 5 步沿用同一个 D0 记录，跟随 Blackwell 的两次等待：先等 MMA 完成再执行 `tcgen05.ld`，再等 `tcgen05.wait::ld` 完成，输出才能读取目的地 register。

## 第 5 步 · Blackwell 输出前的两次等待

> **一句话：** Blackwell 先等 MMA 完成，再从 TMEM 装入 D0；随后等 register 装入完成，输出才能读取 D0。

### 图上是什么

- 开头把 **MMA** 解释为矩阵乘加，把 **async** 解释为现在开始、稍后完成。第 46 章第 4 步已经讲过同样的 async 顺序。图上的计数是 `2 waits = 1 for MMA + 1 for the register load`。等待意味着消费者还不能读结果。
- **MMA** 卡把 `A0=2`、`B0=3` 放在 SMEM，把 `C0=4` 放在 TMEM。TMEM 是按 lane 和 column 定位的存储，第 44 章第 1 步已经介绍。运行相中，`tcgen05.mma` 已开始但尚未完成，还没有可供装入的 D0。
- **TMEM RESULT** 卡只在 MMA 完成后改变。此时它持有 `D0=10`，算式仍是第 1 步沿用至今的 `2 × 3 + 4 = 10`。这个完成事件允许 `tcgen05.ld` 开始，但不表示目的地 register 已准备好。
- **REGISTER LOAD** 卡启动 `tcgen05.ld`，把同一个 D0 从 TMEM 装向 register。装入也是 async。装入过程中，目的地 register 还不能使用。
- **OUTPUT** 卡写出 `tcgen05.wait::ld`，并解释为等待装入。只有等待完成相才显示 register 中的 `D0=10`，让输出处理读取它。前面的卡片仍然保留，所以末相能完整复述 `MMA → TMEM → 装入 → 输出`，而不是只剩完成标签。
- 手机用较短的四张卡保留同样的值、状态和顺序。底部仍写 `2 waits = 1 MMA + 1 load`。减少动态效果时直接显示完整链。两种布局都用蓝色标出当前状态。
- 收尾问题问 A、B 的按块乘数放在哪里。第 6 步用乘数额外复制到 TMEM 的路径回答。

### 公式和符号

$$W=W_{\mathrm{MMA}}+W_{\mathrm{load}}=1+1=2$$

$$D_0=A_0B_0+C_0=2\times3+4=10$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W$ | 输出可以使用 D0 前的完成等待次数 | 图上的 `2 waits` 计数 |
| $W_{\mathrm{MMA}}$ | 等 `tcgen05.mma` 完成后才能执行 `tcgen05.ld` | MMA 和 TMEM 卡片 |
| $W_{\mathrm{load}}$ | 等 `tcgen05.wait::ld` 完成后输出才能读 register | register 装入和输出卡片 |
| $A_0,B_0$ | SMEM 中构造的输入值 2 和 3 | 与第 1 步相同的记录 |
| $C_0$ | TMEM 中构造的原累计值 4 | 与第 1 步相同的记录 |
| $D_0$ | 更新后的结果 10，先在 TMEM 准备好，再装入 register | TMEM 卡上的算式 |

### 代入图上的数

两次等待是顺序门槛的计数，不是时长：

$$W=1+1=2.$$

数值移动时，标量算式不变：

| 等待后的阶段 | D0 的值 | D0 在哪里 | 下一个消费者 |
|---|---:|---|---|
| MMA 运行中 | 未准备好 | 还没有完成的 D0 | 装入必须等待 |
| MMA 完成 | 10 | TMEM | `tcgen05.ld` 可以开始 |
| 装入中 | 10 | TMEM，同时正在装向 register | 输出必须等待 |
| 装入等待完成 | 10 | 目的地 register | 输出处理可以读取 |

图中没有报告耗时、延迟或吞吐量，也没有给任一次等待指定周期数。

### 来源和边界

顺序来自 [Modern GPU Programming for ML Systems 的「Accumulators in TMEM」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#accumulators-in-tmem)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。来源说明 `tcgen05.mma` 是 async，kernel 等 MMA 完成后才执行 `tcgen05.ld`；装入也是 async，使用目的地 register 前必须执行 `tcgen05.wait::ld`。2、3、4、10 是本章构造的记录。

**不在本步深入展开：** 发出 MMA 完成信号的具体指令、TMEM 的 lane 和 column 映射、descriptor 构造、scale-factor 打包和性能。按块乘数的收尾问题只是后续规划，不冒充已就绪 slide。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 6 步跟随 SFA、SFB 从 global memory 到 SMEM，再经 `tcgen05.cp` 到 TMEM，并对照三代数据路径，闭合本章的机制链。

## 第 6 步 · scale factor 多走一步到 TMEM

> **一句话：** A、B 可以从 SMEM 直接进入 Blackwell 的 MMA，但按块乘数还要经过 `tcgen05.cp` 才能到 TMEM。

### 图上是什么

- **scale factor** 是一个 K 块中每个元素共用的乘数。SFA 乘 A 的行，SFB 乘 B 的列。构造例从每块各取一个元素：`SFA0 = 0.5` 把 `A0 = 2` 乘成 1，`SFB0 = 2` 把 `B0 = 3` 乘成 6。
- 四份输入记录起初都在 **GMEM**，也就是 global memory。**TMA** 是批量搬入 SMEM 的复制操作，它把 A、B、SFA、SFB 搬到 SMEM 后停下。A、B 可以从 SMEM 直接进入 `tcgen05.mma`。
- SFA、SFB 还要多复制一次。`tcgen05.cp` 把这两个 scale factor 从 SMEM 复制到 TMEM。乘数记录的位置从 GMEM 移到 SMEM，再移到 TMEM；A、B 仍走直接进入 MMA 的 SMEM 路径。
- MMA 从 SMEM 读取 A、B，从 TMEM 读取两个 scale factor。C0 从第 5 步起就在 TMEM。结果卡算出 `1 × 6 + 4 = 10`，把 D0 放在 TMEM。输出何时能经 register 读取这个结果，仍受第 5 步的两次等待约束。
- 动画用六相依次展示乘数含义、GMEM 输入、TMA 复制、额外的 `tcgen05.cp` 复制、MMA 结果和三代对照。末相保留记录与完整路径。减少动态效果时直接显示这一相。
- 收尾沿用第 1 步的三代对照。Ampere 把 A、B、C、D 都放在 register。Hopper 通过 SMEM descriptor 读取 B，把 D 留在 register。Blackwell 通过 SMEM descriptor 读取 A、B，把 D 和 scale factor 都放在 TMEM。手机用较短标签保留同样的路径和数值。

### 公式和符号

$$a_0=s_aA_0=0.5\times2=1$$

$$b_0=s_bB_0=2\times3=6$$

$$D_0=a_0b_0+C_0=1\times6+4=10$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $s_a$ | A 的 K 块使用的构造 SFA 乘数 | 图上的 `SFA0 = 0.5` |
| $s_b$ | B 的 K 块使用的构造 SFB 乘数 | 图上的 `SFB0 = 2` |
| $A_0,B_0$ | 未乘 scale factor 的输入标量 2 和 3 | 与第 1 步相同的记录 |
| $a_0,b_0$ | 乘过 scale factor 的输入标量 1 和 6 | 图上的 $s_aA_0$ 和 $s_bB_0$ |
| $C_0$ | TMEM 中的原结果标量 4 | 第 5 步的 TMEM 记录 |
| $D_0$ | TMEM 中更新后的结果标量 10 | 图上的 $a_0b_0+C_0$ |
| K block | 共用一个 scale factor 的一组 K 元素 | 图上的定义卡 |

### 代入图上的数

两个乘数先作用于输入，再做乘加：

$$D_0=(0.5\times2)\times(2\times3)+4=1\times6+4=10.$$

这是从每个 K 块各取一个元素得到的标量贡献，不是完整的矩阵点积。构造乘数让结果仍为 10，便于和第 1–5 步使用同一条记录。其他输入经过缩放后，结果不一定会保持不变。

| GPU 代 | A、B 输入 | 计算时的 D | 本对照中的 scale factor |
|---|---|---|---|
| Ampere | register | register | 不属于这条 Blackwell 路径 |
| Hopper | A 来自 register 或 SMEM；B 通过 descriptor 来自 SMEM | register | 不属于这条 Blackwell 路径 |
| Blackwell | 通过 descriptor 来自 SMEM | TMEM | 经 `tcgen05.cp` 到 TMEM |

### 来源和边界

路径与三代对照来自 [Modern GPU Programming for ML Systems 的「Scale Factors for Block-Scaled MMA」和「Comparing the Three Data Paths」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#scale-factors-for-block-scaled-mma)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。来源定义 SFA、SFB，把 A、B 放在 GMEM → TMA → SMEM → MMA 路径上，并为 scale factor 增加 GMEM → TMA → SMEM → `tcgen05.cp` → TMEM → MMA 路径。0.5 和 2 是本章构造的乘数。

**不在本步深入展开：** `scale_vec` 的字节重复、`SFA_ID`、`SFB_ID`、`.warpx4` 复制、TMEM 字打包、完整矩阵算术和性能。图中没有说 TMA 能直接写入 TMEM。本例没有运行指令、kernel、模型或 GPU。

### 接下来

规划中的第 48 章草稿会问连续的 K 分片怎样更新同一个 TMEM 结果。当前草稿还没有前向导航链接。
