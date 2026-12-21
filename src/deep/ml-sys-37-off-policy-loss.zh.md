## 第 1 步 · 一个旧 token，三版权重

**一句话。** v0 生成的 token 等到训练时仍是它自己，v1、v2 给它不同分数，随后的更新再广播 v3。

### 图上是什么

- `x` 来自第 36 章第 7 步的待取结果 t9。标题和卡片写成 `t9 → token x`；本章不改变这个 token 的文字、输入上下文或 reward。
- 第 1 格用 **behavior policy** v0 记录 t9 的 token `x`。这版 rollout 权重生成了 `x`，给出 `p_behave(x)=0.25`。
- 第 2 格让旧结果继续待取，训练随后复用同一个 `x`，不重新生成一个 token。
- 第 3 格用 **proximal policy** v1 重算 `x`。上一版训练权重给出 `p_prox(x)=0.50`，也是 loss 的参照。
- 第 4 格用 **current policy** v2 在当前训练前向给 `x` 打分：`p_theta(x)=0.75`。下一步开始算 loss。
- 第 5 格分开三个调用。`update_weights` 广播新的 v3 权重，`actor.set_version(3)` 推进训练端版本时钟，`rollout.set_version(3)` 推进 rollout 时钟和之后的准入额度。发布版本不等于广播权重。
- 蓝色是当前事件，橙色是已完成事件，灰色是等待事件。这里只有 v0、v1、v2 给 `x` 打分；v3 进入下一轮。
- `policy` 就是给 token 分配概率的权重。这是一条构造顺序，不是真实训练记录。

### 公式与符号

$$p_v(x)=P_v(x\mid context)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $x$ | 生成、等待和训练时始终是同一个构造 token | 第 36 章第 7 步的待取结果 t9 |
| $context$ | $x$ 前面的 token | 固定不变，没有画出 |
| $p_v(x)$ | 版本 $v$ 在该上下文后给 $x$ 的概率 | 三张打分卡上的构造值 |
| $v$ | behavior v0、proximal v1 或 current v2 | 第 36 章第 7 步的版本顺序 |
| `set_version(3)` | v2 训练后分别推进 actor 和 rollout 的版本时钟 | `PPOTrainer.train`；第 36 章第 5 步 |

### 代入图上的数

current 给的概率是 behavior 的 3 倍：$0.75\div0.25=3$。这只是开场的问题对照。loss 会使用两组独立比率，从下一步开始；它不会只用 0.75 除以 0.25 就算完修正。构造的 v2 训练之后，下一次发布是 $2+1=3$。

### 接下来

下一步分开 behavior 修正 $p_{prox}/p_{behave}$ 和 current-policy 比率 $p_\theta/p_{prox}$。单独一个比率还不是 loss。

来源：`areal/engine/ppo/actor.py:75-100`；`areal/utils/functional/functional.py:159-165`；`areal/experimental/trainer/rl.py:193-297`；`areal/core/staleness_manager.py:63-90`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。概率和 v3 的后续是构造值，不是日志实测值。

## 第 2 步 · 两组比率回答两个问题

**一句话。** behavior 修正把 v0 样本校正到 v1 参照，current-policy 比率衡量 v2 相对 v1 的变化，两者乘积为 3.00。

### 图上是什么

- 橙色面板计算 $w=p_{prox}/p_{behave}$，校正生成样本的 v0 分布与 v1 参照分布之间的差异。
- 蓝色面板计算 $r=p_\theta/p_{prox}$，衡量当前 v2 相对 v1 参照对同一个 `x` 改变了多少。
- 末相恒等式把两组比率连起来：$w\times r=(0.50/0.25)\times(0.75/0.50)=3.00$。proximal 概率约掉后，只剩 $p_\theta/p_{behave}$。
- 下一步只裁剪 $r$。第 4 步用独立的可选 cap 处理 $w$。直接裁剪 $w\times r$ 是另一种算法，不是这里的 pinned 实现。

**源码背景 · 未画出。** 默认 `importance_sampling_level="token"`，每个 token 各自计算 $r$。实现中先减 log probability，再取 `exp`，得到这两组比率。

### 公式与符号

$$w=\exp(\log p_{prox}-\log p_{behave})=\frac{p_{prox}}{p_{behave}}$$
$$r=\exp(\log p_\theta-\log p_{prox})=\frac{p_\theta}{p_{prox}}$$
$$w\,r=\frac{p_{prox}}{p_{behave}}\frac{p_\theta}{p_{prox}}=\frac{p_\theta}{p_{behave}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $w$ | 从 v0 样本分布到 v1 参照的校正 | `behav_imp_weight` |
| $r$ | current policy 相对 v1 的距离，默认逐 token 计算 | `importance_weight` |
| $p_{behave}$ | rollout 概率 0.25 | 第 1 步 v0 卡 |
| $p_{prox}$ | 上一版训练概率 0.50 | 第 1 步 v1 卡 |
| $p_\theta$ | 当前训练概率 0.75 | 第 1 步 v2 卡 |

### 代入图上的数

behavior 修正为 $w=0.50\div0.25=2.00$，current-policy 比率为 $r=0.75\div0.50=1.50$。乘积为 $2.00\times1.50=3.00$，也等于 $0.75\div0.25$。若 current 与 proximal 概率相同，$r=1$ 表示没有变化。单独一个比率还不是 loss。

### 接下来

下一步先用同一 prompt 的两个 reward 算出 advantage，再只把 $r=1.50$ 裁到 $[0.80,1.20]$。同 prompt 居中来自第 6 章第 5 步，advantage 定义来自第 19 章第 1 步。

来源：`areal/utils/functional/functional.py:175-220`；`areal/api/cli_args.py:642-647`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 3 步 · 从奖励到裁剪后的 loss

**一句话。** 同一 prompt 的 reward 先变成 token 的 advantage，正负再决定哪个 policy-loss 候选值更大。

### 图上是什么

- 构造的 prompt 有两个回答，reward 为 $[1,0]$。token `x` 在 reward 为 1 的回答里，另一个是构造的对照回答。
- 平均 reward 是 $(1+0)/2=0.50$。每个 reward 减去平均值，得到回答的 advantage $[+0.50,-0.50]$。第 6 章第 5 步演过同样的同 prompt 居中。
- 回答中的每个生成 token 都继承这个回答的 advantage。第 19 章第 1 步把 advantage 定义为实际结果减模型预期。
- loss 卡是另一个手算例：把上面算出的值换成 $a=+2$ 和 $a=-2$，只保留正负。最小化原始候选 $-ar$ 时，$a>0$ 会偏向更大的 $p_\theta$，$a<0$ 会偏向更小的 $p_\theta$。这些方向说的是 `max` 选出结果之前的原始支路。
- 比率尺标出 $[1-0.20,1+0.20]=[0.80,1.20]$。只有裁剪候选必须留在区间里。原始候选始终保持 $r=1.50$，即使它在区间外。
- $a=+2$ 时，`max` 选择裁剪候选值 $-2.40$，不选 $-3.00$。裁剪支路越过边界后一直保持 1.20，所以选中的 loss 不会再推高 $p_\theta$。$a=-2$ 时，`max` 选择原始候选值 $+3.00$，不选 $+2.40$，仍会压低 $p_\theta$。原始候选胜出并不违反区间，因为这一支没有裁剪。
- PPO 的原目标最大化 $\min(ar,a r_{clip})$。训练改为最小化它的负数，所以实现使用 $\max(-ar,-a r_{clip})=-\min(ar,a r_{clip})$。这些 policy loss 还没有乘 behavior weight。

### 公式与符号

$$\bar R=\frac{1}{2}\sum_{j=1}^{2}R_j,\qquad a_j=R_j-\bar R,\qquad a_{j,t}=a_j$$
$$r_{clip}=\operatorname{clamp}(r,1-\epsilon,1+\epsilon)$$
$$\ell_{\mathrm{raw}}=-ar,\qquad \ell_{\mathrm{clip}}=-ar_{clip},\qquad \ell=\max(\ell_{\mathrm{raw}},\ell_{\mathrm{clip}})=-\min(ar,a r_{clip})$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R_j$ | 同一 prompt 的第 $j$ 个回答的 reward | 构造为 1 和 0 |
| $\bar R$ | 这些回答的平均 reward | 0.50；第 6 章第 5 步的居中规则 |
| $a_j,a_{j,t}$ | 回答的 advantage，以及 token $t$ 继承的同一个值 | 算得 +0.50 和 −0.50；第 19 章第 1 步的定义 |
| $a$ | 手算 loss 卡中的 advantage | 构造为 +2 或 −2，不是上面算出的 ±0.50 |
| $r$ | current-policy 比率 1.50 | 第 2 步 |
| $\epsilon$ | 裁剪宽度 0.20 | `eps_clip` |
| $\ell_{\mathrm{raw}},\ell_{\mathrm{clip}}$ | 原始和裁剪后的 policy-loss 候选值 | `pg_loss1` 和 `pg_loss2` |
| $\ell$ | 乘 behavior weight 前选出的较大值 | `pg_loss` |

### 代入图上的数

奖励链为 $[1,0]\rightarrow\bar R=0.50\rightarrow[a_1,a_2]=[1-0.50,0-0.50]=[+0.50,-0.50]$。回答 1 的所有 token 继承 +0.50，回答 2 的所有 token 继承 −0.50。

另一个手算例中，$a=+2$ 时 $\ell_{\mathrm{raw}}=-2\times1.50=-3.00$、$\ell_{\mathrm{clip}}=-2\times1.20=-2.40$，所以 $\ell=-2.40$。原目标的两个候选是 $3.00$ 和 $2.40$，较小值 $2.40$ 取负后也是这个 loss。$a=-2$ 时 $\ell_{\mathrm{raw}}=+3.00$、$\ell_{\mathrm{clip}}=+2.40$，所以 $\ell=+3.00$。此时原目标的候选是 $-3.00$ 和 $-2.40$，较小值 $-3.00$ 取负后选出原始 loss。$r=1$ 时，无论正负，两个候选值都相同。

### 接下来

下一步把选出的 loss 乘上 behavior weight，并在同一对 token 上比较默认不过滤和可选 1.5 上限两条路径。

来源：`areal/utils/functional/functional.py:192-208`；`areal/api/cli_args.py:555-562`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。reward 对和 ±2 手算值都是构造的。同 prompt 居中见第 6 章第 5 步，advantage 定义见第 19 章第 1 步；第 8 章第 4 步在另一种后端上演过同样的正负 loss 比较。本章不使用更高的非对称裁剪或 dual clip。

## 第 4 步 · behavior 上限只过滤分子

**一句话。** 默认保留两份 behavior-weighted token；可选 1.5 上限把 t1 的贡献清零，却不把 t1 从原 valid-token 分母中删掉。

### 图上是什么

- 原 valid mask 是 $m=[1,1]$：真实回答 token 为 $m=1$，padding 为 $m=0$。本例两个 token 都是真实回答，所以原分母为 2。
- token t1 沿用第 3 步选出的 policy loss $\ell_1=-2.40$ 和第 2 步的 behavior weight $w_1=2.00$。token t2 有 $p_{prox}=p_{behave}=0.40$，所以 $w_2=1.00$；再有 $r_2=1.00$、$a_2=+1$，选出的 policy loss 为 $\ell_2=-1.00$。
- 默认面板为 `behav_imp_weight_cap=None`。t1 的完整贡献是 $w_1\ell_1=2.00\times\max(-3.00,-2.40)=-4.80$，t2 的贡献为 $w_2\ell_2=1.00\times-1.00=-1.00$，mean 为 $-2.90$。
- 可选面板把上限设为 1.50。这是硬筛选：$w_1>1.50\Rightarrow k_1=0$，不把 w1 改成 1.50，而 $k_2=1$。t2 的贡献仍为 $-1.00$，不重新归一化。
- 实现沿用原分母，得到 $(0-1)/2=-0.50$。另列的反事实只除以留下的 1 个 token，得到 $-1.00$；实现不采用这个分母。上限改变的是 `behav_mask`，不是分母使用的原始 `loss_mask`。

**图外推导 · 未画出。** 第 2 步恒等式也核对 t1 的输入：$w_1r_1=2.00\times1.50=3.00$。

### 公式与符号

$$k_i=\mathbb{1}[w_i\le cap]\quad\text{cap 为 None 时 }k_i=1$$
$$L=\frac{\sum_i m_i\,\ell_i\,w_i\,k_i}{\max(\sum_i m_i,1)}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\ell_i$ | token $i$ 选出的 policy loss | 第 3 步；t2 使用 $r_2=1,a_2=+1$ |
| $w_i$ | token $i$ 的 behavior importance weight | 第 2 步；t2 为 $0.40/0.40=1$ |
| $k_i$ | 可选 behavior 上限过滤器 | `behav_imp_weight <= behav_imp_weight_cap` |
| $m_i$ | 原始 valid-token mask：真实回答 token 为 1，padding 为 0；这里是 $[1,1]$ | `loss_mask`，与 behavior 上限无关 |
| $L$ | 按原始 valid token 数求平均的 actor loss | 最终求和除以 `loss_mask_count` |

### 代入图上的数

不设上限时，$w_1\ell_1=2.00\times\max(-3.00,-2.40)=2.00\times-2.40=-4.80$，所以 $L=(-4.80-1.00)/2=-2.90$。上限为 1.50 时，硬筛选令 $k_1=0$，t1 的贡献变为 $-2.40\times0=0$，并不把 $w_1$ 裁成 1.50。沿用原分母得到 $L=(0-1.00)/2=-0.50$。留下的 t2 项不重新归一化，因此不会放大。反事实地只除以留下的 1 个 token 会得到 $-1.00/1=-1.00$，但实现不这样做。实现第 3 步只裁 $r$；这里的可选 cap 作用于 $w$，不是乘积 $w\times r$。训练稳定性未测量。

若原始 mask 全为空，分子为 0，实现中的分母回退为 1，结果为 0。这个边界例没有画出。

### 接下来

下一步换一对 behavior weight 都为 1 的新 token，单独比较默认逐 token 比率和可选 sequence-level 几何平均。

来源：`areal/utils/functional/functional.py:209-220`；`areal/api/cli_args.py:636-640`；`areal/tests/test_functional.py:503-533`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 5 步 · 逐 token 或逐 sequence 的比率

**一句话。** token 模式把两个不同的 loss 平均成 −1.70，sequence 模式共用两种平均值，得到 −1.80。

### 图上是什么

- 这里的 **sequence** 是同一回答中参与 loss 的生成 token，不含 prompt（mask 0）。新构造的回答有 C、D 两个生成 token，mask 都是 1，behavior weight 都是 1。
- 默认 token 面板保留 $r_C=1.50$、$r_D=1.00$、$a_C=+2$、$a_D=+1$。选出的 policy loss 分别为 −2.40 和 −1.00，平均为 −1.70。
- 可选 sequence 面板计算 $r_{seq}=\exp[(\log1.50+\log1.00)/2]=1.2247$。这叫几何平均：先平均 log-ratio，再取 exp。
- 它还计算算术平均 advantage：$a_{seq}=(2+1)/2=1.50$。两个 token 共用这两个结果。共享比率裁到 1.20 后，每个 token 的 loss 都是 −1.80，平均也是 −1.80。
- 两栏只改变聚合方式，不改变输入 token。这个构造对照没有测量哪种模式训练更好。

### 公式与符号

padding 处的 advantage 为 0 时，masked 形式为：

$$r_{seq}=\exp\left(\frac{\sum_i m_i\log r_i}{\max(\sum_i m_i,1)}\right),\qquad a_{seq}=\frac{\sum_i m_i a_i}{\max(\sum_i m_i,1)}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r_i$ | 逐 token 的 current-policy 比率 | C 构造为 1.50，D 构造为 1.00 |
| $a_i$ | 逐 token 的 advantage | C 构造为 +2，D 构造为 +1 |
| $m_i$ | 有效生成 token 的 mask：C、D 为 1，prompt 或 padding 为 0 | 新回答的 `loss_mask` |
| $r_{seq}$ | 同一回答内共享的几何平均比率 | `importance_sampling_level="sequence"` |
| $a_{seq}$ | 同一回答内共享的算术平均 advantage | 同一个 sequence-level helper |

### 代入图上的数

token 模式只裁 C：$(r_C,r_D)\rightarrow(1.20,1.00)$，loss 为 $(-2.40,-1.00)$，平均为 $(-2.40-1.00)/2=-1.70$。sequence 模式得到 $\sqrt{1.50\times1.00}=1.2247$，算术平均 advantage 为 1.50。裁剪后，C、D 都是 $-1.50\times1.20=-1.80$，平均为 $(-1.80-1.80)/2=-1.80$。

**源码边界 · 未画出。** padded 行全部 masked 时，比率在 mask 前为 $\exp(0)=1$，mask 后为 0。pinned 二维 helper 没有再 mask 传入的 advantage 总和，所以本步不给全空行指定通用 advantage。一维 packed 输入需要 `cu_seqlens`；本步使用一个 padded 回答行，不展开那条路径。

### 接下来

下一步回到一个 token，比较默认重算的 proximal 分数和可选 log-linear 近似；后者不再执行 v1 前向。

来源：`areal/utils/functional/functional.py:51-142,177-190`；`areal/api/cli_args.py:642-647`；`areal/tests/test_functional.py:42-80,503-533`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。

## 第 6 步 · 重算 v1，或估计它的 log 分数

**一句话。** 这个构造例跳过 v1 前向后，同一个 token 的加权 loss 从 −4.80 变为 −4.1569。

### 图上是什么

- 这里沿用第 1–4 步的**同一个 x**。三份概率为 $p_{behave}=0.25$、$p_{prox}=0.50$、$p_\theta=0.75$，$a=+2$。每份 log 分数就是对应概率的自然对数。
- 默认面板执行一次 v1 前向，得到精确的 `prox_logp=ln(0.50)=−0.6931`。它保留 $w=2.0000$ 和 $r=1.5000$，只把 $r$ 裁到 1.20，算出加权 loss $2.0000\max(-3.00,-2.40)=-4.80$。
- 可选面板不执行 v1 前向。它先算 $\alpha=\operatorname{clamp}((1-0)/(2-0),0,1)=0.50$，再按 $\ln0.25+0.50(\ln0.75-\ln0.25)=-0.8370$ 估计 `prox_logp`，得到 $\hat p_{prox}=0.4330$。
- 估计得到 $\hat w=\hat r=1.7321$。把 $\hat r$ 裁到 1.20 后，近似加权 loss 为 $1.7321\max(-3.4641,-2.40)=-4.1569$。
- 最后一行用近似 loss 减精确 loss：$-4.1569-(-4.80)=+0.6431$。v1 前向次数从 1 变成 0，未测耗时。

### 公式与符号

$$\alpha=\operatorname{clamp}\left(\frac{v_{prox}-v_{behave}}{v_\theta-v_{behave}},0,1\right)$$
$$\widehat{\log p_{prox}}=\log p_{behave}+\alpha(\log p_\theta-\log p_{behave})$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $v_{behave},v_{prox},v_\theta$ | 版本 0、1、2 | 第 1 步的 policy 顺序 |
| $\alpha$ | log-linear 插值比例 | `compute_prox_logp_approximations` 中的版本差 |
| $\log p_{behave}$ | behavior log 分数，$\ln(0.25)=-1.3863$ | 第 1 步的同一个 x |
| $\log p_{prox}$ | 精确 proximal log 分数，$\ln(0.50)=-0.6931$ | 构造的一次 v1 前向 |
| $\log p_\theta$ | current log 分数，$\ln(0.75)=-0.2877$ | 同一个 x 的 v2 前向 |
| $\widehat{\log p_{prox}}$ | 估计的 proximal log 分数 −0.8370 | log-linear 插值，不执行 v1 前向 |
| $\hat w,\hat r$ | 近似 behavior 权重与 current-policy 比率 | 用估计的 proximal 分数计算指数差 |

### 代入图上的数

台上计算 $\ln0.25+0.50(\ln0.75-\ln0.25)=-0.8370$，所以 $\hat p_{prox}=\exp(-0.8370)=0.4330$。两个近似比率都是 $\sqrt{0.75/0.25}=1.7321$。精确路径计算 $2.0000\max(-3.00,-2.40)=-4.80$；近似路径计算 $1.7321\max(-3.4641,-2.40)=-4.1569$，差值为 $+0.6431$。

**图外推导 · 未画出。** 两份对数分别为 $\ln0.25=-1.3863$ 和 $\ln0.75=-0.2877$，所以台上的插值也可写成 $-1.3863+0.50(-0.2877+1.3863)=-0.8370$。

**早先的构造例 · 未画出。** 早先的插值例得到 $r=w=0.7788$。取 $a=+2$、`cap=None`，下界给出 $\operatorname{clip}(r)=0.80$。policy loss 为 $\max(-2\times0.7788,-2\times0.80)=\max(-1.5576,-1.6000)=-1.5576$，再乘 $w=0.7788$，最终 loss 为 $-1.2131$。这个下界检查与 x 分开，不共用数值。

**源码边界 · 未画出。** 若 behavior 与 current 版本相同，实现的零分母保护令 $\alpha=0$，复用 behavior 分数。负版本表示 prompt token，也令 $\alpha=0$，不对这些位置做生成 token 插值。

### 接下来

本章到此闭环。现在可以按顺序读 loss：选择 proximal 分数路径，计算 $r$ 和 $w$，选择 token 或 sequence 比率，裁剪并按正负选择 policy loss，最后应用可选 behavior 上限且不改变原始 valid-token 分母。本例说明，省去 v1 前向可能改变 loss。本章不展开 dual clip、M2PO 或训练速度。

来源：`areal/engine/ppo/actor.py:123-138,524-586,607-686`；`areal/api/cli_args.py:649-659`；`areal/tests/test_prox_approx.py:22-40,63-80,148-183`。均固定到 `areal-project/AReaL@62d41759cb6ec1b7fff425f94c1bf6eb917fd49b`。
