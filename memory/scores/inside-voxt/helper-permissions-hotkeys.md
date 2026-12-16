# 第 2 章评分卡 · Hotkeys and permissions

> 2026-12-16 更新：本章在 2026-11-30（Voxt-18）从 3 步扩到 6 步；本轮（Voxt-202）在第 2 步后新增第 3 步，现为 7 步。旧表与下方历史章节的步号对应：旧第 2 步 = 当前第 4 步（Accessibility），旧第 3 步 = 当前第 6 步（Microphone）。当前 Steps 1／4／6 沿用 2026-11-24 独立冷读分数；Steps 2／3／5／7 为作者自检，待协调固定复审。

| 步 | 题材 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---|---:|---|---:|---:|---|---|
| 1 | 按键变成消息并开始听写 | 12 | 我按一下右边的 Option，辅助程序认出后告诉主程序「按键了」，主程序开始听写，然后请辅助程序采集麦克风的声音。 | 24 | 0 | — | 2026-11-24 |
| 2 | 一个键，四种 session 状态 | 12（作者自检） | 同一个听写键看 session 在哪个状态：空闲就开一个，录音中停下，忙时先等，答案还在到就再开一个；取消键在非空闲时放弃整个 session。 | 24（作者自检） | 0（作者自检） | 真实儿童冷读未跑；2026-11-30 新增时只跑机械门与 DOM 审计 | 2026-12-16 |
| 3 | Strict 快捷键关／开：同一段录音的 hotkey 路径和落字结果 | 12（作者自检） | 同一段录音， Strict 快捷键关着时另一个听写键也能让它停下；开着时这个键什么都不做，要由发起录音的键来停；两种情况最后都把同一个 Transcribe 结果放到光标。 | 24（作者自检） | 0（作者自检） | 真实儿童冷读未跑；PNG 未目检（无图像输入，VLM 只读 3 张代表图） | 2026-12-16 |
| 4 | 辅助功能决定按键路线能否开始（旧第 2 步） | 12 | 同样按右 Option，没开 Accessibility 时 helper 看不见按键，Go app 不动；开了以后 helper 看见按键、发出一条消息，Go app 开始听写。 | 24 | 0 | — | 2026-11-24 |
| 5 | 建好监听，不等于装好（旧第 4 步） | 12（作者自检） | macOS 可能建好监听却滤掉普通按键；helper 要读回系统实际放行的事件，申请的都在才算装好。 | 24（作者自检） | 0（作者自检） | 真实儿童冷读未跑；2026-11-30 新增时只跑机械门与 DOM 审计 | 2026-12-16 |
| 6 | 麦克风权限决定声音能否进入（旧第 3 步） | 12 | 麦克风权限只管声音，不管按键；没权限就录不了，有权限也还要麦克风能收音才行。 | 24 | 0 | — | 2026-11-24 |
| 7 | 另外三扇权限门（旧第 6 步） | 12（作者自检） | Mac 另有三项权限：语音识别、屏幕录制和系统声音，只在对应功能用到时才向系统申请。 | 24（作者自检） | 0（作者自检） | 真实儿童冷读未跑；2026-11-30 新增时只跑机械门与 DOM 审计 | 2026-12-16 |

**当前平均：24.00 / 24（含 4 步作者自检）；最低：24；总洞数：0；7/7 个步骤文本易读检查 0 机械问题。** Steps 2／3／5／7 的独立冷读与全部步骤的协调固定复审仍待做。

## 2026-12-16 作者修复材料 · Voxt-202（Strict 关／开同一录音对照）

**范围：** 在 `src/components/voxt/HelperPermissionsHotkeys.svelte` 的第 2 步后新增第 3 步（共 7 步），原 Steps 3–6 顺延为 4–7；同步双语 deep、MDX 出处与 leaves-out、`src/deep/voxt-meeting-capture-modes.{en,zh}.md` 的 `Ch. 2 Step 3`→`Step 6` 回指、transcript、本卡与 progress。其它步骤内容与所有已有分数不变；不改其他书或 `.bot/memory/`。Voxt-202 保持开放，待协调固定复审。

- **修的洞：** 旧版只在第 2 步 deep 用一句「Strict 快捷键只有发起 session 的那个功能的键能停」带过，没有用同一段录音对照 Strict-off／Strict-on 的 hotkey 路径和最终落字边界。新 Step 3 两幅同布局面板从同一段构造 Transcribe 录音开始（`Transcribe · RECORDING · mic on`；`transcribe/0` 默认识别键与 `rewrite/0` 另一个功能 Rewrite 的听写键都来自 `Voxt/internal/settings/settings.go:357-359` 的默认值）：
  - 左 OFF（默认）：按另一个功能的听写键 `rewrite/0` → `route: stop`（`transcribe/0 · any dictation key stops it`）→ `Transcribe · recording ended` → `AT CURSOR: “See you at noon.”`。停止不换功能，落下的仍是 Transcribe 结果。
  - 右 ON：同一个 `rewrite/0` → `route: none`（`key does nothing; no stop`）；再按发起录音的 `transcribe/0` → `route: stop`（`only the key that started it stops`）→ 同一个 `AT CURSOR: “See you at noon.”`。终态保留两次按键、两条路由与同一个落字结果。
  - 颜色：蓝＝停止路径与落到光标的结果，红＝什么都不做的按键；图例各自随第一个同色对象出现（phase≥2／phase≥6）。
- **源码边界（pinned `sglang-omni@52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84`）：** `route.go:83-135`（Strict 过滤在 122-134；`FinishID` 与取消键在此之前）、`session_hotkeys.go:47-61`（`strictFeature`）、`hotkey_test.go:477-535`（`TestRouteStrict`）、`session_e2e_rewrite_test.go:65-105`（Rewrite 录音被 Transcribe 键停的关／开端到端对照，是镜像例不是本台文字）、`features.go:31-34` 与 `settings_test.go:731-745`（默认关）、`helper-protocol.md:115` 与 `HotkeyRecognizer.swift:11-18`（默认快捷键为只含修饰键的 chord，不被吞掉；舞台因此写 does nothing 而不写 swallowed）。未画：Return finishing、Paste last、取消键、长按 `up`、停止后的识别／整理／交付阶段（第 4 章起；交付检查第 7 章）；这些写入 deep 的 source checks and omissions。
- **动画（R6）：** 新步 11 个相位（0–10），每相只新增/改变一件事：0 两幅标题与录音条；1 OFF 按键到达；2 OFF `route: stop`；3 OFF 录音结束；4 OFF 落字；5 ON 同键到达；6 ON `route: none`；7 ON 起始键到达；8 ON `route: stop`；9 ON 录音结束；10 ON 同结果落字。
- **定向审计（`.bot/out/voxt202-hotkeys-audit.mjs`，`.bot/out/voxt202-hotkeys-audit/report.json`）：** **42 entries、0 failures**（7 步 × {en-desktop, zh-desktop, zh-390} × {direct `?step=N`, previous-step ArrowRight / chapter link}），每次采完步内全部相位：identity（counter、`data-animation-step/final-phase`、hydrate、语言）、逐相机制文字出现与旧值消失、p1→末相可见文字变化（步 3 为 12 处）、无文字重叠、无 SVG 文字越出 viewBox、桌面最小可见字 **14.064 CSS px**（步 3 同值；全章 14.064）。步 3 每相 11 状态与 count 断言（落字在左 phase 4 出现 1 次、右 phase 10 后共 2 次；录音结束条 phase 9 后 2 个）均通过。
- **deep drawer 探针：** 步 3 在 en／zh-desktop 与 en／zh-360／390／430 打开后 `aria-expanded=true`、面板打开、焦点进入、document 与 `.deep-body` `scrollWidth-clientWidth` 均 ≤1 px、无表格越出面板；先前同脚本对全 7 步探针亦 ok。
- **VLM 读图（非人眼）：** 本模型无图像输入；用本机 `qwen2.5vl:7b` 读 3 张代表图 `.bot/out/voxt202-shots/en-s3-final.png`、`zh-s3-final.png`、`zh-390-s3-final.png`，回答均未报文字重叠、裁切或出框，且能复述这是 Strict 关／开的 Rewrite／Transcribe 键对照。非真人／儿童冷读，不据此声称视觉验收。
- **硬门（dev 4361，BOOK=voxt ONLY=2）：** `npm run build` **138 页**；transcript 重生成 **7 steps** 0 flag，连跑两次同 md5 `470465885779982a69a49fcb14214bc6`；`BOOK=voxt ONLY=2 STEP=3 node scripts/readability.mjs` 0 mechanical problems（全章 7 步也 0）；`BOOK=voxt deep-check 2` ok（7 steps）；`BASE=... BOOK=voxt ONLY=2 node scripts/zh-check.mjs` all clear；`BOOK=voxt ONLY=2 node scripts/mobile.mjs` 三宽 no layout breaks；`BOOK=voxt ONLY=2 STEP=3 LANG=zh node scripts/mobile.mjs` 三宽 no layout breaks；`git diff --check` 干净。
- **边界与下一步：** 真实儿童／真人冷读、真实 Voxt 产品与辅助功能、真实模型／GPU 未运行；PNG 未由人眼查看。Voxt-202 待协调固定复审；同章余 **P2 Voxt-230（Step 6 手机 controls 越出首屏）** 与本轮新入库 **Voxt-225（特殊 hotkey 路由未上演）** 不插本轮；下一合格 P1 按 review 表序为 **Voxt-203**。证据与命令记录见 `.bot/out/report.md`。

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
