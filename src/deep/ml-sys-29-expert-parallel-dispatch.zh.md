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

来源：`datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12` 的 zero-to-sglang Part III Chapter 4 §4.1–4.2，`course-material/ch/part3/第4章_横向扩展.md:90-115`。
