# 第 2 章评分卡 · Hotkeys and permissions

## 2026-12-17 协调固定复审 `85dfe75f28` · Voxt-225 Step 4

**Step 4 与 Step 3→4→5 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Voxt-225 关闭。** 同一段录音和上一结果卡贯穿特殊键路由：Return 按 FinishID、trigger 与 finish 开关决定停止或不动；PasteLast 在 Idle 粘贴，在 Recording 且允许 Return 结束时停止。Strict-shortcut 对照仍归 Voxt-202，不在本项重复，也不扩其他步、后续提交或全章。

- 固定 build **139 页**；transcript 双跑同 SHA-256 `cadb37620f8972109d3d074ab5f4feb0da50a66ef6b90feb93327b5d6e9dcf61`，目标 readability／deep／zh／英中三宽 mobile 通过。协调审计 **14 entries、50 states、3,397 checks、0 failures、17 screenshots、8 个 deep views、5/5 negative controls caught**，代表实图已目检。
- 同提交的 Step 2 手机紧凑卡片只算顺带未审布局跟进；**Voxt-211 独立保持开放**，不因本 verdict 关闭。独立只读子代理因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实 Voxt／辅助功能权限／模型／session 与辅助技术验证未运行。证据 `state/coord-1217-1240-review/fixed-review.md`。

> 2026-12-17 更新：本章在 2026-11-30（Voxt-18）从 3 步扩到 6 步；Voxt-202 在第 2 步后新增第 3 步；Voxt-225 在第 3 步后新增第 4 步，现为 8 步。旧表与下方历史章节的步号对应：旧第 2 步 = 当前第 5 步（Accessibility），旧第 3 步 = 当前第 7 步（Microphone）；旧第 4 步（Input Monitoring）现为第 6 步，旧第 5 步（另外三扇权限门）现为第 8 步。当前 Steps 1／5／7 沿用 2026-11-24 独立冷读分数；Steps 2／3／4／6／8 待协调固定复审，不在复审前记为分数。


| 步 | 题材 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---|---:|---|---:|---:|---|---|
| 1 | 按键变成消息并开始听写 | 12 | 我按一下右边的 Option，辅助程序认出后告诉主程序「按键了」，主程序开始听写，然后请辅助程序采集麦克风的声音。 | 24 | 0 | — | 2026-11-24 |
| 2 | 一个键，四种 session 状态 | —（待复审） | 同一个听写键看 session 在哪个状态：空闲就开一个，录音中停下，忙时先等，答案还在到就再开一个；取消键在非空闲时放弃整个 session。 | —（待复审） | — | 作者自评已撤回；手机表改为紧凑卡片修旧溢出与重叠，待复审 | 2026-12-17 |
| 3 | Strict 快捷键关／开：同一段录音的 hotkey 路径和落字结果 | —（待复审） | 同一段录音，Strict 快捷键关着时另一个听写键也能让它停下；开着时这个键什么都不做，只有发起录音那个功能的绑定能停；两种情况最后都把同一个 Transcribe 结果放到光标。 | —（待复审） | — | 作者自评已撤回；复审指出的三处阻塞已在 14:30 修正，待协调复审；真实儿童冷读未跑 | 2026-12-16 |
| 4 | 普通表之前先查的两个特殊键（Return 结束与粘贴上一条） | 12 | 同一段录音里，Return 只在开着 Return 结束时停止；粘贴上一条在空闲时粘贴上一张结果卡，或者在录音且开着 Return 结束时停止。 | 24 | 0 | 协调固定 `85dfe75f28`：Step 4 与相邻接缝 scoped GO，0 内容洞、0 最终显示洞；真实儿童冷读未跑 | 2026-12-17 |
| 5 | 辅助功能决定按键路线能否开始（旧第 2 步） | 12 | 同样按右 Option，没开 Accessibility 时 helper 看不见按键，Go app 不动；开了以后 helper 看见按键、发出一条消息，Go app 开始听写。 | 24 | 0 | — | 2026-11-24 |
| 6 | 建好监听，不等于装好（旧第 4 步） | —（待复审） | macOS 可能建好监听却滤掉普通按键；helper 要读回系统实际放行的事件，申请的都在才算装好。 | —（待复审） | — | 作者自评已撤回；2026-11-30 新增时只跑机械门与 DOM 审计 | 2026-12-16 |
| 7 | 麦克风权限决定声音能否进入（旧第 3 步） | 12 | 麦克风权限只管声音，不管按键；没权限就录不了，有权限也还要麦克风能收音才行。 | 24 | 0 | — | 2026-11-24 |
| 8 | 另外三扇权限门（旧第 5 步） | —（待复审） | Mac 另有三项权限：语音识别、屏幕录制和系统声音，只在对应功能用到时才向系统申请。 | —（待复审） | — | 作者自评已撤回；2026-11-30 新增时只跑机械门与 DOM 审计 | 2026-12-16 |

**当前平均：Steps 1／5／7 有独立冷读 24.00；Steps 2／3／4／6／8 评分待协调固定复审。8/8 个步骤文本易读机械检查 0 问题。**

## 2026-12-17 · Voxt-225（Step 4 特殊键路由对照；Step 2 手机卡片布局）

**范围：** 修 Voxt-225（P1 · helper-permissions-hotkeys 特殊 hotkey 路由未上演）。只在 Inside Voxt 第 2 章 `helper-permissions-hotkeys` 的 Step 3 后新增 **Step 4「先查两个特殊键，再查普通表」**，原 Steps 4–7 顺延为 Steps 5–8；同步组件、双语 deep、MDX、transcript（8 步）、`transcript/README.md` 与本评分卡。未改其他步机制、其他章、其他书或 `.bot/memory/`。Voxt-225 待协调固定复审，不自行销项。

**新增 Step 4 机制：** 沿用第 3 步同一段构造的 Transcribe 录音（`RECORDING · mic on`）和同一张结果卡 `AT CURSOR: “See you at noon.”`，四相逐行出四行对照：① `finish · trigger`，`Recording` + `finish=true` → `route: stop`，录音结束、结果卡到光标；② 同一键 + `finish=false` → `route: none`，什么都不做、仍在录音、没有结果卡；③ `paste-last · trigger`，`Idle`（`finish —` / `not checked here`）→ `route: paste`，粘贴上一张结果卡；④ `paste-last · trigger`，`Recording` + `finish=true` → `route: stop`。蓝＝停止或粘贴并得到结果卡，红＝无动作，图例随同色对象出现（红图例 phase≥1）；最新一行用中性深色 `--fg` 边框（不再复用蓝/红，phase 1 的 `route: none` 行边框为 `rgb(28, 27, 25)`，不与红路由文字或蓝图例冲突）。caption：`Return and Paste last stop a recording only when Return finishing is on. Paste last pastes the saved result when idle.`／「Return 和粘贴上一条只在开启 Return 结束时停止录音。粘贴上一条在空闲时粘贴已保存的结果。」；ARIA 逐步跟随四行、颜色与 finish 条件。desktop 表头 KEY／SESSION／FINISH／ROUTE／RESULT，手机四行压缩卡片（W=340、H=348；三行：键+状态／finish+路由／结果；`SPECIAL KEYS` 标题与右上 LoopProgress；紧凑图例 `stop/paste → result`／`none → still recording`），`controlsBottom` 最大 **840.84**（en 430）≤844。

**源码依据（公开基线 `sglang-omni@52aab78e`，另以 `42b5b8cc` 作独立源码交叉核对，对照当前 `origin/main@46d06d76`）：** `Voxt/internal/hotkey/route.go:84-89` 先查 `FinishID`（Recording + trigger + finish → Stop），`:90-95` 再查 cancel，`:100-112` 最后查 `PasteLast`（非 trigger 空；Idle → Paste；Recording + finish → Stop）；`Voxt/session_hotkeys.go:149-154,230-236`（当前 `Voxt/app/session_hotkeys.go:158-163,276-282`）说明 `finish` 来自 `returnFinishes()`（录音中、非笔记、设置开启），且 PasteLast 还要求自己的组合键是 Return；`Voxt/internal/hotkey/hotkey.go:437-457` 只在启用且未被覆盖时把 Return 绑给 `FinishID`；`features.go:25-34`、基线 `settings.go:385` 默认开启（`42b5b8cc` 的单独核对对应 `settings.go:383`）。测试：`hotkey_test.go:433,438-439,450-475,516-523,583-601`（当前 `641-655`）。deep 的公式与符号表、图上数代入、推导未画（finish 在 Idle/Busy 返回 none；cancel 在非 Idle 取消；paste-last 非 trigger 与 Recording+finish=false 返回 none；Strict 不改这四行）、Next 指向 Step 5（Accessibility）全部同步；一句话写全顺序 `FinishID → cancel → PasteLast → 普通听写表`，公式按 LHS/RHS 语义拆行并用 `F{=}`，八组 deep drawer（en／zh × 桌面 + 360／390／430）实测 `.katex-display` scrollWidth==clientWidth（312／342／382／441）、可见 `.katex-html` 子节点左右越界 0、`.deep-body`／document／table 横溢 0。

**Step 2 手机布局附带修旧：** 手机 Step 2 原三列表格在英文下有文字出右边界（`keys pass through` 等）且文字压过多列框；改为四张紧凑卡片（W=300、H=544 不变，每卡状态+详情、听写键／取消键两格动作+原因），中文标题与文本不变；`ONLY=2 mobile` 英中三宽 0 failures。手机纵向 controls 底边与本章其余旧步骤（Steps 1／5／6／7）的既存行为相同，未在本项扩大整改。

**定向审计（`.bot/out/voxt225-audit.mjs` → `.bot/out/voxt225-audit/report.json`）：** **14 entries、50 states、3397 checks、0 failures**：Step 4 全相位 0–3 逐相断言（en／zh × 桌面 1440／390／360／430 × direct／previous，另 2 组 reduced-motion 终相），检查标题、两副标题、表头、每相出现／未出现的行、finish/route/结果计数、蓝红语义（`--accent`／`--eos` 实际 `fill`）、每相每条行矩形真实 `stroke`（最新行 `--fg`、旧行 `--line`，禁止复用蓝/红）、图例、脚注、ARIA、caption、无文字重叠／出 SVG／页面横溢、文字在卡片矩形内、最小可见字 **11.000 CSS px**、手机 controls 底边 ≤**840.84**；8 个 deep drawer（en／zh 桌面 + en／zh × 360／390／430）开合、焦点进入与回按钮、document／`.deep-body`／`.katex-display`（scrollWidth 与可见 `.katex-html` 子节点边界）／table 横溢均 0；Step 2 手机六视图几何／文本／字号检查；5 个真实 DOM 负控（`route: none` 改 `route: stop`、`finish=false` 改 `true`、复制标题重叠、删红图例、最新行边框改 `--accent`）全部检出。17 张代表 PNG（4 相位 + 桌面/手机终相 + 8 deep + 2 Step 2）存 `.bot/out/voxt225-audit/`，PNG 未由人眼或本模型检视。

**硬门：** `npm run build` **139 页**；`BOOK=voxt ONLY=2 transcript` 双跑同 SHA-256 `cadb37620f8972109d3d074ab5f4feb0da50a66ef6b90feb93327b5d6e9dcf61`（**8 steps、0 flags**）；`readability` 8 步 **0 mechanical problems**；`deep-check 2` ok（8 steps）；`zh-check` all clear；英中本章 `ONLY=2 mobile`（WAIT=4500 与默认 WAIT）与 `ONLY=2 STEP=4 LANG=zh mobile` 360／390／430 均 **no layout breaks**；`voxt-coverage` 通过（6 shown／92 named only／48 omitted）；`git diff --check` 通过；dev 4377 轮末关闭。跨章回指同步：`voxt-meeting-capture-modes` 中英 deep 的麦克风权限引用改为 **Ch. 2 Step 7／第 2 章第 7 步**（原 Step 6／第 6 步是 Input Monitoring），组件 Input Monitoring 注释改为 Step 6。

**边界与下一步：** 自检分数与审计按 transcript＋DOM 复核，非独立冷读；PNG 未目检、真实儿童／真人冷读、真实 Voxt／模型／GPU／辅助技术未运行。Voxt-225 保持开放待协调固定复审；按 direction 下一单元为 **Voxt-226**（language-model-connection Step 7 多字段 relax 对照），P2 不抢占 P1。

## 2026-12-16 14:30 复审修正 · Voxt-202（Strict 按功能过滤、标签归位、手机纵向预算）

**范围：** 按复审三项修改 `helper-permissions-hotkeys` Step 3：舞台／ARIA／caption 文案与手机布局、双语 deep、MDX 当前源码注记、transcript、本卡与 progress；不改旧复审计署、其他步骤内容或其他书。Voxt-202 保持开放待协调复审。前一轮 13:54 的记录保留在下方，本节覆盖其 Stage 3 文案与自评分。

- **阻塞 1（Strict 路由说错绑定）：** 旧舞台把 `rewrite/0` 的规则行写成 `transcribe/0 · ...`，并写 `only the key that started it stops`。现统一按 pinned `route.go:122-134` 的功能级过滤：
  - 左 OFF：`Rewrite key · rewrite/0` → `route: stop`，规则行 `other feature · any dictation key stops`。
  - 右 ON：同一 `Rewrite key · rewrite/0` → `route: none`，规则行 `other feature · does nothing; no stop`；再按 `Transcribe key · transcribe/0` → `route: stop`，规则行 `starting feature · only its bindings stop`。
  - caption、ARIA、双语 deep 全部改为「starts feature 的绑定」而非唯一按键；deep 加入同功能另一绑定反例：`Route(transcribe/1, Recording, "", transcribe, F) = stop`（推导、未画出），对应 `TestRouteStrict` 的 `transcribe/1`（固定 `hotkey_test.go:477-535`，尤其 495-501 行；当前 `hotkey_test.go:501-559`）。舞台规则行不再声称只有起始那一个键能停。
  - 源码注记：对照当前 `origin/main@46d06d76`，Strict 行为不变，过滤器在 `Voxt/internal/hotkey/route.go:133-136`，session 文件移到 `Voxt/app/session_hotkeys.go:47-61` 与 `Voxt/app/session_e2e_rewrite_test.go:67-107`；MDX 中英出处段与 deep 源码段同步记录。
- **阻塞 2（桌面标签越出矩形）：** Step 3 桌面面板改为 panel y=70、h=208；两个事件框 54 px 高（y=60..114、118..172），标签／键与路由／规则基线 77／95／109 与 135／153／167，结果框 176..198；窗口文案不越框。审计新增「每个被矩形包含中心的 `<text>` 必须完全落在其最小包含矩形内（容差 0.5 px）」检查，桌面与手机全步通过（旧版标签底边超出框 4 px、首条还进入下一框 1.2 px）。
- **阻塞 3（手机纵向预算）：** Step 3 手机改为独立紧凑布局：viewBox **340×275**（W/H 仅 step 3 手机使用），一条共享状态条（`Transcribe · RECORDING · mic on` → `OFF ended · ON still recording` → `Transcribe · recording ended`），上下两面板；每事件两行（键+路由 / 规则），结果框仍在，桌面 PRESS 行省略并在 deep 标明，两条脚注合成一条。固定 11 相位的同一机制、同一结果和 reduced-motion 终态保留。12 组矩阵（en／zh × 360／390／430 × direct／previous，reduced motion）：viewBox 340×275；`svgW` 322.8／352.8／392.8；`svgH` en 280.5／303.7／319.9、zh 303.5／315.7／350.1；所有 12 行 `captionTop=562.6`、`captionBottom=684.4`、`controlsBottom=760.8`、`documentHeight=844`（≤844），19 个可见机制文本全部齐（缺失 0）。EVAL 第 167 行纵向预算在此步通过。
- **审计（`.bot/out/voxt202-hotkeys-audit.mjs`、`.bot/out/voxt202-hotkeys-audit/report.json`）：** **42 entries（7 步 × 3 视图 × 2 入口）＋12 phone vertical rows、0 failures**；新增 `rectOverflow`（全部步 0）、手机纵向矩阵（caption/controls/document 界限与机制文本齐全）、静态文案检查（transcript 必有 `Rewrite key · rewrite/0`、`other feature · any dictation key stops`、`starting feature · only its bindings stop`，不得再有旧 `only the key that started it stops` 或 `transcribe/0 · key does nothing`；双语 deep 必有 `transcribe/1`、`origin/main@46d06d76`、`Voxt/app/session_hotkeys.go`、`Voxt/app/session_e2e_rewrite_test.go`）。最小可见字：Step 3 桌面 **14.064 / 14.806 CSS px**、手机 360 **10.44**、390 **11.41**、430 **12.71** CSS px；全章 42 行最小字 **11.415 CSS px**（≥10）。
- **deep drawer：** Step 3 在 en／zh-desktop 与 en／zh-360／390／430 打开后焦点进入、`aria-expanded=true`、document 与 `.deep-body` 横溢 ≤1 px、无表格越界。
- **VLM 读图（非人眼）：** 本模型无图像输入；`qwen2.5vl:7b` 读 `.bot/out/voxt202-fix1-shots/{en-s3-final,zh-s3-final,zh-390-s3-final,en-360-s3-final}.png`，四次未报文字重叠／裁切／出框（非人类冷读）。
- **硬门（dev 4361，BOOK=voxt ONLY=2）：** build **138 页**；transcript 连跑两次同 md5 `57995790987d8291bfb61fb183226846`、7 steps 0 flag；全章 7 步 `readability` 0 mechanical problems；`deep-check 2` ok（7 steps）；`zh-check` all clear；英中本章 `mobile` 三宽与 Step 3 中文 `LANG=zh mobile` 三宽 no layout breaks；`git diff --check` 干净。
- **边界：** 真实儿童／真人冷读、真实 Voxt／辅助功能、真实模型／GPU 未跑；PNG 未目检。Voxt-202 待协调固定复审；同章余 P2 Voxt-230 与 Voxt-225；下一 P1 为 Voxt-203。证据见 `.bot/out/report.md`。

## 第 1 步冷读与检查

- 初次独立冷读为易读 **9 / 12**、原项 **15 / 20**、**8 洞**：JSON 字段没有白话意思，声音时机和手机首屏结果不清。第一次修订后为 **11 / 12**、**18 / 20**、**5 洞**，还剩 JSON 的名字与值、`/0`、`trigger`、手机 Option 键名和下一步导航问题。
- 最终把三个字段写成 `名字=值` 并配中文意思，补出 `/0` 从 0 编号、`trigger` 表示按一下已发生；手机写出 `Right ⌥ Option`，首屏能看到完整路线。权限明确设为本步已通过，不再指向不存在的下一页。最终独立冷读为易读 **12 / 12**、原项 **20 / 20**、**0 洞**，R1–R6 均为 2。主线程核对原 #10、#12 各 **2 / 2**，合计 **24 / 24**。
- 主图限定默认右 Option、一次点击和空闲状态。Swift helper 把按键变成一条 JSON 通知，Go app 路由为开始 Transcribe；开始后才请 helper 采集麦克风。权限检查、备用快捷键和其他按键状态不在本步范围内。
- 源码基线为 `sglang-omni@52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84`。默认快捷键见 `Voxt/internal/settings/settings.go:357,379`；helper 发送见 `Voxt/helper/Sources/VoxtNewHelper/Hotkey.swift:240-250,269-274`；协议见 `Voxt/docs/helper-protocol.md:9-24,88-97`；Go 路由见 `Voxt/internal/hotkey/route.go:114-121`；开始后的采集见 `Voxt/internal/session/run.go:192-202` 和 `Voxt/internal/session/helperio.go:20-35`。
- 深入讲解具备一句话、图上内容、公式与符号来源、代入数量、消息补充、接下来和源码出处；中英顶部、底部截图均已打开核对。
- 最终 `build`、本章 `transcript`、本步 `readability`、中文手机字号硬门、Voxt 三种宽度手机布局、`deep-check 02`、本章 `zh-check` 和 `git diff --check` 均通过。中英桌面、390 px 中文手机及深入讲解截图均已打开检查；本地目标页返回 HTTP 200。
- 未运行 Voxt 产品测试；行为依据公开源码与测试代码核对，网页硬门检查的是教程成品。独立冷读为模拟读者，未做真人儿童试读。

## 第 2 步冷读与检查

- 首次独立冷读为易读 **9 / 12**、**5 洞**，指出章名比喻和「其他权限／监听失败」带出的岔路。章名改为直述，删去这些前向词，写清两幅图的相同输入和初始空闲状态后，新冷读者按完整 R1–R6 定义复读为 **12 / 12**、**0 洞**，R1–R6 均为 2。物理按键位置和系统设置点击路径不属于本步机制，没有扩成操作教程。
- 中间复读指出中文脚注主语不顺，已改成两行白话。最终独立冷读的 #2–#8、#11 合计 **15 / 16**：其余各项 2 分，#11 因「没允许／未允许／已允许」略显翻译腔得 1 分；主线程核对 #1、#9、#10、#12 各 **2 / 2**，总计 **23 / 24**。已达到原分不低于 20 的完成线，保留这条措辞欠自然记录，不再为小改重跑整轮。
- 两幅同布局图只改变 Accessibility：OFF 时 helper 看不见按键，0 条消息，Go app 仍空闲；ON 且接收成功时为 1 条消息，Go app 开始。红色只表示阻断，蓝色只表示消息接通；0／1 来自 `src/voxt/numbers.ts` 的构造对照，不是成功率或性能测量。
- 源码基线为 `sglang-omni@52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84`。权限状态见 `Voxt/helper/Sources/VoxtNewHelper/Permissions.swift:7-9,40-46`；监听安装、事件核对和重试见 `Voxt/helper/Sources/VoxtNewHelper/Hotkey.swift:6-19,76-89,113-169`；消息发送见同文件 `240-250,269-274`；Go 路由见 `Voxt/internal/hotkey/route.go:114-121`。
- 深入讲解写明公式符号来源、0／1 代入、监听成功的边界，以及未画的 Input Monitoring、其他权限和故障；没有宣称 Accessibility 单独保证成功。双语深入讲解顶部和底部截图均已打开核对。
- 最终 `build`、本章 `transcript`、本步 `readability`、中文手机字号硬门、全站及 Voxt 三种宽度手机布局、`deep-check 02`、本章 `zh-check` 和 `git diff --check` 均通过；全站另有 **576** 个既有小字视图仅作审计。中英桌面、360／390／430 px 中文手机截图均已打开检查。
- 未运行 Voxt 产品测试；行为依据公开源码核对。独立冷读为模拟读者，未做真人儿童试读。

## 第 2 步中文措辞修旧（18:21 轮）

- 改前易读 **12 / 12**、原分 **23 / 24**、**0 洞**；唯一扣分是 #11 的「没允许／未允许／已允许」略显翻译腔。中文 caption、图内状态和中文深入讲解改用「未开启／已开启」，英文内容、机制、数字和布局均未改。
- 新的独立冷读为易读 **12 / 12**、可判原项 #2–#8 与 #11 合计 **16 / 16**、**0 洞**；#11 恢复 2 分。主评审沿用已核对的 #1、#9、#10、#12 各 2 分，总分 **23→24**，章均分 **23.50→24.00**。
- 中英桌面、360／390／430 px 中文手机和中文深入讲解截图均已打开检查。英文截图改前后 SHA-256 均为 `b875a9570d563b6ae396f331c7e94986025304818efd7e56b438094bc639ad74`；浏览器断言确认 caption、图和深入讲解使用新措辞，旧措辞已消失。
- `build`、本章 `transcript`、本步 `readability`、本章三种宽度的中英手机布局、本步中文手机字号、全站 `WAIT=100 mobile`、`deep-check 02`、`zh-check` 和 `git diff --check` 均通过；全站另有 **576** 个既有小字视图仅作审计。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch02-s02-wording-20261124-1821/final/` 和 `checks/`。未运行 Voxt 产品测试或真人儿童试读。

## 第 3 步冷读与检查

- 首次独立冷读为易读 **10 / 12**、可评原项 **18 / 20**、**2 洞**：`permission_denied` 没有中文意思；右图为何还要假设设备正常没有说清。只在错误下补「权限被拒绝，录音没有开始」，并把脚注改为「权限只取消阻拦；麦克风还要能收音」。同一冷读者复读为易读 **12 / 12**、可评原项 **20 / 20**、**0 洞**，R1–R6 均为 2，无新增洞。
- 主线程核对原 #10、#12 各 **2 / 2**，合计 **24 / 24**。#10 的每个结论都有公开源码行号；#12 的一句话、图上内容、公式与符号来源、两种情况代入、省略边界、接下来和源码出处均完整。
- 两幅同布局图保持 Accessibility 开启并发送同一个 `capture.start`，只改变麦克风权限。左图拒绝时返回 `permission_denied`，录音不开始；右图允许且输入设备正常时，声音经 helper 送到 Go app。主图没有声称权限单独保证录音成功。
- 源码基线为 `sglang-omni@52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84`。权限状态与首次请求见 `Voxt/helper/Sources/VoxtNewHelper/Permissions.swift:11-18,53-58`；采集前权限检查见 `Voxt/helper/Sources/VoxtNewHelper/Capture.swift:53-79`；请求与错误见 `Voxt/docs/helper-protocol.md:32-37,63,107`；启动失败不发送 `capture.started` 见 `Voxt/internal/helper/proto/capture.go:20-25`；Go 错误归类见 `Voxt/internal/session/session.go:464-483`。
- 双语深入讲解的公式、符号表、两种权限代入、未决定的权限状态、设备与其他失败边界均已核对；中英顶部和底部截图均已打开检查。
- 最终 `build`、Voxt `transcript`、本步 `readability`、本步中文手机字号、本章中英及全站三种宽度手机布局、`deep-check 02`、本章 `zh-check` 和 `git diff --check` 均通过；全站另有 **570** 个既有小字视图仅作审计。中英桌面、360／390／430 px 中文手机、手机底部及双语深入讲解截图均已打开检查；本地目标页返回 HTTP 200。浏览器实测本步无 SVG 动画，两个面板与 caption 在 0、100、300、1200 ms 均完整可见。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-voxt-ch02-s03-20261124-1941/final/` 和 `checks/`。未运行 Voxt 产品测试或真人儿童试读；独立冷读为模拟读者。
