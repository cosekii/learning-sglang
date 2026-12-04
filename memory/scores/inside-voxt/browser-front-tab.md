# 第 27 章评分卡 · Reading a browser's front tab（读浏览器前台标签）

日期：2026-12-03（复审修正后）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿）。** 本模型 `Read` PNG 返回「不支持图像」，#4／#5 与 R6 的视觉判断 **unrun**。按 `.bot/EVAL.md` 第 0 节的硬门槛与「不能把 DOM／几何证据当成视觉通过」，本章在有图像能力的复审看过每步 early／final 前不是完成章，硬门与矩阵只证明文本、DOM 和几何。

材料：`src/components/voxt/BrowserFrontTab.svelte`、双语 `src/deep/voxt-browser-front-tab.{en,zh}.md`、`transcript/voxt/browser-front-tab.md`、审计 `.bot/out/voxt27-audit/report.json`、`.bot/out/voxt27-drawer/report.json`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（视觉） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 浏览器地址告诉 Voxt 这个标签是不是会议网页；可它藏在一个问了才建的树里，去问会让 Chrome 多花一点 CPU 和内存。 | 10/10 | unrun | unrun | 0 | 2026-12-03 |
| 2 | helper 先请浏览器建页面树；Chrome 不认第一种名字，就换第二种再问一次，每个进程切前台一次、重试一次。 | 10/10 | unrun | unrun | 0 | 2026-12-03 |
| 3 | 读地址时 helper 按顺序找三个地方；都没找到，就再请它建一次树、等一小会儿、再读一次。 | 10/10 | unrun | unrun | 0 | 2026-12-03 |
| 4 | 浏览器在录音、标签又不是会议网页时，会按 1、2、5 秒越隔越久地重读；切回前台马上读；离开名单就把开关关回去。 | 10/10 | unrun | unrun | 0 | 2026-12-03 |

## 原 12 项（0 / 1 / 2）

原 #4、#5 与 R6 需要看图，标 **unrun**；其余十项按当前树给出作者分。已判十项合计 **20/20**，但这不是完成分。

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给代价：一万行页面上，`关着` 与 `开着 + 地址重试` 对比，一个核心 CPU 71%→79%、内存 1,592→1,599 MiB（并标「约 1.6 GB」给尺度），`20 帧里 19 帧 ≤ 17.5 毫秒` 不变。面板标题写明两列是 `OFF vs ON + URL RETRIES`，台上再写「右边一列还读了地址；差是两者一起」；p95 用「20 帧里 19 帧」说清，中位数用「三次里取中间那次」，精确统计留在 deep。
- **#2 = 2**：`AXManualAccessibility`／`AXEnhancedUserInterface` 作为「请求」的动作名出现，脚注说这是浏览器内部的隐藏开关；`ax-focus`／`ax-document`／`ax-weburl` 与 `AXWebArea`／`AXURL`／`AXDocument` 都在第 3 步脚注用大白话讲；应用规则与会议检查的区别在台上写明；`p95`／`MiB`／`of one core` 都在台上用「20 帧里 19 帧」「约 1.6 GB」「一个核心」讲清。
- **#3 = 2**：400 节点、150 毫秒（台上），0.3 秒与 2 秒（第 2／3 步的「推算 · 图上没画」），1／2／5 秒与累计 0／1／3／8／13 秒（第 4 步台上），71→79%、1,592→1,599 MiB（第 1 步台上，标明中位数与 On + URL retries），都有出处或算式，deep 给 `文件:行号`。
- **#6 = 2**：第 1 步把「树关着」和「开 + 地址重试」放在同一张代价表同尺度对照；第 4 步把 1／2／5 秒画在同一条累计时间刻度上（0、1、3、8、13 秒，间距按 1:2:5:5 验算）。
- **#7 = 2**：第 1 步问地址为什么难拿，第 2 步建树，第 3 步找地址，第 4 步收尾（录音中重试、关开关）；末步收尾回到地址的两个读者。
- **#8 = 2**：caption 和台上文字只讲机制和数字，没有钩子或金句。
- **#9 = 2**：MDX 写明没画完整辅助功能树、每个元素的应答机制，以及 AppleScript 路径已经不存在。
- **#10 = 2**：两个属性名与回退、三个探针与顺序、400 节点、150 毫秒、1／2／5 秒、前台清零、两次分开的认领、录音前提、恢复规则、两个读者的地址口径、代价数字，都在 deep 与 MDX 有 `Browser.swift`、`FrontApps.swift`、`ManualAccessibility.swift`、`meeting_detect.go`、`appctx/url.go`、`helper-protocol.md`、`behavior.md`、`chrome-accessibility-validation.md` 的出处。
- **#11 = 2**：中文自写，术语保留英文，`页面树`、`请求`、`探针`、`重试` 都有上下文。
- **#12 = 2**：deep 每步有「图上是什么／代入图上的数／代码里／接下来」；台上没有的数字移进明确的「推算 · 图上没画」；`On the stage` 与台上文字逐句对过。
- **#4／#5／R6 unrun**：需有图像能力的复审看每步 early／final；不能由 DOM 状态代替。

## 机制动画证据（EVAL §6）

- `.bot/out/voxt27-audit.mjs`：四步 × 英桌面 1440×900／中桌面 1440×900／中文 390 px × 直开 `?step=N` 与邻步两条入口 = **24 entries、48 状态**，每组合 early 与末相各采一次并保存 PNG。
- 邻步入口：第 2–4 步从 `?step=N-1` 按 ArrowRight 进入，再按 ArrowLeft 回退、ArrowRight 回到目标步；第 1 步从 `?step=2` 按 ArrowLeft 进入。两条键都实际按过，并断言步号落到目标步。
- 逐相断言 aria-label 与可见文字：第 1 步 aria 必须有 `host and path`／`host alone`（中文 `域名和路径`／`只比域名`），可见文字不得再有 `only the host`／`只用域名`／`最多`／`p95`／`median of 3`／`三次取中位`；第 2 步 aria 必须有 activation＋retry（中文 `切前台`／`重试`），不得再有 `asked once`／`只问一次`；第 4 步 aria 必须有 `unreadable`＋`records`（中文 `读不到`／`录音`），可见文字不得再有 `switches the extra work off`／`离开名单就把开关关掉`。以下逐相断言：第 1 步早期没有 `79%`／`never sent to a model`，末相有 `79%`、`app rules: host + path`、`meeting check: host only`；第 2 步早期没有 `rejects this one` 与 `address can be read`，末相两者都在；第 3 步末相恰好三个 `miss` 且出现 `retried`，早期不超过一个 `miss` 且没有 `retried`；第 4 步早期没有 `+2`／`+5`／前台箭头／恢复面板文字，末相有 `+1`、两个 `+5`、前台箭头、恢复面板文字，并断言累计时间刻度为 0／1／3／8／13 秒、间距按 1:2:5:5；每相文字不出 SVG 边界、可见文字两两不重叠，桌面最低 **10.613 CSS px**。全部 `failures=[]`。

## deep drawer 矩阵

- `.bot/out/voxt27-drawer.mjs`：四步 × 英中 × 1440／360／390／430 px = **32 个 drawer 状态**。
- 每个状态：抽屉是 `:modal`、展开，**打开后未按 Tab 之前**就断言焦点已在面板内；再按 **6 次 Tab**，每次都留在面板内；`.deep-body` 与页面横溢为 0；无 KaTeX error；桌面抽屉打开时可见 SVG 文字 ≥10 CSS px，caption 桌面 ≤3 行、手机 ≤5 行；**先在打开状态截图**，再按 Escape，断言关闭并把焦点还给 Deep dive 按钮。全部 `failures=[]`。

## 硬门（`ready: true` 的临时树）

- `npm run build` **92 页**；`BOOK=voxt ONLY=27 transcript` 连续两次 SHA-256 均为 `62ecec00254a63e52dc01e857e82ce93a38262f9a8a16e34b0a38deb90787e63`、**4 步 0 flags**；`readability` 4 步 **0 机械问题**；`deep-check 27` ok；`zh-check 27` all clear；`mobile ONLY=27` 与 `STEP=1/2/3/4 LANG=zh` 在 360／390／430 px 均 no layout breaks。
- 第 26 章接缝：因为本章仍是 `ready:false`，设置页末步 caption、舞台收尾、ARIA 与双语 deep `Next` **保持闭卷**（「全书结束，没有下一章的问题」），不向读者介绍一个没有链接的草稿；`readability` 7 步 0 机械问题，`mobile ONLY=26` 与 `STEP=7 LANG=zh` 在 360／390／430 px 均通过。
- 最终树把 `dictation-collection` 与本章都保持 `ready: false`；`ONLY=27` 的 roster 选择器在最终树会按设计跳过本章。

## 复审修正

- **来源口径**：地址有两个读者——应用增强规则比较域名和路径（`appctx/url.go:11-20,152-164`），会议检查 `meetdetect.Web` 只比域名；删掉「只用于匹配／只比域名」的绝对说法，台上、ARIA、双语 deep、MDX 同步。
- **统计口径**：CPU／RSS 是三次采样的中位数，p95 只用于每帧时间；「开着」一格是 `On + URL retries`，不再把开关单独隔离；台上、deep、MDX 同步。
- **建树时间**：改为「大约 2 秒」的观察值，不再写成上限；常量改名 `VOXT_BROWSER_TREE_BUILD_OBSERVED_MS`。
- **录音前提**：第 4 步 caption、舞台标题、ARIA、双语 deep 都写明「浏览器在录音、标签又不是会议网页」，并修正中文 deep 把条件说反的句子。
- **每进程一次**：改为切前台一次、重试一次两次分开的认领（`Browser.swift:57-60`、`ManualAccessibility.swift:13-18,39-44`）。
- **台上／图外对齐**：第 2 步的 0.3 秒、第 3 步的 0.3 秒与 2 秒移进「推算 · 图上没画」。
- **同尺度时间线**：第 4 步用累计 0／1／3／8／13 秒，间距按 1:2:5:5 画，桌面与手机共用同一刻度。
- **接缝**：本章草稿期间把设置页末步与两处 deep `Next` 恢复为闭卷；只有本章 `ready:true` 时才接上。
- **证据与诚实**：舞台矩阵扩到 24 entries／48 状态，补齐两条入口与 ArrowLeft，加强断言；drawer 矩阵补 6 次 Tab、modal、打开态字号与 caption、截图顺序；本章保持 `ready: false`，R6 与 #4／#5 标 unrun。

## 来源与边界

- 公开基线 `sglang-omni origin/main@9c991bf89018c56f4138844b2c481ff036ba77b3`：`Voxt/docs/helper-protocol.md` §4；`Voxt/docs/behavior.md` §4.4/4.6/7.5；`Voxt/docs/chrome-accessibility-validation.md:19,21`；`Voxt/internal/appctx/url.go:11-20,152-164`；`Voxt/helper/Sources/VoxtNewHelper/Browser.swift:33,35-67,70,102-155`；`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:57-67,70-113,121-134`；`Voxt/helper/Sources/VoxtNewHelperKit/ManualAccessibility.swift:13-18,35-44`；`Voxt/meeting_detect.go:228-286`。
- 构造：示例浏览器标签与域名、五个状态序列、重试时间线的具体像素位置。真实：两个属性名与回退、两次认领、三个探针与顺序、400 节点、150 毫秒、1／2／5 秒、前台清零、录音前提、恢复规则、两个读者的地址口径、代价数字。
- 未跑真实 Voxt、模型、上传或音频；未跑全站回归、辅助技术或主人最终验收。视觉项（#4／#5／R6）未验证，按草稿保留。
