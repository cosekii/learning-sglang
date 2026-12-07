## 第 1 步 · 一只麦克风，两张 PNG

> **一句话：** 菜单栏换的是两张麦克风图：Recording 那张多一个实心圆点，圆点在会话在跑或者会议在开时亮。

- 静息时用 `Idle` 图。会话在听或在忙时换成 `Recording` 图，也就是同一只麦克风加一个圆点。
- 菜单第一项在会话没跑时写「开始转录」，在跑时写「停止转录」。
- 开会也亮圆点，但这一项仍是「开始转录」，因为两个问题不一样。

### 两张图和两个问题

包里内嵌两张 36×36 的模板 PNG：`Idle` 和 `Recording`，`trayicon.Icon` 从中选一张（`Voxt/internal/trayicon/trayicon.go:32-38`；`Size` 在 `:20-21`）。MyGo 把托盘图标显示成 18 pt 高，所以 Retina 上一个图片像素对一个设备像素。两张都是模板图，macOS 按菜单栏深浅给它着色。

圆点状态是 `trayShowsRecording`，它返回 `a.sess.State.Live() || a.meetingActive()`（`Voxt/tray.go:176-179`）。菜单第一项只看 `a.sess.State.Live()`（`Voxt/tray.go:200-203`）。所以只开会时，图标换成 `Recording` 图、圆点亮着，而这一项仍写「开始转录」；舞台把它和听写并排画，两个输入不混在一起。

### 图上出现的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 图片大小 | 36 × 36 px | `trayicon.Size`，`trayicon.go:20-21` |
| 显示高度 | 18 pt | MyGo 的托盘，`trayicon.go:4-7`、`tray.go:70` |
| 图标 PNG | 2 张（`Idle`、`Recording`） | `trayicon.go:32-38` |

### 图上没有画

菜单里还能开始会议，更新待装时菜单也会变；这两样都没画。舞台上只画菜单栏右上角，不是整个屏幕。

### 接下来

图标下面的菜单还列最近结果和麦克风；第 2 步讲最近结果。

## 第 2 步 · 最近三条结果

> **一句话：** 菜单列出最新三条完成且有文字的结果，每条就是同一条记录的结果，截到 26 个显示单位；点一下复制整段，并弹出「已复制」。

- 历史列表有四条：三条完成且有文字，一条失败没有文字。菜单里只出现完成的那三条。
- 第一条历史记录和第一条菜单记录是同一条结果：菜单显示这条记录的 `Result`，截到 26 个显示单位。
- tooltip 保留整段文字，最多 400 个字符。复制成功弹「已复制」；写失败弹「无法复制」。

### 取哪几条，还是同一条结果

`RecentResults` 从最新的记录往前走，只留 `StatusDone` 且 `Result` 非空的（`Voxt/internal/uitext/history.go:154-167`）。`trayItems` 要 `trayRecentN = 3` 条，每行标签写成 `Copy: <TrayLabel(result)>`，放在灰掉的「最近结果」标题下（`Voxt/tray.go:46、249-253`）。所以历史面板和菜单显示的是同一个字符串，不是两句不同的话。

`TrayLabel` 先把连续空白合成一个空格，截到 `TrayRecentWidth = 26` 个显示单位，给省略号留一格；如果切点落在拉丁词中间就退回到空格，去掉末尾标点，再加 `…`（`Voxt/internal/uitext/format.go:121-153`）。中日韩字符算 2，组合记号、U+200B 或 U+FE0F 算 0，其他字符算 1（`runeWidth`，`format.go:168-176`；`WideRune`，`format.go:188-193`）。`trayTip` 把 tooltip 截到 `trayTipRunes = 400` 个字符（`Voxt/tray.go:129-135`）。

`copyRecent(text, true)` 把整段文字写进剪贴板，写成功时调用 `a.toast(i18n.T("Copied"))`（`Voxt/tray.go:284-296`）；`TestTrayRecent` 就期待两条 `Copied` 提示（`Voxt/tray_test.go:135`）。写失败时调用 `a.toast(i18n.T("Could not copy: %v", err))` 后返回，所以成功提示和失败提示是两条分开的分支。

### 图上出现的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 列出的条数 | 3 | `trayRecentN`，`tray.go:46` |
| 标签宽度 | 26 个显示单位 | `TrayRecentWidth`，`format.go:126` |
| 一个汉字 | 2 个单位 | `runeWidth`，`format.go:168-176` |
| 组合记号、U+200B、U+FE0F | 0 个单位 | `runeWidth`，`format.go:168-176` |
| tooltip | 400 个字符 | `trayTipRunes`，`tray.go:47` |
| 成功提示 | `Copied` | `tray.go:294`、`tray_test.go:135` |

### 图上没有画

舞台上不画 tooltip 的全文和完整的退格规则；第一行是一条构造的结果，在历史里显示整段，在菜单里截断。

### 接下来

同一个菜单里还有一份麦克风列表；第 3 步把它的勾和菜单顺序分开。

## 第 3 步 · 麦克风子菜单

> **一句话：** 麦克风子菜单保持 helper 上次报来的顺序，点一下只移动勾；设置里的首选项列表才把设备移到最前。

- 子菜单按 helper 上次读到的顺序列出设备，这次录音会用的那个打着勾。
- 点 AirPods Pro，勾移到那一行；子菜单顺序不动。
- 设置 → 音频把首选项列表重排，AirPods Pro 到最前，下一次录音就用它。

### 两份列表

`trayMicrophones` 用 `a.audio.devices` 建子菜单，也就是 helper 上次列出的输入设备（`Voxt/tray.go:267-279`）。每行是一个单选菜单项，当其 id 等于 `deviceInUse(...)` 时打勾。子菜单按 `a.audio.devices` 原有顺序遍历，不按首选项列表排序。

点击调用 `useDevice`，把 `settings.Audio.Devices` 改写成选中的 id 在最前，并记下名字（`Voxt/tray.go:226`；`Voxt/settings_audio_controller.go:130-135`）。设置页读这份首选项列表，所以它重排。`TestTrayMicrophone` 要求点击后子菜单仍是 `[MacBook Air Microphone, AirPods Pro ✓]`，而保存的 `Devices` 变成 `[AirPodsPro:input, BuiltInMicrophoneDevice]`（`Voxt/tray_test.go:171-186`）。

`a.audio.devices` 为空时，子菜单只有一行灰掉的「没有可用的麦克风」（`Voxt/tray.go:269-272`）。

### 图上出现的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 画出的设备 | 3 个 | 构造例子 |
| 没设备时的灰行 | 1 行 | `tray.go:269-272` |
| 子菜单顺序 | helper 上次读到的顺序 | `tray.go:267-279` |
| 设置顺序 | 首选项列表，第一个在前 | `settings_audio_controller.go:130-135` |

### 图上没有画

舞台上不画 helper 读设备和 `Audio.devices` 文档。设备名是构造的。

### 接下来

菜单最后几项是「打开 Voxt」、设置和退出；关窗是另一个问题。

## 第 4 步 · 关窗，还是退出

> **一句话：** 继续运行开着时，关窗只是隐藏，点菜单里的「打开 Voxt」再显示；把继续运行关掉，关窗就退出，没有东西能把它叫回来。

- 两个设置一开始都开。关窗后窗口消失，菜单栏图标还在。
- 菜单里的「打开 Voxt」把窗口再显示出来；点 Dock 图标时应用被激活，也做同样的事。
- 另一个关掉继续运行的输入单独画：同一个关窗动作，应用退出，走不到任何菜单项。

### 关闭、再打开和另一个输入

只有 `a.prefs.General.CloseToTray` 为真、没有在退出、并且 `a.tray != nil` 时，`windowClosing` 才阻止关闭并隐藏窗口（`Voxt/tray.go:337-344`）。这三条有一条不成立，关闭就继续，随后 `OnClosed` 让应用退出（`Voxt/tray.go:313-315`）。开会不改变这个判断：`windowClosing` 只看设置、退出标志和托盘。

菜单里的「打开 Voxt」调用 `a.showMainWindow`（`Voxt/tray.go:255-258`），它在有窗口时调用 `a.life.Show()`（`Voxt/tray.go:296-304`）。点 Dock 图标走另一条路：`OnActivate` 调 `reopenWindow`，窗口不可见时把它显示出来（`Voxt/tray.go:316、354-359`）。舞台用的是菜单项，所以写 `showMainWindow`。

两个默认值在设置文档里：`general.menuBar` 和 `general.closeToTray` 都是 `true`（`Voxt/docs/settings.md:90-92`）。

### 图上出现的数字

| 设置 | 默认 | 从哪来 |
| --- | --- | --- |
| `general.menuBar` | `true` | `settings.md:90` |
| `general.closeToTray` | `true` | `settings.md:92` |
| 隐藏要求托盘存在 | 是 | `tray.go:340` |
| 菜单再打开 | `showMainWindow` | `tray.go:255-258、296-304` |

### 图上没有画

舞台上不画 Dock 菜单里的会话列表和更新项。它画一个窗口从可见到隐藏再回到可见，另外单独画关掉继续运行时的关窗。

### 接下来

窗口藏起来了，应用还在干活。背后是谁在跑？下一个附录跟着应用启动的那个 helper 进程：先发 `helper.hello`，崩了就重启（第 30 章）。
