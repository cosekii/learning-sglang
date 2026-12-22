## 第 1 步 · 三种控制各管一件事

> **一句话：** R 在 23 帧结束，因为模型自己选择了 stop；duration 提示和 4096 帧上限都没有要求它必须是 23 帧。

### 图上是什么

- **请求 R** 就是第 29 章第 3 步的构造请求，没有 duration 字段。动画先产生 23 个 continue 行，再出现 `audio_end=151670`。与第 29 章相同，stop 行被丢弃，不增加输出帧。
- **duration 提示**是请求给出的 codec 帧数，用来引导模型，但不强制生成这个数量。R 没有提供它。
- **模型 stop** 指模型采样到 `audio_end`。**硬上限**是 `max_new_tokens`，即调度器最多允许生成的帧数；公开默认值是 4096 帧。
- 上限卡在第 23 帧仍未触发。`4096−23=4073` 算的是还没用到的上限位置，不是剩余声音时长。末相追问 duration 提示怎样到达模型。

### 公式

$$N_R=23,\qquad N_{\mathrm{stop\ row}}=0$$

$$C=4096,\qquad C-N_R=4096-23=4073$$

| 符号 | 含义 | 本步数值 | 来源 |
|---|---|---:|---|
| $N_R$ | 构造请求 R 的输出帧数 | 23 | 第 29 章第 3 步 |
| $N_{\mathrm{stop\ row}}$ | `audio_end` 增加的输出帧 | 0 | 第 29 章第 3 步 |
| $C$ | 默认 `max_new_tokens` 上限 | 4096 帧 | 公开生成参数 |
| $C-N_R$ | R 停止时未用的上限位置 | 4073 帧 | $4096-23$ |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| R 在 stop 前 | 23 个 continue 行 | 23 个输出帧 |
| R 的 stop 行 | 一个被丢弃的 `audio_end` | 再增加 0 帧 |
| 默认上限 | 公开默认值 | 4096 帧 |
| 未用的上限位置 | $4096-23$ | 4073 帧 |

### 图外背景

文档说少数话语可能循环到 `max_new_tokens`。这个可能性说明为什么需要上限，但本章没有给它一个发生频率。本步还没有把帧数换算成秒，因此不能推出精确的声音时长。

### 接下来

第 2 步把另一个构造请求交给 `resolve_token_count`，再把文本和 `tokens` 字段传给 processor。

出处：`docs/cookbook/moss_tts_local.md:189-215,249-265,333-340`；`sglang_omni/models/moss_tts_local/request_builders.py:195-223,411-430`；第 29 章第 3 步。固定到 `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`。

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
- 两条横条共用 0–62 的帧数尺。50 处的竖线是 duration 提示，不是生成必须碰到或跨过的墙。手机用 `f` 表示帧，并在最终计数旁保留带符号的差值。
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
