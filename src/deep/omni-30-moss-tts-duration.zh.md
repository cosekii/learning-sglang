## 第 1 步 · 三种控制各管一件事

> **一句话：** R 在 23 帧结束，因为模型自己选择了 stop；duration 提示和 4096 帧上限都没有要求它必须是 23 帧。

### 图上是什么

- **请求 R** 就是第 29 章第 3 步的构造请求，没有 duration 字段。动画先产生 23 个 continue 行，再出现 `audio_end=151670`。与第 29 章相同，stop 行被丢弃，不增加输出帧。这个 stop token 仍然占用一个调度位置。
- **duration 提示**是请求给出的 codec 帧数，用来引导模型，但不强制生成这个数量。R 没有提供它。
- **模型 stop** 指模型采样到 `audio_end`。**硬上限**是 `max_new_tokens`，即调度位置的预算。每个 Local AR 步最多占一个位置，采样到的 stop token 也占一个位置。公开默认值是 4096 个位置。
- 上限卡在第 23 帧仍未触发。`4096−(23+1)=4072` 算的是还没用到的上限位置，不是剩余声音时长。末相追问 duration 提示怎样到达模型。

### 公式

$$N_R=23,\qquad N_{\mathrm{stop\ output}}=0,\qquad N_{\mathrm{stop\ cap}}=1$$

$$C=4096,\qquad C-(N_R+N_{\mathrm{stop\ cap}})=4096-(23+1)=4072$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---:|---|
| $N_R$ | 构造请求 R 的输出帧数 | 23 | 第 29 章第 3 步 |
| $N_{\mathrm{stop\ output}}$ | `audio_end` 增加的声音帧 | 0 | 第 29 章第 3 步 |
| $N_{\mathrm{stop\ cap}}$ | `audio_end` 占用的调度位置 | 1 | `finished_len=matched_pos+1` |
| $C$ | 默认 `max_new_tokens` 上限 | 4096 个位置 | 公开生成参数 |
| $C-(N_R+N_{\mathrm{stop\ cap}})$ | R 停止时未用的上限位置 | 4072 个位置 | $4096-(23+1)$ |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| R 在 stop 前 | 23 个 continue 行 | 23 个输出帧 |
| R 的 stop 行 | 一个被丢弃的 `audio_end` | 再增加 0 个声音帧 |
| 同一个 stop token | 一个调度位置 | 占用 1 个上限位置 |
| 默认上限 | 公开默认值 | 4096 个位置 |
| 未用的上限位置 | $4096-(23+1)$ | 4072 个位置 |

### 图外背景

文档说少数话语可能循环到 `max_new_tokens`。这个可能性说明为什么需要上限，但本章没有给它一个发生频率。SGLang 用 `finished_len=matched_pos+1` 记录匹配到的 stop，并用 `len(output_ids)` 检查长度上限，所以 stop token 会占用一个上限位置，尽管 MOSS runner 不把这一行放进声音输出。本步还没有把帧数换算成秒，因此不能推出精确的声音时长。

### 接下来

第 2 步把另一个构造请求交给 `resolve_token_count`，再把文本和 `tokens` 字段传给 processor。

出处：`docs/cookbook/moss_tts_local.md:189-215,249-265,333-340`；`sglang_omni/models/moss_tts_local/request_builders.py:195-223,411-430`；SGLang v1.0.0 的 `python/sglang/srt/managers/schedule_batch.py:1306-1310,1466-1492`；第 29 章第 3 步。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 2 步 · 两种请求写法都到达 `tokens`

> **一句话：** 行内前缀会从文本中去掉；两种请求写法都能给 processor 传入 `tokens=50`。

### 图上是什么

- **请求 D** 使用公开测试输入 `${token:50} hello world`。前缀是 duration 标记，剩下的文本才是模型要合成的内容。
- `resolve_token_count` 先返回 `text="hello world"` 和 `token_count=50`。`build_processor_message` 再调用 `build_user_message(text="hello world", tokens=50, …)`。这条 processor 消息进入 prompt 构造，不是声音生成结果。
- **请求 P** 是独立例。它提供普通的 `hello world` 和 `params.token_count=50`，不使用行内前缀，也到达相同的 `text` 和 `tokens` 字段。
- 最后的检查行显示 0 会抛出 `ValueError`。未提供数量时得到 `token_count=None`，由模型自行选择长度。这些是输入检查结果，不是生成结果。

### 公式

$$\operatorname{resolve}(\mathtt{\$\{token:50\}\ hello\ world})=(\mathtt{hello\ world},50)$$

$$\operatorname{message}(D)=(\mathrm{text}=\mathtt{hello\ world},\ \mathrm{tokens}=50)$$

$$\operatorname{message}(P)=(\mathrm{text}=\mathtt{hello\ world},\ \mathrm{tokens}=50)$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---:|---|
| $D$ | 使用行内前缀的构造请求 | `${token:50} hello world` | 公开测试 fixture |
| $P$ | 使用显式参数的构造请求 | `params.token_count=50` | 公开参数约定 |
| $\mathrm{tokens}$ | processor 的 duration 字段 | 50 个 codec 帧 | `build_processor_message` |

### 代入图上的数

| 对象 | 输入 | 输出 |
|---|---|---|
| D 的文本 | `${token:50} hello world` | `hello world` |
| D 的 duration | 前缀 `50` | `token_count=50`，再变成 `tokens=50` |
| P 的 duration | `params.token_count=50` | `token_count=50`，再变成 `tokens=50` |
| 非法 duration | `0` | `ValueError` |
| 未提供 duration | 没有字段或前缀 | `None`，由模型选择 |

### 图外背景

解析器接受 `token_count`、`duration_tokens` 和 `tokens`，先查 `tts_params`，再查 `params`。显式字段会在行内前缀分支之前返回。例子刻意没有混用这些形式，所以舞台不推断混合请求时的优先级或去前缀行为。`[pause Xs]` 等其他标记继续留在文本中。格式不完整的 `${token:` 前缀也会报错。

### 接下来

第 3 步让两个独立的构造运行读取同一个 `tokens=50`，模型却在不同帧数停止。

出处：`docs/cookbook/moss_tts_local.md:189-215,249-260`；`sglang_omni/models/moss_tts/request_builders.py:279-324`；`sglang_omni/models/moss_tts_local/request_builders.py:158-192,286-324`；`tests/unit_test/moss_tts_local/test_pipeline.py:1121-1137`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 3 步 · 提示不决定终点

> **一句话：** 两个独立运行都读 `tokens=50`，模型 stop 却让一个在 37 帧结束，另一个在 62 帧结束。

### 图上是什么

- **D-A 和 D-B** 是两个独立的构造运行，不是同一条真实响应的两次测量。它们都收到同一个 processor 字段 `tokens=50`。
- 两条横条共用 0–62 的帧数尺。50 处的竖线是 duration 提示，不是生成必须碰到或跨过的墙。手机定义 `Δ=输出−提示`，用 `f` 表示帧，并在最终计数旁保留带符号的差值。
- D-A 增长到 37，采样到 `audio_end`，保留 37 个输出帧。差值是 `37−50=−13`。
- D-B 经过 50，继续增长到 62 才采样到自己的 `audio_end`。它保留 62 帧，差值是 `62−50=+12`。
- 末相同时保留两条横条。提示负责引导模型，没有在这条图上变成相等检查。

### 公式

$$N_{D-A}=37,\qquad N_{D-B}=62,\qquad H=50$$

$$\Delta_A=N_{D-A}-H=37-50=-13$$

$$\Delta_B=N_{D-B}-H=62-50=+12$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---:|---|
| $H$ | 以 codec 帧计的 duration 提示 | 50 | 第 2 步 |
| $N_{D-A}$ | 构造运行 A 的输出帧数 | 37 | 构造教学例 |
| $N_{D-B}$ | 构造运行 B 的输出帧数 | 62 | 构造教学例 |
| $\Delta_A,\Delta_B$ | 输出减去提示 | −13、+12 | 图上计算 |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| 共同的 duration 提示 | 第 2 步的 processor 字段 | 50 帧 |
| D-A | $37-50$ | −13 帧 |
| D-B | $62-50$ | +12 帧 |
| 每次 stop 行 | `audio_end` 被丢弃 | +0 帧 |

### 图外背景

公开指南写明 duration 是提示，不是精确的声音长度。AR 请求构造器把 `audio_end` 作为停止 token，把 `max_new_tokens` 作为上限交给调度器；`token_count` 已经进入 processor 消息。这两个运行只是演示这条约定，不给出围绕 50 的分布、概率或期望误差。

### 接下来

第 4 步在新的构造运行中去掉模型 stop，让 `max_new_tokens=30` 来结束生成。

出处：`docs/cookbook/moss_tts_local.md:189-215,333-340`；`sglang_omni/models/moss_tts_local/request_builders.py:286-303,411-430`；第 29 章第 3 步。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 4 步 · 硬上限结束失控生成

> **一句话：** U 一直没有采样到 `audio_end`，所以 `max_new_tokens=30` 让它在输出 30 帧后结束，第 31 帧不再运行。

### 图上是什么

- **U** 是新的构造请求，带 `tokens=50` 和 `max_new_tokens=30`。50 仍是提示，30 是硬上限。
- 帧格从 1 填到 29，再填到 30。到 30 时仍没有 `audio_end`；下一相由上限阻止第 31 帧运行。
- 顺序很重要：先有 30 个 continue 行，再由上限结束生成。结果是 `completion_tokens=30`，不是 31，也不是提示的 50。
- 末相保留空的 `audio_end` 位置和填满的 30 格。上限是最大值，不是模型必须达到的目标。

### 公式

$$C_U=30,\qquad N_U=C_U=30,\qquad N_{\mathrm{next}}=31\ \text{does not run}$$

$$\mathrm{audio\_end}=\mathrm{not\ sampled},\qquad \mathrm{completion\_tokens}=30$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---:|---|
| $C_U$ | 构造请求 U 的硬上限 | 30 帧 | 构造的 `max_new_tokens` |
| $N_U$ | 输出的 continue 行数 | 30 帧 | $N_U=C_U$ |
| $N_{\mathrm{next}}$ | 第一个被阻止的下一帧 | 31，不运行 | 硬上限规则 |
| $H$ | 保持不变的 duration 提示 | 50 帧 | 第 2 步 |

### 代入图上的数

| 对象 | 算式或状态 | 结果 |
|---|---|---:|
| 帧计数 | $1\rightarrow29\rightarrow30$ | 30 个输出帧 |
| 模型 stop | 没有采样到 `audio_end` | 不是结束原因 |
| 下一帧 | $30+1=31$ | 不运行 |
| 提示与输出 | 提示 50，上限 30 | 输出 30 帧 |

### 图外背景

`build_sglang_moss_tts_local_request` 把 `max_new_tokens` 传给 `SamplingParams`，并单独登记 `audio_end` 为停止 token。公开指南也提醒，少数失控话语可能一直生成到 `max_new_tokens`。本步用较小的构造上限展示这种结束，不把 30 写成推荐值或实测的失控长度。

### 接下来

第 5 步检查公开默认上限，以及 streaming 在 22,500 帧处的独立校验边界。

出处：`docs/cookbook/moss_tts_local.md:249-265,333-340`；`sglang_omni/models/moss_tts_local/request_builders.py:411-430`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

## 第 5 步 · 默认与 streaming 的上限边界

> **一句话：** 默认上限是 4096 帧；streaming 接受 22,500 帧，并在生成前拒绝 22,501 帧。

### 图上是什么

- 未显式提供 `max_new_tokens` 时，解析器给出 **4096 帧**。公开参数表把它定义为最大生成帧数，并要求显式值大于 0。
- 名义换算使用每秒 12.5 个 codec 帧：`4096÷12.5=327.68` 秒，约 5 分 28 秒。手机把同一个近似值写成 `5m28s`。这只是帧数换算，不是实测声音时长、生成延迟或播放时间。
- streaming 为位置表预留 **1800 秒**。按同样的 codec 速率，`1800×12.5=22500` 帧，`1800÷60=30` 分钟。RoPE 是 streaming codec 使用的位置寻址方式；舞台只称它为位置表，不展开其中的数学。
- 三张校验卡复现公开测试的预期：`stream=true` 接受 22,500，遇到 22,501 抛出 `ValueError`；`stream=false` 接受 22,501。校验发生在任何帧生成之前。
- 章末回顾把 `R=23`、`D-A=37`、`D-B=62` 和 `U=30` 放在规则地图旁：提示负责引导，模型 stop 决定结束，硬上限负责限制。

### 公式

$$C_{\mathrm{default}}=4096,\qquad T_{\mathrm{nominal}}=\frac{4096}{12.5}=327.68\ \mathrm{s}\approx5\ \mathrm{min}\ 28\ \mathrm{s}$$

$$C_{\mathrm{stream}}=\left\lfloor1800\times12.5\right\rfloor=22500,\qquad 1800\div60=30\ \mathrm{min}$$

$$\operatorname{validate}(22500,\mathrm{stream=true})=\mathrm{accept}$$

$$\operatorname{validate}(22501,\mathrm{stream=true})=\mathrm{ValueError},\qquad \operatorname{validate}(22501,\mathrm{stream=false})=\mathrm{accept}$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---:|---|
| $C_{\mathrm{default}}$ | 默认生成上限 | 4096 帧 | 公开默认值和测试 |
| $T_{\mathrm{nominal}}$ | 默认上限除以 codec 速率 | 327.68 秒 | $4096÷12.5$ |
| $C_{\mathrm{stream}}$ | streaming 位置表上限 | 22,500 帧 | $1800×12.5$ |
| $\mathrm{stream}$ | 是否应用 streaming 校验 | true 或 false | 公开测试矩阵 |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| 默认上限 | 未提供 `max_new_tokens` | 4096 帧 |
| 默认名义帧时长 | $4096÷12.5$ | 327.68 秒，约 5 分 28 秒 |
| streaming 位置表 | $1800×12.5$ | 22,500 帧，30 分钟 |
| streaming 上边界 | `stream=true`，22,500 | 公开测试接受 |
| streaming 超出 | `stream=true`，22,501 | `ValueError` |
| 非 streaming 对照 | `stream=false`，22,501 | 公开测试接受 |

### 图外背景

streaming 上限来自固定的 RoPE 时长预算，每个 Local AR 步最多产生一个声音帧。公开 Python 测试给出了这些解析结果，但本章没有运行它们。本章没有运行 GPU、模型、音频流或 30 分钟 session。帧率换算也不会让 duration 控制变得精确：第 3 步的提示仍然只是提示。

### 接下来

第 31 章跟随这些帧跨过流式边界：各请求的独立日程、slot 合批、短尾块、最终 drain，以及逐请求的 PCM 身份。

出处：`sglang_omni/models/moss_tts_local/request_builders.py:51-56,195-223`；`sglang_omni/models/moss_tts/audio_tokenizer.py:63-66`；`tests/unit_test/moss_tts_local/test_pipeline.py:1082-1107`；`docs/cookbook/moss_tts_local.md:249-265`。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。
