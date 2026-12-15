## 第 1 步 · 支持的权重的字节数减半

**一句话。** FP8 每个数用 8 位，BF16 用 16 位，所以本例的支持的权重从 8 GB 变成 4 GB。

### 图上是什么

- 橙色 BF16 卡沿用第 8 章的 4B 个权重数值。每个数占 2 字节，合计 8 GB。“支持”指文档中的 FP8 路径能处理这些权重；第 3 步列出保留原精度的层。
- 蓝色 FP8 卡每个数占 1 字节，合计 4 GB。两条柱用同一比例，蓝柱是橙柱的一半。
- 路线图标出后面的 rollout、训练、导出和对照。这里只算支持的权重，不算完整 checkpoint，也不声称 RL 加速。

### 公式与符号

$$M_{16}=P b_{16},\qquad M_8=P b_8,\qquad T_b=M_b/B$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P$ | 支持的权重数值的个数 | 第 8 章沿用的 4B 构造示例 |
| $b_{16},b_8$ | BF16 和 FP8 每个数的字节数 | 分别为 2 和 1 字节 |
| $M_{16},M_8$ | 两种格式的权重表大小 | 本步算出 8 GB 和 4 GB |
| $b$ | 正在计算的一种格式 | BF16 或 FP8 |
| $T_b$ | 完整读取该权重表的理想时间 | 本步计算 |
| $B$ | H100 的 HBM 带宽 | `src/numbers.ts`，3.35 TB/s |

### 代入图上的数

$$M_{16}=4\times10^9\times2=8\ \text{GB},\qquad M_8=4\times10^9\times1=4\ \text{GB}$$
$$T_{16}=8/3.35=2.39\ \text{ms},\qquad T_8=4/3.35=1.19\ \text{ms}$$

这里使用十进制单位，GB 除以 TB/s 后恰好得到毫秒。它们只是理想带宽下限。scale、未转换张量、attention、调度和带宽利用率都不在算例中。文章还列出 H100 的理论峰值：BF16 为 989 TFLOP/s，FP8 为 1,979 TFLOP/s。硬件峰值不能直接当成 RL 吞吐。

### 接下来

FP8 能表示的数值更少，范围也更小。下一步看一组数怎样共用一个 scale 来适应这个格式。

来源：`Awesome-ML-SYS-Tutorial/rlhf/slime/fp8/readme.md:40-54`；`src/numbers.ts` 的 `BW`；`src/ml-sys/numbers.ts` 的构造数值。

## 第 2 步 · 一组数共用一个 scale

**一句话。** 一组数先除以同一个 scale，把结果舍入成 FP8 保存；读取时再乘回 scale，得到接近原数的值。

### 图上是什么

- 这一组 `W` 是 `[1, 3.2, 8]`，最大绝对值为 8，所以 scale 是 $8/448=1/56$。`W[1]` 指中间的数 3.2。
- 同一条 `W[1]` 记录在原位依次填入五个字段：原值 3.2、缩放值 179.2、FP8 码 176、还原值 3.142857、绝对误差 0.057143。问号变成新值，不跳到另一组数组。手机用较矮的面板保留同样五行。
- 缩放值是 $3.2/(1/56)=179.2$。E4M3 保存最接近的可表示值 176。这个码乘回 $1/56$ 得到 3.142857，留下 $|3.2-3.142857|=0.057143$。

### 公式与符号

$$s=\frac{\max|X|}{448},\qquad q_i=\operatorname{E4M3}(x_i/s),\qquad \hat{x}_i=sq_i$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $X$ | 一组高精度数值 | 构造的 `[1, 3.2, 8]` |
| `W[1]` | 中间值 3.2 的持续记录 | 图上的分组卡和记录卡 |
| $x_i$ | 组内第 $i$ 个值 | 原值字段 |
| $s$ | 这一组共用的 scale | 最大绝对值除以 448 |
| $q_i$ | 舍入后存入 FP8 的值 | E4M3 转换 |
| $\hat{x}_i$ | $x_i$ 的还原近似值 | $s q_i$ |
| $\operatorname{E4M3}$ | 4 位指数、3 位尾数的 FP8 格式 | rollout 转换配置；最大有限值为 448 |

### 代入图上的数

$$s=8/448=1/56$$
$$3.2/(1/56)=179.2\rightarrow176$$
$$\hat{x}_1=176/56=22/7\approx3.142857$$
$$|3.2-22/7|=2/35\approx0.057143$$

FP8 只能保存一组离散的浮点数值，不能保存每个小数。E4M3 使用指数位和尾数位，所以即使只有 8 位也能表示 448。179.2 存成 176，是因为 176 是最接近的可表示值，不是把普通整数四舍五入成 179。$|x|$ 表示绝对值，也就是到零的距离；magnitude 也是这个意思。

### 图外推导

rollout checkpoint 的一块有 $128\times128=16{,}384$ 个数，并保存一个 FP32 scale。只算这一块：

$$16{,}384+4=16{,}388\ \text{字节}$$
$$16{,}384\times2=32{,}768\ \text{字节}$$

这一块省下 $32{,}768-16{,}388=16{,}380$ 字节，即 49.9878%。其他张量和副本不计入。图中的转换器和 H 卡训练配置使用 FP32 scale。slime 的其他更新路径和外部方案可以采用不同的 scale 格式和粒度。

### 接下来

scale 让一组数能存进 FP8。下一步看 rollout 的两类输入：提前转换的权重，以及计算出现时再转换的激活值。

来源：`Awesome-ML-SYS-Tutorial/rlhf/slime/fp8/readme.md:66-124`；<code>THUDM/<wbr>slime@<wbr>15fbd2ef82c765fe<wbr>22f78e288db2bb79ebf582bd</code> 的 <code>tools/<wbr>convert_<wbr>hf_<wbr>to_<wbr>fp8.py:31-71,142-146</code> 和 <code>slime/<wbr>backends/<wbr>megatron_<wbr>utils/<wbr>megatron_<wbr>to_<wbr>hf/<wbr>processors/<wbr>quantizer.py:96-108</code>；Qwen3-4B-FP8 的 `weight_block_size=[128,128]`。

## 第 3 步 · 转换 rollout 的两类输入

**一句话。** Rollout 提前转换初始 checkpoint 中可支持的权重，计算产生激活值时连同 scale 一起量化，随后让支持的矩阵乘法使用两类 FP8 输入。

### 图上是什么

- 矩阵乘法就是两表数相乘。初始权重路沿用第 2 步的同一个 `W[1]`：rollout 前把 BF16 3.2 转成 FP8 码 176，scale 是 1/56。后续 RL 更新走第 5 步，不把初始 checkpoint 的转换当成全部更新路径。
- 激活值是计算过程中产生的值。第二条路在使用当前激活值时才量化，不会预先把所有激活值都存进 checkpoint。
- 支持的矩阵乘法接收 `W[1]` 的 FP8 码和 scale，以及当前 FP8 激活值。两条箭头画出这两类输入汇入矩阵乘法。embedding 和 `lm_head` 保留原精度。来源没有在这条路径中给出 FP8 KV cache。手机保留同一条记录、两类输入和汇合箭头。

### 公式与符号

$$(W_q,S_w)=\mathcal{Q}_w(W_{16}),\qquad (A_q,S_a)=\mathcal{Q}_a(A_{16})$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W_{16}$ | 支持的 BF16 checkpoint 权重 | 输入 checkpoint |
| $\mathcal{Q}_w$ | 带 scale 的离线权重量化 | <code>convert_<wbr>hf_<wbr>to_<wbr>fp8.py</code> |
| $W_q,S_w$ | FP8 权重及对应 scale | 转换后的 checkpoint |
| $A_{16}$ | 当前高精度激活值 | rollout 计算产生 |
| $\mathcal{Q}_a$ | 动态激活量化 | <code>rollout 支持的 FP8 <wbr>矩阵乘法路径</code> |
| $A_q,S_a$ | 当前 FP8 激活值及 scale | 需要时生成 |

### 代入图上的数

图上的 `W[1]` 记录从 BF16 3.2 开始，随后显示 rollout 使用的 FP8 码 176 和 scale 1/56。本步没有新增实测数值。

### 图外推导

第 2 步给出中间值 $3.2/(1/56)=179.2$。若有 $P$ 个支持的权重数值，第 1 步的原始权重仍是 BF16 的 $2P$ 字节对 FP8 的 $P$ 字节，另加 scale 和未转换部分。这些式子不含 KV cache，也不表示所有层都使用 FP8。

自带转换脚本跳过指定的 embedding 和 `lm_head` 张量。激活值支持属于矩阵乘法实现，不属于离线 checkpoint 转换器。

### 量化范围 · 图外说明

对本步支持的矩阵乘法，W/A 标签是 W8A8-FP8：权重和激活值都是 8 位 FP8。W8A8-FP8 不决定 KV cache 的精度；引用来源没有证明这条路径量化了 KV cache。第 2 步的 128 × 128 权重块共用一个 scale，激活值的 scale 则在需要时动态计算。

Post-training quantization（PTQ，训练后量化）只转换训练好的 checkpoint，不再训练。初始离线转换属于这种操作，但第 4–5 步把量化放进 RL 训练和反复权重更新。本章讲的是这条 RL 循环，不是通用 PTQ 部署指南。第 10 章使用 quantization-aware training（QAT，量化感知训练）：训练前向先经历模拟舍入，再导出真正的 INT4。

### 接下来

训练也需要 FP8 矩阵乘法，但它要在前向和反向中使用，同时保留高精度训练状态。下一步打开训练路径。

来源：<code>THUDM/<wbr>slime@<wbr>15fbd2ef<wbr>82c765fe<wbr>22f78e28<wbr>8db2bb79<wbr>ebf582bd</code> 的 `examples/low_precision/README.md:23-27` 和 `tools/convert_hf_to_fp8.py:179-188`；`Awesome-ML-SYS-Tutorial/rlhf/slime/fp8/readme.md:40-54`；[zero-to-sglang 第 3 部分第 2 章：量化与低精度推理](https://zero-to-sglang.datawhale.cc/ch/part3/%E7%AC%AC2%E7%AB%A0_%E9%87%8F%E5%8C%96%E4%B8%8E%E4%BD%8E%E7%B2%BE%E5%BA%A6%E6%8E%A8%E7%90%86.html)。

## 第 4 步 · 在训练内部使用 FP8 矩阵乘法

**一句话。** 训练为支持的前向和反向矩阵乘法在线量化权重与激活值，需要高精度的模型和优化器区域则保留高精度。

### 图上是什么

- 同一个 `W[1]` 记录来到训练端，训练存储字段仍是 BF16 3.2。这条构造路径不开启 `--fp8-param-gather`，让读者看清矩阵乘法前的 BF16→FP8 转换。其他高精度区域保持高精度；FP32 是 32 位浮点数。
- 同一条记录的乘法输入字段变成 FP8 码 176，scale 为 1/56。支持的前向和反向矩阵乘法使用这份临时 FP8 输入。前向算输出，反向算权重梯度和输入梯度，实现分别称为 FProp、Wgrad 和 Dgrad。手机用同一记录布局保留两种表示和优化器数值。
- 优化器卡在这本账里不会变成 FP8。因此第 8 章构造的 48 GB 优化器表仍是 48 GB，不是 24 GB。开启 `--fp8-param-gather` 时，Transformer Engine 权重可以改存 FP8；这条替代路径不会替换本例的 BF16 存储字段。

### 公式与符号

$$Y=\operatorname{GEMM}_8(\mathcal{Q}(A),\mathcal{Q}(W))$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A,W$ | 乘法前的当前激活值和权重数值，输入可在线量化 | 当前训练计算和存储权重配置 |
| $\mathcal{Q}$ | 按配置的 scale 和粒度做量化 | 第 2 步的机制，这里在线执行 |
| $\operatorname{GEMM}_8$ | 使用 FP8 输入的支持矩阵乘法 | Transformer Engine 的 `Linear` 或 `GroupLinear` 路径 |
| $Y$ | 矩阵乘法输出 | 前向结果；反向使用对应的梯度矩阵乘法 |

### 代入图上的数

同一条记录只改表示，不改身份：训练存储里的 `W[1] = BF16 3.2`，在矩阵乘法前变成 `W[1] = FP8 176`，scale 为 1/56。数值沿用第 2 步构造的 3.2，以便只观察精度变化；它不是优化器的输出。

第 8 章的 4B 构造算例把 48 GB 分给三张 FP32 优化器表。本步没有给出 FP8 优化器格式，所以：

$$M_{\text{optimizer}}=48\ \text{GB}\rightarrow48\ \text{GB}$$

Qwen3-4B 脚本组合了 `--bf16`、`--fp8-format e4m3`、`--fp8-recipe blockwise`、`--fp8-param-gather` 和 `NVTE_FP8_BLOCK_SCALING_FP32_SCALES=1`。attention softmax 和梯度累加保持 FP32。文档路径中只有 `Linear` 和 `GroupLinear` 使用 FP8；embedding 和 `lm_head` 保留原精度。

### 接下来

Rollout 仍需拿到训练后的权重。下一步沿着更新通道，看 BF16 如何交接并量化为 rollout 的 FP8；只有训练端用 FP8 保存权重时，才先还原为 BF16。

来源：`THUDM/slime@15fbd2ef82c765fe22f78e288db2bb79ebf582bd` 的 `examples/low_precision/run-qwen3-4b-fp8.sh:117-143` 和 `examples/low_precision/README.md:21-23,51-54`；`Awesome-ML-SYS-Tutorial/rlhf/slime/fp8/readme.md:118-132`。

## 第 5 步 · 通过 BF16 交接导出

**一句话。** 文档中的 RL 更新把 BF16 权重交给 slime 做 rollout FP8 量化；训练端若存储 FP8，先反量化，若已经是 BF16，则直接从这份交接开始。

### 图上是什么

- 第 4 步的同一个 `W[1]` 在这里仍以 BF16 3.2 存于训练端，所以本例无需还原。替代路径若存储 FP8，则需 Megatron 先反量化。
- 同一条记录的 BF16 交接字段让 `W[1]` 以 3.2 进入共同的更新形式。替代路径需要反量化时，先用 FP8 数值和 scale 还原 16 位数值，再进入这份交接。
- slime 把这条记录的下次 rollout 字段填成 FP8 码 176 和 scale 1/56。文档接口不直接复制训练端 FP8，也不保证 scale 相同。手机用同一记录布局保留三个状态。

### 公式与符号

$$W_8\xrightarrow{\mathcal{D}}W_{16}\xrightarrow{\mathcal{Q}}W'_8,\qquad W_{16}\xrightarrow{\mathcal{Q}}W'_8$$

第一条链用于存储 FP8 的训练端；存储权重已经是 BF16 时，从第二条开始。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $W_8$ | 训练端 FP8 权重 | FP8 训练配置 |
| $\mathcal{D}$ | 用 FP8 数值和 scale 反量化 | Megatron 更新路径 |
| $W_{16}$ | 交给更新路径的 BF16 权重 | 中间表示 |
| $\mathcal{Q}$ | 为 SGLang rollout 做量化 | slime 的 FP8 更新支持 |
| $W'_8$ | rollout 端 FP8 权重 | 第二次转换的结果 |

### 代入图上的数

图上的记录依次是 `W[1] = BF16 3.2 → BF16 交接 3.2 → FP8 176`，scale 为 1/56。数值保持构造的 3.2，只为观察表示方式的变化，不声称这是优化器输出。

$P$ 是支持权重的数值个数，原始负载指不含 scale 和未转换张量的权重字节。这些数值的 FP8 原始负载为 $P$ 字节，BF16 为 $2P$ 字节。来源没有给出更新延迟，所以这些字节不能推出传输时间。

### 图外推导

沿用第 1 步构造的 $P=4\times10^9$，分别是 4 GB 和 8 GB，另加 scale 和未转换部分。

checkpoint 使用 BF16 `torch_dist`，只有源权重是 FP8 时才先反量化。FP8 评估需要经过 Hugging Face 格式转换回去。通过 `--fp8-param-gather` 存储 FP8 权重需要 TE FusedAdam，并与 Adam CPU offload 冲突，所以显存结果取决于启用的配置。

### 接下来

字节算式只给理论上限，不等于实测结果。下一步对照一次公开训练，它的时间和显存收益都没有达到减半。

来源：`THUDM/slime@15fbd2ef82c765fe22f78e288db2bb79ebf582bd` 的 `examples/low_precision/README.md:42-64`；`Awesome-ML-SYS-Tutorial/rlhf/slime/fp8/readme.md:182`。

## 第 6 步 · 看实测收益，不把一切都减半

**一句话。** 一行公开非 RL 的前向加反向结果中，时间减少 21.7%，峰值显存减少 14.4%，但前向单独看反而更慢；440 ms 属于这一趟，不是整次训练。

### 图上是什么

- 时间栏分别把前向和反向相加。BF16 为 463 + 1,567 = 2,030 ms，FP8 为 529 + 1,061 = 1,590 ms。两条时间柱都把 BF16 的 2,030 ms 作为满宽。
- 显存栏对照 68.1 GB 和 58.3 GB。两条显存柱都把 BF16 的 68.1 GB 作为满宽。
- 底部拆开总时间：前向从 463 升到 529 ms，反向从 1,567 降到 1,061 ms。净收益小于反向单项收益。
- 舞台把 BF16 → FP8 的输入量化标成前向增加的转换工作。
- 舞台还补出额外的转置 FP8 输出（行变成列），以及反向时还要保留的高精度激活副本。手机把这些成本放进同一个「转换成本」框。来源没有分别报告它们的大小，所以这些对象不是 9.8 GB 的逐项拆解。

### 公式与符号

$$\Delta T=T_{16}-T_8,\qquad r_T=\Delta T/T_{16}$$
$$r_M=(M_{16}-M_8)/M_{16}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_{16},T_8$ | 前向加反向的时间 | InfiR2 表 6，2,030 和 1,590 ms |
| $\Delta T$ | 省下的时间 | 本步计算，440 ms |
| $r_T$ | 总时间减少比例 | 本步计算，21.7% |
| $M_{16},M_8$ | 峰值训练显存 | InfiR2 表 6，68.1 和 58.3 GB |
| $r_M$ | 峰值显存减少比例 | 本步计算，14.4% |

### 代入图上的数

$$2{,}030-1{,}590=440\ \text{ms}$$
$$440/2{,}030=21.7\%$$
$$68.1-58.3=9.8\ \text{GB}$$
$$9.8/68.1=14.4\%$$

转换代码可以多写一份转置 FP8 输出，反向计算还要保留高精度激活副本。输入量化也给前向增加工作。论文没有分别报告这些对象的字节或毫秒，所以本步不把前向变慢归因于 CPU 或任何单一原因。

### 接下来

实测收益并不一致。下一步用真实和模拟量化分离数值误差，不把所有差异都归到 FP8 kernel。

来源：[InfiR2 arXiv:2509.22536v4](https://arxiv.org/html/2509.22536v4) §5.1.1、§5.4 表 6；`Awesome-ML-SYS-Tutorial/rlhf/slime/fp8/readme.md:140-182`；[TransformerEngine@8ef8285c](https://github.com/NVIDIA/TransformerEngine/tree/8ef8285c40542c8c3724f9b3eadbb006793958f0) 的 [`quantize_transpose_square_blockwise.cu:462-485,513-524`](https://github.com/NVIDIA/TransformerEngine/blob/8ef8285c40542c8c3724f9b3eadbb006793958f0/transformer_engine/common/transpose/quantize_transpose_square_blockwise.cu#L462-L485)。

## 第 7 步 · 用模拟量化分离舍入损失

**一句话。** 真实 FP8、模拟 FP8 和 BF16 基准组成两组对照，分别看量化往返的舍入损失和 FP8 计算路径的剩余差异。

### 图上是什么

- 基准路的权重和输入都用 BF16，并运行 BF16 矩阵乘法。
- 真实 FP8 路量化权重和输入，并运行 FP8 矩阵乘法。
- 模拟 FP8 路先量化成 FP8，马上反量化回 BF16，再运行 BF16 矩阵乘法。它保留舍入损失，但不使用 FP8 kernel。
- 真实和模拟都经过 FP8 舍入。它们剩下的输出差来自矩阵乘法走过不同的计算路径，可能包括运算、累加路径和 kernel 实现差异。基准与模拟之差隔离量化往返。文章把基准对模拟放进高 Diff 系列，把真实对模拟放进低 Diff 系列，两者相差约两个数量级。较大的误差来自往返过程，不表示 kernel 没有误差。kernel 是在 GPU 上完成一项操作的程序。

### 公式与符号

$$D_{rf}=Y_r-Y_f,\qquad D_{bf}=Y_b-Y_f$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $Y_b$ | BF16 基准的矩阵乘法输出 | 基准路径 |
| $Y_r$ | 真实 FP8 的矩阵乘法输出 | 真实 FP8 路径 |
| $Y_f$ | 模拟量化后的 BF16 矩阵乘法输出 | FP8 往返后做 BF16 矩阵乘法 |
| $D_{rf}$ | 真实 FP8 与模拟 BF16 路径的剩余输出差，包括运算和累加路径 | 真实对模拟 |
| $D_{bf}$ | 与量化往返损失相关的输出差 | 基准对模拟 |

### 代入图上的数

实验使用 Qwen3-4B、一张 H800，统计 RL 第 0 和 1 步。图 6 把基准对模拟放进高 Diff 系列，把真实对模拟放进低 Diff 系列。文章说量化往返的差异高出两个数量级，舞台简写为「高 ≈ 100× 低」。文章没有定义图中 Diff 的范数或单位，所以本章不把它改写成百分比、log probability 或 KL。这里按文章正文的高低系列解释，不引用图 6 中相互矛盾的打印均值。

### 图外推导

另一项 kernel 检查把两种 FP8 实现分别与 BF16 对照。$(M,K,N)=(128,128,128)$ 时，cuBLAS 的 Diff 为 0.00068，DeepGEMM 为 0.00036；$(1024,4096,1024)$ 时为 0.000681 和 0.00065。两者处于同一数量级，因此换 FP8 实现不能解释初始 KL 上升。$M,K,N$ 是矩阵维度，这里的 Diff 单位同样未说明。这项独立检查既没有真实对模拟系列，也没有基准对模拟系列，不能用来判断哪种误差占主导。

### 接下来

量化往返解释了 BF16 训练和 FP8 rollout 为什么可能分叉。下一步对齐两边的方案，看公开实验中的 log probability 差距怎样变化。

来源：`Awesome-ML-SYS-Tutorial/rlhf/slime/fp8/readme.md:204-261`，实验定义见 `225-243`，实现对照表见 `208-219`。

## 第 8 步 · 对齐方案，缩小两边差距

**一句话。** 训练和 rollout 使用同一种 FP8 方案后，公开实验的训推 log probability 差距收窄，但曲线没有证明差异为零或逐位相等。

### 图上是什么

- 混合卡使用 BF16 训练和 FP8 rollout，两次评估跨过不同的量化路径。这是第 5 步的 BF16 存储情况。
- 统一卡在训练和 rollout 中使用相同的 FP8 格式、scale 类型和分组。它的构造差距柱 0.04 是混合柱 0.08 的一半，两条柱同一比例；这些数值只用于示意，不是公开测量。公开 Qwen3 RL 曲线显示 `train_rollout_logprob_abs_diff` 范围收窄、TIS 裁剪减少，但没有精确减少量。
- 结尾转向 INT4：每个权重 4 位，即 0.5 字节，相对 BF16 的 2 字节理论减少 75%，另算 scale。问题是训练怎样适应更强的舍入。

### 公式与符号

单个 token 的教学距离可以写成：

$$d_t=|\ell^{\text{train}}_t-\ell^{\text{rollout}}_t|$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $t$ | 回答中的 token 位置 | 第 6 章的 rollout 记录 |
| $\ell^{\text{train}}_t$ | 训练端在当前上下文中为该 token 重算的 log probability | 训练重算 |
| $\ell^{\text{rollout}}_t$ | 生成时记录的 rollout 端 log probability | 第 6 章第 3 步 |
| $d_t$ | 两个数值的绝对距离 | 构造示意，不是文章的聚合公式 |

### 代入图上的数

log probability 是当前上下文中某个 token 概率的对数。构造的混合一对 $\ell^{\text{train}}_t=-1.92$ 和 $\ell^{\text{rollout}}_t=-2.00$，得到 $d_t=0.08$；构造的统一一对 $-1.96$ 和 $-2.00$，得到 $d_t=0.04$。两条差距柱都把 0.08 作为满宽。文章没有说明 `train_rollout_logprob_abs_diff` 的 token 权重、mask 或平均方式，所以这些例子不定义该日志指标。

Qwen3-4B 实验中，仅前向模拟量化、前向加反向模拟量化、统一 FP8 的第 1 步 KL loss 接近，且都高于混合基准；它们的 TIS-clipfrac 更低。仅前向与前向加反向结果相近，作者据此认为前向量化影响更大。TIS-clipfrac 是截断重要性采样中，带 mask 的回答 token 位置被裁剪的比例，再按配置的样本均值方式归约。它不是优化器更新次数的比例；在这些实验中，越低表示被裁剪的回答 token 位置越少。

Qwen3-30B-A3B 的两台 H20 服务器实验和 Qwen3-235B-A22B 的 16 台 H20 服务器实验，也在统一 FP8 后显示更窄的 log probability 差异范围。公开材料只有曲线，所以本章不写精确减少量，也不声称 reward、准确率或收敛速度提高。逐位相等指每个存储位都相同。

INT4 的原始比例是 $0.5/2=25\%$，即比 BF16 少 75% 字节。下一章保留 BF16 master 权重，在训练时插入模拟量化，用 straight-through estimator（STE）让梯度穿过舍入，再导出真正的 INT4 做 W4A16 rollout。STE 是一种训练近似，把舍入处没有的导数替换为直通导数。

来源：`Awesome-ML-SYS-Tutorial/rlhf/slime/fp8/readme.md:275-369`；`Awesome-ML-SYS-Tutorial/rlhf/slime/int4/readme.md:37-43,59-61`；`THUDM/slime@15fbd2ef82c765fe22f78e288db2bb79ebf582bd` 的 `slime/backends/megatron_utils/loss.py:445-448,533`，用于回答 token 位置的裁剪标记和归约。
