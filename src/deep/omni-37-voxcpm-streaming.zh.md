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
