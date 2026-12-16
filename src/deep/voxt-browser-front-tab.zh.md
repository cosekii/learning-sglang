## 第 1 步 · 标签背后的地址

> **一句话：** 发现会议要知道一个浏览器标签是不是会议网页，而 Chrome 把地址藏在「只在被要求时才建」的页面树里。同一个地址也用来匹配应用增强规则，那条规则比较域名和路径；会议检查只比较域名。

### 图上是什么

- 一个浏览器窗口：地址栏填上 `meet.google.com`，下面的网页标着 `页面树：一张地图，问了才建`；被要求后大约 2 秒才建好，这是观察值，不是上限。
- 右边卡片：应用规则比较域名和路径；会议检查只比域名；地址不存下来，也从不发给模型。
- 一张代价表对照树关着和 `开着 + 地址重试`：一个核心的 CPU `71% → 79%`，内存 `1,592 → 1,599 MiB`，两者都是三次采样的中位数；20 帧里 19 帧不超过 `17.5 毫秒`。差是建树和读地址一起造成的。

### 代入图上的数

| 值 | 含义 |
|---|---|
| `meet.google.com` | 域名；会议检查只比较它 |
| 大约 2 秒 | Chrome 被要求后建页面树可能要花的时间（观察值，不是上限） |
| 71% → 79% | 一个核心的 CPU，树关 → 开 + 地址重试，三次采样的中位数 |
| 1,592 → 1,599 MiB | Chrome 的 RSS 总和，同一对格子，三次采样的中位数 |
| 17.5 毫秒 | p95 每帧时间：20 帧里 19 帧不超过它，没变 |

### 代码里

浏览器前台标签只用辅助功能读，不用 AppleScript，所以用户不必为每个浏览器开自动化授权（`Voxt/docs/helper-protocol.md` §4；决定记在 `Voxt/docs/behavior.md` §4.6）。地址有两个读者。应用增强规则比较 `域名 + 路径`：`Address` 同时保留两者，`MatchPattern` 对拼起来的字符串做通配匹配（`Voxt/internal/appctx/url.go:11-20,152-164`）。发现会议用 `meetdetect.Web`，只比较域名。地址不保留、从不发给模型（`helper-protocol.md` §4）。Chromium 只在被辅助功能客户端要求时才建页面的辅助功能树，Chrome 可能要花两秒（`helper-protocol.md:132`；`FrontApps.swift:12-15`）。代价测在 `Voxt/docs/chrome-accessibility-validation.md`：每个格子是「每帧 p95 毫秒 / 一个核心的 CPU% / RSS 总和 MiB」，取三次采样的中位数（第 19 行），开着那一列是 `On + URL retries`（第 21 行）。一万行页面上，Chrome 158 在树关着时用一个核心的 71.21%、RSS 总和 1,592.3 MiB，开着并读地址重试时 79.18% 和 1,598.7 MiB；p95 每帧时间都是 17.5 毫秒（20 帧里 19 帧不超过它）。一个核心算 100%，内存是会把共享页重复计算的 RSS 总和。这些是很短的合成采样，不是内存泄漏测试。

### 接下来

只有 Chrome 建好页面树，地址才存在。第 2 步看 helper 怎样请它建。

## 第 2 步 · 请它建页面树

> **一句话：** 浏览器切到前台时，helper 先设 `AXManualAccessibility`；Chrome 拒绝这个名字，helper 就改设 `AXEnhancedUserInterface`；每个进程对「切前台」认领一次、对「重试」再认领一次。

### 图上是什么

- 开关关着，还没有页面树。
- helper 请求 `AXManualAccessibility`；Chrome 拒绝。
- helper 请求 `AXEnhancedUserInterface`；树开了，地址能读了。
- 旁边说明 Electron 应用接受第一种请求，Chromium/Chrome 要第二种，helper 每个进程切前台一次、重试一次。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 切前台一次、重试一次 | helper 对每个 pid 分别认领 `.activation` 和 `.retry` |

### 推算 · 图上没画

每次辅助功能请求用 0.3 秒的应答超时（`FrontApps.swift:76`）；这一步不画这个超时。

### 代码里

`NSWorkspace` 报告新的前台 app 时跑 `FrontApps.activated`；`manual.wants` 对 Electron 应用或 app 用 `app.configure` 发来的浏览器名单为真，`manual.claim(pid:, .activation)` 保证切前台这一问每个进程一次（`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:121-134`；`Voxt/helper/Sources/VoxtNewHelperKit/ManualAccessibility.swift:35-44`）。`setManualAccessibility` 先设 `AXManualAccessibility`；设置返回错误、且这个 bundle 在名单里时，改设 `AXEnhancedUserInterface`，并记下这个属性归它管（`FrontApps.swift:70-97`）。第 3 步的重试是另一次认领：`Browser.url` 在再设属性之前调用 `claim(pid:, .retry)`（`Browser.swift:57-60`；`ManualAccessibility.swift:13-18,39-44`），所以每个进程最多问两次：切前台一次、重试一次。Chrome 打开辅助功能后会转给 `NSApplication`，可能仍返回错误，所以代码只记下请求，不把错误当成失败（`FrontApps.swift:93-96`）。`app.configure` 替换浏览器名单；前台这个浏览器若在名单里，会马上被请求，因为它是在名单到达之前切到前台的（`FrontApps.swift:57-67`）。这个分工也写在 `Voxt/docs/behavior.md` §4.4。

### 接下来

树建好了，helper 还得在树里找到地址。第 3 步看它找的三个地方。

## 第 3 步 · 找到地址

> **一句话：** helper 先取焦点所在页面框上的地址，再取焦点窗口的文档，最后广度优先取找到的第一个页面框；都没有，就再请它建一次树，等 150 毫秒，再读一次。

### 图上是什么

- 三个探针按顺序：焦点页面框的 `AXURL`（`ax-focus`）；焦点窗口的 `AXDocument`（`ax-document`）；广度优先找到的第一个页面框，最多 400 个节点（`ax-weburl`）。
- 这个标签三处都没找到。
- 随后 helper 设开关、等 150 毫秒、再读一次，结果标 `retried: true`。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 400 | 广度优先搜索最多访问的节点数 |
| 150 毫秒 | 再次请求后的等待，好让 Chromium 把树建好 |

### 推算 · 图上没画

一个元素的应答受 0.3 秒应答超时约束，发现会议给整次 `browser.url` 调用 2 秒超时（`Browser.swift:110`；`meeting_detect.go:229`）。这两个超时这一步都不画。

### 代码里

`Browser.read` 先取焦点元素的父链（最多 60 节），找到最外层 `AXWebArea`，返回它的 `AXURL`（`Voxt/helper/Sources/VoxtNewHelper/Browser.swift:113-125`）。否则读焦点窗口的 `AXDocument`（`Browser.swift:129-133`）。再否则广度优先走窗口，最多 `maxNodes` = 400 个，返回第一个 `AXWebArea` 的 `AXURL`（`Browser.swift:33,135-150`）。三处都没有、且这个浏览器是 Electron 应用或在名单里时，`Browser.url` 设属性（`front.setManualAccessibility`），睡 `retryWaitMs` = 150 毫秒，再读一次，并设 `retried`（`Browser.swift:35-67,70`）。三个 `via` 名字和 400 节点上限写在 `Voxt/docs/helper-protocol.md` §4 和 `Voxt/docs/behavior.md` §4.6。

### 接下来

浏览器在录音、标签又不是会议网页时，还会继续被重读。第 4 步看间隔，以及开关怎样关回去。

## 第 4 步 · 拉开重试，再关掉

> **一句话：** 浏览器在录音、标签又读不到或不是会议网页时，会在 1 秒、再 2 秒、之后每 5 秒重读；把浏览器切回前台会马上读、并把间隔清零；浏览器离开名单时，只有之前读到增强属性是关的，helper 才把它设回 false。

### 图上是什么

- 一条重试时间线，用同一条累计时间刻度 0、1、3、8、13 秒：第一次读，然后 `+1 秒`、`+2 秒`、之后每 `5 秒`。
- 一条红色箭头指回前台：马上读，间隔清零。
- 恢复面板在最后出现：离开名单时把开关设回 false，但只在之前读到它是关的时；本来就开或读不到的不动；崩溃收不回，所以恢复只能尽力而为。
- 收尾一行把地址说清楚：会议检查只比域名，应用规则比较域名和路径，不留、不发送。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 0、1、3、8、13 秒 | 同一条累计时间刻度：首次读、+1 秒、+2 秒、+5 秒、+5 秒 |
| 1 秒 | `meetingTabAgain`，第一次重试 |
| 2 秒 | 第二次重试 |
| 5 秒 | 之后每次重试，只要浏览器在录音、标签又不是会议网页 |
| 尽力而为 | 恢复可能失败；helper 崩溃就收不回来 |

### 代码里

`readMeetingTabNow` 对在录音的浏览器发 `browser.url`，超时 2 秒。浏览器已经放开麦克风就删掉记录；否则标签读不到或不是会议网页时，记一个 `meetingTabRetry`，延迟先是 1 秒、再 2 秒、然后 5 秒，并安排下一次读（`Voxt/meeting_detect.go:228-251`）。这个浏览器切到前台时，`meetingTabFront` 清掉重试记录，绕过并清零退避（`meeting_detect.go:277-286`）。`releaseUnusedAccessibility` 对离开名单的 pid 把 `AXEnhancedUserInterface` 设成 false，但只有那些在 helper 打开之前读到是关的 pid 才会被记下来；本来就开或读不到的属性不动（`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:100-113`）。重试那一问是独立的 `.retry` 认领，和切前台的 `.activation` 分开（`Browser.swift:57-60`）。文档里的边界一样：恢复只能尽力而为，另一个辅助功能客户端可能也持有这棵树，崩溃则收不回来（`Voxt/docs/helper-protocol.md` §4）。地址用于应用规则（域名和路径）和会议检查（只比域名）；不保留，也不发给模型（`helper-protocol.md:132`）。

### 接下来

没有浏览器在录音、开关也关回去以后，读地址就停了。第 28 章第 1 步看用嘴停下的命令：把选好的词说在最后、停一下，录音就像按了停止键一样结束。
