## 第 1 步 · 一块浮窗，五种模式

> **一句话：** 会话进行时，同一块浮窗画出五种模式之一：隐藏、录音、处理中、一句提示，或那张答案卡。

### 图上是什么

- **顶上的窗口**每一步都是同一个框，只换画的东西。
- **隐藏**什么都不画。**录音**画功能图标、波形和一行实时文字。**处理中**把波形换成五个加载点。
- **提示**画它自己的一行视图（`overlayNotice`），不是录音浮窗。**答案**在同一块窗口里画答案卡；浮窗和卡片共用这块浮窗。
- 下面的列表列出五种模式，高亮当前的一种。

### 代码里

模式就是一个字段 `overlayMode`，五个值：`ovHidden`、`ovRecording`、`ovWorking`、`ovNotice`、`ovAnswer`（`Voxt/overlay.go:15-22`）。选哪一个由会话快照在 `overlayModeNow` 里决定（卡片、提示、正在录音、其他实时状态，或隐藏；`Voxt/session_overlay_window.go:104-132`）。画的时候按模式分发：`ovNotice` 画 `overlayNotice`，`ovAnswer` 画 `overlayCard`，其余画 `overlayPill`（`overlay.go:119-140`）。浮窗和卡片共用一块 overlay 窗口，所以 `sessionOverlayWindowOptions` 把 `StateKey` 留空（Transcribe 保留卡片时，它的浮窗会挪到一块小二号窗口，`pillModeNow`，`session_overlay_window.go:145-165`）。

### 接下来

没有文字、设置又把实时文字放在一行时，浮窗最小。第 2 步把这个面加起来。

## 第 2 步 · 空的单行浮窗 148 × 48

> **一句话：** 单行设置、没有标题、时间或 app 名时，空的浮窗宽 148、高 48。

### 图上是什么

- **这个面是特例**：要 `Overlay.LiveLines` 关（单行）、没有实时文字、而且是最小一行：没有功能标题、没有时间、没有 app 名、没有胶囊。
- **一行**是图标槽 16、间隔 10、波形槽 94：16 + 10 + 94 = 120。
- **内边距**两边各 14：宽 120 + 14 + 14 = 148。**高**是一行 28，加上下各 10：28 + 10 + 10 = 48。
- 默认设置不是这个形状；第 3 步看多行默认。

### 代码里

几何在 `Voxt/internal/overlay/layout/layout.go`：`IconSlot = 16`、`Gap = 10`、`WaveSlotW = 94`、`RowH = 28`、`PillPadX = 14`、`PillPadY = 10`（`:41-50`），`PillW = RowW + 2*PillPadX`、`PillH = RowH + 2*PillPadY`（`:51-52`）。这是单行、无文字那一支：`model.Width = row + 2*PillPadX`、`model.Height = PillH`（`Voxt/overlay_size.go:180-183`）。一行不总是 120：`recordingPillRow` 会加功能标题、时间、app 名（`SceneText`）和胶囊（`overlay_size.go:45-83`）；有文字时宽度取这一行和文字中较宽的一个（文字最多 `LiveTextW = 260`）再加 40，所以一行更宽时不受 300 限制（`layout.go:129-141`、`overlay_size.go:192-207`）。默认 `Overlay.LiveLines` 是开的（`Voxt/internal/settings/settings.go:386`），所以多数用户看到的是下一步的多行面。

### 接下来

默认在出字前就留一行。第 3 步看那个面怎样长高。

## 第 3 步 · 默认多行面：500 × 76，再长高

> **一句话：** 默认多行设置下，浮窗还没出字就有 500 宽、76 高，之后每行加 16，最多十行。

### 图上是什么

- **还没出字**时浮窗已经是 500 宽、76 高；它先留一行，第一个字出来时不再跳大小。
- **每多一行**加 16：一行 76，三行 108，十行 220。
- **超过十行**框就不再长高，文字在框里滚动；第 4 步画这个。
- **改成单行时**：宽取一行和文字（最多 260）中较宽的一个再加 40；一行还可以加标题、时间、app 名。

### 代码里

`Overlay.LiveLines` 开着时，`overlay_size.go:170-185` 设 `model.Width = layout.LinesW`（`LinesTextW = 480` 加两边 `LivePadX = 20`，所以 500），`model.Height = layout.LinesHeight(textHeight)`；没有文字或只有提示时用 `LinesHeight(0)`，即 `RowH + LiveGap + max(0, LineH) + 2*LivePadY = 76`（`Voxt/internal/overlay/layout/layout.go:143-148`）。`LinesMax = 10`（`:70-72`）。超过十行不会再长高，文字在框里滚动（第 4 步）。单行那支用 `LiveWidth(row, text) = max(row, min(text, LiveTextW)) + 2*LivePadX`（`layout.go:134-140`）。

### 接下来

超过十行，文字在框里滚动、跟着最新的字。第 4 步看往上翻到前面的行。

## 第 4 步 · 超过十行，框里滚动

> **一句话：** 多行面每行加 16，最多十行、220 高。再多就把全部文字放进滚动框，跟着最新的字；往上翻能看前面的行。

### 图上是什么

- **八行**时框高 188：28 + 8 + 8 × 16 + 12 + 12。
- **十行**时高 220：28 + 8 + 10 × 16 + 12 + 12。这是它最高的样子。
- **跟着末尾时**最新的字在底部，可见窗口是最后十行；前面的行还在，就在窗口上方。
- **往上翻时**窗口显示前面的行，右边滚动条的滑块也往上。
- **翻上去以后新字照样进来**：总行数从 12 涨到 13，但窗口停在 1–10 行，所以窗口下方的行数从 2 涨到 3。
- 每行右边的编号是它在所说文字里的位置，能看到窗口在同一批行上移动。

### 代码里

`LinesHeight` 把量到的高度封顶在 `LinesMax*LineH = 160` 像素：`lines := min(int(math.Ceil(float64(text))), LinesMax*LineH)`，再算 `RowH + LiveGap + max(lines, LineH) + 2*LivePadY`，所以框长到 `28 + 8 + 160 + 24 = 220` 就停（`Voxt/internal/overlay/layout/layout.go:143-148`；`LinesMax = 10` 在 `:69-72`）。`liveLines` 把全部文字放进一个 `ui.Scroll` 框，`MaxHeight = LinesMax * LineH`；`follow` 为真时跟着最新的字，而 `follow` 由上一帧是否在末尾决定（`l.follow = l.st.Y >= l.st.MaxY-1`），所以滚轮往上就把跟随停住，文字停在你翻到的地方。滚回末尾会继续跟随（`Voxt/overlay_face.go:198-229`）。`TestLiveLinesScroll` 先往上翻、再补新字，断言视图没有移动；然后滚到末尾，断言又开始跟随（`Voxt/live_text_test.go:341-380`）。`behavior.md §5.18g` 写的是同一件事：超过十行时滚轮可以往上翻看前面的话。文字超出后浮窗不再让鼠标穿透，滚轮才够得到它。这一步不展开滚动视图怎样在屏幕上裁切行、滚轮事件怎样送达；只讲跟随末尾的规则。

### 接下来

框可以很高，但字可能比人读得还快地冒出来。第 5 步看速度，还有模型写完后的尾巴。

## 第 5 步 · 速度，以及模型写完后的尾巴

> **一句话：** 实时文字每秒走 30–160 个字；模型写完以后，剩下的按 max(2 × 剩余, 160) 每秒补上。

### 图上是什么

- **实时速度**：速度是剩余除以一个追赶秒，夹在 30–160，每 33 毫秒一帧。还剩 140 时是每秒 140，约每帧 +5。
- **模型写完以后**速度是 `max(2 × 剩余, 160)`。还剩 140 时是每秒 280，所以下一帧加 9：200、209、218，往后。
- **这个尾巴**（140 个字）24 帧走完，约 0.79 秒。测试对长答案允许到 2.4 秒。

### 代码里

`Voxt/overlay_stream.go` 设 `revealFrame = 33 ms`、`revealMin, revealMax = 30.0, 160.0`、`revealCatchUp = time.Second`（`:16-21`）。`revealRunes` 算 `rate = min(max(left/revealCatchUp, revealMin), revealMax)`；模型不再实时时改用 `rate = max(2*left/revealCatchUp, revealMax)`，每次加 `round(rate*dt)`（`:27-35`）。驱动每 `revealFrame` 用当前显示数调用一次（`Voxt/session_overlay_stream.go:72`）。`overlay_stream_test.go:74-87` 在模型结束后推进 2.4 秒，要求长答案全部显示：通用尾巴上限是 2.4 秒，不是一秒。这个节拍来自 #3836：快的模型块多，卡片每块都跳。

### 接下来

有时浮窗在出字前要等。第 6 步看两种等待和实际显示的字。

## 第 6 步 · 浮窗在等什么

> **一句话：** 等待提示从会话开始 0.4 秒后才出现；麦克风还没启动时写“正在启动麦克风…”，模型加载时只有图标。

### 图上是什么

- **从会话开始 0.4 秒**：短等待不值得提，浮窗保持普通样子。
- **WaitMic（第 1 相）**：浮窗文字行写“正在启动麦克风…”。它的意思是采集还没开始、还没有音频，所以现在说的话会丢；不是测到了安静。
- **WaitModel（第 2 相）**：浮窗文字行是空的，画启动图标，图标的读屏标签是“正在加载语音模型…”。录音照常，模型好了文字再来。
- 两个虚线框是解释，不是浮窗内容。

### 代码里

`pillLineFor` 把提示放进浮窗文字行（`Voxt/session_overlay_state.go:231-248`）；只有 `WaitMic` 才显示 `uitext.WaitTextFor`。文字是 `WaitMic` 的“正在启动麦克风…”和 `WaitModel` 的“正在加载语音模型…”（`Voxt/internal/uitext/session.go:102-115`）；后者是启动图标的读屏标签，不是浮窗文字行。`WaitMic` 是“麦克风还没给音频（`capture.started` 没来）”，`WaitModel` 是“语音模型还在启动……录音照常，好了以后整段送过去”（`Voxt/internal/session/wait.go:11-19`）。400 毫秒是 `Config.WaitNote`，从会话开始计时（`waitTimer`，`wait.go:58-66`；`DefaultWaitNote = 400 ms`，`session.go:373`），不是每次等待重新起算。

### 接下来

快到上限时浮窗也会说话。第 7 步看两种上限提醒，分成两个例子。

## 第 7 步 · 上限提醒，两个分开的例子

> **一句话：** 时长上限在最后 60 秒倒数；只有上传上限时从提前 30 秒起提醒；一段录音里两者不会同时触发。

### 图上是什么

- **只有时长的例子**：10:00 时长上限、没有上传上限。最后 60 秒浮窗倒数：0:42，然后 0:41，然后 0:40。10:00 的上限会在任何 13:00 上传提醒之前就停掉录音。
- **只有上传的例子**：没有时长上限。上传大小提前 30 秒起，浮窗说声音会分段；超过后说已超出，仍分段。
- **两个都快到**：先显示时长提醒。固定测试把两个上限都设成 13:00，得到的是时长提醒。

### 代码里

`limitNoteFor`（`Voxt/session_overlay_state.go:251-264`，#3840）在不是录音时返回空。然后按顺序检查：时长上限剩不到 60 秒（带剩余时钟）、上传大小已超过、上传大小剩不到 30 秒。`overlay_limit_test.go:28-38` 的上传例子用 `MaxLen=0`（没有时长上限），“两个都快到”的例子（`13:00` / `13:00`）返回时长提醒。数值（10:00、9:18、13:00、12:40、13:05、340／200）都是构造的，放在 `src/voxt/numbers.ts`。

### 接下来

下一页打开每个开关背后的那张设置纸，这些上限就在那里设。
