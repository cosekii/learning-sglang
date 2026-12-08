## Step 1 · 两条检查，一个只会说

> **一句话：** 没有更新源的版本装不了新版本；它只能读 GitHub，告诉你有一个。

### 图上是什么

- `THIS BUILD` 是 `Voxt 2.0.3`，写着 `no update feed`。没有更新源，它就 `cannot install itself`，只能 `can only tell you`。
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

`releaseUpdates` 是没有更新源的发布版本的更新服务（`Voxt/updates_github.go:214-224`）。它的 `Prefs` 返回 `Enabled: true, CheckOnly: true`（`:226-238`），界面把它翻成「每天一次。有新版本时出现一个更新按钮。」（`Voxt/updates_view_state.go:53-58`）。`CheckNow` 打开对话框（`updates_github.go:253`）；`CheckBackground` 跑安静的那次（`:255-259`）。`downloadRelease` 在浏览器里打开地址（`:393`）。`2.0.3` 这个版本是构造的；「没有更新源」这条限制来自代码。

### 下一步

app 在 GitHub 上读什么，又留下什么？

## Step 2 · 读这张清单

> **一句话：** 从 GitHub 的 Release 里只留真正的 Voxt tag，挑掉草稿和 beta，取版本号最高的。

### 图上是什么

- `GITHUB'S ANSWER` 里有四条：草稿 `2.0.5`、beta `2.0.4-beta.1`、正式 `2.0.4`、更旧的 `1.16.3`。
- 草稿先被丢掉：草稿是还没发布的版本。
- beta 接着被丢掉，但只在 Beta 更新关着时。打开它，beta 也算。
- `WHAT SURVIVES` 留下正式条目，圈出号码最高的 `2.0.4`；更旧的还留在清单里，只是不用。
- 旁边注明回答大小：最多 8 MB。

### 图上的数字

| 值 | 意思 |
|---|---|
| 4 条 Release | 构造的回答 |
| 8 MB | app 最多读 GitHub 回答的这么多 |
| 1 个胜出 | 过滤后留下的最高版本 |

### 代码里

`fetchReleases` 用 GET 读发布清单（地址是 `https://api.github.com/repos/sgl-project/sglang-omni/releases?per_page=30`），最多读 `maxReleases = 8 << 20` 字节（`Voxt/updates_github.go:44-46,61,134-165`）。`newestRelease` 丢掉 tag 不匹配 `^voxt-vX.Y.Z(-beta.N)?$` 的，也丢掉草稿（`:80-81,174-177`）。当 `beta` 为假时，它丢掉 prerelease 或 beta 版本（`:178-181`）。它按元组比较留下最大的版本（`:182-193`）。`parseVersion` 把正式版读成一个「没有数字的 beta」再加正式标记 1（`:84-105`）。四条 Release 都是按代码接受的形式构造的。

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

> **一句话：** 启动一分钟后先看一次，之后每小时一次决定要不要看，只有上次检查满一天才真的看。

### 图上是什么

- `LAUNCH`：启动一分钟后先看一次。
- `EVERY HOUR`：每小时一次，读时钟、决定看不看。
- `EVERY 24 HOURS`：规则是上次成功检查满一天才看，否则就等。
- `THE SAME LIST`：清单没变时，靠存下的 ETag，GitHub 回 304 没改，所以不重新下载，这一次几乎不花什么。
- `GIVE UP`：10 秒超时；错过一次就安静地算了。

### 图上的数字

| 值 | 意思 |
|---|---|
| 1 分钟 | 启动后第一次看的时间 |
| 1 小时 | 每小时检查一次时钟 |
| 24 小时 | 两次真看之间至少隔这么久 |
| 10 秒 | 一次看的超时 |

### 代码里

`releaseFirstWait = time.Minute`、`releaseTick = time.Hour`、`releaseEvery = 24 * time.Hour`（`Voxt/updates_github.go:51-56`）。`watchReleases` 先等第一次，再每小时发一次 tick（`:427-437`）。`autoCheckReleases` 在检查关着、或上次检查还不到 24 小时时直接返回、不看（`:397-406`）。`releaseTimeout = 10 * time.Second` 限住一次看（`:48-49`）。`fetchReleases` 带上存下的 ETag 作 `If-None-Match`，把 304 当成「没有新清单」（`:134-165`）。节奏来自代码；时钟这张图是本章画的。

### 下一步

一次检查会给你看到什么？

## Step 5 · 你会看到什么

> **一句话：** 你自己点的检查打开对话框，给三种答案之一；后台检查只点亮一个按钮和菜单栏里的一项。

### 图上是什么

- `CHECK FOR UPDATES…` 这个对话框经过四种状态：`正在检查更新…`、`已是最新`、`有 Voxt 2.0.4` 并带一段说明和一个 `下载` 按钮、以及 `没能检查更新` 并写明原因。
- 失败原因是具体的：GitHub 的次数限制（等一小时）、超时，或其他读取出错。
- `IN THE BACKGROUND`：有新版本时显示成侧边栏底部按钮（`Update 2.0.4`）和菜单栏里的一项；它 `从不弹窗口`。
- 后台检查失败只写一行日志。
- `下载` 在有 dmg 时打开 dmg，否则打开发布页。

### 图上的数字

| 值 | 意思 |
|---|---|
| 4 个对话框状态 | 检查中、最新、有新版本、失败 |
| 2 个显示处 | 侧边栏底部按钮和菜单栏一项 |
| 0 个窗口 | 后台检查打开的窗口数 |

### 代码里

`buildReleaseViewState` 决定对话框标题：「正在检查更新…」「没能检查更新」「有 Voxt X」「已是最新」（`Voxt/updates_view_state.go:90-109`）。`releaseErrTextFor` 写出次数限制和超时（`:112-120`）。侧边栏控件由 `buildSidebarUpdateViewState` 生成（`:134-154`）。`checkReleasesBackground` 失败时记日志再返回，有新版本时通过 `OnChange` 显示（`Voxt/updates_github.go:408-425`）。`downloadRelease` 打开地址（`:393`）；`newestRelease` 优先匹配的 `.dmg`，没有就用发布页（`:185-191`）。版本是构造的；状态来自代码。

### 下一步

app 什么时候不再提醒你？

## Step 6 · 什么时候不再提醒

> **一句话：** 关掉会记住那一个版本，所以它一直安静，直到有更新的版本，或你打开 beta。

### 图上是什么

- `DISMISSED`：更新按钮被关掉，版本被记住；重启后同一个版本仍不出现。
- `COMES BACK WHEN` 列出提醒回来的两条路：有更新的版本，或你打开 Beta 更新。
- `A SAVED VERSION IS CLEARED WHEN` 列出几道门：你已经是那个版本或更新；存下的版本其实不更新；它是 beta 而 Beta 更新关着。重启也会清掉过时的存档。

### 图上的数字

| 值 | 意思 |
|---|---|
| 1 个记住的版本 | Dismissed 只记一个版本，不是所有版本 |
| 2 条回来的路 | 更新的版本，或打开 beta |
| 3 种清掉 | 不更新、beta 而 beta 关着、已经跑着它 |

### 代码里

`releaseCardGone` 把关掉的版本存进 `Updates.Dismissed`，并清掉存下的可用版本（`Voxt/updates_github.go:460-468`）。这些偏好放在 `settings.Updates`：`Beta`、`NoAutoCheck`、`LastCheck`、`Available`、`Dismissed`（`Voxt/internal/settings/settings.go:354-370`）。`Prefs` 在不更新、beta 而 `BetaOn` 为假、或等于 `Dismissed` 时清掉 `Available`（`updates_github.go:226-238`）。`BetaOn` 是用户的选择，没选就看运行版本是不是 prerelease（`settings.go:373-381`）。`keepReleaseCard` 在重启后清掉已经不再更新的存档（`updates_github.go:442-457`）。图上的版本号是构造的。

### 下一步

附录到这里结束。前面的章把一次请求从快捷键送到光标；这一章只讲有新 Voxt 时怎样告诉你。
