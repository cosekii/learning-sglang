## 第 1 步 · 一个请求需要 1,024 个图像 token

> **一句话：** 默认图片尺寸产生 32×32 的 token 格，三项实际执行的工作把这些 token 变成图片。

### 图上是什么

- 同一份请求记录从 `POST /v1/images/generations`、`size = 1024 × 1024` 开始，网格和 token 字段最初未知。本章跟随普通 text-to-image 生成，调用方提供文字，不提供输入图片。
- 一个网格单元覆盖 32×32 像素。两个方向都算出 $1024\div32=32$，同一份请求记录的 grid 字段从 `? × ?` 变成 `32 × 32`。**masked cell** 是等待一个码的空白格，**图像 token** 就是这个格的码。
- token 卡推出 $32\times32=1,024$ 个图像 token，请求记录的 `max_new_tokens` 也从 `?` 变成 `1,024`。这是 preprocessor 设置的生成预算，不代表模型必须分别前向 1,024 次。
- 图中选择的是**生成图片的分支**。蓝色 token 预算 pill 从 `preprocessing` 移到 `thinker`，再移到 `image_decode`。它在 `image_encoder` 消失，因为没有输入图片，这一阶段标为 `SKIP`。旁边的 `decode` 分支生成文字，本步不画；这不表示完整运行图只执行三个阶段。
- 末相保留变化后的请求记录、网格、token 数、masked cell 定义和选中的分支，再问 1,024 个 token 是否需要 1,024 次前向。

### 公式

$$h=\frac{H}{32},\qquad w=\frac{W}{32},\qquad N=h\,w$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $H,W$ | 请求图片的高和宽 | 各 1,024 像素 | 默认请求 |
| $h,w$ | 语义网格的行数和列数 | 各 32 | $H\div32$ 和 $W\div32$ |
| $N$ | 图像 token 生成预算 | 1,024 | $h\times w$ |

### 代入图上的数

| 计算 | 结果 |
|---|---|
| $1024\div32$ | 32 行 |
| $1024\div32$ | 32 列 |
| $32\times32$ | 1,024 个图像 token |

### 路线与预算背景 · 图外

preprocessor 写入 `grid_h` 和 `grid_w`，追加图像头部，再把 `max_new_tokens` 改为 $N$。普通路线还检查条件 prompt 与这 $N$ 个 token 能否装进配置的 8,192 token context。通用的 2,048 token 默认值不会限制这个普通图片请求。本步只画网格计算，不展开独立的 context 检查。

### 接下来

本章改用六格构造网格，数一次前向能给多少个位置打分。

路线：`sglang_omni/models/llada2_uni/config.py:244-287`；`sglang_omni/models/llada2_uni/request_builders.py:418-425`。网格、请求校验和 token 预算：`sglang_omni/models/llada2_uni/components/preprocessor.py:98-143,445-446,488-535,669-677`。公开请求指南：`docs/cookbook/llada2_uni.md`。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。

## 第 2 步 · 一次前向给每格一个码

> **一句话：** 一次前向同时给每个 masked cell 产生一个预测码。

### 图上是什么

- 这是构造的 2×3 网格，位置为 `p0` 到 `p5`。每格起初都是第 1 步介绍的 `?` masked 状态。`c0` 到 `c5` 是构造的 code 标签，不做输出 ID 算术。
- forward 卡表示一次模型前向。在打分批相，六个持续的格子同时从 `?` 变成各自的 code 标签。每个位置各得到候选分数和一个预测码，不是先算完一格再算下一格。
- 第 1 步提示说明，默认请求的 1,024 个位置也使用同一操作。蓝色高亮标出当前动作，已打分批格保留蓝色填充。
- 末相保留六个变化后的格子、一次前向卡和与第 1 步的联系，再问哪些预测可以写回网格。

### 公式

$$L=F(M_0,\ldots,M_5),\qquad P_i=\operatorname{argmax}(L_i)$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $F$ | 产生 logit 的一次 thinker 前向 | 一次调用 | 第 2 步机制 |
| $M_i$ | 位置 $i$ 的 masked 状态 | p0–p5 都是 `?` | 构造输入 |
| $L_i$ | 位置 $i$ 的候选分数行 | 六行，每格一行 | 前向输出 |
| $P_i$ | `argmax` 选出的最高分码 | code 标签 `c0`–`c5` | 构造预测 |

### 代入图上的数

| 输入 | 一次前向产生什么 |
|---|---|
| p0–p5 的六个 masked cell | 同一打分批相得到六个预测，标为 `c0`–`c5` |
| 第 1 步的默认网格 | 对 1,024 个位置使用同样的并行操作 |

### 范围 · 图外

实现预测的是输出词表 ID。本步使用简单的 code 标签，图像 token offset 和输出 ID 换算留到第 5 步。下一步决定哪些预测格写回网格，只有预测不代表每格都会提交。

### 接下来

本章下一步给这些预测附上 confidence，再应用配额和阈值。

并行位置 logit 与 `argmax` 预测：`sglang_omni/models/llada2_uni/low_confidence_cfg.py:51-59,78-87,112-125`。`argmax` 是在每个位置选择分数最高的词表 ID。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。

## 第 3 步 · confidence 和配额把网格填满

> **一句话：** 阈值和配额用三轮提交全部六格，第一轮提交其中三格。

### 图上是什么

- 同样六格现在各带一个预测标签和构造的 confidence。`?·c0` 表示已经预测但仍是 masked，`c0` 表示这个码已提交。**confidence** 是候选分数变成概率后，胜出码的概率。
- 每轮提交所有 confidence 严格大于 0.95 的剩余格，再按 confidence 从高到低补足本轮配额。恰好 0.95 不通过阈值。
- 日程最多允许四轮。因为 $\operatorname{divmod}(6,4)=(1,2)$，配额依次是 2、2、1、1。它们是最少选择数；阈值选中更多时，实际数量可以超过配额。
- 第 1 轮的 0.99、0.97、0.96 都通过阈值，所以提交三格，不只是配额的两格。第 2 轮剩余前两名是 0.40 和 0.30，配额把这两格都提交，即使它们低于阈值。第 3 轮提交最后的 0.20。
- 没有 masked cell 后，循环用三轮结束，不再进行第四轮。末相保留全部已提交格和三行日志：R1 `p0,p1,p2=3`、R2 `p3,p4=2`、R3 `p5=1`，以及 `3<4` 的实际轮数。

### 公式

$$b=\left\lfloor\frac{B}{S}\right\rfloor,\quad r=B\bmod S,\quad q_k=b+\mathbf{1}[k<r],\quad k=0,\ldots,S-1$$
$$K_k=\operatorname{TopQ}(R_k,q_k)\cup\{i\in R_k:c_i>\tau\}$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $B$ | 构造块中的格子数 | 6 | 第 2 步网格 |
| $S$ | 最多日程轮数 | 4 | 构造 `dllm_steps` |
| $b$ | 每轮共有的基础配额 | 1 | $\lfloor6\div4\rfloor$ |
| $r$ | 需要多选一格的轮数 | 2 | $6\bmod4$ |
| $k$ | 从 0 开始的轮次索引 | 0、1、2、3 | 实现 `range(steps)` |
| $q_k$ | 第 $k$ 轮最少选择数 | 2、2、1、1 | $\operatorname{divmod}(6,4)$ |
| $R_k$ | 第 $k$ 轮开始时的 masked cell | 从六格减到零 | 当前网格 |
| $c_i$ | 格子 $i$ 的 confidence | 0.99、0.97、0.96、0.40、0.30、0.20 | 构造值 |
| $\tau$ | 严格 confidence 阈值 | 0.95 | 实现默认值 |
| $\operatorname{TopQ}$ | $R_k$ 中 confidence 最高的 $q_k$ 格 | 与阈值并集前分别取前 2、2、1、1 格 | `confidence.topk(q_k)` |
| $K_k$ | 第 $k$ 轮提交的格子 | 依次 3、2、1 格 | 前 q 名与阈值的并集 |

### 代入图上的数

| 轮次 | 应用的规则 | 提交格子 | 剩余 |
|---|---|---|---:|
| 1 | 前 2 名，再并入所有 confidence $>0.95$ 的格子 | p0、p1、p2 | 3 |
| 2 | 剩余前 2 名：0.40 和 0.30 | p3、p4 | 1 |
| 3 | 最后一个：0.20 | p5 | 0；不再进行第 4 轮 |

如果 $R_k=\varnothing$，就没有前 q 名可选，循环已经停止。如果两个剩余格同为 0.99 且 $q_k=1$，固定代码没有第二道索引排序，本教程不声称 `torch.topk` 会返回哪个并列索引。图中的六个 confidence 各不相同，所以成员顺序没有歧义。实现可以提前于 `dllm_steps` 结束，这个参数不是全部模型前向次数。

### 接下来

第 4 步比较条件文本和无文字的两行分数，再把同一次提交决定应用到两个 CFG 分支。

配额、阈值和提前结束：`sglang_omni/models/llada2_uni/low_confidence_cfg.py:26,66-83,112-146`。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。

## 第 4 步 · 两行分数共享一次选择

> **一句话：** thinker CFG 合并条件文本和无文字的分数，再把引导后的预测和提交掩码复制给两个分支。

### 图上是什么

- 这是一个新的构造例。**CFG** 是用有文字行和无文字行引导一次选择的操作。第二行使用 `<uncondition>` 和相同的图像头部。手机和桌面都标明这是新例，也说明三格提交来自第 3 步的 R1。
- 在位置 p0，构造的条件分数为 $C=3$，无文字分数为 $U=1$。scale $s=4$，不做 rescale，这个候选的引导分数为 $G=1+4(3-1)=9$。其他候选不画，所以这组算术不声称重新完成整次 `argmax`。
- 两个网格复用第 3 步第一轮提交的 p0、p1、p2。只有这三个位置变蓝，并从 `?·c` 变成 `c`。实现从条件分支取得 `active_ids` 和 `row_mask`，再从**引导后的行**计算 `predicted_ids`、`confidence` 和 `keep`，把这些预测和 keep 掩码复制给每个第二分支。confidence 不是直接来自条件行。
- 末相保留两行输入、引导算式和相同的三格提交。蓝色只表示已提交格，引导分数不是另一种蓝色对象。图中也标明默认 scale 1 不产生第二行。

### 公式

图中候选使用标量分数：

$$G=U+s(C-U)$$

实现对完整词表行 $\vec C$ 和 $\vec U$ 执行同样的操作：

$$\vec{\mathcal G}=\vec U+s(\vec C-\vec U),\qquad \vec{\mathcal R}=\vec{\mathcal G}\frac{\operatorname{std}(\vec C)}{\operatorname{std}(\vec{\mathcal G})+10^{-6}},\qquad \vec{\mathcal G}_{\mathrm{out}}=r\vec{\mathcal R}+(1-r)\vec{\mathcal G}$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $C,U$ | p0 的条件和无文字候选分数 | 3 和 1 | 构造输入 |
| $\vec C,\vec U$ | 完整的条件和无文字词表行 | 图外 | 模型前向 |
| $s$ | thinker 文本引导 scale | 4 | cookbook 例 |
| $G$ | 图中候选的引导分数 | 9 | $U+s(C-U)$ |
| $\vec{\mathcal G}$ | 完整的引导词表行 | 图外 | $\vec U+s(\vec C-\vec U)$ |
| $r$ | 可选 rescale 混合比例 | 本例为 0 | 构造设置 |
| $\vec{\mathcal R}$ | 标准差重缩放后的完整行 | 本例不求值 | `cfg_rescale` 公式 |
| $\vec{\mathcal G}_{\mathrm{out}}$ | 可选 rescale 后的最终引导行 | $r=0$ 时等于 $\vec{\mathcal G}$ | rescale 混合 |
| $G_{\mathrm{out}}$ | 图中候选的最终分数 | $r=0$ 时为 9 | $\vec{\mathcal G}_{\mathrm{out}}$ 中对应候选 |

标准差在完整词表行上计算，不是在图中的一个标量候选上计算。$r=0$ 时，$\vec{\mathcal G}_{\mathrm{out}}=\vec{\mathcal G}$，图中候选仍是 $G_{\mathrm{out}}=G=9$。

### 代入图上的数

| 计算 | 结果 |
|---|---|
| $C-U=3-1$ | 2 |
| $U+s(C-U)=1+4\times2$ | 9 |
| $r=0$ | 保留引导行，不计算 $\vec{\mathcal R}$ |
| 共同提交 | 两个网格都是 p0、p1、p2 |

### 源码背景 · 图外

preprocessor 只在 `cfg_scale>1` 时创建第二行。它用 mask token 在第二行左侧补齐到条件行长度，第二行更长则拒绝。两个分支共享一次 batched forward。这个 CFG 属于 thinker，不属于 image decoder；第 6 步单独说明第二个 decoder 的行为。

### 接下来

第 5 步去掉输出 ID 的图像词表 offset，还原语义网格。

CFG 构造与默认值：`sglang_omni/models/llada2_uni/components/preprocessor.py:52,73-95,504-522,712-728`。引导与同步提交：`sglang_omni/models/llada2_uni/low_confidence_cfg.py:60-76,84-108,113-145,162-239`。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。

## 第 5 步 · 输出 ID 变成放大后的 ID 格

> **一句话：** 减去图像 offset 还原两个 VQ 码，最近邻 2× 放大把这些 ID 复制进更大的网格。

### 图上是什么

- 这是由公开 stub decoder 测试构造的新例。**公开 stub** 是小型测试替身，不是真实模型。测试码为 `[1,2]`；图中的输出 ID 157,185 和 157,186 是加上图像 offset 得到的构造值，不是实测模型输出。
- 每份持续记录减去 `image_token_offset = 157184`：$157185-157184=1$，$157186-157184=2$。同两份记录再移进 1×2 码格。实现要求恰好有 $h\times w$ 个码，本例正好是 $1\times2=2$ 个。
- 最近邻放大把两个空间方向都翻倍。每个码变成一个值相同的 2×2 小块。因此，1×2 码格变成 2×4 **放大后的 ID 格**，按行展开为 `[1,1,2,2,1,1,2,2]`。公开 stub 测试直接断言了这个展开列表，并将八个整数记录为 `observed.ids`，它们仍是 ID。桌面另印展开列表；手机按网格顺序展示同样八个 ID，不再单独显示展开行。
- 默认请求使用同样的空间布局：32×32 码格变成 64×64 的放大 ID 格，共有 $64\times64=4096$ 个 ID 位置。本步只讲这一种空间网格变换。第 6 步单独介绍 SigVQ 的 ID 到特征映射，第 7 步跟随 sampler，第 8 步再讲输出尺寸 multiplier。固定的 2× 最近邻放大与那个 multiplier 不是同一个参数。
- 末相保留原始 ID、两条减法、还原后的码格、全部八个放大值和默认 ID 位置数。

### 公式

$$c_i=o_i-O,\qquad U_{2r,2c}=U_{2r+1,2c}=U_{2r,2c+1}=U_{2r+1,2c+1}=V_{r,c}$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $O$ | 图像词表 offset | 157,184 | `image_token_offset` |
| $o_i$ | 构造输出 ID | 157,185 或 157,186 | $O+1$ 或 $O+2$ |
| $c_i$ | 还原的 VQ 码 | 1 或 2 | 公开 stub fixture |
| $V$ | 1×2 码格 | `[[1,2]]` | 公开 stub fixture |
| $U$ | 最近邻放大后的 2×4 ID 格 | `[[1,1,2,2],[1,1,2,2]]` | 公开 stub 断言 |
| $r,c$ | 原网格的行和列索引 | $r=0$，$c=0$ 或 1 | 网格坐标 |

decoder 接受 0 到 16,383 的整数 VQ 码，并要求数量恰好为 $h\times w$。小于 offset 的值不会进入这个网格，大于 VQ 范围的值会被 decoder 拒绝。

### 代入图上的数

| 计算 | 结果 |
|---|---|
| $157185-157184$ | 1 |
| $157186-157184$ | 2 |
| $1\times2$ 个 ID | 数量恰好，没有缺码或多余码 |
| 1×2 网格，两个方向都放大 2 倍 | 2×4 网格，共八个值 |
| 默认 $32\times32$ 网格，两个方向都放大 2 倍 | $64\times64=4096$ 个 ID 位置 |

### 接下来

第 6 步介绍 SigVQ 的 ID 到特征映射，第 7 步再跟随另一个 sampler 更新连续 latent。

offset 移除与精确数量：`sglang_omni/models/llada2_uni/merge.py:23-58`。VQ 范围、reshape 和最近邻放大：`sglang_omni/models/llada2_uni/components/image_decoder.py:206-220,250-255,306-336`。公开 stub 管线：`tests/unit_test/llada2_uni/test_image_decoder.py:428-478`。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。

## 第 6 步 · SigVQ 把 ID 变成特征行

> **一句话：** 公开 stub 为测试重复每个 ID，真实 SigVQ 则通过 embedding 和 projector 为每个 ID 产生一行特征。

### 图上是什么

- 第 5 步的八个 ID 保持 2×4 顺序：`[1,1,2,2,1,1,2,2]`。**特征行**是描述一个位置的一串数。**公开 stub** 是小型测试替身，不是真实模型。图上也写明没有运行模型。
- 在 stub 相位，每份持续的 ID 记录变成重复的测试行。ID 1 变成 `[1…1]`，ID 2 变成 `[2…2]`。stub 把 ID 自身重复 16 次。这些重复值是 fixture 数据，不是真实模型特征。
- 在真实 SigVQ 相位，同一个映射写成 `ID → E(ID) → P(E(ID)) → f`。**E** 是找到 ID 向量的 embedding，**P** 是变换这个向量的 projector。输出 $f$ 为每个 ID 包含 4,096 个数，不是重复 ID。图上说明真实数值需要模型权重，因此不画具体值。
- 在消费者相位，八行特征进入 `positive_caption_features`，也就是 decoder model 的特征输入。图上由此接上了 ID 映射到 decoder 的交接。
- 末相保留 stub 行、真实映射、4,096 个数的行长和 decoder 消费者。末问问这些特征怎样引导 decoder 采样，把另一个机制留给下一步。

### 公式

$$f_i=P(E(u_i)),\qquad f_i\in\mathbb{R}^{4096}$$

公开测试替身使用另一套明确的 fixture：

$$f_i^{\mathrm{stub}}=[\underbrace{u_i,\ldots,u_i}_{16\text{ 个数}}]$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $u_i$ | 一个放大后的 ID | 1 或 2 | 第 5 步的公开 stub ID |
| $E$ | 找到 ID 向量的 embedding | 真实映射中的名字 | `prior_token_embedding` |
| $P$ | 变换这个向量的 projector | 真实映射中的名字 | `prior_projector` |
| $f_i$ | 这个 ID 的真实特征行 | 4,096 个数；不画具体数值 | `SigVQ(inner_dim=4096)` |
| $f_i^{\mathrm{stub}}$ | 测试替身行 | ID 重复 16 次 | 公开 stub 函数 |

### 代入图上的数

| 输入或输出 | 数量与含义 |
|---|---|
| `[1,1,2,2,1,1,2,2]` | 与第 5 步相同的 2×4 顺序，共八个输入 ID |
| `1→[1…1]`、`2→[2…2]` | stub 为每个 ID 重复 16 个值 |
| $f_i\in\mathbb{R}^{4096}$ | 真实 SigVQ 为每个 ID 产生 4,096 个数，不是重复 ID |
| 八行特征 | 交给 `positive_caption_features` 的特征行 |

### 不在本步深入展开

图上不编造真实特征值，也不运行模型。decoder sampler 属于第 7 步，VAE 解码属于第 8 步。decoder-turbo 和 decoder 自己的 CFG 计算不在本步展开。

### 接下来

第 7 步跟随另一个 sampler，看它怎样读取这些特征行并更新连续 latent。

SigVQ embedding 与 projection：`sglang_omni/models/llada2_uni/components/sigvq.py:33-44`。特征构造与 decoder 输入：`sglang_omni/models/llada2_uni/components/image_decoder.py:206-220,323-367`。公开 stub fixture：`tests/unit_test/llada2_uni/test_image_decoder.py:428-478`。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。

## 第 7 步 · sampler 更新工作数值

> **一句话：** normal sampler 根据特征引导的预测，在相邻时间点之间各更新一次工作数值。

### 图上是什么

- 这是一个构造例。每个 $z$ 用一个数代表所有待更新的数，实现把这些工作数值称为 **latents**。**sampler** 是反复更新 $z$ 的循环。图上写明没有运行模型。
- 原始时间 $r$ 为 $0$、$1/2$ 和 $1$。图中的映射 $t=r/(r+6-6r)$ 把它们变成映射后的时间 $0$、$1/7$ 和 $1$。因此两个间隔长度不同，分别是 $1/7$ 和 $6/7$。
- model 卡保留第 6 步的八行特征。每次调用时，这些特征行、当前 $z$ 和当前 $t$ 一起进入 decoder model。输出的 $v$ 表示每个时间单位预计改变多少。构造 model 两次都返回 $v=7$，这不是实测模型输出。
- 持续字段按顺序变化。先看到 $v_0$ 从 `?` 变成 7，再看到 $z_1$ 变成 $0+(1/7)\times7=1$。随后 $v_1$ 变成 7，$z_2$ 变成 $1+(6/7)\times7=7$。最后的 point 2 标明原始时间 1、$t_2=1$ 和 $z_2=7$。
- 默认卡计算 $50-1=49$ 次更新。每两个相邻时间点产生一次 Euler 更新：图中先减再乘的规则就是 Euler 更新。末相保留两次 model call、两条计算、最后的时间点和默认次数，再问什么把 $z_2$ 变成像素。

### 公式

$$t=\frac{r}{r+6-6r},\qquad z_{k+1}=z_k+(t_{k+1}-t_k)v_k$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $r$ | 映射前的原始时间 | 0、$1/2$、1 | 构造的三点网格 |
| $t$ | sampler 和 model 使用的映射后时间 | 0、$1/7$、1 | $r/(r+6-6r)$ |
| $k$ | 从 0 开始的更新编号 | 0，然后是 1 | 两对相邻时间点 |
| $z_k$ | 第 $k$ 次更新前的工作数值 | $z_0=0$、$z_1=1$、$z_2=7$ | 构造初值，随后取上一次更新结果 |
| $v_k$ | 每个时间单位预计改变多少 | 两次都是 7 | 构造的 decoder model 输出 |
| $t_{k+1}-t_k$ | 当前间隔的长度 | $1/7$，然后是 $6/7$ | 相邻的映射后时间 |

### 代入图上的数

| 时间点或更新 | 代入 | 结果 |
|---|---|---:|
| point 0 | 原始 $r=0$ 映射为 $0/(0+6-0)$ | $t_0=0$、$z_0=0$ |
| point 1 | 原始 $r=1/2$ 映射为 $(1/2)/(1/2+6-3)$ | $t_1=1/7$ |
| model call 1 | 特征、$z_0=0$ 和 $t_0=0$ 进入构造 model | $v_0=7$ |
| 第 1 次更新 | $z_1=0+(1/7-0)\times7$ | 1 |
| model call 2 | 特征、$z_1=1$ 和 $t_1=1/7$ 进入构造 model | $v_1=7$ |
| 第 2 次更新 | $z_2=1+(1-1/7)\times7=1+(6/7)\times7$ | 7 |
| 默认路径 | 50 个时间点有 $50-1$ 个相邻间隔 | 49 次更新 |

normal decoding 至少需要两个时间点。两个时间点产生一个间隔和一次 model call；只有一个时间点会被拒绝。公开的 sampler 调用次数测试检查了两点例。

### 源码背景 · 图外

实现从随机噪声得到 `initial_latents`，并把特征行用作 `positive_caption_features`。它还创建全零的负向特征。normal 模式使用 decoder CFG scale 1 和范数上限，再返回 velocity。时间映射里的两个系数 `6` 由固定实现给定，本步不展开它们的设计理由。这些完整张量操作、随机值和 16 通道形状不放进这张标量图。图中的 $v=7$ 和 $z$ 都是构造算术，不是模型或 sampler 的实际输出。

### 不在本步深入展开

decoder-turbo 使用另一种 sampler，并在每次迭代加入新噪声。它的公式、normal decoder 的完整 CFG 计算和 solver 的误差阈值不在本步展开。第 8 步讲 VAE 解码。

### 接下来

第 8 步先对 sampler 的最终输出做缩放和平移，再跟随 VAE 产生像素和请求的图片尺寸。

normal 时间映射与 Euler sampling：`sglang_omni/models/llada2_uni/components/transport.py:25-54`。特征引导的 velocity model 与 sampler 交接：`sglang_omni/models/llada2_uni/components/image_decoder.py:35-111,323-367`。默认 50 个时间点：`sglang_omni/models/llada2_uni/components/image_decoder.py:113-158`；`docs/cookbook/llada2_uni.md`。公开调用次数与校验测试：`tests/unit_test/llada2_uni/test_image_decoder.py:399-428`。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。

## 第 8 步 · VAE 返回图片

> **一句话：** VAE 解码经过缩放和平移的 sampler 输出，随后管线把通道值变成图片字节。

### 图上是什么

- 第 7 步的构造值 $z_2=7$ 留在图上。**VAE** 是把这些工作数值变成图像通道的图片解码器。**像素**是一个彩色点。本步使用公开 stub VAE，没有运行真实模型。caption 把**调用方**解释为请求图片的代码。
- 公开 stub 把缩放系数设为 $s=2$，平移量设为 $b=3$。第一张卡计算 VAE 输入 $\ell=7/2+3=6.5$。这个代入延续第 7 步的构造标量例，公开测试没有断言这个标量。
- decode 卡把第二个构造 VAE 输入 99 标为探测 B，放在探测 A 的 6.5 旁。两个探测都产生同样三个颜色值 $a=[-2,0,2]$，演示公开 stub 的固定输出规则。真实 VAE 的输出取决于输入和权重。
- **clamp** 把超出区间的值替换成最近的边界值。下一张卡计算 $q=\operatorname{clamp}((a+1)/2,0,1)$，并显示边界映射 $-0.5\to0$ 和 $1.5\to1$。最终三元组是 $[0,0.5,1]$，中间值保持 0.5。
- 像素卡点出小例图的像素 $(0,0)$。像素是一个彩色点，每个颜色字节都是 0 到 255 的整数。图中的中间通道给出 $0.5\times255=127.5$，转换成字节 127。最终三元组是 $(0,127,255)$，桌面还画出实际颜色块。这个值和 32×16 的小例图片尺寸都与公开测试断言一致。
- 尺寸卡使用 $W=w\times16\times m$ 和 $H=h\times16\times m$。字面量 16 是每个语义网格格点沿一根轴的基础像素数。默认 $m=2$ 时，$16\times2=32$ 与第 1 步的 32 像素格子边长一致。先出现小例尺寸：$h=1,w=2,m=1$ 得到 32×16 像素；再出现默认尺寸：$h=w=32,m=2$ 得到 1024×1024 像素。收尾行把图片交给调用方。

### 公式

$$\ell=\frac{z_2}{s}+b,\qquad q_i=\operatorname{clamp}\left(\frac{a_i+1}{2},0,1\right),\qquad c_i=\left\lfloor255q_i\right\rfloor$$
$$W=w\times16\times m,\qquad H=h\times16\times m$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $z_2$ | 最后的构造 sampler 值 | 7 | 第 7 步 |
| $s,b$ | VAE 缩放系数和平移量 | 2 和 3 | 公开 stub 配置 |
| $\ell$ | 缩放和平移后的 VAE 输入 | 6.5 | $7/2+3$ |
| $a_i$ | stub VAE 的原始通道 $i$ | $-2,0,2$ | 公开 stub `vae_decode` |
| $q_i$ | 归一化并截断后的通道 | $0,0.5,1$ | $(a_i+1)/2$ |
| $c_i$ | 8-bit 颜色字节 | $0,127,255$ | $\lfloor255q_i\rfloor$，与公开断言一致 |
| $h,w$ | 语义网格的高和宽 | 小例为 1 和 2；默认为 32 和 32 | 第 5 步与 decoder |
| 16 | 每个语义网格格点沿一根轴的基础像素数 | $16\times2=32$ 与第 1 步默认格子边长一致 | decoder 尺寸规则 |
| $m$ | 输出分辨率倍数 | 小例为 1；默认为 2 | 公开 stub 与 decoder 默认值 |
| $W,H$ | 图片的宽和高，单位是像素 | 小例为 32 和 16；默认为 1,024 和 1,024 | 尺寸规则 |

### 代入图上的数

| 操作 | 代入 | 结果 |
|---|---|---:|
| 缩放和平移 | $\ell=7/2+3$ | 6.5 |
| stub 输入无关 | 探测 A 为 6.5；构造探测 B 为 99 | 都得到 $[-2,0,2]$ |
| 归一化并截断红色 | $\operatorname{clamp}((-2+1)/2,0,1)=\operatorname{clamp}(-0.5,0,1)$ | 0 |
| 归一化并截断绿色 | $\operatorname{clamp}((0+1)/2,0,1)$ | 0.5 |
| 归一化并截断蓝色 | $\operatorname{clamp}((2+1)/2,0,1)=\operatorname{clamp}(1.5,0,1)$ | 1 |
| 转成字节 | $\lfloor255\times(0,0.5,1)\rfloor$ | $(0,127,255)$ |
| 小例宽度 | $W=2\times16\times1$ | 32 px |
| 小例高度 | $H=1\times16\times1$ | 16 px |
| 默认宽和高 | $W=H=32\times16\times2$ | 各 1,024 px |

**图外推导：**截断前的完整三元组是 $[-0.5,0.5,1.5]$。图上只显示两侧映射和最终三元组。

clamp 也规定了边界：归一化后小于 0 的值变成 0，大于 1 的值变成 1。图中的 $-0.5$ 和 $1.5$ 分别经过两个边界。公开测试断言 $(0,127,255)$。中间通道的 $0.5\times255=127.5$ 截断为 127，不是四舍五入到 128。

### 实现边界 · 图外

公开测试使用固定 seed 的噪声和返回全 1 的 model，所以它的完整张量 VAE 输入与这条标量 $z_2$ 链不同。本步复用 stub 的缩放、平移和固定原始通道，展示后续操作。公开断言覆盖小例图片尺寸和像素三元组，不断言构造的 6.5 代入。

真实 VAE 加载权重并解码完整的 VAE 输入张量。本步不展开这些权重、VAE 架构、PNG 编码或 serial offload，也没有运行公开 Python 测试、模型或 GPU。

### 接下来

第 40 章把本章的单图 decoder 用作 interleaved variant 的一个 stage。它的第 1 步回答图上的新问题：这些工作开始前，adapter 把 $3F+2$ 的准入估算与 dispatch 容量比较。后续步骤再跟随两个完成的帧，不重讲本章的掩码填充或 decoder sampling。

VAE 缩放、平移、通道转换与返回：`sglang_omni/models/llada2_uni/components/image_decoder.py:321-322,360-377`。公开 stub 数值与图片断言，只读未跑：`tests/unit_test/llada2_uni/test_image_decoder.py:428-478`。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。
