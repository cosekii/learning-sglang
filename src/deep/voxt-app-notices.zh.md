## 第 1 步 · 一张卡，四个部件

> **一句话：** 通知是侧边栏底部的一张卡：一个表示严重程度的小图标、一个标题、最多三行短说明、一个处理按钮，还有一个关闭的 ×；最新的那张完整地在最上面，下面最多露出两张旧卡。

- 卡上有一个表示严重程度的小图标（信息、成功、警告或出错）、一个标题、最多三行说明（或三行正文）、一个可选的行动按钮，以及右上角一个 ×。
- 最新的卡完整显示；下面最多露出两张旧卡的底边。
- 至少有一条通知时这叠卡才出现；一条都没有就什么都不画。

### 卡上有什么

`noticeCard` 把一条通知画成一列：一个图标和颜色（`icons.InfoCircle`／`DangerCircle`／`DangerTriangle`／`CheckCircle`），标题最多两行、放不下加省略号，接着是 `Summary` 的几行（公告）或 `Body` 最多三行，然后是有链接时的一个行动标签，最后是调用 `dismissNotice` 的 ×（`Voxt/shell_notices.go:51-133`）。严重程度代码是 `info`、`warning`、`error`、`success`（`Voxt/shell_notices_view_state.go:13-32`），视图把每种映射成一个图标和颜色。

`noticeStack` 画最新的卡和它下面最多 `noticeLayers = 2` 张旧卡的细底边，一张比一张窄、更淡；多于一张时上方有「N notifications」和「Clear all」（`Voxt/shell_notices.go:23-49`）。没有通知时这叠不画（`:25-27`）。

### 图上的数

| 数 | 值 | 出处 |
| --- | --- | --- |
| 下面露出的旧卡 | 2 | `noticeLayers`，`shell_notices.go:14-16` |
| 标题行数 | 2 | 标题上的 `MaxLines(2)`，`shell_notices.go:71` |
| 说明行数 | 3 | `announcementSummaryLines`，`shell_notices_view_state.go:76-77` |
| 正文行数 | 3 | 正文上的 `MaxLines(3)`，`shell_notices.go:93` |

### 图上没画的

× 上的提示「Dismiss」、悬停样式、公告完整的 Markdown 正文都没画；图上是画的一个下载通知。图标的字形做了简化。

### 接下来

通知中心不会留下每一条通知；第 2 步讲它保留的那张短列表，以及同一个问题再来一次会怎样。

## 第 2 步 · 最新 200 张，同一问题只一次

> **一句话：** 通知中心最多留 200 条，最新的在前；列表满了再来一条，最旧的从底部掉出；用同一个 ID 再发会替换那张卡，而不是再加一张。

- 列表最多 200 条；第 201 条来时，最旧的从底部掉出。
- 再发一条已有 ID 的通知会替换那张卡并重新标成未读，所以重复的问题只显示一次。
- 顺序是最新的在前，所以最上面那张永远是最新的。

### 列表规则

`notify.Max = 200` 限定中心的大小（`Voxt/internal/notify/notify.go:34-40`）。`Post` 补上 ID、时间和默认的信息严重度，把 `Read` 设成 false；遇到已有 ID 就替换而不再追加一条（`notify.go:100-130`）；shell 的 `noticePosted` 在自己的快照上做同样的事，侧边栏随即更新（`Voxt/shell_notices_controller.go:51-59`）。这叠卡按中心保存的顺序最新的在前。

### 图上的数

| 数 | 值 | 出处 |
| --- | --- | --- |
| 最多保留 | 200 | `Max`，`internal/notify/notify.go:34-40` |
| 第 201 条 | 最旧的掉出 | `Post` 里的上限，`notify.go:120-130` |
| 同一个 ID | 替换那张卡 | `Post`／`noticePosted`，`notify.go:100-130`、`shell_notices_controller.go:51-59` |

### 图上没画的

图不画真正的 200 条，只画四张的窗口和一个计数。「未读」标记没画，因为第 4 步的小圆点数的是通知条数，不是未读条数。

### 接下来

一张卡跟着中心存在或消失；第 3 步讲哪些卡能熬过重启。

## 第 3 步 · 会保存，出错除外

> **一句话：** 信息、成功和警告的通知会写进通知文档，下次启动读回来；出错的通知只留在出问题那一次会话的内存里，保存前被滤掉。

- 重启前有四张卡：信息、成功、警告、出错。
- 重启后前三张回来，出错那张不回来。
- 原因是保存过滤：通知的严重程度不是出错，才留下。

### 保存过滤与读回

`Open` 启动时把 `notifications` 文档读进中心（`Voxt/internal/notify/notify.go:52-88`）。`save` 只留严重程度不是出错的通知（`kept` 在 `notify.go:66-70`，用于 `save` 的 `notify.go:73-96`），写进 `DocKey = "notifications"`（`notify.go:48`）。所以出错的通知属于发它的那次会话，重启后就没有了。

### 图上的数

| 数 | 值 | 出处 |
| --- | --- | --- |
| 重启前的卡 | 4（信息、成功、警告、出错） | 构造的例子 |
| 重启后的卡 | 3 | 出错的没被 `kept`，`notify.go:66-70` |
| 文档键 | `notifications` | `DocKey`，`notify.go:48` |

### 图上没画的

图上有重启箭头和前后两张列表，但没画文档的 JSON 和后台保存的 goroutine；四张卡是一个构造的例子。

### 接下来

第 4 步讲那个提醒你有通知的点，以及清掉通知的两种办法。

## 第 4 步 · 圆点、× 和全部清除

> **一句话：** 只要还有通知，设置图标上就有个点；点它会在弹层里打开同一叠卡，下面还有「设置」；× 移走一张，全部清除清空其余；某次请求自己的结果是单独的答案卡。

- 设置图标上有点，表示至少有一条通知；点这个图标打开的是这叠卡（下面有「设置」），不是设置页。
- × 移走一张，下一张顶上来；超过一张时有「全部清除」，清空后点也没了。
- 会弹卡的例子：一个脚本名第一次来读历史（第 33 章）、下载完成或更新就绪、helper 停了；每张卡带自己的行动。

### 圆点和两种清法

`railItem` 在 `state.NoticesCount > 0` 时给设置图标一个叫 `notices` 的点，点它打开 `noticePopover` 而不是跳转（`Voxt/shell_nav.go:169-197`）；弹层就是这叠卡加一行「设置」（`Voxt/shell_notices.go:116-133`）。`dismissNotice` 移走一张（`Voxt/shell_notices_controller.go:66-77`），`clearNotices` 全部移走并关掉弹层（`:79-90`）；「全部清除」只在多于一张时出现（`shell_notices.go:30-45`）。

卡上的按钮来自它的链接：`Restart helper`、`Restart Voxt`、`Open Speech models`、`Open Language models`、`Import`、`What's new`、`Download`、`Complete setup` 或 `Open`（`Voxt/shell_notices_view_state.go:87-130`），`cardAction` 各自分流（`Voxt/shell_notices_controller.go:194-224`）。第一次出现的脚本名那张卡来自第 33 章；下载完成或更新来自第 11 章；helper 停了来自第 30 章。答案卡是另一回事：它属于某一次请求、装着那次的结果（第 19 章），而通知是整个应用级别、留到被关掉或清掉为止。

### 图上的数

| 数 | 值 | 出处 |
| --- | --- | --- |
| 有点的条件 | 至少一条通知 | `NoticesCount > 0`，`shell_nav.go:182-190` |
| 出现「全部清除」 | 多于一张 | `len(notices) > 1`，`shell_notices.go:30-45` |
| 行动标签 | 9 种 | `cardActionLabelFor`，`shell_notices_view_state.go:87-130` |

### 图上没画的

图不画弹层最后一行打开的设置页，也不画每一种行动标签；它画的是一个带点的设置图标、一叠三张卡，以及一个带「下载」行动的构造下载通知。

### 接下来

这是最后一个附录；全书到这里结束。
