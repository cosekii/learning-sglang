## 第 1 步 · 同一个 token，两个分数

**一句话。** 权重、前面的 token 和所选 token 都相同，两边仍可能算出不同的 log prob，所以更新里的概率 ratio 一开始就不等于 1。

### 图上是什么

- 第一张卡给两条引擎相同输入：前文 token `"New"`，再选 `" York"`。token 的概率取决于前文，所以只看所选 token 相同还不够。
- 第 1 相写入 rollout 的构造 log prob `−2.318417`，第 2 相写入训练端的 `−2.318442`。第 7 章第 6 步的完整更新结束后，两边装着同一版权重。
- 第 3 相把 PPO ratio 卡从 `w = ?` 变成 `w = 0.999975`。第 8 章第 4 步已在 actor loss 里讲过这个 ratio。它比较的是概率，不是 log prob。末两行先写同分会得到 `w = 1`，再写本例训练端给这个 token 的概率略小，所以 `w < 1`。

### 公式与符号

$$d=|\ell_r-\ell_t|,\qquad w=\frac{p_t}{p_r}=\exp(\ell_t-\ell_r)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\ell_r$ | rollout 给所选 token 的 log prob | 本步蓝卡 |
| $\ell_t$ | 训练端给相同上下文和 token 的 log prob | 本步橙卡 |
| $e$ | 自然指数函数的固定底数，约为 2.71828 | 台上的 $\exp(x)=e^x$ 一行 |
| $p_r,p_t$ | 两条引擎给这个 token 的概率 | $p_r=e^{\ell_r}$，$p_t=e^{\ell_t}$ |
| $d$ | log prob 的绝对差 | 本步 |
| $w$ | 训练概率除以 rollout 概率 | 第 8 章第 4 步的 ratio |

### 代入图上的数

$$d=|-2.318417-(-2.318442)|=0.000025$$

$$w=\exp(-2.318442+2.318417)=\exp(-0.000025)\approx0.999975$$

log prob 是概率的对数，所以最大为 0。越接近 0，概率越高。ratio 比较 $p_t$ 和 $p_r$；直接相除图上的两个 log prob 是另一种算法，得不出这个 ratio。

### 为什么差距要紧

`Awesome-ML-SYS-Tutorial/rlhf/slime/mismatch/blog-cn.md` 这样定义训推不一致：即使权重相同，两条引擎给出的 log prob 也可能不同。actor 更新假设采样器和 loss 指的是同一个策略。两个分数不同，会让 ratio 在任何训练更新之前就偏离 1。本章不使用该文带 TODO 的实验小节。

### 接下来

下一步只讲差距的一个来源：浮点加法换顺序，结果可能改变。

## 第 2 步 · 同一批数，两种相加顺序

**一句话。** binary64 会舍入无法表示的和，所以两种相加顺序可能打印出不同结果。

### 图上是什么

- 两张顺序卡都从相同的三个 binary64 字面量开始：0.1、0.2、0.3。
- 顺序 A 始终显示 `(0.1 + 0.2) + 0.3`，下方先算左边两个得到 `0.30000000000000004`，再打印 `0.6000000000000001`。
- 顺序 B 始终显示 `0.1 + (0.2 + 0.3)`，下方先算右边两个得到 `0.5`，再打印 `0.6`。两张卡收尾都保留操作数。这里强调“打印”：binary64 并没有精确保存数学上的十进制 0.6。
- 最后的文字把例子接到 GPU kernel。kernel 是把许多数算成一个结果的 GPU 例程，矩阵形状可以改变它的相加顺序。rollout decode 和训练 prefill 因此可能按不同顺序相加。

### 公式与符号

$$(a+b)+c\;\text{不一定等于}\;a+(b+c)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $a,b,c$ | binary64 数值 0.1、0.2、0.3 | 本步输入卡 |
| $+$ | binary64 加法；精确结果无法表示时，舍入到可表示的值 | 本步 |

### 代入图上的数

Python 或 JavaScript 的 binary64 可以复现这组打印结果：

```text
0.1 + 0.2                  → 0.30000000000000004
(0.1 + 0.2) + 0.3          → 0.6000000000000001
0.2 + 0.3                  → 0.5
0.1 + (0.2 + 0.3)          → 0.6
```

binary64 有 53 位 significand，约有 15–17 位十进制有效数字。这个例子不代表 bf16、fp16 或 fp32 的精度。只有精确结果无法表示时才需要舍入，不是每次加法都会改变数值。

### 范围

这是真实的算术例子，不是模型计算。它只证明相加顺序能改变结果，不能预测模型 log prob 差距的大小。

来源：[Thinking Machines 的浮点与 batch-invariance 分析](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/)，以及 `blog-cn.md` 对 rollout decode 和训练 prefill 的对照。

### 接下来

下一步用同一对保存下来的分数计算绝对差。

## 第 3 步 · 先量出差距

**一句话。** rollout 保存自己的 log prob，训练端重新计算，slime 再算绝对差。

### 图上是什么

- 蓝卡把第 1 步的 rollout log prob 随样本保存。橙卡从 `log prob = ?` 变成训练端重算的 `−2.318442`。
- 指标卡从 `abs diff = ?` 变成 `abs diff = 0.000025`，对应 `train_rollout_logprob_abs_diff`。
- 对照行点名 slime 的 GLM-5.2 EP8 回归上限：构造的 `0.000025` 是其 `0.000001` 门槛的 25 倍。这里标明差距是构造值，门槛属于这项测试，不是所有运行共用的门槛。

### 公式与符号

$$d=|\ell_r-\ell_t|$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\ell_r,\ell_t$ | 同一个采样 token 在 rollout 和训练端的 log prob | 第 1 步 |
| $d$ | log prob 的绝对差 | 本步 |

### 代入图上的数

$$d=|-2.318417-(-2.318442)|=0.000025=25\times0.000001$$

本步只讲一种测量：log prob 的绝对差。对照说明构造差距是参考门槛的 25 倍，不表示这个构造例来自那项门槛测试。

### 图外推导

slime 还报告 `mismatch_k3_kl`，本步没有画。对从 rollout 采样的 token，它的 K3 数值估计 $\mathrm{KL}(p_r\|p_t)$：

$$r=\exp(\ell_t-\ell_r),\qquad k_3=r-\log r-1$$

沿用同一对分数，直接代入指数，不对中间值舍入：

$$k_3=\exp(-0.000025)+0.000025-1\approx3.125\times10^{-10}$$

两个分数一致时 K3 为 0，每个采样 token 的 K3 都非负。台上的绝对差不依赖这个第二个指标。

### 固定版名称

`--get-mismatch-metrics` 只报告 mismatch 指标，不改变 loss。它要求设置 `custom_tis_function_path`，训练端也仍会重算 log prob。`--use-rollout-logprobs` 是另一个开关：它让 loss 的重要性 ratio 使用 rollout log prob，不负责保存分数，并且与 `--use-tis` 互斥。

参考门槛属于 slime 的 6 层 GLM-5.2 单节点 EP8 回归测试。EP8 表示把 expert 层分给 8 个 worker 的 expert parallelism，具体布局不在本章展开。指标列表还包括 `mismatch_kl`、`mismatch_k3_kl`、`mismatch_training_ppl` 和 `mismatch_rollout_ppl`，都没有画在本步。

来源：`THUDM/slime@9bbe3377` 的 <code>examples/<wbr>train_infer_mismatch_helper/<wbr>README.md:20-22,179-192</code>、`mis.py:349-353` 和 <code>slime/<wbr>utils/<wbr>arguments.py:750-763,1324-1335</code>；`THUDM/slime@859938dc` 的 <code>docs/<wbr>en/<wbr>advanced/<wbr>reproducibility.md:74</code>。

### 接下来

接下来两步用不同办法处理差距：对齐两条引擎，或者修正更新。

## 第 4 步 · batch 改变时保持一种相加顺序

**一句话。** batch-invariant kernel 在不同 batch 大小下保持同一组部分和，相同请求因此不再分叉。

### 图上是什么

- split 是一组稍后再合并的部分和。默认卡从构造的 `batch 1: split 4` 变成 `batch 32: split 1`。小 batch 可能因并行工作不足而拆开相加；这些确切数量只是示意，不是实测值。
- batch-invariant 卡保持 `every batch: split 4`。固定 split 4 只是一种可能的 invariant 实现，不是定义，也不是唯一选择。
- 默认卡随后加上「实测：1,000 条里 80 种」，invariant 卡加上「实测：1,000 条里 1 种」。「实测」标签把实测结果和结果行里的构造 split 数分开。最后的公式保留了理解实验所需的 temperature 0。

### 报告的 completion 实验

Thinking Machines 使用 Qwen3-235B-A22B-Instruct-2507、同一个 prompt 和 1,000 条 temperature 0 的 completion，每条 1,000 token。默认 kernel 产生 80 种不同答案序列，batch-invariant kernel 只产生 1 种。答案前 102 个 token 相同，第 103 个分叉。这些实测结果放在构造的 split 示意旁边；split 数量不是实验报告的数字。

### 图外数字

RL 结果是背景，不是本步舞台上的另一套机制。Thinking Machines 另一组 BigMath RLVR 实验使用 Qwen2.5-VL Instruct 8B，最长 rollout 为 4,096。采样器与训练器逐位对齐时 KL 恒为 0，重要性加权约在 0.001 并偶有尖峰。只让 rollout 使用 batch-invariant kernel，不能证明另一条训练引擎与它逐位一致。

Thinking Machines 另一组服务实验使用一张 GPU 运行 Qwen3-8B，请求 1,000 条、每条输出 90–110 个 token 的序列。默认 vLLM 用时 **26 秒**，未优化的 deterministic vLLM 用时 **55 秒**，改进 deterministic attention kernel 后用时 **42 秒**。这些数字是整组服务实验的总秒数，不是“每批秒数”，也没有画在本步。

SGLang 用 `--enable-deterministic-inference` 开启 deterministic rollout。另一组离线 Qwen3-8B TP1 H200 测量中，FlashInfer 和 FA3 平均减慢 34.35%，这不是所有设置的固定开销。slime 当前做法还让 Megatron trainer 使用 deterministic 模式；只有 SGLang 开关不足以让采样器和训练器逐位对齐。

来源：[Thinking Machines 的 completion、RL 和性能小节](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/)、[SGLang 的 deterministic-inference 报告](https://lmsys.org/blog/2025-09-22-sglang-deterministic/)，以及 `THUDM/slime@859938dc` 的 `docs/en/advanced/reproducibility.md`。

### 接下来

下一步保留快速 kernel，改为截断 token 权重。

## 第 5 步 · 改在更新里修正

**一句话。** TIS `truncate` 把大于 2 的权重截到 2，并且不使用下限。

### 图上是什么

- 蓝卡先给三个构造的原始 token ratio：`[0.4, 1.2, 2.7]`。
- TIS 卡从 `capped w = ?` 变成 `[0.4, 1.2, 2.0]`，只有 2.7 改变。`truncate` 模式不使用配置的 0.5 下限。
- 最后一行说明这些只是 **TIS 输出，后续规则还没执行**，不把它们当成最终归一化权重。

### 公式与符号

$$w_i=\frac{p_t(x_i)}{p_r(x_i)}=\exp(\ell_t(x_i)-\ell_r(x_i))$$

$$t_i=\min(w_i,2)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $w_i$ | token $i$ 的原始训练概率与 rollout 概率之比 | 本步 |
| $t_i$ | 经过 TIS `truncate`、尚未做 batch normalize 的 ratio | `mis.py` |
| $\ell_t(x_i),\ell_r(x_i)$ | token $x_i$ 在训练端和 rollout 的 log prob | 第 1 步的定义 |

### 代入图上的数

| 原始 $w_i$ | 尚未做 batch normalize 的 TIS $t_i$ |
|---:|---:|
| 0.4 | 0.4 |
| 1.2 | 1.2 |
| 2.7 | 2.0 |

台上只讲这一条修正规则。下一步画出 RS mask；最终归一化和其余配置留在下面的图外验算。

### 本步没有画的示例配置

下一步在同一组原始 ratio 上单独展示 rejection sampling（RS）。本节的其余配置仍留在当前图外。

同一个配置启用 batch normalize。它使用 TIS 权重和原始有效 token mask，所以这三个 token 的平均值是 `(0.4 + 1.2 + 2.0) / 3 = 1.2`。归一化后的 TIS 权重是 `[1/3, 1, 5/3]`。再应用独立的 RS mask，只剩中间 token，它的归一化 ratio 是 1.0。这些归一化数值没有画在本步；第 6 步画的是 RS mask 本身。

配置还启用 veto：任一有效 token 的原始 ratio 小于 `0.0001`，helper 就把整条序列 mask 掉。token、sequence、geometric 聚合不在这个代入例展开。

bypassing PPO 是另一种算法，不是另一条 TIS 规则。标准 PPO 用训练端重算 old policy 的 log prob；bypassing PPO 把生成每个 token 时保存的 rollout log prob 直接作为 PPO 重要性 ratio 分母里的 old policy。`--use-rollout-logprobs` 选择这条路径，训练端因此省去对生成轨迹重算 old-policy log prob 的前向。当前训练 policy 仍要为分子和更新做自己的前向。这个开关与 `--use-tis` 互斥：bypass 把 rollout 分数复用为 old policy，TIS 则计算训练与 rollout 的 ratio 再修正。

**Decoupled PPO · 省略／不展开。** 它有三个角色：正在更新的 target policy、每个训练步由 Megatron 重算并用来锚定 PPO clip 的 proximal old policy，以及生成样本并提供离策略修正的 SGLang behavior policy；不同于 bypass，它保留 proximal 重算和独立修正，不是把保存的 rollout log prob 直接当作唯一 old policy。

rl-collapse 文章特别用高权重、分布外样本解释 mask：clip 仍会用较大的截断权重保留这种样本，mask 则去掉它的梯度。slime 的双侧 token mask 是实现额外提供的规则。

来源：`THUDM/slime@9bbe3377` 的 <code>examples/<wbr>train_infer_mismatch_helper/<wbr>mis.yaml:2-39</code>、`mis.py:58-82,98-112,213-245`、helper README 的 `Bypassing PPO importance sampling`、`Decoupled, 3-policy PPO Importance Sampling` 与 `APIs of Algorithms` 三节，以及 [rl-collapse 第 3 篇](https://richardli.xyz/post/rl-collapse-part3/)。

### 接下来

下一步把 RS 用到同一组原始 ratio，看清哪个 token 保留梯度贡献。

## 第 6 步 · 用 RS 移出被拒 token

**一句话。** RS 把闭区间 `[0.5, 2.0]` 外的原始 ratio 移出 loss 和平均值计算，不改保存的 ratio。

### 图上是什么

- 原始卡和 TIS 卡重复第 5 步的构造值：`[0.4, 1.2, 2.7]` 和 `[0.4, 1.2, 2.0]`。
- RS 卡从 `mask = ?` 变成 `[0, 1, 0]`。只有 1.2 落在闭区间 `[0.5, 2.0]` 内，所以只有中间的 token 保留梯度贡献。
- loss 平均分母从 3 变成 1，原始 ratio 不变。TIS 截小权重；RS 去掉 token 的梯度贡献。

### 公式与符号

$$m_i=\mathbf{1}(0.5\leq w_i\leq2.0),\qquad D=\max\left(\sum_i m_i,1\right)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $w_i$ | token $i$ 的原始训练概率与 rollout 概率之比 | 第 5 步 |
| $m_i$ | 三个 token 原本都有效时，经过 RS 的 loss mask | `mis.py` |
| $D$ | 这个单序列例子的 mask 后 loss 平均分母 | `loss.py` 和 `cp_utils.py` 的 `get_sum_of_sample_mean` |
| $\mathbf{1}$ | 条件成立时为 1，否则为 0 | `mis.py` 的区间判断 |

### 代入图上的数

| 原始 $w_i$ | $m_i$ | 参与 loss 平均？ |
|---:|---:|---|
| 0.4 | 0 | 否：$0.4<0.5$ |
| 1.2 | 1 | 是：$0.5\leq1.2\leq2.0$ |
| 2.7 | 0 | 否：$2.7>2.0$ |

$$D=\max(0+1+0,1)=1$$

在 CP1、默认按序列求平均的单序列例子里，`get_sum_of_sample_mean` 使用修改后的 mask，并把分母下限钳到 1。

这个配置同时启用两条规则：TIS 提供权重，RS 提供 mask。RS 读取原始 ratio，不是 TIS 截断后的值。helper 把原来的有效 token mask 乘上这个区间判断。被拒 token 的梯度贡献为 0，也不计入 loss 平均。这个例子不展示 batch normalize、veto、聚合、bypass 或 Decoupled PPO。

### 图外推导

配置把两个 RS 边界都留为 null，helper 因此复用 TIS 的 0.5 和 2.0，区间包含两个端点。如果三个 token 都被拒绝，分子和 mask 总和都为 0；`get_sum_of_sample_mean` 返回的归约把分母下限钳到 1，所以平均值是 0，不会除以 0。

### 接下来

最后一步按目标选对齐或修正，再回到 rollout 还要做的生成工作。

来源：`THUDM/slime@9bbe3377` 的 <code>examples/<wbr>train_infer_mismatch_helper/<wbr>mis.yaml:2-39</code>、`mis.py:98-112,199-216`、`slime/backends/megatron_utils/loss.py:480-488`、`cp_utils.py:59-64,85-92`，以及 helper README 的 rejection-sampling 配置。

## 第 7 步 · 按目标选办法

**一句话。** 对齐用于得到一致分数，修正用于保留快速 kernel，但它不会消除数值分数差。

### 图上是什么

- 目标卡先写 `exact scores`，对齐卡写 `selected`。对齐需要 rollout 和 trainer 都使用 deterministic 计算。
- 目标随后变成 `fast kernels`，修正卡变成 `selected`。caption 和副标题继续说明：修正改变的是更新，两条引擎的分数差仍在。
- 最后一张卡给出下一章要减少的工作：每生成一个 token，rollout 模型做一次前向。它问 helper 模型能否一次猜几个 token，再由 rollout 模型一起验证。

### 选择与证据边界

slime 的使用指南建议：要消除不一致就对齐后端，要保留快速 kernel 就做算法修正。修正需要逐 token 对应、未经裁剪的 rollout log prob 来算 ratio。对齐本身不依赖这些分数才能运行，但测量或验证差距仍要读取两边的分数。

第 5 步的 bypass 是另一种更新侧选择，不是 TIS 规则。图上公式点名 `--use-rollout-logprobs`：保存的 rollout log prob 成为 PPO 的 old policy，训练端因此省去 old-policy 重算前向。它不能与 `--use-tis` 合用；TIS 仍要训练端和 rollout 两边分数来组成 ratio。

RL 来源中的 KL = 0 属于逐位对齐，约 0.001 属于另一组重要性加权设置。它们没有与服务实验的 26、42、55 秒组成一组实测取舍。本章也没有本地 benchmark 证明修正后的端到端吞吐。

### 后处理注意事项

修正要求采样出的 token 原样进入训练，让每个 rollout log prob 对应正确的 token。`blog-cn.md` 指出 Search-R1 和 slime 的 retool 示例会裁剪响应，裁剪会破坏这种对应。在 rollout 引擎上对裁过的响应重做一次前向可以补回分数，但要多花一次前向。这个注意事项属于修正，不属于 kernel 对齐的算术机制。

### 接下来

第 12 章把 helper 叫作 draft 模型，把 rollout 模型叫作 target。draft 一次猜几个 token，target 再一起验证。最后一张卡里的 `1 rollout pass / token`，就是这种做法想减少的工作。
