## 第 1 步 · 较小的 patch 上限生效

> **一句话：** 请求和文本规则各给一个上限，生成时取较小的那个。

### 图上是什么

- 开场先看文本上限挡住什么：$T=682$ 时，请求 5,000 个 patch 会被截到 4,102 个，多出的 898 个 patch 不会用于生成本例。这里只比较 patch 数量。
- **acoustic patch** 是一步模型写下的一捆数字，声音解码器随后把这些数字变成声音。它不是一个文本 token、一个 PCM 采样，也不是固定的毫秒数。
- $T$ 只计算**目标文本**的 tokenizer token 数。请求的 `max_new_tokens` 上限默认是 4,096 个 patch，文本规则给出的上限是 $6T+10$。
- 每张卡是一条公开例子，分三个状态变化：先出现 $T$ 和请求，再算出 $6T+10$，最后出现选中的预算。蓝框和带说明的色块只在计算这一行时出现，最后一个预算出现后一起消失。$T=681$ 和 $T=682$ 使用默认请求时，预算都为 4,096；$T=682$ 且显式请求 5,000 时，文本上限 4,102 才能生效。
- 末相保留四行完整计算和同一个 `min` 规则，再问哪些模型版本把这些 patch 解码成声音。

### 公式 + 符号表

$$C=\min(R,6T+10)$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $T$ | 目标文本的 tokenizer token 数 | 681 或 682 | 公开例子 的直接输入 |
| $R$ | 请求的 `max_new_tokens` | 默认 4,096，显式 5,000 或 512 | 公开请求 fixture |
| $6T+10$ | 文本规则给出的 patch 上限 | 4,096 或 4,102 | `MAX_AUDIO_TEXT_RATIO` 和 `MAX_AUDIO_TEXT_SLACK` |
| $C$ | 实际 acoustic patch 上限 | 4,096、4,096、4,102、512 | 两个上限中较小的值 |

### 代入图上的数

| $T$ | 请求 $R$ | 文本上限 $6T+10$ | 选中的预算 $C$ |
|---:|---:|---:|---:|
| 681 | 默认 4,096 | $6\times681+10=4,096$ | 4,096 |
| 682 | 默认 4,096 | $6\times682+10=4,102$ | 4,096 |
| 682 | 5,000 | $6\times682+10=4,102$ | 4,102 |
| 682 | 512 | $6\times682+10=4,102$ | 512 |

### 图外来源边界

实现把声音解码器命名为 **AudioVAE**。公开测试先构造 `CreateSpeechRequest(input="Hello", max_new_tokens=requested_patches)`，再把 681 或 682 直接传给 `cap_generation_length`。这两个整数不是 `"Hello"` 的 token 化长度。另一条例子会拒绝 `target_token_count=0`，本章不展开这个校验分支。

### 接下来

第 2 步比较文档中的三个模型版本，并展示它们共用的 `preprocessing → tts_engine` 发声路线。

预算和 target token 计数出处：`sglang_omni/models/voxcpm_common/engine_io.py:45-46,403-412,505-513`；`tests/unit_test/voxcpm/test_pipeline.py:374-390`；`docs/cookbook/voxcpm.md:63-70`。patch 形状和生成出处：`sglang_omni/models/voxcpm_common/core.py:1201-1205,1471-1505,1581-1618`。AudioVAE 名字见 `sglang_omni/models/voxcpm_common/audio_vae.py:682,792`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 2 步 · 三个版本，相同的两阶段布局

> **一句话：** 两个 pipeline config 给三个 model path 生成相同的两阶段布局，各自引擎生成 patch 并解码成声音。

### 图上是什么

- 三张卡分别写出 VoxCPM 1.0、1.5、2.0 和它们的 model path。**model path** 指向保存下来的模型文件。随后出现的 **config** 是选择阶段布局的记录。1.0 和 1.5 都用 `VoxCPMPipelineConfig`，2.0 用 `VoxCPM2PipelineConfig`。
- 三个 config 随后都指向相同的双框布局：`preprocessing → tts_engine`。这里说的是相同的路线形状，不是三个模型共用一套正在运行的阶段实例。桌面脚注说明，每个模型各自生成阶段列表。阶段名下方的大白话说明，preprocessing 准备请求状态，引擎负责生成和解码。
- 请求状态里有目标文本、`request = 5,000`，以及可选的示例录音。这条边上还没有 acoustic patch。这里仍是请求值 5,000，不是截断后的值。
- `tts_engine` 内的上方是公开例子的直接输入 $T=682$ 和第 1 步的 4,102 上限，下方是 patch 的生产者。桌面显示 `模型步 → patch` 和 `p1`、`p2` 两个图标，手机改用一行 `模型步 → p1 · p2 · …`。两种布局里的 `p1`、`p2` 都代表生成的前两捆数字，不是文本 token 或 PCM 采样。4,102 是上限，不保证实际一定生成这么多个 patch。
- 最后一组机制变化把两行解码器都留在 `tts_engine` 内：1.0 和 1.5 使用 `AudioVAE`，2.0 使用 `AudioVAEV2`。阶段标题随后变成 `tts_engine → 声音`。两个解码器都不是第三个 pipeline 阶段。
- 末相保留三个模型身份、两个 config、两阶段布局、请求状态、patch 和解码输出，再问示例录音会怎样改变这种布局。

### 公式 + 符号表

$$C=\min(R,6T+10)$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $T$ | 公开例子中的目标文本 token 数 | 682 | 第 1 步带来的直接输入 |
| $R$ | 请求状态中的 `max_new_tokens` | 5,000 | 第 1 步的公开例子 |
| $C$ | 引擎应用上限后允许生成的 acoustic patch 最大数量 | 4,102 | $R$ 和 $6T+10$ 中较小的值 |

### 代入图上的数

| 输入 | 计算 | 结果 |
|---|---|---|
| $T=682$，$R=5,000$ | $6T+10=6\times682+10=4,102$ | $C=\min(5,000,4,102)=4,102$ |

直接输入 $T$ 和请求值都能在本步看到。文本上限的算式来自第 1 步，这里只用它核对图上标出的 cap。

### 路线边界

每个 config 类都调用 `default_stages(variant)`。每次调用都返回一张新的阶段列表，里面有 `preprocessing`，它的 `next="tts_engine"`，以及终止阶段 `tts_engine`；模型并不共用正在运行的阶段实例。实现把请求字段叫作 `max_new_tokens`，把示例录音叫作 `ref_audio`。preprocessing 保存 `VoxCPMState`。引擎重建这份状态，构造 prompt 并在生成前应用 cap。本步不展开输出采样率、参考音频条件模式、解码器历史或流式解码日程。

### 接下来

第 3 步跟随参考音频和 `ref_text`，看 VoxCPM2 的 reference-only 与 continuation 两种模式。

model path 身份：`examples/configs/voxcpm1.yaml:1-2`；`examples/configs/voxcpm.yaml:1-2`；`examples/configs/voxcpm2.yaml:1-2`。config 选择：`sglang_omni/models/voxcpm/config.py:14-25`；`sglang_omni/models/voxcpm2/config.py:14-24`。相同布局：`sglang_omni/models/voxcpm_common/pipeline.py:16-33`；`tests/unit_test/voxcpm/test_pipeline.py:84-109`。状态和引擎请求路径：`sglang_omni/models/voxcpm_common/stages.py:16-51`；`sglang_omni/models/voxcpm_common/engine_io.py:403-412,431-554`。解码器选择：`sglang_omni/models/voxcpm_common/engine_builder.py:232-257`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 3 步 · `ref_text` 选择参考模式

> **一句话：** 对 VoxCPM2，`None` 选择独立参考，任何字符串都选择 continuation。

### 图上是什么

- 这是两个独立请求组成的构造例。它们都用录音 R，内容是 `A red door.`，目标文本都是 `It opens now.`。请求 A 设置 `ref_text=None`，请求 B 设置 `ref_text="A red door.␣"`。可见的 `␣` 是 B 的 transcript 里实际输入的尾随空格。
- preprocessing 给 A 保存 `独立参考（isolated）`，给 B 保存 `continuation`。卡片下方的规则写得很清楚：`None → isolated`；任何字符串，包括 `""` 或空格，都选择 continuation。
- `tts_engine` 内的 VAE encode 把同一段录音变成 A 的**独立 patch** 和 B 的**上下文 patch**。两个名字区分它们的用途和对齐方式，不表示两份编码里的 latent 数值相同。音频解码和 VAE encode 都不在 preprocessing 里做。
- A 的 prompt 把独立 patch 放在目标文本 `It opens now.` 旁边。B 的 prompt 是 `[ref_text + 目标] + [上下文 patch]`，合并后的字符串是 `A red door.␣It opens now.`。构造器不会自行补分隔符，图里的空格来自 B 的 `ref_text`，它按原样接到目标文本前。
- 两个分支随后各自得到第一个生成的 patch：`generated = [g1_A]` 和 `generated = [g1_B]`。这些是构造的身份标记，不是真实模型输出。
- 末相保留两个请求、模式、编码用途、prompt 和生成的 patch，再问 `g1` 怎样进入下一次模型计算。桌面和手机都标明这是未实际运行的构造例，也说明双参考模式和解码历史没有画出来。

### 公式 + 符号表

$$M(r)=\begin{cases}\text{isolated}, & r=\mathrm{None},\\\text{continuation}, & r\in\mathcal{S}.\end{cases}$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $r$ | 请求的 `ref_text` | `None` 或 `A red door.␣` | 构造请求 A 和 B |
| $\mathcal{S}$ | 所有字符串，包括空字符串和只含空格的字符串 | `""`、空格和非空文本 | 固定的 `reference_text is not None` 判断 |
| $M(r)$ | 保存的 VoxCPM2 参考模式 | `isolated` 或 `continuation` | preprocessing 的模式选择规则 |

### 代入图上的例子

| 请求 | $r$ | $M(r)$ | 图上的 prompt |
|---|---|---|---|
| A | `None` | `isolated` | 独立 patch + `It opens now.` |
| B | `A red door.␣` | `continuation` | `A red door.␣It opens now.` + 上下文 patch |

### 实现边界 · 图外说明

`build_voxcpm_state` 在 preprocessing 选择模式。引擎里的 `encode_reference` 把音频解码成单声道采样，重采样到 VAE 输入采样率，再调用 `vae.encode`。isolated 模式在右侧补齐，continuation 在左侧补齐。真实 prompt 使用参考标记、音频开始标记和对齐的特征行，本步简化为独立 patch 和上下文 patch。本步不展开双重 `ref_continuation`、初始 decoder context 或 V2 的 `zero_context` 流式策略。VoxCPM 1.0 和 1.5 只要有参考音频就选择 continuation，所以 isolated 规则只属于 VoxCPM2。

### 接下来

第 4 步另起一个构造请求 C，跟随它生成的 latent patch，看它怎样进入下一次模型计算。

模式选择：`sglang_omni/models/voxcpm_common/request_builders.py:21-86`；`tests/unit_test/voxcpm/test_pipeline.py:231-254,320-371`。引擎编码和 prompt 构造：`sglang_omni/models/voxcpm_common/engine_io.py:192-295,298-384,443-554`；`tests/unit_test/voxcpm/test_runtime.py:597-702`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 4 步 · 生成的 latent 进入下一次计算

> **一句话：** 下一次计算以两种形式复用同一个 patch，保存的 patch 不会再编码。

### 图上是什么

- 这是**新的构造请求 C**，与第 3 步的 A、B 分开。数值都来自公开测试，图上也注明没有运行模型。第一个 patch `g1` 有 2 行 2 列，四格都是 9。
- 生产规则和测试赋值分成两句话。图上的规则是 `F = encode(g) · feedback = 保存的数字行`：patch 生成可复用的 **feedback** $F$，也就是留给后续计算的数字行。旁边的测试值独立指定为 `F = [1, 2, 3, 4]`。图上没有把全 9 的 `g1` 和这份 $F$ 当成实测的编码输入和输出。
- 请求 C 的保存行随后同时有两份记录：`patch = g1` 和 `feedback F = [1, 2, 3, 4]`。
- 第 2 次计算把保存的 feedback 交给**模型部分 1**。输入正好是 `[1, 2, 3, 4]`。图上的测试说明写着，这一部分原样返回输入，不重新编码。
- 第二张面板明确标为 **VoxCPM2 TEST**。部分 2 的输入是 `F + 3 × F = [4, 8, 12, 16]`。一直显示的脚注说明，生产 V2 的融合由学习得到，不是固定 4 倍。
- 保存的 patch 还有第二种用途。桌面显示 `保存的 patch g1 → 下一个 patch 的输入 → g2`；两种语言的手机都缩短为 `g1 → 下一个 patch 的输入 → g2`。两种布局里的 `g2` 都只是新的构造身份，不是模型算出的数值。
- 末相保留 patch、独立的 feedback 赋值、保存行、两个模型部分的输入和下一个 patch 的路径，再问这个循环何时可以停止。

### 公式 + 符号表

$$F=E(g),\qquad B=F,\qquad R_{\mathrm{test}}=F+3F=4F,\qquad C_2=g_1$$

第一个等式是生产规则，不表示图上全 9 的 patch 会算出图上的 $F$。测试分别独立赋值：$g_1$ 全为 9，$F:=[1,2,3,4]$。

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $g_1$ | 第一个生成的 patch | $2\times2$，四格都是 9 | 为构造请求 C 独立指定的公开测试值 |
| $E$ | 生产 feedback 编码器 | 只写规则，不声称数值结果 | 生产 feedback 规则 |
| $F$ | 保存的 feedback 行 | 独立指定的 $[1,2,3,4]$ | 公开 decode 测试 |
| $B$ | 测试替身中的模型部分 1 输入 | $[1,2,3,4]$ | 保存的 $F$，不重新编码 |
| $R_{\mathrm{test}}$ | VoxCPM2 测试部分 2 输入 | $[4,8,12,16]$ | 测试融合权重 $I$ 和 $3I$ |
| $C_2$ | 用于生成下一个 patch 的输入 | $g_1$ | 保存的 patch |

### 代入图上的数

| 记录 | 计算 | 结果 |
|---|---|---|
| 独立的 patch 赋值 | $2\times2$ 格，全部设为 9 | $\begin{bmatrix}9&9\\9&9\end{bmatrix}$ |
| 独立的 feedback 赋值 | $F:=[1,2,3,4]$ | 不是用 9 算出的 |
| 模型部分 1 输入 | $B=F$ | $[1,2,3,4]$ |
| VoxCPM2 测试部分 2 输入 | $F+3F=[1,2,3,4]+[3,6,9,12]$ | $[4,8,12,16]$ |
| 下一个 patch 的输入 | $C_2=g_1$ | 同一个全 9 patch |

### 实现边界 · 图外说明

图上的模型部分 1 是 `base_lm`，部分 2 是 `residual_lm`。`run_diffusion` 先运行 `feat_encoder`，再运行 `enc_to_lm_proj`，得到 feedback；`VoxCPMRequestStatePool.update` 把 latent 和 feedback 写入该请求的行。decode 时，`forward_backbone` 读取 `state_pool.feedback` 和 `state_pool.latents`，不再调用特征编码器。`generate_batch` 还把保存的 latent 用作下一次扩散条件。

公开测试分别指定全 9 latent 和 feedback。base 测试替身原样返回 feedback，encoder 测试替身拒绝再次编码，V2 融合权重是单位矩阵和三倍单位矩阵。V1 用加法得到 residual 输入；同一个测试替身在 V1 下会得到 $2F=[2,4,6,8]$。生产 V2 改用学习得到的 `fusion_concat_proj`，所以测试里的 4 倍不是整个模型都固定的规则。本步不展开 V1 的融合方式、解码器 VAE 历史、停止判断或 PCM 交付。

### 接下来

第 5 步离开请求 C，使用公开测试行 D、E0、F，再用构造行 E2／E3 和反事实 D′，分开模型停止门和硬生成上限。

feedback 的产生和下一次复用：`sglang_omni/models/voxcpm_common/core.py:1368-1430,1471-1505,1545,1581-1612`。保存行的读写：`sglang_omni/models/voxcpm_common/state_pool.py:140-171`。精确的 latent、feedback、恒等 base 和 V2 融合测试替身：`tests/unit_test/voxcpm/test_model_core.py:163-215`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 5 步 · 模型停止门和硬上限

> **一句话：** 模型请求停止时要先超过最少 patch 数，硬上限则不看模型的 stop flag。

### 图上是什么

- 本步离开请求 C。**D、E0、F** 来自公开 advance-step 测试。**E2、E3** 明标为 E 的构造续例，**D′** 明标为反事实。图上注明没有运行模型。$i$ 是新 patch 的编号，`step_count = i + 1` 把新 patch 也算进数量。
- **模型停止门**是 `stop_flag = 1 and i > min_len`。**stop flag** 是模型发出的结束请求；`min_len` 是 patch 编号必须超过的数，等于它还不算通过。**硬上限**是 `step_count ≥ max_new_tokens`，不看 stop flag。
- D 的 `stop_flag = 1`、`min_len = 0`、`max_new_tokens = 10`。在 $i=1$ 时，模型门算出 $1>0$ 为真，硬上限算出 $2≥10$ 为假，所以结果是 `STOP · id 2`。
- E0 的 stop flag 也是 1，但 `min_len = 2`。在 $i=0$ 时，$0>2$ 为假，$1≥10$ 也为假，所以结果是 `CONTINUE · id 101`。
- E2 是构造续例里的相等边界：$2>2$ 为假，$3≥10$ 为假，所以 E 继续。E3 则算出 $3>2$ 为真、$4≥10$ 为假，模型门单独产生 `STOP · id 2`。
- F 的 stop flag 是 0，`max_new_tokens = 1`。模型门一栏写 `flag=0 ✗`，而 $0>0$ 本身也为假。硬上限 $1≥1$ 为真，所以 F 用 ID 2 停止。
- 反事实 D′ 只把 D 的 `max_new_tokens` 从 10 改成 2。此时 $1>0$ 为真，$2≥2$ 也为真，但结果仍是 `ONE STOP · id 2`，不是两次停止事件。
- 两种布局都展示消费者。桌面写 `runner → schedule_batch.output_ids`，手机缩写为 `runner → output_ids`。ID 101 让生成继续，ID 2 是配置好的 stop token，会结束请求。手机把双真结果写成 `one 2`，使用同一映射。
- 完整桌面表格最后问解码器在 patch 之间记住什么。中文手机保留与桌面相同的问题，只有英文手机才缩短问题。padding-row 分支标明未展开。

### 公式 + 符号表

$$G=(f=1)\land(i>m),\qquad H=(i+1)\geq N,\qquad T=\begin{cases}2,&G\lor H,\\101,&\text{otherwise}.\end{cases}$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $i$ | 新 patch 的零基编号 | 0、1、2 或 3 | 公开行和明标的构造行 |
| $f$ | 模型的 stop flag | 0 或 1 | 公开测试输入；D′ 只改变 D 的上限 |
| $m$ | `min_len` | 0 或 2 | 公开测试配置 |
| $N$ | `max_new_tokens` | 1、2 或 10 | 公开测试配置和 D′ 反事实 |
| $G$ | 模型停止门的结果 | D、E3、D′ 为真 | $(f=1)\land(i>m)$ |
| $H$ | 硬上限的结果 | F、D′ 为真 | $(i+1)\geq N$ |
| $T$ | 下一 token ID | 停止 2 或继续 101 | 公开测试输出；构造行使用同一规则 |

### 代入图上的数

| 行 | 模型停止门 $G$ | 硬上限 $H$ | 下一 token |
|---|---|---|---|
| D | $1>0$ 为真且 flag 为 1 | $2≥10$ 为假 | 停止 2 |
| E0 | $0>2$ 为假 | $1≥10$ 为假 | 继续 101 |
| E2 · 构造 | $2>2$ 为假 | $3≥10$ 为假 | 继续 101 |
| E3 · 构造 | $3>2$ 为真且 flag 为 1 | $4≥10$ 为假 | 停止 2 |
| F | flag 0 阻止模型门 | $1≥1$ 为真 | 停止 2 |
| D′ · 反事实 | $1>0$ 为真且 flag 为 1 | $2≥2$ 为真 | 一次停止 2 |

### 实现边界 · 图外说明

公开测试把 D 映射到已经走过 1 步的 pool row 2，把 E0 映射到尚未走步的 pool row 0，把 F 映射到尚未走步的 pool row 1。它期望 token ID 为 `[2,101,2,0]`，模型停止标记为 `[true,false,false,false]`，硬上限标记为 `[false,false,true,false]`。第四项是 padding row，本步不展开它的强制停止分支。

eager runner 分别计算 `can_stop` 和 `reached_limit`，再组成 `(raw_stop & can_stop) | reached_limit`。graph 路径的 state pool 在 `stop_decisions` 中使用相同两个表达式。两条路径都在任一条件成立时选择 stop token。runner 把选出的 ID 写入 `schedule_batch.output_ids`；`engine_io` 把 tokenizer 的 EOS ID（缺省回退为 2）放进 `SamplingParams.stop_token_ids`。ID 101 不会作为普通 embedding 输入反馈给模型。只有原始 stop flag 还不够，$i≤min_len$ 时仍不能靠模型门停止。E2、E3 和 D′ 是在构造输入上代入固定规则，不是额外的公开测试输出。公开 Python 测试只读未跑。

### 接下来

第 6 步跟随 patch 之间的解码器历史，分开 V1 的有界窗口和 V2 的 zero-context 策略。

停止条件和 token 选择：`sglang_omni/models/voxcpm_common/model_runner.py:642-669,717-766,980-1010`；`sglang_omni/models/voxcpm_common/state_pool.py:173-209`；`sglang_omni/models/voxcpm_common/engine_io.py:505-518`。公开 advance-step 输入和输出：`tests/unit_test/voxcpm/test_model_core.py:835-864`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。
