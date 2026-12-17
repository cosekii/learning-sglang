## 第 1 步 · 谁在用麦克风

> **一句话：** Voxt 只问哪些 app 在用麦克风，留下其中的会议 app，再读浏览器的前台标签；它不听声音，麦克风这一步不要权限，浏览器标签要辅助功能。

### 图上是什么

- 五个进程，逐个出现 `会问` 或 `不问` 的小框。
- `Zoom` 的会议进程 `aomhost` 在跑：**会问**。
- `Zoom · 试麦克风` 没有会议进程：**不问**。
- `Chrome` 前台标签是 `meet.google.com`：**会问**。
- `Chrome` 前台标签是一份文档：**不问**。
- `WeChat`：**不问**，它不是会议 app。
- 副标题写明麦克风检查不听声音、不要权限，浏览器前台标签用辅助功能读。

### 代码里

原生会议 app 按 bundle id 匹配，列表里有 Zoom、Teams、腾讯会议、飞书、钉钉、企业微信、Slack、Discord 和 Webex（`Voxt/internal/meetdetect/meetdetect.go:21-44`）。浏览器只有前台标签的域名是会议网页时才算，和 `web` 表比对（`meetdetect.go:49-60,178-200`）。Zoom 只有它的会议进程（`aomhost`、`CptHost`）在跑时才算会议，这也排除了它设置里的试麦克风（`meetdetect.go:62-89`）；Voxt 把这些进程名当会议线索，不把它当会议本身，检查通过就提供录制。微信特意不在原生列表里，因为它会发语音消息，每条都会问（`meetdetect.go:38-39`）。录音进程列表来自 helper 的 `mic.watch`；app 把要查找的 Zoom 进程名一起传过去（`Voxt/meeting_detect.go:102-118`）。不听音频，所以麦克风这一步不涉及麦克风或屏幕权限。浏览器的前台标签用辅助功能读（`browser.url`，`Voxt/docs/helper-protocol.md` §4）；还没给辅助功能时，读标签会失败，浏览器会在录音期间重试而不是马上问（`Voxt/meeting_detect.go:235-239`）。

### 接下来

一个进程成为会议候选以后，卡片会问要不要开始。第 2 步画这张卡片。

## 第 2 步 · 卡片只问一次

> **一句话：** 屏幕左边一张卡片问一次，不抢焦点；八秒后缩成一行，同一个 app 要离开麦克风两分钟才会再问。

### 图上是什么

- 卡片出现在屏幕里的左边，不抢焦点。
- 展开时写着 app 名，给出 `开始记录`；菜单里是 2 分钟后再问、自动开始、不再提醒、检测设置。
- 八秒没有鼠标，卡片缩成 40 px 的一行，只写 app 名；鼠标移上去又展开。
- 小叉只关掉这一场。
- 已经决定过的 app，要离开麦克风 2 分钟才会再问。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 8 秒 | `meetingAskRest`：没有鼠标多久后缩成一行 |
| 2 分钟 | `meetingAskLater`：「2 分钟后再问」 |
| 2 分钟 | `Quiet`：离开麦克风多久才会再问同一个 app |
| 40 px | 缩起那一行的高度 |

### 代码里

卡片的时间是 `meetingAskRest` = 8 秒和 `meetingAskLater` = 2 分钟（`Voxt/meeting_detect.go:28-34`）；`restMeetingAsk` 在休息时间后把它缩小（`meeting_detect.go:327-333`）。缩起的高度是 40（`Voxt/meeting_ask_view.go:15-18`）。`Detector.Settle` 记下用户已经决定，app 要离开麦克风 `Quiet` = 2 分钟后才重新成为候选（`internal/meetdetect/meetdetect.go:99-101,312-321`）。菜单项和「只关这一场」的叉见 `Voxt/docs/behavior.md` §9.27。

### 接下来

会议 app 或浏览器成为候选以后，并不是每个都马上问。第 3 步画各类 app 要等多久。

## 第 3 步 · 按 app 决定等多久

> **一句话：** 带会议进程的 Zoom 马上问，其他会议 app 等一秒钟，聊天 app 等两分钟麦克风时间。

### 图上是什么

- 三条道以不同速度填满。
- `Zoom · 会议进程`：马上问，条已经满了。
- `Teams · Webex`：在一秒内填满。
- `Feishu · Slack · Discord`：只累计在用麦克风的时间。开 30 秒填到四分之一；停 45 秒仍停在 30 秒；再开就走到 120 秒。
- 离开麦克风满 2 分钟，聊天的计数清零回 0 秒；聊天 app 从不自动开始会议。
- 这个等待在 11-25 之前是 3 秒。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 0 秒 | 确认的 Zoom 会议进程跳过等待 |
| 1 秒 | `Hold`：其他会议 app 要先录多久 |
| 2 分钟 | `ChatHold`：聊天 app 要攒的麦克风时间 |
| 2 分钟 | `Quiet`：离开麦克风多久就清零 |
| 30 秒 | 构造：例子里聊天 app 用麦克风的时间 |
| 45 秒 | 构造：短于 `Quiet`，所以 30 秒被保持 |
| 120 秒 | `ChatHold` 是真实门槛；构造的样本刚好攒到它 |

### 代码里

`Hold` 是 1 秒；注释记着 11-25 之前是 3 秒（`internal/meetdetect/meetdetect.go:105`）。确认的会议进程跳过等待（`meetdetect.go:232,291-293`）。聊天 app 的等待是 `ChatHold` = 2 分钟，按它们自己的麦克风时间累加，短于 `Quiet` = 2 分钟的静音不会清掉这段累计；离开满 `Quiet` 或更久，已用的时间会被删掉，计数从 0 重来（`meetdetect.go:111-118,222-306`）。`IsChat` 列出飞书、钉钉、企业微信、Slack、Discord（`meetdetect.go:114-118`）。聊天 app 从不自动开始会议，所以一条长语音也不会开一场会（`behavior.md` §9.27）。

### 接下来

会议录起来以后，Voxt 还要知道它什么时候结束。第 4 步先看由哪个说话检测器决定安静计时。

## 第 4 步 · 谁来判定说话

> **一句话：** 实时转写打开 Silero 流时，由 Silero 的说话概率判定；每次听到说话就把 `heard` 设为当前时间，于是 `Quiet` 清零。没打开 Silero 流的音轨走第 5 步的房间底噪规则。

### 图上是什么

- 上面板 `WITH SILERO STREAM · tr.silero = true`（中文 `有 SILERO 流 · tr.silero = true`）画实时识别和安静计时。
- 实时音轨推入 10 毫秒小帧；Silero 每 512 个样本（32 毫秒）给一个说话概率，和 0.5 比较。
- 构造的柱子是 0.07、0.64、0.88、0.09、0.06；达到或超过 0.5 的柱子是说话（蓝色），低于的灰色。
- 安静计时依次读 `已安静 32 毫秒`，第一根说话柱后变 `已安静 0 毫秒`，第二根说话柱后仍是 `0 毫秒`，再变 `32 毫秒`、`64 毫秒`。
- 公式是 `Quiet = Elapsed − heard`；听到说话时 `live.spoke()` 改变，`noteSpeech()` 把 `heard = Elapsed`，`Quiet` 回到 0；手机面板把这句缩成 `noteSpeech() 把 heard = Elapsed → 安静 0`。
- 下面板画没有 Silero 的路：桌面写 `NO SILERO STREAM · tr.silero = false`、`Speech → energy VAD fallback (Ch. 3 Step 8)`、`Quiet → room-floor rule → Step 5` 和 `track.go skips floor.heard when tr.silero is true`；手机面板用更短的行保留同一条路（`没有 SILERO 流 · tr.silero = false`、`Speech → 能量 VAD`、`Quiet → 房间底噪（第 5 步）`），不写章节回指。
- 明确的时间跳变后安静计时读 `已安静 5 分钟 = 300 秒`，桌面卡片问 `会议结束了？`（英文桌面 `The meeting ended?`，手机英文 `Meeting ended?`）并给 `结束记录`。
- 脚注：概率是构造的；32 毫秒小块来自 512 个样本 ÷ 每秒 16,000 个。

### 公式

$$ \text{说话}(c) \iff p(c) \ge 0.5 $$
$$ \text{安静}(t) = \max(\text{已过时间}(t) - \text{heard},\ 0) $$
$$ \text{听到说话时} \quad \text{heard} = \text{已过时间} $$
$$ 512 \div 16{,}000 = 0.032\text{ 秒} = 32\text{ 毫秒} $$
$$ \text{问结束} \iff \text{安静} \ge 300\text{ 秒} $$

### 代入图上的数

| 符号 | 值 | 从哪来 |
|---|---|---|
| $p(c)$ | 第 $c$ 块的说话概率 | 0.07、0.64、0.88、0.09、0.06（构造）来自 Silero 流；`speech.go:78-94` |
| $c$ | 一个 512 样本小块 | 512 个样本 = 32 毫秒；`VADTuning{Chunk: 512}`（`internal/omni/models.go:288`），512 ÷ 16,000 = 32 毫秒 |
| $\text{说话}(c)$ | 第 $c$ 块算不算说话 | $p(c) \ge 0.5$；阈值来自 `VADTuning{Threshold: 0.5}`（`models.go:288`） |
| 说话小帧 | 10 毫秒 | `speechFrame`（`internal/meeting/speech.go:9`） |
| $\text{安静}(t)$ | 安静计时 | $\max(\text{已过时间}(t) - \text{heard}, 0)$；`track.go:109-112` |
| $\text{已过时间}(t)$ | 会议时间线 | 构造的块末：32、64、96、128、160 毫秒；`manager.go:523-528` |
| $\text{heard}$ | 最后一次说话的时间 | `noteSpeech()` 把它设为 $\text{已过时间}$（`track_transcribe.go:134-136`） |
| 每根柱后的安静 | 32、0、0、32、64 毫秒 | 本段上 `(i + 1) × 32 毫秒 − 最后一次说话结束` |
| 安静到问 | 5 分钟 = 300 秒 | `meetingQuietAsk`（`Voxt/meeting_detect_end.go:16-18`） |

### 代码里

有 VAD 模型时（`ta.VADModel`，否则 `m.cfg.VAD`），`newTrackTranscriber` 打开 Silero 流并设 `tr.silero = vadStream != nil`，再用它构造 `Live.Speech = NewSpeech(asr.SampleRate, vadStream)`（`Voxt/internal/meeting/track_transcribe.go:65-78,92`）。`Speech.Push` 按 10 毫秒小帧前进（`speech.go:9,48-74`）；`frameSpeaking` 里 Silero 流每 512 个样本给一个概率，任一 `p >= s.model.Threshold()`（`VADTuning` 里是 0.5，`Voxt/internal/omni/models.go:288`）就把该帧记为说话（`speech.go:76-102`）。`onPCM` 在 `Push` 前后检查 `tr.live.spoke()`；`tr.silero` 为 true 且说话变了时，`noteSpeech()` 把 `heard = m.timeline.Elapsed()`（`track_transcribe.go:127-136`；`manager.go:523-528`）。`track.go:109-112` 只在 `!tr.silero` 时调用 `floor.heard`，并重算 `Quiet = max(Elapsed - heard, 0)`。`followRecordedMeeting` 在 5 分钟时问（`meeting_detect_end.go:16-18,46-62`）。图上的柱子和逐块安静读数是构造的；`Feed` 调用失败时 `frameSpeaking` 会标 `modelBroken` 并用能量检测（本图没画）。

### 接下来

没打开 Silero 流的音轨走兜底。第 5 步画 `Quiet` 的房间底噪规则。

## 第 5 步 · 安静的五分钟（没有 Silero 的兜底）

> **一句话：** 没有 Silero 流时，说话是比房间 30 秒底噪高 8 dB、持续 0.25 秒；连续五分钟没检测到说话就问会议是不是结束了。

### 图上是什么

- 标题写 `NO SILERO · FIVE QUIET MINUTES`（中文 `没有 SILERO · 安静的五分钟`），标明这是没有 Silero 的规则；有 Silero 流时走第 4 步。
- 一条构造的音量波形随游标前进逐根出现，画在两条线下面：房间底噪，和 `底噪 + 8 dB`。
- 底噪每个样本都重算一次：取最近 30 秒音量的第 20 百分位。这段构造的窗口假设它前面 30 秒是安静的房间（0 dB），所以底噪是 0 dB、线在 8 dB。每根柱子是一段 100 毫秒的音量。
- 第一根越过线的样本只是「预备」；之后每根加 100 毫秒，第 4 根用 300 毫秒的分格时间越过 250 毫秒门槛（索引 7，第 8 根），只有它是说话。低于线的样本一律返回 false，永远不是说话。
- 波形有 24 根、每根 100 毫秒，共 2.4 秒。最后一根说话在索引 7（第 8 根），所以游标走到末尾时可见的安静是 16 根 × 100 毫秒 = 1.6 秒，图上写 `已安静 1.6 秒`。随后图上明确跳一下时间（不按比例）到五分钟后的状态。
- 说话串前面那根孤立高柱、以及安静段里那根，音量高但不算说话。
- 到 5 分钟，卡片问会议是不是结束了，并给出 `结束记录`。
- 图上还写着：麦克风自己就有 −32 到 −42 dBFS 的底噪；每 1000 分钟误报在 6 dB 时 352 次、8 dB 时 7 次；模拟 1200 段 5 分钟没有误报，高出 15 dB 的话 5 秒内听到。

### 公式

$$ \text{底噪}(t) = [t-30\text{ 秒}, t] \text{ 内音量的第 20 百分位} $$
$$ \text{说话}(t) \iff \text{音量} \ge \text{底噪} + 8\text{ dB，持续 } 0.25\text{ 秒，停顿} \le 0.3\text{ 秒} $$
$$ 3 \times 100\text{ 毫秒} = 300\text{ 毫秒（分格）} \ge 250\text{ 毫秒（门槛）} $$
$$ \text{问结束} \iff \text{连续 } 300\text{ 秒未检测到说话} $$

### 代入图上的数

| 符号 | 值 | 从哪来 |
|---|---|---|
| 底噪窗口 | 30 秒 | `quietFloorWindow` |
| 底噪百分位 | 第 20 | `quietFloorPct` |
| 高出底噪 | 8 dB | `SpeechOverFloorDB` |
| 说话持续 | 250 毫秒 | `speechHoldMin` |
| 允许停顿 | 300 毫秒 | `speechGapMax` |
| 安静到问 | 5 分钟 | `meetingQuietAsk` |
| 样本间隔 | 100 毫秒 | 本图构造 |
| 波形长度 | 24 × 100 毫秒 = 2.4 秒 | 本图构造 |
| 最后一根说话 | 索引 7（第 8 根） | 本段波形 |
| 可见安静 | 16 × 100 毫秒 = 1.6 秒 | 游标末尾减索引 7 |
| 时间跳变 | 1.6 秒 → 5 分钟，不按比例 | 图上明确画出 |
| 前面的安静 | 30 秒 0 dB | 构造假设；底噪是重算的，不是固定值 |

### 代码里

在没有 Silero 流的音轨上（`tr.silero = false`），`followRecordedMeeting` 在 `meetSnap.Quiet` 到 `meetingQuietAsk` = 5 分钟时问（`Voxt/meeting_detect_end.go:16-18,46-62`）。`Speech` 用 `model == nil` 构造，实时说话判断退回能量检测 `vad.NewDetector`（`internal/meeting/speech.go:27-37,76-102`），`track.go:109-112` 运行 `roomFloor.heard`：它留着最近 30 秒的音量，每个样本都重算一次第 20 百分位作底噪；第一根越过 `底噪 + 8 dB` 的只会预备，后面的样本把时间加进总数，到 250 毫秒才算说话，最多 300 毫秒的停顿不清零（`internal/meeting/quiet.go:26-79`）。本图移植了整个调用（含底噪重算），并在窗口前补了 30 秒 0 dB 作一个写明了的教学假设；helper 回放用的是 50 毫秒的音量（`quiet.go:21-25`）。图上这 2.4 秒不是五分钟回放：五分钟那个状态是单独、明确画出的时间跳变，图里不用柱子的位置换算分钟。8 dB 是拿 helper 的 50 毫秒音量回放定出来的：10 dB 时高出 −35 dBFS 噪声约 7 dB 的轻声最多漏听 8.5 秒；每 1000 分钟误报在 6 dB 时 352 次、8 dB 时 7 次（`quiet.go:21-25`）。1200 段模拟和 15 dB 的例子在 `behavior.md` §9.27。有 Silero 流时，由 `noteSpeech` 用实时说话设置 `heard`（第 4 步），`track.go:109-112` 不调用 `roomFloor.heard`。

### 接下来

这一部分到这里结束。接下来看为评测送出的是什么：先看一份条目要哪三样。
