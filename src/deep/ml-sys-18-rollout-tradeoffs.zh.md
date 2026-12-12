## 第 1 步 · 相同 prefix 可能聚起长 decode

**一句话。** prefix-maximum routing 能减少重复 prefill，同时也可能把四个长回答全分给同一 worker。

### 图上是什么

- A1–A4 共享一段 6-token 开头，每个还要 8 个 decode 单位。B1–B4 共享另一段 6-token 开头，每个还要 2 个。
- decode 单位是本章构造的回答生成单位，沿用第 17 章的图示时间格，不表示秒。
- prefix maximum 把 A 全分给 worker 0，把 B 全分给 worker 1。请求名字和各自的 decode 长度一起移动。
- 蓝柱计算 decode：worker 0 是 $4\times8=32$，worker 1 是 $4\times2=8$。
- 橙柱按本章的复用规则计算 prefill：每个 worker 先算一段共享的 6-token 开头，再算四个请求各自的 2 个独立 prompt token。
- 较慢的 worker 完成后，这一轮才结束。worker 1 随后空等 $32-8=24$ 个单位。
- 一条脚注直接写出构造规则：每个 worker 内逐个处理请求，完成点是较慢 worker 的 decode 总量，prefill 另用刻度，不表示实际耗时。

### 公式与符号

$$D_w=\sum_{r\in w}d_r,\qquad F=\max_wD_w$$

$$P_w=p+\sum_{r\in w}u_r$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $d_r$ | 请求 $r$ 的构造 decode 单位 | 图上 A 为 8，B 为 2 |
| $D_w$ | 分给 worker $w$ 的 decode 总量 | 该 worker 各请求之和 |
| $F$ | 每个 worker 内顺序处理时的完成点 | 最大的 $D_w$ |
| $p$ | 每个 worker 只算一次的共享 prefix 长度 | 构造值 6 |
| $u_r$ | 请求 $r$ 独有的 prompt 长度 | 构造值 2 |
| $P_w$ | 复用 prefix 后 worker $w$ 的 prefill 量 | 左式 |

### 代入图上的数

$$D_0=4\times8=32,\qquad D_1=4\times2=8$$

$$P_0=P_1=6+4\times2=14$$

$$F=\max(32,8)=32,\qquad I_1=32-8=24$$

这里让每个 worker 顺序处理自己的请求，只为不用模拟器也能比较总量。真实 worker 可以采用别的调度。原文给出路由的取舍，没有给这些请求长度或加速比。

### 接下来

下一步列出三种后续选择，分开它们的成本：请求去哪里、权重何时更新、计算图能放多少位置。

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:76`。固定 worker 清单和图示 decode 单位回指第 17 章第 1 步。

## 第 2 步 · 列出三笔不同的成本

**一句话。** 三种后续选择分别作用于请求位置、loss 批次显存和计算图容量，不能互相替代。

### 图上是什么

- 第一格回顾第 1 步的 decode 32 对 8，以及 prefill 14 + 14。
- 第 1 张卡移动同一批 A、B 请求，同时检查 prefill 复用和 decode 均衡，不假设收益没有代价。
- 第 2 张卡把 1024 条完整记录分成四组 256 条，再统一更新一次权重。完整 rollout 仍排在所有 loss 批次之前。
- 第 3 张卡把计算图从 12 个位置扩到 17 个。它解决容量问题，在原文的部署路径里需要重启。
- 三张卡对应不同瓶颈，不是每个请求都必须按顺序经过的三道工序。

### 公式与符号

这张地图不共用数值公式，后面每一步分别定义自己的量。每张卡只问两个分类问题：哪个对象改变了，哪种等待仍然留下？

### 代入图上的数

这些数字是后续例子的预告，不是三次实验结果：32 和 8 来自第 1 步，$1{,}024=4\times256$ 是原文的 gradient accumulation 例子，$12\to17$ 是本章构造的 context 上限例。

### 接下来

先打开第 1 张卡：保持同样八个请求，用同一刻度比较 prefix maximum 和按 decode 均衡的分配。

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:76,105-111`。

## 第 3 步 · 用更多 prefill 换均衡 decode

**一句话。** 每个 worker 分到两个长回答和两个短回答后，decode 都是 20；两段 prefix 都要重复计算，总 prefill 从 28 增到 40。

### 图上是什么

- 两张卡都保留同一批请求：A1–A4 各 8 个 decode 单位，B1–B4 各 2 个。每组内部仍有 6 个共享 prefix token，每个请求有 2 个独立 prompt token。
- prefix-maximum 卡把 A 分给 worker 0，把 B 分给 worker 1。decode 是 32 对 8，总 prefill 是 $14+14=28$。
- 均衡卡把 A1、A2、B1、B2 分给 worker 0，把 A3、A4、B3、B4 分给 worker 1，两边 decode 都是 20。
- 均衡分配后，每个 worker 都要处理两段 prefix，prefill 是 $(6+2\times2)+(6+2\times2)=20$，两边合计 40。
- 蓝色 decode 柱共用 0–32 刻度，橙色 prefill 柱另用共用的 0–40 刻度。变化量是 prefill 多 12，完成点少 12。
- 一条脚注保留同一构造规则：每个 worker 内逐个处理请求，完成点是较慢 worker 的 decode 总量，prefill 另用刻度，不表示实际耗时。

### 公式与符号

$$D_w=2d_A+2d_B,\qquad P_w=(p+2u)+(p+2u)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $d_A,d_B$ | 每个 A 或 B 请求的 decode 单位 | 构造值 8 和 2 |
| $p$ | 一组内部共享的 prefix 长度 | 构造值 6 |
| $u$ | 每个请求独有的 prompt 长度 | 构造值 2 |
| $D_w$ | 均衡分配后任一 worker 的 decode | 两个 A 加两个 B |
| $P_w$ | 均衡分配后任一 worker 的 prefill | 两段 prefix 各带两个独立尾部 |

### 代入图上的数

$$D_0=D_1=2\times8+2\times2=20$$

$$P_0=P_1=2\times(6+2\times2)=20,\qquad P_{total}=40$$

$$\Delta P=40-28=12,\qquad \Delta F=32-20=12$$

这组对照只说明两笔成本会一起变，不表示均衡分配总是更好。复用方式、调度以及真实 prefill／decode 成本都会改变结果。原文给出取舍动机，没有给这个分配或 12 单位的实测收益。

### 接下来

第 2 张卡问另一件事：四个较小的 loss 批次能否免去权重更新前等待完整 rollout 的时间？

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:76`。

## 第 4 步 · 累积四个 loss 批次再更新一次

**一句话。** 四批 256 条记录依次加入同一个梯度 G；同一组权重 W 在四次累加完成前一直保持 v0。

### 图上是什么

- rollout 框起初是 0/1024 条完成记录，loss 正在等待。随后同一个框变成 1024/1024，全部由 policy v0 生成。
- 四张 loss 卡按顺序计算。第 $i$ 张卡读 256 条记录，这批算完时才产生 $g_i$。
- 同一行 G 逐批累加：$0\to g_1\to g_1+g_2\to g_1+g_2+g_3\to g_1+g_2+g_3+g_4=\sum g$。
- 同一行 W 在四次累加期间一直是 v0。下一相才把这一行改成 v0 → v1，并标出一次更新。
- 成本区单独列出三件事：这份示意账每批放 256 条记录，loss 1 之前仍要集齐 1024 条完整 trajectory，rollout／training 切换可能有开销但没有计时。
- 第 17 章第 6 步用 token 来源定义 strict on-policy。本例训练 token 全来自 v0，而 v0 在唯一一次更新前始终是当前 policy。

### 公式与符号

$$N=Km,\qquad G_0=0,\qquad G_i=G_{i-1}+g_i\quad(i=1,\ldots,K)$$

$$G=G_K=\sum_{i=1}^{K}g_i,\qquad W_i=\begin{cases}v_0,&0\le i<K,\\v_1,&i=K.\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 可用于这次更新的完整记录数 | 原文：1024 |
| $K$ | 更新前的 loss 小批次数 | 原文：4 |
| $m$ | 每个小批次的记录数 | $N/K=256$ |
| $g_i$ | 第 $i$ 个小批次产生的梯度信号 | 第 $i$ 批算完时产生 |
| $G_i$ | 第 $i$ 批后，同一个累积梯度的值 | 左侧递推式 |
| $G$ | 唯一一次更新使用的累积梯度 | $G_K$，即四批之和 |
| $W_i$ | 第 $i$ 批后，同一组模型权重 | 更新相之前一直是 $v_0$ |
| $v_0,v_1$ | 唯一一次更新前后的 policy 权重 | $v_0$ 生成了全部 rollout trajectory |

### 代入图上的数

$$1{,}024=4\times256$$

$$G_0=0,\quad G_1=g_1,\quad G_2=g_1+g_2,\quad G_3=g_1+g_2+g_3$$

$$G_4=g_1+g_2+g_3+g_4=\sum g,\qquad W_0=W_1=W_2=W_3=v_0,\quad W_4=v_1$$

四次梯度累加后只有一次参数更新。1024 条 trajectory 全来自 v0，所以本例保持 strict on-policy。loss 1 没有提前开始，图上也没有真实秒数或显存字节数。

原文提醒 rollout 与 training 反复切换可能增加开销。这里只把它列为可能的成本，不声称测到了变慢。

### 接下来

第 3 张卡离开 rollout 调度，打开另一个限制：已启动引擎的计算图只有 12 个位置，一条请求却需要 16 个。

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:105-109`。strict on-policy 的 token 来源定义回指第 17 章第 6 步。

## 第 5 步 · 请求超出计算图就重启

**一句话。** 启动后的计算图只有 12 个位置，请求需要 16 个，原文的部署路径要以 17 个位置重启引擎，让构造的客户端重交 16 个 token，再生成第 17 个。

### 图上是什么

- 第一台 server 在启动时固定计算图，context length 是 12。12 个描边格就是可用位置。
- 请求有 10 个 prompt 位置和 6 个回答位置，总共需要 16 格。
- 对照时，超出 12 的 4 格变红：$16-12=4$ 个位置装不下。
- 红色重启卡先停掉旧引擎，再以 context length 17 启动。原文描述的是 kill and relaunch，本步不画成原地扩容。
- 新计算图有 17 格。客户端重交 10 个 prompt 和 6 个已生成 token，新引擎重算这 16 个蓝格，不恢复旧引擎的生成状态。还剩一个空格，新引擎生成第 17 个 token 时，它变成橙色。
- 这里的 context length 指启动后的图能容纳的 prompt 加回答位置上限。12 和 17 都是构造值，不是引擎默认值。

### 公式与符号

$$R=P+A,\qquad \text{fits}\iff R\le C$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P$ | 请求的 prompt 位置数 | 构造值 10 |
| $A$ | 请求的回答位置数 | 构造值 6 |
| $R$ | 请求需要的总位置数 | $P+A=16$ |
| $C$ | 启动时编译进图的 context length | 构造值 12，随后 17 |

### 代入图上的数

$$R=10+6=16>C_{old}=12,\qquad R-C_{old}=4$$

$$C_{new}=17,\qquad R=16=C_{new}-1$$

$$R+1=17=C_{new}$$

重算后第 17 格还空着，所以下一次 decode 有位置可写。原文提供启动约束和重启机制，没有给这些上限、重启耗时或请求状态恢复顺序。客户端重交和第 17 个 token 都是本章构造的。权重 checkpoint 只存模型权重，不存被中断请求的生成状态，所以新引擎重算重交的 token，而不是从 checkpoint 恢复这次生成。

### 收尾

本章收尾把计算图容量和生成状态恢复分开：客户端重交 16 个 token，引擎重算它们，再用剩下的空格生成第 17 个。三种工具各自处理不同成本，不给它们排一个通用的性能名次。

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:111,119`。
