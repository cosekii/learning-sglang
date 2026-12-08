## 第 1 步 · 服务器上的一张清单

> **一句话：** 更新之后 Voxt 自己不带更新说明；它从一台服务器读一份短清单，留下你正在运行那个版本的那条。

- 清单在 `https://voxt.actnow.dev/api/app/notifications`，就是 Voxt 1.x 用过的那台服务器。
- 一条有 `id`、`title`、`content`、`version` 和 `publishedAt`。
- `Fetch` 把可用的条目按 `publishedAt` 从新到旧排。

### 图上是什么

左边一张卡写着正在运行的版本 2.0.4，里面没有更新说明。右边服务器卡上有三条：2.0.3、2.0.4、2.0.5。等挑出运行版本那条时，2.0.4 这一行变成主题色，版本卡下面出现一张 `新功能 · 2.0.4` 的卡。

### 代码在哪里

`announce.URL` 是 `https://voxt.actnow.dev/api/app/notifications`（`Voxt/internal/announce/announce.go:26`）。条目字段是 `Announcement` 结构（`announce.go:36-42`）；`Fetch` 留下 `ID` 和 `Title` 非空的条目，并按 `PublishedAt.Compare` 降序排（`announce.go:74-76`）。Voxt 2 不自带更新说明；运行版本那条来自这份清单，存进通知文档（第 5 步）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 清单地址 | `voxt.actnow.dev/api/app/notifications` | `announce.URL`，`announce.go:26` |
| 构造清单条数 | 3 | 构造（2.0.3、2.0.4、2.0.5） |
| 运行版本 | 2.0.4 | 构造 |
| 响应上限 | 1 MiB | `maxBody = 1 << 20`，`announce.go:32` |

### 这里不展开

不讲服务器怎样决定发什么，也不讲条目可能带的封面图（Voxt 不用）。这里还没画对话框；第 5 步再画。

### 接下来

说明在服务器上，那 Voxt 什么时候去读？第 2 步讲时机。

## 第 2 步 · 什么时候查

> **一句话：** 它在启动时、以及每次回到前台时查，最多每十分钟一次，请求只带一个修订号字符串。

- `OnDidBecomeActive` 和启动都调用 `checkAnnouncements`。
- 正在查、或上次开始不到十分钟时，一次检查直接返回。
- 每次检查十二秒超时，用下载那个网络客户端，只发一个修订号。

### 图上是什么

一条时间线从「启动」到「回到前台」。第一个点在启动时亮；第二个点在至少十分钟后回到前台时亮。最后一相打开一张卡，列出这次请求带的东西：一个修订号，没有版本、语言或身份。

### 代码在哪里

`a.announceBusy` 为真、或 `time.Since(a.announceAt) < announceEvery` 时，`checkAnnouncements` 直接返回，其中 `announceEvery = 10 * time.Minute`（`Voxt/shell_announcement_controller.go:25,87`）。启动在 `main.go:165` 调它；`OnDidBecomeActive` 在 `tray.go:322` 调它。上下文超时是 `announce.Timeout = 12 * time.Second`（`announce.go:29`），客户端是 `a.networkFor(a.prefs).Client`，和下载走同一条路（`shell_announcement_controller.go:92`）。请求是对 `<base>/manifest` 和 `<base>?revision=...` 的普通 GET；两者都不加版本、语言或身份（`announce.go:1-9,50-78`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 两次检查最少间隔 | 10 分钟 | `announceEvery`，`shell_announcement_controller.go:25,87` |
| 每次超时 | 12 秒 | `announce.Timeout`，`announce.go:29` |
| 时间线上的检查次数 | 2（启动、前台） | `main.go:165`、`tray.go:322` |
| 修订号以外的字段 | 0 | 构造的请求，`announce.go:50-78` |

### 这里不展开

不讲下载客户端解析到哪个代理，也不讲 `OnDidBecomeActive` 上跑的其它活（重查权限、family 文件）。这里只保留「通知检查是其中之一」。

### 接下来

第一次请求到底取什么，什么时候会在下载清单前停下？第 3 步讲清单文件。

## 第 3 步 · 先清单文件，后清单

> **一句话：** 它先读一份带修订号的清单文件；修订号和 app 版本都没变就跳过清单，app 版本一变就照样读。

- `Fetch` 先 GET `<base>/manifest`，它的 `schemaVersion` 必须是 1。
- 清单文件的修订号等于上次读过的那个时，不读清单就返回。
- 运行版本和上次记录的不一样时，控制器清空记住的修订号，于是版本一变就重读清单。

### 图上是什么

左边存下的文档写着 `修订号 · r7`。右边清单文件卡到达，带 `schemaVersion · 1` 和同样的 `修订号 · r7`。两个修订号一样、版本又没变时，一个虚线框写 `读清单 · 跳过`。app 版本变了时，一个实线框写 `读清单 · 照读`，里面是 `GET /notifications?revision=r7`。

### 代码在哪里

`Fetch` 解出清单 `{SchemaVersion, Revision}`，schema 不是 1 就拒绝（`Voxt/internal/announce/announce.go:50-60`）；`manifest.Revision == revision` 时返回同一个修订号、不给清单（`announce.go:61-63`）。控制器设 `requestRevision := seen.Revision`，在 `seen.AppVersion != version` 时把它清空，再交给 `Fetch`（`Voxt/shell_announcement_controller.go:117-121`）。清单是第二个 GET；返回的 `list.Revision` 和 `manifest.Revision` 不同就变成 `ErrChanged`（`announce.go:65-73`）。`Fetch` 没给清单、并且修订号和 app 版本都对得上时，控制器跳过自己的活（`shell_announcement_controller.go:126-128`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 支持的清单 schema | 1 | `announce.go:52-60` |
| 例子里记住的修订号 | `r7` | 构造 |
| 修订号对上时的请求数 | 1（只读清单文件） | `announce.go:61-63` |
| 读清单时的请求数 | 2（清单文件、清单） | `announce.go:50-78` |

### 这里不展开

不讲 HTTP 缓存头；修订号字符串就是整个缓存键。也不把 `ErrChanged` 的重试单独画一圈。

### 接下来

清单读回来以后，哪些条目留下、哪一条变成卡？第 4 步讲过滤和挑选。

## 第 4 步 · 留你那个版本的那条

> **一句话：** 它丢掉 1.x 的说明、英文界面还丢掉几乎全中文的说明，再留下版本号等于运行版本的那条做成一张卡。

- `For` 丢掉版本主号小于 2 的说明。
- 界面不是中文时，还丢掉几乎全用中文写的说明。
- 控制器留下 `version` 去掉空白后等于运行版本的那条，只弹一次。

### 图上是什么

服务器清单有五条：1.9.2、2.0.3、2.0.4、2.0.5，还有一条几乎全中文的 2.0.4，从新到旧。1.x 过滤一跑，1.9.2 那行被划掉；英文界面里，全中文的 2.0.4 下一行被划掉；运行版本的 2.0.4 那一行变成主题色；然后出现一张 `新功能 · 2.0.4` 的卡。别的版本留在清单里，但不变卡。

### 代码在哪里

`For` 在第一个 `.` 处切出主号，解析出小于 2 就丢掉；它数汉字对拉丁词，`chinese` 为假、汉字比拉丁词多时就丢掉；解析不出版本的留着（`Voxt/internal/announce/announce.go:99-122`）。控制器遍历剩下的条目，留下 `strings.TrimSpace(n.Version) == version` 的那条，做成信息通知，id 是 `announcement/<id>`，link 是 `action:announcement`，带运行版本（`Voxt/shell_announcement_controller.go:132-137`）。它只在 `seen.ShownVersion != version`、并且 id 不在旧 `ids` 列表里时弹卡（`:139`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 构造清单条数 | 5 | 构造 |
| 当 1.x 丢掉 | 1 | `m < 2`，`announce.go:107` |
| 当全中文丢掉（英文界面） | 1 | `han > words`，`announce.go:121` |
| 当运行版本留下 | 1（2.0.4） | 控制器挑选，`shell_announcement_controller.go:134` |

### 这里不展开

不讲服务器那边汉字对拉丁词的计数在边界附近怎么判，也不讲旧 `ids` 列表除「只弹一次」外的用处。说明正文在这里不展开；第 5 步讲它存在哪。

### 接下来

卡弹出来了，会不会每次回来都弹，检查失败又怎样？第 5 步讲记忆和失败。

## 第 5 步 · 只弹一次；失败不出声

> **一句话：** 通知文档记住修订号和已显示的版本，所以卡只弹一次；检查失败时不弹卡，只写一行日志。

- 文档存 `{revision, appVersion, shownVersion, current}`。
- 运行版本的完整说明留在 `current`，在设置 → 关于 → 更新里看。
- 取失败只记日志、不弹卡就返回。

### 图上是什么

通知文档列出 `修订号 · r7`、`shownVersion` 和 `current · 2.0.4`。先弹出卡；接着 `shownVersion` 变成 `2.0.4`；同一个版本再打开，画一个虚线框 `同一个版本 · 不弹`；检查失败时画 `检查失败 · 不弹`，带一行日志，没有卡。

### 代码在哪里

文档键是 `announcements`（`Voxt/shell_announcement_controller.go:31`），`announceSeen` 有 `Revision`、`AppVersion`、`ShownVersion` 和 `Current`（`:79-84`）。取完之后控制器写 `next`，只在 `show` 有值时投卡（`:129,145,153`）。解析不了的文档当成什么都没见过读（`:101-104`）。失败记 `announcements: %v` 并返回（`:122-125`）。对话框显示 `Title`、`Sub`（日期，说明带版本时再加 `· Version X`）和正文（`Voxt/shell_announcement_view_state.go:22-28`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 文档键 | `announcements` | `announceDoc`，`shell_announcement_controller.go:31` |
| 每个版本弹卡次数 | 1 | `seen.ShownVersion != version`，`:139` |
| 检查失败时的卡数 | 0 | `:122-125` |
| 完整说明留存处 | 2（文档、设置） | `current`，`:129,148` |

### 这里不展开

不讲文档存储自身失败时的更多细节（只保留原来的），也不讲设置 → 关于 → 更新页面的排版。十分钟节奏这里不再重演。

### 接下来

卡和它的说明就是这个抽屉的结尾。附录到这里收住；下次再有更新，这条路径会为新的版本再跑一遍。
