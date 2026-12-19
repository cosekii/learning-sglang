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

> **一句话：** 一个当选线程发起整个 tile，随后经过 mbarrier、fence 和 register 装入等待，输出才能安全读取 224。

### 图上是什么

- **ISSUE** 把当选线程解释为选出的一个计算单元。只有这个线程为整个 tile 发起 `tcgen05.mma`，其他线程不重复提交。这个操作是 async：现在开始，稍后完成。
- **COMMIT** 保留同一个线程。`tcgen05.commit` 让一个 mbarrier 跟踪该线程已经发起的异步操作。mbarrier 是完成跟踪器。commit 不等于 MMA 已完成，所以 D 仍未准备好。
- **MMA COMPLETE** 只在硬件完成后改变。第 1 步的算术结果现在是 TMEM 中的 `D=224`，硬件通过 mbarrier 发出完成信号。
- **CONSUMER GATE** 先完成对 mbarrier 的等待，再执行 `tcgen05.fence::after_thread_sync`。等待让消费者在信号前不能读取，fence 把完成通知排在后续 TMEM 访问之前。之后 `tcgen05.ld` 才能开始。
- **REGISTER LOAD** 启动 `tcgen05.ld`，把 224 从 TMEM 装向 register。装入也是 async，必须等 `tcgen05.wait::ld` 完成，目的地 register 才能使用。这与第 47 章第 5 步相同。
- **OUTPUT** 只在装入等待完成后显示 register 中的 `D=224`，输出随后可以读取。末相和减少动态效果的画面都保留六张卡，完整复述 `发起 → commit → 信号 → 等待 + fence → 装入 + 等待 → 输出`。手机用较短行保留同样的顺序和状态。

### 公式和符号

$$\operatorname{issue}_{1}\rightarrow\operatorname{commit}\rightarrow\operatorname{signal}\rightarrow(\operatorname{wait},\operatorname{fence})\rightarrow\operatorname{ld}+\operatorname{wait::ld}\rightarrow\operatorname{output}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\operatorname{issue}_{1}$ | 一个当选线程为整个 tile 发起指令 | 图上的 `1 elected thread` 卡 |
| $\operatorname{commit}$ | `tcgen05.commit`，把先前的异步操作交给 mbarrier 跟踪 | 第二张卡上的同一线程 |
| $\operatorname{signal}$ | 硬件通过 mbarrier 报告完成 | `D=224` 完成卡 |
| $\operatorname{wait}$ | 消费者对相应 mbarrier 的等待 | 消费者门槛卡 |
| $\operatorname{fence}$ | `tcgen05.fence::after_thread_sync`，把完成通知排在 TMEM 访问前 | 消费者门槛卡 |
| $\operatorname{ld}+\operatorname{wait::ld}$ | `tcgen05.ld` 和目的地 register 的装入等待 | register 装入卡 |

### 代入图上的数

本步使用一个当选线程和一个 mbarrier，数值沿用第 1 步已经完成的 224，不重新计算。

| 顺序位置 | D 的状态 | 消费者可以做什么 |
|---|---|---|
| 发起与 commit | 未准备好 | 等待 MMA |
| 硬件完成与 mbarrier 信号 | TMEM 中的 224 | 完成 mbarrier 等待和 fence |
| `tcgen05.ld` 运行中 | 224 正从 TMEM 装向 register | 等待装入 |
| `tcgen05.wait::ld` 完成 | register 中的 224 | 输出可以读取 |

这些状态只表示顺序，不表示耗时。除卡上写出的一个发起者、一个 mbarrier 和一次 register 装入等待外，本步不增加指令计数。

### 来源和边界

单线程发起与完成协议来自 [Modern GPU Programming for ML Systems 的「How `tcgen05.mma` Executes」和「The Accumulator in TMEM」](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md#how-tcgen05mma-executes)，固定 commit 为 `3a24144defa6da03d4ab8a1dfcf513b18007d15f`。来源说明一个当选线程发起整个 tile，同一线程可用 `tcgen05.commit` 让 mbarrier 跟踪先前操作，硬件发出完成信号，消费者等待并执行 `tcgen05.fence::after_thread_sync`，使用目的地 register 前还要执行 `tcgen05.wait::ld`。指令名同时对照 [NVIDIA PTX ISA 8.7，CUDA 12.8.0](https://docs.nvidia.com/cuda/archive/12.8.0/parallel-thread-execution/index.html#tensorcore-5th-generation-instructions-tcgen05-mma)。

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

下一张规划中的 slide 沿用 CTA pair，追问 block-scaled MMA 把 SFA 和 SFB 放在哪里；它们分别是 A 行和 B 列共用的乘数。它还不是已就绪 slide，也没有前向导航链接。
