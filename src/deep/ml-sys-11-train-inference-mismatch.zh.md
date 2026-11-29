## 第 1 步 · 同一个 token，两个分数

**一句话。** rollout 引擎和训练引擎装的是同一版权重，却可能给同一个 token 打出不同的分数，所以还没开始学习，PPO 的 ratio 就不是 1。

### 图上有什么

- 灰色卡是采样出的一个 token，`" York"`。蓝卡是 rollout 引擎给它的 log prob，`−2.318417`；橙卡是训练引擎给出的，`−2.318442`。两个分数都是构造教学值，脚注已说明。
- 差距行由两张卡算出：`|−2.318417 − (−2.318442)| = 0.000025`。
- 第 7 章讲过新权重怎样从训练端送到 rollout 端，所以两条引擎可以装着完全相同的权重字节。第 8 章第 4 步讲过 actor loss 要除以行为策略的概率（ratio）。如果采样时的分数和训练端的分数不一样，即使策略没有更新，ratio 一开始就偏离 1。

### log prob 是什么

语言模型会给每个候选的下一个 token 一个概率。log prob 是被选 token 概率的对数：总是负数，越接近 0 表示模型越有把握。训练和 rollout 各自对同一段 token 序列做一次前向，读出这个分数。

### 为什么一点差距也要紧

`Awesome-ML-SYS-Tutorial/rlhf/slime/mismatch/blog-cn.md` 就是这样定义训推不一致的：权重相同，两条引擎对同一 token 序列给出的 log prob 仍有细微差别。PPO 更新假设采样数据的分布和 loss 里的分布是同一个策略；两条引擎之间的差距悄悄破坏了这条假设，让名义上的 on-policy 训练变得略微 off-policy。本章不引用该文仍带 TODO 标记的实验小节；Thinking Machines 的 RL 检查（第 4 步）是经过核实的演示，说明无视差距可能让训练失稳。

### 下一步

差距在任何修正之前就存在。下一步讲它从哪里来：加法发生的顺序。

## 第 2 步 · 同一批数，两种相加顺序

**一句话。** 浮点加法每一步都要舍入，同一批数换两种顺序加，可能得到两个结果——而两条引擎用的正是不同的顺序。

### 图上有什么

- 灰卡是三个数：0.1、0.2、0.3。蓝卡先加左边两个，`(0.1 + 0.2) + 0.3`，得到 `0.6000000000000001`。橙卡先加右边两个，`0.1 + (0.2 + 0.3)`，正好得到 `0.6`。这是真实的 IEEE-754 运算，任何编程控制台都能复现。
- 公式行给出机制：float 只保留约 16 位有效数字，其余舍掉；kernel（执行一步数学运算的 GPU 例程）会按矩阵形状选择不同的拆分；rollout 一次 decode 一个 token，矩阵很小，训练对整批做 prefill，矩阵很大；形状不同导致拆分不同、相加顺序不同，分数也就差一点。

### 原始分析

Thinking Machines Lab 的 “Defeating Nondeterminism in LLM Inference”（2025-09-10，https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/）为这一步提供两条准确结论。第一，单次 kernel 运行是确定的：同一个 matmul 重复 1,000 次，输出逐位相同。第二，kernel 内部的归约顺序依赖 batch 大小——比如单独计算的一行（matvec）可能和放在大 batch 里算出的同一行不同。服务器负载在变，batch 大小就在变，输出就跟着变。`blog-cn.md` 转述了同一根源，并补充了 RL 负载的不对称：rollout 是 decode 过程，一次一个 token；训练是 prefill 过程，整批一起算。

### 本步没有声称什么

0.1 + 0.2 + 0.3 的例子只证明相加顺序能改变结果，它不是模型计算。真实的 log prob 差距来自层层累加的大量舍入，大小要按每次运行实测（第 3 步），不是常数。

### 下一步

下一步看真实运行怎样把差距量出来，而不是靠猜。

## 第 3 步 · 先量出差距

**一句话。** slime 把 rollout 引擎的 log prob 随每个样本保存，训练端重新算自己的分数，`--get-mismatch-metrics` 报告两者距离而不改动 loss。

### 图上有什么

- 蓝卡是 rollout 侧：`--use-rollout-logprobs` 保存采样器实际使用的分数，随样本存下。橙卡是训练侧，对整批做一次前向重算分数。灰卡列出报出的指标：`train_rollout_logprob_abs_diff`、`mismatch_kl` 和 `mismatch_k3_kl`。
- 公式行说明：`--get-mismatch-metrics` 只测量、不改变 loss；KL 是衡量两个概率列表距离的一种分数（0 表示完全一致）；slime 的 GLM-5 对齐检查要求 abs diff 小于 `0.000001` 才通过。

### 固定版名称

所有开关与指标名来自 `THUDM/slime@9bbe3377d640ff7026e301ccdbf77cbb333e5501` 的 `examples/train_infer_mismatch_helper/README.md`：`--use-rollout-logprobs` 保存 rollout 引擎的 log prob，`--get-mismatch-metrics` 只开指标，指标列表包括 `mismatch_kl`（forward-KL 估计）、`mismatch_k3_kl`、`mismatch_training_ppl`、`mismatch_rollout_ppl` 和 `train_rollout_logprob_abs_diff`。GLM-5 门槛来自 `THUDM/slime@859938dcb2b0791dbae9084a4d9ae91a4f38f3b7` 的 `docs/en/advanced/reproducibility.md`：端到端测试断言 `train_rollout_logprob_abs_diff < 1e-6`。

### K3 这个分数

`mismatch_k3_kl` 使用 John Schulman 的 KL 近似笔记（http://joschu.net/blog/kl-approx.html）里的 k3 估计量：对每个 token 计算 `r − log r − 1`，其中 `r = exp(logp_rollout − logp_train)`；这个量逐 token 非负，且正好在两个分数一致时为 0。它只需要两条引擎对已采样 token 的 log prob，所以 slime 不用额外前向就能报出。

### 下一步

量出差距之后，接下来两步用两种办法弥合它：让两条引擎一致，或者在更新里修正。

## 第 4 步 · 对齐 kernel

**一句话。** batch-invariant kernel 对任何 batch 大小都只用一种相加顺序，相同请求因此不再分叉——Thinking Machines 实测 1,000 个请求里 80 种答案降到 1 种，代价是速度。

### 图上有什么

- 蓝卡是默认情况：1,000 个 temperature 0 的相同请求给出 80 种不同答案，每批 26 秒。橙卡是 batch-invariant 版：只剩 1 种答案，每批 42–55 秒。灰卡是 RL 检查：对齐后 rollout 与训练之间的 KL 保持在 0，而只用重要性加权时约为 0.001。
- 公式行补充：默认 kernel 下，答案在前 102 个 token 一致，第 103 个分叉；对齐的算子是 RMSNorm、matmul 和 attention；SGLang 用 `--enable-deterministic-inference` 暴露这个能力；他们设置上的代价是每批 26 秒 → 42–55 秒。

### 报告的数字

本步所有数字都来自 Thinking Machines（与第 2 步同一篇）：用 Qwen3-235B-A22B-Instruct-2507 在 temperature 0 下生成 1,000 条各 1,000 token 的 completion，vLLM 默认 kernel 给出 80 种不同结果（最常见的一条出现 78 次），他们的 batch-invariant kernel 下全部一致；这些答案前 102 个 token 相同，在第 103 个分叉。他们在 BigMath 上的 RLVR 运行不做 off-policy 修正会崩溃，做重要性加权时 KL 保持在 0.001 附近，采样器与训练器逐位对齐时 KL 恒为 0。Qwen3-8B 的服务计时从默认的每批 26 秒变成 55 秒（未优化的确定性版）或 42 秒（改进 attention kernel 后）。SGLang 的 “Towards Deterministic Inference in SGLang and Reproducible RL Training”（2025-09-22，https://lmsys.org/blog/2025-09-22-sglang-deterministic/）报告了 SGLang 中的同类做法，平均减慢约 34%。

### 一个搬了家的例子

`blog-cn.md` 把 slime 的 `examples/true_on_policy` 目录链为这种模式。该目录在固定版 slime 中已不存在；当前做法写在 `docs/en/advanced/reproducibility.md`（`@859938dc`）：SGLang deterministic inference 加 Megatron 的 deterministic 模式，对 GLM-5 结构再加 batch-invariant 的 DeepGEMM 构建，用第 3 步的 `1e-6` logprob 门槛做回归检查。本章改引当前做法，不重复文章里的过时路径。

### 下一步

对齐是精确的，但 kernel 会变慢。下一步保留快速 kernel，改在更新里修正。

## 第 5 步 · 改在更新里修正

**一句话。** 重要性采样给每个 token 的更新乘上「训练 ÷ rollout」的权重，slime 的 TIS/MIS 规则把跑出信任区间的权重截断、屏蔽或整条否决。

### 图上有什么

- 蓝卡逐 token 计算权重：`w = 训练 ÷ rollout`（概率的比值；`w = 1` 表示两条引擎一致）。三张橙卡是 slime 示例配置里的三条修正规则：TIS 把 `w` 截断进 `[0.5, 2.0]`；MIS 把超界 token 屏蔽为 `w = 0`，不参与学习；veto 在任何 token 的比值低于 `0.0001` 时弃掉整条序列。
- 公式行补充：开关是 `--use-tis` 加 `mis.yaml`；权重可以按 token、sequence 或 geometric 层级聚合；batch normalize 把权重在整个 batch 上归一到平均 1；bypassing 变体直接复用 rollout 分数当旧策略，省掉训练端的一次重算；Thinking Machines 的 RL 检查里这类修正把 KL 保持在约 0.001。

### 固定版配置

`THUDM/slime@9bbe3377d640ff7026e301ccdbf77cbb333e5501` 的 `mis.yaml` 设置了 `use_tis: true`、`use_rs: true`、`tis_level: "token"`、`tis_mode: "truncate"`、`tis_lower_bound: 0.5`、`tis_upper_bound: 2.0`、`tis_batch_normalize: true` 和 `rs_veto_threshold: 1.0e-4`。helper README 记录了三个层级（token 简单但有偏；sequence 无偏方差大；geometric 是折中）、省掉重算的 bypassing-PPO 变体和三策略的 decoupled 变体。这些是一个示例文件的默认值，不是通用常数。

### 为什么屏蔽是信任域

Yingru Li 和 Jiacai Liu 的 “Part 3: Trust Region Optimization via Sequence Masking”（https://richardli.xyz/post/rl-collapse-part3/）给出 MIS 背后的读法：行为概率与训练端概率相差太远的 token 落在修正可信的区域之外，裁剪仍会以大权重收下它，所以屏蔽把它从梯度里彻底去掉。他们对序列层的分析也解释了 geometric 层级：逐 token 比值的连乘会随序列长度膨胀，而几何平均与长度无关。

### 下一步

两种办法都摆上了台面。最后一步按目标选办法。

## 第 6 步 · 按目标选办法

**一句话。** slime 的使用指南按目标选办法：要精确消除差距就对齐后端，要保住吞吐就在更新里修正——两种办法都需要未加工的 rollout 分数。

### 图上有什么

- 蓝卡是对齐：精确，KL = 0，但 kernel 更慢，后端选择受限。橙卡是修正：近似，在 Thinking Machines 的 RL 检查里 KL ≈ 0.001，但快速 kernel 保留，只需要调区间。
- 公式行给出 slime 的指南（消除差距 → 对齐；保住吞吐 → 修正），指出两种办法都需要未加工的 rollout 分数，并以章末问题收尾：数值对上了，下一章问 rollout 本身还能少生成些什么——RL 中的投机解码。

### 使用指南

`blog-cn.md` 的指南小节建议：目标是消除不一致时选 Truly-On-Policy 式的对齐，目标是保住吞吐时选 MIS 这类算法修正。这是 slime 团队的设计建议；本章不重复该文仍带 TODO 标记的实测曲线。台上经过核实的取舍对照来自第 4 步的来源：KL = 0 配每批 42–55 秒，KL ≈ 0.001 配默认 kernel 的速度。

### 后处理注意事项

两种办法都要把采样器的分数和训练端的分数逐 token 对应，所以采样出的 token 必须原样进入训练。`blog-cn.md` 指出智能体流水线常会加工响应——Search-R1 在 `search_r1/llm_agent/generation.py` 里裁剪，slime 的 retool 示例在 `examples/retool/generate_with_retool.py` 里同样裁剪——任何裁剪都会破坏 token 与分数的对应。文章报告说，在强基座模型上去掉这些后处理仍拿到相近的 reward；若一定要裁剪，在 rollout 引擎上对裁过的响应重做一次前向可以补回分数，但要多花一整次前向。第 13 章第 8 步那种 padding 后未经裁剪的训练 batch，正是本章两种办法假设的形状。

### 下一步

第 12 章接着讲 rollout 的另一种节省：让 draft 模型一次猜出几个 token，由 target 一次验证；而在 RL 中 target 自己一直在变，这又是新的代价。
