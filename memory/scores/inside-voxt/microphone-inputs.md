# 第 34 章评分卡 · Which microphone, and what if it goes away（用哪个麦克风，设备没了怎么办）

## 2026-12-17 作者修旧（待协调固定复审）· Voxt-223 Steps 1／3

**Voxt-223 Steps 1／3 修复范围：** Step 1 把顺序卡从 `INPUTS · YOUR ORDER`（含默认输入）改为 `TRY IN THIS ORDER`（`1 USB microphone`、`2 AirPods`、`3 default input (last)`）；chosen 卡在 phase 1 先写 `starting…`，phase 2 第一段声音到达后才写 `started: first audio`，并显示 `200–400 ms · words heard`。删去原先在 phase 2 尚未有第一段声音就写 `started: first audio` 的矛盾；慢启动提示移到脚注（超过 400 ms 浮窗显示提示），去掉同一相位把 200–400 ms 第一段声音和 400 ms 浮窗并排的误读。Step 3 去掉「快的蓝牙输入」和未解释的 `IOProc`、`streams off`；舞台改为两张卡：没有保持时画 `100 ms voice → 500 ms zeros → speech`（隔 5 或 15 秒再录），有保持时定义 `hold = input stays on, sound off`，逐相出现保持条、`dictation asks 20 s · demo draws 15 s`、`device running · no audio read · mic not in use`、保持期内录音 `voice from start → speech, no zeros`，以及 `44.1 kHz (44,100 samples/s)` 的白话解释和保持结束条件（时间到、输入出错、睡眠、helper 退出）；保持结束时保持条变灰并写 `hold ended`。caption 改为两句且去掉「快的」与「安静」措辞。双语 deep／MDX／ARIA／transcript 同步。Steps 1／3 手机也改 W=380、dense 12 字号、H=290／310 的紧凑布局，LoopProgress 移到右上，桌面 Step 3 改 H=330。Step 2／4 未改。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 日期 |
|---|---:|---|---:|---:|---|
| 1 | 自检 12（待独立冷读） | helper 按你排的顺序试麦克风，再试系统默认；第一段声音到达后，才开始听见说话。 | 自检 24（#4／#5 unrun） | 自检 0 / 0 | 2026-12-17 |
| 2 | 自检 12 | 录音时输入开着、麦克风灯亮；停下只关输入，引擎留着准备，下次录音直接复用它。 | 自检 24 | 0 / 0 | 2026-12-17 |
| 3 | 自检 12（待独立冷读） | 停下时可以保持一个 44.1 kHz 以上的蓝牙输入，开着但关掉声音；保持期内再录，开头不会有 500 毫秒的零。 | 自检 24（#4／#5 unrun） | 自检 0 / 0 | 2026-12-17 |
| 4 | 自检 12 | 同一段录音的 silentEngines 从 0 到 1、2、3：1 在 USB 重建，2 换默认输入，3 结束；另一段录音的 USB 消失后先试下一个，再试默认，都起不来就以 deviceLost 结束。 | 自检 24 | 0 / 0 | 2026-12-17 |

- **Step 1 证据：** audit 逐相断言 `data-chosen` 与 `data-first-audio`（`''`／`wait` → `usb`／`wait` → `usb`／`in`）、chosen 卡与 ✓ 只在 phase 1 起出现、第一段声音圆点与 `200–400 ms · words heard` 只在 phase 2 起出现、`starting…` 只在 phase 1、`started: first audio` 只在 phase 2 起、顺序卡三项与两句脚注；负控 `step1 phase1 early started text before first audio`、`step1 phase1 chosen metadata dropped` 均检出。
- **Step 3 证据：** audit 逐相断言 `data-zeros` 0→phase 1 起为 yes、`data-hold` off/off/on/on/off、`data-hold-ended` no/no/no/no/yes、保持条 off/off/on/on/ended、without-hold 条 phase 1 起出现、next recording 条 phase 3 起出现、各文字只在对应相；负控 `step3 phase2 hold metadata off`、`step3 phase2 hold status text removed`、`step3 phase2 zeros mark off` 均检出；同时拒绝舞台与 ARIA 中的 `IOProc`、`fast Bluetooth`、`快的蓝牙`、`streams off`。
- **定向审计（`.bot/out/microphone-inputs-audit.mjs` → `.bot/out/microphone-inputs-audit/report.json`）：** **56 entries、288 states、27,852 real assertions、48 shots、17 个负控全部检出、0 failures**。覆盖 Steps 1–4 × direct（8 个视口配置）、previous（4 个配置 × Steps 2–4）、reduced motion（3 个配置 × 4 步）；逐相检查 SVG 文字边界、重叠、卡片包含、页面横向滚动、caption 文本与裁切、手机 controls ≤844、最小可见字 ≥10 CSS px。最低可见字 **10.194 CSS px**（360 px 英文 Step 1 副标题），手机 controls 最大底边 **835.78 ≤844**；PNG 48 张已保存但未由本模型或人眼查看。
- **硬门（dev 4377，`BOOK=voxt ONLY=34`，临时 `ready: true` 取证后恢复 `false`）：** `npm run build` **139 页**；`BOOK=voxt ONLY=34 npm run transcript` 4 steps 0 flag，双跑同 SHA-256 `d8e2b8000e6c4ea50c42603c0822bafc8c646b6d5bc489e4716c19bdc3a43299`；`readability` 4 步 0 mechanical；`deep-check 34` ok（4 steps）；`zh-check` all clear；英中本章 360／390／430 px mobile 与中文 Steps 1／3 逐步三宽 mobile 均 no layout breaks；`git diff --check` 干净。
- **边界与待办：** 自检分数按 transcript＋DOM＋audit 复核，不是独立冷读；本模型不能读 PNG，视觉 #4／#5 与视觉 R6 未跑；真实儿童冷读、真实 Voxt、真实麦克风／蓝牙设备／拔插未运行。Voxt-223 Steps 1／3 待协调固定复审，不宣称整章通过；Voxt-223 的 Steps 2／4 已由协调关闭，不回改。下一单元按 direction 为 **Voxt-239**。

## 2026-12-17 协调固定复审 `ddeaf2c70b` · Voxt-223 Steps 2／4

**Steps 2／4 与 Step 1→2→3、Step 3→4→5 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Voxt-223 的 Steps 2／4 范围关闭。** Step 2 的录音／停止状态与 Step 4 两条独立 watchdog／deviceLost 记录均闭合；不扩 Steps 1／3、后续提交或全章。

- 协调复跑 **30 entries、180 states、20,236 checks、24 shots、12/12 negative controls caught、failureCount:0**；最低可见字 **10.194 CSS px**，手机 controls 最大底边 **817.19 px**。固定 build **139 页**，scoped `git diff --check` 通过。
- 上方作者段的「Voxt-223 保持开放，待协调固定复审」由本节按已审范围更新；Steps 1／3 不在关闭范围。真实儿童冷读、真实 Voxt／麦克风／蓝牙设备／拔插与辅助技术验证未运行。证据 `state/coord-1217-1010-review/fixed-review.md`。

## 2026-12-17 作者修旧（待协调固定复审）· Voxt-223

**Voxt-223 修复范围：** Step 2 区分录音中与停下后的输入状态：录音时卡片写 `RECORDING`／`engine is recording`、`input open · mic light on`，停下后才写 `AFTER A STOP`／`engine stopped and prepared`、`input closed · mic light off`。Step 4 改为两段独立的构造录音：Run A 的同一段录音走 `silentEngines` 0→1→2→3（`USB · recording` → `USB · rebuild #1` → `default · rebuild #2` → `— · end`），每 1.2 秒没声音看门狗加一，收到声音归零，第三次结束任务并按有没有收到过声音给 `device_unavailable` 或 `noCallback`；Run B 是另一段已在 USB 上收到声音的录音，USB 消失后依次走 `USB gone → next in list（AirPods，没起来）→ default（没起来）→ end: deviceLost`，不混入 Run A 的没声音计数。舞台去掉原来只高亮的三张结果卡，改成有持续字段和累积链的同一记录；双语 deep／MDX／ARIA／caption／transcript 同步，手机改为 W=380、H=262（Step 2）与 H=292（Step 4）的紧凑布局。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 日期 |
|---|---:|---|---:|---:|---|
| 1 | 自检 12（见上方 2026-12-17 Steps 1／3 段） | helper 按你排的顺序试麦克风，再试系统默认；第一段声音到达后，才开始听见说话。 | 自检 24（#4／#5 unrun） | 自检 0 / 0 | 2026-12-17 |
| 2 | 自检 12 | 录音时输入开着、麦克风灯亮；停下只关输入，引擎留着准备，下次录音直接复用它。 | 自检 24 | 0 / 0 | 2026-12-17 |
| 3 | 自检 12（见上方 2026-12-17 Steps 1／3 段） | 停下时可以保持一个 44.1 kHz 以上的蓝牙输入，开着但关掉声音；保持期内再录，开头不会有 500 毫秒的零。 | 自检 24（#4／#5 unrun） | 自检 0 / 0 | 2026-12-17 |
| 4 | 自检 12 | 同一段录音的 silentEngines 从 0 到 1、2、3：1 在 USB 重建，2 换默认输入，3 结束；另一段录音的 USB 消失后先试下一个，再试默认，都起不来就以 deviceLost 结束。 | 自检 24 | 0 / 0 | 2026-12-17 |

- **事实来源（pin `sglang-omni origin/main@4c9e486a1d`）：** `Voxt/docs/helper-protocol.md` §capture.start；`Voxt/helper/Sources/VoxtNewHelperKit/CaptureSource.swift:94-99`（`restartOrder`）、`:151-178`（`NoAudioEscalation.silentEngine`／`engineHeard`）；`Voxt/helper/Tests/VoxtNewHelperKitTests/NoAudioEscalationTests.swift:10-28`；`Voxt/helper/Sources/VoxtNewHelper/Capture.swift:586-591`（`.end` 结束任务）、`:597-622`（重启循环、none starting 且 `gone` 时 `deviceLost`）。设备名 USB／AirPods 和 Run B 的“已经收到声音”是构造例，MDX 与双语 deep 已标明；1.2 秒、三次计数、默认输入切换和 `deviceLost` 是真实行为。
- **Step 2 证据：** audit 逐相断言 phase 0 的 `data-engine=new`、`data-mic-light=on` 且文本含 `RECORDING`／`engine is recording`／`input open · mic light on`、不含停下后的三行；phase 1–3 为 `ready`／`off`、含停下后的三行且不含录音中的三行；280 ms、370–450 ms 与配置变化说明保留。
- **Step 4 证据：** audit 逐相断言 Run A `silentEngines` 字段 0→1→2→3、输入 USB／USB／default／end、结果 recording／rebuild1／rebuild2／end，累积链盒 a-0…a-3 逐相出现且仅当前盒高亮；Run B 在 phase 4 前只显示独立占位，之后 `lostStage` 0→3 的 device／try／result 字段与 b-0…b-3 链依次出现，终相保留两段完整因果链与 `device_unavailable`／`noCallback`／`deviceLost`；A 在 B 开始后保持终态且不再高亮。
- **可见文字与隐藏字段复审 follow-up 2／3：** 字段提取先过 `shown(el)`，隐藏的桌面 `<text>` 或手机 `<tspan>` 字段不再被当作可见字段；`verify()` 逐相逐字段比较本地化 `.text`，逐个 `data-box` 比较精确两行标签，不再用全 SVG 子串匹配终相链。负控改为真实 DOM 改动后重跑 `EXTRACT`（Run A count→2 而 `data-a-silent` 保持 3、Run A input→USB 而 `data-a-input` 保持 end、Run B default 盒→WRONG），并新增桌面与手机 `<tspan>` 的 `display:none` 隐藏字段负控（要求 `EXTRACT` 返回 null）；共 12 个负控全部检出；组件无需改动。
- **复审 follow-up（EVAL §92／126）：** 从双语 deep 的「图上是什么／On the stage」删去 Run B 已收到声音的括号；该事实仅保留在「代码里／In code」的说明中，不再冒充舞台可见内容。审计把固定加 20 的合成计数改为真实断言计数（`ok()` 内累计），并加入逐相双语 caption 文本相等断言；重新生成 transcript 后文件无文字差异（该括号位于 deep，不在 transcript 的 MDX prose）。
- **手机与布局：** 新 Steps 2／4 手机用 W=380；dense 字 12 用户单位（最小渲染 CSS px **10.194**，在 360 px 英文副标题），可见字全部 ≥10 CSS px；手机 controls 底边最大 **817.19 ≤844**；无文字重叠、无 SVG 出界、无卡片／盒外溢，页面无横向滚动。修正了旧手机布局里同一坐标叠放两张卡、条形标签重叠和 controls 超出 844 的问题；Steps 1／3 未改。
- **定向审计（`.bot/out/microphone-inputs-audit.mjs` → `.bot/out/microphone-inputs-audit/report.json`）：** **20,236 real assertions（`verify()` 内每个 `ok()` 实际计数，含 12 个负控）、180 states、0 failures**。30 个入口（16 个 direct：en／zh × desktop 1440×900、phone 360／390／430；8 个前步入口：en／zh desktop、zh 390、en 360；6 个 reduced-motion：en／zh desktop、zh 390；每个入口采全相位 4／8 相），包含前步 `ArrowRight`、reduced motion、own-card 与 own-box 包含检查、逐相双语 caption 文本相等（`captionText === CAPTIONS[step][lang]`）与裁切、页面横向溢出、手机 controls ≤844；逐相断言每个 A/B 字段的 key 与本地化可见 `.text`、每个 `data-box` 的精确两行标签（不靠全 SVG 子串）与终相 reason 行精确相等；12 个负控全部检出（含 DOM 改动后重跑 EXTRACT：Run A count 2 而 data-a-silent 仍 3、Run A input USB 而 data-a-input 仍 end、Run B default 盒改 WRONG；桌面与手机 `<tspan>` 隐藏字段 `display:none` 要求 EXTRACT 返回 null；及 Step 2 录音相写 `input closed` 与 `mic light off`、metadata 错误计数／device、缺 B 链盒、丢 A 盒标签、文字越盒）。保存 24 张代表相位 PNG 并记录截前截后 `data-animation-phase` 与 `step` 一致（`.bot/out/microphone-inputs-audit/`）；`tesseract` OCR 复核 en-desktop s2 p0/p3、s4 p0/p3/p4/p7 与 en-phone 360 s2 p0、s4 p7 的可见文字。多数入口是 direct＋previous＋reduced 两语三宽；PNG 未由人眼或本模型查看，不声称视觉通过。
- **硬门（dev 4377，`BOOK=voxt ONLY=34`，临时 `ready: true` 取证后恢复 `false`）：** `npm run build` **139 页**；transcript **4 steps** 0 flag；`readability` 4 步 0 mechanical problem；`deep-check 34` ok（4 steps）；`zh-check` all clear；英中本章 360／390／430 px mobile 均 no layout breaks；中文 Steps 2／4 逐步三宽 mobile 均 no layout breaks；`git diff --check` 干净；dev server 已关闭。transcript 索引不含本章（保持 `ready: false`）。
- **边界与待办：** 自检分数按 transcript＋DOM＋audit 复核，不是独立冷读；真实儿童冷读、真实 Voxt、真实麦克风／蓝牙设备／拔插验证未运行。Voxt-223 保持开放，待协调固定复审；按表序下一合格 P1 为 **Voxt-224**。
