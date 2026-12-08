## 第 1 步 · 一个键，一个会话

> **一句话：** 单按一次右 ⌘ 就开始一条笔记：它其实是一个带 note 标记的普通听写会话，用的麦克风和整理都和听写一样。

- 笔记快捷键默认是单按右 ⌘，不是组合键。
- 在一份已经用别的快捷键单按右 ⌘ 的旧设置里，升级后笔记键一开始是关的；笔记页给出「关」、预设和「自定义」。
- 正在录音时，按笔记键不会开始第二条笔记；它只是普通的停止（打开「严格快捷键」时，只有正在录音那个功能自己的键才停）。

### 图上是什么

图上画一枚很大的右 ⌘ 键。第一次单按把它点亮，并打开一张写着 `NOTE SESSION` 的卡：同一支麦克风、同样的整理，还有 `note: true` 这个标记。再按一次这个键就停，因为正在录音的会话自己的键总是停止。旁边一张卡画升级时的情况：一份旧设置已经用别的快捷键单按右 ⌘，升级后笔记键就空着，笔记页会告诉你怎么设一个。

### 代码在哪里做

`Features.Note` 是一个 `Hotkey`；默认值是 `DefaultNote = "RightCommand"`，触发方式是 `TriggerTap`（`Voxt/internal/settings/settings.go:396-398、416`）。触发方式固定成单按：行为说明写的是「单按」，空键等于关（`Voxt/docs/behavior.md` §5.33）。没有 note 键的旧设置读出来就是这个默认值；`migrateNoteKeys` 在旧设置里别的快捷键已经单按右 ⌘ 时把它留空（`settings.go:545-560`）。当前文档里的冲突只由 `hotkey.Check` 报出来，不在这里清空。

`Route` 按会话所处的阶段决定一次按键做什么（`Voxt/internal/hotkey/route.go:58-84、125-145`）：Idle 或 Composing 时单按开始这个功能的会话；Recording 时按键变成 `Stop`，打开「严格快捷键」时只有正在录音那个功能自己的键才行。快捷键处理器把笔记开始变成 `session.StartRequest{Kind: store.KindTranscribe, Note: true}` 并直接开始；笔记永远不算「试一试」（`Voxt/session_hotkeys.go:202-214`）。笔记页的快捷键行有预设、关和自定义；键为空时写「去设置一个快捷键」（`Voxt/notes_page.go:105-148`；`Voxt/notes_view_state.go:112-140`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 默认键 | `RightCommand` | `DefaultNote`，`settings.go:396-398` |
| 冲突时留空 | 只限旧文档 | `migrateNoteKeys`，`settings.go:545-560` |
| 触发方式 | 单按 | `TriggerTap`，`settings.go:416`；`behavior.md` §5.33 |
| 开始要按几下 | 1 | 按 `Route` 构造的例子 |
| 停下要按几下 | 1 | Recording 中会话自己的键，`route.go:133-145` |

### 这一步故意不展开

图上不列每个预设、按键录制器和「别的 ActNow app 占了这个键」的警告；它们在笔记页和 `hotkey.Check` 里。图上也不画录音时的浮窗。

### 接下来

这个会话和听写是同一个。第 2 步讲它唯一的不同：结束后的文字去哪里。

## 第 2 步 · 存下来，而不是打出去

> **一句话：** 一次听写把文字打在光标所在的地方；一条笔记不同，它把结果写成笔记表里的一行，而且这一行不写历史，也不留录音。

- 同一句话 `buy oat milk` 有两个去向。
- 听写把文字放进你正在用的那个 app 的光标处。
- 笔记写下一行，带 `id`、`text`、`created_at` 和 `app_name`；笔记页重新读一遍，浮窗提示「已存到笔记」。

### 图上是什么

同一句话在最上面。左边「听写」把它放进一个输入框，光标在末尾，旁边写「打在光标所在的地方」。右边「存成笔记」画出笔记表的一行：`id`、`text`、`when`、`from`（代码里后两个叫 `created_at` 和 `app_name`）。下面一行写 `不写历史 · 不留录音`；这一支不画历史面板，因为什么都进不去。

### 代码在哪里做

`finish` 按请求分三支（`Voxt/internal/session/run.go:348-362`）：结果是空的、或者是「试一试」就结束；笔记调用 `saveNote`；其余走交付。`saveNote` 把 `store.Note{ID: r.id, Text: result, CreatedAt: 会话开始时间, AppName: 目标 app 的名字}` 写进笔记表，超时十秒（`run.go:503-510`）。存储会去掉首尾空白，空笔记不存（`Voxt/internal/store/sqlitestore/notes.go:17-31`）。

`inHistory` 对状态是 Done、且识别没有失败的笔记返回 false；`keepsRecording` 又先要求有历史记录，所以也返回 false（`run.go:577-596`）。于是存好的笔记不写历史，也不留 WAV。会话结束时 shell 重新读笔记页，并显示绿色的「已存到笔记」（`Voxt/session_link.go:399-401、426-427`）。如果 `saveNote` 失败，`finish` 会记一个降级的问题，结果改为放进答案卡，成功提示也不显示（`run.go:356-362`；`session_link.go:402-427`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 一行笔记的字段 | 4：`id`、`text`、`created_at`、`app_name` | `store.Note`，`sqlitestore/notes.go:17-31` |
| 写下的历史记录 | 0 | 存好笔记的 `inHistory`，`run.go:577-586` |
| 留下的录音 | 0 | `keepsRecording`，`run.go:588-596` |
| 保存超时 | 10 秒 | `saveNote`，`run.go:508` |

### 这一步故意不展开

图上不画 SQL 语句，也不画保存失败时退到的答案卡。它不画笔记的原始录音，因为存好的笔记没有录音。

### 接下来

存好是最顺的一条。第 3 步是另一条：识别失败或者你取消。

## 第 3 步 · 失败会留下一条历史

> **一句话：** 被取消或识别失败的笔记不会存成笔记；它变成一条带录音的历史，重试可以再跑一次，但改的只是那条历史。

- SAVED 是成功那条：一条笔记出现，历史是空的，也不留录音。
- FAILED OR CANCELLED 是另一个例子：笔记不在，出现一条带录音的历史，那条历史上有重试。
- 重试更新的是历史；它永远不写笔记表。清空历史只删历史，所以笔记留着。

### 图上是什么

两个标好名字的面板，各自有各自的结局。`SAVED` 画出笔记那一行，下面历史是空的，并用虚线框写「不留录音」。`FAILED OR CANCELLED` 里笔记只是虚线框（没有存下），同时出现一条历史，写着「为了重试留着录音」；重试那行就在同一条历史上。页脚说清空历史不删笔记。

### 代码在哪里做

状态不是 Done、或者识别失败时，`inHistory` 保留记录；识别失败或用户取消时，`keepsRecording` 保留 WAV（`Voxt/internal/session/run.go:577-596`）。`keep` 写下这条记录，包括 `RawText`、`Result`、app 和各段耗时，并把 PCM 复制成历史里的 WAV（`run.go:513-575`）。历史行上的重试会对这条记录调用 `manager.Retry`（`Voxt/session_link.go:416-418`；`Voxt/history_retry.go:27-59`），重试跑的是一个拥有这条记录的 `historyRetry` 会话（`run.go:72-74`）。写笔记只在 `req.Note` 时发生（`run.go:356-362`），所以重试永远碰不到笔记表。

清空历史执行 `DELETE FROM history`（可以按功能筛）并返回删掉的录音名（`Voxt/internal/store/sqlitestore/history.go:216-230`）。笔记在自己的 `notes` 表里（`Voxt/internal/store/sqlitestore/notes.go`），所以清空历史会留下它们，更新日志里也是这么写的（`Voxt/CHANGELOG.md` 的笔记一条）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 失败时新增的笔记行 | 0 | 这条路不调 `saveNote`，`run.go:348-362` |
| 失败时的历史记录 | 1 | `inHistory` 与 `keep`，`run.go:577-586、513-575` |
| 失败时留下的录音 | 1 | `keepsRecording`，`run.go:588-596` |
| 重试改的对象 | 那条历史 | `history_retry.go:27-59` |

### 这一步故意不展开

图上不画七天的重试保留、取消键，或历史页的其它动作；那些在第 9 章。它也不画 Final 失败但还有实时文字的情形：那条笔记仍可能被存下，而失败的 Final 同时留下一条带录音的历史（`behavior.md` §5.33）。

### 接下来

第 4 步是这些存好的行出现的那个页面。

## 第 4 步 · 笔记页

> **一句话：** 笔记页按从新到旧列出笔记，每条带时间和来源 app；复制、编辑、删除只作用在一条上，编辑写回同一条笔记，时间和 app 都不变。

- 三条笔记从新到旧出现；每条显示正文、`2 分钟前 · Notes`，以及复制、编辑、删除。
- 编辑就在原位打开这一行；保存只改正文并写回同一条；取消什么都不改。
- 删除移走一条：计数从 3 掉到 2。别处清空历史不会动这些笔记。

### 图上是什么

页头是 `笔记 · 3`，下面是快捷键一行 `快捷键：右 ⌘`，再下面三行。第一行打开一个文本框，带保存和取消；保存后显示 `buy oat milk soon`，时间和来源 app 不变。第二行被删掉，下面写「删掉一条：剩 2 条」。

### 代码在哪里做

`List` 按 `created_at DESC, id DESC` 排序（`Voxt/internal/store/sqlitestore/notes.go:34-43`）。视图状态用正文、`uitext.TimeAgoFor` 和 `AppName` 拼出每一行，并加上复制、编辑、删除的标签（`Voxt/notes_view_state.go:95-110`）。`noteRow` 画正文、时间和 app，以及三个按钮；编辑打开一个 2 到 8 行的文本框，带保存和取消（`Voxt/notes_page.go:57-103`）。`saveNoteEdit` 找到存下的那条笔记，只改正文再写回，所以时间和 app 不变（`Voxt/notes_controller.go:115-142`）。删除调用同一个笔记表，并弹一条确认提示（`notes_controller.go:144-163`）。没有笔记时页面写「还没有笔记」和怎么录；键关着时提示去设一个（`notes_page.go:45-47`；`notes_view_state.go:128-140`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 列出的笔记 | 3 | 构造的例子 |
| 删掉一条后 | 2 | `Delete`，`notes_controller.go:144-163` |
| 原位编辑的行 | 1 | `noteRow`，`notes_page.go:57-103` |
| 编辑时保留的字段 | 时间和来源 app | `saveNoteEdit` 复用这条笔记，`notes_controller.go:115-142` |

### 这一步故意不展开

图上不画空列表、快捷键编辑器、来源 app 图标，也不画删除后的提示。它也不展开 1.x 那套完整笔记系统（标题、状态、优先级、导出到 Obsidian 和提醒事项），这个版本没有这些。

### 接下来

这是最后一个附录；书到这里结束。
