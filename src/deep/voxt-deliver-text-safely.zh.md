## 第 1 步 · 目的地是焦点的所属进程

> **一句话：** 文字去拥有焦点元素的那个进程；它可以是 start app、别的 app，或一个不在最前面的浮窗。

### 图上是什么

- 画面按顺序形成：先是 start app，再是切换箭头，再是焦点所属进程和它空着的焦点框，然后同一个框分两拍填成 `send the deck to Priya`，最后是底部两行。这是一个新的构造例，不接第 6 章第 9 步的 `Good morning, all.`。
- 左边的框是 **start app**，按快捷键那一刻在前面的 app，也就是这次请求的目标 app。
- 右边的框是 **focus owner**，拥有焦点元素的进程。这个所属进程就是目的地。
- `focus` 是打字会落下的框。一个浮窗可以在别的 app 在前时仍然拿着焦点。
- 底部两行说所属进程可以是 start app、别的 app，或一个浮窗；start app 不一定是目的地。

### 规则

`Request.Target`、返回的 PID 和 `deliver` 不在图上；图上只用白话标两个框，`PasteCheck.targetReached` 只出现在脚注。

`textio.focus` 返回焦点元素自己的进程 PID，不是最前面 app 的 PID。`deliver` 往那个进程贴。`PasteCheck.targetReached` 接受「在前面的 app」或「拥有焦点的 app」，所以非激活浮窗也能收到文字。

| 符号 | 含义 |
|---|---|
| start app | 按快捷键时的前台 app；`Request.Target` |
| focus owner | 焦点元素自己进程的 PID |
| frontmost app | 不一定是焦点所属进程 |
| `targetReached` | 目标在前面，或目标拥有焦点 |

出处：<code>Voxt/<wbr>internal/<wbr>deliver/<wbr>deliver.go:97-98</code>；<code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>TextIO.swift:63-82</code>；<code>TextIO.swift:63-65,<wbr>78-79</code>；<code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PasteCheck.swift:84-88</code>。

### 为什么要分开

如果目的地只看最前面的 app，一个拿着焦点的浮窗就什么都收不到。读元素自己的进程，文字就跟焦点走，不跟窗口顺序走。

### 边界

start app 仍管三件事：读不出按可信、替换选区、自动按键。检查在第 2、3 步加上。

## 第 2 步 · 密码框让整件事停下

> **一句话：** 动键盘之前 helper 先读焦点；焦点是密码框就不贴。

### 图上是什么

- 画面按顺序形成：先是密码框，再是它的判定从「正在读」变成「先查密码框 → 停」，再是原因 secure 的 STOP，然后两个出口逐一出现：开卡片的框下剪贴板仍是 `grocery list`，关卡片的框下剪贴板变成复制出来的 `send the deck to Priya`。
- 焦点所属进程里有焦点的框画成密码圆点，旁边标着 subrole `AXSecureTextField`。框下的判定行就是随相位改值的对象。
- 橙色结果是 STOP：一个字也不贴。
- 什么都不贴。该功能的卡片开着就打开答案卡，它下面的剪贴板仍是 `grocery list`，因为 helper 写剪贴板之前就返回了。卡片关着就由 app 复制结果并显示一行提示，所以那行剪贴板变成 `send the deck to Priya`。

### 检查

焦点元素的 subrole 是 `AXSecureTextField` 时，`Secure(f)` 为真。`check()` 里密码框检查排在可编辑检查前面：

$$\text{secure} \Rightarrow \text{ReasonSecure} \Rightarrow \text{不粘贴}$$

| 符号 | 含义 |
|---|---|
| `AXSecureTextField` | 密码框的 subrole |
| `ReasonSecure` | 什么都没贴的原因 |
| 密码框先查 | `check()` 里的顺序 |

每个符号的出处：
- `AXSecureTextField` → <code>deliver.go:206</code>
- `ReasonSecure` → <code>deliver.go:68</code>
- 密码框先查 → <code>deliver.go:311-312</code>

### 为什么停下

密码框天生要把键入的内容挡在别的程序之外。往里面发 ⌘V，要么没反应，要么把用户不想写在那里的文字暴露出去。停下是安全的答法。

### 边界

卡片不是唯一出口。只有该功能的 `ShowCard` 开着，session 才打开答案卡；`session/deliver_test.go` 的 `TestCardSwitch` 两种设置都测。卡片关着时，`session_link.go:375-379` 复制结果并显示「Not inserted. Copied: press ⌘V to paste.」。`CopyResult` 设置也可能把带卡片的结果复制一份（`session_link.go:321-323`），卡片的 Copy 自己写的是答案文字（`session_overlay_actions.go:20-25`）。所以密码框或不可编辑的出口虽然让 helper 在写剪贴板前停下，app 之后的代码仍可能改剪贴板。

密码框不是唯一的安全情况。别的 app 打开 **secure event input** 时，投递的按键也可能到不了；那一种要贴完才知道，在第 4 步说明。

## 第 3 步 · 焦点能收文字吗？

> **一句话：** start app 读不出也按能写处理，别的 app 必须说可编辑，选区只能在 start app 里替换。

### 图上是什么

- 画面按顺序形成：先是一个有焦点的 `AXWebArea` 元素，它的判定从「start app 能写」变成「别的 app 必须可编辑」；再是三张规则卡逐一出现，再是普通投递一行和卡片 Insert 一行，最后是不能写的出口一行。
- 元素上的判定行就是随相位改值的对象；它最后停在不能写，所以什么都不贴。
- 三条规则：和 start app 一样、另一个 app、替换选区（或 Voxt 自己的窗口）。
- 普通投递时，按钮或列表不能写。start app 里网页区域仍算能写；别的 app 里正在阅读的网页不算。
- 规则不满足时，什么都不贴，出口是第 2 步的：开卡片就开卡片，关卡片就复制并提示。

### 规则

`Writable(f)` 判断 start app 的元素能不能收文字：可编辑的、Accessibility 读不出的、或角色不在非文字表里的都算。`Editable` 先判断，所以 Accessibility 说可编辑的按钮也能通过。别的 app 必须报 `Editable`。

$$\text{Writable} = f.\text{Editable} \lor f.\text{Error} \ne "" \lor f.\text{Role} \notin \text{nonText}$$

| 符号 | 含义 |
|---|---|
| `f.Editable` | Accessibility 说这个元素能编辑文字 |
| `f.Error` | Accessibility 没给出答案 |
| `f.Role` | 元素的角色；`AXWebArea` 不在 `nonText` 里 |
| `nonText` | 从不收文字的角色 |
| `Writable` | start app 的规则 |

每个符号的出处：
- `f.Editable` → <code>deliver.go:196</code>
- `f.Error` → <code>deliver.go:196</code>
- `f.Role` → <code>deliver.go:199-202</code>
- `nonText` → <code>deliver.go:184-189</code>
- `Writable` → <code>deliver.go:195-203</code>

### 为什么不对称

你在 start app 里按了快捷键，所以那里读不出的元素也按能写处理。另一个 app 里你没按任何东西，元素必须自己说能编辑文字，否则一个只读网页也可能收到粘贴。

### 边界

卡片的 Insert 是用户自己选的：`AnyEditable` 跳过 start app 的 `Writable` 检查，所以选中的按钮也能收到粘贴（`deliver.go:319-326`；`deliver_test.go:68` 就测了一个 `AXButton` 在用户选择后被贴入）。它不跳过密码框检查，别的 app 里元素仍必须报 `Editable`（`deliver_test.go:62`）。

选区只在 start app 里替换，而且只在 Accessibility 说可编辑的元素里；在网页里选了字，却用一个到不了的粘贴去「替换」，字会丢。VoxtNew 自己的窗口也要求 `Editable`，因为 session 可能就从那里开始。start app 里网页区域的角色是 `AXWebArea`，不在 `nonText` 里，所以 `Writable` 返回真；「正在阅读的网页不算」这条只适用于别的 app。

## 第 4 步 · 贴完再读一次焦点

> **一句话：** helper 在 ⌘V 之前和之后各读一次焦点。读到变化是贴进去的证据；读得出却一样的普通框，只算没确认；别的 app 开着 secure input 时则报 `secureInput`。

### 图上是什么

- 画面按顺序形成：一个有焦点的框先写着 `send the deck to`，光标在末尾；再是 `⌘V 已发出` 标记；同一个框接着打进后面的字，变成 `send the deck to Priya`，光标跟着移动；再是贴前读数（16 字）和贴后读数（22 字）：桌面分成两张卡，手机合并成一行读数；比较卡写着文字 16 → 22、光标 16 → 22；再是比较出口；最后是等待一行。
- 那个框就是随相位改值的对象：文字从 16 字长到 22 字，光标移到新末尾。贴前、贴后两次读数装的是 helper 从同一个框读到的东西；比较卡写着文字 16 → 22、光标 16 → 22。
- 出口有：不同 → 贴进去；一样且是普通框，secure input 关着算没确认、开着报 `secureInput`；一样且是网页区域，走 helper 路径，secure input 开或关都报 unknown，`insert()` 把 unknown 当作贴入；一行可见标签写明下两行是 Go 专用，是当前 helper 到不了的直接输入；那里一样的网页区域 secure input 关着按贴入、开着报 `secureInput`；读不出 → 按贴入。
- helper 路径和 Go 的 unchanged 分支是两层，台上在两条 Go 行上方有一行可见的范围标签。当前 helper 会先把一样的网页区域改成 unknown 再返回，所以它不会给网页区域发 `CheckUnchanged`；Go 那条分支只有直接返回 unchanged 的检查才走到，`deliver_test.go` 里的假 helper 就是这样。它不是当前 helper 到 Go 的端到端行为。
- `secure input` 是别的 app 在护着自己的输入（一个密码框、Terminal 的 Secure Keyboard Entry），所以 Voxt 发出的 ⌘V 可能到不了。
- 等待时间是 `DefaultVerifyMS`，1000 ms。

### 比较

`PasteCheck.compare` 报三种结果：

$$\text{compare} = \begin{cases}\text{changed} & \text{任何能比的部分不同}\\[2pt] \text{same} & \text{能比的部分都相同}\\[2pt] \text{unreadable} & \text{没有能比的部分}\end{cases}$$

内部比较的是值的长度、值的摘要、选区范围、文本标记（网页编辑器的光标）。读到变化是贴入的证据，别的编辑也可能造成它；读得出来、又是**普通**框、且读到一样，就留下 `ReasonUnconfirmed`，别的 app 开着 secure event input 时改记 `ReasonSecureInput`（`deliver.go:269-271`）。

焦点是 `AXWebArea` 或可编辑的网页部分时走另一条路：`TextIO.swift` 把这个 unchanged 结果改成 unknown 再返回，`insert()` 把 unknown 当作已贴入。所以当前 helper 路径下，一样的网页区域按贴入处理，即使别的 app 开着 secure input 也一样；那次转换不看 secure input。Go 这边还有一条 unchanged 分支（`p.Check == CheckUnchanged`）：在那里，网页区域只在 `p.SecureInput == nil` 时才可信；开着 secure input 就返回 `ReasonSecureInput`（`deliver.go:264,<wbr>269-271`）。当前 helper 的 unknown 转换在前，走不到这条分支；只有直接返回 unchanged 的检查才走得到，`deliver_test.go` 里「读得出但没变的网页区域」就是这种 Go 层构造，那个 inserted 结果不能当成当前端到端行为。

| 符号 | 含义 |
|---|---|
| `DefaultVerifyMS` | 等多久就放弃 |
| `compare` | changed / same / unreadable |
| `outcome` | inserted / unknown / unchanged |
| `secure input` | 别的 app 护着自己的按键；`kCGSSessionSecureInputPID` 或 `IsSecureEventInputEnabled()` |
| helper 路径 | 一样的网页区域 → unknown → 贴入 |
| Go unchanged 分支 | 直接的 `CheckUnchanged` 输入；网页区域只在 secure input 关着时可信 |

每个符号的出处：
- `DefaultVerifyMS` → <code>Voxt/<wbr>internal/<wbr>deliver/<wbr>deliver.go:92</code>
- `compare` → <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PasteCheck.swift:46-66</code>
- `outcome` → <code>PasteCheck.swift:71-75</code>
- `secure input` → <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>TextIO.swift:308,<wbr>382,<wbr>465-474</code>
- helper 路径 → <code>TextIO.swift:336-340</code>
- Go unchanged 分支 → <code>deliver.go:263-271</code>

### 为什么再读

发 ⌘V 只是往系统里放一个按键事件。app 可能不理它（焦点不对、密码框、页面忙），什么都没打出来。再读一次焦点，调用方才能分清「发出去了」和「落进去了」。

### 边界

有些元素什么都读不出；网页容器常常在 ⌘V 后不更新 value，于是当前 helper 报 unknown、没有证据也按贴入处理。这个信任属于 helper 路径，不看 secure input：一样的网页区域遇到别的 app 开着 secure input，当前路径仍以 inserted 结束。Go 的 unchanged 分支会对这种情况返回 `ReasonSecureInput`，但只有报 unchanged 的 helper 才走得到。测试里的 secure input 例子是 Go 层单元 fixture：`deliver_test.go` 用假 helper 直接调 `Insert`，AXTextArea 配 Terminal 的 secure input 打开时返回 `ReasonSecureInput`；它不是当前 helper + Go 的端到端覆盖。

## 第 5 步 · 给剪贴板拍快照，再放回去

> **一句话：** 贴之前先记住旧剪贴板，贴完按从 ⌘V 起算的 150 ms 预算放回；这中间别的程序写过，就不覆盖。

### 图上是什么

- 画面并排形成两种标注过的走法。正常运行：一个剪贴板框装着 `grocery list`，快照小卡把它记下来；框变成 `send the deck to Priya`，再变回 `grocery list`，下面是计时行。别人写入的那种：第二个剪贴板框从 `send the deck to Priya` 开始，变成 `someone else's note`，并写着跳过放回。然后是未确认的出口、答案文字和收尾问题。
- 两个剪贴板框按阶段显示自己的值：蓝色是旧的或放回的值，橙色是准备好的文字，红色是别的 app 写下并留下的值。每个框下面都有一张快照小卡，让放回的来源看得见。
- 别人写入的那种里，`changeCount` 和快照不同，所以跳过放回，留下更新的那次写入；这个框不经过放回状态。
- 图上写清 150 ms 预算从 ⌘V 起算、检查时间会减掉；不确定的情况在查完后再等 500 ms。

### 时间

确认贴入的放回从发出 ⌘V 那一刻起算，不是从看到变化起算。已经花在校验和发粘贴后按键上的时间会减掉；预算用完就立刻放回。不确定的情况在查完之后等默认的 `RestoreDelayMS`。

$$t_{\text{restore}}=\begin{cases}\max(0,\;150\text{ ms}-(\text{now}-\text{posted})) & \text{确认贴入}\\[2pt] 500\text{ ms} & \text{不确定}\end{cases}$$

| 符号 | 含义 |
|---|---|
| $t_{\text{restore}}$ | 放回前还剩多久 |
| `posted` | 发出 ⌘V 的时间 |
| `now` | 执行放回的时间 |
| 150 ms | 从 `posted` 起算的确认预算 |
| 500 ms | 不确定时查完后等默认 `RestoreDelayMS` |
| `changeCount` | 中间有没有别人写过 |

每个符号的出处：
- $t_{\text{restore}}$ → 下面两种情况：150 ms 和 500 ms
- `posted` → <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>TextIO.swift:309-310</code>
- `now` → <code>TextIO.swift:367-378</code>
- 150 ms → <code>TextIO.swift:367</code>
- 500 ms → <code>TextIO.swift:367</code>
- `changeCount` → <code>TextIO.swift:365-372</code>

### 为什么放回

剪贴板是每个 app 共用的。把转写文字一直留在上面，就悄悄替掉了用户之前复制的东西。放回是把用户的剪贴板还给他。只有结果没确认、而且 `changeCount` 仍是我们的，helper 才把文字算作保留（`TextIO.swift:364-365`）；别的程序的新写入会留着。卡片的 Copy 不依赖这次粘贴：它自己写答案文字（`session_overlay_actions.go:20-25`）。卡片关着时，app 复制结果并显示提示（`session_link.go:375-379`）；`CopyResult` 也可能复制带卡片的结果（`session_link.go:321-323`）。`KeepClipboard` 是另一个开关，故意把文字留下。

### 边界

这一步不负责救回快照到放回之间被别的 app 改掉的剪贴板，只避免覆盖那次更新的写入。密码框或不可编辑的出口之后，app 后面的代码仍可能复制结果，所以 helper 的「在写剪贴板前停下」不是整个 app 的保证。下一章问的是人名和术语作为参考从哪里来。
