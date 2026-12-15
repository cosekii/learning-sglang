## 第 1 步 · 每次听写换一个新标签

> **一句话：** 每次成功开始的听写都有新的 session ID，这次的工作因此有了共同的身份标记。

### 图上是什么

- 画面按顺序形成：先出现第 1 次听写，再出现它的标签 `session ID = A`，再出现它的结果；随后是第 2 次听写、`session ID = B` 和第 2 次的结果，最后出现 `A ≠ B`。
- 两次听写：第 1 次和第 2 次。
- 两个蓝色标签：`session ID = A` 与 `session ID = B`。
- 两个结果框：第 1 次的结果跟 A，第 2 次的结果跟 B。
- `A ≠ B`：开始新一次听写时，不沿用上一次听写的 session ID。
- A、B 只是教学代称；真实 session ID 是程序生成的字符串。

### 对应关系

$$
D_1 \rightarrow S_A,\qquad D_2 \rightarrow S_B,\qquad S_A \neq S_B
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $D_1$ | 第 1 次听写 | 本步的构造例子 |
| $D_2$ | 第 2 次听写 | 本步的构造例子 |
| $S_A$ | 第 1 次听写的 session ID，图上简写为 A | 程序在这次听写开始时生成 |
| $S_B$ | 第 2 次听写的 session ID，图上简写为 B | 程序在这次听写开始时生成 |

### 代入图上的数

2 次听写对应 2 个不同的 session ID，所以图中有 2 个标签，不是 2 次共用一个标签。这里的 2 是为了看清对应关系而构造的教学数量，不是 app 的限制。

### 标签在源码里怎样工作

教学图把归属画成标签。源码还分两种传递方式：

- 录音 job 使用 session ID。
- ASR（语音识别）和 LLM（语言模型）的流式回调绑定各自的 `run`，也就是一次听写的运行对象。`Manager.update` 再检查这个 `run` 是否仍是当前的、或已登记的后台运行，并且尚未结束；不是只比较结果上的一个字符串。

按当前规则，只有还在整理的改写或翻译答案可以登记为后台运行，继续写自己的卡片和历史；任意一个还在整理的旧 session 不行，听写也不能移回后台（第 3 步）。所以“旧结果一律丢弃”对那些答案仍不准确。后续步骤再画迟到结果的闸门，本步只建立“每次成功开始都换标签”这条规则。

### 接下来

把一次带标签的听写放上完整路线：按键、helper、语音识别、文字整理、交付和历史。

### 源码出处

公开基线：<code>sglang-omni@<wbr>34961b7df8fbd050d8e1<wbr>e1bc9d82fbd165eb8566</code>，路径均相对该仓库。

- 每次成功的 `Manager.Start` 调用 `NewID()` 并创建新 `run`：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:193-215</code>。
- 生产环境使用 `core.NewID(time.Now())`：<code>Voxt/<wbr>session_link.go:232-237</code>；真实 ID 是 ULID 字符串：<code>Voxt/<wbr>internal/<wbr>core/<wbr>ids.go:12-21</code>。
- ASR 回调与 `run` 的绑定：<code>Voxt/<wbr>internal/<wbr>session/<wbr>run_audio.go:190-201</code>；LLM 回调：<code>Voxt/<wbr>internal/<wbr>session/<wbr>cleanup.go:133-139,<wbr>194-203</code>。
- `Manager.update` 的身份与结束检查：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:341-367</code>；后台运行的例外：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:238-253</code>。

## 第 2 步 · 把标签放上完整路线

> **一句话：** 在开启整理和历史的一次成功 Transcribe（把说话整理成文字）中，快捷键启动 session A，这句话再经过 helper、识别、整理、交付和历史。

### 图上是什么

- 蓝色的 A 标签按顺序走过六站；标签走到哪一站，哪一站才带着名字和产物出现并留下，没有一站换新标签。
- 你按一下：一次按键启动这次听写，对应源码里的 hotkey。
- helper：把按键事件和麦克风声音送进 app 的辅助程序，所以它在「声音 → 文字」之前。
- 声音 → 文字：语音识别把声音变成原话，例如「嗯，你好」，这次 `run` 把它记成 `RawText`。
- 整理文字：图中的「嗯，你好 → 你好」是一个构造例子，表示去掉口头停顿，这次 `run` 把它记成 `Result`；实际输出由语言和整理设置决定，不保证固定删成这几个字。
- 看到文字：结果可以出现在你输入文字的光标处，也可以留在答案卡，也就是图上的「结果小窗」。你可以选择答案卡；无法插入时也会使用它。
- 保存文字：历史记录同时保存识别原话 `RawText` 和整理结果 `Result`；图中没有展开录音等其他字段。
- 蓝色 A：第 1 步的 session ID。快捷键启动后，同一次听写的各站都使用这个身份；不是每站换一个新标签。
- 一个 run，两段文字：蓝色 A 标签就是这次听写的那一个 `run`。语音这一站写它的 `RawText`，整理这一站写它的 `Result`，中途不开第二个 run。

### 路线与符号

$$
K \rightarrow P \rightarrow R \rightarrow C \rightarrow D \rightarrow S
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $K$ | 一次快捷键输入 | 本步构造的一次听写 |
| $P$ | helper 这一站 | 公开架构中的 Swift helper |
| $R$ | 语音识别这一站 | `run.listen` 返回识别文字 |
| $C$ | 整理这一站 | Transcribe 的文字整理路径 |
| $D$ | 交付这一站 | 光标处插入或答案卡 |
| $S$ | 历史这一站 | 结束时由 `keep` 写入的一条记录，含原话和整理结果 |

### 代入图上的数

这张图没有耗时或性能数字，也不表示各站耗时相同。A 沿用第 1 步的教学代称；真实 session ID 仍是程序生成的字符串。

### 本步省略了什么

本步只画开启整理和历史的成功 Transcribe。整理关闭、被跳过或失败时，Transcribe 可以沿用识别原文；交付失败时，文字可以留在答案卡。权限、麦克风内部、识别服务和迟到结果的检查留给后续步骤。

### 接下来

沿着这条路线检查：旧 session 的结果迟到时，哪道检查阻止它写进新 session 的当前卡片？

### 源码出处

公开基线：<code>sglang-omni@<wbr>14014b833299c6158a5d<wbr>aa88e1e0740cf7efe606</code>，路径均相对该仓库。

- helper 进程及按键、采集、文字输入职责：<code>Voxt/<wbr>docs/<wbr>architecture.md:226-239</code>。
- 从快捷键到识别、整理、交付和历史的完整路线：<code>Voxt/<wbr>docs/<wbr>architecture.md:245-277</code>。
- 快捷键启动后创建带新 ID 的 `run`：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:193-235</code>。
- `run.main` 串起录音、识别、整理与交付：<code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:174-176,<wbr>235-258</code>。
- 历史记录使用本次 `run` 的 ID，交付记录区分插入和答案卡：<code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:446-460,<wbr>476-484</code>。

## 第 3 步 · 晚到的 A 不写进 B

> **一句话：** 晚到的 A 是一张还在整理时让到后台的改写答案，它显示在自己的结果小窗并保存下来，不写进 B 这次的结果。

### 图上是什么

- 这是一个新的构造例子，不是第 2 步的听写。A 是一张还在整理的改写或翻译答案，所以可以让到后台；B 是一次新听写。第 2 步的 A 作为听写已经结束，而 `Manager.Background` 只接受改写和翻译。
- 画面按顺序形成：先是前提（A 在整理时让到后台、B 后开始、A 的结果晚到），再是晚到的 A、只有问题的同一个 session 检查、答案 `A ≠ B` 落在它上面（不是）、拦截和 A 自己的去向，然后是 B 的结果、同一道还没有答案的检查、答案 `B = B` 落下（是）和写进 B。
- 时间顺序：A 在整理时让到后台，B 后开始，A 的结果稍后才到。图上说「模型还在写」，代码把这个状态叫 `Composing`。
- 琥珀色标出通过检查、被写入的一方：session B 的框在它的检查给出答案时变成琥珀色，连同 `B = B` 和写进 B 的箭头；蓝色只标出当前相位新出现的框。
- 第一行：`A ≠ B`，A 不写进 B。A 显示在自己的结果小窗，并存进保存记录。
- 第二行：`B = B`，B 写进自己这次的结果。
- 两行右侧都是 B 这次的结果。你可选结果小窗；打字位置贴不进去时，文字也留在结果小窗。
- 本例整理成功，并开启保存记录。「保存记录」就是以后能查看的历史。

### 检查规则

$$
\operatorname{write}(r,c) \iff r=c \ \land\ \lnot\operatorname{ended}(r)
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r$ | 带来这次结果的 `run`，也就是一次请求的运行对象（这里是 A 的改写答案） | 结果所属的 session |
| $c$ | 此刻掌管这次结果的 `run` | 本步中是 B |
| $\operatorname{ended}(r)$ | 结果的 `run` 已经结束 | 当前路径的结束检查 |
| $\operatorname{write}(r,c)$ | 结果能否更新 B 这次的结果 | 当前路径的身份检查 |

这里的等号表示「同一个 `run`」，不是只比较结果上附着的字符串，而且这个 `run` 必须尚未结束。

### 代入图上的数

| 结果的 $r$ | 当前的 $c$ | 是否相同 | B 这次的结果 |
|---|---|---|---|
| A | B | 否 | 不写入 A |
| B | B | 是 | 写入 B |

A、B 仍是教学代称；这里 A 是改写答案，B 是新听写。图中没有耗时或性能数字，先后箭头只表示构造的到达顺序。

### 源码里的检查

「B 这次的结果」是当前 session 结果的教学叫法，对应前台 snapshot。`Manager.update` 收到结果所属的 `run` 后，当前路径要求 `m.cur == r` 且这个 `run` 尚未结束，才更新并发布前台 snapshot；否则返回 `false`，不改 B 这次的结果。`Manager.end` 也做当前或后台身份检查。

第 3 步的基线（`sglang-omni@72b14280de`）里，`Manager.Background` 只接受还在 `Composing` 的改写或翻译答案（`Voxt/internal/session/manager.go:247-262`）。这道门比第 4 步的基线新：在 `48ee40b2`，同一个方法只检查身份、`Composing` 和后台槽为空（`manager.go:244-253`），所以那时听写也能让到后台；提交 `2659ce5b5f` 才加上改写／翻译的类型检查（`manager.go:244-258`）。第 3 步按当前规则画，所以它的 A 是改写答案，第 2 步那张已结束的听写不能移回后台。A 更新自己的 `r.own` 并走 `backgroundPub`，不是 B 的前台 snapshot；历史也使用 A 自己的 `run` ID。本图假设整理成功、历史开着，所以晚到的 A 显示在自己的结果小窗并保存下来，并非被丢弃。

### 接下来

下一步是另一个新例子：A 又变回一次听写。如果你在识别或整理时取消它，会怎样？

### 源码出处

公开基线：<code>sglang-omni@<wbr>72b14280de</code>，路径均相对该仓库。

- 新 session 成为当前 `run`：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:202-250</code>。
- 当前与后台运行的登记，含改写／翻译的类型门：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:247-262</code>。
- `Manager.update` 的身份、结束检查和两条发布路径：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:371-415</code>。
- `Manager.end` 的同类检查：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:420-457</code>。
- 历史使用本次 `run` 的 ID：<code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:515-530</code>。

## 第 4 步 · 取消后，晚到的结果不交付

> **一句话：** 这是另一个新例子，A 又变回一次听写。在识别或整理时取消它，晚到的结果不会显示在打字位置或结果小窗；保存记录中的 A 是已取消，结果文字为空。

### 图上是什么

- 这是另一个新的构造例子：A 是一次听写，不是第 3 步那张改写答案。本例的听写经过这一步要取消的识别和整理两站。
- 画面按顺序形成：你按取消，A 先被标记为已取消；随后每个可能的晚到结果依次到达——先是识别出的文字，再是整理后的文字——结果卡先往前走，随后取消的标记落在它的路上，不交付；屏幕上什么都没有，保存记录写下已取消、结果为空。
- 你取消 A：本步只讲识别或整理时的取消。
- 两个晚到结果是二选一，不是同一次运行里先后发生两件事：图上说晚到的只是其中一种，两种情形依次上演、随后并列留在图上对照——先是识别结果晚到，再是整理结果晚到。各自遇到各自的检查——是两道检查，不是共用一道。
- 红框在任何晚到结果到达之前就把 A 标成已取消；每个晚到结果都先查这个标记。
- 不交付的意思是不插入文字、也不显示在结果小窗；晚到的结果仍被检查，取消也仍被记录。
- 右侧：打字位置和结果小窗都没有晚到的 A 结果。
- 保存记录：A 的状态是已取消，`Result`（最终结果字段）为空。`RawText` 分情形：识别中取消，识别原话还没写进去，所以是空；整理中取消，识别已经完成，`RawText` 里已经留着「嗯，你好」。本例开启历史，录音长度也达到保存条件。

### 取消后的结果

$$
\begin{gathered}
C_A=\mathrm{true}\ \Longrightarrow\ D_A=\mathrm{undelivered},\\
R_A=\mathrm{empty}
\end{gathered}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_A$ | A 的取消标记 | `Manager.Cancel` 设置 `r.cancelled` |
| $D_A$ | 晚到结果的交付 | 识别或整理返回后的取消检查 |
| $R_A$ | 保存记录里的 `Result` | 取消结束时的 snapshot |
| $\mathrm{undelivered}$ | 不插入文字，也不把结果显示在结果小窗 | 本步要说明的去向 |
| $\mathrm{empty}$ | 空字符串，不是识别原话也为空 | 本例尚未交付最终结果 |

### 代入图上的两种情况

| 晚到的是什么 | 返回后先检查什么 | 显示 A 的最终结果 | 保存的 `RawText` | 保存的 `Result` |
|---|---|---|---|---|
| 识别出的「嗯，你好」 | `r.cancelled` | 否 | 空 | 空 |
| 整理出的「你好！」 | `r.cancelled` | 否 | 「嗯，你好」 | 空 |

图中没有耗时或性能数字。两种文字都是构造例子，用来说明识别和整理两条路都先检查取消状态。

### 源码里的两道检查

`Manager.Cancel` 找到仍在运行的 A 后，设置 `r.cancelled`，再取消它的 context。识别返回后，`run.listen` 先检查这个标记；已取消就调用 `endCancelled` 并返回，不继续写入识别原话或进入整理。整理返回后，`transcribe` 也先检查同一标记；已取消就结束，不把整理结果交给 `finish` 交付。

`endCancelled` 通过 `Manager.end` 把状态设为 `Cancelled`。开启历史且录音达到最小长度时，`keep` 写入状态为 `cancelled` 的记录。记录里的 `RawText` 和 `Result` 都来自取消时的 snapshot：`Result` 只在交付时才写，所以本例两种情形都是空；`RawText` 在识别返回时就写了，所以只有识别中取消才是空，整理中取消已经留着原话。因此「结果文字为空」不等于「识别原话也为空」。录音是否保留及其期限不在这步展开。

### 接下来

给 session 在每一站的状态起名字，再看它能怎样结束。

### 源码出处

公开基线：<code>sglang-omni@<wbr>48ee40b2563492de95ef<wbr>c952a0c7470db087d8a9</code>，路径均相对该仓库。

- 取消仍在运行的当前或后台 session：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:256-289</code>。
- 识别返回后的取消检查，位于写入识别原话之前：<code>Voxt/<wbr>internal/<wbr>session/<wbr>run_listen.go:397-417</code>。
- 整理返回后的取消检查，位于交付之前：<code>Voxt/<wbr>internal/<wbr>session/<wbr>cleanup.go:35-77</code>。
- 取消结束、最小录音长度与历史写入：<code>Voxt/<wbr>internal/<wbr>session/<wbr>run.go:398-414,<wbr>446-460,<wbr>510-529</code>。
- 测试覆盖录音、识别和整理时取消，不粘贴文字；够长的录音留下已取消记录，过短则不留：<code>Voxt/<wbr>internal/<wbr>session/<wbr>session_test.go:294-344</code>。

## 第 5 步 · session 在每一站有一个名字

> **一句话：** 一次听写就是一个 session；它在每一站有一个状态名字，最后以 done、cancelled 或 failed 结束。

### 图上是什么

- 六个框按顺序出现：`idle`、`recording`、`recognizing`、`composing`、`delivering`、`done`。
- 每个框有状态名字、session 正在做什么，以及它对应第 2 步的哪一站。session ID 一直是 A；换的只是它状态的名字。
- `idle` 是按快捷键之前、还没有 session 的状态。
- 蓝色高亮一格一格移动；箭头随着它进入的框一起出现。
- 链条下方出现两个红框：`cancelled`（运行中按取消）和 `failed`（出错结束）。
- 这六个是成功路上的状态；`done`、`cancelled`、`failed` 是三种结束，一个 session 只会走到其中一种。

### 状态链

$$
\mathrm{idle} \rightarrow \mathrm{recording} \rightarrow \mathrm{recognizing} \rightarrow \mathrm{composing} \rightarrow \mathrm{delivering} \rightarrow \mathrm{done}
$$

| 名字 | 图上是什么意思 | 对应第 2 步哪一站 |
|---|---|---|
| `idle` | 还没有 session | 按键前 |
| `recording` | 麦克风的声音正在进来 | 按键和 helper |
| `recognizing` | 声音正在变成文字 | 语音模型 |
| `composing` | 识别出的文字正在整理 | 整理 |
| `delivering` | 文字正在放到光标处或卡片上 | 看到文字 |
| `done` | session 已经结束 | 开启保存时写历史 |
| `cancelled` | 你在运行时停掉了它 | 不在成功路上 |
| `failed` | 一个错误结束了它 | 不在成功路上 |

### 代入图上的数

成功路上有六个名字，另外两种结束。这些是源码自己的状态名，不是构造的数量。图上没有耗时或时长，箭头只表示先后。

`done` 只表示 session 已经结束。是否写入一条记录取决于设置和这次 session 的起点：本章的例子开启保存，而 `Try` 什么都不留，关掉历史的 session 也不会新增记录。

### 源码里的状态

`State` 是一个字符串类型，有九个常量：`idle`、`reading`、`recording`、`recognizing`、`composing`、`delivering`、`done`、`cancelled`、`failed`。`Live()` 对 `reading`、`recording`、`recognizing`、`composing`、`delivering` 为真；`Ended()` 对 `done`、`cancelled`、`failed` 为真。

`reading` 不在听写这条路上。翻译会在录音前先读你选中的文字，那时用的是 `reading`。图上的脚注写了这一点，听写状态链则没有画它。

状态放在 session 的 snapshot 里：session 开始时设置 `Snapshot.State`，之后随它移动而更新。本步画的是这些名字；第 3 步的身份检查和第 4 步的取消检查读的是同一份 snapshot。

### 接下来

一个新的 `Start` 请求在 session 还在运行、或后台答案还在整理时到达，会怎样？

### 源码出处

公开基线：<code>sglang-omni@<wbr>7b2818129760a5cb105b2f<wbr>f5f7ec64220675b0a1</code>，路径均相对该仓库。

- 九个状态常量：<code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:63-72</code>。
- `Live()` 与 `Ended()`：<code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:74-85</code>。
- `reading` 属于翻译：<code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:64-65</code>。
- 状态随 snapshot 传递：<code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:154-160</code>。

## 第 6 步 · 一个 live session 挡住新的开始

> **一句话：** 有 session 在运行时，`Start` 返回 `ErrBusy`，什么都不开始；后台有答案时，只有不需要自己卡片的开始才放行。

### 图上是什么

- 四个开始请求，各有自己的 id（S1–S4）和固定输入；门依次回答每一个，每个答案从 `检查中…` 变成一个结果。
- `S1 · 有前台 session 在运行`：前台 `在跑`，后台没有答案，开始任意；门答 `拒绝 · ErrBusy`，什么都不开始，也不生成新 ID。
- `S2 · 后台有答案 · 不带卡片`：前台 `空`，后台有答案在写，这次开始不需要卡片——普通听写，或关掉答案卡的翻译。门答 `开始 B`。
- `S3 · 后台有答案 · 要自己卡片`：前台 `空`，后台有答案在写，这次开始需要自己的答案卡——Try、改写、开着答案卡的翻译，或重试。门答 `拒绝 · ErrBusy`。
- `S4 · 什么都没在跑`：前台 `空`，后台没有答案；门答 `开始`。
- 脚注解释两个名字：卡片是答案等待的答案卡（第 2 步的结果小窗）；`ErrBusy` 表示什么都不开始。
- 四个请求共用一道门；它们的输入不变，变的是每个请求自己的答案。app 外壳是另一层：快捷键先把不带卡片的答案放到后台，再调 `Manager.Start`（`app/session_control.go:89-134`）；「不带卡片」在 `leavesCard` 里判定（`app/session_control.go:255`）。舞台画的是 `Manager` 的门，不是外壳这些分支。

### 开机门

| 情况 | 新的 `Start` 结果 |
|---|---|
| 有前台 session 在运行，不管有没有后台答案 | `ErrBusy`，什么都不开 |
| 没有前台 session；后台答案在运行；不带卡片的开始——普通听写，或关掉答案卡的翻译——且不是 `Try` | 开始 |
| 没有前台 session；后台答案在运行；要自己卡片的开始——`Try`、改写、开着答案卡的翻译，或重试 | `ErrBusy`，什么都不开 |
| 没有前台 session，也没有后台答案 | 开始 |

这道门和第 1 步那句「每次成功开始都有新标签」是同一件事：返回 `ErrBusy` 的开始不算成功开始，也就没有 session ID。

`Try` 是从页面的 Try 区开始的请求：结果留在那里，不插入、也不保存。它不是重试。答案卡上的重试通过 `Text` 传入，是一次改写或翻译，所以后台答案还在时，它的「要自己卡片」条件本身就会被挡。

这张表是 `Manager.Start` 自己的检查。app 外壳可以在有 session 在跑时更早地拒绝 `Try`，根本不到 `Manager.Start`（`app/session_control.go:105-114`）。所以这些行是 `Manager.Start` 的门，不是 Try 路线。

### 代入图上的数

最多一个前台 session，最多一个后台答案。`ErrBusy` 是直接返回的错误，不是等待或排队；不会把它记下来稍后再开。图上没有耗时数字。

### 源码里的开机门

核对的是当前 main `0dbcbd88e`。`Start` 创建 run 之前检查两件事。当前 session 还在运行，就返回 `ErrBusy`（`manager.go:211`）。后台答案还在运行，而新请求需要自己的卡片（不是不带卡片）、或者带着 `Try`，也返回 `ErrBusy`（`manager.go:206-208`）；不带卡片是指听写，或把 `ShowCard` 关掉的翻译。否则它创建新的 run，并把它设为当前 session。

版本桥。更早的固定基线 `7b2818129` 没有这条例外：它的后台检查是 `req.Kind != KindTranscribe || req.Try`（当时的 `manager.go:204`），所以后台答案还在时只有普通听写能跑。当前 main `0dbcbd88e` 加上「不带卡片」规则 `cardless := Transcribe || Translate && !ShowCard`（`manager.go:206`）。差别只有一种情况：关掉答案卡的翻译；舞台画的是当前规则，其余门不变。

`Background` 只对当前 session、只在 `composing`、并且还没有后台答案时成功（`manager.go:254-268`）。它把 run 移到后台位置、清空前台位置，`Start` 就看不到运行中的前台 session 了。当前源码里，`Background` 接受改写或翻译的答案；听写不能移回后台，因为它的整理和交付仍占着前台。

`SkipLLM` 和 `Rethink` 可以结束或重启整理中听写的语言模型这一步。`StopLLM` 只用于符合条件的非听写答案卡：`CanStop` 要求 kind 不是听写、答案正在卡片上整理、没有 `Try`、草稿非空，因为停在听写的整理半路会丢掉后面说的话。三个都不是新 session；本章的「少讲了什么」列出了它们。

### 接下来

是哪几道检查让 A 的结果留在 A？把本章四道检查收进一张图。

### 源码出处

公开基线：<code>sglang-omni@<wbr>0dbcbd88e41487468cd087<wbr>b77093fc34f1cc0d5b</code>（当前 main）。上面的版本桥另引 <code>7b2818129760a5cb<wbr>105b2ff5f7ec64220675b0a1</code> 作旧规则。路径均相对该仓库。

- `Start` 的两道 `ErrBusy` 检查与「不带卡片」判断：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:204-214</code>。
- `ErrBusy` 本身：<code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:348-349</code>。
- `Background` 把整理中的答案移到后台：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:254-268</code>。
- app 外壳的 `startSessionID` 与后台检查：<code>Voxt/<wbr>app/<wbr>session_control.go:89-134</code>；在 <code>:129</code> 调 `Manager.Start`。
- `leavesCard` 判定这次开始不带卡片：<code>Voxt/<wbr>app/<wbr>session_control.go:255</code>。
- `answerBackgroundable` 与 `backgroundAnswer`：<code>Voxt/<wbr>app/<wbr>session_background.go:22,33</code>。
- `SkipLLM`、`StopLLM`、`Rethink`：<code>Voxt/<wbr>internal/<wbr>session/<wbr>manager.go:320,334,350</code>。
- `StopLLM` 的适用条件（`CanStop`）：<code>Voxt/<wbr>internal/<wbr>session/<wbr>session.go:272</code>。
- 后台测试：第二次开始得到 `ErrBusy`、普通听写可以开始、`StopLLM` 仍能到达后台答案：<code>Voxt/<wbr>internal/<wbr>session/<wbr>background_test.go:26-71,<wbr>77-111</code>。

## 第 7 步 · A 的结果为什么留在 A

> **一句话：** 本章的检查作用在两个事件上：一次开始到达（新标签，和一个在跑的门），一个结果到达（同一个 run 的检查，取消的检查）。它们不是一条让晚到结果依次穿过的流水线。

### 图上是什么

- 四道检查，各自放在它真正作用的事件上；每个答案从 `检查中…` 变成一个结果。
- 一次开始到达时：`新标签` 生成新的 session ID（A ≠ B）；`只有一个在跑？` 在有 session 在跑时立即拒绝（`拒绝 · ErrBusy`）。
- 一个结果到达时：`同一个 run？` 让晚到结果只写回自己的 run（写进 A，不写进 B）；`取消了吗？` 让取消的 run 什么都不交付（`不交付 · Result 空`）。
- 两个分组标题说明每一对检查作用在哪个事件上。最后一条带子收口：A 的文字留在 A；B 的文字留在 B，这回答了开场的问题——两次听写怎样分开各自的结果。
- 脚注提出下一章的问题：一个按键怎样变成 Go app 读到的消息。

### 四道检查

| 事件 | 检查 | 哪一步 | 结果 |
|---|---|---|---|
| 一次开始到达 | 新标签 | 第 1 步 | 新听写拿到新的 ID（A ≠ B） |
| 一次开始到达 | 只有一个在跑？ | 第 6 步 | 第二次开始当场被拒（`ErrBusy`） |
| 一个结果到达 | 同一个 run？ | 第 3 步 | 晚到结果写进自己的 run（A），不写进 B |
| 一个结果到达 | 取消了吗？ | 第 4 步 | 取消的结果不被交付（`Result` 空） |

### 代入图上的数

这些值是第 1 步的 A、B 教学代称，不是真实 session ID。图上没有耗时；每行写一个事件、一道检查和它产生的值。

### 这一步用到源码的哪里

这一步不新增机制。新标签是第 1 步的 `Manager.Start` 与 `NewID`；一个在跑的门是第 6 步的两道 `ErrBusy` 检查；同一个 run 的检查是第 3 步的 `Manager.update`；取消的检查是第 4 步的 `Manager.Cancel` 与已取消记录。晚到结果不会穿过新标签或开始门这两道检查；它们在一次开始到达时才作用。`ErrBusy` 当场返回，不是等或排队。

### 接下来

按键和取消键都来自另一个程序。一个按键怎样变成 Go app 读到的消息，权限又在哪些地方检查？

### 源码出处

不新增源码行：本步复用上面第 1、3、4、6 步；各自的固定基线和行号写在对应小节。
