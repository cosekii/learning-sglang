## 第 1 步 · 每 80 ms 来一个声音帧

> **一句话：** 听者每 80 ms 提供 1,920 个采样，实时路线要持续供应下一段回答播放窗。

### 图上是什么

- 本章另起一个 PersonaPlex realtime 例子。C0 指听者第 0 帧，即 80 ms 的输入声音。比较尺是 12.5 帧组成 1 秒。
- Mimi 码是描述声音的数字。算式卡推出每帧有 1,920 个采样，时长 80 ms。PCM16 字节和两个输出片段留到第 4 步。
- 单元 0 是由 C0 启动的工作。蓝色圆点带这份工作经过四个阶段，不是把 caller C0 自己变成回答音频。
- 图上的数据链是 `输入 C0 声音 → C0 的 8 个 caller 码 → 回答文字和 回答码 → 输出回答声音`。预处理把 C0 交给 Mimi 编码，Mimi 编码写出 caller 码，LM 是写出回答文字和回答码的模型，code2wav 把回答码变成声音。图中没有单独的文字 decode 框。
- 桌面和手机的输入线都写 C0 在 0 ms 到达，下一帧在 80 ms 到达。旁边是一条单独的回答期限尺：0–80 ms 已有另一条回答播放，80–160 ms 需要下一段回答。它不是本章逐步构造的这次回答，不计入第 4、5 步的 240 ms，也不播放 caller C0 或表示生成会在 80 ms 时完成。
- 蓝色表示当前工作，橙色表示下一段 80 ms 回答播放窗，桌面和手机都有对应色块。第 5 相只改变回答播放窗，第 6 相才出现末尾问题。圆点留在 code2wav，直到下一轮开始。

### 公式

$$N=\frac{24{,}000\ \mathrm{samples/s}}{12.5\ \mathrm{frames/s}}=1{,}920\ \mathrm{samples/frame}$$

$$T=\frac{N}{24{,}000}=0.080\ \mathrm{s}\qquad12.5T=1\ \mathrm{s}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $N$ | 一个 caller 帧的声音采样数 | 1,920 | `SAMPLES_PER_FRAME` |
| $T$ | 一个 caller 帧的时长 | 80 ms | `FRAME_MS` |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| C0 | $24{,}000\div12.5$ 个采样 | 1,920 个采样 |
| C0 时长 | $1{,}920\div24{,}000$ 秒 | 80 ms |
| 一秒 | $12.5\times80$ ms | 1,000 ms |
| 实时路线 | 预处理 → Mimi 编码 → LM → code2wav | 4 个阶段 |

### 源码背景 · 未画出

离线模型使用另一张五阶段图和另一种生成预算。公开 H100 benchmark 测离线请求，不能证明实时延迟、语音质量或某个部署能赶上 80 ms 要求。第 1 本第 20 章第 1–3 步解释通用播放期限，Omni 第 4 章第 2–3 步解释可缓冲流。

### 接下来

第 2 步让首个单元和后续单元各输入一帧，分别数 LM 前向次数和返回的 回答帧数。

来源：`docs/cookbook/personaplex.md:34-39,69-75,95-106`；`sglang_omni/models/personaplex/architecture.py:14-22`；`sglang_omni/models/personaplex/config.py:123-155`；`sglang_omni/models/personaplex/session_hooks.py:195-267`；`sglang_omni/models/personaplex/realtime.py:55-111`。

## 第 2 步 · 首个单元多一次前向

> **一句话：** 首个单帧单元做两次前向并返回两帧回答；后续单帧单元做一次前向并返回一帧。

### 图上是什么

- 前向是 LM 计算一遍，`F` 是一个单元里的 caller 帧数。A0、A1、A2 是拼好的回答帧，不是 caller 帧。P 是 prompt 的最后一行回答，R0、R1、R2 是 LM 新预测的行。`[帧数, 码数]` 依次给出回答帧数和每帧码数。
- 第 `j` 次前向读取第 `j−1` 个 caller 帧。首个面板代入 `F + 1`，其中 `F = 1`：第 1 相在 C0 之前预测 R0，第 2 相读取 C0 并预测 R1。第 3 相把 P + R0 拼成 A0，把 R0 + R1 拼成 A1，返回 `[2, 8]`：两帧回答，每帧八个码。
- 后续面板代入 `F = 1`。C1 在第 4 相到来，两个计数器都不变。第 5 相读取 C1 并预测 R2，第 6 相把 R1 + R2 拼成 A2，返回 `[1, 8]`。回答帧计数在同一相变成三，不晚一相。
- 计数器分开已完成前向和已装好的回答帧。C1 到来时是两次前向、两帧回答；R2 产生后是三次前向、两帧回答；后续输出装好是三次前向、三帧回答。
- 桌面首个面板底部写「先 C0 之前，再 C0」，后续面板写「为 C1 做一次前向」；手机的前向卡展示同一规则。两种布局都有色块：蓝色表示 LM 前向，橙色表示装好的回答帧。末尾算式是首个 `1 + 1 = 2`、后续 `1 = 1`、合计三次前向和三帧回答。尾问是 A0 的码来自哪两行。

### 公式

$$J_0=F_0+1=2\qquad J_1=F_1=1\qquad J=J_0+J_1=3$$
$$Q_0=J_0=2\qquad Q_1=J_1=1\qquad Q=Q_0+Q_1=3$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $F_0$ | 首个单元的 caller 帧数 | 1 | 构造的 C0 |
| $F_1$ | 后续单元的 caller 帧数 | 1 | 构造的 C1 |
| $J_0,J_1,J$ | 首个、后续和合计 LM 前向数 | 2、1、3 | `PersonaPlexSessionAdapter.build` |
| $Q_0,Q_1,Q$ | 首个、后续和合计回答帧数 | 2、1、3 | `Code2WavHooks` |

### 代入图上的数

| 单元 | 输入 | 前向 | 输出码 | 含义 |
|---|---|---:|---|---|
| 首个 | C0，一帧 caller | 2，预测 R0、R1 | P + R0 → A0；R0 + R1 → A1；`[2, 8]` | 首个单元多一次前向 |
| 后续 | C1，一帧 caller | 1，预测 R2 | R1 + R2 → A2；`[1, 8]` | 保留的时间线前进一次 |
| 合计 | C0 + C1 | $2+1=3$ | 3 帧回答 | 尚未收到输入结束 |

### 源码背景 · 未画出

公开 adapter 测试还把四帧 caller 分成 `[2,1,1]`。它证明一般规则：首个有 `F` 帧的单元运行 `F+1` 次前向，后续每个单元按 caller 帧数各运行一次。本章用单帧单元配合实时媒体节奏。首个输出包含由 prompt 最后一行 P 和 R0 拼成的 A0，以及由 R0 和 R1 拼成的 A1。测试里的 fake model 和构造码只证明状态变化与形状，不证明自然语音、响应时间或输出质量。

### 接下来

第 3 步放大 A0，用公开拼接例说明为什么一个码来自 P，另外七个来自 R0。

来源：`sglang_omni/models/personaplex/lm_session.py:115-180`；`sglang_omni/models/personaplex/session_hooks.py:34-38,84-105,195-267`；`sglang_omni/models/personaplex/timeline.py:16-18,323-333`；`tests/unit_test/personaplex/test_lm_session.py:157-225`；`tests/unit_test/personaplex/test_session_hooks.py:53-68,196-224`。

## 第 3 步 · 拼接两行回答码

> **一句话：** A0 的码本 0 取旧回答行，码本 1–7 取当前回答行。

### 图上是什么

- 码本是八张声音码表之一，每张表为一帧提供一个码。`cb0` 指第 0 张表。图上保留第 2 步的身份：P 是 prompt 的最后一行回答，R0 是 C0 之前预测的行。
- 第 2 步的 P，即 prompt 的最后一行回答，是 `[0,1,2,3,4,5,6,7]`；C0 之前预测的 R0 是 `[10,11,12,13,14,15,16,17]`。这些准确数值来自公开 `output_frame` 测试；A0 和行名是教学标签，不是自然语音输出。
- 第 1 相认出旧行，第 2 相认出当前行。第 3 相只取旧行的 `cb0`，所以 A0 先是 `[0, ?, ?, ?, ?, ?, ?, ?]`。第 4 相取当前行的 `cb1…cb7`，补成 `[0,11,12,13,14,15,16,17]`。
- 蓝色表示 P，橙色表示 R0，都有对应色块。输出帧由一个旧码和七个当前码组成，即 `1 + 7 = 8`。末尾把 A0、A1、A2 交给 code2wav。

### 公式

$$O_0=P_0\qquad O_i=R_{0,i}\quad(1\le i\le7)$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $P_i$ | 旧回答行的码本 $i$ | $P_0=0$ | 公开旧行 fixture |
| $R_{0,i}$ | R0 的码本 $i$ | $R_{0,1}=11,\ldots,R_{0,7}=17$ | 公开当前行 fixture |
| $O_i$ | A0 的码本 $i$ | $O_0=0,O_1=11,\ldots,O_7=17$ | `output_frame` |

### 代入图上的数

| 部分 | 输入或操作 | 结果 |
|---|---|---|
| A0 码本 0 | 旧行 $P_0$ | 0 |
| A0 码本 1–7 | R0 的 $R_{0,1}\ldots R_{0,7}$ | 11、12、13、14、15、16、17 |
| A0 合计 | 1 个旧码 + 7 个当前码 | 8 个码 |

### 源码背景 · 未画出

LM 的 decode 输入有 `1 文本 + 8 旧回答 + 8 caller = 17` 项。这项输入结构只作背景，舞台只跟两行回答怎样拼成 A0。码本 0 的延迟是 0，另外七个码本晚一帧。因此完整输出帧取旧行的第一个码和当前行的其余码。这也解释第 2 步的首个输出为什么包含 prompt 的最后一帧。测试证明码的选择，不证明发音、输出质量或实时延迟。离线的 chunk ramp 不在本步实时拼接范围内。

### 接下来

第 4 步把三个拼好的帧送入同一个 Mimi session slot，推导先 160 ms、后 80 ms 的 PCM16。

来源：`sglang_omni/models/personaplex/architecture.py:14-24,36-39,112-115`；`sglang_omni/models/personaplex/timeline.py:16-18,323-333`；`tests/unit_test/personaplex/test_timeline.py:123-126`。

## 第 4 步 · PCM16 用同一把时间尺

> **一句话：** 前两帧回答变成 160 ms PCM16，后一帧变成 80 ms，图上长度按 2:1 画出。

### 图上是什么

- PCM16 用 2 字节存一个声音采样。TimedChunk 是带媒体时间的音频片段。
- 首个单元把 A0、A1 装成 `[2, 8]`。第 1 相解出 `2 × 1,920 = 3,840` 个采样，第 2 相写出 `3,840 × 2 = 7,680` 字节 PCM16，排在 0–160 ms。
- 后续单元把 A2 装成 `[1, 8]`。第 4 相解出 1,920 个采样，第 5 相写出 3,840 字节，排在 160–240 ms。两个单元也把回答文字交给客户端。
- 蓝色表示解码工作，橙色表示 PCM16 输出。两个 TimedChunk 框组成一条连续的媒体时间线。桌面用 400 和 200 单位，手机用 168 和 84，所以 160 ms 区间是 80 ms 的两倍。端点 0、160、240 与分段边界对齐。
- 合计是 `3 帧 = 5,760 个采样 = 11,520 字节 = 240 ms`。TimedChunk 在内部携带这些媒体区间，后续的 `AudioDelta` 只携带 PCM 字节，不携带时间戳。末尾问空输入会不会再做前向并补发一段。

### 公式

$$S_f=1{,}920f\qquad B_f=2S_f\qquad T_f=80f\ \mathrm{ms}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $f$ | 一个输出单元的回答帧数 | 2，然后 1 | 第 2 步的 `[2,8]` 和 `[1,8]` |
| $S_f$ | 这个单元的 PCM 采样数 | 3,840，然后 1,920 | 每帧 1,920 个采样 |
| $B_f$ | 这个单元的 PCM16 字节数 | 7,680，然后 3,840 | 每采样 2 字节 |
| $T_f$ | 这个单元的声音时长 | 160 ms，然后 80 ms | 每帧 80 ms |

### 代入图上的数

| 输出 | 采样 | PCM16 字节 | TimedChunk 区间 |
|---|---:|---:|---|
| A0 + A1 | $2\times1{,}920=3{,}840$ | $3{,}840\times2=7{,}680$ B | 0–160 ms |
| A2 | $1\times1{,}920=1{,}920$ | $1{,}920\times2=3{,}840$ B | 160–240 ms |
| 合计 | $3{,}840+1{,}920=5{,}760$ | $7{,}680+3{,}840=11{,}520$ B | 240 ms |

### 源码背景 · 未画出

`Code2WavHooks.append_batch` 按帧数分组处理已就绪单元，用每个 session 分配的 Mimi slot 解码，再把推进后的解码状态写回同一个 slot。它在内部 TimedChunk 上计算 `t_start_ms` 和 `duration_ms`，并同时发出 `text` 和 `pcm`。`PersonaPlexOutputConverter` 为非空文字产生 text delta，为非空 PCM 产生 audio delta；AudioDelta 本身不携带这些媒体时间戳。

公开 Mimi 测试证明形状和流式等价，不证明语音质量。公开 session 测试的 `(0 ms,160 ms)` 和 `(160 ms,80 ms)` 片段给出相同时间戳模式。本章不声称实时响应耗时或播放 benchmark。

### 接下来

第 5 步让空输入结束经过同一个已打开的回答，分开空 EOS 控制片段与 PCM16 交付，说明为什么没有新声音或 AudioDelta。

来源：`sglang_omni/models/personaplex/lm_session.py:166-181`；`sglang_omni/models/personaplex/session_hooks.py:34-38,67-69,195-267`；`sglang_omni/models/personaplex/mimi_decode_graph.py:131-175`；`sglang_omni/models/personaplex/realtime.py:55-111`；`sglang_omni/serve/realtime/projection.py:220-223`；`tests/unit_test/personaplex/test_mimi_streaming.py:60-83`；`tests/unit_test/personaplex/test_session_hooks.py:196-207`。

## 第 5 步 · 空输入结束不补发

> **一句话：** 空输入结束不做 LM 计算，也不增加声音采样；它发出空 EOS 控制片段，结束已打开的回答。

### 图上是什么

- flush 指 caller 输入结束后再补声音，EOS 是结束标记，不是声音。`response.done` 表示已经打开的回答结束；卡片在第 4 相写出这个事件和原因。结束前的卡片保留三次前向、三帧回答和已交付的 240 ms PCM16。
- 第 1 相到来 0 B 的空输入。第 2 相不做 LM 前向。第 3 相发出 `{text: "", pcm: b""}` 和 `eos = true`。这是空 EOS 控制片段，不是新的声音片段。
- 第 4 相发出 `response.done`，原因是 `input_audio_ended`，再展示事件链和计数。桌面计数仍是 0 次前向、0 个新帧、0 个补发采样和 0 个新声音事件；手机把同一记录缩成 0 前向、0 帧、0 采样和 0 事件。回答声音总长仍是 240 ms。
- 蓝色表示结束请求和空 EOS，橙色表示 response.done。第 5 相单独出现回顾。桌面最终链是 `空输入结束 → 不做 LM → 空 EOS → response.done`，手机缩成 `empty end → no LM pass → EOS → done`。两种布局都回顾首个两帧、后续一帧、`A0 = P cb0 + R0 cb1…cb7`，以及空输入结束不增加声音。

### 公式

$$J_{\mathrm{end}}=0\qquad S_{\mathrm{end}}=0\qquad B_{\mathrm{end}}=0$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $J_{\mathrm{end}}$ | 空输入后的新增前向数 | 0 | `finish_input` 跳过 build 和 result |
| $S_{\mathrm{end}}$ | 空输入后的新增声音采样数 | 0 | 空 PCM payload |
| $B_{\mathrm{end}}$ | 新增 PCM16 或补发字节数 | 0 | `pcm: b""` |

### 代入图上的数

| 记录 | 空输入前 | 空输入后 |
|---|---|---|
| LM 工作 | 已完成 3 次前向 | 新增 0 次前向 |
| 回答帧 | 已交付 3 帧 | 新增 0 帧 |
| 回答声音 | 已交付 240 ms | 仍是 240 ms，没有补发采样 |
| EOS payload | 尚未发出 | `{text: "", pcm: b""}`，`eos = true` |
| 客户端事件 | 已交付文字和声音 delta | `response.done`，新增 0 个声音事件 |

### 源码背景 · 未画出

`finish_input` 直接返回，不调用 build 或 result。空 codes 不进入 code2wav 的宽度分组，所以不会运行 Mimi 解码。hook 仍发出空 EOS TimedChunk。因为 PCM 为空，converter 不会产生新的 AudioDelta。本例已经用文字和声音打开回答，所以 converter 以 `input_audio_ended` 结束它。

这个部署的 capability 构造不支持 `response.cancel`。`conversation.item.truncate` 也不支持，因为 `Capabilities.supports_truncate` 默认是 false，这个 factory 没有覆盖它。本地停止按钮只能在本地静音，不能证明服务器取消或历史修复。

### 接下来

本部分到此收束。首个单帧单元返回两帧回答，后续单元返回一帧。A0 的码本 0 取 P，码本 1–7 取 R0。空输入结束不做 LM 前向，也不增加声音；回答在 240 ms 结束。

来源：`sglang_omni/models/personaplex/lm_session.py:79-83`；`sglang_omni/models/personaplex/session_hooks.py:195-267`；`sglang_omni/models/personaplex/realtime.py:55-145`；`sglang_omni/serve/realtime/types.py:109-132`；`tests/unit_test/personaplex/test_session_hooks.py:210-224`；`tests/unit_test/personaplex/test_realtime.py:118-119`。
