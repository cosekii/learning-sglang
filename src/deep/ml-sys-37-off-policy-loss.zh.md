## 第 1 步 · 一个 token，三版权重

**一句话。** v0 生成的 token 保持不变，v0、v1、v2 却会给它不同概率。

### 图上是什么

- `x` 是一个构造的生成 token。本章不改变它的文字、输入上下文或 reward。
- 灰色 v0 卡是 **behavior policy**：生成 `x` 的 rollout 权重。它给出 `p_behave(x)=0.25`。
- 橙色 v1 卡是 **proximal policy**：最近广播的上一版训练权重。它给出 `p_prox(x)=0.50`，也是 loss 的参照。
- 蓝色 v2 卡是 **current policy**：本次训练前向使用的权重。它给出 `p_theta(x)=0.75`。
- `policy` 就是给 token 分配概率的权重。三张卡属于同一条权重版本链，不是三个不同 token。

### 公式与符号

$$p_v(x)=P_v(x\mid context)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $x$ | 每张卡上的同一个构造 token | 本步 |
| $context$ | $x$ 前面的 token | 固定不变，没有画出 |
| $p_v(x)$ | 版本 $v$ 在该上下文后给 $x$ 的概率 | 三张卡上的构造值 |
| $v$ | behavior v0、proximal v1 或 current v2 | 第 36 章第 7 步的版本顺序 |

### 代入图上的数

current 给的概率是 behavior 的 3 倍：$0.75\div0.25=3$。这只是开场的问题对照。loss 会使用两组独立比率，从下一步开始；它不会只用 0.75 除以 0.25 就算完修正。

### 接下来

下一步分开 behavior 修正 $p_{prox}/p_{behave}$ 和 current-policy 比率 $p_\theta/p_{prox}$。单独一个比率还不是 loss。

来源：`areal/engine/ppo/actor.py:75-100`；`areal/utils/functional/functional.py:159-165`；`areal/experimental/trainer/rl.py:236-263`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。概率是构造值，不是日志实测值。
