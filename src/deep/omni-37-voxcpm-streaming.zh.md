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

## 第 6 步 · V1 的窗口和 V2 的生成层历史

> **一句话：** V1 保留有界 patch 窗口，V2 跳过参考 VAE 预热，然后在每个因果层保存生成状态。

### 图上是什么

- 这是**构造的玩具解码器**，没有运行模型，也不是真实音频结果。每个 patch 只有一个数：参考 patch 是 $R=[10,20]$，生成 patch 是 $g=[1,2,3]$。玩具规则是把三个输入格相加，得到最新结果。两个保存格加上新 patch，正好有三个输入格。
- **V1** 从两个参考 patch 开始。$g_1=1$ 时，输入是 $[10,20,1]$，玩具结果是 31，保存 $[20,1]$。$g_2=2$ 时，输入是 $[20,1,2]$，结果是 23，保存 $[1,2]$。$g_3=3$ 时，输入是 $[1,2,3]$，结果是 6，保存 $[2,3]$。V1 的默认标签写着**两个旧 patch 加新 patch**。到 $g_3$ 时，窗口里已经没有参考 patch。
- **V2** 使用明标的玩具层，里面有两个历史格。面板写着 `解码历史从零开始`：即使 prompt 仍使用同一参考，V2 也跳过参考 VAE 预热。$g_1$ 时，玩具层读取 $[0,0,1]$，得到 1，保存 $[0,1]$。随后读取 $[0,1,2]$，得到 3，保存 $[1,2]$。最后读取 $[1,2,3]$，得到 6，保存 $[2,3]$。参考预热为零，不等于生成历史一直为空。
- 每一相只新增一行，之前的行保留。蓝框、色块和 `NEW`／`新` 标出新行。末相保留全部六行，不再高亮当前行。最后两个玩具结果都是 6，只因为本例最后的输入同为 $[1,2,3]$；这不比较真实 V1 和 V2 的声音。
- 桌面和手机展示相同的数值和状态变化。持续显示的说明把 zero-context 限定为参考 VAE 预热，保留 prompt 里的参考条件，并说明真实 V2 按层保存状态。最后的问题是 patch 逐个解码还是分组解码。

### 公式 + 符号表

$$A_n=H_{n-1}\mathbin{\Vert}[g_n],\qquad H_n=\operatorname{last}_2(A_n),\qquad y_n=\operatorname{sum}(A_n)$$
$$B_n=Z_{n-1}\mathbin{\Vert}[g_n],\qquad Z_n=\operatorname{last}_2(B_n),\qquad y'_n=\operatorname{sum}(B_n)$$
$$H_0=[10,20],\qquad Z_0=[0,0],\qquad g_n=n\quad(n=1,2,3)$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $H_{n-1}$ | V1 在第 $n$ 个 patch 前保存的两格 | 初始为 $[10,20]$ | 构造的 V1 历史 |
| $Z_{n-1}$ | 玩具 V2 层在第 $n$ 个 patch 前保存的两格 | 初始为 $[0,0]$ | 构造的零预热 |
| $g_n$ | 新生成的 patch | 依次为 $1,2,3$ | 构造输入 |
| $\Vert$ | 把新 patch 接在保存格后面 | 每行三个输入格 | 玩具布局 |
| $A_n,B_n$ | V1 和玩具 V2 在第 $n$ 个 patch 的输入 | 每行直接显示 | 保存格加 $g_n$ |
| $H_n,Z_n$ | 留给下一次的最后两格 | `save`／`存` 后的值 | 有界玩具历史 |
| $y_n,y'_n$ | 玩具结果，不是真实音频 | V1：$31,23,6$；V2：$1,3,6$ | 三个输入格之和 |

### 代入图上的数

| patch | V1 输入 $A_n$ | $y_n$ | 保存 $H_n$ |
|---|---|---:|---|
| $g_1=1$ | $[10,20,1]$ | $10+20+1=31$ | $[20,1]$ |
| $g_2=2$ | $[20,1,2]$ | $20+1+2=23$ | $[1,2]$ |
| $g_3=3$ | $[1,2,3]$ | $1+2+3=6$ | $[2,3]$ |

| patch | 玩具 V2 输入 $B_n$ | $y'_n$ | 保存 $Z_n$ |
|---|---|---:|---|
| $g_1=1$ | $[0,0,1]$ | $0+0+1=1$ | $[0,1]$ |
| $g_2=2$ | $[0,1,2]$ | $0+1+2=3$ | $[1,2]$ |
| $g_3=3$ | $[1,2,3]$ | $1+2+3=6$ | $[2,3]$ |

### 实现边界 · 图外说明

真实 V1 的默认 `streaming_prefix_len` 是三个 patch，默认 patch size 是两个 latent frame。因此保留历史是 $(3-1)\times2=4$ 个 latent frame，不是玩具里的两个数。每次解码接上一个新 patch，解码整个窗口，只保留新 patch 对应的声音。窗口最后保留的 frame 成为下一次的历史。

V2 的 `DEFAULT_V2_PREFIX_PATCHES = 4`，所以 request builder 最多准备三个初始 context patch（`prefix - 1`）。`zero_context` 策略会忽略这份初始 VAE context。因果层只读前面的值，不读后面的值。每个因果卷积或转置卷积先使用自己的零状态，再保存生成的中间状态供下一次调用。V2 并不像玩具层那样只用一个 raw-latent 队列。参考特征仍然进入 LM prompt；zero-context 只作用于 VAE 初始化。

独立的 `generated_latents` 记录在有界 VAE 窗口之外保存生成 patch。请求释放会清除解码器状态，本步把这部分生命周期和 CUDA arena 留给后面的释放步骤。公开测试覆盖有界窗口更新、零参考预热、生成历史复用、请求隔离和释放。图上的三格例子是为本步构造的，不是复制的测试结果。公开 Python 测试只读未跑。

### 接下来

第 7 步用公开的三 patch 解码测试，分开默认的逐 patch 日程和测试 override 的每三个 patch 解码，再核对流式输出与整段解码。

解码策略和更新：`sglang_omni/models/voxcpm_common/streaming_vae.py:85-146,218-281`；`sglang_omni/models/voxcpm_common/engine_builder.py:243-257`。参考 context 构造和默认前缀：`sglang_omni/models/voxcpm_common/engine_io.py:315-377,497-501`；`sglang_omni/models/voxcpm_common/payload_types.py:13-14`。默认 patch size：`sglang_omni/models/voxcpm_common/core.py:1201-1205`。公开历史测试：`tests/unit_test/voxcpm/test_runtime.py:828-850,853-979,1038-1106,1109-1131`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 7 步 · 默认解码、三个 patch 的 override 与整段输出

> **一句话：** 默认每个新 patch 都发出，测试 override 攒到三个或停止时解码，另一个公开测试核对分块拼接与整段解码。

### 图上是什么

- 图上使用**公开的 float32 测试值**，也就是小数测试值，不是 PCM16 音频采样，并注明没有运行模型。生产者仍然每步模型生成一个 patch。两个公开测试并排组成教学对照，没有一个公开测试运行这张完整的比较表。
- **默认路径**：`vae_decode_patch_count = 1`。$g_1$ 到 $g_4$ 分别立即发出 `[1]`、`[2]`、`[3]`、`[4]`。公开默认测试使用 `streaming_prefix_len = 4`，前三条消息证明解码历史长度不是播放缓冲。它的第四次调用没有 stop flag。
- **测试 override**：公开 fixture 直接设置 `runner.vae_decode_patch_count = 3`。$g_1$ 后待解码行是 `[1]`，$g_2$ 后是 `[1,2]`。图上的 `no emit` 由排空条件推出；测试只在第 3 次调用后读取第一条消息，没有分别断言前两次调用后的 outbox 为空。第 3 次发出 `[1,2,3]` 并清空待解码行。第 4 次带 stop，排空 `[4]`。测试精确断言两条消息的 float32 字节、保存的声音块 `[[1,2,3],[4]]`、保存的 latent `[1,2,3,4]`、`stop_step = 3` 和 `finish_kind = "stop"`。
- 蓝框和 `NEW`／`新` 每次揭示一行默认或 override 记录，旧行保留。override 不是生产默认，也不表示生产者一步生成三个 patch。脚注还说明，V1 分组调用仍按有界窗口逐 patch 解码。
- 下面的面板使用 `test_streaming_vae_chunks_match_full_causal_decode`。整段解码读取 `[1,2,3,4,5]`。流式先读 `[1,2]`，再读 `[3,4,5]`，然后拼接输出。图上两个结果都是 `[1,3,6,9,12]`。公开测试使用 `torch.testing.assert_close`，也就是带默认容差的数值接近检查。这只是全 1 权重 TinyDecoder 的小例子，不保证真实 PCM16 或波形始终相同。最后把 **PCM16** 解释为 16 位音频采样，把 **WAV** 解释为音频文件，再问这些块怎样变成这两种输出。

### 公式 + 符号表

$$D_{\mathrm{default}}=1,\qquad D_{\mathrm{override}}=3$$
$$\mathrm{flush}_n\iff |Q_n|\geq D\ \lor\ \mathrm{stopped}_n\ \lor\ \mathrm{atLimit}_n$$
$$y_0=x_0,\qquad y_1=x_0+x_1,\qquad y_n=x_{n-2}+x_{n-1}+x_n\quad(n=2,3,4)$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $D$ | `vae_decode_patch_count`，一次日程解码需要的 patch 数 | 默认 1；测试直接 override 为 3 | runner 默认值和公开 fixture 赋值 |
| $Q_n$ | 第 $n$ 次排空判断前的待解码 patch | 先 `[1]`，再 `[1,2]`；第 3、4 次后清空 | `pending_vae_latents` |
| $\mathrm{stopped}_n$ | 本次调用是否请求模型停止 | 仅 override 第 4 次为真 | 公开 stop 输入 |
| $\mathrm{atLimit}_n$ | 本次调用是否达到 `max_new_tokens` | 图上的 override 为假，由 stop 排空 | 排空规则 |
| $x_n$ | 另一个 TinyDecoder 测试中的一个 latent 输入值 | $1,2,3,4,5$ | 公开 `torch.arange(1,6)` |
| $y_n$ | 公开全 1 权重三抽头解码器的一个输出值 | $1,3,6,9,12$ | 当前值加前两个值，缺失的历史补零 |

### 代入图上的数

| 默认调用 | 流式输出 |
|---|---|
| $g_1$ | `[1]` |
| $g_2$ | `[2]` |
| $g_3$ | `[3]` |
| $g_4$ | `[4]` |

| override 调用 | 解码前 → 解码后待处理 | 流式输出 | 为什么解码 |
|---|---|---|---|
| $g_1$ | `[1] → [1]` | 由规则推出无输出 | $1<3$，没有 stop 或上限 |
| $g_2$ | `[1,2] → [1,2]` | 由规则推出无输出 | $2<3$，没有 stop 或上限 |
| $g_3$ | `[1,2,3] → []` | `[1,2,3]` | 待处理数达到 3 |
| $g_4$ | `[4] → []` | `[4]` | stop 排空不足三个的一组 |

| 位置 $n$ | 当前 $x_n$ | 前两个输入 | 输出 $y_n$ |
|---:|---:|---:|---:|
| 0 | 1 | 0, 0 | $1+0+0=1$ |
| 1 | 2 | 0, 1 | $2+0+1=3$ |
| 2 | 3 | 1, 2 | $3+1+2=6$ |
| 3 | 4 | 2, 3 | $4+2+3=9$ |
| 4 | 5 | 3, 4 | $5+3+4=12$ |

### 实现边界 · 图外说明

runner 读取 `SGLANG_VOXCPM_VAE_DECODE_EVERY`，默认是 `1`。三个 patch 的公开测试直接赋值 `3`，再调用 buffered collector。大于 1 会选择 buffered 路径，并禁用 CUDA async-graph 路径。分组解码成功后只清空 `pending_vae_latents`；独立的 `generated_latents` 列表仍保留每个生成 patch。stop 和达到长度上限都会排空不足一组的剩余 patch。图上展示 stop，不展开长度上限分支。

V1 的 `window` 策略把分组输入拆成 patch，逐个解码有界窗口，只保留每个 patch 的新声音。V2 的 `zero_context` 策略更新逐层生成状态。两种策略都不把 `streaming_prefix_len` 当成播放缓冲。整段输出面板是公开的全因果 TinyDecoder 检查，不是 result adapter 的离线整段裁剪路径。该 adapter、前缀裁剪、CUDA arena 对照和生产非流式默认值不在本步展开。cookbook 提醒增量解码可能改变波形。图上的 float32 payload 不是 PCM16 采样。公开 Python 测试只读未跑。

### 接下来

第 8 步跟随两个构造的调用方 R 和 W。R 接收没有 WAV 头的 raw PCM16 流，W 接收包含相同 PCM16 采样的 WAV 文件。最后问终端适配在 W 的 WAV 封装前清除什么。

日程选择与排空：`sglang_omni/models/voxcpm_common/model_runner.py:51-55,71-73,463-476,769-805,807-910`。默认立即发出测试：`tests/unit_test/voxcpm/test_runtime.py:1469-1500`。三个 patch 的 override 与 stop 排空：`tests/unit_test/voxcpm/test_runtime.py:1554-1615`。流式与整段核对：`tests/unit_test/voxcpm/test_runtime.py:1134-1146`；TinyDecoder 见 `tests/unit_test/voxcpm/test_runtime.py:817-825`。解码策略：`sglang_omni/models/voxcpm_common/streaming_vae.py:85-146,218-281`。波形和 PCM 边界：`docs/cookbook/voxcpm.md:50-54`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 8 步 · raw PCM 或 WAV 文件

> **一句话：** R 拼接不带文件头的 PCM16 块，W 在终端适配返回后把相同采样装进 WAV 文件。

### 图上是什么

- 这是**新的构造交付例**，不是第 7 步的 float32 测试。R 和 W 是两个独立的替代请求，使用相同三个 PCM16 采样 `[0,1,-1]`，都以模型停止结束。PCM16 把每个采样存成一个有符号 16 位整数。这条流是单声道、小端序，每个采样占两个字节，低字节在前。没有运行模型。
- **R，raw 流**：`stream=true` 且 `response_format=pcm`。第 1 相交付 C1，把采样 `[0,1]` 编成 `00 00 01 00`。第 2 相交付 C2，把采样 `[-1]` 编成 `FF FF`。按到达顺序拼接得到 `00 00 01 00 FF FF`，正好六个字节。raw 数据体没有 WAV 头。蓝框标出刚到达的块。
- **W，离线 WAV**：`stream=false` 且 `response_format=wav`。第 3 相显示 `result_adapter → finally: ? → Client.speech`，只留下适配清理这一个问题。第 4 相给相同六个 PCM 字节加上 44 字节 WAV 头，得到 50 字节文件。`RIFF` 和 `WAVE` 是文件标记，不是额外的声音采样。文件头后面的 PCM 字节不变。最后问 `finally` 在 W 的 WAV 封装前清除什么。
- 手机保留相同的请求身份、raw 块字节、适配问题和 44 + 6 = 50 字节 WAV 算式。两种布局先用蓝色标出输入记录，再高亮每个新块、适配链或 WAV 记录。图例把蓝色定义为本相新记录。

### 公式 + 符号表

$$\operatorname{pcm16}(s)=\text{采样 }s\text{ 的有符号 16 位小端字节对}$$
$$B_{\mathrm{raw}}=C_1\Vert C_2,\qquad B_{\mathrm{WAV}}=H_{44}\Vert B_{\mathrm{raw}}$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $s$ | 一个有符号 PCM16 采样 | $0,1,-1$ | 构造输入 |
| $C_1,C_2$ | 按到达顺序排列的两个 raw 块 | 先四字节，再两字节 | 构造交付日程 |
| $\Vert$ | 直接拼接字节，中间不插入另一个文件头 | C1 后接 C2 | cookbook 的 raw 流规则 |
| $B_{\mathrm{raw}}$ | raw 响应数据体 | 六字节 | 三个采样 × 每采样两字节 |
| $H_{44}$ | WAV 元数据头 | 44 字节 | `wav_from_pcm16` |
| $B_{\mathrm{WAV}}$ | 完整 WAV 文件 | $44+6=50$ 字节 | 文件头加不变的 PCM 字节 |

### 代入图上的数

| 采样 | 有符号 16 位值 | 小端字节 |
|---:|---:|---|
| 0 | 0 | `00 00` |
| 1 | 1 | `01 00` |
| -1 | -1 | `FF FF` |

| 输出 | 计算 | 字节数 |
|---|---|---:|
| C1 | 两个采样 × 2 B | 4 |
| C2 | 一个采样 × 2 B | 2 |
| R raw 数据体 | $4+2$ | 6 |
| W WAV 文件 | $44+6$ | 50 |

### 实现边界 · 图外说明

cookbook 的 raw 流式路线要求 `response_format="pcm"`，再按到达顺序拼接数据体。数据体是按模型输出采样率排列的有符号 16 位小端单声道音频，没有 WAV 容器头。图上的 R 走这条路线。

W 使用非流式 `Client.speech`。输入已是 PCM16、没有输出采样率转换且速度为 1 时，`encode_audio` 保留原 PCM 字节。`response_format="wav"` 时，`wav_from_pcm16` 先写 RIFF/WAVE 头，再写这些字节。重采样、变速、SSE 帧、流式 WAV 头、压缩格式和错误响应走其他路径，本步不画。

图上故意把 `result_adapter` 的 `finally` 留作问题，不在本步展开第二个机制。真实 W 顺序中，`finally` 先完成，适配返回值才到达 `Client.speech`；随后 `Client.speech` 才封装 WAV。第 9 步展开这段清理。这里的字节算术是教程构造例，不是音频测量。

### 接下来

第 9 步回答图上的 `finally: ?`。它记录结束原因，清除 runner、VAE 和模型状态，再交付 R 的终端信息，并让 W 的 `Client.speech` 封装 WAV。

raw PCM 交付：`docs/cookbook/voxcpm.md:54-60`。WAV 组装和非流式 client 编码：`sglang_omni/client/client.py:483-581`；`sglang_omni/client/audio.py:255-286,416-458`。适配位置和 `finally`：`sglang_omni/models/voxcpm_common/engine_io.py:556-647`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。

## 第 9 步 · 终端 finally 清除请求状态

> **一句话：** 终端适配记录 `stop`，在 `finally` 中清除 runner、VAE 和模型状态，再把 R 的结束信息和 W 的 WAV 交给调用方。

### 图上是什么

- 同一对构造请求 R 和 W 从第 8 步继续，都有 `finish_kind = "stop"`。R 的六个 raw 字节已经分两块到达调用方。W 的六个相同 PCM 字节仍在终端路径里。第一条蓝色记录标出这个起点，之后的蓝字只标本相新增的记录。
- 第 1 相把 `finish_reason = "stop"` 写入两份终端 payload，还没有交付这个字段。第 2 相进入 `finally`，调用 `reset_request(R)` 和 `reset_request(W)`。适配返回值到达任一调用方之前，这段清理已经完成。
- 第 3 相从 runner 的 `request_states` 删除 R 和 W。第 4 相删除它们的 VAE 初始化 ID、窗口历史和逐层历史。手机把这些 VAE 键拆成相邻两行蓝字，不丢初始化 ID 或任何一份历史。第 5 相重置它们的模型行状态。
- 最后的输出卡展示两种交付顺序。R 的 raw 块在清理前到达，`finish_reason = "stop"` 元数据在清理后到达。W 的 `Client.speech` 在清理后封装并交付 50 字节 WAV。声音字节仍由调用方持有，清除的只是请求自己的工作状态。

### 公式 + 符号表

$$\mathrm{finish\_reason}=\mathrm{finish\_kind}\ \text{or}\ \mathrm{stop}$$
$$\mathrm{adapter}: \text{write payload} \rightarrow \text{finally reset} \rightarrow \text{return to caller}$$
$$W: \text{reset} \rightarrow \text{Client.speech WAV}$$

| 符号 | 含义 | 图上取值 | 来源 |
|---|---|---|---|
| $\mathrm{finish\_kind}$ | runner 记录的结束方式 | R 和 W 都是 `stop` | 构造的模型停止输入 |
| $\mathrm{finish\_reason}$ | 终端 payload 元数据 | `stop` | `data.finish_kind or "stop"` |
| R | raw 流请求 | 清理前六个 PCM 字节，清理后结束信息 | 第 8 步和终端适配 |
| W | 离线 WAV 请求 | 清理后得到 50 字节 WAV | 适配返回后的 `Client.speech` |

### 代入图上的数

| 相位 | 变化的记录 | R 和 W 随后的状态 |
|---:|---|---|
| 1 | 写入 `finish_reason = "stop"` | 尚未交付 |
| 2 | `finally: reset_request(...)` | 适配返回完成前开始清理 |
| 3 | `request_states: {R,W} → {}` | R、W 没有 runner 记录 |
| 4 | 删除初始化 ID + 窗口 + 逐层历史 | R、W 没有按请求保存的 VAE 历史 |
| 5 | 模型行状态重置 | R 的结束信息和 W 的 WAV 可以到达调用方 |
| 末相 | 交付 | R 有 raw 6 B + `stop`；W 有 44 + 6 = 50 B WAV |

### 实现边界 · 图外说明

`result_adapter` 先排空待处理音频，写入 `finish_reason = data.finish_kind or "stop"`，再在 `finally` 调用 `reset_request(request_id)`；即使构造 payload 抛错也会调用。达到硬上限时会记录 `length`，本步只画模型停止。错误和中止走其他路线，不画出。

`reset_request` 删除 runner 记录，释放流式解码器，再调用模型重置。解码器释放会删除该请求的初始化 ID、窗口历史和逐层状态。模型重置还会重置 state-pool 行以及可能存在的 audio-VAE graph 或 arena slot；这些内部结构、全局权重和 CUDA arena 不在图中。公开测试覆盖重复 runner reset 和释放，本章只读未跑。

### 接下来

这是 VoxCPM 本章和本部分的最后一个规划步。`src/omni/chapters.ts` 没有下一章。R 的末行保留 raw 块在清理前到达、结束信息在清理后到达；W 的末行保留 WAV 在清理后交付，不再提出新问题。

终端 payload 和 `finally`：`sglang_omni/models/voxcpm_common/engine_io.py:556-647`。runner 重置：`sglang_omni/models/voxcpm_common/model_runner.py:146-153`。解码器和模型行释放：`sglang_omni/models/voxcpm_common/streaming_vae.py:163-168`；`sglang_omni/models/voxcpm_common/core.py:1339-1363`。适配返回后的 W 交付：`sglang_omni/client/client.py:521-581`；`sglang_omni/client/audio.py:255-286,416-458`。公开重置测试，只读未跑：`tests/unit_test/voxcpm/test_runtime.py:1216-1232`。均固定到 `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`。
