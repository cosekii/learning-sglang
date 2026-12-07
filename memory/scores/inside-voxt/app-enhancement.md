# 第 35 章评分卡 · Rules for each app（每个应用自己的规则）

日期：2026-12-07。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等视觉复审）。** 本模型不能读图，#4／#5 与视觉 R6 仍 **unrun**；本轮不声称看图通过，也不认领视觉分。build／transcript／deep／zh／readability／mobile 与审计数字在临时 `ready: true` 树上跑，最终树只把 roster 标志改回 `false`。

材料：`src/components/voxt/AppEnhancement.svelte`、双语 `src/deep/voxt-app-enhancement.{en,zh}.md`、`src/pages/voxt/ch/app-enhancement.mdx`、`transcript/voxt/app-enhancement.md`、审计 `.bot/out/app-enhancement-audit.mjs` 与 `.bot/out/app-enhancement-audit/report.json`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 同一次听写，先看它在哪个应用、浏览器开着哪个标签、做的是哪件事，再挑一组规则。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 2 | 所有规则放在一份文件里，软件启动时整份读进来，改的时候整份换新的。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 3 | 浏览器标签的网址先剪成小写的网站名加路径，写得越具体的规则越优先。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 4 | 网址规则没中就退一步：先看浏览器自己的组，再看前台应用的组，都没有就用全局规则。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 5 | 命中的组只给提示词加一段这个应用的说明，可能改清理、改作用范围、插入后按一下键，原来的规则都还在。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 5 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给问题：同一次听写落进不同应用，要按应用给不同的规则；可见的代价是浏览器地址最多等 800 ms。没有编造达不到的数字。
- **#2 = 2**：`group`（分组）、`scene prompt`／场景提示词、`bundle id`、`URL rule`、`features`、`transcribeCleanup`、`autoKey` 都在第一次出现的步里用大白话或图上对象讲清；`source`（match source）在第 4 步按图上四行解释。
- **#3 = 2**：800、版本 1、9 个字段、21、16 都来自 `appctx.go`／`url.go`／`scene.go`／`appenhance.go`；地址 `mail.google.com/mail/u/0` 与两条规则明标构造，21／16 由规则文字去掉 `*` 数得。
- **#6 = 2**：第 3 步两条候选规则同列、同一地址、同一「固定字符」尺，21 对 16 直接比较；第 4 步同一顺序表从「无规则」到浏览器组、前台应用组、全局，四种输入各给一组可见的 front／group；第 5 步同一提示词栈，先只有基础层，再加场景层，基础层不消失。
- **#7 = 2**：问题依次是：这次属于哪一组 → 规则存在哪里 → 网址怎样比 → 没有网址或无规则怎样退 → 命中后改什么。末步收在「一个分组说的就是这三样」。
- **#8 = 2**：caption 和台上文字只讲机制、对象和数字；没有钩子、金句或强调句。
- **#9 = 2**：第 2 步明说解析会丢掉没有 id 的分组、去重应用和网址；第 3 步明说不带路径等于整站、`*.notion.so` 也匹配域名本身、并列取更早分组；第 5 步明说插入后的键不用于翻译和替换。
- **#10 = 2**：`Voxt/internal/appctx/appctx.go`、`match.go`、`url.go`、`Voxt/appenhance.go`、`Voxt/internal/session/scene.go`、`Voxt/internal/compose/compose.go` 都有 `文件:行号`；构造例在 MDX 与 deep 都标明。
- **#11 = 2**：中文自写，`appctx:rules`、`bundle id`、`URL rule`、`autoKey`、`transcribeCleanup`、`Scene`、`Return` 等术语保留英文。
- **#12 = 2**：deep 每步有「一句话／图上是什么／图上的数／代码里／接下来」；本章是规则与顺序，没有数学公式，故不另立符号表；`unlisted app`、地址超时等图外分支写在正文，不冒充图上的数。
- **#4／#5 unrun**：需有图像能力的复审看五步早／末相与两种入口。
- **R6（DOM）**：图上的对象随相位变化：第 1 步地址由 `…` 到主机路径、分组出现；第 2 步字段展开、校验行出现、副本卡出现；第 3 步规范化地址、两条规则、胜出卡；第 4 步四行顺序逐相点亮并换 front／group；第 5 步场景层出现、清理关掉、范围卡出现。视觉节奏仍留给复审。

## 机制与抽屉证据（EVAL §6）

- `.bot/out/app-enhancement-audit.mjs`：英桌面／中桌面／中文 390 × 五步 × direct／previous = **30 组、120 个阶段状态**。
  - Step 1：`data-step0-addr` 由 `wait` 变 `in`；相 2 起 `data-step0-group=mail`，末相出现「场景层等这个分组」。
  - Step 2：`data-step1-fields` 由 `closed` 变 `open`；相 2 出现「丢掉：没有 id」「重复的应用/网址去掉」；相 3 `data-step1-swap=yes` 并出现副本卡。
  - Step 3：`data-step2-canon` 由 `raw` 变 `yes`；相 2 出现两条固定字数；相 3 `data-step2-winner=long` 并出现 `21 > 16`。
  - Step 4：`data-step3-row` 随相位为 `0→2→3→4`，`data-step3-group` 为 `—→G-Browse→G-Code→none`。
  - Step 5：`data-step4-scene` 由 `off` 变 `on`；相 2 起 `data-step4-cleanup=off`；相 3 出现作用范围与按键卡。
- 每个采样相位都检查：可见 `<text>` 不出 SVG 左右边、两两不重叠（阈值 >1 px）、有 `loops` 徽标；**120 个状态 0 failure**。
- 桌面字号（1440×900，drawer 开／关，英中）：五步最低 **11 CSS px**（共享 `loops` 徽标），其余 ≥12 px；≥10 px 硬门通过。
- deep 抽屉（英中桌面、中文 390，逐步打开）：`aria-expanded=true`、焦点进入面板、`.deep-body` 横溢 0、页面横溢 0。
- 门：build **107 页**；`BOOK=voxt ONLY=35 transcript` 5 步 0 flag；`BOOK=voxt deep-check 35` ok；`zh-check ONLY=35` all clear；逐步 `readability` 五步 ok；`mobile ONLY=35` 与 `STEP=1..5 LANG=zh` 在 360／390／430 px 均 no layout breaks。

## 未做

- 未跑真实 Voxt、浏览器或模型；`ready:false`，视觉 R6 与 #4／#5 留给能读图的复审。
