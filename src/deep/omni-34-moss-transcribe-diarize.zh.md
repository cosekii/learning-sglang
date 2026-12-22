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
| $B$ | 默认输出 token 预算 | 本段录音为 3,600 | `request_builder` |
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

## 第 2 步 · 12 个 window 变成 4,500 个连续向量

> **一句话：** 每个 30 秒 window 贡献 375 个连续 decoder 向量，12 个 window 共贡献 4,500 个。

### 图上是什么

- **连续向量**是一行由 decoder 读取的 1,024 个浮点数。它不是整数 token ID，也不是量化后的 codec 码。
- 录音有 `360×16000=5,760,000` 个采样。window 条把它分成 12 个 30 秒片段，每段 480,000 个采样。这里的 **window** 是一个输入片段，不是模型输出块。
- 一个 window 的特征位置计算是 `floor((480000−1)÷1280)+1=375`，其中 `1280=160×2×4`。合计卡再计算 `12×375=4500`，把结果记为 `E_audio[4500,1024]`。
- 最后的面板分开两种表示。整数 ID 用 `P=audio_item.pad_value` 预留声音位置。多模态 embedding routine 把这段保留区间换成连续声音向量，与文本向量并排；浮点数不会变成整数 ID。

### 公式

$$h=160\times2\times4=1280$$

$$n_w=\left\lfloor\frac{N_w-1}{h}\right\rfloor+1,\qquad N_a=Wn_w$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $h$ | 每个输出声音位置对应的采样数 | 1,280 | hop、卷积步长和 4× 合并 |
| $N_w$ | 一个完整 window 的采样数 | 480,000 | $30\times16000$ |
| $n_w$ | 一个完整 window 的连续向量数 | 375 | 特征长度计算 |
| $W$ | 这段录音的完整 window 数 | 12 | $360\div30$ |
| $N_a$ | 全部连续声音向量数 | 4,500 | $12\times375$ |

### 代入图上的数

| 对象 | 形状或数值 | 消费者 |
|---|---|---|
| 输入采样 | 5,760,000 = 12 × 480,000 | 12 个声音 window |
| 一个 window | $(480000−1)//1280+1=375$ 个位置 | 声音向量序列 |
| 整段录音 | $E\_audio[4500,1024]$ | 多模态 decoder prompt |
| 整数 prompt ID | `[10,151669,P,…,P,151670,11]`（小例） | 预留声音 offset，不保存浮点向量 |

### 图外推导

生产的形状链是 `input_features[12,80,3000]` → Whisper encoder `[12,1500,1024]` → 拼接有效帧 `[18000,1024]` → 四帧合并 `[4500,4096]` → adaptor `[4500,1024]`。adaptor 是 `Linear→SiLU→Linear→LayerNorm`；`VQAdaptor` 不做向量量化。公开小例用 1,600 个采样产生 2 个特征位置和 ID offset `[(2,3)]`。完整 480,000 采样 window 得到 375 个位置，480,001 个采样会另开只有一个位置的 window。

### 接下来

第 3 步把 4,500 位置的 prompt 分两次 prefill，再把两行标记 decode 成带时间戳和说话人的片段。

出处：`sglang_omni/models/moss_transcribe_diarize/request_builders.py:342-423,476-571`；`sglang_omni/models/moss_transcribe_diarize/sglang_model.py:46-57,215-221,244-390`；`tests/unit_test/moss_transcribe_diarize/test_request_builders.py:220-250,391-427`；`docs/cookbook/moss_transcribe_diarize.md:28-34`。固定到 `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`。

## 第 3 步 · 两次 prefill 后才解析出两个片段

> **一句话：** 两块 prefill 读取 4,500 个位置，decode 再写出两行标记，`verbose_json` 解析时保留说话人和时间。

### 图上是什么

- prompt 有 4,500 个声音位置。prefill 记录从等待变成两块已完成：4,096 和 404，总数仍是 4,500。**prefill** 读取已有 prompt；**decode** 逐 token 写出后续内容。
- 第一行 decode 是 `[0.00][S01] Hello there.[1.20]`，第二行是 `[1.30][S02] How are you.[3.00]`。解析开始前，两行一起留在图上。
- **片段**包含开始时间、带说话人前缀的文字和结束时间。`verbose_json` 给出 `id=0,start=0.0,end=1.2,text="[S01]Hello there."` 和 `id=1,start=1.3,end=3.0,text="[S02]How are you."`。
- 说话人前缀留在 `text` 内。响应不声称有单独的 `speaker` 字段，也不保证不同请求间的说话人编号稳定，更不识别现实人物身份。

### 公式

$$4096+404=4500$$

$$[start][Sxy]\ text\ [end]\quad\longrightarrow\quad\{id,start,end,text\}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $start,end$ | 片段的时间戳，单位为秒 | 0.0–1.2 和 1.3–3.0 | 公开 parser fixture |
| $Sxy$ | 生成的说话人前缀 | S01 和 S02 | 公开 parser fixture |
| $id$ | 从 0 开始的响应片段编号 | 0 和 1 | `verbose_json` adapter |
| $text$ | 带说话人前缀的转写文字 | 上述两行原文 | `verbose_json` adapter |

### 代入图上的数

| 输入 | 操作 | 输出 |
|---|---|---|
| 4,500 个 prompt 位置 | prefill 分块 | 4,096 + 404 |
| `[0.00][S01] Hello there.[1.20]` | 解析片段 0 | `start=0.0,end=1.2,text="[S01]Hello there."` |
| `[1.30][S02] How are you.[3.00]` | 解析片段 1 | `start=1.3,end=3.0,text="[S02]How are you."` |

### 源码背景 · 图外说明

model runner 只在 prefill 把声音向量交给 LLM。结果 adapter 保留特殊 token decode 输出 ID，再只去掉 `<|im_start|>`、`<|im_end|>` 和 `<|endoftext|>`，随后解析。图上的两行逐字复用公开 parser fixture，不是 360 秒构造录音的真实生成 golden。公开 parser 测试为这段开场对话传入 `audio_duration_s=3.0`。没有标记的普通转写会成为一个覆盖所给时长的 `[S01]` 片段；纯空白文字不产生片段。

### 接下来

第 4 步跟随同一份文字进入流式缓冲。prefill 抑制、首次发送、50 ms 间隔和末尾 UTF-8 完整性共同决定客户端何时收到 delta。

出处：`sglang_omni/models/moss_transcribe_diarize/request_builders.py:625-697`；`sglang_omni/models/moss_transcribe_diarize/engine_builder.py:55-59`；`tests/unit_test/moss_transcribe_diarize/test_transcription_adapter.py:18-103`；`docs/cookbook/moss_transcribe_diarize.md:28-34`。固定到 `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`。

## 第 4 步 · 等待缓冲区决定客户端 delta

> **一句话：** 首段可发文字立即发出，后续文字要等 prefill 完成、发送间隔到期和末尾 UTF-8 完整。

### 图上是什么

- **pending** 是等待组成一次客户端 delta 的已解码文字。**UTF-8** 是用来组成字符的字节编码；末尾序列不完整时继续等待，不单独发出 replacement character。
- 构造录音有 4,500 个位置，超过 prefill 块大小 4,096。第一张卡从「分块 prefill 抑制流式输出」变成「prefill 完成，缓冲区放行」；prefill 期间不声称发出 delta。
- 公开间隔测试中，A 让 `pending=[]` 立即发出 `A`。B 让同一记录变成 `pending=[B]`，不发 delta。等待 20 ms 后，C 清空 pending，发出 `BC`。
- 公开 UTF-8 测试中，字节 `80` 不发出内容。随后字节 `6f 6b` 产生 `�ok`：replacement character 已位于中间而不是末尾，缓冲区因此放行。蓝色表示等待，绿色表示已经发出的 delta。

### 公式

$$\Delta t=t_{now}-t_{last\_emit}$$

$$\Delta t=20\text{ ms}\geq10\text{ ms}\quad\Rightarrow\quad \text{发出 pending 中的 }BC$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $\Delta t$ | 距上一次发送的时间 | 测试中为 20 ms | 公开 interval fixture |
| $t_{now}$ | 当前 token 到达时间 | 等待 20 ms 后 | 公开 interval fixture |
| $t_{last\_emit}$ | 上一次成功发送时间 | token A 的发送时间 | pending 流记录 |
| $10$ | 测试发送间隔，单位为 ms | 10 ms | `interval_s=0.01` |
| $50$ | 生产默认发送间隔，单位为 ms | 50 ms | factory 配置 |

### 代入图上的数

| 输入 | pending 记录 | 客户端结果 |
|---|---|---|
| token A | 前为空，后为空 | 立即发出 `A` |
| token B | `B` 等待 | 不发 delta |
| 等 20 ms 后到 token C | `B+C` 清空 | 发出 `BC` |
| 字节 `80` | 末尾序列不完整 | 不发 delta |
| 字节 `6f 6b` | 消耗等待字节 | 发出 `�ok` |

### 源码背景 · 图外说明

stream builder 把 token ID 存进 `_moss_stream_pending_ids`，把上次发送时间存进 `_moss_stream_last_emit_t`。缺请求、缺 payload、当前步没有 token，以及 decode 后为空的特殊 token 都不产生 delta。EOS 本身也不产生文字 delta。factory 设置 `allow_terminal_flush=False` 和 `emit_trailing_replacement_on_terminal=False`，但范围内的测试没有覆盖限频 pending 非空时到达 EOS 的情况。因此本章不声称终态会 flushing 或丢失；最终响应路径不在本步展开。

### 接下来

第 5 步给指令加入两个 hotword。它改变模型输入文字，不改变流式缓冲区，也不限制 decode 词表。

出处：`docs/cookbook/moss_transcribe_diarize.md:83-95`；`sglang_omni/models/moss_transcribe_diarize/request_builders.py:702-734`；`tests/unit_test/moss_transcribe_diarize/test_stream_output_builder.py:68-155`；`tests/unit_test/moss_transcribe_diarize/test_pipeline.py:91`。固定到 `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`。

## 第 5 步 · hotword 修改指令

> **一句话：** 两个 keyterm 追加到交给 chat template 的指令中，不会变成受限的 decode 词表。

### 图上是什么

- **hotword** 是加入模型指令的名字或术语。原指令是公开 fixture 的 `Transcribe the audio.`。
- 两个输入字符串是 `RadixArk` 和 `赵晨阳`。指令卡保留原句，再逐字追加 ` Hotwords: RadixArk, 赵晨阳`。
- 模型读取完整的 `Transcribe the audio. Hotwords: RadixArk, 赵晨阳`。文档中的响应字段是 `applied_keyterms=2`。这个计数和 prompt fixture 都不能证明转写已被纠正或识别更准确。

### 公式

$$I=P+\text{" Hotwords: "}+\operatorname{join}(K,\text{", "})$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $I$ | 交给 chat template 的指令 | 上述完整字符串 | `prompt_from_payload` |
| $P$ | 原始 prompt | `Transcribe the audio.` | 公开 request-builder fixture |
| $K$ | 有序的 keyterm 字符串 | `RadixArk`、`赵晨阳` | 公开 request-builder fixture |
| $\lvert K\rvert$ | 应用的词条数 | 2 | 文档的 `applied_keyterms` |

### 代入图上的数

| 输入 | 操作 | 输出 |
|---|---|---|
| `Transcribe the audio.` | 原指令 | 不变的前缀 |
| `RadixArk`、`赵晨阳` | 用 `, ` 连接 | `RadixArk, 赵晨阳` |
| 前缀加后缀 | 追加一次 | `Transcribe the audio. Hotwords: RadixArk, 赵晨阳` |
| 应用两个词条 | 响应计数 | `applied_keyterms=2` |

### 源码背景 · 图外说明

后缀标签由指令语言决定：指令含 Han 字符时用 `热词提示：`，否则用 ` Hotwords: `。自定义 `prompt` 会先替换内置的 transcribe+diarize 指令，再追加 hotword。已经包含 `<|audio_pad|>` 的 prompt 会用 `ValueError` 拒绝 keyterm 扩展。文档的 API 最多接受 20 个词条，每个最多 30 字符；JSON 格式错误或词条过多返回 HTTP 400；`keyterms` 和重复的 `keyterms[]` 两种形式不能混用。范围内的 fixture 没有执行这些 HTTP 解析分支。

### 接下来

第 6 步回顾录音和 4,500 个向量，再用一个独立的 decode 标记 fixture 展示最终响应。调用方读取两个片段和 `applied_keyterms=2`。

出处：`sglang_omni/models/moss_transcribe_diarize/request_builders.py:45-47,253-295`；`tests/unit_test/moss_transcribe_diarize/test_request_builders.py:665-695`；`docs/cookbook/moss_transcribe_diarize.md:267-268`。固定到 `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`。

## 第 6 步 · 调用方读取片段和已应用 hotword

> **一句话：** 最终 `verbose_json` 响应交给调用方两个带说话人标签的片段和 `applied_keyterms=2`。

### 图上是什么

- 顶部路线只回顾 360 秒构造请求：4,500 个连续向量进入 prefill，分成 4,096 和 404 两块。这条路线不把录音连到下面的三秒响应。
- 独立的三秒公开 parser fixture 提供两行 decode 标记。每个橙色响应记录从 `waiting` 变成解析后的元组，包含 `id`、`start`、`end` 和带说话人前缀的 `text`。最终 `verbose_json` 响应与第 4 步的流式文字 delta 不同。
- 两条记录解析完后，调用方带着 `applied_keyterms=2` 和两个片段出现。它读取 `payload.get("segments", [])`，再显示 `[0.00–1.20] [S01]Hello there.` 和 `[1.30–3.00] [S02]How are you.`。
- 下一步卡片另起一个 60 秒比较例，给出时长候选值 600，提出请求值和服务器固定值冲突时谁先生效。本步不展开这条预算规则。

### 公式

$$S_i=(i,start_i,end_i,text_i),\qquad i\in\{0,1\}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $S_i$ | 下标为 $i$ 的响应片段 | 上述两条记录 | `parse_segments` |
| $start_i,end_i$ | 片段的开始和结束时间，单位为秒 | 0.0–1.2 和 1.3–3.0 | 公开 parser fixture |
| $text_i$ | 带说话人前缀的转写文字 | `[S01]Hello there.` 和 `[S02]How are you.` | 公开 parser fixture |

### 代入图上的数

| 对象 | 操作 | 调用方可见结果 |
|---|---|---|
| 标记行 0 | 解析 `$S_0$` | `id=0,start=0.0,end=1.2,text="[S01]Hello there."` |
| 标记行 1 | 解析 `$S_1$` | `id=1,start=1.3,end=3.0,text="[S02]How are you."` |
| 两个响应片段 | 逐个读取并打印 | 两行时间、说话人和文字 |
| 第 5 步的两个 hotword | 读取响应计数 | `applied_keyterms=2` |

### 源码背景 · 图外说明

公开响应 fixture 提供 `audio_duration_s=3.0`，所以完整响应还包含 `duration=3.0`、`language=None` 和原始转写 `text`。这些字段没有画在图上。文档的 hotword 示例先读取 `applied_keyterms`，再读取片段；这个字段属于 HTTP 响应，不属于单个片段。adapter 会把超过声音时长加五秒容差的时间戳截回上限。没有标记的普通文字会得到一个回退片段，纯空白文字则没有片段。这些回退分支不在本步的两行示例中。

### 接下来

第 7 步用同一段 60 秒声音比较请求值 64、服务器固定值 32 和时长值 600，再用构造的剩余上下文 50 展示 scheduler 随后的截断。

出处：`sglang_omni/serve/transcription_adapters/moss_transcribe_diarize.py:53-150`；`tests/unit_test/moss_transcribe_diarize/test_transcription_adapter.py:18-103`；`docs/cookbook/moss_transcribe_diarize.md:247-268`。固定到 `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`。

## 第 7 步 · 先选预算，再做上下文截断

> **一句话：** 请求值 64 胜过服务器固定值 32 和时长值 600，随后剩余上下文 50 把最终预算截到 50。

### 图上是什么

- 三张卡另用同一段 60 秒比较例，不承接此前的 360 秒录音。时长候选值是 `max(512,60×10)=600`。**服务器固定值**是 operator 设置的上限。**剩余上下文**是还能用于生成输出的空间；本步构造 50 来展示随后的截断。
- A 卡没有请求值，服务器固定值为 32，所以选择 32。B 卡有请求值 64 和固定值 32，所以选择 64。C 卡两个值都没有，所以选择时长值 600。
- 随后按 A、B、C 的顺序逐卡计算 `min(选择值,50)`。A 最终为 32，B 和 C 最终都为 50。蓝色的 `selected=…` 标签保留在橙色截断结果旁边。
- 收尾行给出顺序：请求值、服务器固定值、时长公式，最后做上下文截断。

### 公式

$$D_{60}=\max(512,\lceil60\times10\rceil)=600$$

$$F=\min(B,C)$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $D_{60}$ | 60 秒声音对应的时长候选值 | 600 个 token | 默认时长规则 |
| $B$ | 上下文截断前选择的预算 | 32、64 或 600 | `request_builder` |
| $C$ | 可用于输出的剩余上下文 | 50 个 token | 构造的截断示例 |
| $F$ | 上下文截断后的最终预算 | 32、50 或 50 | scheduler 截断规则 |

### 代入图上的数

| 情况 | 请求值 | 服务器固定值 | 时长候选值 | 选择值 $B$ | 最终值 $F=\min(B,50)$ |
|---|---:|---:|---:|---:|---:|
| A | — | 32 | 600 | 32 | $\min(32,50)=32$ |
| B | 64 | 32 | 600 | 64 | $\min(64,50)=50$ |
| C | — | — | 600 | 600 | $\min(600,50)=50$ |

### 源码背景 · 图外说明

公开测试分别验证 60 秒时长值 600、显式请求值 64 和 operator 固定值 32。共用的剩余上下文 50 是构造的教学输入，不是公开测试结果。显式请求值至少为 1。零时长声音使用另一条 128 token 回退规则，不在这次比较中。

### 接下来

本步收束 `mossListen` 部分。给定请求字段、operator 设置和剩余上下文，读者可以先选出适用的上限，再算出截断后的最终预算。

出处：`sglang_omni/models/moss_transcribe_diarize/request_builders.py:585-632`；`tests/unit_test/moss_transcribe_diarize/test_request_builders.py:459-499`；`docs/cookbook/moss_transcribe_diarize.md:247-268`。固定到 `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`。
