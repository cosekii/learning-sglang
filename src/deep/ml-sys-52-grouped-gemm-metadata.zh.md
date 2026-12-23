## 第 1 步 · 两个 token 产生四条 route

> **一句话：** 每个 token 选择两个 expert，所以两个 token 产生四条 route，原顺序没有按 expert 分组。

### 图上是什么

- 这是新的构造例：`T=2` 个 token，top-k 为 `S=2`。输入 `topk_ids=[[0,1],[1,0]]` 保存 expert 选择。一条 route 是一次 expert 选择。choice 表示一个 token 的第几个选择，卡片写成 `choice 0` 和 `choice 1`。
- token 0 提供 `r0：token 0、choice 0 → E0` 和 `r1：token 0、choice 1 → E1`。token 1 提供 `r2：token 1、choice 0 → E1` 和 `r3：token 1、choice 1 → E0`。每一相读取一条已经保存的 route，不是 token 在动画里新写一条。
- 原 expert 顺序是 `E0、E1、E1、E0`，没有按 expert 分组。最后数出每个 expert 各两条。这些计数决定下一步预留多少行。
- 收尾给出完整交棒：`counts [2,2] → expert_offsets [0,2,4]`，算式是 `0+2=2` 和 `2+2=4`。E0 用第 0–1 行，E1 用第 2–3 行。地图把后续步骤标为待做。蓝色一次只标一条新 route 或计数，收尾也有蓝色标记。reduced-motion 直接显示同一组末相记录。

### 公式 + 符号表

$$R=T\times S,\qquad i=t\times S+s,\qquad c_e=\sum_{i=0}^{R-1}\mathbf{1}[\texttt{topk\_ids}[i]=e]$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $T$ | 输入 token 数 | 构造值 2 |
| $S$ | 每个 token 的 expert 选择数，即 top-k | 构造值 2 |
| $R$ | route 总容量 | $T\times S=4$ |
| $i$ | 展开后的 route 编号 | 图上的 `r0` 到 `r3` |
| $t,s$ | token 编号和 choice 编号 | 每张 route 卡 |
| $e$ | 本地 expert 编号 | 图上的 `E0` 或 `E1` |
| $c_e$ | 选择 expert $e$ 的 route 数 | 数四张卡片 |
| `topk_ids` | 每对 `(token, choice)` 保存的 expert 选择 | 图上的输入行 |
| $\mathbf{1}[\cdot]$ | 条件成立时为 1，否则为 0 | 上面的计数规则 |

### 代入图上的数

| 展开的 route | 推导 | token 和 choice | expert |
|---|---|---|---|
| `r0` | $i=0=0\times2+0$ | token 0、choice 0 | E0 |
| `r1` | $i=1=0\times2+1$ | token 0、choice 1 | E1 |
| `r2` | $i=2=1\times2+0$ | token 1、choice 0 | E1 |
| `r3` | $i=3=1\times2+1$ | token 1、choice 1 | E0 |

因此 $R=2\times2=4$；`r0、r3` 给出 $c_0=2$，`r1、r2` 给出 $c_1=2$。交棒再算 `0+2=2` 和 `2+2=4`，得到 `expert_offsets=[0,2,4]`。这些只是计数和行编号，不是 FLOPs、字节、延迟或实测加速比。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:109-132` 从输入张量得到 token 数、top-k 和 hidden 维度。
- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:17-47` 统计每个 expert 的 route 数，并写入后续使用的两组 problem size。
- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:48-66` 计算交棒中的 offset。`cutlass_prepare_moe_input.cuh:71-101` 用 `i / topk` 找回 token，本例按整数除法展示。

**不在本步深入展开：**route map、problem size、stride、GEMM 执行、post-reorder、DeepEP、tile 调度、精度和性能。本章只讲标准 CUDA 路径。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 2 步沿用同一组计数，展示 `expert_offsets=[0,2,4]` 怎样划出两段打包行区间：E0 拥有 `[0,2)`，E1 拥有 `[2,4)`。

## 第 2 步 · 累计计数变成打包行区间

> **一句话：** 从 0 开始，逐个加上 expert 的 route 数，就得到它的第一行和最后一行之后的位置。

### 图上是什么

- 第 1 步留下 `counts=[2,2]` 和四个打包行槽。新的记录是 `expert_offsets`，也就是累计的 route 数。它描述行位置，不是 token 的值。
- 三张 offset 卡依次出现。`offset[0]=0` 标出打包缓冲区的起点。`offset[1]=0+2=2` 是 E0 区间的终点，所以 E0 拥有 `[0,2)`，即第 0、1 行。`offset[2]=2+2=4` 是 E1 区间的终点，所以 E1 拥有 `[2,4)`，即第 2、3 行。
- 区间写法含起点、不含终点，所以 `[0,2)` 有两行，不是三行。单独的末相保留 `expert_offsets=[0,2,4]`，并给总结加蓝色标记。在此之前，蓝色一次只标一个 offset。reduced-motion 保留三张卡和同一末行。

### 公式 + 符号表

$$o_0=0,\qquad o_{e+1}=o_e+c_e,\qquad \texttt{rows}_e=[o_e,o_{e+1})$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $o_e$ | expert $e$ 的第一行 | 图上的 `expert_offsets[e]` |
| $c_e$ | 分给 expert $e$ 的 route 数 | 第 1 步的计数，都为 2 |
| $\texttt{rows}_e$ | expert $e$ 拥有的半开区间 | 两张区间卡 |
| $[a,b)$ | 包含 $a$，不包含 $b$ | 图上的白话规则 |

### 代入图上的数

| 卡片 | 代入 | 得到的区间 |
|---|---|---|
| `offset[0]` | 初值 $o_0=0$ | 打包行从 0 开始 |
| `offset[1]` | $o_1=0+2=2$ | E0 拥有 `[0,2)`：第 0、1 行 |
| `offset[2]` | $o_2=2+2=4$ | E1 拥有 `[2,4)`：第 2、3 行 |

最后的 offset 是有效 route 总数 $2+2=4$。两次 GEMM 后续只接收起点 `expert_offsets[:-1]=[0,2]`；这里先点名消费者，第 5 步再使用。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:48-66` 先把 offset 设为 0，再累加每个 expert 的计数，保存前缀和。
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:201-248` 把 `expert_offsets[:-1]` 交给两次 GEMM，把 `expert_offsets[-1:]` 交给中间量化。

**图外推导 · 未画出：**若某个 expert 的 $c_e=0$，它得到空区间 $[o_e,o_e)$，没有行。前缀循环支持这种情况；本例的两个 expert 都不是空的。

**不在本步深入展开：**route 获取顺序、problem size、stride、指针计算、post-reorder、DeepEP、tile 调度和性能。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 3 步使用这些区间和一个可行的构造游标顺序，形成 `c_map=[0,2,3,1]`。它不保证原子游标在运行时总产生同样的 expert 内顺序。

## 第 3 步 · 每条 route 领取一个打包行

> **一句话：** 每个 expert 把自己的 route 放进连续的行，`c_map` 记下原来的每条 route 分到哪一行。

### 图上是什么

- 第 2 步把第 0–1 行留给 E0，把第 2–3 行留给 E1。新记录是 `c_map`：`c_map[route]` 给出这条 route 的打包行。route 属于哪个 expert 由第 1 步决定。
- 每个 expert 都有一个下一个空行，源码把这个计数器叫作 `cursor`。构造顺序先让 `r0`、`r3` 领取 E0 的行，再让 `r1`、`r2` 领取 E1 的行。这个顺序可行，但实现不保证运行时一定照此领取。
- 每张新卡片保留 route、原 token、打包行和该 expert 的下一个空行。例如，`r3` 领取第 1 行后，E0 的下一个空行从 1 变成 2，区间就满了。蓝色一次只标一张新 route 卡。
- 末相用蓝色方块标出总结，按原 route 顺序 `r0、r1、r2、r3` 读出 `c_map=[0,2,3,1]`，打包行顺序则是 `r0、r3、r1、r2`。`gateup_input` 的布局是 FP8 `[4,256]`：两个 token 形成 `2×2=4` 行，构造行宽为 256。图上只推布局，没有算出 FP8 数值。reduced-motion 保留同一组记录。

### 公式 + 符号表

对构造串行顺序中的一条 route：

$$d_i=\texttt{cursor}_{e_i},\qquad \texttt{c\_map}[i]=d_i,\qquad \texttt{cursor}_{e_i}\leftarrow d_i+1$$

实现用一个 `atomicAdd` 领取旧值并推进计数器。公式把这两个效果分开写出，便于看清行号怎样产生。

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $i$ | 原 route 编号 | 第 1 步的 `r0` 到 `r3` |
| $e_i$ | route $i$ 选择的 expert | 第 1 步保存的 `topk_ids` |
| $d_i$ | 分给 route $i$ 的打包行 | 新出现的 route 卡 |
| $\texttt{cursor}_{e_i}$ | expert $e_i$ 的下一个空行 | 初值是第 2 步的 `expert_offsets[e_i]` |
| `c_map` | 原 route 到打包行的映射 | 末相总结 |

### 代入图上的数

| 揭示顺序 | expert 和旧 cursor | 写入映射 | 下一个空行 | 原 token |
|---|---|---|---|---|
| `r0` | E0，0 | `c_map[0]=0` | 1 | token 0 |
| `r3` | E0，1 | `c_map[3]=1` | 2，区间已满 | token 1 |
| `r1` | E1，2 | `c_map[1]=2` | 3 | token 0 |
| `r2` | E1，3 | `c_map[2]=3` | 4，区间已满 | token 1 |

按原 route 顺序读取这些写入，就得到 `c_map=[0,2,3,1]`。每个分到的行都在对应 expert 的区间内，两条 route 不会共用一行。因此，打包缓冲区的四行依次是 `r0、r3、r1、r2`。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `complete_route_maps` 在 `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:71-102` 给每个 expert 一个块内 cursor，初值为 `expert_offsets[expert]`。`atomicAdd` 返回目标行并推进 cursor。`output_permutation[i]=destination` 就是图上的 `c_map`，`input_permutation[destination]=i/topk` 则保留卡片上的 token 身份。
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:149-184` 分配 `c_map` 并命名为 `src2dst`，再按 `[m*topk,k]` 分配 FP8 `gateup_input`，调用 pre-reorder。
- `python/sglang/kernels/ops/moe/ep_moe_kernels.py:294-362` 读取 `src2dst`，把每个有效 token 行写到目标位置。

**图外推导 · 未画出：**反向的「目标行到 token」记录叫作 `a_map`。非法 expert ID 和未用容量的尾部不在本例中，因为本例的 ID 全部有效且容量刚好用完。两个独立的 expert 块可以按另一个可行顺序领取各自区间内的行。

**不在本步深入展开：**单独的 `a_map` 舞台记录、problem size、GEMM 执行、post-reorder、DeepEP、tile 调度、量化算术和性能。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 4 步沿用每个 expert 各有两条 route 的计数，为两次 GEMM 各写一组三个数的 problem size。

## 第 4 步 · 两组尺寸描述两次 GEMM

> **一句话：** 每个 expert 的 route 数和两层宽度组成两组三数记录，分别描述两次矩阵乘法。

### 图上是什么

- 第 1 步给出 `counts=[2,2]`。图上写明每行 gate/up 输入有 `H=256` 个值，每行 down 输入有 `I=128` 个值。每个 expert 占一行，每行装三个整数。
- 第 51 章第 6 步已经用过这两次 GEMM。图上的回顾行说明：GEMM 把输入乘权重，再累加乘积。新的 `problem_sizes` 记录依次保存 `[每条 route 的输出数, route 数, 每个输出累加的乘积数]`。
- gate/up GEMM 生成两个 I 宽的部分，分别叫 gate 和 up。它的规则是 `[2I,routes,H]`，图上算出 `I gate + I up = 2×128 = 256`。两个 expert 的行都是 `[256,2,256]`：两条 route、每条 route 的 256 个输出值，以及每个输出累加的 256 个乘积。
- down GEMM 返回 H 个输出值。规则 `[H,routes,I]` 产生两行 `[256,2,128]`，所以每个输出改为累加 128 个乘积。末相的蓝色方块标出第二组记录完成。桌面和手机的收尾行动行都说下一步要定位数据。
- 各相一次只改一份记录：共同输入、第一组规则、第一组数值、第二组规则、第二组数值。reduced-motion 直接保留两组完整记录。

### 公式 + 符号表

$$P^{(1)}_e=[2n,c_e,k]=[2I,c_e,H],\qquad P^{(2)}_e=[k,c_e,n]=[H,c_e,I]$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $P^{(1)}_e$ | expert $e$ 的 gate/up 问题尺寸行 | 图上的 `problem_sizes1[e]` |
| $P^{(2)}_e$ | expert $e$ 的 down 问题尺寸行 | 图上的 `problem_sizes2[e]` |
| $e$ | 本地 expert 编号 | 第 1 步的 E0 和 E1 |
| $c_e$ | 分给 expert $e$ 的 route 数 | 第 1 步的计数，两个 expert 都是 2 |
| $n$ | intermediate 宽度，图上记作 $I$ | 构造值 128 |
| $k$ | hidden 宽度，图上记作 $H$ | 构造值 256 |
| $I$ | intermediate 宽度 | 图上的输入行 |
| $H$ | hidden 宽度 | 图上的输入行 |

### 代入图上的数

| 记录 | 代入 | E0 行 | E1 行 |
|---|---|---|---|
| gate/up | $[2I,c_e,H]=[2\times128,2,256]$ | `[256,2,256]` | `[256,2,256]` |
| down | $[H,c_e,I]=[256,2,128]$ | `[256,2,128]` | `[256,2,128]` |

因此 `problem_sizes1=[[256,2,256],[256,2,256]]`，`problem_sizes2=[[256,2,128],[256,2,128]]`。两者都是两行三列。这些数是矩阵尺寸，不是矩阵算出的值。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:109-132` 从第一份打包权重得到 `k`，从第二份打包权重得到 `n`。本构造例中 `k=H=256`，`n=I=128`。
- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:17-47` 的 `count_expert_routes` 为两组记录写入 route 数、输出宽度和归约宽度。转置问题尺寸时，route 数列是 1，输出宽度列是 0。
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:149-166` 用 `transpose_problem_sizes=True` 调用准备函数。`cutlass_w4a8_moe.py:201-248` 随后把 `problem_sizes1` 交给 gate/up GEMM，把 `problem_sizes2` 交给 down GEMM。

**图外推导 · 未画出：** 两组记录的类型都是 `int32`，形状都是 `[E,3]=[2,3]`。固定调用使用 `transpose_problem_sizes=True`，把 route 数放在第 1 列，输出宽度放在第 0 列。图上展示算出的数，不展示类型或 flag。

**不在本步深入展开：** stride、矩阵起始地址、GEMM 算术、post-reorder、DeepEP、CUTLASS tile 调度、数值精度和性能。图上只推导元数据。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 5 步保留这些矩阵尺寸，加入 stride 记录和 expert offset，定位每个 expert 的输入、权重和输出数据。

## 第 5 步 · 布局间距与矩阵起点

> **一句话：** stride 记录说明怎样在矩阵里移动，行 offset 和 expert ID 决定输入、权重和输出从哪一格开始。

### 图上是什么

- 第 4 步给出 `H=256`、`I=128` 和 `expert_offsets[:-1]=[0,2]`。图上把 stride 解释为下一个索引要移动的格数，把 start 解释为 expert 的第一格。脚注限定这些是 CUTLASS 记录，不是字节 stride 或 `PyTorch.stride()`。标签还说明 `int64` 是 64 位整数，`[2,3]` 是两个 expert 行各有三格。同一条记录的六格填同一个数。
- 四相依次展示共用同一张量的记录。`a_strides1 = b_strides1` 和 `a_strides2 = b_strides2` 对应输入和打包权重，`c_strides1 = s_strides13` 和 `c_strides2 = s_strides2` 对应输出和 scale。标签还定义 `A1`、`B1`、`C1` 分别是 gate/up 输入、权重和输出的第一格，`s` 是 scale，`e` 是 expert ID。桌面显示完整名称和用途，手机把同一组名称拆成两行。
- 填充数来自矩阵宽度。第一次 GEMM 的两组记录都填 256，第二次的输入和权重记录填 128，输出和 scale 记录填 256。蓝色一次只标一组记录。
- 末相计算 gate/up GEMM 的起点。起点是从张量第一格起数的元素偏移，不是字节地址。offset 去掉末尾的总数 4 后，E0 的 `start=0`，E1 的 `start=2`，所以 E0 的 `A1`、`B1`、`C1` 都留在第一格。`a1` 和 `out1` 两行说明下一行要移动 256 格，因此 E1 在两行之后要移动 512 格。
- 打包权重行先推导 `H×(2I)÷2=H×I`，再代入 E1 的 `1×256×256÷2=32,768`。图上按打包的 int8 槽计数，每槽装两个 4-bit 权重。输入从 `A1+512` 开始，打包权重从 `B1+32,768` 开始，输出从 `C1+512` 开始；输入按 FP8 值计数，输出按 BF16 值计数。reduced-motion 保留同一组记录和代入结果。

### 公式 + 符号表

固定实现的标准 CUDA 路径中，两次二维 grouped GEMM 都使用下面的规则：

$$o_e=\texttt{expert\_offsets}[e],\qquad a_e=A+o_eK,\qquad b_e=B+\frac{eKN}{2},\qquad out_e=C+o_eN$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $e$ | 本地 expert ID | 第 1 步的 E0 或 E1 |
| $o_e$ | expert $e$ 的第一条打包行，图上叫 `start` | `expert_offsets[:-1]=[0,2]` |
| $K$ | 归约宽度 | gate/up 用 $H=256$，down 用 $I=128$ |
| $N$ | 输出宽度 | gate/up 用 $2I=256$，down 用 $H=256$ |
| $A,B,C$ | 输入、打包权重和输出张量的第一格 | 源码中的 `a_base_as_int`、`b_base_as_int` 和 `out_base_as_int` |
| $a_e,b_e,out_e$ | expert $e$ 的输入、打包权重和输出起点 | 源码中的 `a_offsets`、`b_offsets` 和 `out_offsets` |
| $\frac{eKN}{2}$ | expert $e$ 之前占用的打包 int8 槽数 | 两个 4-bit 权重共用一个 int8 槽 |

对 gate/up，$K=H$、$N=2I$，所以权重规则可化简为 $b_e=B+eHI$。图上的 `b1` 行展示这个化简，`a1` 和 `out1` 两行则用每行 256 格代入 E1 的两行偏移。加号表示按各张量自己的元素类型移动若干格，不是增加字节数，也不是算出一个数值硬件地址。

### 代入图上的数

| stride 记录对 | 填充数推导 | 两个 expert 行各自的三个数 |
|---|---|---|
| `a_strides1 = b_strides1` | $H=256$ | `[256,256,256]` |
| `c_strides1 = s_strides13` | $2I=2\times128=256$ | `[256,256,256]` |
| `a_strides2 = b_strides2` | $I=128$ | `[128,128,128]` |
| `c_strides2 = s_strides2` | $H=256$ | `[256,256,256]` |

E0 的 `start=0`、`e=0`，所以三项偏移都是 0。E1 在 gate/up GEMM 中的起点如下：

| 矩阵起点 | 代入 | 元素偏移 |
|---|---|---:|
| 输入 | `A1 + 2×256 = A1+512` | 512 个 FP8 值 |
| 打包权重 | `B1 + 1×256×256÷2 = B1+32,768` | 32,768 个 int8 槽 |
| 输出 | `C1 + 2×(2×128) = C1+512` | 512 个 BF16 值 |

权重代入使用 $H\times(2I)\div2=256\times256\div2=256\times128=32,768$。这些计算只定位元素格，没有执行矩阵乘法。

**图外推导 · 未画出：**同一组源码规则也给出 E1 的 down-GEMM 起点。代入 $K=I=128$、$N=H=256$，输入从 `A2+2×128=A2+256` 开始，打包权重从 `B2+1×128×256÷2=B2+16,384` 开始，输出从 `C2+2×256=C2+512` 开始。舞台只保留一组完整代入，避免同时展示两套计算。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/quantization/w4afp8.py:213-243` 用 `torch.full` 创建四条 `int64 [E,3]` 记录，并设置图上的四个别名。
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:201-248` 分配 `c1` 和 `c2`，再把 `expert_offsets[:-1]`、problem size 和 stride 记录交给两次 grouped GEMM。
- `python/sglang/kernels/aot/csrc/moe/cutlass_moe/w4a8/w4a8_get_group_starts.cuh:27-34` 用 expert 行偏移、expert ID、$K$ 和 $N$ 计算输入、打包权重和输出起点。

**不在本步深入展开：**scale 指针起点、三维起点路径、GEMM 算术、post-reorder、DeepEP、CUTLASS tile 调度、数值精度和性能。图上只推导元数据。本例没有运行模型、checkpoint、kernel 或 GPU。

### 接下来

第 6 步让打包行在两次 GEMM 中保留身份，再用 `c_map=[0,2,3,1]` 和保存的 top-k 权重，把四行结果合成两个 token 输出。

## 第 6 步 · 加权结果回到原 token

> **一句话：** post-reorder 按 `c_map` 找回每个选择对应的打包结果行，乘保存的路由权重，再按原 token 求和。

### 图上是什么

- 第 5 步定位了矩阵。本步反向使用第 3 步的 `c_map=[0,2,3,1]`：对一个 token 保存的选择，`c_map` 找到这个选择对应的打包行。`topk_weights=[[0.25,0.75],[0.5,0.5]]` 给每个选择一份权重，`routed_scaling_factor=1` 再乘最后的总和。post-reorder 就是这次查行、FP32 加权求和，以及回到原 token 顺序。
- 把第 51 章第 6 步的形状链用于本章的四条 route，末端是 BF16 `c2 [4,256]`。四张 `c2` 卡是构造的教学数值，不是实测 GEMM 结果。每张卡只写 256 个值中的第一个：第 0–3 行依次是 `8、4、0、2`，其余 255 个值没有指定。桌面把每个值标为构造值，手机由顶部和脚注说明同一边界。
- 每一相只揭示一行 `c2`。卡片保留 route 和原 token：第 0 行是 `r0→t0`，第 1 行是 `r3→t1`，第 2 行是 `r1→t0`，第 3 行是 `r2→t1`。蓝色只标新卡片。手机用较短标签保留相同身份和数值。
- 随后 token 0 用权重 0.25、0.75 读取第 0、2 行，首值得到 2；token 1 用权重 0.5、0.5 读取第 3、1 行，首值得到 3。两个 token 各得到一张输出卡，顺序回到原 token。桌面在算式上方另写 route、行号和权重；手机由顶部 `c_map`、权重行和四张卡保留这些输入。
- 实现把 BF16 输入值和路由权重转成 FP32，用 FP32 累加，给总和乘 `routed_scaling_factor`，再转成输出 dtype。本例输出 dtype 是 BF16。最后的记录是 BF16 `[2,256]`，首值为 `[2,3]`。`StandardCombineInput` 包装它，`StandardDispatcher.combine` 取出其中的 hidden states，交给模型的前向路径。
- 末相保留四行输入、两条算式、消费者和完整的六步地图。reduced-motion 不做逐相揭示，直接显示同一组末相记录。本步是全章末步，因此收束这条路径，不再给下一章留问题。

### 公式 + 符号表

对 token $t$ 的输出元素 $j$：

$$r=tS+s,\qquad d_{t,s}=\texttt{c\_map}[r]$$
$$z_{t,j}=\sum_{s=0}^{S-1}w_{t,s}\,\operatorname{FP32}(\texttt{c2}[d_{t,s},j])$$
$$\texttt{output}[t,j]=\operatorname{BF16}(\lambda z_{t,j})$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $t,s$ | 原 token 编号和它的 choice 编号 | 第 1 步的 route 记录 |
| $S$ | 每个 token 的选择数 | 构造值 2 |
| $r$ | 展开后的原 route 编号 | $tS+s$ |
| $d_{t,s}$ | token $t$ 的第 $s$ 个选择对应的打包行 | 第 3 步的 `c_map` |
| $\texttt{c2}[d,j]$ | 打包 BF16 结果第 $d$ 行的第 $j$ 个值 | 构造的 `c2` 卡 |
| $w_{t,s}$ | 这个选择的路由权重 | 图上的 `topk_weights` |
| $z_{t,j}$ | 最后乘系数和转类型前的 FP32 加权和 | 源码中的 `sum_vec` |
| $\lambda$ | `routed_scaling_factor` | 图上的构造值 1 |
| $j$ | 一行 256 个值中的位置 | 图上代入 $j=0$，即首值 |
| $\texttt{output}[t,j]$ | 按原 token 顺序放置的 BF16 hidden-state 值 | `output`，再交给 `StandardCombineInput` |

### 代入图上的数

| token | route 查行和权重 | 首值代入 | 输出首值 |
|---|---|---|---:|
| 0 | `r0→c2[0]`，权重 0.25；`r1→c2[2]`，权重 0.75 | $1\times(0.25\times8+0.75\times0)=2$ | 2 |
| 1 | `r2→c2[3]`，权重 0.5；`r3→c2[1]`，权重 0.5 | $1\times(0.5\times2+0.5\times4)=3$ | 3 |

两条计算只给出 `output[0][0]=2` 和 `output[1][0]=3`。形状推导给出两行各 256 个 BF16 值，但构造例没有指定其余值。`StandardDispatcher.combine` 把得到的 `[2,256]` hidden-state 张量交回模型。

### 出处与边界

实现出处全部固定为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`：

- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:250-265` 用 `empty_like(a)` 分配 `output`，把 `c2`、`src2dst`、保存的 ID、权重和 `routed_scaling_factor` 传给 `post_reorder_for_cutlass_moe`。
- `python/sglang/kernels/ops/moe/ep_moe_kernels.py:1344-1389` 按原 token 分别读取 `src2dst`，把输入和权重转成 FP32，累加 `sum_vec`，乘路由系数，再按输出 dtype 保存。`ep_moe_kernels.py:1392-1417` 启动这个 post-reorder kernel。
- `python/sglang/srt/layers/quantization/w4afp8.py:302-338` 把结果装进 `StandardCombineInput`；`routed_scaling_factor or 1.0` 给出本例的系数 1。
- `python/sglang/srt/layers/moe/token_dispatcher/standard.py:81-89,304-316` 定义 `StandardCombineInput`，并在 `combine` 中取出 hidden states。`python/sglang/srt/layers/moe/fused_moe_triton/layer.py:1832-1846,1893-1906` 给出交回模型前向路径的消费者链。

**图外推导 · 未画出：**kernel 会跳过负数和非本地 expert ID。本例四个 ID 都是有效的本地选择，所以四条 route 都参与求和。空 token 集、padding 和被丢弃的 route 不在本例中。

**不在本步深入展开：**GEMM 数值执行、其余 255 个输出值、非法 route 示例、DeepEP、CUTLASS tile 调度、精度和性能。四个首值是为了手算而构造的，不是模型、checkpoint、kernel 或 GPU 算出的。

### 接下来

本章到此结束。检查这条元数据路径时，把一个选择依次对到计数、打包区间和 `c_map` 行，再核对两组 GEMM 记录，以及它加权回到原 token 的结果。没有后续教程步骤链接。
