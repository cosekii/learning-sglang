## 第 1 步 · 一个键，一个会话

> **一句话：** 空闲时单按一次右 ⌘ 就开始一条笔记：它其实是一个带 note 标记的普通听写会话，用的麦克风和整理都和听写一样；再按同一个键就停下。

- 笔记快捷键默认是单按右 ⌘，不是组合键。
- 在一份已经用别的快捷键单按右 ⌘ 的旧设置里，升级后笔记键是关的；存下的设置不改写，但运行时计划保留先出现的绑定、丢掉后出现的笔记绑定，`hotkey.Check` 也会报出这个冲突。
- 笔记从 Idle 开始。Composing 时 `Route` 也会返回 `Start`，但处理器在真正开始前就拒绝 Note，所以流式回答旁边不会冒出笔记会话。

### 图上是什么

第 0 相只画右 ⌘ 键。第一次单按把键点亮，并打开一个写着 `NOTE SESSION` 的面板：同一支麦克风、同样的整理，还有 `note: true`；下一相出现录音圆点。第二次单按让同一个会话显示停下，圆点消失。页脚说升级时的情况：一份旧设置已经用别的快捷键单按右 ⌘，升级后就没有笔记键。

### 代码在哪里做

`Features.Note` 是一个 `Hotkey`；默认值是 `DefaultNote = "RightCommand"`，触发方式是 `TriggerTap`（`Voxt/internal/settings/settings.go:396-398、416`）。触发方式固定成单按：空键等于关（`Voxt/docs/behavior.md` §5.33）。没有 note 键的旧设置读出来就是这个默认值；`migrateNoteKeys` 在旧设置里别的快捷键已经单按右 ⌘ 时把它留空（`settings.go:545-560`）。

存下的设置和运行时计划在「当前文档有冲突」时不一样。`hotkey.Build` 按设置顺序添加绑定，遇到键和行为都相同的后一个绑定时跳过（`Voxt/internal/hotkey/hotkey.go:431-461`）；所以 `Features.Note.Keys` 里还写着右 ⌘ 时，运行时可能已经没有这条笔记绑定。`hotkey.Check` 会把这个冲突报到页面上。

`Route` 在 Idle 时开始一个功能，在 Composing 时对 Note 也会返回 `Start`（`Voxt/internal/hotkey/route.go:58-84、125-145`）。真正把它收窄到 Idle 的是处理器：Composing 里的 Note 请求会提前返回（`Voxt/session_hotkeys.go:179-181`）。从 Idle 开始时，处理器把笔记开始变成 `session.StartRequest{Kind: store.KindTranscribe, Note: true}` 并开始；笔记永远不算「试一试」（`session_hotkeys.go:202-214`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 默认键 | `RightCommand` | `DefaultNote`，`settings.go:396-398` |
| 触发方式 | 单按 | `TriggerTap`，`settings.go:416`；`behavior.md` §5.33 |
| 开始要按几下 | 1 | Idle 开始，`session_hotkeys.go:202-214` |
| 停下要按几下 | 1 | Recording 中会话自己的键，`route.go:133-145` |
| Composing 时开笔记 | 拒绝 | 处理器，`session_hotkeys.go:179-181` |

### 这一步故意不展开

图上不列每个预设、按键录制器，也不画「别的 ActNow app 占了这个键」的警告。图上不画录音时的浮窗，也不画 Composing 那种情况。

### 接下来

这个会话和听写是同一个。第 2 步讲结束后的文字去哪里。

## 第 2 步 · 存下来，而不是打出去

> **一句话：** 同一句话分两次单独的运行；历史默认开着时，听写把它打在光标处并写一条历史，干净的笔记（语音识别没有失败，但文字仍可能不对）把它存进笔记表，不写历史，也不留录音。

- 两次运行是分开的：一次是负责交付的听写请求，另一次是负责保存的笔记请求。重复同一句话只是为了对照两个去向。
- 这一行带 `id`、`text`、`created_at` 和 `app_name`。图上后两个写成 `when` 和 `from`，并把 `id` 说成这条笔记唯一的编号、`from` 说成它来自哪个 app；这一跑标成 `干净的笔记`。
- 历史默认开着（`Privacy{KeepHistory: true}`，`settings.go:407`）。听写不是笔记，`inHistory` 会留下它的记录并写一条；历史关着时，两跑都不写记录。
- 干净的笔记只表示语音识别没有失败，不代表文字一定对。干净的笔记不写历史，也不留 WAV。第 3 步是 Final 失败、两样都留下的情况。

### 图上是什么

同一句话在两次运行里都出现，旁白写出默认：历史开着。第 1 相填 `第 1 次 · 听写（不是笔记）`：文字出现在光标处，并出现 `历史（过去的听写）：开 → 一条，关 → 没有`。第 2 相加 `第 2 次 · 干净的笔记`，并写出可见的 `干净 = 语音识别（声音→文字）没有失败` 与 `文字仍可能不对`：出现四字段的一行，`id` 旁注明是这条笔记唯一的编号，`from` 旁注明它来自哪个 app。第 3 相加收尾两行 `不写历史 · 不留录音` 和 `笔记本身就是那份记录`。页脚说这是两次单独的运行，每次只走一条路。

### 代码在哪里做

`finish` 按请求分三支（`Voxt/internal/session/run.go:348-362`）：结果是空的、或者「试一试」就结束；笔记调用 `saveNote`；其余走交付。`saveNote` 写 `store.Note{ID: r.id, Text: result, CreatedAt: 会话开始时间, AppName: 目标 app 的名字}`（`run.go:503-510`）。存储会去掉首尾空白，空笔记不存（`Voxt/internal/store/sqlitestore/notes.go:17-31`）。

状态是 Done、且识别没有失败时，`inHistory` 对笔记返回 false；`keepsRecording` 又先要求有历史记录，所以也返回 false（`run.go:577-596`）。这就是图上干净的这一条。历史关着时，`inHistory` 对两跑都返回 false，听写也不写记录（`run.go:581-584`）。Final 失败那条在第 3 步。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 画出的运行 | 2 次，分开 | 构造的例子；`finish` 只选一支，`run.go:348-362` |
| 一行笔记的字段 | 4：`id`、`text`、`created_at`、`app_name` | `store.Note`，`sqlitestore/notes.go:17-31` |
| 听写的历史记录 | 1 | `inHistory`（不是笔记、历史开着），`run.go:577-586` |
| 历史关着时任一跑的记录 | 0 | `Privacy.KeepHistory`，`run.go:581-584` |
| 干净笔记的历史记录 | 0 | `inHistory`，`run.go:577-586` |
| 干净笔记的录音 | 0 | `keepsRecording`，`run.go:588-596` |

### 这一步故意不展开

`saveNote` 保存时有十秒超时（`run.go:508`）；本步任何相位都不画它。保存失败会记一个降级的问题，结果改放到答案卡；图上不画这个退路。

### 接下来

干净这一条最容易。第 3 步是 Final 失败但保住了实时文字，以及历史开关。

## 第 3 步 · 存下来，还可能进历史

> **一句话：** 干净识别存下笔记，不写历史；Final 失败但保住了实时文字时，这段文字仍可能存成笔记，而历史开着时还会留下一条历史记录和它的录音，重试更新的是那条记录。

- `RUN 1` 是干净识别：一条笔记，历史空着，不留录音，并提示「已存到笔记」。
- `RUN 2` 是 Final 失败但保住实时文字：笔记由这段文字存下，同时一条历史留着录音。重试更新这条历史；笔记仍是存下的那条。
- 历史开关决定记录和录音。历史关着时，两样都不留。只有音频至少达到最短长度时才复制 WAV。取消或没有文字的笔记不存笔记；只有历史开着时才留一条历史。
- 重试也可能再失败；无论成败，笔记都不变。

### 图上是什么

两次标好的运行，各有各的结局。`RUN 1 · 干净识别` 画出笔记行、空历史、虚线的「不留录音」，以及「已存到笔记」和笔记页重新读一遍。`RUN 2 · FINAL 失败，保住实时文字` 画出由实时文字存下的笔记，以及一条装着录音的历史；重试那行在历史框里，变成「又识别了一次」，同时一行说笔记仍是存下的那条。

### 代码在哪里做

只要笔记的结果不是空的，`finish` 就调用 `saveNote`（`Voxt/internal/session/run.go:348-362`），所以 `recognitionFailed` 为真时笔记仍可能存下。随后 `inHistory` 决定历史记录：遇到「试一试」、历史关着（`Privacy.KeepHistory`）、或者状态是 Done 且识别没有失败的笔记，它返回 false；Final 失败或取消则保留记录（`run.go:577-586`）。有记录、并且识别失败、用户取消或 KeepAudio 开着时，`keepsRecording` 保留 WAV（`run.go:588-596`）。`keep` 写下这条记录和录音（`run.go:513-575`）；只有结束路径看到的音频达到 `MinRecording` 时才会复制 WAV（`run.go:453-460、476-481`）。

历史行上的重试对这条记录调用 `manager.Retry`（`Voxt/session_link.go:416-418`；`Voxt/history_retry.go:27-59`）；重试跑的是一个拥有这条记录的 `historyRetry` 会话（`run.go:72-74`）。写笔记只在 `req.Note` 时发生，所以重试改的是历史，永远不碰笔记表。清空历史执行 `DELETE FROM history`（`Voxt/internal/store/sqlitestore/history.go:216-230`）；笔记在自己的 `notes` 表里（`sqlitestore/notes.go`），所以清空历史会留下它们。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 干净识别的笔记行 | 1 | `saveNote`，`run.go:356-362` |
| 干净识别的历史记录 | 0 | `inHistory`，`run.go:577-586` |
| Final 失败、有实时文字的笔记行 | 1 | 同一个 `saveNote`，`run.go:356-362` |
| Final 失败、历史开着的记录 | 1 | `inHistory`，`run.go:577-586` |
| Final 失败、历史开着的录音 | 1 | `keepsRecording`，`run.go:588-596` |
| 历史关着时的记录 | 0 | `Privacy.KeepHistory`，`run.go:581-584` |

### 这一步故意不展开

图上不画七天的重试保留、取消键，也不画 Final 失败且没有实时文字的情况（那时没有笔记，历史开着时留一条历史）。它不承诺重试一定成功；页脚说重试可能再失败。

### 接下来

第 4 步是这些存好的行出现的那个页面。

## 第 4 步 · 笔记页

> **一句话：** 笔记页从新到旧列出三条笔记；保存只改被编辑那一行的正文并标成已编辑；删除移走一行，页头按剩下的两条计数，其余行上移，一条划掉的线留着被删的文字。

- 三条笔记从新到旧出现。第一行写 `2 分钟前 · Notes`；另外两条带自己的时间和来源 app。
- 编辑就在第一行原位打开；保存把 `buy oat milk soon` 写回同一条并标成已编辑；取消什么都不改。
- 删除移走 `call the plumber`；页头从 `NOTES · 3` 变成 `NOTES · 2`，其余行上移，一条划掉的 `已删除 · call the plumber` 留着被删的身份。

### 图上是什么

页头 `NOTES · 3`，快捷键一行，三条笔记。第一行打开一个文本框，带保存和取消；保存后显示 `buy oat milk soon`、`2 分钟前 · Notes · 已编辑`。删除随后移走第二行：页头变成 `NOTES · 2`，第三行上移补位，划掉的已删除线在列表下面留着原来的文字。开启「减弱动态效果」时，末相就是这个状态。

### 代码在哪里做

`List` 按 `created_at DESC, id DESC` 排序（`Voxt/internal/store/sqlitestore/notes.go:34-43`）。视图状态用正文、`uitext.TimeAgoFor` 和 `AppName` 拼出每一行，并加上复制、编辑、删除的标签（`Voxt/notes_view_state.go:95-110`）。`noteRow` 画正文、时间和 app，以及三个按钮；编辑打开一个 2 到 8 行的文本框，带保存和取消（`Voxt/notes_page.go:57-103`）。`saveNoteEdit` 找到存下的那条笔记，只改正文再写回，所以时间和 app 不变（`Voxt/notes_controller.go:115-142`）。删除调用同一个笔记表，并弹一条确认提示（`notes_controller.go:144-163`）。没有笔记时页面写「还没有笔记」和怎么录；键关着时提示去设一个（`notes_page.go:45-47`；`notes_view_state.go:128-140`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 列出的笔记 | 3 | 构造的例子 |
| 删掉一条后 | 2 | `Delete`，`notes_controller.go:144-163` |
| 原位编辑的行 | 1 | `noteRow`，`notes_page.go:57-103` |
| 编辑时保留的字段 | 时间和来源 app | `saveNoteEdit` 复用这条笔记，`notes_controller.go:115-142` |
| 留下的被删身份 | `call the plumber` | 划掉的线；列表里不再有这一行 |

### 这一步故意不展开

图上不画空列表、快捷键编辑器、来源 app 图标，也不画删除后的提示。它也不展开 1.x 那套完整笔记系统（标题、状态、优先级、导出到 Obsidian 和提醒事项），这个版本没有这些。

### 接下来

笔记这件事讲到这里。
