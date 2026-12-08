## 第 1 步 · 一个 token 需要两张卡上的专家

**一句话。** 四个 token 各需要两个专家网络，专家并行把这些专家网络放在不同 GPU 上。

### 图上是什么

- 蓝卡是当前 token 激活：`x0`、`x1` 从 GPU 0 出发，`x2`、`x3` 从 GPU 1 出发。
- 橙卡是专家权重。GPU 0 持有 E0、E1，GPU 1 持有 E2、E3。本章不移动这些权重。
- 动画依次把 `t0`、`t1`、`t2`、`t3` 放到各自的初始激活旁。最后一相单独看 `t0`：它需要 GPU 0 的 E0 和 GPU 1 的 E2。
- 本例有四个 token，每个选两个专家，所以共有八份专家工作。这个构造布局不表示耗时。

### 公式与符号

$$J=T\times k,\qquad E=G\times e$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T$ | 构造批次的 token 数 | 四个：`t0` 到 `t3` |
| $k$ | 每个 token 选择的专家数 | 本章构造为两个 |
| $J$ | 这批的专家工作数 | $T\times k=8$ |
| $G$ | 保存专家权重的 GPU 数 | 两张 |
| $e$ | 每张 GPU 常驻的专家数 | 每卡两个 |
| $E$ | 本例的可路由专家数 | $G\times e=4$ |

### 代入图上的数

$$J=4\times2=8,\qquad E=2\times2=4$$

本例给 `t0` 一个本地专家 E0 和一个远端专家 E2。它的激活必须到达 E2，E2 的结果也必须返回，`t0` 才能得到一份完整输出。

### 背景

Mixture of Experts（MoE）层里有多套专家网络。router 为每个 token 选少数几套，不让每个 token 都跑完全部专家。Expert Parallelism（EP，专家并行）把不同专家分到不同 GPU，每张卡只保存自己那份专家权重。

本章跟随一个 normal DeepEP 构造例，不比较 EP 后端，也不声称拆分专家会让这批计算更快。

### 接下来

第 2 步给出 router 为四个 token 构造的 top-2 选择和权重。

来源：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12` 的 [zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §4.1–4.2，`course-material/ch/part3/第4章_横向扩展.md:90-115`。

## 第 2 步 · router 选出专家和权重

**一句话。** router 为每个 token 选两个专家，并给每个选择一份路由权重。

### 图上是什么

- 四个 token 行从一开始就在图上。专家选择、权重与求和依次替换等待文字。
- 蓝色表示选中的专家与权重。计数从 0 增至 8 个选择，每显示一行增加两个。
- 每行都写出 `权重 1 + 权重 2 = 1`。末行再次给出 `4 × 2 = 8` 个专家选择。
- 脚注把这条规则限定在启用 `renormalize` 的构造 top-2 输出中。

### 公式与符号

$$w_{i,1}+w_{i,2}=1,\qquad J=T\times k$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | 原 token 的编号 | 本步的 `t0` 到 `t3` |
| $w_{i,j}$ | token $i$ 的第 $j$ 个选择的路由权重 | 本行构造值 |
| $T$ | token 数 | 第 1 步：四个 |
| $k$ | 每个 token 的选择数 | 第 1 步：两个 |
| $J$ | 专家选择总数 | $T\times k=8$ |

### 代入图上的数

| token | 选中的专家与权重 | 权重和 |
|---|---|---|
| `t0` | E0：0.6；E2：0.4 | $0.6+0.4=1$ |
| `t1` | E1：0.7；E3：0.3 | $0.7+0.3=1$ |
| `t2` | E0：0.5；E2：0.5 | $0.5+0.5=1$ |
| `t3` | E1：0.2；E3：0.8 | $0.2+0.8=1$ |

### 背景

路由权重表示专家输出占多大份额，不是第 1 步橙色卡片保存的专家网络参数。top-$k$ 表示为一个 token 保留分数最高的 $k$ 个专家。启用 `renormalize` 时，选中的权重除以它们的和，所以本步两个权重之和为 1。其他配置可以不归一化。这些行是构造输出，不是实测 router logits，也不代表某个模型的默认行为。

### 接下来

第 3 步根据专家编号，把每份激活送到所选专家所在的 GPU。

来源：`sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b` 的 `python/sglang/srt/layers/moe/topk.py:38-56,259-324`；[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §4.1，`course-material/ch/part3/第4章_横向扩展.md:92-98`。

## 第 3 步 · dispatch 把激活送到专家所在卡

**一句话。** dispatch 给每个选中的专家一份 token 激活，只有专家在另一张卡时才跨卡复制。

### 图上是什么

- 顶行把这种交换叫作 **All-to-All**：每张 GPU 都发送并接收激活。dispatch 把激活送到所选专家所在的 GPU。
- GPU 0 持有 E0、E1，GPU 1 持有 E2、E3。静态 `local` 标签标出每个 token 的同卡选择。
- 四个蓝色数据包依次移动：`x0→E2`、`x1→E3`、`x2→E0`、`x3→E1`。原 token 身份随数据包保留。
- 最后共有四行本地输入和四行跨卡输入，合计八行专家输入。
- dispatch 还携带专家编号与路由权重。attention KV 留在原请求所在卡，本步不搬也不测量它。

### 公式与符号

$$J=L+R$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $J$ | dispatch 后的专家输入行数 | 第 2 步的八个选择 |
| $L$ | 专家已在 token 本卡的输入行 | 本例四个本地选择 |
| $R$ | 必须复制到另一张卡的输入行 | 本例四个远端选择 |

### 代入图上的数

| token | 本地行 | 跨卡行 |
|---|---|---|
| `t0` | GPU 0 的 `x0→E0` | GPU 1 的 `x0→E2` |
| `t1` | GPU 0 的 `x1→E1` | GPU 1 的 `x1→E3` |
| `t2` | GPU 1 的 `x2→E2` | GPU 0 的 `x2→E0` |
| `t3` | GPU 1 的 `x3→E3` | GPU 0 的 `x3→E1` |

$$L=4,\qquad R=4,\qquad J=4+4=8$$

### 背景

normal DeepEP 传递 `hidden_states`、`topk_idx` 和 `topk_weights`，接收路由后的副本，再按专家重排行。图上把 `hidden_states` 叫作 token 激活，把编号与权重叫作路由数据。本地选择也要形成专家输入行，但不需要跨卡箭头。课程把这种多对多交换叫作 All-to-All 通信；典型 EP 在 dispatch 和 combine 中都使用这类通信。

### 接下来

第 4 步让每个专家计算分到的两行输入，并分别保留八份输出。

来源：`sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b` 的 `python/sglang/srt/layers/moe/ep_moe/token_dispatcher.py:170-216,219-309` 和 `ep_moe/kernels.py:21-49`；[zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §4.2，`course-material/ch/part3/第4章_横向扩展.md:100-122`，固定于 `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`。

## 第 4 步 · 热门专家让另一张卡等待

**一句话。** 两个构造批次都有八行 token，对照看出热门专家为什么让另一张卡等待。

### 图上是什么

- 两批使用同一种画法：一个橙格是一个专家为一行 token 算出的输出，一行 token 占一个等宽教学格。这些格子不是实测时间。
- 原路由给每个专家两个输入。E0 读取 `x0,x2`；E1 读取 `x1,x3`；E2 读取 `x0,x2`；E3 读取 `x1,x3`。输出格按专家依次出现，写作 `f0(x0)`、`f0(x2)` 等。
- 原路由的总结是每卡 4 格，无需等待。
- 新路由仍有八行 token，但数量变了：E0 收到 2 行，E1 收到 1 行，E2 收到 4 行，E3 收到 1 行。E2 收到的行最多，所以是热门专家。
- 在相同布局的新路由面板里，GPU 0 的 E0 和 E1 输出占 3 格，后面有 2 格虚线等待。GPU 1 的 E2 和 E3 输出占满 5 格。末行写明 GPU 0 要等 GPU 1 再算 2 行。
- 收尾固定比较条件：两批都有 8 行 token，只有路由改变。

### 公式与符号

$$o_{e,j}=f_e(x_{e,j}),\qquad \bar n=\frac{J}{E}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $e$ | 专家编号 | E0 到 E3 |
| $j$ | 一个专家内部的输入行号 | 原批次每专家两行 |
| $x_{e,j}$ | 分给专家 $e$ 的激活行 | 第 3 步的 dispatch 结果 |
| $f_e$ | 选中的专家网络 | 第 1 步放置的专家权重 |
| $o_{e,j}$ | 该专家的一份输出 | 图上写作 $f_e(x_{e,j})$ |
| $J$ | token 行总数 | 两个构造批次都是八行 |
| $E$ | 可路由专家数 | 四个 |
| $\bar n$ | 每专家的平均行数 | $J/E=8/4=2$ |
| $n_e$ | 专家 $e$ 实际收到的 token 行数 | 原批次为 $(2,2,2,2)$；新批次为 $(2,1,4,1)$ |

### 代入图上的数

| 专家 | 原批次输入 | 原批次输出 |
|---|---|---|
| E0 | `x0, x2` | `f0(x0), f0(x2)` |
| E1 | `x1, x3` | `f1(x1), f1(x3)` |
| E2 | `x0, x2` | `f2(x0), f2(x2)` |
| E3 | `x1, x3` | `f3(x1), f3(x3)` |

| 专家 | 新批次 token 行数 |
|---|---|
| E0 | 2 |
| E1 | 1 |
| E2 | 4 |
| E3 | 1 |

新批次仍有 $2+1+4+1=8$ 行 token。按每行一个教学格，GPU 0 需要 $2+1=3$ 格，GPU 1 需要 $4+1=5$ 格。GPU 0 算完自己的工作后，还要等 $5-3=2$ 格。

### 背景

$f_e$ 表示整个选中的专家网络，所以 `f0(x0)` 读作「E0 对输入 x0 的输出」。专家内部的矩阵运算**不在本深入讲解展开**。normal DeepEP 提供按专家重排的输入行，专家计算随后产生 combine 要读取的输出。

课程提醒，每张卡常驻同样多的专家，不代表工作量相同。一批 token 可能更常选中一个专家，其他卡算完后仍要等待。上面的行数和等宽格是构造的机制示例，不是计时测量，也不表示真实模型中每行成本相同。

### 接下来

第 5 步给每份输出乘路由权重，为每个 token 形成每张 GPU 的加权部分。

来源：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12` 的 [zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §4.2–4.3，`course-material/ch/part3/第4章_横向扩展.md:100-130`；`sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b` 的 `python/sglang/srt/layers/moe/ep_moe/token_dispatcher.py:184-216,272-309`。

## 第 5 步 · 先算每卡的加权部分，再返回

**一句话。** 每张 GPU 按原 token 给专家输出乘权重并求和，再把远端的每卡加权部分送回。

### 图上是什么

- 顶行再次写出 **All-to-All**：每张 GPU 都发送并接收加权部分。这是接在第 3 步 dispatch 后的返回交换。
- 第 1 相中，橙色标签给显示的专家输出乘路由权重。本地部分留在原卡。
- 四份远端加权部分依次返回 `t0`、`t1`、`t2`、`t3`。图上没有让本地部分跨卡的箭头。
- 本例每个 token 在每张 GPU 只选一个专家，所以每份每卡加权部分只有一项。其他批次的一部分可以有多项。
- 收尾给出 `t0` 的 GPU 1 部分 `0.4·f2(x0)`。它的 GPU 0 部分仍在 E0 旁显示为 `0.6·f0(x0)`。

### 公式与符号

$$p_{i,g}=\sum_{e\in S_{i,g}}w_{i,e}f_e(x_i)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | 原 token 的编号 | dispatch 保留的 token 身份 |
| $g$ | 计算这份部分的 GPU | GPU 0 或 GPU 1 |
| $S_{i,g}$ | token $i$ 在 GPU $g$ 选中的专家集合 | 本例每卡每 token 一个专家 |
| $w_{i,e}$ | 专家 $e$ 的路由权重 | 第 2 步 |
| $f_e(x_i)$ | 专家 $e$ 为 token $i$ 算出的输出 | 第 4 步 |
| $p_{i,g}$ | token $i$ 在 GPU $g$ 的加权部分 | 本步橙色本地标签与远端输出卡 |

### 代入图上的数

| token | GPU 0 部分 | GPU 1 部分 |
|---|---|---|
| `t0` | $p_{0,0}=0.6f_0(x_0)$ | $p_{0,1}=0.4f_2(x_0)$ |
| `t1` | $p_{1,0}=0.7f_1(x_1)$ | $p_{1,1}=0.3f_3(x_1)$ |
| `t2` | $p_{2,0}=0.5f_0(x_2)$ | $p_{2,1}=0.5f_2(x_2)$ |
| `t3` | $p_{3,0}=0.2f_1(x_3)$ | $p_{3,1}=0.8f_3(x_3)$ |

### 背景

normal `combine_a` 调用 post-reorder kernel，给本卡选中的专家输出乘路由权重，再按原 token 求和。`combine_b` 随后带着 dispatch handle 调用 `buffer.combine`。图上画的是得到的每卡加权部分。典型 EP 在这次的返回交换和此前的 dispatch 中都使用 All-to-All 通信。本例始终有 $|S_{i,g}|=1$，所以每部分只有一项；其他批次仍需要这次求和。

### 接下来

第 6 步把每个 token 的本地部分与远端部分相加，恢复原 token 的一份输出。

来源：`sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b` 的 `python/sglang/srt/layers/moe/ep_moe/token_dispatcher.py:311-359` 和 `ep_moe/kernels.py:52-83`；`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12` 的 [zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §4.2，`course-material/ch/part3/第4章_横向扩展.md:122`。

## 第 6 步 · 两份加权部分合成一份 token 输出

**一句话。** 把本地与远端部分相加，恢复四份 token 输出；下一批仍要测通信耗时和各专家实际收到的行数，才能看出等待。

### 图上是什么

- 四行依次显示最终算式。每式有两项加权输出，分别来自两张 GPU。
- 算式下方标出 GPU 0 部分与 GPU 1 部分，再指向一份 token 输出。
- 最终计数是八份专家输出合成四份 token 输出。专家权重始终留在各自 GPU。
- 最后一个面板列出下一批实际运行要测的两项：dispatch 与 combine 的耗时，以及每个专家实际收到的 token 行数。这个构造例没有实测耗时。
- 面板复用第 4 步的下一批反例：E0 到 E3 分别收到 2、1、4、1 行。E2 是热门专家，GPU 0 算完 3 行后等待 2 格，GPU 1 则计算 5 行。

### 公式与符号

$$y_i=p_{i,0}+p_{i,1}=\sum_{g=0}^{1}\sum_{e\in S_{i,g}}w_{i,e}f_e(x_i)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $y_i$ | 原 token $i$ 的最终输出 | 本步蓝色输出行 |
| $p_{i,g}$ | 来自 GPU $g$ 的加权部分 | 第 5 步 |
| $S_{i,g}$ | token $i$ 在 GPU $g$ 选中的专家集合 | 本例每卡一个专家 |
| $w_{i,e}$ | 路由权重 | 第 2 步 |
| $f_e(x_i)$ | 专家输出 | 第 4 步 |

### 代入图上的数

$$y_0=0.6f_0(x_0)+0.4f_2(x_0)$$
$$y_1=0.7f_1(x_1)+0.3f_3(x_1)$$
$$y_2=0.5f_0(x_2)+0.5f_2(x_2)$$
$$y_3=0.2f_1(x_3)+0.8f_3(x_3)$$

每行有两份每卡加权部分，所以四行用完 $4\times2=8$ 份专家输出，得到四份最终输出。

下一批反例仍有 $2+1+4+1=8$ 行 token。GPU 0 计算 $2+1=3$ 行，GPU 1 计算 $4+1=5$ 行。按第 4 步的等宽教学格，GPU 0 等待 $5-3=2$ 格。这些格子解释等待关系，不是实测耗时。

### 背景

这是同一 normal DeepEP 路径的数学视图：`combine_a` 形成每卡加权部分，`buffer.combine` 使用保存的 handle 完成返回。固定的 SGLang 文件没有公开 DeepEP 内部网络归约，所以图里不把这项内部操作指定到某张 GPU。

实际部署除了看显存，还要看两项：dispatch 与 combine 花了多少时间，以及每个专家实际收到多少行 token。每张卡常驻同样多的专家，不代表工作量相同。面板给出这份检查清单和一个构造反例，不是 benchmark。

本章不比较 EP 后端，不展开专家内部公式，也不声称加速。

### 接下来

本章在完整往返和下一批检查清单处收尾：router 选择、dispatch、专家计算、每卡加权部分、恢复输出、通信耗时与各专家实际行数。

来源：`sgl-project/sglang@3008db9c1a4c558c1aef6e1904a190f960c0343b` 的 `python/sglang/srt/layers/moe/ep_moe/token_dispatcher.py:311-359` 和 `ep_moe/kernels.py:52-83`；`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12` 的 [zero-to-sglang 第 3 部分第 4 章：横向扩展](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC4%E7%AB%A0_%E6%A8%AA%E5%90%91%E6%89%A9%E5%B1%95.html) §4.2–4.3，`course-material/ch/part3/第4章_横向扩展.md:100-130`。
