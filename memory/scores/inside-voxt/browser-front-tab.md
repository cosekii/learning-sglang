# 第 27 章评分卡 · Reading a browser's front tab（读浏览器前台标签）

日期：2026-12-03。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

材料：`src/components/voxt/BrowserFrontTab.svelte`、双语 `src/deep/voxt-browser-front-tab.{en,zh}.md`、`transcript/voxt/browser-front-tab.md`、审计 `.bot/out/voxt27-audit/report.json`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 浏览器地址告诉 Voxt 这个标签是不是会议网页；可它藏在一个不问就不建的树里，去问会让 Chrome 多花一点 CPU 和内存。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 2 | helper 先请浏览器建页面树；Chrome 不认第一种名字，就换第二种再问一次，每个进程问一次。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 3 | 读地址时 helper 按顺序找三个地方；都没有，就再请它建一次树、等一小会儿、再读一次。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 4 | 不是会议网页的标签会隔一会儿再读，越来越久；切回前台马上读；离开名单就把多开的开关关回去。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |

## 原 12 项（0 / 1 / 2）

原 #4 与 #5 需要看图，标 **unrun**；其余十项按当前树给出作者分。

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给代价：一万行页面上，树关到开，一个核心 CPU 71%→79%、内存 1,592→1,599 MiB，每帧 17.5 毫秒不变；再说明为什么读。
- **#2 = 2**：`AXManualAccessibility`／`AXEnhancedUserInterface` 在台上作为「请求」的动作名出现，脚注说这是浏览器内部的隐藏开关；`ax-focus`／`ax-document`／`ax-weburl` 在脚注解释成三个地方；`AXWebArea`／`AXURL`／`AXDocument` 也在第 3 步脚注用大白话讲。
- **#3 = 2**：400 节点、150 毫秒、0.3 秒、2 秒、1/2/5 秒、71→79%、1,592→1,599 MiB 都有出处或算式，台上有脚注，deep 给 `文件:行号`。
- **#6 = 2**：第 1 步把「树关着」和「树开着」放在同一张代价表同尺度对照；第 4 步把「按间隔重读」和「切回前台马上读」画在同一条时间线上。
- **#7 = 2**：第 1 步问地址为什么难拿，第 2 步建树，第 3 步找地址，第 4 步收尾（重试间隔、关开关）；末步收尾回到「地址只用于匹配」。
- **#8 = 2**：caption 和台上文字只讲机制和数字，没有钩子或金句。
- **#9 = 2**：MDX 写明没画完整辅助功能树、每个元素的应答机制，以及 AppleScript 路径已经不存在。
- **#10 = 2**：两个属性名与回退、三个探针与顺序、400 节点、150 毫秒、1/2/5 秒、前台清零、恢复规则、代价数字，都在 deep 与 MDX 有 `Browser.swift`、`FrontApps.swift`、`ManualAccessibility.swift`、`meeting_detect.go`、`helper-protocol.md`、`behavior.md`、`chrome-accessibility-validation.md` 的出处。
- **#11 = 2**：中文自写，术语保留英文，`页面树`、`请求`、`探针`、`重试` 都有上下文。
- **#12 = 2**：deep 每步有「图上是什么／代入图上的数／代码里／接下来」，符号有来源，`On the stage` 与台上文字逐句对过。
- **#4／#5 unrun**：需有图像能力的复审看每步 early/late 图；不能由 DOM 状态代替。

## 机制动画证据（EVAL §6）

- `.bot/out/voxt27-audit.mjs`：英桌面 1440×900、中桌面 1440×900、中文 390 px × 四步 × 直开 `?step=N` 与「前一步→ArrowRight／ArrowLeft」两条入口，采 early 与末相两个机制状态并保存 PNG。
- 每步断言同一对象随相位改变：Step 1 地址 `—→meet.google.com`、页面树说明出现、代价面板出现；Step 2 开关 `OFF→请求→拒绝→再请求→树开`；Step 3 三个探针 `…→miss` 后重试面板出现、`retried` 出现；Step 4 时间线 `+1 s→+2 s→+5 s`、前台清零箭头、恢复面板变色。全部 `failures=[]`。
- 同一审计对每个采相断言文字不出 SVG 左右边界、可见 `<text>` 两两不重叠（排除装饰 `loops`），并测桌面逐可见文字最低 CSS px。

## deep drawer 矩阵

- 英／中 × 桌面 1440／手机 360／390／430 px × 四步 = **32 个 drawer 状态**：`aria-expanded=true`、焦点进入面板、`.deep-body` 与页面横溢均为 **0**、无 KaTeX error；每个状态按 6 次 Tab 都留在面板内，Escape 关闭并把焦点还给 Deep dive 按钮。审计总计 **56 个状态**。

## 硬门

- `npm run build` **92 页**；本章 transcript 连续两次一致，**4 步、0 flags**；`readability` 4 步 0 机械问题；`deep-check 27` ok；`zh-check 27` all clear；`mobile ONLY=27` 与中文 `STEP=1/2/3/4 LANG=zh` 在 360／390／430 px 均 no layout breaks。

## 来源与边界

- 公开基线 `sglang-omni origin/main@9c991bf89018c56f4138844b2c481ff036ba77b3`：`Voxt/docs/helper-protocol.md` §4；`Voxt/docs/behavior.md` §4.4/4.6/7.5；`Voxt/docs/chrome-accessibility-validation.md`；`Voxt/helper/Sources/VoxtNewHelper/Browser.swift:33,35-67,70,102-155`；`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:57-67,70-113,121-134`；`Voxt/helper/Sources/VoxtNewHelperKit/ManualAccessibility.swift:35-44`；`Voxt/meeting_detect.go:228-286`。
- 构造：示例浏览器标签与域名、五个状态序列、重试时间线的具体位置。真实：两个属性名与回退、三个探针与顺序、400 节点、150 毫秒、1/2/5 秒、前台清零、恢复规则、代价数字。
- 未跑真实 Voxt、模型、上传或音频；未跑全站回归、辅助技术或主人最终验收。视觉项（#4／#5）未验证，按草稿外的机械／DOM 证据交付，视觉 GO 归协调复审。
