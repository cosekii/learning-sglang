## 第 1 步 · 32 张 GPU，不是 1,024 张

**一句话。** DeepSeek-V3 的 prefill 让 attention 和 MoE 共用同 32 张物理 GPU。

### 图上是什么

- 左面板把 TP4、DP8 和 EP32 三个布局名字相乘，得到错误的硬件数 1,024。
- 右面板从四个节点、每节点八张 GPU 开始。TP4 × DP8 形成 32 张 attention GPU；EP32 随后又让同 32 张卡承担 expert 工作。
- 32 张小卡就是物理 GPU。布局标签改变时，小卡的位置不动。
- 蓝色表示实际部署，红色表示错误的标签相乘。

### 公式 + 符号表

$$G=N\times8=T\times D=E,\qquad W=T\times D\times E$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $G$ | prefill 部署里的物理 GPU 数 | 报告中的四个节点 |
| $N$ | 节点数 | 最小 prefill 单元为四个 |
| $T$ | attention 的 tensor parallel 度 | TP4 |
| $D$ | attention 的 data parallel 度 | DP8 |
| $E$ | expert parallel 度 | EP32 |
| $W$ | 把所有布局名字相乘的错误结果 | 只作为被否决的算式展示 |

### 代入图上的数

$$G=4\times8=32,\qquad T\times D=4\times8=32,\qquad E=32$$

$$W=4\times8\times32=1{,}024,\qquad W/G=1{,}024/32=32$$

朴素乘积多算出 32 倍的 GPU。它错在这些名字描述的是同一批硬件上不同模型部分的分工。

### 说明

node 是一台装有 GPU 的电脑，deployment 是服务这个模型的一批 GPU。Tensor Parallelism（TP）拆分一次 attention 计算，Data Parallelism（DP）把不同请求分给 attention 组，所以 TP × DP 数的是 attention GPU。Expert Parallelism（EP）把 MoE expert 分到同一些 GPU 上，所以 EP 不再增加硬件乘数。本书第 27 章第 3–6 步已经展示 DP Attention 如何收集激活做共享计算，第 29 章第 2–6 步已经跟随 token 走完 EP。

### 接下来

第 2 步组成八个 attention 组，每组放四张物理 GPU。

出处：DeepSeek-V3 Technical Report v2 §3.4.1；`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12` 的 [zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §6，`course-material/ch/part3/第4章_横向扩展.md`。

## 第 2 步 · 八个 attention 组，每组四张卡

**一句话。** DP8 组成八个请求组，每组有四张 TP GPU。

### 图上是什么

- 八张大卡在桌面排成两行，在手机排成四行。每张大卡里有四张 GPU 小卡。
- 起初，大卡是虚线边框。它们成为 DP attention 组时，边框变蓝。
- 物理编号从 g0 连续到 g31。第 0 组有 g0–g3，第 7 组有 g28–g31。
- 请求 A 和它的 KV 出现在 DP 第 0 组，请求 B 和它的 KV 出现在 DP 第 1 组。KV 标签覆盖整个组，不指向组内某一张卡。

### 公式 + 符号表

$$G_{\mathrm{attention}}=D\times T$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $G_{\mathrm{attention}}$ | 做 attention 的物理 GPU 数 | 本步的卡 |
| $D$ | DP 请求组数 | 报告中的 DP8 |
| $T$ | 一组内分担 attention 的 GPU 数 | TP4 |

### 代入图上的数

$$G_{\mathrm{attention}}=8\times4=32$$

使用从 0 开始的组号 $i$，第 $i$ 组持有编号 $4i$ 到 $4i+3$。第 0 组因此从 g0 开始，第 7 组在 g31 结束。

### 说明

DP Attention 把不同请求分给不同 attention 组。本书第 27 章第 1–2 步对照了复制的请求历史和每请求独立的所有者。DeepSeek-V3 报告指定TP4 和 DP8，但没有描述 TP4 组内的 KV 布局。本步因此只按组标注 KV，不虚构组内每卡怎样分片。

### 接下来

第 3 步保持每张 GPU 卡的位置不变，把卡里的内容从 attention 分工换成原有 expert 实例。

出处：DeepSeek-V3 Technical Report v2 §3.4.1；`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12` 的 [zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §3.1。

## 第 3 步 · 同一批 GPU 改放 expert

**一句话。** EP32 在同 32 张 GPU 上各放八个原有 expert。

### 图上是什么

- GPU 编号 g0–g31 保持原样。卡片变蓝，并出现一个构造的 expert 编号范围。
- expert 实例是一张 GPU 上存储的一份 expert 副本。「原有」指加入冗余副本前的初始集合。
- 每张卡有八份原有 expert 实例。构造编号让第 $i$ 张 GPU 对应 E$8i$ 到 E$8i+7$，用来展示计数。
- 报告给出 EP32 和每卡八个原有 expert，但没有给 expert 编号到 GPU 的映射。构造的 g0 E0–E7 和 g31 E248–E255 只演示总数，不声称这是报告中的实际摆放。
- 最后的计数不包括第 4 步加入的冗余 expert 副本。

### 公式 + 符号表

$$N_{\mathrm{original}}=E\times n$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $N_{\mathrm{original}}$ | prefill 的原有 expert 实例数 | 32 张卡上的编号范围 |
| $E$ | expert parallel 度，也是物理 GPU 数 | EP32 |
| $n$ | 每卡原有 expert 数 | 报告中的八个 |

### 代入图上的数

$$N_{\mathrm{original}}=32\times8=256$$

在构造编号中，从 0 开始给 GPU 编号，第 $i$ 张卡的首个 expert 编号是 $8i$，末尾是 $8i+7$。代入 $i=31$ 得 E248–E255。32 段构造范围恰好覆盖 256 个位置，没有重叠；报告支持总数，不支持这个特定排列。

### 说明

本书第 29 章第 2–6 步已经跟随激活走完 dispatch、选中的 expert 计算和 combine。本步不重放 token 路线，而是确定原有 expert 实例的位置。下一步再加入冗余副本，就不会把副本误算成新 GPU。

### 接下来

第 4 步给每卡增加一个冗余 expert 位置，并用一个构造的热点 expert 演示副本怎样分担 token。

出处：DeepSeek-V3 Technical Report v2 §3.4.1 给出 EP32 和每卡八个原有 expert。expert 编号范围是用于验算总数的构造标签，不是报告中的实际摆放。

## 第 4 步 · 给热点 expert 加副本

**一句话。** 每张 prefill GPU 增加一个冗余 expert，总共增加 32 份用于分担负载。

### 图上是什么

- 左面板是构造负载例。g0 的原有 E7 起初有 12 个 token，g1 上还没有 E7 副本。
- 随后 g1 出现冗余 E7′。撇号表示 E7 的额外副本，g1 仍保留原有的 E8–E15。构造的 12 个 token 变成每个副本各 6 个。
- 蓝色表示原有 expert，橙色表示冗余副本。6 + 6 是本教学例选择的数字，不是报告测量，也不保证实际均分。
- 右面板使用公开部署数量：32 张 GPU 各增加一个冗余 expert。256 份原有实例加 32 份冗余实例，总共 288 份。

### 公式 + 符号表

$$R=E\times r,\qquad N_{\mathrm{total}}=N_{\mathrm{original}}+R,\qquad L_0=L_1=L/2$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $R$ | 冗余 expert 实例数 | 每张 prefill GPU 一个 |
| $r$ | 每卡冗余 expert 数 | 报告中的一个 |
| $N_{\mathrm{total}}$ | 原有加冗余 expert 实例数 | 本步部署账 |
| $L$ | 加副本前的构造 token 负载 | 12 个 token |
| $L_0,L_1$ | 加副本后的构造负载 | 本例每份六个 |

### 代入图上的数

$$R=32\times1=32,\qquad N_{\mathrm{total}}=256+32=288$$

$$L_0=L_1=12/2=6$$

部署增加 expert 副本，不增加物理 GPU。构造均分说明副本为什么能分担热点负载，不说明在线算法怎样选择 expert，也不证明它总能均分。

### 说明

报告统计在线请求中每个 expert 的负载，选择高负载 expert，并定期检查哪些热点需要副本。10 分钟是报告举的检查周期，不是固定保证。报告还描述在节点内重排 expert，尽量均衡负载而不增加跨节点 all-to-all 流量。这个重排过程没有在图上展开。

### 接下来

第 5 步转到浅层 dense MLP，对照它的 TP1 通信边界与 attention、MoE 的分工。

出处：DeepSeek-V3 Technical Report v2 §3.4.1。12-token 负载和均分都明确标为构造例。

## 第 5 步 · dense MLP 每次计算留在一张卡

**一句话。** 浅层 dense MLP 使用 TP1，所以内部计算不需要 TP 通信。

### 图上是什么

- attention 行显示 TP4 + DP8 和四张卡的请求组，组内有 TP 通信。
- MoE 行显示 EP32，以及 g0 和 g8 之间的一条 dispatch／combine 示例路径。这两张卡只用于说明路径，报告没有把某个 token 分给这两个编号。
- 浅层 dense MLP 行把 `x → MLP → y` 留在 g0 上。TP1 表示一张 GPU 算完整个 MLP，所以这一行没有 TP 连接。
- 蓝色每次高亮一行。最后一帧保留 dense 行高亮，并总结不同层类型在同一批 GPU 上使用不同布局。

### 公式 + 符号表

$$T_{\mathrm{dense}}=1,\qquad L_{\mathrm{TP}}=T_{\mathrm{dense}}-1=0$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $T_{\mathrm{dense}}$ | 浅层 dense MLP 内的 tensor parallel 度 | 报告中的 TP1 |
| $L_{\mathrm{TP}}$ | 这个 MLP 内跨 GPU 的 TP 连接数 | 一张卡没有第二个 TP 对端 |

### 代入图上的数

$$T_{\mathrm{dense}}=1,\qquad L_{\mathrm{TP}}=1-1=0$$

这个 0 只指浅层 dense MLP 内的 TP 通信，不把 attention、MoE 或前后其他层的通信次数变成 0。

### 说明

dense MLP 是没有路由 expert 的普通前馈块。「浅层」指前部层，报告没有给出具体层号。报告选择 TP1 来省去这些层的 TP 通信，没有把 TP1 写成所有 dense MLP 的通用规则。attention 仍使用 TP4 和 DP8，MoE 仍使用 EP32。

### 接下来

第 6 步把这套 prefill 部署与 decode 的 320 张 GPU 放在同一尺度，推导 decode 的数量。

出处：DeepSeek-V3 Technical Report v2 §3.4.1。

## 第 6 步 · decode 也复用同 320 张 GPU

**一句话。** decode 的 TP4、DP80 和 EP320 都指同 320 张物理 GPU。

### 图上是什么

- prefill 和 decode 两柱共用一把尺。它们是独立 GPU 集，所以这次对照不把两套数量相加。
- 最小部署单元是报告中该阶段的最小部署。decode 有 40 个节点，每节点八张 GPU；attention 使用 TP4 和 DP80，MoE 使用 EP320。
- 表格保留 prefill 供对照。每张 decode GPU 存一个 expert，它可以是原有、冗余或 shared expert。
- shared expert 是每个 token 都使用的 expert，redundant expert 是热点 expert 的额外副本。数量账为 `256 个原有 + 64 个冗余或 shared = 320`；64 属于同 320 张 GPU，不是新增硬件。
- 被否决的乘积是 `4 × 80 × 320 = 102,400`。正确的物理数量是 `4 × 80 = 320 = EP320`。

### 公式 + 符号表

$$G_d=N_d\times8=T_d\times D_d=E_d,\qquad N_{\mathrm{original}}+N_{\mathrm{redundant/shared}}=320$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $G_d$ | decode 物理 GPU 数 | 报告中的 40 个节点 |
| $N_d$ | decode 节点数 | 40 |
| $T_d$ | decode attention 的 tensor parallel 度 | TP4 |
| $D_d$ | decode attention 的 data parallel 度 | DP80 |
| $E_d$ | decode expert parallel 度 | EP320 |
| $N_{\mathrm{original}}$ | 原有 expert 数 | 第 3 步同模型的 256 个 |
| $N_{\mathrm{redundant/shared}}$ | 负责冗余或 shared expert 的 GPU 数 | 报告中的 64 张 |

### 代入图上的数

$$G_d=40\times8=320,\qquad4\times80=320,\qquad E_d=320$$

$$256+64=320,\qquad4\times80\times320=102{,}400$$

64 已经包含在 320 内，不能再加一次。两柱表示 decode 的物理 GPU 数是 prefill 的十倍，不比较延迟或吞吐量。

### 说明

decode 把 shared expert 当作 routed expert，也就是每个 token 都会选择它。本章不展开直接点对点 InfiniBand 传输、IBGDA、动态冗余或报告中的双 microbatch 探索。这些机制不改变本步的物理布局数量。

### 接下来

第 7 步用一张选择地图和一条计数规则收尾，让每种布局只对应自己负责的模型部分。

出处：DeepSeek-V3 Technical Report v2 §3.4.2。

## 第 7 步 · 按需要拆分的对象选择布局

**一句话。** 组合部署让物理 GPU 跨布局复用，所以硬件数量来自实际部署组，而不是名字相乘。

### 图上是什么

- 一层放不进一张 GPU 时，TP 拆它的权重和计算，代价是 TP 通信。
- 多卡重复保存 KV 时，DP Attention 拆请求和它们的 KV，后续共享层仍要交换激活。
- expert 权重放不进一张 GPU 时，EP 拆 MoE expert，需要 dispatch 和 combine。
- 模型必须跨节点时，PP 拆连续模型层。它有 stage 间传输、填入和收尾气泡。本书第 30 章讲过这个机制，报告 §3.4 的部署没有点名 PP。
- 每一相填好一行。最后一帧复算物理数量：prefill `4 × 8 = 32 = EP32`，decode `4 × 80 = 320 = EP320`。

### 公式 + 符号表

$$G_{\mathrm{physical}}=\left\lvert\bigcup_j U_j\right\rvert,\qquad G_{\mathrm{physical}}\neq T\times D\times E$$

| 符号 | 含义 | 从哪来 |
|---|---|---|
| $U_j$ | 部署中第 $j$ 个不同的物理 GPU 集合 | 部署指明的节点和组 |
| $G_{\mathrm{physical}}$ | 不同物理 GPU 的总数 | 这些集合的并集，不是布局标签的乘积 |
| $T,D,E$ | 某个模型部分的 TP、DP、EP 度 | 第 1、6 步 |

### 代入图上的数

prefill 只有一个共享集合：$G=4\times8=32=E$。decode 也只有一个共享集合：$G=4\times80=320=E$。

这里不能采用朴素乘积，因为 attention 和 MoE 使用同一集合。如果另一套部署真的使用互不重叠的 GPU 集合，就把各集合的大小相加。

### 说明

选择地图来自 zero-to-sglang 第 3 部分第 4 章 §6。先找出需要拆分的对象，再计算通信和等待。本章不比较吞吐量，不复现 prefill/decode 传输协议，也不展开直接 InfiniBand 传输、IBGDA、动态冗余或双 microbatch 重叠。

### 接下来

本章在这里收尾。让每个布局名字只对应它负责的模型部分，每张物理 GPU 只数一次。

出处：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12` 的 [zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §6；DeepSeek-V3 Technical Report v2 §3.4。
