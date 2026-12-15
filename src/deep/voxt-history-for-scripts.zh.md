## Step 1 · 开关就是那道门

> **一句话：** 历史开关关着时没有 socket，`Voxt history` 以 3 退出；打开后，VoxtNew 文件夹里出现一根 0600 的 Unix socket，没有网络端口，命令通过它读记录。

### 图上是什么

- 设置 → 隐私这一行写着「让本机程序读历史」；它默认关着，打开前会问一次。
- 关着：没有东西在听。命令显示 `exit 3: no answer`。
- 打开：出现一根本机管子 `VoxtNew/history.sock`，权限 0600，在你的主文件夹里，没有网络端口。
- 管子在了，`Voxt history export --day 2026-11-08` 读出一条记录，打印到 stdout；给人看的话走 stderr。

### 图上的数

| 值 | 含义 |
|---|---|
| 3 | 命令没人应答时的退出码：Voxt 没在跑，或开关关着 |
| 0600 | socket 的权限：只有你的账号能打开 |
| 1 条 | 例子里 2026-11-08 那条做完的记录 |
| 2026-11-08 | 一个日历日；`--day` 从 00:00 到第二天 00:00 |

### 代码里

开关是 `privacy.historyAccess`，默认关（`Voxt/internal/settings/settings.go:112-115`；默认文档不给它真值）。`syncHistoryAccess` 看着它：关着就 `stopHistoryAccess`；开着且没有监听者时调用 `historyapi.Listen` 并起一个 `Server`（`Voxt/history_access_controller.go:78-118`）。`Listen` 先删掉崩溃留下的旧 socket，再绑一个 Unix socket，并 chmod 成 0600（`Voxt/internal/historyapi/server.go:101-115`）。socket 的名字是 `history.sock`（`server.go:18-19`），放在 `nameApp` 用来存用户数据的文件夹 `~/Library/Application Support/VoxtNew`（`history_cli.go:43-48`）。服务器里没有任何 TCP 端口，只有 Unix 监听（`server.go:101-115`）。退出 3 来自 `historyFailed`：把 `ErrUnavailable` 当成「没在跑或开关关着」，打印那一句（`Voxt/history_cli.go:149-156`）。

### 接下来

socket 是有记录的那条路。开关不保护什么？

## Step 2 · 是门，不是墙

> **一句话：** 开关让这条命令和它的 socket 要你打开、每次被接受的导出或 status 都记录；它拦不住以你账号运行的程序直接打开 `voxtnew.db`，那种读也不记录。

### 图上是什么

- `THE DOCUMENTED DOOR` 是开关加命令和它的 socket：要你打开，每次被接受的导出或 status 都记录，关着就以 3 退出。
- `THE FILE ON DISK` 是 `VoxtNew/voxtnew.db`：任何没沙盒、以你账号运行的程序都能直接打开，不用管子，这种读不记录。
- `OTHER MACOS ACCOUNTS` 进不了你的主文件夹；管子就在里面，权限 0600，没有网络端口。
- 收尾一句：一道看得见的门，不是安全边界。

### 图上的数

| 值 | 含义 |
|---|---|
| 0600 | socket 的权限；别的账号打不开 |
| 没有网络端口 | 网页、别的设备、你的网络都连不上 |
| 开着或关着 | 直接读文件在两种状态下都能发生 |

### 代码里

开关的范围写在 `Voxt/docs/history-access.md`：它只管这条命令和它的 socket，别的不管。数据文件在同一个 `VoxtNew` 文件夹（`history_cli.go:43-48` 给出文件夹；`history-access.md` 给出 `voxtnew.db`），macOS 的权限让以你身份运行的程序都能打开它。服务器自己除了应用里的 `store.History` 没有别的路径碰这个文件，导出的行也从不带文件（`Voxt/internal/historyapi/row.go:37-54`）。0600 和没有网络端口都在 `Listen` 里（`Voxt/internal/historyapi/server.go:101-115`）。文档明说这不是对你账号里软件的边界；程序拿到文字以后发去哪里，由那个程序决定。

### 接下来

门开了，脚本怎样说要哪些记录？

## Step 3 · 说要哪些记录

> **一句话：** 范围算开始、不算结束，记录从最老的开始；export 不给 `--day` 或 `--since` 就拒绝，status 两个都不用。

### 图上是什么

- export 没给范围：以 2 退出；status 不用范围。
- `--since 2026-11-01 --until 2026-11-08` 覆盖 11 月 1 日到 7 日，返回 2 条；末端刻度是虚线，因为不含 11 月 8 日。
- `--day 2026-11-08` 从 00:00 到第二天 00:00，返回 1 条。
- 三条做完的记录：11-01 09:14 Mail transcribe、11-04 11:02 Slack translate、11-08 14:37 Notes rewrite；最老的在前。
- `status` 打一行 JSON：schema 1、keep_history true、keep_days 90、entries 3、oldest 2026-11-01T09:14:00+08:00。

### 图上的数

| 值 | 含义 |
|---|---|
| 2 条 | 11 月 1 日和 4 日；11 月 8 日是 `--since` 范围不含的结束端 |
| 1 条 | `--day 2026-11-08` 里的那一条 |
| 3 | 例子里所有做完的记录 |
| 90 | 默认保留 90 天（`keep_days`） |

### 代码里

`historyRange` 把参数变成半开区间 `[from, to)`：`--day` 按本地时区解析，结束是下一个本地零点，所以 23 和 25 小时的日子也对；`--since`／`--until` 收 RFC 3339，或收一个日期当本地零点；`--day` 不能和它们同时用（`Voxt/history_cli.go:116-147`）。export 没给范围是用法错误，退出 2；status 不收范围（`history_cli.go:52-75,88-91,149-156`）。请求把边界写成 Unix 毫秒，带上 kind 和 `--as` 名字（`Voxt/internal/historyapi/server.go:43-49`），服务器把它们映射成 `HistoryQuery.After`／`Before`（`server.go:179-195`）。`Walk` 设 `Finished: true, Oldest: true`，并按最后一行翻页，所以同时发生的清理不会让它漏掉一条（`Voxt/internal/historyapi/row.go:56-75`）。`status` 数做完的记录并取最老一条（`server.go:198-219`）；`keep_days` 默认是 `DefaultKeepDays = 90`，除非用户改了，0 表示不按时间清理（`Voxt/internal/settings/history.go:27-45`）。

### 图上没画的

改钟那天是 23 或 25 小时，图上没有画这个；`--day` 仍然是本地零点到下一个本地零点。

### 接下来

范围挑好了记录。它们出来是什么样子？

## Step 4 · 一行记录，两种样子

> **一句话：** 同一条做完的记录，要么一行一个 JSON 对象，要么在它那天的 Markdown 里一行；字段是固定的，还有几样永远不导出。

### 图上是什么

- JSONL（默认）一行一个对象；台上为宽度折行：11 月 8 日那条改写有 `kind`、`app`、`text`、`heard`、`instruction`。
- 那条记录的 `heard` 是空的，因为它是带指令的改写。
- Markdown 写 `## 2026-11-08`，再写 `- 14:37 · Notes: Send the report.`
- 字段卡：一直有 `id`、`created_at`、`kind`、`text`、`heard`；有时有 `app`、`instruction`、`target_lang`；只在「同时包含选中的文字」打开时才有 `selection`，带指令的改写还有 `typed`。
- 只列做完的记录；不带录音、网址主机、错误消息、规则名、模型名和耗时。

### 图上的数

| 值 | 含义 |
|---|---|
| 5 个字段 | 一直有的：id、created_at、kind、text、heard |
| 3 个字段 | 有时有的：app、instruction、target_lang |
| 2 个字段 | selection 和 typed，只在选中文字设置打开时 |
| 14:37 | Markdown 行里那条记录的本地时间 |
| 2026-11-08 | 小节的日期；记录留在它被说出的那天 |

### 代码里

`Row` 只列导出字段，没别的；`store.Entry` 加了新字段不会自己跟过来（`Voxt/internal/historyapi/row.go:22-35`）。`FromEntry` 用识别文字填 `heard`，带指令的改写留空；设置允许时才加 `selection`，带指令的改写并打开设置时才加 `typed`（`row.go:37-54`）。选中文字的设置是 `privacy.historySelection`，默认关（`Voxt/internal/settings/settings.go:115-116`），服务器每一行都通过 `Policy.Selection` 读它（`server.go:179-195`）。JSONL 是默认格式；Markdown 按记录自己的日期分组，写 `- HH:MM · App: text`，文字里的换行变成两格缩进（`Voxt/internal/historyapi/render.go:15-70`）。永不导出的清单写在 `Voxt/docs/history-access.md`。

### 接下来

脚本拿到记录了。这次读留下什么？

## Step 5 · 每次被接受的请求都记录

> **一句话：** 每次被接受的 export 或 status 写一行记录：时间、操作、行数、程序和客户端自己的名字；没有专门给历史文字的字段，可 `--as` 那个名字是自由文字，原话能落进去。

### 图上是什么

- 历史记录里写着 `Send the report.`；脚本用 `--day …` 和 `--as "Send the report."` 导出，名字随便一行，最多 64 个字。
- 服务器一次答一个连接，每页从数据库读 500 条，把那条记录从 stdout 送回去。
- 记录行：07:00、export、1 条、程序 `zsh`（跑脚本的那个 shell）、名字 `Send the report.`；没有专门给历史文字的字段。
- 同一句话现在写进了名字里，所以记录里也有它。
- 新名字发通知：「Send the report.（zsh）读了历史」；读过的程序列在设置 → 隐私。
- 名字只是尽力识别，可以伪造。
- 服务器给回给命令的每一行最多 30 秒；命令不打开数据库，也不动 Voxt 窗口。
- 导出不列失败或取消的记录。

### 图上的数

| 值 | 含义 |
|---|---|
| 1 条 | 脚本导出的 11 月 8 日那条 |
| 500 | 每页从数据库读多少条；按最后一行翻页 |
| 30 秒 | 服务器写回给命令的一行回复的截止时间 |
| 07:00 | 构造的脚本运行时间 |

### 代码里

服务器一次答一个连接（`Voxt/internal/historyapi/server.go:98-140`），写每一行都设 30 秒截止（`server.go:21-23,251-263`），翻页用 `PageSize = 500`（`Voxt/internal/historyapi/row.go:16-19`）。处理完一个 op 和 kind 都合法的请求，它调用 `Audit`，传入 `{At, Op, Count, Program, As}`；`Program` 来自进程树，`As` 被清成一行、最多 64 个字（`server.go:28-29,142-170`；`cleanName` 在 `:230-240`）。`historyAudit` 把读记录存成同一个 `voxtnew.db` 里的 `history:reads` 文档，保留最近 20 次读、50 个见过的名字（`Voxt/history_access_controller.go:25-29,157-183`）；名字第一次见时往 app 的通知中心发一张信息通知卡，显示在侧边栏、设置图标亮一个点（`Voxt/internal/notify/notify.go:1-5`；`Voxt/shell_notices_controller.go:53-64`），标题是「…读了历史」，点它的操作按钮打开设置 → 隐私（`Voxt/history_access_controller.go:188-194`；`Voxt/shell_notices.go:100-110`）。`Read` 类型没有专门给历史文字的字段（`server.go:62-70）。它有一个 `As` 字段，是客户端给的名字，脚本想在那名字里填什么话都行：`cleanName` 只去掉控制字符、去掉首尾空白、最多留 64 个字（`server.go:28-29,228-240`）。两个都有时，通知标题是 `As` 加括号里的 `Program`（`history_access_controller.go:49-57`），同样的原话也会出现在那里。文档说的「应用日志里没有历史文字」指的是没有专门的字段，不是对名字做过滤。命令不打开数据库、不碰窗口，只和 socket 说话（`Voxt/history_cli.go:1-8`）。

### 图上没画的

op 或 kind 不认识的请求在写记录之前就被拒绝（`server.go:154-160`）。通知是侧边栏通知中心的一张卡，设置图标亮一个点（`Voxt/internal/notify/notify.go:1-5`；`Voxt/shell_notices_controller.go:53-64`）；卡上的操作按钮写「打开」，点它进设置 → 隐私（`Voxt/shell_notices_view_state.go:47-60,107-130`；`Voxt/shell_notices_controller.go:193-243`；`Voxt/shell_commands_controller.go:305-335`；`Voxt/shell_notices.go:100-110`）。读记录是同一个 `voxtnew.db` 里的 `history:reads` 文档：最近 20 次读、50 个见过的名字（`Voxt/history_access_controller.go:25-29,157-183`）。64 KiB 的请求上限（`server.go:25-26`）、64 个字符的客户端名字上限（`server.go:28-29,230-240`；它限制名字，不是请求）、关机时最多等 2 秒（`history_access_controller.go:130-140`）、launchd 每天脚本和 90 天保留清理都没有画。这里只讲门、范围、样子和记录。

### 接下来

附录到这里结束。开关是门，命令是敲门，日志是进来过的名单。
