## 第 1 步 · 一小块数变成 128 个行段

> **一句话：** 第 45 章的 C0 要从内存取 A0；这个新的 `128 × 64` 例子展示同样的寻址问题：16 KiB 分成 128 个行段，起点相隔 8,192 B。

### 图上是什么

- 标题和 caption 接着第 45 章的 A0→C0 问题：矩阵计算 `C0 = A0 × B0` 需要它的 A0 tile。本章用一个**更大的新构造 A0**开始回答，舞台也明确标出。它不是第 45 章的 `4 × 2` A0。舞台先点名消费者和搬运 tile 的原因，再把共同的问题单独看清：计算使用 tile 之前，怎样找到它的各个行段。
- tile 是一小块数。这个 tile 有 128 行，编号从 0 到 127，每行只选前 64 个数。每个数占 2 bytes。global memory 是芯片的大存储。图按「存完一整行，再存下一行」排列，所以未选中的列占据选中行段之间的地址。
- 来源给出 `K = 4,096` 和 fp16 每个数占 2 bytes，没有给完整 A 的行数。本例明确把完整 A 构造为 `128 × 4,096`。`start` 是第一个数的地址。每个 `start + …` 都是从这个地址开始算的偏移。
- 第 0 行贡献一个 128-byte 段，写成 `start + 0 B`。第 1 行从 `start + 8,192 B` 开始。起点距离是下一行起点减去这一行起点。桌面和手机都写出 `4,096 × 2 B = 8,192 B`，也都写出选中段之间其他列的 `8,192 − 128 = 8,064 B`。
- 第 2 到 127 行重复同一规则。舞台保留第 0、1、2、127 行，用省略号表示第 3 到 126 行的另外 124 段，总共 128 段。段是这笔逻辑账里的连续地址区间，不代表一次硬件 transaction。桌面和手机各有一个蓝色图例；每次只把正在算的一个部分标蓝，最后标蓝的是跨度计算。
- **tile 字节**只数选中的数：16,384 B，即 16 KiB。**首→尾（含间隔）**从第一个选中字节算到最后一个选中字节，并且包含未选列。这是两个不同的量；第二个不是 tile 的数据量，也不是实际搬运字节数。
- 桌面写出完整跨度算式：`127 × 8,192 + 128 = 1,040,512 B ≈ 0.992 MiB`。手机用 `首→尾（含间隔）= 127×8,192+128 ≈ 0.992 MiB` 保留相同输入和对照，只给约数 MiB，不重复精确字节结果。脚注说明 1 KiB 是 1,024 B，1 MiB 是 1,048,576 B。
- 收尾问哪份保存的规则能找到每行的起点。本步只展示寻址问题，还没有引入 descriptor 或拷贝指令。

### 公式和符号

$$\operatorname{addr}(c,r)=\operatorname{start}+c\times2+r\times8{,}192$$

$$0\le r<128,\qquad0\le c<64$$

$$D_{\mathrm{row}}=64\times2=128\ \text{B},\qquad S=4{,}096\times2=8{,}192\ \text{B}$$

$$P=128\times128=16{,}384\ \text{B}=16\ \text{KiB}$$

$$L=127\times8{,}192+128=1{,}040{,}512\ \text{B}\approx0.992\ \text{MiB}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c,r$ | 选中 tile 内的列和行 | 前 64 列和第 0–127 行 |
| $\operatorname{start}$ | A 第一个数的地址 | 图上的 `start = 第一个数的地址` |
| $\operatorname{addr}(c,r)$ | 一个选中数的 global-memory 地址 | 按行存储和每个数 2 B |
| $D_{\mathrm{row}}$ | 一个选中行段的字节数 | 64 个数 × 2 B |
| $S$ | 下一行起点减去这一行起点 | 完整 A 每行 4,096 个数 × 2 B |
| $P$ | tile 字节，不含未选列 | 128 段 × 128 B |
| $L$ | 从第一个到最后一个选中字节的地址范围，包含间隔 | 最后一行偏移 127S，再加最后 128 B |

后面的 descriptor 词汇把 `base` 对应到图上的 `start`，把 `stride` 对应到起点距离，把 `payload` 对应到 tile 字节。这些技术名留到下一步；本步用白话标签讲同一笔账。

### 代入图上的数

| 选中行 | 起点算式 | 相对 start 的偏移 | 段长 |
|---|---:|---:|---:|
| 0 | $0\times8{,}192$ | 0 B | 128 B |
| 1 | $1\times8{,}192$ | 8,192 B | 128 B |
| 2 | $2\times8{,}192$ | 16,384 B | 128 B |
| 127 | $127\times8{,}192$ | 1,040,384 B | 128 B |

相邻选中段之间的未选间隔是 $8{,}192-128=8{,}064$ B。最后一段在偏移 $1{,}040{,}384+128=1{,}040{,}512$ B 处结束。tile 字节只数 $128\times64\times2=16{,}384$ 个选中字节。桌面显示精确跨度结果和 MiB 约数；手机显示相同的跨度输入和 MiB 约数，不重复精确字节结果。

### 来源和边界

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:489-501` 在 commit `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 给出 row-major 的 `128 × 64` fp16 tile、`K = 4,096`、128 个 128-byte 段和 8,192-byte 行距。文中「跨越 1 MB」说的是大致地址范围，不是 1 MiB 的 tile 字节。完整 `128 × 4,096` 矩阵和图上的偏移都是本章明确构造的。

规划的 descriptor 讨论固定参考 [NVIDIA PTX ISA 9.5，CUDA 13.5 存档，tensor tiled-mode bounding box](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-tiled-mode-bounding-box)。本步没有声称运行了 TMA 指令，也不展开 descriptor 字段、swizzle、异步完成、cache line、DRAM 流量、带宽或耗时。本例没有运行模型、kernel 或 GPU。

### 接下来

第 2 步引入 descriptor：一份保存 base、global shape、stride 和 tile shape 的寻址规则。独立的 box 起点坐标选出同样的前 64 列 tile。保存的规则重现这些行起点；本步不发起拷贝，本章仍是草稿，没有 ready 的后续章。

## 第 2 步 · descriptor 保存寻址规则

> **一句话：** 主机程序根据 descriptor 字段创建不透明的 tensor map；独立坐标选择两个不同的 tile，但不发起拷贝。

### 图上是什么

- **descriptor** 是保存的寻址规则。舞台上的四字段视图是教学简化，不是编码对象的实际布局。随后标蓝的记录点名创建者：**host program**，也就是在 CPU 上运行的程序，调用 `cuTensorMapEncodeTiled`。这个调用创建 `tensorMap`，一个不透明的 128-byte 对象。**不透明**就是主机程序看不到它编码后的内部字段。主机把 `tensorMap` 交给后续 PTX 指令，由指令消费这个编码对象；descriptor 只是教学视图。
- **B** 是 `A[0,0]` 的首字节地址，使用符号值并按 16 bytes 对齐。`globalDim = {4,096, 128}` 按 descriptor 顺序给出完整形状：先列后行，单位是元素，不是显示顺序的 `128 × 4,096`。
- `globalStrides = {8,192 B}` 是整行跨距，由 `4,096 × 2 B` 得出，不是选中行段后面的 `8,064 B` 未选间隔。
- `boxDim = {64, 128}` 按同样的先列后行顺序给出 tile shape。**tile 起点** 是独立输入 `tensorCoords = {0, 0}`，不是保存的 global stride。右面板保留第 1 步的完整 A 和四个示例行段，寻址公式重现原来的每个行起点。
- 最后标蓝的卡片保持同一个 tensorMap，改用第二个坐标 `tensorCoords = {64, 0}`。它选择第 64–127 列，不再是第 0–63 列。第 0 行起点变成 `B + 64 × 2 B = B + 128 B`；后续行仍加上同一个 8,192 B 跨距的倍数。这是同一份 descriptor 的另一次应用，不是新机制。桌面和手机的终相及 reduced-motion 都保留这个第二坐标。
- 蓝色每次只标一个对象：重复规则、主机创建、首地址与形状、跨距、tile shape 与第一坐标、寻址公式，最后是第二坐标。收尾比较第二坐标，不发起拷贝。整个流程是构造的；没有真正编码 descriptor，也没有发起 `cp.async.bulk.tensor` 或运行 GPU。

### 公式和符号

$$e=2\ \text{B},\qquad S=4{,}096e=8{,}192\ \text{B}$$

$$G=(4{,}096,128),\qquad Q=(64,128),\qquad q_0=(0,0),\qquad q_1=(64,0)$$

$$\operatorname{addr}(c,r)=B+ce+rS$$

$$\operatorname{rowStart}(r)=\operatorname{addr}(0,r)=B+rS$$

$$\operatorname{boxStart}(q_1)=B+64e=B+128\ \text{B}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | `A[0,0]` 的 base 字节地址；使用符号值并按 16 bytes 对齐 | 图上的 `首地址` |
| $e$ | 每个 fp16 值的字节数 | 第 1 步：2 B |
| $S$ | 相邻完整行起点的字节距离 | 图上的 $4{,}096e$ |
| $G$ | `globalDim`，按 descriptor 顺序排列的完整形状 | 图上先 4,096 列，再 128 行 |
| $Q$ | `boxDim`，按 descriptor 顺序排列的 tile 形状 | 图上先 64 列，再 128 行 |
| $q_0$ | 第一个 `tensorCoords`，选择第 0–63 列 | 图上的 $(0,0)$ |
| $q_1$ | 同一 tensorMap 下的第二个 `tensorCoords`，选择第 64–127 列 | 末相卡片上的 $(64,0)$ |
| $\operatorname{boxStart}(q_1)$ | 第二个 tile 第 0 行的起始字节地址 | $B+64e$ |
| $c,r$ | 完整 A 中从 0 开始的列和行，不是 box 内局部坐标 | `globalDim`；第二个 box 从 $c=64$ 开始 |
| $\operatorname{addr}(c,r)$ | 一个选中值的字节地址；图上的 `address(c,r)` | 本例的非交织、逐项遍历布局 |
| $\operatorname{rowStart}(r)$ | 选中行 $r$ 的起始字节地址；图上的 `row start(r)` | 在寻址公式中令 $c=0$ |

这是本例在二维、非交织、逐项遍历条件下的化简，不是交织、非单位遍历步长或其他模式的通用公式。

### 代入图上的数

| 选中起点 | 代入 $B+rS$ | 相对 $B$ 的偏移 |
|---|---|---:|
| 第 0 行，第 0 列 | $B+0\times8{,}192$ | 0 B |
| 第 1 行，第 0 列 | $B+1\times8{,}192$ | 8,192 B |
| 第 2 行，第 0 列 | $B+2\times8{,}192$ | 16,384 B |
| 第 127 行，第 0 列 | $B+127\times8{,}192$ | 1,040,384 B |

第一个选中的 box 覆盖第 0–63 列，落在全局第 0–4,095 列内；覆盖第 0–127 行，落在全局第 0–127 行内，完全没有越界。每个选中行段有 $64\times2=128$ B，与第 1 步一致。

第二个 box 覆盖第 64–127 列，也完全没有越界。它的第 0 行起点是 $B+64\times2=B+128$ B，第 1 行起点是 $B+128+8{,}192=B+8{,}320$ B。只有坐标改变，globalDim、globalStrides 和 boxDim 都不变。

### 实现字段与限制

CUDA Driver API 把编码输入称为 `globalAddress`、`globalDim`、`globalStrides` 和 `boxDim`。`tensorCoords` 是另一层：它属于后续 PTX 拷贝指令，不属于 `cuTensorMapEncodeTiled`。构造值满足文档中的这些条件：

| 字段或条件 | 本例 |
|---|---|
| 维数 | 2，在支持的 1–5 维内 |
| `globalAddress` | 符号 $B$，要求按 16 bytes 对齐 |
| `globalDim` | 4,096 和 128 个元素；均非零且不超过 $2^{31}$ |
| `globalStrides` | 一项，8,192 B；是 16 B 的倍数且小于 $2^{40}$ B |
| `boxDim` | 64 和 128 个元素；均在 1–256 内 |
| box 内层宽度 | $64\times2=128$ B，是 16 B 的倍数 |

`elementStrides = {1,1}` 表示遍历 box 时不跳过元素。这项 **Derived · not drawn／图外推导** 的实现细节不同于 8,192 B 的 global 行距。交织、越界填充和其他遍历模式不在本步展开。

### 来源和边界

[NVIDIA PTX ISA 9.5 §5.5.1](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-dimension-size-format) 定义 tensor 维度和元素大小。[§5.5.3.1](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-tiled-mode-bounding-box) 定义 bounding box 和起始坐标。[§5.5.8](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-tensormap) 定义 128-byte 不透明 tensor map。[CUDA Driver API 13.5 `cuTensorMapEncodeTiled`](https://docs.nvidia.com/cuda/archive/13.5.0/cuda-driver-api/cuda_driver_api/group__CUDA__TENSOR__MEMORY.html#group__cuda__tensor__memory_1gaa7c7d2aaac9e49294304e755e6f341d7) 给出上文使用的字段顺序、单位和限制。`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:501` 说明保存 descriptor 的动机；后面的拷贝与 swizzle 讨论不在本步展开。

**不在本步深入展开：** tensor map 的二进制布局、swizzle 选择、shared-memory 布局、`cp.async.bulk.tensor`、异步完成、cache line、DRAM transaction、带宽和耗时。主机创建顺序是构造流程；本例没有真正编码 descriptor，也没有发起拷贝、模型、kernel 或 GPU。

### 接下来

第 3 步引入消费者：`cp.async.bulk.tensor` 在 `tensorCoords = {0, 0}` 使用保存的 descriptor，把 128 个分开的行段收进芯片内小存储中的一个 16 KiB tile。

## 第 3 步 · 一条指令收拢整个 tile

> **一句话：** `cp.async.bulk.tensor` 在 `(0,0)` 使用第 2 步的 descriptor，把全部 128 个分开的行段搬进芯片内小存储，组成一个 16 KiB tile。

### 图上是什么

- **TMA** 是 tile 搬运硬件，按保存的规则拷贝整个 tile。舞台沿用第 2 步的 **descriptor**，不为同一份规则再起一个名字。独立的 tile 起点仍是 `(0,0)`。舞台只写「一条拷贝指令」。实现名 `cp.async.bulk.tensor` 留在图外出处里，让 TMA 成为本步唯一的新术语。
- 首先标蓝的是保存的规则，随后指令标蓝，发起**一次整个 tile 的拷贝**。它不是每行或每个数都执行一条指令。**一条指令不等于一次内存访问。**内存访问是硬件的一次读或写。一条程序指令可以引起多次这样的访问，图上没有显示或计算次数。
- 同一个 tile 小包从 global memory 出发，经过 TMA 面板，最后进入芯片内的小存储。global memory 是第 1 步的大存储，小存储供后续 tile 计算读取。小包移动展示方向和位置，不是实测硬件时间线。
- 收拢后，目的地有 128 行，每行 128 B，共 16,384 B = 16 KiB，并保留同样的行列标签。这个逻辑视图没有指定物理存储顺序，也没有声称未经 swizzle。源地址跨度里未选中的列不会被搬进 tile。
- 收尾把指令与内存访问的区别放在结果旁：分开的行段组成一个 16 KiB tile。本步不引入异步完成、完成信号或何时允许读取。

### 公式和符号

$$Q=(64,128),\qquad q=(0,0),\qquad C=1$$

$$P=128\times(64\times2)=16{,}384\ \text{B}=16\ \text{KiB}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $Q$ | tile 的形状：64 列、128 行 | 第 2 步的 `boxDim`，由这条指令继续使用 |
| $q$ | tile 的起始列和行 | 图上的 tile 起点 `(0,0)` |
| $C$ | 发出的拷贝指令数 | 图上的 `1 次拷贝 · 整个 tile` |
| $P$ | 选中的数据字节，不含未选源列 | 图上 128 行 × 128 B |

源地址跨度 `127 × 8,192 + 128 = 1,040,512 B` 不是 $P$。拷贝仍只选同一个 16 KiB tile，不选跨度里的所有未选列。

### 代入图上的数

| 动画相位 | 拷贝对象 | 芯片内的小存储 |
|---|---|---|
| 保存规则 | 小包在 global memory，规则在指令旁 | 等待拷贝，不要读取 |
| 发出指令 | 在 `(0,0)` 发起一次整块拷贝，小包仍在 global memory | 尚未收拢 |
| 小包移动 | 小包离开 global memory，到达 TMA | 尚未收拢 |
| 收拢完成 | 小包进入芯片内的小存储 | 128 × 128 B = 16,384 B = 16 KiB |

每个相位都保留相同四个全局行和偏移：0、8,192、16,384 和 1,040,384 B。动画改变的是拷贝的状态和位置，不改源矩阵或 tile 坐标。

### 来源和边界

[NVIDIA PTX ISA 9.5 `cp.async.bulk.tensor`](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#data-movement-and-conversion-instructions-cp-async-bulk-tensor) 定义 tensor-map、坐标操作数和 bounding-box 拷贝。`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:501,503-509` 在 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 描述了给一个坐标就拷贝整个 tile，以及 global → gather/swizzle → SMEM 的链。NVIDIA 把目的地叫 shared memory，舞台使用白话「芯片内的小存储」。

**不在本步深入展开：** 准确 PTX 限定词和操作数、异步完成、mbarrier 操作、读取可见性、descriptor 编码、物理 swizzle、越界填充、cache hint、multicast、cluster 目的地、实际搬运次数、带宽和耗时。动画是构造的语义过程。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 4 步解释异步完成。TMA 拷贝 A0 时，程序准备独立的 B0。mbarrier 到达计数器报告全部 16,384 B 到达，C0 等到计数完成后才读取 A0。

## 第 4 步 · 后续计算何时才能读取

> **一句话：** TMA 拷贝 A0 时，程序准备独立的 B0；mbarrier 到达计数器报告 16,384 B 全部到达后，C0 才能读取 A0。

### 图上是什么

- **异步**是拷贝现在开始、稍后完成。这张构造时间表里，TMA 拷贝 A0，发起程序同时准备 B0。这份独立工作不读取 A0，也不必守在拷贝指令旁。
- 下一相把 B0 标为就绪，并把同样 128 行 A0 收进同一个 16 KiB tile。后续计算仍看到「不要读取 A0」。字节已经收进目的地，并不等于它可以直接使用这些字节。
- **mbarrier** 是这次拷贝的到达计数器。全部 16,384 B 到达后，它才报告完成。这个计数与整个 tile 相同，此时后续计算仍在等待。
- 最后一相，mbarrier 等待结束，`C0 = A0 × B0` 可以读取 A0。桌面保留 `开始 → 收拢 → 全部字节到达 → 读取` 和两行时间表，手机保留同样的 TMA 与程序两行。时间表只表示先后，不表示实测耗时。

### 公式和符号

$$P=128\times(64\times2)=16{,}384\ \text{B}=16\ \text{KiB}$$

$$\operatorname{completeCount}=P=16{,}384\ \text{B}$$

$$\operatorname{readAfterWait}=\operatorname{wait}(\operatorname{completeCount}=P),\qquad C0=A0\times B0$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P$ | 整个 A0 tile 中选中的字节 | 第 3 步的 128 行 × 128 B |
| $\operatorname{completeCount}$ | mbarrier 到达计数器报告的已拷贝字节数 | 图上的 16,384 B |
| $\operatorname{readAfterWait}$ | 后续计算结束 mbarrier 等待后的读取 | 终相：已等待，C0 可以读取 A0 |
| $A0$ | TMA 拷贝、矩阵计算随后读取的输入 tile | 本章第 1 步和本步 TMA 行 |
| $B0$ | TMA 拷贝 A0 时，程序独立准备的输入 | 本步构造的程序行 |
| $C0$ | 等待结束后使用 A0 和 B0 的矩阵计算 | 第 45 章第 4 步和本步最终读取者 |

这个公式不测量耗时。准备 B0 不读取 A0，所以能与 A0 拷贝重叠；C0 读取 A0 仍必须在 mbarrier 等待之后。

### 代入图上的数

| 动画相位 | TMA 行 | 程序行 | 芯片内的小存储 | 矩阵计算 |
|---|---|---|---|---|
| 异步开始 | 拷贝 A0 | 准备独立的 B0 | 尚未收拢，不要读取 | 不要读取 A0 |
| 收拢 | 拷贝继续 | B0 已就绪 | 128 × 128 B = 16,384 B = 16 KiB | 仍等待 |
| mbarrier 完成 | A0 拷贝完成 | 等待 mbarrier | 16 KiB | 16,384 B 全部到达，仍等待 |
| 终态 | 保留拷贝完成状态 | mbarrier 等待结束 | 16 KiB，同样的标签 | C0 = A0 × B0 可以读取 A0 |

16,384 B 的完成计数来自第 3 步同一个 tile 数据量。B0 是构造的独立输入，不是实测 kernel 操作数。本步不编造部分字节计数、搬运时长或硬件进度百分比。

### 实现对应 · 图外内容

这个二维 tile 从 global 到 shared::cta 的准确写法是：

```ptx
cp.async.bulk.tensor.2d.shared::cta.global.mbarrier::complete_tx::bytes.tile
  [smemTile], [tensorMap, {0, 0}], [mbar];
```

`smemTile` 是 shared-memory 目的地。`tensorMap` 和 `{0,0}` 描述 global 源，没有单独的 `[srcMem]` 操作数。图上的「mbarrier 到达计数器」就是这条指令的完成机制，不是另一个给用户看的消息对象。

发出拷贝前，程序初始化 mbarrier，并设置 16,384 B 的 expect-tx transaction count。完成时以实际拷贝字节数执行 `complete_tx`。后续计算用 `mbarrier.test_wait` 或 `mbarrier.try_wait` 等待，然后才读取目的地。初始化、expect-tx 和等待指令**没有画在图上**。图上的「已等待」表示这些同步操作的可观察结果，不表示无需同步就能完成。

这条指令要求 `sm_90` 或更新架构。本例使用 `.shared::cta.global`；反方向和其他 CTA-group 形式有不同操作数与完成规则。在完成前读取目的地是 undefined behavior，舞台简写为「不要读取」。

### 来源和边界

[NVIDIA PTX ISA 9.5 `cp.async.bulk.tensor`](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#data-movement-and-conversion-instructions-cp-async-bulk-tensor) 给出异步指令、操作数和 mbarrier 完成机制。[异步拷贝规则](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#data-movement-and-conversion-instructions-asynchronous-copy)禁止在完成前读取目的地。[mbarrier 完成规则](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#data-movement-and-conversion-instructions-asynchronous-copy-completion-mechanisms-mbarrier)定义 expect-tx、complete-tx 和显式等待。

**不在本步深入展开：** 物理 swizzle 映射、越界填充、cache hint、multicast、cluster 目的地、其他方向的 bulk-group 完成、实际搬运次数、带宽和耗时。动画是构造的语义过程。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 5 步打开这个可读 tile 的物理布局。descriptor 的 128 B swizzle 模式重排每行的 16 B 小块，同时保留逻辑标签；每次读取仍先经过第 4 步的完成等待。

## 第 5 步 · 一个逻辑小块，八个物理槽位

> **一句话：** 128 B swizzle 模式把 16 B 小块移到不同物理槽位，不改变逻辑标签，让一个逻辑小块在八行一组的模式里遍历全部 8 组 bank。

### 图上是什么

- 本步新的存储布局术语是 **swizzle**：把小块移到芯片内小存储的不同槽位，名字和值保持不变。槽是一个 16 B 存储位置，对应四个 bank 组成的一组：`16 B = 4 banks × 4 B`。global memory 不变。本步直接解释 XOR 和 `row mod 8`，不要求读者先看第 43 章草稿：不同位得 1，相同位得 0，`row mod 8` 是行号除以 8 的余数。
- 顶部面板写出 descriptor 保存的模式：**128 B swizzle**。一个选中行仍有 `64 × 2 B = 128 B`，现在分成 8 个 16 B 小块，标签从 0 号到 7 号。这是同一个可读 tile 的存储位置视图，不是再拷贝一次，也不是在第 4 步之后才重排。
- 左面板明确标为**不做 swizzle 的对照**。构造的 8 个读取者 R0–R7 同时读取第 0–7 行的逻辑 3 号块。每个请求都到 3 号槽和同一组四个 bank，所以这个构造例依次排队。这里没有给出周期数或实测耗时。
- 右面板先保留同样的输入顺序，再应用这个模式。在代入 3 号块之前，终相和 reduced-motion 都保留通用规则 `槽号 = 逻辑块号 XOR（行号 mod 8）`。最终槽号序列是 `3, 2, 1, 0, 7, 6, 5, 4`：8 个槽和 8 组 bank 各出现一次。桌面给出第 1、4、7 行的二进制代入，手机保留相同记录。两种视口都算出边界行：`127 mod 8 = 7`，所以 `3 XOR 7 = 4`。
- 八行一组有 `8 × 128 B = 1,024 B`。桌面和手机都写出 `128 ÷ 8 = 16` 组和 `16 × 1,024 B = 16,384 B = 16 KiB`；手机第二项只写 16 KiB，不重复精确字节数。值和逻辑标签都没有改变。
- 收尾保留 `tensorMap → TMA → shared memory → mbarrier 等待 → C0` 这条链，交棒处点明第 47 章第 4 步的新构造 B tile 和另一份 WGMMA descriptor，手机行动行也保留这些信息。TMA 和 WGMMA 是两条不同指令，各用一份 descriptor，但两份必须描述同一种 128 B 物理排布。只有映射规则交过去，本章的 A0 tile 和 C0 不进入第 47 章。读取前仍先经过第 4 步的等待。舞台还没有画出 WGMMA 指令或错配反例。
- `dstMem` 是 shared-memory 目的地址。脚注把这个构造目的地固定为 **1,024-byte 对齐**，所以 NVIDIA 的 base offset 为 0。这个条件是上述 XOR 序列成立的前提。最后一相把蓝色高亮从右面板移到新出现的分组和数据量账。

### 公式和符号

`dstMem` 是 shared-memory 目的地址。这个构造目的地按 1,024 bytes 对齐，所以文档中的 base offset 为 0，公式不需要再加基址项。

$$p(r)=r\bmod8,\qquad s(c,r)=c\mathbin{\mathrm{XOR}}p(r)$$

$$0\le c<8,\qquad0\le r<128$$

$$A=8\times128=1{,}024\ \text{B},\qquad N=128\div8=16$$

$$P=N\times A=16\times1{,}024=16{,}384\ \text{B}=16\ \text{KiB}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | 128 行 tile 中的逻辑行 | 第 1 步的行标签 |
| $c$ | 一行内的逻辑 16 B 小块编号 | 图上的 0–7 号小块 |
| $p(r)$ | 行号在八行循环组里的位置 | 本步直接定义的 `row mod 8` 余数 |
| $s(c,r)$ | 第 $r$ 行上逻辑小块 $c$ 的存储槽号 | 图上的 `槽号 = 逻辑块号 XOR（行号 mod 8）` |
| $A$ | 一组八行 swizzle 的字节数 | 图上 8 行 × 128 B |
| $N$ | 完整 tile 的组数 | 图上 128 行 ÷ 每组 8 行 |
| $P$ | 重排后的完整 tile 数据量 | 第 3 步不变的 16,384 B |

XOR 逐位比较：不同位得 1，相同位得 0。`row mod 8` 是行号除以 8 后的余数，边界行用 `127 = 15 × 8 + 7`。XOR 只置换位置，不改变值或逻辑块号。

### 代入图上的数

舞台跟随逻辑 3 号块，所以 $c=3$，在第一个八行组里 $s(3,r)=3\mathbin{\mathrm{XOR}}r$。

| 行号 $r$ | 代入 | 物理槽号 $s(3,r)$ |
|---:|---:|---:|
| 0 | $3\mathbin{\mathrm{XOR}}0$ | 3 |
| 1 | $3\mathbin{\mathrm{XOR}}1$ | 2 |
| 2 | $3\mathbin{\mathrm{XOR}}2$ | 1 |
| 3 | $3\mathbin{\mathrm{XOR}}3$ | 0 |
| 4 | $3\mathbin{\mathrm{XOR}}4$ | 7 |
| 5 | $3\mathbin{\mathrm{XOR}}5$ | 6 |
| 6 | $3\mathbin{\mathrm{XOR}}6$ | 5 |
| 7 | $3\mathbin{\mathrm{XOR}}7$ | 4 |

结果是 0–7 号槽的一次排列，不是把同一个值复制八份。第 8–127 行重复同样的八行组。边界行有 $127\bmod8=7$，所以 $s(3,127)=3\mathbin{\mathrm{XOR}}7=4$。数据量仍是 $16\times(8\times128)=16{,}384$ B，与第 1、3、4 步一致。

### 实现对应 · 图外推导

CUDA 字段写作 `swizzle = CU_TENSOR_MAP_SWIZZLE_128B`。本例内层 box 宽度是 `64 × 2 B = 128 B`，满足文档规定的内层宽度不超过 128 B swizzle 大小。舞台还把 `dstMem` 固定为 1,024-byte 对齐地址，使上述映射的 base offset 为 0。

按来源讨论的 4-byte bank 粒度，一个 16 B 小块覆盖四个 bank。**图外推导：**槽 $s$ 对应 banks $4s$ 到 $4s+3$，所以 8 个槽代表 8 组互不重叠的四 bank。舞台只写 bank 组，不列这些编号，也不声称周期数。

每个读取操作都必须使用与所读物理 tile 匹配的 swizzle 模式。第 47 章第 4 步另起一个使用同样 128 B 排布的构造 B tile。它的 WGMMA 矩阵 descriptor 与 TMA 的 descriptor 是两份记录，必须匹配那个新 tile 的排布，不是把本章的 A0 tile 搬进去。

### 来源和边界

[NVIDIA PTX ISA 9.5 §5.5.7，Swizzling Modes](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-swizzling-modes) 定义 shared-memory swizzle 布局。[CUDA Driver API 13.5 `cuTensorMapEncodeTiled`](https://docs.nvidia.com/cuda/archive/13.5.0/cuda-driver-api/cuda_driver_api/group__CUDA__TENSOR__MEMORY.html#group__cuda__tensor__memory_1gaa7c7d2aaac9e49294304e755e6f341d7) 定义 `CU_TENSOR_MAP_SWIZZLE_128B` 和内层宽度限制。`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:503-513` 在 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 给出 gather + swizzle 链、八行 128 B 模式和 XOR 映射。

**不在本步深入展开：**其他 swizzle 模式、bank conflict 周期数、物理 transaction、descriptor 编码、register 读取指令、带宽和耗时。动画是构造的地址映射过程。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 47 章第 4 步改用**新构造的 B tile 和标量算例**，只接走 128 B 映射规则。那里的标量 `A0=2`、`B0=3`、`C0=4` 属于 `D0=A0×B0+C0`，不是本章的 A0 tile、独立输入 B0 或消费者 C0。另一份 WGMMA descriptor 重复 128 B 规则并找到新的 B0=3；随后用构造的无 swizzle 错配反例读到另一个逻辑小块，改变算术结果。本章仍是草稿，没有 ready 的后续导航。
