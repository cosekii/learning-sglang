# 第 33 章评分卡 · A door for scripts into the history（脚本怎样读历史）

日期：2026-12-07。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等视觉复审）。** 本模型不能读图，#4／#5 与视觉 R6 仍 **unrun**；本轮不声称看图通过，也不认领视觉分。build／transcript／deep／zh／readability／mobile 的数字在临时 `ready: true` 树上跑，最终树只把 roster 标志改回 `false`。
>
> **复审修正（2026-12-07）：** 上一版评分卡把 Step 2／4／5 的 5 组事实矛盾漏成 **0 洞、十项全 20/20**，不计为通过记录。本版按修正后的内容重记，并在末尾列出改动；复审仍没有视觉分，也没有替 #4／#5 补分。
>
> **复审修正（2026-12-15，Voxt-163）：** Step 5 的「日志里没有历史文字」过宽，页面已改为「没有专门存原话的字段；`--as` 名字是自由文字」，并把构造的历史原话 `Send the report.` 放进 `--as` 名字，让记录和通知都带着它；Step 5 的分数按本轮重评下调为文本 10/10、R6 未重评，#4／#5 仍未认领。细节见「Step 5 复审（2026-12-15）」。

材料：`src/components/voxt/HistoryForScripts.svelte`、双语 `src/deep/voxt-history-for-scripts.{en,zh}.md`、`src/pages/voxt/ch/history-for-scripts.mdx`、`transcript/voxt/history-for-scripts.md`、审计 `.bot/out/history-for-scripts-audit.mjs` 与 `.bot/out/history-for-scripts-audit/report.json`；2026-12-15 的 Step 5 证据在 `.bot/out/voxt163/geometry.json` 与六张 PNG。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 隐私页有个开关，关着就没有管子，命令以 3 退出；打开后主文件夹里出现一根 0600、不走网络的管子。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 2 | 开关只管这条命令；以你身份运行的非沙盒程序能直接读数据库，开关拦不住，也不留记录；别的账号连管子都进不来。 | 10/10 | 2/2 | unrun | 0（修正后；上一版误记 0） | 2026-12-07 |
| 3 | 范围算开始、不算结束；export 不给范围就不跑，status 不用范围；2 条和 1 条就是半开区间的结果。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 4 | 同一条记录先显示成一行完整 JSON（含 id 和时间），再换成当天的 Markdown；Markdown 只留时间、app 和文字。 | 10/10 | 2/2 | unrun | 0（修正后；上一版误记 0） | 2026-12-07 |
| 5 | 每次被接受的请求写一行：时间、行数、程序名；脚本用 `--as` 起的名字也记下，把原话写进名字就会出现在记录和通知里；记录里没有专门存原话的字段。 | 10/10 | 未重评 | unrun | 0（2026-12-15 复评） | 2026-12-15 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 5 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给代价/问题：开关关着就没有任何读历史的路，脚本以 3 失败；打开才多一根管子。
- **#2 = 2**：`switch`（开关）、`socket`（本机管子）、`JSONL`、`Markdown`、`range`（范围）、`selection`／`typed` 都在第一次出现的步里用大白话讲清；`Unix socket` 在第 1 步的 deep 里说明是本机程序之间的一根管子。
- **#3 = 2**：3、0600、90、500、30、2 条／1 条都有来源或同页推导；构造的 2026 年 11 月 1／4／8 日三条记录在台上和 deep 明说；`23／25 小时` 留在 deep 的“图上没画的”；`64 个字符名字上限` 在桌面记录卡（`≤64 runes`，来源 `cleanName`）与 deep，不再冒充请求上限。
- **#6 = 2**：第 1 步开关翻到 on、管子出现、命令从 3 变 1 条；第 2 步 direct read 和 other accounts 分相出现；第 3 步 since 括号、2 条、day 括号、1 条、status 分相；第 4 步同一个记录槽先显示条目摘要、再变成 JSONL、再换成 Markdown，字段规则随后出现；第 5 步请求、读页、回行、日志、通知分相。
- **#7 = 2**：问题依次是：门是什么 → 它不保护什么 → 读哪些 → 出来什么样子 → 留下什么记录；末步收回第 9、16、26 章。
- **#8 = 2**：caption 和台上文字只讲机制与数字；分页写成「每页从数据库读 500 条」，不再用会被读成「每次请求读 500 条」的说法；没有口号、钩子或金句。
- **#9 = 2**：第 5 步的 `Not on the stage` 明说 64 KiB 请求上限、64 个字符名字上限、2 秒关机等待、launchd 脚本和 90 天清理不画；第 3 步另有 `Not on the stage` 说 23／25 小时不画；第 2 步明说开关不是安全边界。
- **#10 = 2**：`history_cli.go`、`history_access_controller.go`、`historyapi/server.go`、`row.go`、`render.go`、`settings/history.go`、`settings.go` 都有 `文件:行号`；公开行为用 `docs/history-access.md`。JSON 的 `demoRow` 序列化带 `id`／`created_at`，与 pinned `row.go:22-35` 一致；`status` 不收范围、无效 op／kind 先拒绝，均按 `history_cli.go:52-75` 与 `server.go:154-160`。
- **#11 = 2**：中文自写，`socket`／`JSONL`／`Markdown`／`selection`／`typed` 等术语保留英文。
- **#12 = 2**：deep 每步有「图上是什么／图上的数／代码里／接下来」。Step 5 的 `On the stage` 只列五个相里真出现的东西（脚本、服务器 500 条一页、记录行、通知、actor 分工、只列做完的记录）；「请求先被拒绝」「侧边栏通知卡与操作按钮」「history:reads 文档与 20／50」已移进 `Not on the stage`，不再冒充图上已有。第 3、5 步都有明确的图外节。
- **#4／#5 unrun**：本模型不能读图；本轮另起独立 general 复审，它读 PNG 也返回 `this model does not support image input`（NO_VISION），因此五步 early／final 的视觉 #4／#5 与视觉 R6 仍无分。
- **Step 4 的 R6**：修正后同一个 `data-record` 槽依次显示条目摘要、JSONL、Markdown，审计比较两相可见文本并确认记录真的换了，不是只改属性；因此 DOM R6 记 2/2。视觉 R6 仍未看。

## Step 5 冷读（2026-12-07，声明范围）

范围：只看 Ch.33 Step 5「EACH ACCEPTED REQUEST IS RECORDED」，英中双语、direct 入口、早相 p0 与末相 p4、桌面 1440 与中文 390 手机；读者假定读过本书前 4 步和前面的章。方法：transcript + 组件源码 + pinned `Voxt/history_access_controller.go`／`historyapi/server.go`；图像由独立 general 复审尝试读取但同样 NO_VISION，故下列为文本冷读，视觉 #4／#5 不认领。

上一版记的 4 个洞已在本步补上：

1. **30 秒的 write 指什么** → 改为「服务器回给命令的每一行最多 30 秒」；舞台 `SERVER: … 30 s per reply line`，deep 的「代码里」指 `newLines` 每写一行设截止（`server.go:251-263`）。不再是写数据库或写审计日志。
2. **`the app log` 没定义** → 删掉「应用日志和读记录是分开的」这一行；只保留有出处的字段描述（`Read` 无专门文字字段，`server.go:62-68`）。**2026-12-15 更正：** 当时写成「记录里没有历史文字」仍过宽，`As` 就是自由文字名字，见「Step 5 复审（2026-12-15）」。
3. **读记录存哪、通知在哪出现** → MDX 双语正文现在写明：读记录是同一个 `voxtnew.db` 里的 `history:reads` 文档（最近 20 次读、50 个见过的名字），第一次见的名字在侧边栏通知中心加一张通知卡（设置图标亮点），点它的操作按钮打开设置 → 隐私（`history_access_controller.go:25-29,157-200`；`internal/notify/notify.go:1-5`；`shell_notices_controller.go:53-64`；`shell_notices.go:100-110`）；deep 同步。
4. **标题只说 export** → 标题改为 `EACH ACCEPTED REQUEST IS RECORDED`／「每次被接受的请求都记录」，caption 保留 export／status 两个 op。

复评结果：文本洞 **0**；#2 回到 2/2，已判十项 **20/20**。三个只存在于源码的事实（拒绝、通知卡表面、读记录存储）现在明确写在 `Not on the stage`，不再算图上洞；Step 5 的视觉 #4／#5 与视觉 R6 仍无分（NO_VISION）。

## Step 5 桌面字号与手机纵向预算（2026-12-07）

- 桌面 1440×900：审计对每个可见 SVG `<text>` 用 `fontSize × getScreenCTM 缩放` 实测，要求 ≥10 CSS px 并写入 `report.json`。本章最低 **10.41 CSS px**（Step 3 的 status JSON，11px 小号），Step 5 英文 **11.43**、中文 **11.99**；不再有 Step 5 的 9.67。deep drawer 内文字实测最低 **11.97 CSS px**。
- 手机 Step 5（直接入口、末相）：把 viewBox 高从 700 收到 **470** 并重排五张卡，实测 SVG 高 **505.7／552.7／615.4**（360／390／430），占视口 **0.632／0.655／0.729**；caption 距 SVG 底 **13.0 px**；SVG 顶到 controls 底 **716.9／763.9／826.6**；文档高 **1040／1087／1126**。英中两语、三宽度 `fails=[]`，最低字号 **11.0 CSS px**。
- 审计新增：全局 `minimum SVG font` 断言、drawer `minDeepFont` 断言、Step 5 手机 `phoneGeometries`（360／390／430 × 英中）以 75% 视口、60 px caption 间距和 1.35× 视口为上限。

## 复审修正（2026-12-07）

1. **Step 2 手机自相矛盾与沙盒限定**：删掉手机 `THE DOCUMENTED DOOR` 里的 `on or off, a log line`／「开着关着，都记一行」；手机和桌面都改为 `each accepted request is logged`／「每次被接受的请求都记录」。caption、手机文本、ARIA 都补 `non-sandboxed`／「非沙盒」。审计新增 `phoneLogging` 与 `sandboxOmitted` 负控。
2. **Step 4 JSON 单一来源与必填字段**：上一版声称同源，实际是 `demoJson` 加两套手写行；本版只有一个 `demoRow`，`demoJson = JSON.stringify(demoRow)`，两种视口的折行都由同一个序列化用 `jsonLines()` 派生，含构造 `id`（`01JCC5Q7ZK3N8V2W4X6Y9A0B1D`）和 `created_at`（`2026-11-08T14:37:00+08:00`）。审计把隐藏 `data-json` 和可见 JSON 行分别 `JSON.parse`，要求 `JSON.stringify` 深相等，并逐个检查五个 always 字段；`missingJsonKey`、`jsonMismatch` 负控通过。
3. **Markdown 状态、投影与换行**：Step 4 改成同一个 `data-record` 槽：条目摘要 → JSONL → Markdown，后两相的可见文本必须不同；审计比较该槽的可见内容，不再只信 `data-format`。把 `same row, same fields` 改为 `same entry; Markdown keeps time, app, text`，并补 `no id, kind or heard in this shape`；caption 改为 `a Markdown entry under its day`。换行文案改成 `an embedded newline gets two spaces`／「文字里的换行会缩进两个空格」，不再说按长度折行。`markdownNever`、`markdownFullFields`、`wrapClaim`、`sameRecord` 负控通过。
4. **范围与日志作用域**：Step 3 的 caption、舞台、ARIA、双语 deep 和本卡 R1 都改成 `export` 要 `--day`／`--since`、`status` 不用；Step 5 的标题、caption、ARIA、双语 deep、章节 hook 和 `docs/plan-voxt.md` 都改成「被接受的 export／status 才记」，无效 op／kind 先拒绝、不写读记录；Step 2 的直读反例保持不变。审计新增 `rangeOvergeneralized`、`unqualifiedTitle` 负控，并静态检查 hook 与双语 deep 不再有旧的未限定说法。
5. **图外数字**：把 `23 or 25 hours` 和 `64` 从 `The numbers on the stage` 移到第 3／5 步的 `Not on the stage`，并区分 64 个字符的客户端名字上限与 64 KiB 请求上限。
6. **负控隔离**：每个负控先用一个通过了对应 `mechanismFail` 的基准状态，断言 `baseStatesClean`，再只改一个缺陷；`phoneLogging`、`sandboxOmitted`、`rangeOvergeneralized`、`markdownFullFields`、`wrapClaim` 等都只留下目标检查的失败，不再被无关缺项带偏。

## 机制与抽屉证据（EVAL §6）

- `.bot/out/history-for-scripts-audit.mjs`：英桌面／中桌面／中文 390 × 五步 × direct／previous（第 1 步只有直开）= **27 组、132 个阶段状态**。逐相断言：
  - Step 1：`data-gate` 相 0 为 off、相 1 起 on；`data-socket` 相 2 起 present；`data-command` 相 0–2 为 exit3、相 3 起 rows；相 3 起有 `reads 1 row`，之前有 `exit 3`。
  - Step 2：`data-direct` 相 2 起 read；`data-other` 相 3 起 blocked；相 2 起有 `not logged`，相 3 起有 `no network port`；`visible door` 只在相 4 出现；全程禁止 `a log line`／`记一行`。
  - Step 3：相 0 没有任何 bracket；相 1 起有 `--since 2026-11-01`；相 2 起有 `2 rows`；相 3 起有 `--day 2026-11-08` 和 `1 row`；`data-status` 只在相 4 为 shown。
  - Step 4：同一个 `data-record` 槽相 0 为条目摘要、相 1 为 JSONL、相 2 起为 Markdown；相 1 的 `data-json` 与可见 JSON 行都能解析且深相等，五个 always 字段齐全；相 1 与相 2 的可见文本不同；相 2 起有投影说明，且禁止 `same fields`；相 3 起有字段规则，相 4 起有 `finished only`。
  - Step 5：`data-log` 相 3 起 written；`data-notice` 相 4 起 sent；分页按语言断言「每页从数据库读」／`entries a page` 且禁止旧「每次读」／`500 at a time`；标题要求 request-scoped 且禁止 export-only；要求 `SERVER`／`服务器` 且禁止 `THE APP`／`2 应用`；30 秒必须挂在 reply line／回复上且禁止 `per write`／`每次写`；另断言全局可见 SVG 文字 ≥10 CSS px、drawer 内文字 ≥10 CSS px，并记录 Step 5 手机 360／390／430 × 英中的 SVG 高、caption 与 controls 位置和文档高。
  - 每相还检查文字不出 SVG 边界、可见文字两两不重叠；`failures=[]`。
- **抽屉矩阵**：五步 × 八种视口（英中 × 1440/430/390/360）= **40 个 drawer 状态**，`aria-expanded=true`、面板存在、焦点进入、`.deep-body` 与页面横溢均 0、桌面 caption ≤3 行、Escape 关闭并把焦点还给按钮；`failures=[]`。
- **负控**：gate 提前 on、socket 提前 present、direct 提前 read、bracket 提前出现、status 提前 shown、log 提前 written、notice 提前 sent、手机 logging 矛盾、JSON 缺 `id`／`created_at`、JSON 两处不等、Markdown 没被选中、Markdown 冒充完整字段、范围过度泛化、沙盒限定缺失、换行措辞过宽、标题未限定、记录没换、中文旧分页说法、英文旧分页说法、export-only 标题、`THE APP` 与 `SERVER` 混用、30 秒挂在裸 `write` 上——**二十二项**都按预期报错；每个基准状态先证明 `baseStatesClean`，再只改一个缺陷。

## 硬门（临时 `ready: true` 树）

- `npx astro build --config .bot/out/astro-d25.mjs` **105 页**。
- `BOOK=voxt ONLY=33 node scripts/transcript.mjs <base>` 5 步，无 caption／clipped／overlap／rule flag。
- `BOOK=voxt node scripts/deep-check.mjs 33` ok（5 sections 对 5 steps）。
- `BASE=… BOOK=voxt ONLY=33 node scripts/zh-check.mjs` all clear。
- `BOOK=voxt ONLY=33 node scripts/readability.mjs` 0 mechanical problem。
- `BOOK=voxt ONLY=33 node scripts/mobile.mjs <base>` 与 `STEP=1..5 LANG=zh` 在 360／390／430 px 均 no layout breaks。
- 最终树 `ready:false`：`ONLY=33` 的 roster 选择器会按设计跳过本章；上面的数字只在临时 `ready:true` 树成立，不能当作最终单元已通过全部硬门的证据。

## Step 5 复审（2026-12-15，Voxt-163）

- **协调复审的四个问题**：① 手机脚本卡写 `export --as …`，而 Step 3 已说 export 必须带 `--day`／`--since`（pinned `history_cli.go` 无范围退出 2），后面却接 `ACCEPTED`；② 例子用新造的 `Dinner at 6.`，没把本章可见的历史原话带进名字；③ `no text field`／`no field for history text` 仍过宽，因为 `As` 本身就是文字字段；④ 评分卡没更新，上一轮还给了未重评的 9/12 与没看图的 24/24。
- **修法**：手机与桌面脚本卡都先给 `export --day …`，再给 `--as "Send the report."`；桌面卡多一行 `history: Send the report.` 指明这句来自历史记录。记录卡显示 `program: zsh` 与 `as: Send the report.`，断言行改为 `no dedicated history-text field`，并保留 `--as is free text (≤64 runes), so words land here`；通知卡标题为 `"Send the report. (zsh) read the history"`。caption 改为 `The log has no dedicated history-text field. A script can write history text into the name it gives with --as.`／「记录里没有专门存原话的字段。脚本可以把原话写进它用 --as 起的名字里。」；aria、deep 中英、MDX 中英与 transcript 同步。
- **源码复核（pin `4c9e486a1d`）**：`Read{At,Op,Count,Program,As}`（`server.go:62-70`）；`cleanName` 去掉控制字符、去掉首尾空白、最多 64 个字符（`server.go:28-29,228-240`）；通知标题用 `readerName`，`As` 与 `Program` 都有时写成 `As (Program)`（`history_access_controller.go:49-57,188-194`）。所以「没有专门存原话的字段、名字可以带原话」与实现一致；旧的「没有历史文字」为错。
- **R1–R6 重评（本轮）**：R1「记录没有专门放原话的字段；脚本把原话写进 `--as` 名字，它就会出现在记录和提醒里。」；R2 **2**（本步仍是「一次读留下一条记录」，名字例外属于同一对象）；R3 **2**（`--as` 在 caption 有一句白话，`program:` 与 `as:` 同屏；`zsh` 在台上就注成 `(ran the command)`／「（跑命令的程序）」，桌面与手机都有，不再只靠 deep）；R4 **2**（英文 8＋13 词、中文 13＋18 字，两句）；R5 **2**（07:00、1 条、500 条一页、30 秒一行、≤64 字符都在同页有含义）；**R6 未重评**（相位 0–4 各 1 秒、停 2.4 秒后循环，机制对象是脚本→服务器→回行→记录→通知，节奏只能目视）。
- **文本冷读（范围：只读本章前 4 步与前面各章）**：①「`Send the report.` 哪来的？」→ 桌面卡先写 `history: Send the report.`，同一句进入命令、记录和通知；手机没有这一行，靠 caption「把原话写进名字」。②「记录里有原话吗？」→ 没有专门字段，但 `as:` 里就是原话，通知标题也是。③「`--as` 是什么？」→ caption「它用 `--as` 起的名字」。④「为什么带 `--day`？」→ Step 3 说 export 必须有范围。⑤「`zsh` 是什么？」→ 台上 `program: zsh (ran the command)`／「程序：zsh（跑命令的程序）」当场说明，手机把 `zsh（程序）` 併进记录行。文本洞 **0**；#4／#5 与 R6 仍未认领。
- **硬门（unready 章，临时 `ONLY` 选择，roster 补丁已还原未提交；dev 4335）**：build **137 页**；`BOOK=voxt ONLY=33` transcript **5 步无 flag**；`STEP=5 readability` **ok、0 问题**；`deep-check 33` **ok（5 steps）**；`zh-check ONLY=33` **all clear**；`ONLY=33` 与 `STEP=5 LANG=zh` mobile **360/390/430 no breaks**。
- **几何与抽屉（`.bot/out/voxt163/geometry.json`，en 1440／zh 390，终相）**：两组 **0 文字交叠、0 出 SVG 边界**；断言到 `history: Send the report.`、`export --day …`、`--as "Send the report."`、`as: Send the report.`、`no dedicated history-text field`、`zsh` 的台上注与通知标题，负断言 `export --as`、`Dinner at 6`、`no field for history text`。探针同时打开 Deep dive 读 `.deep-body`：要求出现 `no dedicated history-text field`／「没有专门给历史文字的字段」，旧句 `no text field`、`holds no history text`、`no history text in the log`／「没有存原话的格」「记录里没有历史文字」全部不得出现；并断言 `server.go:62-70` 在抽屉里是完整的 `<code>`（修好先前吞掉后文的坏代码段）。
- **本条单元仍未完成**：R6／#4／#5 未评、真实儿童冷读与真机未跑；rev2 报告里的「已修完」以本节为准撤回，单元保持未完成，等有图像输入的复审。PNG 已重拍但未目检。

## 来源与边界

- 公开基线 `sglang-omni origin/main@4c9e486a1d`：`Voxt/docs/history-access.md`；`Voxt/history_cli.go:1-8,22-28,43-48,88-111,116-156`；`Voxt/history_access_controller.go:25-29,78-118,130-140,157-200`；`Voxt/internal/historyapi/server.go:18-29,43-49,62-68,98-140,179-219,230-240,251-263`；`Voxt/internal/notify/notify.go:1-5`；`Voxt/shell_notices_controller.go:53-64,193-243`；`Voxt/shell_notices_view_state.go:47-60,107-130`；`Voxt/shell_notices.go:3-7,100-110`；`Voxt/shell_commands_controller.go:305-335`；`row.go:16-19,22-54,56-75`；`render.go:15-70`；`Voxt/internal/settings/history.go:27-45`；`Voxt/internal/settings/settings.go:105-116,407`。
- 构造：`01JCC5Q7ZK3N8V2W4X6Y9A0B1D`、`2026-11-08T14:37:00+08:00`、2026 年 11 月 1／4／8 日三条记录、构造的演示历史文字 `Send the report.`、脚本用 `--as "Send the report."` 直接把这条记录的原话当名字、`zsh` 程序名和 07:00 的运行时刻。真实：默认关的开关、0600 的 `history.sock`、没有网络端口、退出码 0／2／3／4、半开范围、JSONL／Markdown 两种格式、字段的 includes／optional 规则、每页从数据库读 500 条、30 秒写回截止、90 天默认保留、第一次见的名字在侧边栏通知中心加一张通知卡、记录没有专门存原话的字段而 `--as` 名字是自由文字（最多 64 个字符）。
- **隐私边界**：开关只管这条命令和它的 socket；以你账号运行的非沙盒程序可以直接读 `voxtnew.db`，且不记录；别的 macOS 账号和网络都到不了 0600 的 socket。舞台与 deep 都这样写，不把开关说成安全边界。
- **仍未验收**：#4／#5 与视觉 R6（无图像能力复审，NO_VISION）；其余四步的文本洞与视觉分、真实 Voxt、模型、音频和全站回归。
