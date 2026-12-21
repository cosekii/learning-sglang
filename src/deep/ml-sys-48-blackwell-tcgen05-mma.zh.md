## 第 1 步 · 两段 K，一个结果格

> **一句话：** 第 1 段 K 把 32 直接写入 TMEM 的一个输出格，第 2 段再加 192，得到 224。

### 图上是什么

- 开头先给出提前停止算术的代价：第 1 段后，格子里是 32，不是 224，还缺 192。本章在 `128 × 16` 结果 tile 中跟踪一个输出格。tile 就是一块结果。
- TMEM 卡片保存这个格子。TMEM 是芯片内保存累计结果的存储。格子先放入构造旧值 999，用来显示第一次写入怎样处理旧值。
- 对这个输出格，一段 K 有 16 对输入。第 1 段标为 `k=0…15`，A 全是 1，B 全是 2。逐对相乘，再把 16 个乘积相加，得到 `16 × 1 × 2 = 32`。`accum=0` 时，格子从 999 变成 32，旧值不进入求和。
- 第 2 段标为 `k=16…31`，A 全是 3，B 全是 4，所以部分积为 `16 × 3 × 4 = 192`。`accum=1` 时，同一格从 32 变成 `32 + 192 = 224`。
- 算术账随生产者逐条出现。起初只有 `D⁽⁰⁾ = 999`。第一次更新后加入 `P₁ = 32` 和 `accum=0 → D⁽¹⁾ = 32`。第 2 段加入 `P₂ = 192`。累加时再加入 `accum=1` 和 `D⁽²⁾ = 32 + 192 = 224`。收尾卡片区分第 1 段后的算术和尚未加入的第 2 段贡献。本步不声称未经同步的硬件读取是安全的。
- 手机保留同样的 K 范围、输入、TMEM 解释、tile 解释、数值和账本。两种视口都有蓝色「当前」图例。相位依次高亮第 1 段、被覆盖的格子、第 2 段、完成累加的格子，最后高亮收尾账。减少动态效果时直接显示完整账本。

### 公式和符号

对一个输出格和第 $r$ 段 K：

$$P^{(r)}=\sum_{j=0}^{15}A^{(r)}_jB^{(r)}_j$$

$$D^{(r)}=\begin{cases}P^{(r)},&\mathrm{accum}=0\\D^{(r-1)}+P^{(r)},&\mathrm{accum}=1\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | 分片编号，本例为 1 或 2 | 两张 K 分片卡 |
| $A^{(r)}_j$ | 第 $r$ 段中第 $j$ 个 A 值 | 分片卡上的 A 值 |
| $B^{(r)}_j$ | 第 $r$ 段中同一位置的 B 值 | 分片卡上的 B 值 |
| $P^{(r)}$ | 一段 16 宽 K 产生的部分积 | 分片卡上的算式 |
| $D^{(r)}$ | 第 $r$ 段后，所跟踪 TMEM 格中的值 | TMEM 卡片上变化的值 |
| accum | 指令是否读取原来的 D 值 | 图上的 `accum=0` 和 `accum=1` |

卡片把第 1 段标在 `k=0…15`，第 2 段标在 `k=16…31`。PTX 把累计谓词称为 `enable-input-d`：false 计算 `D=A×B`，true 计算 `D=A×B+D`。图上沿用来源互动图的短名字 `accum`。

### 代入图上的数

第 1 段有 16 对 $1$ 和 $2$：

$$P^{(1)}=16\times1\times2=32$$

`accum=0` 时，$D^{(1)}=32$。构造旧值 $D^{(0)}=999$ 被覆盖，所以结果不是 $999+32=1,031$。

第 2 段有 16 对 $3$ 和 $4$：

$$P^{(2)}=16\times3\times4=192$$

`accum=1` 时：

$$D^{(2)}=D^{(1)}+P^{(2)}=32+192=224$$

第 1 段完成的算术更新为 32，尚未加入的第 2 段贡献为 $224-32=192$。

### 来源和边界

`128 × 16` tile、16 宽 K 分片、同一区域更新和 `accum` 行为来自 [Modern GPU Programming for ML Systems 的「Blackwell Tensor Core: tcgen05.mma」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。谓词名 `enable-input-d` 来自 [NVIDIA PTX ISA 8.7，CUDA 12.8.0](https://docs.nvidia.com/cuda/archive/12.8.0/parallel-thread-execution/index.html#tensorcore-5th-generation-instructions-tcgen05-mma)。999、32、192、224 是构造的教学算例。K=16 是本例的分片宽度，不是所有指令共用的固定宽度。

**不在本步深入展开：** descriptor 字段、CTA pair 布局、scale factor、`scale-input-d`、同步、指令耗时和性能。本步只记算术，不表示消费者可以提前读取 TMEM。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 2 步沿用已完成的 224，追问谁发起整个 tile 运算。它把发起异步 MMA 与完成检查分开；完成检查通过后，`tcgen05.ld` 消费者才能读取结果。

## 第 2 步 · 一个发起者，再到安全消费

> **一句话：** WGMMA 的 128 线程 warpgroup 一起执行。一个当选线程发起 `tcgen05.mma`，完成检查通过后，输出才能安全读取 224。

### 图上是什么

- 第 47 章第 4 步建立了 **WGMMA warpgroup**：连续四个 warp，每个 warp 有 32 个线程，共 128 个线程一起执行 WGMMA。**ISSUE** 改变的是谁发起指令，不是运算的 tile 范围。一个当选线程发起 `tcgen05.mma`，硬件计算整个 tile，其他线程不重复发起 MMA。**Single-thread** 说的是发起粒度，不是一个线程做标量计算，也不是它使用的 CTA 资源范围。这个操作是 async：现在开始，稍后完成。手机保留同样的 `WGMMA 4×32=128 → 1` 对照。
- **COMMIT** 保留同一个线程。`tcgen05.commit` 让一个 mbarrier 跟踪该线程已经发起的异步操作。mbarrier 是完成跟踪器。commit 不等于 MMA 已完成，所以 D 仍未准备好。
- **MMA COMPLETE** 只在硬件完成后改变。第 1 步的算术结果现在是 TMEM 中的 `D=224`，硬件通过 mbarrier 发出完成信号。
- **CONSUMER GATE** 先完成对 mbarrier 的等待，再执行 `tcgen05.fence::after_thread_sync`。等待让消费者在信号前不能读取，fence 把完成通知排在后续 TMEM 访问之前。之后 `tcgen05.ld` 才能开始。
- **REGISTER LOAD** 启动 `tcgen05.ld`，把 224 从 TMEM 装向 register。装入也是 async，必须等 `tcgen05.wait::ld` 完成，目的地 register 才能使用。这与第 47 章第 5 步相同。
- **OUTPUT** 只在装入等待完成后显示 register 中的 `D=224`，输出随后可以读取。末相和减少动态效果的画面都保留六张卡，完整复述 `发起 → commit → 信号 → 等待 + fence → 装入 + 等待 → 输出`。caption 和 ISSUE 卡在这些画面中也保留 WGMMA 与单线程发起的对照。手机用较短行保留同样的顺序和状态。

### 公式和符号

$$T_{\mathrm{WGMMA}}=4\times32=128$$

$$\operatorname{issue}_{1}\rightarrow\operatorname{commit}\rightarrow\operatorname{signal}\rightarrow(\operatorname{wait},\operatorname{fence})\rightarrow\operatorname{ld}+\operatorname{wait::ld}\rightarrow\operatorname{output}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_{\mathrm{WGMMA}}$ | 一个 warpgroup 中一起执行 WGMMA 的线程数 | 第 47 章第 4 步和本步的 `4×32=128` 标签 |
| $\operatorname{issue}_{1}$ | 一个当选线程为整个 tile 发起指令，下标表示发起粒度 | ISSUE 卡上的 `1 elected` 标签 |
| $\operatorname{commit}$ | `tcgen05.commit`，把先前的异步操作交给 mbarrier 跟踪 | 第二张卡上的同一线程 |
| $\operatorname{signal}$ | 硬件通过 mbarrier 报告完成 | `D=224` 完成卡 |
| $\operatorname{wait}$ | 消费者对相应 mbarrier 的等待 | 消费者门槛卡 |
| $\operatorname{fence}$ | `tcgen05.fence::after_thread_sync`，把完成通知排在 TMEM 访问前 | 消费者门槛卡 |
| $\operatorname{ld}+\operatorname{wait::ld}$ | `tcgen05.ld` 和目的地 register 的装入等待 | register 装入卡 |

### 代入图上的数

WGMMA 的账是 $T_{\mathrm{WGMMA}}=4\times32=128$ 个线程一起执行。`tcgen05.mma` 只有一个当选发起者，硬件仍计算整个 tile。本步还使用一个 mbarrier，数值沿用第 1 步已经完成的 224，不重新计算。

| 顺序位置 | D 的状态 | 消费者可以做什么 |
|---|---|---|
| 发起与 commit | 未准备好 | 等待 MMA |
| 硬件完成与 mbarrier 信号 | TMEM 中的 224 | 完成 mbarrier 等待和 fence |
| `tcgen05.ld` 运行中 | 224 正从 TMEM 装向 register | 等待装入 |
| `tcgen05.wait::ld` 完成 | register 中的 224 | 输出可以读取 |

这些状态只表示顺序，不表示耗时。除卡上写出的一个发起者、一个 mbarrier 和一次 register 装入等待外，本步不增加指令计数。

### 来源和边界

WGMMA 的范围来自 [Modern GPU Programming for ML Systems 的「WGMMA: Four Warps Cooperate on One MMA」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#wgmma-four-warps-cooperate-on-one-mma)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。来源指定连续四个 warp，即 128 个线程一起执行 `wgmma.mma_async`。

单线程发起与完成协议来自 [同一本书的「How `tcgen05.mma` Executes」和「The Accumulator in TMEM」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md#how-tcgen05mma-executes)，commit 相同。来源说明一个当选线程发起整个 tile，硬件执行完整的 tile 级 MMA。同一线程可用 `tcgen05.commit` 让 mbarrier 跟踪先前操作，硬件发出完成信号，消费者等待并执行 `tcgen05.fence::after_thread_sync`，使用目的地 register 前还要执行 `tcgen05.wait::ld`。[NVIDIA PTX ISA 8.7 的 warpgroup 规则](https://docs.nvidia.com/cuda/archive/12.8.0/parallel-thread-execution/index.html#warpgroup)和[发起粒度表](https://docs.nvidia.com/cuda/archive/12.8.0/parallel-thread-execution/index.html#issue-granularity)（CUDA 12.8.0）分清 WGMMA 共同执行与 `tcgen05.mma`、`tcgen05.commit` 的单线程发起。

**不在本步深入展开：** 具体的 mbarrier 等待指令、`cta_group` 布局、descriptor 字段、scale factor、耗时和性能。构造顺序不证明未经同步的读取是安全的。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 3 步沿用同一块 TMEM 累计结果，追问 `cta_group` 怎样改变映射。四种 dense-A 布局把同一个逻辑格放到可计算的 CTA、TLane 和 TCol 坐标。

## 第 3 步 · 一个格子穿过四种 CTA-group 映射

> **一句话：** `cta_group` 选择一个 CTA 或一偶一奇的 CTA pair，选中的布局把 C[50,11] 映射到可计算的 CTA、TLane 和 TCol。

### 图上是什么

- 开头的 `C/D = 同一个累计结果` 说明：来源的布局图把结果称为 C，第 2 步把同一个对象称为 D。本步跟踪一个构造逻辑格 C[50,11]，沿用第 1 步的 N=16。CTA 是一个线程组。`cta_group::1` 使用当前 CTA，`cta_group::2` 使用一个偶数 CTA 和它的奇数同伴。TLane 是 TMEM 的行，TCol 是 TMEM 的列，与第 44 章第 1 步一致。
- **cta_group::1、M=128** 是直接映射。当前 CTA 拥有这个格子，`TLane=m`、`TCol=n`。橙色标记位于共用 0–127 尺的 lane 50。
- **cta_group::1、M=64** 使用普通、非 `.ws` 的 Layout F。动作行把 64 行分成四个 16 行组，各组所在的 lane 区域相隔 32 行。卡片写出 `50 ÷ 16 = 3 余 2`，再算 `3 × 32 + 0 + 2 = 98`，TCol 仍为 11。通用 lane-alignment 规则见下方公式。
- **cta_group::2、M=256** 把连续行分给 pair。偶数 CTA 保存行 0–127，奇数 CTA 保存行 128–255，各自使用全部 128 个本地 lane。主例仍在偶数 CTA 的 TLane 50、TCol 11。另一个只用于本布局的检查把 C[130,11] 映射到奇数 CTA 的 TLane 2、TCol 11；它不属于四种布局的同输入对照。手机标题在末相保留「在 128 分组」。
- **cta_group::2、M=128、dense A** 使用 Layout B。dense A 表示每个 A 值都显式存储。卡片跟随偶数 CTA 的上半区分支：`50 < 64` 选择偶数 CTA，CTA 内行号为 50，`11 ≥ 8` 选择 N 的上半区。随后算出 `TLane = 64 + 50 = 114`、`TCol = 11 − 8 = 3`。奇数行和下半区分支见下方公式。
- 四把水平尺使用相同的 0–127 lane 线性刻度。蓝色标出正在解释的行，橙色标出所跟踪的 C 格。各相依次显示一条映射记录。末相和减少动态效果的画面保留四条记录、两个 pair 算例和关于 block-scaled 乘数的收尾问题。手机用较短行保留同样的输入、算式、CTA 归属和标记位置。M=64 标题写出当前 CTA，M=128 卡片在偶数归属旁写出 `row 50`。

### 公式和符号

`cta_group::1、M=128`：

$$\mathrm{CTA}=\mathrm{current},\qquad \mathrm{TLane}=m,\qquad \mathrm{TCol}=n$$

普通 `cta_group::1、M=64`，lane alignment 为 $a$：

$$g=\left\lfloor\frac{m}{16}\right\rfloor,\qquad r=m\bmod16$$

$$\mathrm{TLane}=32g+a+r,\qquad \mathrm{TCol}=n$$

`cta_group::2、M=256`：

$$\mathrm{CTA}=\begin{cases}\mathrm{even},&m<128\\\mathrm{odd},&m\geq128\end{cases},\qquad \mathrm{TLane}=m\bmod128,\qquad \mathrm{TCol}=n$$

dense-A `cta_group::2、M=128`，令 $m_{local}=m\bmod64$，本例 $N=16$：

$$\mathrm{CTA}=\begin{cases}\mathrm{even},&m<64\\\mathrm{odd},&m\geq64\end{cases}$$

$$\mathrm{TLane}=\begin{cases}m_{local},&n<8\\64+m_{local},&n\geq8\end{cases},\qquad \mathrm{TCol}=n\bmod8$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $m,n$ | 所跟踪 C 格的逻辑行和逻辑列 | C[50,11] 与 C[130,11] 记录 |
| $N$ | 逻辑列数，本例为 16 | 第 1 步的 `128 × 16` tile |
| $g$ | 行 $m$ 所属的 16 行组 | M=64 卡的 `50 ÷ 16 = 3 余 2` 及上方公式 |
| $r$ | 该 16 行组内的行号 | 同一除法的余数 2 |
| $a$ | lane alignment，即每个 32-lane 区域内的起点偏移 | 桌面 M=64 卡的 lane 起点 0；两种视口的 lane 算式都加 0 |
| $m_{local}$ | 所属 CTA 内的行号 | 上方公式；M=128 pair 卡写 `CTA 内行号 = 50`，手机简写为 `row 50` |
| TLane、TCol | 所属 CTA 内的 TMEM 行和列 | 第 44 章第 1 步及每张卡的坐标标签 |

### 代入图上的数

四个主代入都使用 $m=50$、$n=11$、$N=16$。

| 布局 | 代入 | CTA、TLane、TCol |
|---|---|---|
| `::1, M=128` | $m=50$、$n=11$ | 当前，50，11 |
| `::1, M=64`，$a=0$ | $g=50//16=3$、$r=50\bmod16=2$、$3\times32+0+2=98$ | 当前，98，11 |
| `::2, M=256` | $50<128$、$50\bmod128=50$ | 偶数，50，11 |
| `::2, M=128`，dense A | $50<64$、$11\geq8$、$64+50=114$、$11\bmod8=3$ | 偶数，114，3 |

额外的 M=256 检查使用 $m=130$：$130\geq128$ 选择奇数 CTA，$130\bmod128=2$，所以结果为奇数、2、11。

在 M=64 的 lane 尺上，98 位于第四个 32-lane 区域（96–127），区域内行号为 $98-96=2$。在 M=128 pair 映射中，逻辑列 11 属于上半区 8…15，所以本地列为 $11-8=3$，lane 为 $64+50=114$。

**图外推导：** 第二个独立的 M=64 tile 可以使用 $a=16$。同一公式把它的四组放在 lane 16–31、48–63、80–95、112–127，与 $a=0$ 的 tile 互补。这个可选的第二块 tile 不属于 C[50,11] 对照。

### 来源和边界

四种映射来自 [Modern GPU Programming for ML Systems 的「How `cta_group` Sets the Operation Scope」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md#how-cta_group-sets-the-operation-scope)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`：M=128 直接映射、普通 M=64 的 Layout F、M=256 在 pair 中连续分块，以及 dense-A M=128 的 Layout B。来源还用 C[10,3] → 偶数 TLane 10、C[10,11] → 偶数 TLane 74 验算；本步改用 C[50,11]，使四种布局能共用一个有效输入。[固定版本的 Layout B 图](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/img/mma_cg2_m128.svg) 把 N 的下半区和上半区分别标为 lane 0–63 和 64–127，两个半区的横向 TCol 跨度相同，所以各自复用本地列，`TCol=n mod (N/2)`。

**不在本步深入展开：** structured-sparse Layout C、weight-stationary `.ws`、descriptor 字段、A/B 在 SMEM 中的分配、scale-factor 布局、`scale-input-d`、兼容的 `tcgen05.ld` 形状、同步和性能。坐标按固定公式构造。本例没有运行指令、kernel、模型或 GPU。

### 接下来

第 4 步沿用 CTA pair，跟随 block-scaled 的 SFA 和 SFB 进入 TMEM。SFA 跟着 A 行分到两个 CTA，两个 CTA 都保留完整的 SFB。

## 第 4 步 · 行乘数分开，列乘数保持完整

> **一句话：** SFA 跟着 A 行分到 CTA pair，两个 CTA 都保留全部 SFB 列，并把两类乘数复制到四个 TMEM lane 区。

### 图上是什么

- 开头把 SFA 解释为 A 行乘数，SFB 解释为 B 列乘数，`sfk` 是 K 块序号。第 47 章第 6 步已经讲过，一个 scale factor 由同一块中的 K 元素共用。本步追问这些记录在 `cta_group::2、M=256、N=16` 算例中放在哪里。
- 两张输出需求卡沿用第 3 步的格子。C[50,11] 属于偶数 CTA，需要 `SFA[50,sfk] + SFB[11,sfk]`。C[130,11] 属于奇数 CTA，需要 `SFA[130,sfk] + SFB[11,sfk]`。手机上，每张需求卡保留 C 和本行 SFA，第 0 相的动作行写出它们共用的 `SFB[11,sfk]`。计算这些格子的 MMA 需要这些输入，完成后的输出处理不读取这些乘数。
- TMA 是从 GMEM 批量搬入本地 SMEM 的复制操作。SMEM 卡出现后，偶数一边持有 A 的 0–127 行，奇数一边持有 128–255 行。这个常见实现中，每个本地 SMEM 只持有 B 的 16 列中的 8 列，但协作的 pair MMA 使用完整 B tile。A、B 可以从 SMEM 直接进入 MMA。
- SFA 跟随 M 的划分。偶数 CTA 把 SFA 的 0–127 行复制到本地 TMEM，奇数 CTA 把 128–255 行复制到本地 TMEM。两边是不同的行范围，不是两份完整 SFA。
- SFB 的放置相反。组播表示把同一份完整 SFB（0–15 列）送到两个 SMEM。随后 `tcgen05.cp` 把完整记录复制到两个本地 TMEM，所以即使每个本地 SMEM 只存半个 B，两边也都能使用 B 第 11 列的乘数。
- `tcgen05.cp.32x128b.warpx4` 是第二级复制。在每个 CTA 内，本地 SFA 和完整 SFB 都出现在四个具名 32-lane TMEM 区：0–31、32–63、64–95、96–127。把一个 CTA 的 SFA 半份复制到四个区，并不会把另一个 CTA 的行带进来。
- pair-MMA 卡只在乘数复制完成并排序后变化。它从 SMEM 读取 A 和完整 B tile，从 TMEM 读取 SFA、SFB，再写入 C。本步不指定具体的复制完成指令。末卡保留两条完整存储路径和两条放置规则。输出何时能读取 C，仍由第 2 步的完成等待和 register 装入等待决定。减少动态效果和手机都保留同样的记录、范围、分区名和最终链路。

### 公式和符号

对每个 scale-block 序号 `sfk`，计算逻辑输出 `C[m,n]` 的 MMA 需要：

$$\operatorname{needs}(C[m,n])=\{SFA[m,sfk],SFB[n,sfk]\},\qquad sfk=0,\ldots,SFK-1$$

在这个 `M=256` pair 中，SFA 的放置为：

$$SFA_{\mathrm{even}}=SFA[0:128,:],\qquad SFA_{\mathrm{odd}}=SFA[128:256,:]$$

当 `N=16` 时，两个 CTA 都收到完整 SFB：

$$SFB_{\mathrm{even}}=SFB_{\mathrm{odd}}=SFB[0:16,:]$$

令 $P=\{0\text{–}31,32\text{–}63,64\text{–}95,96\text{–}127\}$。在每个 CTA 内，`.warpx4` 把这个 CTA 的本地 SFA 和完整 SFB 布局复制到每个 $p\in P$。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $m,n$ | 输出格的逻辑行和逻辑列 | 第 3 步的 C[50,11] 和 C[130,11] 卡片 |
| $sfk$ | 一个 K 块的 scale factor 序号 | 开头的 `sfk = K 块序号` |
| $SFK$ | 沿 K 的 scale-block 数量，本例不指定数值 | 上方公式，不是第 1 步的两段 K |
| SFA | 按 A 行和 $sfk$ 查找的乘数 | 两个 CTA 面板上的 SFA 记录 |
| SFB | 按 B 列和 $sfk$ 查找的乘数 | 两个 CTA 面板上的 SFB 记录 |
| $P$ | `.warpx4` 使用的四个 32-lane TMEM 区 | 每条乘数记录下的四个分区标签 |

### 代入图上的数

两个沿用输出格给出下面的具体查找：

| 输出 | 所属 CTA | SFA 查找 | SFB 查找 |
|---|---|---|---|
| C[50,11] | 偶数，因为 $0\leq50<128$ | `SFA[50,sfk]`，在 0–127 行内 | `SFB[11,sfk]`，在完整 0–15 列内 |
| C[130,11] | 奇数，因为 $128\leq130<256$ | `SFA[130,sfk]`，在 128–255 行内 | `SFB[11,sfk]`，在完整 0–15 列内 |

每个本地 SMEM 持有 $16/2=8$ 个 B 列，但 pair MMA 使用全部 16 列。因此两个 CTA 都需要全部 16 个 SFB 列项，而不是各自本地的 8 项。每个 CTA 有 $128/32=4$ 个 lane 区，所以它的本地 SFA 范围和完整 SFB 范围都在自己的 TMEM 中出现四次。这些计数描述放置，不是算术结果或实测性能。

### 来源和边界

路径和放置规则来自 [Modern GPU Programming for ML Systems 的「Block-Scaled MMA」和「Handing Data Between `tcgen05` Instructions」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md#block-scaled-mma)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。来源明确给出 SFA 按 M 分片、完整 N 的 SFB 组播到两个 SMEM、`tcgen05.cp.cta_group::2` 复制到本地 TMEM，以及 `.32x128b.warpx4` 复制到全部四个 32-lane 分区。第 47 章第 6 步已经介绍 scale factor 的含义和 SMEM → `tcgen05.cp` → TMEM 的额外路径，本步把这条路径落到 CTA pair。

**不在本步深入展开：** `scale_vec` 字节选择、TMEM 字打包、MXFP8／NVFP4 格式、具体的复制完成指令、兼容的 `tcgen05.ld` 形状和性能。不能从第 1 步的两段 K 推出 SFK 的数值。这些是构造的放置记录，不是硬件实测。本例没有运行指令、kernel、模型或 GPU。

### 接下来

本章规划中的机制链在这里闭合：K 分片累计、单线程发起与完成、CTA／TLane／TCol 映射，以及 block-scaled 输入放置。后续输出消费仍遵守第 2 步的等待。草稿闭合不表示本章已 ready，也不表示运行过硬件。
