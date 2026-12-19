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

下一张规划中的 slide 会问 `cta_group` 怎样改变 TMEM 累计结果映射。它还不是已就绪 slide，也没有前向导航链接。
