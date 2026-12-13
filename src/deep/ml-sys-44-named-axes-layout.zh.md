## 第 1 步 · TMEM 需要两个坐标

> **一句话：** 线性内存地址是一个整数，TMEM 的位置却需要 lane 坐标和 column 坐标。

### 图上是什么

- 开头回顾第 43 章的单个线性格号，把 TMEM 介绍为具有 lane 和 column 两个轴的存储。蓝色表示普通的线性 `@m` 例子，橙色表示 TMEM 的具名坐标。行和列都从 0 开始。
- 左侧面板展示来源中的普通 `8 × 16` row-major 布局。右侧面板只是两个轴的 `8 × 8` 示意图，不是比例图，也不表示 TMEM 只有 64 格。TMEM 的第一相单独给出实际尺寸：128 个 lane 行、最多 512 列，每列 32 bit。
- accumulator 卡把它解释为存放矩阵结果的地方。这个 accumulator 使用 128 个 lane 和 256 列，写作 `128 × 256`。这些实际尺寸不是从示意网格数出来的。
- 代入选择是构造的 `(第 2 行, 第 3 列)`。在普通布局中得到 `2×16 + 3 = 35@m`，选中的线性格出现蓝色外框，桌面还标出 35。
- 同一个坐标在 TMEM 中得到 `2@TLane + 3@TCol`，选中的示意格出现橙色外框。公式面板并排放置 `linear: (2,3) → 35@m` 和 `TMEM: (2,3) → 2@TLane + 3@TCol · not 35`。第二个结果是一对轴坐标，不是能算出 35 的算术。
- 收尾卡回到全局 cell 43，追问它为什么需要 lane ID 和 fragment slot。这里不提前给出数值，第 2 步再推导。这样预告只是问题，不是未经解释的结果。手机把这段预告拆成两行。

### 公式与符号

$$S[(8,16):(16@m,1@m)],\qquad f_m(2,3)=2\cdot16+3=35@m$$

$$S[(128,256):(1@TLane,1@TCol)],\qquad f_T(2,3)=2@TLane+3@TCol$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $@m$ | 一个线性内存地址轴 | 固定来源的普通布局例 |
| $f_m(2,3)$ | 构造的第 2 行、第 3 列选择的线性位置 | 左侧公式 |
| $@TLane$ | TMEM 的 lane 轴 | 固定来源的 TMEM 布局 |
| $@TCol$ | TMEM 的 column 轴 | 固定来源的 TMEM 布局 |
| $f_T(2,3)$ | 同一个逻辑选择对应的两个具名坐标 | 右侧公式 |

`2@TLane + 3@TCol` 中的加号组合物理位置的两部分，不把它们变成整数。来源写 `f_D(x)=row@TLane+col@TCol`；本步使用 `f_T`，把 TMEM 映射与普通 `f_m` 映射区分开。

### 代入图上的数

- 实际 TMEM 尺寸：128 个 lane 行、最多 512 列，每列 32 bit。
- accumulator：128 个 lane × 256 列。
- 普通布局：`2 × 16 + 3 = 35`，所以选中的地址是 `35@m`。
- TMEM：选中的坐标对是 `(TLane 2, TCol 3)`，不是整数 35。
- `8 × 8` 网格只是示意图，不替代也不缩放实际尺寸。

### 来源与范围

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:166-192` 和 `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:173-205` 在固定提交中定义 TMEM 的轴、实际尺寸、accumulator 例子和普通 `8 × 16` 对照。选中的 `(2,3)` 是为这组对照构造的坐标。TMEM 硬件指令、CTA 调度和性能不在本步展开。本例没有运行模型或 GPU。

### 接下来

第 2 步回到全局 cell 43，从它的行、列推出 lane ID 21 和 fragment slot 1。

## 第 2 步 · 格子 43 有拥有者和局部位置

> **一句话：** register fragment 把 8 × 8 tile 分给 32 个 lane，所以格子 43 同时需要 lane ID 21 和局部 slot 1。

### 图上是什么

- 本步换用不同于第 1 步 TMEM 的存储例子。register fragment 是分散给一个 warp 的 8 × 8 tile，warp 是 32 个一起工作的处理者，称为 lane；这些 warp lane ID 不是 TMEM 的 lane 行坐标。蓝色表示逻辑 tile，64 个格子按行从 0 到 63 编号。桌面标出每个格子。手机保留同样的格子和数据，网格内只给选中的格子 43 标号；warp 标题写出选中的 lane 21，两个 slot 矩形不被文字遮住。
- 橙色表示物理 lane 和 slot 坐标。warp 面板有 32 张 lane 卡，每张分成两个空 slot 格。数量是 `32 个 lane × 2 个 slot = 64 个值`；slot 是值在一个 lane 里的位置，不是另一个全局内存地址。
- 第一笔计算还原逻辑坐标：`43 = 5×8+3`，所以是第 5 行、第 3 列。格子 43 出现蓝色选择框。
- 每行有 `8÷2=4` 个列对。列对也从 0 开始数：第 0、1 列是第 0 对，所以第 2、3 列是第 1 对。lane 计算是 `5×4+1=21`，所以 lane 21 出现橙色拥有者外框。手机把列对和 lane 计算分成两行，warp 标题写出 lane 21。
- 在第 1 对里，第 3 列的局部位置是 `3−2×1=1`。位置从 0 开始数。lane 21 的 slot 1 出现更粗的橙色外框，结果写作 `43 → 21@laneid + 1@reg`。
- 收尾问一个值怎样能有四个物理副本，预告 replication，不改变本步的一对一映射。

### 公式与符号

$$S[(8,4,2):(4@laneid,1@laneid,1@reg)]$$

$$(c_0,c_1,c_2)=(5,\lfloor3/2\rfloor,3\bmod2)=(5,1,1)$$

$$f_D(43)=(c_0\cdot4+c_1)@laneid+c_2@reg=21@laneid+1@reg$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c_0$ | 逻辑行号，5 | 图上的 `43 = 5×8+3` |
| $c_1$ | 列对编号，1 | 第 2、3 列组成第 1 对 |
| $4$ | 每个逻辑行贡献的 lane ID 步长 | `每行 8 列 ÷ 每对 2 列 = 4 对` |
| $c_2$ | 该 lane 内的 fragment slot，1 | `3 mod 2`，图上也写成 `3−2×1` |
| $@laneid$ | 标记 warp 内拥有者 lane 的轴 | 固定来源的 register-fragment 布局 |
| $@reg$ | 标记该 lane 局部 slot 的轴 | 固定来源的 register-fragment 布局 |
| $f_D(43)$ | 逻辑格子 43 的两个物理坐标 | 代入布局函数 |

来源用 `col//2` 表示整除，用 `col%2` 表示余数。图上改用等价的减法 `3−2×1`，不用再学运算符。布局记号中的加号组合不同坐标，不把 lane ID 和 slot 加成一个整数。

### 代入图上的数

- 逻辑 tile：`8 × 8 = 64` 个值。
- 物理存储：`32 个 lane × 2 个 slot = 64` 个值。
- 逻辑选择：`43 = 5×8+3`，所以是 `(第 5 行, 第 3 列)`。
- 每行有 `8 列 ÷ 每对 2 列 = 4 对`。列对从 0 开始数：第 0、1 列是第 0 对，第 2、3 列是第 1 对。
- 拥有者：`lane ID = 5×4+1 = 21`。
- 局部位置：`slot = 3−2×1 = 1`，从 0 开始数。
- 最终位置：`43 → 21@laneid + 1@reg`。

### 来源与范围

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:194-224` 和 `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:207-245` 在固定提交中定义 m8n8 风格 fragment、32 个 lane、每 lane 两个 slot、布局函数和格子 43 的例子。`@reg` 是 lane 局部坐标。具体指令可能把多个低精度值装进一个 32-bit 硬件 register；这种 packing、Tensor Core 指令执行和性能不在本步展开。本例没有运行模型或 GPU。

### 接下来

第 3 步区分 replication 和 offset：replication 记录多个物理副本，offset 只移动一个位置，不创建副本。

## 第 3 步 · R 增加位置，O 移动位置

> **一句话：** 在 GPU-mesh 对照中，replication 把一个逻辑值放进两个物理位置，offset 只移动它的唯一位置，不再复制一份。

### 图上是什么

- 2 × 2 GPU mesh 是四个用 `(@gpuid_x,@gpuid_y)` 标识的 GPU。base 给每个逻辑值一个位置。蓝色表示原位置，橙色表示 replication 新增或 offset 移入的位置。
- 开头直接回答第 2 步的四个副本问题：`R[4:32@TLane]` 给出副本编号 `r=0,1,2,3`、TLane offset `0,32,64,96` 和四个物理副本。这条通用 R 规则独立于下面的两副本 GPU-mesh 对照。
- 共同输入是 `(y=1,row=2,col=3)`。base 布局把它映射到 `gpuid_y=1`、局部 `m=2×8+3=19`，位于设备 `(0,1)`。同一输入分别进入 R 和 O 面板；它们是两种独立结果，不是同一流程里的两个连续事件。
- R 面板写 `R[2:1@gpuid_x]`。副本编号 `r=0` 保留设备 `(0,1)`，`r=1` 增加设备 `(1,1)`。最终是一个逻辑值、两个物理副本，局部 offset 都是 19。
- O 面板独立使用 `O[1@gpuid_x]`，把原值从 `(0,1)` 挪到 `(1,1)`。旧设备空了，只剩一个物理副本，局部 offset 仍是 19。
- 收尾保留 R4 offset `0,32,64,96` 和对照：R 是多个物理位置，O 是移动一个位置且不新增副本。手机保留相同记录，把 R4 副本编号和 offset 放到两个面板下方。

### 公式与符号

$$base=S[(2,4,8):(1@gpuid_y,8@m,1@m)]$$

$$m=2\cdot8+3=19$$

$$R[2:1@gpuid_x]:\quad D_R=\{(0,1),(1,1)\},\qquad |D_R|=2$$

$$O[1@gpuid_x]:\quad D_O=\{(1,1)\},\qquad |D_O|=1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $m$ | 设备内的局部线性 offset | base 布局中的 `row×8+col` |
| $@gpuid_x$ | 本例 R 和 O 沿其移动的设备轴 | 固定来源的 GPU-mesh 例子 |
| $@gpuid_y$ | base 布局使用的设备轴 | 固定来源的 base 布局 |
| $r$ | 独立的副本编号 `0…n−1`；R4 用 `0,1,2,3`，mesh R2 用 `0,1` | 固定来源的 `R[n:s@axis]` 定义 |
| $D_R$ | replication 后持有该值的设备集合 | R 面板 |
| $D_O$ | 固定 offset 后持有该值的设备集合 | O 面板 |
| $\lvert D_R\rvert$ | replication 后的物理副本数，2 | R 面板的两张设备卡 |
| $\lvert D_O\rvert$ | offset 后的物理副本数，1 | O 面板的一张非空设备卡 |

在 `R[4:32@TLane]` 中，4 给出副本编号 `r=0,1,2,3`，32 是 TLane 位置之间的步长，所以得到 `0,32,64,96`。在 `R[2:1@gpuid_x]` 中，2 是副本编号个数，1 是编号之间沿 `@gpuid_x` 的步长，所以 `r=0` 和 `r=1` 得到 x 位置 0 和 1。在 `O[1@gpuid_x]` 中，1 是沿该轴的一次固定平移。R 增加物理位置，不增加逻辑数据；O 改变位置，不新增副本。

### 代入图上的数

- 通用 replication 例：`R[4:32@TLane]`，副本编号 `0,1,2,3`，TLane offset `0,32,64,96`，四个物理副本。
- mesh：`2 × 2 = 4` 个设备，每个用 `(x,y)` 命名。
- 共同输入：`(y,row,col)=(1,2,3)`，所以 `gpuid_y=1`、`m=2×8+3=19`。
- base：设备 `(0,1)`，局部 offset 19。
- replication：设备 `(0,1)` 和 `(1,1)`，两个物理副本，局部 offset 都是 19。
- offset：只有设备 `(1,1)`，一个物理副本，局部 offset 为 19；`(0,1)` 为空。

### 来源与范围

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:310-361` 和 `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:355-420` 在固定提交中定义 R 记号和这个 GPU-mesh 对照。本步直接使用来源中的例子。R4 例子背后的 scale-factor 值和广播指令不在本步展开，只展示其副本编号和 offset。真实多 GPU 执行、通信成本和性能不在本步展开。本例没有运行模型或 GPU。

### 接下来

本部分到此闭环。一个逻辑值有多个物理副本时用 R；一个位置发生平移且不新增副本时用 O。这里不承诺后续章。
