## 第 1 步 · 装入一个 tile，每个值用两次

> **一句话：** 同样 16 FLOPs，可以重读 16 个输入值，也可以只装入 8 个不同值，把构造的输入账从 32 bytes 降到 16 bytes。

### 图上是什么

- 本步把 tile 定义为一个小矩阵块，不依赖尚未开放的第 43 章草稿。这里 C 的 `2 × 2` 输出 tile 是结果块。A 是 `[[1,2],[3,4]]`，B 是 `[[5,6],[7,8]]`，右图保留喂给 C 的 A、B 输入。byte 是存储单位，每个输入值占 2 bytes。图上完整写出 `bytes`，避免和矩阵 B 同名。
- 矩阵标题写出 `A[i,k]`、`B[k,j]`、`C[i,j]`：`i` 是行，`j` 是列，`k` 是内层位置。左右两幅图使用同一组 A、B 和输出顺序。蓝色实线标出当前输出和它读取的 A 行、B 列。右图的蓝色虚线只标出早先装入、现在不是当前输入的保留值。新装入的当前值和再次使用的当前值都只用实线，不画虚线。图例只在有对应对象时出现。
- 左边「每次重读」给每个输出记 4 次输入读取：两个乘法各读一个 A 值和一个 B 值。C00、C01、C10、C11 依次出现，计数因此变为 4、8、12、16。
- 右边「只装一次 · 为 C 留下 A+B」保留已经装入的每个 A 值和 B 值。C00 装入 4 个值。C01 复用 C00 留下的 `A00 = 1`、`A01 = 2`，只新增 `B01 = 6`、`B11 = 8`，累计 6 个。C10 复用 B 第 0 列，新增 A 第 1 行，累计 8 个。C11 不需要新值。
- 桌面的两幅图都显示当前算式，手机放在共用卡片里。算式同时写出下标和具体值，例如 `C01 = 0 + A00(1)×B01(6) + A01(2)×B11(8) = 22`。两个乘号和两个加号共 4 FLOPs。四个输出是 19、22、43、50。
- 两根输入字节柱共用 32 bytes 刻度。旁边分别写出 `16 个值 × 2 bytes/值 = 32 bytes` 和 `8 个值 × 2 bytes/值 = 16 bytes`；手机用「值 × 2」写出同样的乘法。左柱到 32 bytes，右柱长度是它的一半，到 16 bytes。末相保留 4 个输出各 4 FLOPs、共 16 FLOPs。桌面另写 `16 bytes = 0.5 × 32 bytes`；手机在字节算式和 caption 里保留同样的 16-byte、32-byte 对照。只有输入读取账不同。

### 公式和符号

$$C_{ij}=\sum_{k=0}^{1}A_{ik}B_{kj}$$

$$F=2M_tN_tK,\qquad V_{\mathrm{again}}=2M_tN_tK,\qquad V_{\mathrm{tile}}=(M_t+N_t)K$$

$$B_{\mathrm{again}}=bV_{\mathrm{again}},\qquad B_{\mathrm{tile}}=bV_{\mathrm{tile}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_{ij}$ | 第 $i$ 行、第 $j$ 列的输出 | 图上的四个 C 格 |
| $A_{ik}$ | A 第 $i$ 行、内层下标 $k$ 的值 | 构造的 A 矩阵 |
| $B_{kj}$ | B 内层下标 $k$、第 $j$ 列的值 | 构造的 B 矩阵 |
| $M_t,N_t$ | 输出 tile 的行数和列数，都是 2 | `2 × 2` 输出 tile |
| $K$ | 内层长度，2 | 每个输出的两次相乘 |
| $F$ | FLOP 数，一次乘法或一次加法各算一次 | 图外推导：`2 × 2 × 2 × 2 = 16`；图上另写 `4 个输出 × 4 FLOPs = 16` |
| $V_{\mathrm{again}}$ | 每次相乘都重读两个输入时的读取值数 | 左侧计数器 |
| $V_{\mathrm{tile}}$ | 装入可复用 tile 的不同值数 | 右侧计数器 |
| $b$ | 每个输入值的字节数，本例为 2 bytes | 开场动作和两条输入字节算式 |
| $B_{\mathrm{again}},B_{\mathrm{tile}}$ | 两种计数规则下的输入字节 | 两根字节柱 |

每次乘加包括一次乘法和一次向累加器做加法，所以记为 2 FLOPs。这不表示每种处理器都发出相同的指令序列。

### 代入图上的数

- C00：$0+1\times5+2\times7=19$。重读累计 4；新装入 4，不同值累计 4。
- C01：$0+A_{00}(1)\times B_{01}(6)+A_{01}(2)\times B_{11}(8)=22$。它复用 C00 留下的 `A00 = 1`、`A01 = 2`。重读累计 8；新装入 2，不同值累计 6。
- C10：$0+3\times5+4\times7=43$。重读累计 12；新装入 2，不同值累计 8。
- C11：$0+3\times6+4\times8=50$。重读累计 16；新装入 0，不同值仍是 8。

- 图外推导：$F=2\times2\times2\times2=16$ FLOPs。图上另写 $4$ 个输出 $\times4$ FLOPs $=16$ FLOPs。
- 每次重读：$V_{\mathrm{again}}=16$ 个值，所以 $B_{\mathrm{again}}=16\times2=32$ bytes。
- 只装一次：$V_{\mathrm{tile}}=(2+2)\times2=8$ 个值，所以 $B_{\mathrm{tile}}=8\times2=16$ bytes。
- 每个 A 值供同行的两个输出使用，每个 B 值供同列的两个输出使用，所以每个输入值都用两次。

### 来源和边界

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:464-483` 在固定提交中推导了 `M_t × N_t` 输出 tile 的输入读取数和乘加数。zero-to-sglang 第 1 部分第 3 章 §3.3.3 说明 shared memory 的 tile 复用能减少从下一层存储读取。本步使用新的构造例，不复制来源图。

两本账只数逻辑输入读取，不测量 global-memory transaction、SMEM transaction、cache hit、耗时或能耗。「每次重读」是用于显出复用的反事实，不声称某个 kernel 就这样运行。本例没有运行模型或 GPU。

### 接下来

第 2 步把 `2 × 2` 换成 $M_t$、$N_t$、$K$，推导算术强度：FLOPs 除以输入字节。

## 第 2 步 · 用计算量除以输入字节

> **一句话：** 算术强度表示每个输入字节做多少 FLOPs；这个复用 tile 用 16 bytes 做 16 FLOPs，所以算术强度是 1 FLOP/byte。

### 图上是什么

- 本步只新增「算术强度」这个术语，记作 $I$。开场把它定义为 FLOPs 除以输入字节。它比较第 1 步的两本账，不测量时间或速度。
- 输入仍来自第 1 步的同一个 tile。三张网格画出形状关系 $A=M_t\times K$、$B=K\times N_t$、$C=M_t\times N_t$。共有的 $K$ 是 A 的列数、B 的行数，也是每个 C 输出的乘积个数。本例 $M_t=N_t=K=2$，所以每张网格有四格。C 有四个输出；A、B 只装一次时共有 $(M_t+N_t)K=8$ 个不同输入值。每个值仍占 $b=2$ bytes。
- 计算量卡片推出 $F=2M_tN_tK=16$ FLOPs。因子 2 和第 1 步一样，把每次相乘及随后的相加各算 1 FLOP。输入卡片推出 $D=b(M_t+N_t)K=16$ bytes。这里用 $D$ 表示输入字节，避免和矩阵 B 混淆。
- 比值卡片先除以两条通用算式。下一相显示 $K\div K=1$，留下 $I=2M_tN_t/[b(M_t+N_t)]$。图上的对照固定 $M_t$、$N_t$ 和 $b$，把 $K$ 从 2 增至 4：计算量和输入都从 16 增至 32，所以比值仍是 1。内层长度让计算量和输入按同一个因子变化，所以不改变比值。
- 最后代入得到 $I=2\cdot2\cdot2/[2(2+2)]=1$ FLOP/byte。两张同布局卡片比较两本账：重读是 $16\div32=0.5$ FLOP/byte，只装一次是 $16\div16=1$ FLOP/byte。手机用纵向布局保留同样三张网格、$K$ 的含义、翻倍对照、公式、约分和结果。
- 末相另用 H100 峰值模型校准：第 1 本 Ch. 4 Step 8 的峰值给出 $989\ \mathrm{TFLOP/s}\div3.35\ \mathrm{TB/s}\approx295$ FLOP/byte。只有明确把 $D$ 算作 HBM 字节时，才把 $I=1$ 与这个分界点比较；不会因此把第 1 步泛称的输入账改写成 HBM 测量。
- 蓝色描边标出当前计算，第一张计算卡高亮时才出现对应图例。收尾问哪种 $M_t\times N_t$ 形状提高这个由形状决定的比值，引出下一步。

### 公式和符号

$$I=\frac{F}{D},\qquad F=2M_tN_tK,\qquad D=b(M_t+N_t)K$$

$$I=\frac{2M_tN_tK}{b(M_t+N_t)K}=\frac{2M_tN_t}{b(M_t+N_t)}$$

$$I^*_{\mathrm{H100}}=\frac{989\ \mathrm{TFLOP/s}}{3.35\ \mathrm{TB/s}}\approx295\ \mathrm{FLOP/byte}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $I$ | 算术强度，单位 FLOP/byte | 舞台顶部的定义 |
| $I^*_{\mathrm{H100}}$ | H100 峰值算力与 HBM 峰值带宽的分界点，约 295 FLOP/byte | 第 1 本 Ch. 4 Step 8 的标称峰值；只用于单独的 HBM 模型 |
| $F$ | 计算量；一次乘法或一次加法各算 1 FLOP | 计算量卡片和第 1 步 |
| $D$ | A、B 每个不同值只装一次时的输入字节 | 输入卡片；$D$ 不是矩阵 B |
| $M_t,N_t$ | 输出 tile 的行数和列数 | C 的 `2 × 2` 形状 |
| $K$ | 内层长度，即每个输出的乘积个数 | 形状卡片；本例为 2 |
| $b$ | 每个输入值的字节数 | 第 1 步构造的 2-byte 账 |

### 代入图上的数

- 计算量：$F=2\times2\times2\times2=16$ FLOPs。
- 输入：$D=2(2+2)\times2=16$ bytes。
- 相除：$I=16\div16=1$ FLOP/byte。
- 约掉 $K$：$I=2M_tN_t/[b(M_t+N_t)]=2\cdot2\cdot2/[2(2+2)]=1$ FLOP/byte。
- 每次重读：$I_{\mathrm{again}}=16\div32=0.5$ FLOP/byte。只装一次：$I_{\mathrm{tile}}=16\div16=1$ FLOP/byte。
- 单独的 HBM 峰值模型：$989\div3.35\approx295$ FLOP/byte。若把 $D$ 算作 HBM 字节，则 $I=1\ll295$，远低于峰值计算与峰值 HBM 传输耗时相等的分界点。

- $K$ 翻倍：固定 $M_t=N_t=b=2$，把 $K$ 从 2 改成 4，会得到 $F=32$ FLOPs 和 $D=32$ bytes。两者都翻倍，所以 $I=32\div32=1$ FLOP/byte 不变。这只是验证约分的算例，不是另一个实测 tile。

### 来源和边界

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:464-487` 推导 tile 的乘加数、输入元素数和 $K$ 的约分。本步把每个乘加计为 2 FLOPs，再除以每值 $b$ bytes，就把来源的每元素乘加比写成 FLOP/byte。zero-to-sglang 第 1 部分第 3 章 §3.3.3 提供 shared memory 复用背景，§4.2.3 把 tiling 放进矩阵乘法路径。第 1 本 Ch. 4 Step 8 提供单独 HBM 分界点所用的 H100 SXM 标称峰值。

主要数值来自构造的逻辑账。它不指定读取发生在哪层存储，不测量带宽，不预测耗时，也不证明比值更大就一定更快。HBM 对照只在明确的分母假设下成立，实际 kernel 达不到两个峰值中的任何一个。本例没有运行模型或 GPU。

### 接下来

第 3 步改变 $2M_tN_t/[b(M_t+N_t)]$ 中的 $M_t$、$N_t$，比较 tile 形状，并说明固定两边之和时为什么方形让乘积最大。

## 第 3 步 · 在相同输入预算下比较形状

> **一句话：** 固定 $M_t+N_t=8$、$K=2$、每个值 2 bytes，输入始终是 32 bytes；`4 × 4` 方形做最多的 64 FLOPs，所以算术强度是 2 FLOP/byte。

### 图上是什么

- 第 2 步用 `2 × 2` tile，输入是 16 bytes。这里的四个 tile 更大，所以输入现在是 32 bytes。和为 8 可以选出四个整数形状：`1 × 7`、`2 × 6`、`3 × 5`、`4 × 4`。四个候选都固定 $K=2$，每个输入值占 $b=2$ bytes，因此共用同一份 32-byte 输入：$D=b(M_t+N_t)K=2\times8\times2=32$ bytes。
- 四张卡分别是 `1 × 7`、`2 × 6`、`3 × 5`、`4 × 4`。每个小格是一个输出，所以网格面积就是 $M_tN_t$。四种形状分别有 7、12、15、16 个输出。
- 每个候选的计算量是 $F=2M_tN_tK$，再用它除以共同的 32-byte 输入得到算术强度。卡片逐一算出结果，并保留已经算过的数字。蓝色描边和填色网格只标当前查看的形状，末相的蓝色形状是方形。
- 收尾卡片代入 $N_t=8-M_t$，把乘积展开为 $8M_t-M_t^2$，再改写成 $16-(M_t-4)^2$。图上说明 `²` 是自乘，`≤` 是不超过，`≥` 是至少。平方不会小于 0，所以 $M_t=4$ 时减去的数最小，此时 $N_t=4$。桌面的方形卡片保留完整的 `64 FLOPs ÷ 32 bytes = 2 FLOP/byte` 账。手机上，共用预算卡片给出 `D = 32 bytes`，方形卡片给出 `64 FLOPs` 和 `I = 2 FLOP/byte`；它们是同一个除法 `64 ÷ 32 = 2`。

### 公式和符号

$$I=\frac{2M_tN_t}{b(M_t+N_t)},\qquad D=b(M_t+N_t)K$$

$$N_t=8-M_t\quad\Rightarrow\quad M_tN_t=8M_t-M_t^2=16-(M_t-4)^2\le16$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $M_t,N_t$ | 输出 tile 的行数和列数，两者之和固定为 8 | 四个候选形状 |
| $K$ | 内层长度，每个候选都是 2 | 第 2 步的形状卡片 |
| $b$ | 每个输入值的字节数，2 bytes | 第 1 步的构造账 |
| $D$ | A、B 每个不同值只装一次时的输入字节 | 共用的预算卡片 |
| $F$ | 计算量，$M_tN_tK$ 次乘积每次记 2 FLOPs | 第 2 步的计算量公式 |
| $I$ | 算术强度，单位 FLOP/byte | 第 2 步的定义 |

这里用到 $(M_t-4)^2\ge0$。只有 $M_t=4$ 时等号成立。因为 $N_t=8-M_t$，这就是 `4 × 4` 方形。

### 代入图上的数

| 形状 $M_t\times N_t$ | 输出格 $M_tN_t$ | 计算量 $F=2M_tN_tK$ | 输入 $D$ | 算术强度 $I=F/D$ |
|---|---:|---:|---:|---:|
| `1 × 7` | 7 | 28 FLOPs | 32 bytes | 0.875 FLOP/byte |
| `2 × 6` | 12 | 48 FLOPs | 32 bytes | 1.5 FLOP/byte |
| `3 × 5` | 15 | 60 FLOPs | 32 bytes | 1.875 FLOP/byte |
| `4 × 4` | 16 | 64 FLOPs | 32 bytes | 2 FLOP/byte |

每一行都是 $D=2\times8\times2=32$ bytes。输出乘积从 7 增到 16，分母不变。因此，方形在这四个候选中算术强度最高，在任意固定和的正数对中也最高。

### 来源和边界

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:464-483` 推导了形状比值，并说明固定 $M_t+N_t$ 时方形让乘积最大。四种形状和数值是新的构造例，配方恒等式由这个固定和直接推出。

这些计数不测量 shared-memory 容量、cache hit、带宽或耗时，也不证明 `4 × 4` 是合适的硬件 tile 尺寸。本步不展开跨 tile 的 L2 复用和硬件尺寸限制。本例没有运行模型或 GPU。

### 接下来

第 4 步让两个输出 tile 共用 A0 块、使用不同的 B 块，再对照一次 L2 命中和一个独立的未命中例，分别计算 HBM 读取量。

## 第 4 步 · 通过 L2 复用 A0

> **一句话：** 两个 `4 × 4` tile 共用 A0、使用不同的 B 块，共做 128 FLOPs；A0 留在 L2 时，HBM 只需提供 48 bytes，而不是 64 bytes，减少 25%。

### 图上是什么

- C0 和 C1 是不同的 `4 × 4` 输出 tile，只是形状和 64-FLOP 计算量相同，不是同一个输出。两者都需要 `4 × 2` 的 A0 输入块。C0 使用 B0，C1 使用不同的 B1；两个 B 块都是 `2 × 4`。每个输入值占 2 bytes，所以 A0、B0、B1 各占 16 bytes。两个 tile 合计 128 FLOPs。
- HBM 是 L2 复制的来源。L2 是共享 cache，cache 为之后的读取留下副本。蓝色标出两个 tile 共用的 A0。`I(HBM)` 表示 FLOPs 只除以 HBM bytes；由 L2 提供的字节不进这个分母。
- C0 先从 HBM 读取 A0 和 B0，增加 `16 + 16 = 32` bytes。在构造的命中例里，L2 留下 A0。随后 C1 需要 A0 和 B1。最后的 L2 文字保留「C0 读取 → 留下 → C1 命中」这条顺序：C1 在 L2 找到 A0 的副本，只有 B1 再增加 16 个 HBM bytes。HBM 提供 48 bytes，L2 提供 16 bytes。
- 最后的对照使用两个独立例子。「未命中 · 没有 A0 副本」表示 C1 没有副本可用，再从 HBM 读取 A0：A0 两次加 B0、B1，得到 `2×16 + 2×16 = 64` bytes。「命中 · C1 在 L2 找到 A0」只从 HBM 读一次 A0：A0 一次加 B0、B1，得到 `16 + 2×16 = 48` bytes。它们是同一组计算的两种 cache 结果，不是同一次运行先后发生的两种命运。命中少读 64 中的 16 个 HBM bytes，即 25%。
- 末相另用 H100 峰值模型，把命中例的 $I_{\mathrm{HBM,hit}}\approx2.67$ 与第 1 本 Ch. 4 Step 8 的 $989\ \mathrm{TFLOP/s}\div3.35\ \mathrm{TB/s}\approx295$ FLOP/byte 分界点比较。两个只算 HBM 的例子都远低于这个分界点。此对照不把 L2 字节加入分母，也不声称实测 kernel 受内存限制。
- 收尾问 A0 怎样到达 C0 的计算。本步解释第一次读取之后怎样复用，不展开最初搬运 tile 的机制。

### 公式和符号

$$D_{A0}=4\times2\times b=16\ \text{bytes},\qquad D_{B0}=D_{B1}=2\times4\times b=16\ \text{bytes}$$

$$F=2\times(2M_tN_tK)=128\ \text{FLOPs}$$

$$D_{\mathrm{miss}}=2D_{A0}+D_{B0}+D_{B1}=64\ \text{bytes}$$

$$D_{\mathrm{hit}}=D_{A0}+D_{B0}+D_{B1}=48\ \text{bytes},\qquad H=D_{A0}=16\ \text{bytes}$$

$$s=\frac{D_{\mathrm{miss}}-D_{\mathrm{hit}}}{D_{\mathrm{miss}}}=\frac{16}{64}=25\%$$

$$I_{\mathrm{HBM,miss}}=\frac{F}{D_{\mathrm{miss}}}=\frac{128}{64}=2,\qquad I_{\mathrm{HBM,hit}}=\frac{F}{D_{\mathrm{hit}}}=\frac{128}{48}\approx2.67$$

$$I^*_{\mathrm{H100}}=\frac{989\ \mathrm{TFLOP/s}}{3.35\ \mathrm{TB/s}}\approx295\ \mathrm{FLOP/byte}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $D_{A0}$ | C0、C1 共用的 A0 块的字节数 | 输入卡片：4 行 × 2 个值 × 2 bytes |
| $D_{B0},D_{B1}$ | 两个不同 B 块的字节数 | 输入卡片：2 行 × 4 个值 × 2 bytes |
| $b$ | 每个输入值的字节数，2 bytes | 第 1 步的构造账 |
| $M_t,N_t$ | 输出 tile 的行数和列数，都是 4 | 第 3 步的方形 |
| $K$ | 内层长度，2 | 第 2 步的形状卡片 |
| $F$ | 两个输出 tile 的总计算量 | 两张输出卡的 64 FLOPs |
| $D_{\mathrm{miss}},D_{\mathrm{hit}}$ | A0 从 HBM 读两次或一次时的 HBM 字节数 | 最后的两张对照卡片 |
| $H$ | C1 从 L2 读取 A0 时提供的字节数 | `L2 提供` 计数器；这是字节数，不是事件数 |
| $s$ | 命中后少读的 HBM 比例 | 最后的节省行 |
| $I_{\mathrm{HBM,miss}},I_{\mathrm{HBM,hit}}$ | 计算量除以所选例子的 HBM 字节数，不算 L2 提供的字节 | `I(HBM)` 定义和对照卡片；与第 2 步除以全部输入不同，也不是耗时测量 |
| $I^*_{\mathrm{H100}}$ | H100 峰值算力与 HBM 峰值带宽的分界点，约 295 FLOP/byte | 第 1 本 Ch. 4 Step 8 的标称峰值；与两个只算 HBM 的例子分开比较 |

### 代入图上的数

| 例子 | A0 来自 HBM | B0 来自 HBM | B1 来自 HBM | L2 命中 | 计算量 | HBM 算术强度 |
|---|---:|---:|---:|---:|---:|---:|
| 未命中：没有 A0 副本 | 32 bytes | 16 bytes | 16 bytes | 0 bytes | 128 FLOPs | $128\div64=2$ FLOP/HBM byte |
| 命中：C1 在 L2 找到 A0 | 16 bytes | 16 bytes | 16 bytes | 16 bytes | 128 FLOPs | $128\div48=2.666\ldots\approx2.67$ FLOP/HBM byte |

HBM 少读 $64-48=16$ bytes。相对未命中例的 64 bytes，这是 $16\div64=0.25=25\%$。两例都做同样的 128 FLOPs，只有读取路径不同。

单独的 H100 分界点是 $989\div3.35\approx295$ FLOP/byte。未命中例为 $2\ll295$，命中例为 $2.67\ll295$。这里比较的是只算 HBM 的算术强度与标称峰值，不是实测 kernel 耗时。

### 来源和边界

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:483-487` 说明同一行的多个 CTA 通过 L2 共享 A 的同一块。CTA 是分配到一个输出 tile 的工作组；本例使用两个输出 tile，C0 和 C1。zero-to-sglang 第 1 部分第 3 章 §3.3.2 说明 L2 位于 GPU 芯片内，由所有 SM 共享，并由硬件管理；SM 是运行工作组的 GPU 计算单元。§3.3.3 区分了共享的 L2 与一个 block 自己的 shared memory。第 1 本 Ch. 4 Step 8 提供单独 HBM 分界点所用的 H100 SXM 标称峰值。

这些 `4 × 4` tile 和所有字节数都是新的构造例。命中例假设 A0 一直留在 L2，直到 C1 读取。未命中例是独立的反事实，A0 没有留下。硬件可能驱逐数据，因此命中和 25% 的减少都不是保证。这些只是逻辑字节账，不是 cache 命中率、带宽或耗时测量。实际 kernel 达不到两个峰值中的任何一个。本例没有运行模型或 GPU。

### 接下来

规划中的第 46 章回答 TMA descriptor 怎样把 A0 这样的跨步 tile 从 global memory 搬进工作组的 shared memory。该章尚未 ready，本章仍是草稿；不声称已有 ready 的后续章。
