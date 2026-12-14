## Step 1 · 两条检查，一个只会说

> **一句话：** 没有更新源（也就是更新器要读的那份更新清单）的版本装不了新版本；它只能读 GitHub 告诉你，再由你打开 dmg 或发布页。

### 图上是什么

- `THIS BUILD` 是 `Voxt 2.0.3`，写着 `no update feed`。台上把更新源定义成 app 读来装更新的那份清单；没有它，app 就 `cannot install itself`。桌面和手机的卡片都写 `你下载：可以` 和 `app 自装：不行`，副标题把两半一起讲清：`没有更新源：装不了自己；dmg 由你下载`；手机的结果条再写一次 `有新版本：你自己下载 dmg`。下载照样可以，缺的只是自己安装。
- 一支箭头从它指向 `GITHUB RELEASES`，也就是版本清单。
- 两条路都走到这张清单：`YOU ASK`，点 `Check for Updates…` 打开对话框；`ONCE A DAY`，安静的后台检查，不开窗口。
- 末条写着：发现新版本后由你自己装，下载它的 dmg。

### 图上的数字

| 值 | 意思 |
|---|---|
| 0 个更新源 | 这个版本不读更新源，所以装不了自己 |
| 2 条路 | 你点一次，以及每天一次的后台检查 |
| 1 个对话框 | 手动检查唯一显示的地方 |

### 代码里

`releaseUpdates` 是没有更新源的发布版本的更新服务（`Voxt/updates_github.go:214-224`）。它的 `Prefs` 返回 `Enabled: true, CheckOnly: true`（`:226-238`），界面把它翻成「每天一次。有新版本时出现一个更新按钮。」（`Voxt/updates_view_state.go:53-58`）。`CheckNow` 打开对话框（`updates_github.go:253`）；`CheckBackground` 跑安静的那次（`:255-259`）。`downloadRelease` 在浏览器里打开地址（`:393`）。`2.0.3` 这个版本是构造的；「没有更新源」这条限制来自代码。更新源本身就是更新清单 `update-darwin-arm64.json`：每条给出新版本的压缩包地址、大小，以及压缩包旁的一条签名。这条签名盖的是下载下来的压缩包，不是 JSON 清单本身；私钥签的是 tar.gz 和增量包（`Voxt/docs/release.md:61`、`:136`）。

### 下一步

app 在 GitHub 上读什么，又留下什么？

## Step 2 · 读这张清单

> **一句话：** 每条 Release 有一个名字，也就是它的 tag；从 GitHub 的 Release 里只留形状像 `voxt-vX.Y.Z` 的 tag（可带 `-beta.N` 或 `-beta.YYYYMMDD.N`），所以 `voxt-vjunk`、`voxt-v2.0` 都活不下来；再挑掉草稿，Beta 更新开关关着时挑掉 beta，取版本号最高的。

### 图上是什么

- `GITHUB'S ANSWER` 里有四条，每条用它的 tag 命名：草稿 `2.0.5`、beta `2.0.4-beta.1`、正式 `2.0.4`、更旧的 `1.16.3`。tag 就是 GitHub 给一条 Release 的名字；只认完整的 `voxt-vX.Y.Z` 形状（以及两种 beta 写法），所以 `voxt-vjunk`、`voxt-v2.0` 虽然以 `voxt-v` 开头，照样丢掉。
- 草稿先被丢掉：草稿是还没发布的版本。
- beta 接着被丢掉，但只在 Beta 更新开关关着时。打开它，beta 也算。两种 beta 写法都算：`-beta.N` 和合并 beta `-beta.YYYYMMDD.N`。
- `WHAT SURVIVES` 留下正式条目，圈出号码最高的 `2.0.4`；更旧的还留在清单里，只是不用。
- 框下面把整套 tag 规则直接写出来：`tag＝Release 的名字 · 留下：voxt-vX.Y.Z`，`开关开着：voxt-vX.Y.Z-beta.N（N 是一个数字）或 voxt-vX.Y.Z-beta.YYYYMMDD.N（一个日期）`，然后 `三个数字：voxt-v2.0.4 ✓`、`两部分：voxt-v2.0 ✗ · voxt-vjunk ✗`。占位符就在行内解释：`X.Y.Z` 是三个数字，`N` 是一个 beta 数字，`YYYYMMDD` 是一个日期。被拒的两部分名字和垃圾名字与被接受的名字并排，因为它们决定什么能留下。
- 回答大小有上限：桌面注明「最多 8 MB」；手机卡片标题写 `GITHUB 的回答 · 最多 8 MB`。

### 图上的数字

| 值 | 意思 |
|---|---|
| 4 条 Release | 构造的回答 |
| 2 种 beta 写法 | `voxt-vX.Y.Z-beta.N` 和 `voxt-vX.Y.Z-beta.YYYYMMDD.N` |
| 8 MB | app 最多读 GitHub 回答的这么多 |
| 1 个胜出 | 过滤后留下的最高版本 |

### 代码里

`fetchReleases` 用 GET 读发布清单（地址是 `https://api.github.com/repos/sgl-project/sglang-omni/releases?per_page=30`），最多读 `maxReleases = 8 << 20` 字节（`Voxt/updates_github.go:44-46,61,134-165`）。`newestRelease` 丢掉 tag 不匹配 `^voxt-vX.Y.Z(-beta.N)?$` 的，也丢掉草稿（`:80-81,174-177`）。`releaseTag` 和 `parseVersion` 两种 beta 写法都接受：`voxt-vX.Y.Z-beta.N`，以及 Voxt Beta 每次合并发的 `voxt-vX.Y.Z-beta.YYYYMMDD.N`（`:79-105`；`Voxt/updates_github_test.go:195-235` 的 `TestReleaseCheckMergeBetas`）。当 `beta` 为假时，它丢掉 prerelease 或 beta 版本（`:178-181`）。它按元组比较留下最大的版本（`:182-193`）。`parseVersion` 把正式版读成一个「没有数字的 beta」再加正式标记 1（`:84-105`）。四条 Release 都是按代码接受的形式构造的。

### 下一步

它怎么判断一个版本比另一个更新？

## Step 3 · 哪个更新

> **一句话：** 版本号是三个数字，从左往右比；同一个号的 beta 比正式版旧。

### 图上是什么

- 两个胶囊并排：`YOU RUN` 是 `2.0.3`，`FOUND ON GITHUB` 是 `2.0.4`。
- 比较一行一行亮起：大号 `2 = 2`，中号 `0 = 0`，然后小号 `3 小于 4`，所以 GitHub 上那个更新。
- 旁边注明 `2.0.4-beta.1` 排在 `2.0.4` 前面：beta 是同一组数字的提前版。

### 图上的数字

| 值 | 意思 |
|---|---|
| 3 个数字 | 大号、中号、小号，从左往右读 |
| 2.0.3 → 2.0.4 | 小号变大，所以找到的版本更新 |
| beta 在正式前 | `2.0.4-beta.1` 排在 `2.0.4` 前面 |

### 代码里

版本是一个 `[6]int`：大号、中号、小号，再是正式版记 1、beta 记 0（beta 排在同号正式版前），然后是 beta 的数字（`Voxt/updates_github.go:84-105`）。`newer` 用 `slices.Compare` 比较这两个元组（`:328-331`）。同一个 `slices.Compare` 也从清单里挑出最大的版本（`:182-193`）。`2.0.3`、`2.0.4`、`2.0.4-beta.1` 是构造的；排序规则来自代码。

### 下一步

app 到底什么时候去看？

## Step 4 · 什么时候去看

> **一句话：** 只讲这个 app 自己按时跑的检查：启动一分钟后定时器叫醒它一次，之后每小时一次；叫醒只问上次成功的检查是不是满一天了，满一天才真的去看。

### 图上是什么

- 一颗 `app 自己跑的检查`（app 按计划跑的后台检查）胶囊画在时间线上；胶囊自己从 `等待` 变成 `叫醒`，再变成 `跳过` 或 `去看`，下面一行 `到目前为止` 的日志留着两次叫醒。
- 启动一分钟后定时器叫醒它。`离上次成功` 写着 `23 h`，所以胶囊写 `跳过`、`不发请求`。
- 过一小时又把它叫醒。这时 `离上次成功` 写着 `24 h`，所以胶囊写 `去看`：一支箭头指向 `GITHUB`。
- GitHub 回「没改」（`304`）：`同一张清单`，`没有新东西`（存下的 ETag 和这个编号写在下面的代码行里，不画在图上）。
- `到目前为止` 的日志留着两次叫醒：`第一次叫醒 · 23 h：跳过，不请求`，然后 `第二次叫醒 · 24 h：去看，回来还是同一张清单`。
- 页脚说你自己点 `Check for Updates…`、或切换 Beta 更新，会立刻看；成功就重置这一天。

### 图上的数字

| 值 | 意思 |
|---|---|
| 1 分钟 | 定时器第一次叫醒这次定时检查，不是一次看 |
| 1 小时 | 两次叫醒之间隔的时间 |
| 23 h → 24 h | 再叫醒一次就满一天（23 = 24 − 1），所以第二次去看 |

### 代码里

`releaseFirstWait = time.Minute`、`releaseTick = time.Hour`、`releaseEvery = 24 * time.Hour`（`Voxt/updates_github.go:51-56`）。`watchReleases` 先等第一次，再每小时发一次叫醒（代码里叫 tick）（`:427-437`）。叫醒只走到 `autoCheckReleases`：检查关着、或 `time.Since(Updates.LastCheck) < releaseEvery` 时它直接返回、不发请求；台上的 23 h 叫醒跳过，24 h 叫醒才去看（`:395-406`）。每次成功的手动或后台 `check` 都写 `LastCheck`（`:297-326`），所以 24 小时内重启会被叫醒但不请求（`TestReleaseAutoCheck`，`Voxt/updates_github_test.go:367-383`）。`CheckNow` 是手动检查，立刻就跑（`:253`）；切换 Beta 更新时，`setBeta` 也立刻起一次后台检查（`Voxt/updates.go:238-250`）；它们的成功同样重置这条定时。`releaseTimeout = 10 * time.Second` 限住一次看（`:48-49`）；这个超时不画在图上。`fetchReleases` 带上存下的 ETag 作 `If-None-Match`，把 304 当成「没有新清单」（`:134-165`）。节奏来自代码；时钟这张图是本章画的。

### 下一步

一次检查会给你看到什么？

## Step 5 · 你会看到什么

> **一句话：** 一次检查从「正在检查」走到「有新版本」并带下载；另一次检查显示「已是最新」没有更新，失败的重查仍保留存下的更新按钮。

### 图上是什么

- 每次检查各自带一个起始的存档版本。`检查 1 · 你点` 从无存档开始：先 `正在检查更新…`，再 `有 Voxt 2.0.4`，带一段说明和一个 `下载` 按钮。
- `IN THE BACKGROUND` 在有存档时就显示侧边栏底部按钮（`Update 2.0.4`）和菜单栏里的一项，所以检查 1 出现，失败的重查也还在。它 `从不弹窗口`。
- `检查 2 · 没有新版本` 从无存档开始：答案是「已是最新」，`Voxt 2.0.3 就是最新版本`，没有更新可显示。
- `检查 3 · 重查失败` 开始时 `2.0.4` 已由上次检查存下：这次重查失败（次数超限、超时，或别的读取出错），但存下的 `Update 2.0.4` 仍在侧边栏。手动检查不会清掉存下的版本。
- `下载` 在有 dmg 时打开 dmg，否则打开发布页。

### 图上的数字

| 值 | 意思 |
|---|---|
| 3 次检查 | 各自带起始存档版本 |
| 1 处并存 | 失败的重查旁边还有已存下的 `2.0.4` |
| 0 个窗口 | 后台检查打开的窗口数 |

### 代码里

`buildReleaseViewState` 每次检查只决定一个对话框标题：「正在检查更新…」「没能检查更新」「有 Voxt X」「已是最新」（`Voxt/updates_view_state.go:90-109`）。`releaseErrTextFor` 写出次数限制和超时（`:112-120`）。侧边栏控件由 `buildSidebarUpdateViewState` 按存下的 `AvailableVersion` 生成（`:134-154`）。手动检查不会清掉 `Updates.Available`，`releaseUpdates.check` 也只在成功读取后才写（`Voxt/updates_github.go:297-326`），所以「正在检查」或「失败」可以和一个旧的、已存下的 `Update 2.0.4` 同时存在；台上按每次检查的存档来画。`downloadRelease` 打开地址（`:393`）；`newestRelease` 优先匹配的 `.dmg`，没有就用发布页（`:185-191`）。说明由 `trimNotes` 处理，最多留 8,000 个 rune，再补一个省略号（`:196-204`）。

### 下一步

app 什么时候不再提醒你？

## Step 6 · 记下的版本和旧卡片

> **一句话：** 更新提醒里只有旧的通知卡能关；存下的版本有三条清掉的路。

### 图上是什么

- `THE SIDEBAR BUTTON` 上是 `Update 2.0.4`。它没有关闭动作：`buildSidebarUpdateViewState` 只给标签和提示。更新对话框自己也能关，但这里讲的是提醒。
- `THE OLD CARD (LEGACY)` 是 `update/available` 通知卡。关掉它会记住那个版本；只有存档版本和关掉的那张卡对得上时，才清掉存档。
- `A SAVED VERSION`：存下的版本在不更新、beta 而 Beta 更新关着、或已关掉时从界面藏起来。`Prefs` 只把它返回的那个值置空，`settings.Updates.Available` 里的字段没被清掉。
- `WHAT ERASES IT` 列出全部三条路：一次成功的检查写下或清掉这个字段；重启时 `keepReleaseCard` 清掉过时的存档；关掉版本对得上的旧卡会调用 `clearAvailable`。
- `OFFLINE, BETA OFF` 是反例：这里存下的 beta 立刻从界面藏起来，只有一次成功的检查才清掉存下的值。打开 Beta 会立刻再起一次后台检查，但要有真正更新的合格版本才会出现提醒。

### 图上的数字

| 值 | 意思 |
|---|---|
| 2 个地方 | 侧边栏按钮（没有关闭）和旧通知卡（能关掉） |
| 1 件只藏不清 | `Prefs` 把存下的版本藏起来，字段还在 |
| 3 种真正清掉 | 一次成功的检查；重启时清过时存档；关掉对得上的旧卡 |
| 1 个反例 | 离线且 Beta 关：beta 立刻藏，只有成功的检查才清值 |
| 1 次重查 | 打开 Beta 会再查；要有更新的版本才出现提醒 |

### 代码里

`releaseCardGone(core.Notification)` 处理旧的 `update/available` 卡：把关掉的版本存进 `Updates.Dismissed`，并调用 `clearAvailable(v)`（`Voxt/updates_github.go:460-468`）。`clearAvailable` 只在存档为空、或等于 `v` 时才清，所以关掉另一版本的卡不会清掉存档（`:261-267`）。侧边栏控件 `buildSidebarUpdateViewState` 没有关闭动作，只有标签和提示（`Voxt/updates_view_state.go:134-154`）。这些偏好放在 `settings.Updates`：`Beta`、`NoAutoCheck`、`LastCheck`、`Available`、`Dismissed`（`Voxt/internal/settings/settings.go:354-370`）。`Prefs` 在存下的版本不更新、beta 而 `BetaOn` 为假、或等于 `Dismissed` 时，只把返回的 `AvailableVersion` 置空，并不写回这个空值（`updates_github.go:226-238`）。一次成功的 `check` 才写下或清掉 `Updates.Available`（`:297-326`）；重启时 `keepReleaseCard` 清掉已经不再更新的存档（`:442-457`）。所以存档有三条清掉的路；离线 Beta 关这个例子，是只有成功的检查才清它的情形。`setBeta` 存下选择、应用它，并在两个方向都立刻起一次后台检查（`Voxt/updates.go:238-250`），但只有更新的合格版本才会出现提醒。`TestReleaseAutoCheck` 记下了离线 Beta 关的情形（`Voxt/updates_github_test.go:407-435`）。图上的版本号是构造的。

### 下一步

更新这件事讲到这里。
