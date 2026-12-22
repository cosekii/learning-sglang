## 第 1 步 · 声音长度决定输出 token 预算

> **一句话：** 请求没有显式上限时，默认规则为这段 360 秒录音准备 3,600 个输出 token，为六秒录音准备 512 个。

### 图上是什么

- **预算**是模型最多能写出的输出 token 数。一个输出 token 可以承载一小段文字、时间戳、说话人标签或其他生成标记。预算不是目标，也不表示声音时长。
- 构造请求有 360 秒声音，没有填写 `max_new_tokens`。路线图给出后续步骤依次打开的五个对象：声音、连续向量、prefill、decode 和响应。
- 橙色卡片计算默认的时长缩放规则：`max(512,360×10)=3600`。绿色对照对六秒使用同一规则：`max(512,6×10)=512`。长录音的上限约为短录音的七倍，因为密集会议需要更多文字和标记。
- 蓝色表示请求路线，橙色表示当前预算计算，绿色表示对照。手机保留相同路线、算式和对照，只把卡片收窄。

### 公式

$$B=\max(\min(D,512),\lceil s\times10\rceil)$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $B$ | 默认输出 token 预算 | 本段录音为 3,600 | `resolve_max_new_tokens` |
| $D$ | 模型配置的默认上限 | 在这条默认规则中至少为 512 | 模型配置 |
| $s$ | 输入声音时长，单位为秒 | 360，对照为 6 | 构造录音 |
| $10$ | 每秒声音预留的默认输出 token 数 | 10 token/s | `DEFAULT_MAX_NEW_TOKENS_PER_AUDIO_SECOND` |
| $512$ | 正时长输入的默认下限 | 512 token | `DEFAULT_MIN_MAX_NEW_TOKENS` |

### 代入图上的数

| 情况 | 代入 | 默认预算 |
|---|---|---:|
| 构造录音 | $\max(512,\lceil360\times10\rceil)$ | 3,600 token |
| 六秒对照 | $\max(512,\lceil6\times10\rceil)$ | 512 token |
| 比值 | $3600\div512\approx7.03$ | 约 $7$ 倍 |

### 图外推导

公开测试给出零时长回退 $\min(D,128)$、51.2 秒与 52 秒之间的正时长边界，以及本图未展开的优先级。请求显式填写的 `max_new_tokens` 优先。operator 固定 stage 值后，未填写该字段的请求不再按 duration 缩放。scheduler 还会按剩余模型上下文截断结果，这部分上下文计算没有画在图上。

### 接下来

第 2 步打开路线中的声音一侧。12 个 30 秒 window 变成 4,500 个连续向量，交给 decoder prompt。

出处：`sglang_omni/models/moss_transcribe_diarize/request_builders.py:53-74,585-632`；`sglang_omni/models/moss_transcribe_diarize/engine_builder.py:370-383`；`tests/unit_test/moss_transcribe_diarize/test_request_builders.py:452-521,550-590`；`docs/cookbook/moss_transcribe_diarize.md:247-268`。固定到 `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`。
