## 第 1 步 · 按键变成一条消息

> **一句话：** 默认右 Option 被 Swift helper 认出后，变成一行 `hotkey.event` JSON 消息；Go app 在没有听写运行时把它路由为开始 Transcribe。

### 图上是什么

- 画面分相形成：先出现按键，再是 helper，再是消息框；三个字段逐行到达，随后 Go app 以「空闲」出现，消息到达后把它变成「开始」。蓝色只表示消息和它走的路线。
- 你按一下 `Right ⌥`：右 Option，默认的 Transcribe 快捷键。左 Option 不匹配这个默认绑定。
- Swift helper：听按键的辅助程序。它认出这次点击，不在这步采集声音。
- 一条 JSON 消息：JSON 给每项信息附上名字和对应内容。图里分三行读出三个字段，右边配上大白话，实际传输仍是一行；蓝色框和箭头表示消息从 helper 到 Go app。
- `hotkey.event`：`method` 字段的值，说明这是一条快捷键消息。
- `transcribe/0`：`binding` 字段的值，表示 Transcribe 的第 1 个绑定，编号是 0，也就是本例的默认听写键；程序从 0 开始给绑定编号。
- `trigger`：`phase` 字段的值，表示按一下这个动作已经发生，不是长按过程中的按下或松开。
- Go app：主程序。`Transcribe` 就是听写；本例此前没有听写运行，所以路由结果是 `Start Transcribe`。

### 对应关系

$$
K \xrightarrow{H} M \xrightarrow{R} A
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $K$ | 一次右 Option 点击 | 本步构造的输入 |
| $H$ | Swift helper 识别快捷键 | `HotkeyTap.decide` |
| $M$ | 一条 `hotkey.event` 消息 | helper 写往 app 的通知 |
| $R$ | Go app 的热键路由 | `hotkey.Route` |
| $A$ | 开始 Transcribe 的动作 | 空闲状态收到 `trigger` 后的路由结果 |

### 代入图上的数

1 次按键经过 2 个程序，形成 1 条快捷键消息，得到 1 个开始动作。这些数量来自本步构造的一次路线，不是性能测量，也不表示每次按键在任何状态下都会开始听写。

### 消息里还有什么

helper 每写一行 stdout，就发送一个 JSON 消息。`hotkey.event` 是通知：它报告一件事，不需要 app 回答。图上只抽出三个字段来讲路线；真实事件还带 `behavior`、helper 单调时钟里的 `t`，并可带 `heldMs`、前台 app 和配置 `generation`。公开 fixture 的一条同类型消息包含 `binding: transcribe/0`、`phase: trigger` 和 `behavior: tap`。

本步把权限视为已经可用，只画成功路线。没有权限时怎样重试、普通组合键怎样走 Carbon 备用路线，以及录音中再按一下为什么变成停止，都留给后续步骤。Go app 开始 Transcribe 后，session 进入 `Recording`，再向 helper 发 `capture.start` 采集麦克风。因此声音在开始动作之后进入，不在这行快捷键消息里。

### 接下来

这一步能开始听写，是因为当时没有 session 在跑。下一步保持同一个键，只改变 session 的状态，看路线怎么跟着变。

### 源码出处

公开基线：<code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>，路径均相对该仓库。

- 默认 Transcribe 快捷键为 `RightOption`、触发方式为 tap：<code>Voxt/internal/settings/<wbr>settings.go:357,<wbr>379</code>；绑定 ID 的组成：<code>Voxt/internal/hotkey/<wbr>hotkey.go:282,<wbr>304</code>。
- helper 识别事件并发出 `hotkey.event`：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:240-250,<wbr>269-274</code>。
- 一行一个 JSON、helper 到 app 走 stdout：<code>Voxt/docs/<wbr>helper-protocol.md:9-13</code>；通知没有 `id`：同文件 `18-24`；事件字段：同文件 `88-97`。
- Go 事件结构：<code>Voxt/internal/helper/<wbr>proto/hotkey.go:113-127</code>；app 接收通知：`Voxt/helperlink.go:140-152`。
- 空闲状态收到 `trigger` 后返回 `Start`：<code>Voxt/internal/hotkey/<wbr>route.go:114-121</code>；对应测试：<code>Voxt/internal/hotkey/<wbr>hotkey_test.go:419</code>。
- Transcribe 初始状态为 `Recording`：<code>Voxt/internal/session/<wbr>run.go:192-202</code>；向 helper 发 `capture.start`：<code>Voxt/internal/session/<wbr>helperio.go:20-35</code>。
- 同类型公开 fixture：<code>Voxt/helper/Fixtures/<wbr>hotkey.jsonl:3</code>。

## 第 2 步 · 一个键，四种 session 状态

> **一句话：** Go app 先看 session 处在什么状态，再决定这个键做什么：空闲时开一个 session，录音时停止，忙时先等，答案还在到达时再开一个 session。

### 图上是什么

- 四行是路由器认识的四种状态：`IDLE`、`RECORDING`、`BUSY`、`COMPOSING`。表格按相位一行一行填，刚出现的那一行有蓝边框。两列是两个键：听写键和取消键。
- `IDLE`：没有 session，或者上一个已经结束。听写键开一个 session（`START`）。取消键在这里什么都不做，按键照常送给前台 app。
- `RECORDING`：麦克风开着。Strict 快捷键关着（默认）时，任何听写绑定都让它停止（`STOP`），session 接着去识别。取消键放弃整个 session。第 3 步再看 Strict 快捷键开着时改了什么。
- `BUSY`：app 正在识别或交付。听写键先等，只有取消键有动作。
- `COMPOSING`：答案卡还在流出。听写键开一个新 session，旧答案在后台自己写完。取消键放弃这个还在流的 session。
- 开始、停止、取消是这张表里的三个动作；每个格子下面用大白话写这个动作做了什么。

### 对应关系

$$
A=\mathrm{Route}(E,P,H,S,F)
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E$ | 按键事件：一个绑定和一个相位（`trigger`、`down` 或 `up`） | helper 发出的 `hotkey.event` |
| $P$ | session 相位：`Idle`、`Recording`、`Busy` 或 `Composing` | Go session |
| $H$ | 发起这次 session 的长按绑定（`""`：没有） | session |
| $S$ | 开着 Strict 快捷键时，发起 session 的那个功能（`""`：关） | 设置 |
| $F$ | 这次录音计划里的 Return 结束是否开着 | 录音计划 |
| $A$ | `start`、`stop`、`cancel` 或什么都不做 | Route 的 `Decision.Action` |

### 代入图上的数

四种 session 状态和两个键组成表里的八个格子。

| $P$：session 状态 | 听写键按一下 | 取消键按一下 |
|---|---|---|
| `IDLE` | `start` | 什么都不做；按键照常放行 |
| `RECORDING` | `stop` | `cancel` |
| `BUSY` | 先不动 | `cancel` |
| `COMPOSING` | `start` | `cancel` |

这些数量只是这张构造出来的表，不表示每种状态出现多频繁。同一个按键仍然只是一次事件，只有 session 状态改变答案。

### 源码里的检查与省略

`Route` 先处理特殊键。Return 结束绑在一个 finish id 上，只有 `Recording` 且 Return 结束开着时才停止；粘贴上一条在 `Idle` 粘贴，录音中只有它自己的组合键是 Return、而且 Return 结束开着时才停止，否则等。这四条特殊键路线在第 4 步画出。取消键在状态不是 `Idle` 时都取消。会话槽位的键在 `Idle` 或 `Composing` 时开始或切换那个槽位。Note 键开一条笔记。

表里也省略了共同停止的一部分：`Idle` 和 `Composing` 下，按一下、双击、长按都能开始；长按在 `down` 开始，在它自己的 `up` 停止。`Recording` 时打开 Strict 快捷键，只有发起 session 的那个功能的键能停；第 3 步比较这个开关关和开。这些规则改变哪个绑定会触发，不改变四行的读法，所以舞台只留两个常见键。

没有 `active`（既没在录音，也没卡片在显示）时，helper 根本不判断取消键，取消键会送给前台 app。这就是 `idle` 格里写的「按键照常放行」。

### 接下来

这张表在录音时把每个听写键都看成一样。有一项设置 Strict 快捷键，把停止缩小到发起这个 session 的那个功能。下一步用同一段录音比较它关着和开着。

### 源码出处

公开基线：<code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>，路径均相对该仓库。

- 四种路由相位和动作：<code>Voxt/internal/hotkey/<wbr>route.go:5-35</code>。
- 用文字写的路由规则：<code>Voxt/internal/hotkey/<wbr>route.go:58-77</code>；表本身：<code>Voxt/internal/hotkey/<wbr>route.go:83-135</code>。
- 事件相位 `trigger`、`down`、`up`：<code>Voxt/internal/helper/<wbr>proto/hotkey.go:44-50</code>。
- 表格测试：<code>Voxt/internal/hotkey/<wbr>hotkey_test.go:426,<wbr>476,<wbr>500,<wbr>606</code>。
- 没有 `active` 时不判断取消键：<code>Voxt/docs/<wbr>helper-protocol.md:115</code>。

## 第 3 步 · Strict 快捷键只让发起录音那个功能的绑定停止录音

> **一句话：** Strict 快捷键关着时，另一个功能的听写键也能停止录音；开着时这个键什么都不做，只有发起录音那个功能的绑定能停。两种情况下 session 都还是原来那个功能，落到光标的也是同一个结果。

### 图上是什么

- 两幅图从同一段构造的 Transcribe 录音开始：状态条写 `Transcribe · RECORDING · mic on`。两个绑定是 `transcribe/0`（Transcribe 自己的默认听写键）和 `rewrite/0`（另一个功能 Rewrite 的听写键；Rewrite 用来改写你说的话）。两幅图只差 `Strict shortcuts` 这项设置，它默认关。
- 左图 `Strict 快捷键：关（默认）`：`Rewrite 键 · rewrite/0` 这一行出现，上面标着 `按 · 另一个功能的听写键（Rewrite = 改写文字）`。路由回答 `路由：停止`，规则行是 `另一个功能 · 任何听写键都能停`。状态条变成 `Transcribe · 录音已结束`，结果框 `光标处：“中午见。”` 出现。
- 右图 `Strict 快捷键：开`：同一个 `Rewrite 键 · rewrite/0` 到达；路由回答 `路由：无动作`，规则行是 `另一个功能 · 什么都不做，不停止`，状态条仍是 `Transcribe · 录音中 · 麦克风开着`。然后 `Transcribe 键 · transcribe/0` 到达，上面标着 `按 · 发起录音那个功能的键（Transcribe）`；路由回答 `路由：停止`，规则行是 `发起录音的功能 · 只有它的绑定能停`；状态条变成 `Transcribe · 录音已结束`，同一个 `光标处：“中午见。”` 出现。
- 两幅图最后都在光标处得到同一个 Transcribe 结果。停止只决定录音是否结束；两种情况下 session 都还是 Transcribe，所以落下的结果是 Transcribe 的答案，不是 Rewrite 的答案。
- 蓝色表示停止这条路和它的结果；红色表示什么都不做的按键。
- 手机上这两幅图上下叠在同一条共享状态条下面：两边都在录时状态写 `Transcribe · 录音中 · 麦克风开着`，左边结束后写 `关：已结束 · 开：仍在录音`，右边也结束后写 `Transcribe · 录音已结束`。每个事件是一行两行（第一行键和路由，第二行规则）；桌面上的 `按 · ……` 说明行省略，两条脚注合成一条。

### 对应关系

$$
A=\mathrm{Route}(E,P,H,S,F)
$$

$$
\begin{gathered}
\mathrm{Route}(\texttt{rewrite/0},\mathrm{Recording},\texttt{""},\texttt{""},F)=\mathrm{stop}\\
\mathrm{Route}(\texttt{rewrite/0},\mathrm{Recording},\texttt{""},\texttt{transcribe},F)=\mathrm{none}\\
\mathrm{Route}(\texttt{transcribe/0},\mathrm{Recording},\texttt{""},\texttt{transcribe},F)=\mathrm{stop}\\
\mathrm{Route}(\texttt{transcribe/1},\mathrm{Recording},\texttt{""},\texttt{transcribe},F)=\mathrm{stop}\quad\text{（推导，未画出）}
\end{gathered}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $E$ | 按键事件：绑定 `rewrite/0` 或 `transcribe/0`（画出的两行），相位 `trigger`；最后一条公式代入 `transcribe/1` 作推导反例 | helper 为一次按一下发出的 `hotkey.event` |
| $P$ | session 相位：两幅图都是 `Recording` | 录音由第 1 步的空闲路线开始 |
| $H$ | 发起这次 session 的长按绑定：`""`（按一下发起的） | session |
| $S$ | 开着 Strict 快捷键时，发起 session 的那个功能：`""`（关）或 `transcribe`（开） | 设置和 session |
| $F$ | 这次录音计划里的 Return 结束是否开着 | 这个键不是 Return，答案不依赖它 |
| $A$ | `stop` 或 `none`（空决定） | Route 的 `Decision.Action` |

### 代入图上的数

同一段录音，左图多收到一个键，右图多收到两个键。

| Strict 快捷键 | 录音中按的键 | $S$ | 路由回答 | 录音 | 光标处结果 |
|---|---|---|---|---|---|
| 关（默认） | `rewrite/0` | `""` | `stop` | 结束 | Transcribe 结果 |
| 开 | `rewrite/0` | `transcribe` | `none`（无动作） | 继续 | — |
| 开 | `transcribe/0` | `transcribe` | `stop` | 结束 | 同一个 Transcribe 结果 |

最后一条推导公式不是画出的行：`transcribe/1` 是同一个功能的第二个绑定，按同一功能规则也返回 `stop`。这些数量只说明这个构造对照，不是按键频率或速度。`“中午见。”` 是构造的听写结果，不是测量到的模型输出。

### 源码里的检查与省略

`Route` 先检查结束绑定和取消键，再看 Strict 规则。处于 `Recording` 时，打开 Strict 快捷键则 `strict` 是 session 的功能（`strictFeature`：`note`、`translate`、`rewrite` 或 `transcribe`）；设置关着时它是 `""`。过滤器比较的是从 binding id 解析出来的功能，不是恰好那个绑定：`strict != "" && feature != strict` 在停止分支之前就返回空决定（`Voxt/internal/hotkey/route.go:122-134`）。所以 `transcribe/0`、`transcribe/1` 以及 Transcribe 的其它绑定在 Strict 下都能停，而 `rewrite/0` 和 Rewrite 的每个绑定都返回空决定。`TestRouteStrict` 遍历每个功能对每个其它功能，并要求 `transcribe/1`（以及 `/0`、`/1` 和 `/3` 按下）在它自己的功能下停止，而另一个功能的 `/0`、`/1`、`/3` 返回空决定（`Voxt/internal/hotkey/hotkey_test.go:477-535`，尤其 495-501 行）。舞台每个功能只画一个绑定，`rewrite/0` 和 `transcribe/0`；规则行写的是 `发起录音的功能 · 只有它的绑定能停`，没有说发起录音的那一个键是唯一能停的键。

设置关着时，两个听写键按一下都返回 `stop`。helper 仍然认出这个组合键并发来 `hotkey.event`；路由器的空决定让 session 继续录音，功能也不变。默认的 Transcribe 和 Rewrite 快捷键都只由修饰键组成，而只由修饰键组成的组合键从不被吞掉（`Voxt/docs/helper-protocol.md:115`；`HotkeyRecognizer.swift:11-18`）；所以舞台说这个键什么都不做，不说按键被挡住。

保留的特殊键在第 4 步画出，不在这一步：Return 结束（`FinishID`）和开着 Return 结束时的粘贴上一条，都在 Strict 规则之前返回 `stop`；取消键在两种设置下、任何非空闲相位都返回 `cancel`。双击和长按遵循同一功能规则；开着 Strict 时只有发起长按自己的 `up` 能停。这些绑定在第 2 步的深入讲解里列出。停止之后，session 接着识别、整理和交付（第 4 章起）；这一步停在交付结果，不画这些阶段。本例假设交付检查通过、结果落到光标；第 7 章画这些检查和退回答案卡的路径。录音和答案都是构造的：公开端到端测试 `TestStrictShortcuts` 用的是 Rewrite session 和假模型，不是这一步的 Transcribe 文字。

已对照当前 `origin/main@46d06d76`：Strict 路由行为不变。Strict 过滤器在 `Voxt/internal/hotkey/route.go:133-136`；session 辅助代码和端到端 `TestStrictShortcuts` 现在位于 `Voxt/app/session_hotkeys.go:47-61` 和 `Voxt/app/session_e2e_rewrite_test.go:67-107`。上面 `hotkey_test.go`、`features.go`、`settings_test.go`、`helper-protocol.md` 和 `HotkeyRecognizer.swift` 的行号仍按固定基线；行为与当前 main 一致。

### 接下来

这张表在录音时把每个听写绑定都看成一样，Strict 把停止缩小到发起录音的那个功能。另外两个键 Return 结束和粘贴上一条，在这张表之前就有自己的路线。下一步比较这四种情况。

### 源码出处

公开基线：<code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>，路径均相对该仓库（标为当前的除外）。

- Strict 快捷键设置，默认关：<code>Voxt/internal/settings/<wbr>features.go:31-34</code>；默认值与往返测试：<code>Voxt/internal/settings/<wbr>settings_test.go:731-745</code>。
- 当前 session 的 strict 功能：固定 <code>Voxt/session_hotkeys.go:47-61</code>；当前 <code>Voxt/app/session_hotkeys.go:47-61</code>。
- Strict 过滤与停止分支：固定 <code>Voxt/internal/hotkey/<wbr>route.go:83-135</code>，尤其 122-134 行；当前 <code>Voxt/internal/hotkey/<wbr>route.go:133-136</code>。
- Strict 规则按功能、绑定与按法的测试（同一功能 `/1` 也能停）：<code>Voxt/internal/hotkey/<wbr>hotkey_test.go:477-535</code>，尤其 495-501 行；当前 <code>hotkey_test.go:501-559</code>。
- Rewrite 录音在 Transcribe 键下关／开 Strict 的端到端对照：固定 <code>Voxt/session_e2e_rewrite_test.go:65-105</code>；当前 <code>Voxt/app/session_e2e_rewrite_test.go:67-107</code>。
- 只由修饰键组成的组合键不会被吞掉：<code>Voxt/docs/<wbr>helper-protocol.md:115</code>；<code>Voxt/helper/Sources/<wbr>VoxtNewHelperKit/<wbr>HotkeyRecognizer.swift:11-18</code>。

## 第 4 步 · 先查两个特殊键，再查普通表

> **一句话：** 在普通听写表之前，`Route` 依次检查 Return 结束、取消键和粘贴上一条：Return 只在这次录音开着 Return 结束时停止；粘贴上一条在空闲时粘贴已保存的结果，只有它自己的组合键是 Return 且开着 Return 结束时才停止录音。

### 图上是什么

- 四行沿用第 3 步构造的同一段 Transcribe 录音（`录音中 · 麦克风开着`）和同一张结果卡 `光标处：“中午见。”`。表格按相位一行一行出现，最新一行有深色边框。蓝色表示停止或粘贴并得到结果卡；红色表示无动作。
- 第 1 行：`finish · trigger` 是录音中收到 Return 结束绑定、且 `finish=true`（这段录音不是笔记，并且开着 Return 结束）。路由回答 `路由：停止`，录音结束，结果卡出现在光标处。
- 第 2 行：同一个 `finish · trigger` 事件，但 `finish=false`，路由回答 `路由：无动作`。什么都不发生，录音继续，也没有结果卡。
- 第 3 行：`paste-last · trigger` 在 `空闲` 状态到达，路由回答 `路由：粘贴`，把上一张结果卡放到光标处。空闲时不看 `finish`，所以图上写 `finish —`。
- 第 4 行：`paste-last · trigger` 在 `录音中` 且 `finish=true` 时到达，路由回答 `路由：停止`，录音结束，结果卡出现在光标处。这里的 `finish=true` 是 app 传入的 true：Return 结束开着，并且粘贴上一条自己的组合键就是 Return（见下文）。
- 手机上一行是一张卡：第 1 行是键和状态，第 2 行是 `finish` 和路由回答，第 3 行写结果，例如 `录音结束 → 光标处：“中午见。”` 或 `什么都不做 · 仍在录音，没有结果卡`。下面的紧凑图例用蓝字 `停止/粘贴 → 结果` 和红字 `无动作 → 继续录音`；再下面是同样的两条脚注。
- `光标处：“中午见。”` 和第 3 步是同一段构造文字：第 1、4 行是录音结束后的结果卡，第 3 行是把上一张保存的结果卡再粘贴一次。

### 对应关系

$$
\begin{gathered}
\mathrm{Route}(\texttt{finish},\mathrm{Recording},F{=}\mathrm{true})\\
=\mathrm{stop}\\
\mathrm{Route}(\texttt{finish},\mathrm{Recording},F{=}\mathrm{false})\\
=\mathrm{none}\\
\mathrm{Route}(\texttt{paste-last},\mathrm{Idle},F)\\
=\mathrm{paste}\\
\mathrm{Route}(\texttt{paste-last},\mathrm{Recording},F{=}\mathrm{true})\\
=\mathrm{stop}
\end{gathered}
$$

画出的四个事件都是 `trigger` 相位；这两个绑定在其它相位都返回 `none`。

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $F$ | `finish`：这次录音的 Return 结束是否有效；对粘贴上一条，app 还要求它自己的组合键是 Return | `session_hotkeys.go` 里的 `returnFinishes()` 和 PasteLast 组合键检查 |
| `finish` | `FinishID`，固定 Return 结束键的绑定 id | `hotkey.go` |
| `paste-last` | `PasteLast`，粘贴上一条快捷键的绑定 id | `hotkey.go` |
| $\mathrm{Recording}/\mathrm{Idle}$ | session 相位 | 与第 2 步相同的四种相位 |
| $\mathrm{stop}/\mathrm{none}/\mathrm{paste}$ | Route 的回答 | `Decision.Action` |

### 代入图上的数

四行、每行一个事件，全部是 `trigger` 相位：

| 行 | 绑定 | session 相位 | $F$（`finish`） | 路由回答 | 结果 |
|---|---|---|---|---|---|
| 1 | `finish` | `Recording` | true | `stop` | 录音结束，结果卡出现 |
| 2 | `finish` | `Recording` | false | `none` | 无动作，录音继续 |
| 3 | `paste-last` | `Idle` | 不看 | `paste` | 粘贴上一张结果卡 |
| 4 | `paste-last` | `Recording` | true | `stop` | 录音结束，结果卡出现 |

这些行不测量时间或出现频率。第 3 行的 $F$ 写成 `—`，是因为 `Idle` 分支在检查它之前就返回 `paste`。推导、未画出：`finish` 在 `Idle` 或 `Busy` 无论 $F$ 真假都返回 `none`；`paste-last` 非 `trigger` 事件返回 `none`；`paste-last` 在 `Recording` 且 $F{=}\mathrm{false}$ 也返回 `none`（先等）。Strict 快捷键不改变这四行，因为两个绑定都在 Strict 过滤之前返回。

### 源码里的检查与省略

`Route` 先检查 `FinishID` 绑定：相位是 `Recording`、事件相位是 `trigger`、`finish` 为真时返回 `Stop`，否则返回空决定（`Voxt/internal/hotkey/route.go:84-89`）。`PasteLast` 在解析出绑定 id 之后、普通功能表之前检查：非 `trigger` 事件返回空；`Idle` 返回 `Paste`；`Recording` 且 `finish` 为真返回 `Stop`；其余都落到空决定（`route.go:100-112`）。源码注释说明了原因：粘贴上一条自己的 Return 可能就是录音计划丢掉的那个结束键。

传给 `Route` 的 `finish` 不是只看设置本身。`returnFinishes()` 只在录音正在进行、不是笔记、并且打开了 Return 结束开关时为真（`Voxt/session_hotkeys.go:230-236`，当前 `Voxt/app/session_hotkeys.go:276-282`）。对于 `PasteLast` 事件，如果 `finish` 为真，调用方还会解析粘贴上一条配置的键，只有它等于 Return 才保留 `finish`（`Voxt/session_hotkeys.go:149-154`，当前 `Voxt/app/session_hotkeys.go:158-163`）；这就是第 4 行要求粘贴上一条自己的组合键是 Return 的原因。`hotkey.Build` 只在启用 `FinishID` 且前面没有绑定已经覆盖时才把 Return 绑给它（`Voxt/internal/hotkey/hotkey.go:437-457`）；去重规则用的是同一个路由答案（粘贴上一条设在 Return 上就覆盖了 Finish）。舞台没有画 Note、Translate 或 Rewrite 的 session；开着该设置时，同样的规则适用于任何非笔记录音。

测试钉住了四行：`TestRouteFinish` 要求只有 `Recording` 且 `finish` 为真时返回 `stop`，`Idle` 和 `Busy` 都返回空（`Voxt/internal/hotkey/hotkey_test.go:450-475`）；`TestRoute` 要求 `Idle` 返回 `paste`，`paste-last` 在 `Recording` 且 `finish` 为假、以及在 `Composing` 都返回空（433、438-439 行）；`TestRoutePasteLastRoute` 检查 `PasteLast` 的全部四种情况，包括 `Busy`（583-601 行）；`TestRouteStrict` 检查开着 Strict 时 `finish` 为真的粘贴上一条仍然停止（521 行）。

这一步和第 3 步一样停在结果卡：停止之后，session 接着识别、整理和交付（第 4 章起），并假设结果落到光标（第 7 章画检查和退回答案卡的路径）。第 2 行继续录音，还没有结果卡。上一张结果不存在时会怎样、粘贴去哪里，这里没有画；舞台沿用第 3 步的同一段构造文字和光标位置。第 1、4 行是当前录音结束后的结果，第 3 行是保存下来的上一张结果。

已对照当前 `origin/main@46d06d76`：四行行为不变。`route.go` 现在对应分支在 86-90 行和 111-124 行；`TestRoutePasteLastRoute` 在 `hotkey_test.go:641-655`。

### 接下来

路由器对 helper 收到的按键给出了答案。任何一个键到这里之前，Mac 要先允许 helper 看见你在别的 app 里按的键。下一步（第 5 步）就是这道门。

### 源码出处

公开基线：<code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>，路径均相对该仓库（标为当前的除外）。

- `Route` 先查 `FinishID`，再查取消键，再查 `PasteLast`：<code>Voxt/internal/hotkey/<wbr>route.go:84-112</code>；当前 <code>route.go:86-124</code>。
- 绑定 id `finish` 和 `paste-last`：<code>Voxt/internal/hotkey/<wbr>hotkey.go:285-292,<wbr>306-330</code>。
- `returnFinishes` 与粘贴上一条的 Return 组合键检查：固定 <code>Voxt/session_hotkeys.go:149-154,<wbr>230-236</code>；当前 <code>Voxt/app/session_hotkeys.go:158-163,<wbr>276-282</code>。
- 用 Return 构建 Finish 绑定，只在启用且未被覆盖时：<code>Voxt/internal/hotkey/<wbr>hotkey.go:437-457</code>。
- Return 结束设置及默认开启：<code>Voxt/internal/settings/<wbr>features.go:25-34</code>；<code>Voxt/internal/settings/<wbr>settings.go:385</code>。
- 测试：<code>Voxt/internal/hotkey/<wbr>hotkey_test.go:433,<wbr>438-439,<wbr>450-475,<wbr>516-523,<wbr>583-601</code>；当前 <code>hotkey_test.go:641-655</code>。

## 第 5 步 · Accessibility 决定按键路线能否开始

> **一句话：** Accessibility 是 Mac 的一项设置；未开启时 helper 收不到全局按键，开启并成功接收后，同一个右 Option 才能沿第 1 步的路线变成一条消息。

### 图上是什么

- 两幅图先只出现标题；左图再分相演示被拦下的路线：按键、按键到达中立的 Mac 设置、`OFF` 答案落在设置上、前路变红打叉、零条消息；随后右图演示同一个按键、`ON` 答案、路线变蓝进入 helper 和消息送达。
- 两幅图使用同一个 `Right ⌥ Option`，Go app 起初都空闲；只改变 Accessibility。
- Accessibility：Mac 的「辅助功能」权限。它允许 helper 看见你在其他 app 里按的键，不是麦克风权限。
- 左图 `OFF`：没有这项权限，helper 的全局按键监听没有装上，所以它看不见这次按键，发出 **0 条** `hotkey.event`，Go app 仍空闲。红色叉号表示这条路线断开。
- 右图 `ON`：本例中监听成功，helper 看见同一个按键，发出 **1 条** `hotkey.event`，Go app 按第 1 步的规则开始 Transcribe。蓝色箭头表示消息到达。
- 两幅图里的按键、Mac 设置和 helper 使用相同位置；灰色只用于普通框和按键箭头。

### 对应关系

$$
(M,G)=
\begin{cases}
(0,\mathrm{idle}), & A=\mathrm{off}\\
(1,\mathrm{start}), & A=\mathrm{on}
\end{cases}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | Accessibility 是否允许 | 本步唯一改变的设置 |
| $M$ | Go app 收到的 `hotkey.event` 数量 | helper 是否成功接收并识别这次按键 |
| $G$ | Go app 的路由结果 | 第 1 步的空闲状态路由规则 |

### 代入图上的数

| Accessibility | 同一个键 | $M$：到达 Go 的消息 | $G$：Go 的结果 |
|---|---|---:|---|
| OFF | 按 1 次 | 0 条 | 仍空闲 |
| ON，且监听成功 | 按 1 次 | 1 条 | 开始 Transcribe |

这些是本步构造的对照，不是权限申请成功率或性能测量。打开设置本身不会开始听写；仍要按一下快捷键。

### 源码里的检查与省略

helper 用 `AXIsProcessTrusted()` 读取 Accessibility 状态。macOS 把它归到 responsible process，也就是 `VoxtNew.app`，所以系统设置里显示的是 VoxtNew。没有权限或键盘事件被系统剔除时，helper 不认为监听已安装，会每 2 秒重试；允许后不用重启 helper。

本步只改变 Accessibility，并假设右图的其他条件都成功。Input Monitoring、其他权限、权限申请窗口和监听故障没有画。它们不能被这张图解释成「只要打开 Accessibility 就必然成功」。

### 接下来

只有辅助功能，不等于监听能用：macOS 可以建好监听，却把普通按键滤掉。下一步读回系统实际放行的事件。

### 源码出处

公开基线：<code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>，路径均相对该仓库。

- Accessibility 状态读取及 responsible process 说明：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Permissions.swift:7-9,<wbr>40-46</code>。
- 没有权限时不安装监听、每 2 秒重试，以及允许后无需重启：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:6-19,<wbr>76-89,<wbr>155-169</code>。
- 创建监听并核对实际收到的键盘事件：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:113-151</code>。
- 识别后发送 `hotkey.event`：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:240-250,<wbr>269-274</code>。
- 空闲状态收到 `trigger` 后返回 `Start`：<code>Voxt/internal/hotkey/<wbr>route.go:114-121</code>。

## 第 6 步 · 建好监听，不等于装好

> **一句话：** macOS 可以把监听对象交给 helper，却仍然把普通按键滤掉；所以 helper 要读回系统实际放行的事件，只有申请的事件全在，才算装好。

### 图上是什么

- 两幅图比较同一个建好的监听。两边的辅助功能都开着，只改变输入监控。每幅图第一行都写系统建好了监听对象，但这本身不能证明什么。
- 第二行是检查：`申请：按键 + 点击 + 修饰键` 是 helper 要的事件集合。左图读回「只放行修饰键」：修饰键的状态还会到，普通按键一个都不到。右图读回「申请的事件全部放行」。
- 左图判定 `未装好`：helper 丢掉这个监听，每 2 秒重试，到达 Go app 的按键消息是 **0** 条。
- 右图判定 `装好了`：申请的事件都到，到达 Go app 的按键消息是 **1** 条（和第 1 步同一条开始路线）。
- 红色表示检查没通过，蓝色表示申请的事件全保住了。两幅图是同一个 helper，只差 Mac 的一项设置。

### 对应关系

$$
\begin{gathered}
\#\mathrm{candidates}=1\\
\mathrm{granted}\ \&\ \mathrm{asked}=\mathrm{asked}
\end{gathered}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $asked$ | helper 要的事件：按键、点击、修饰键变化 | 申请的集合 |
| $granted$ | 新监听实际保住的事件 | 从系统读回 |
| $candidates$ | 本进程在这个位置新出现的监听 | 调用前后的监听列表 |
| $\mathrm{installed}$ | 这个监听算数，不再重试 | `hotkey.status` |

### 代入图上的数

两幅图比较同一个监听。左边报告 **0** 条按键消息，右边报告 **1** 条；检查失败时每 **2** 秒重试。

### 源码里的检查与省略

`CGEvent.tapCreate` 可以返回一个非空的监听，同时 macOS 把没权限看的键盘事件滤掉；这是 Voxt 的 #2996。所以「建好了」不等于「能用」。

helper 在创建自己的监听前，先用 `CGGetEventTapList` 读系统的监听列表。读列表不需要权限，也不装任何监听。它记下已有的 tap id，然后创建一个停用状态的监听，再读一次列表，只有同时满足这些条件才接受：本进程、同一个 tap point（`.cgSessionEventTap`）、`.defaultTap`、id 是新的，而且只有一个这样的候选；最后还要 `eventsOfInterest & mask == mask`，也就是申请的事件全在。别的进程的监听、别的位置、只听不拦的监听、本来就有的监听、缺字段，或者候选不止一个，都算失败。

检查失败就作废这个端口，记一条写明输入监控的错误，每 2 秒重试。检查通过才把监听启用。状态里的 `installed` 就是「有没有一个通过检查的监听」。

这项检查不直接读输入监控权限，它只信读回来的事件集合。输入监控是缺了就会让按键被滤掉的那项授权。创建监听仍然需要辅助功能，那是第 5 步的门。

### 接下来

helper 现在能看见按键了。声音是另一道门：第 7 步发出 `capture.start`，比较麦克风权限关和开。

### 源码出处

公开基线：<code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>，路径均相对该仓库。

- 建好的监听可能收不到按键；检查读回实际放行的事件，拒绝半残的监听：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:3-19,<wbr>113-152</code>。
- 申请的按键集合：<code>Voxt/helper/Sources/<wbr>VoxtNewHelperKit/<wbr>HotkeyTapEvents.swift:9-12</code>。
- 读监听列表、筛选候选、比较事件集合：<code>Voxt/helper/Sources/<wbr>VoxtNewHelperKit/<wbr>EventTapValidation.swift:12-41</code>。
- 检查通过才启用监听：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Hotkey.swift:86-94</code>；每 2 秒重试：同文件 155-169。
- 协议说明里的同一条规则：<code>Voxt/docs/<wbr>helper-protocol.md:115</code>。

## 第 7 步 · 麦克风权限决定声音能否进入

> **一句话：** 两边在按键后发出同一个 `capture.start`；麦克风权限拒绝时 helper 返回错误，允许且输入设备正常时声音才送回 Go app。

### 图上是什么

- 两幅图先只出现标题；左图再分相演示被拒绝的请求：请求、请求到达中立的麦克风、被挡的答案落在它上面并给出 `permission_denied`；随后右图演示同一个请求、允许的答案和声音送回 Go app。
- 两幅图都保持 Accessibility 开启，所以 helper 能看见按键；这一步只改变麦克风权限。
- `capture.start`：Go app 发给 helper 的请求，意思是「请开始录音」。蓝色箭头表示请求从 Go app 到 helper。
- 左图麦克风权限未开启：Mac 挡住声音，helper 返回 `permission_denied`，意思是「权限被拒绝」；录音没有开始。
- 右图麦克风权限已开启，并假设麦克风能正常工作：声音经过 helper 送回 Go app，录音开始。
- 红色只表示权限阻断，蓝色只表示请求或声音路线接通。两图没有测量耗时，也没有采集真实声音。

### 对应关系

$$
\begin{gathered}
P=\mathrm{off}\ \Longrightarrow\ R=\mathrm{permission\_denied}\\
P=\mathrm{on}\ \land\ D=\mathrm{works}\ \Longrightarrow\ R=\mathrm{recording}
\end{gathered}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P$ | 麦克风权限是否允许 | 本步唯一改变的权限设置 |
| $D$ | 输入设备能否正常工作 | 右图明确假设的条件 |
| $R$ | 同一个 `capture.start` 的结果 | helper 的权限检查与采集路线 |

### 代入图上的两种情况

两种情况都在按键后发出同一个 `capture.start`。

| $P$：麦克风权限 | $D$：输入设备 | $R$：结果 |
|---|---|---|
| 未开启 | 设备不启动 | <code>permission_<wbr>denied</code>，录音未开始 |
| 已开启 | 正常工作 | 声音送到 Go app，录音开始 |

### 源码里的检查与省略

helper 用 `AVCaptureDevice.authorizationStatus(for: .audio)` 读取麦克风权限。若从未询问，系统先弹出选择并等待回答；本步左图构造的是已经拒绝或受限的情况，不把「尚未询问」画成立即失败。

权限通过后，helper 还要启动输入设备。设备不可用、没有声音回调或已有同类录音，可能产生别的错误；这些不在本步对照里。成功采集后，helper 用 `capture.started` 报告首个音频已到达，再用 `capture.pcm` 持续发送声音数据。主图把这些消息概括成「声音」，下一章再展开数据格式。

### 接下来

按键和声音只是其中两道门。Mac 还有三项权限：读语音、拍一张窗口图、录 Mac 自己的声音。下一步把它们画出来。

### 源码出处

公开基线：<code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>，路径均相对该仓库。

- 麦克风权限的四种状态：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Permissions.swift:11-18</code>；首次请求权限：同文件 `53-58`。
- `capture.start` 在创建采集任务前检查权限，拒绝时返回麦克风 `permission_denied`：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Capture.swift:53-79</code>。
- 请求方法、权限错误和未询问时等待回答：<code>Voxt/docs/<wbr>helper-protocol.md:32-37,<wbr>63,<wbr>107</code>。
- 启动失败不会发送 `capture.started`：<code>Voxt/internal/helper/<wbr>proto/capture.go:20-25</code>；首个音频与后续 `capture.pcm`：同文件 `56-72,82-90`。
- Go session 把麦克风权限错误归类为 `ProblemMicrophone`：<code>Voxt/internal/session/<wbr>session.go:464-483</code>。

## 第 8 步 · 另外三扇权限门

> **一句话：** 除了看见按键和听见麦克风，helper 还有三扇权限门：在本机读你的语音、拍一张 app 窗口图、录 Mac 自己播放的声音。

### 图上是什么

- 三张卡依次出现，最新的一张有蓝边框。每张卡写一项权限、向系统申请它的 helper 方法，以及它打开什么。
- `语音识别` 配 `speech.recognize`：macOS 自己的语音识别，声音留在这台 Mac 上。系统听写会申请它；重试只在语音这条路还是系统听写时才申请，因为重试按现在的设置重新解析服务（`Voxt/internal/session/retry.go:141-143`）。走本机 Omni 或 ASR API 的重试读文件，不需要这项权限（第 4 章）。
- `屏幕录制` 配 `screen.window`：只拍 app 前台窗口的一张图。只有打开「把窗口发给语言模型」时，app 才会在一个 session 开始时申请。
- `系统声音` 配 `capture.system`：在默认输出上装一个 Core Audio tap，录 Mac 播放的声音。会议和实时字幕用它；用户自己还听得见，helper 拿到的是一份私有副本。
- 最后一行写「状态调用读 4 项权限；系统声音只能申请」。状态调用覆盖麦克风、辅助功能、语音识别和屏幕录制；系统声音没有读取接口。

### 对应关系

$$
P_{\mathrm{read}}=P_{\mathrm{request}}\setminus\{\mathrm{systemAudio}\},\qquad |P_{\mathrm{read}}|=4
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P_{\mathrm{read}}$ | 状态调用报告的四种权限 | <code>Permissions.<wbr>status</code> |
| $P_{\mathrm{request}}$ | app 能申请的五个名字 | <code>Permissions.<wbr>request</code> |
| $\mathrm{speech}$ | 语音识别，在本机读音频 | 语音识别框架 |
| $\mathrm{screen}$ | 屏幕录制，一张窗口图 | 屏幕预检 |

### 代入图上的数

舞台出现三项权限，状态调用读四项：这三项去掉系统声音，加上前面两步的麦克风和辅助功能。

| 权限 | 谁申请 | 打开什么 |
|---|---|---|
| 语音识别 | <code>speech.<wbr>recognize</code> | 在本机读你的录音 |
| 屏幕录制 | <code>screen.<wbr>window</code> | 一张 app 窗口图 |
| 系统声音 | <code>capture.<wbr>system</code> | Mac 自己播放的声音 |

### 源码里的检查与省略

`Permissions.status()` 返回麦克风、辅助功能、语音识别和屏幕录制。语音识别用和麦克风一样的四种状态名；屏幕录制没获准时字段不出现。系统声音没有读取接口，所以状态答案里从来没有它。

`Permissions.request()` 每一项问法不同。麦克风在 macOS 还没问过时等用户回答。辅助功能打开系统提示，并把 Voxt 加进列表。语音识别也等自己的提示。屏幕录制调用 `CGRequestScreenCaptureAccess`，只问一次，把 Voxt 加进列表，马上回答。系统声音会在默认输出上起一个短 tap，什么都不读，然后停掉并回答；macOS 就是在这第一次 tap 之后把 Voxt 列进「系统声音录制」。没有默认输出时，这个请求是 `device_unavailable`。

helper 从不自己申请。app 调用 `permissions.request`，要么是某项功能第一次需要它，要么是你在设置的「权限」页按了按钮。`speech.recognize` 在 macOS 还没问过时申请语音识别，没允许就返回 `permission_denied`；这个语言没有本机模型时返回 `unsupported`。`screen.window` 没有屏幕录制就返回 `permission_denied`。`capture.system` 第一次 tap 时由 macOS 发问。

这一步不讲每扇门打开之后的内容。屏幕录制的图片细节在第 11 章，识别器怎么选语言、怎么重启在第 4 章，会议的采集模式在第 12 章。它们改变门后面的内容，不改变哪扇门打开。

### 接下来

这一章每项权限都在 helper 上开一扇门。声音那扇门后面是一串连续的数值，不是一条消息。第 3 章第 1 步先接到同一个声音，每个声道一行数字，把两行平均成一行，再把这条流切成帧。

### 源码出处

公开基线：<code>sglang-omni@<wbr>52aab78e85f15da0e85d<wbr>1dbdee3bfe6ffc7cbc84</code>，路径均相对该仓库。

- 状态调用读的四项权限：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Permissions.swift:40-47</code>；结果字段：<code>Voxt/helper/Sources/<wbr>VoxtNewHelperKit/<wbr>WireTypes.swift:73-85</code>。
- 每一项怎么申请：<code>Voxt/helper/Sources/<wbr>VoxtNewHelper/<wbr>Permissions.swift:49-79</code>。
- 权限名字和申请说明：<code>Voxt/internal/helper/<wbr>proto/apps.go:33-42</code>；协议里的两行：<code>Voxt/docs/<wbr>helper-protocol.md:60-61</code>。
- 系统声音录 Mac 的播放，并在第一次 tap 时发问：<code>Voxt/docs/<wbr>helper-protocol.md:111</code>；请求起一个短 tap、什么都不读：同处。
- 屏幕录制和 `screen.window`：<code>Voxt/docs/<wbr>helper-protocol.md:121</code>。
- 语音识别和 `speech.recognize`：<code>Voxt/docs/<wbr>helper-protocol.md:135</code>。
