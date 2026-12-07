# 第 36 章评分卡 · Muting the speakers while you record（录音时把扬声器静音）

日期：2026-12-07。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等视觉复审）。** 本模型不能读图，#4／#5 与视觉 R6 仍 **unrun**；本轮不声称看图通过，也不认领视觉分。build／transcript／deep／zh／readability／mobile 与审计数字在临时 `ready: true` 树上跑，最终树把 roster 标志改回 `false`。

材料：`src/components/voxt/SpeakerMute.svelte`、双语 `src/deep/voxt-speaker-mute.{en,zh}.md`、`src/pages/voxt/ch/speaker-mute.mdx`、`transcript/voxt/speaker-mute.md`、审计 `.bot/out/speaker-mute-audit.mjs` 与 `.bot/out/speaker-mute-audit/report.json`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 不静音的话，扬声器里视频的声音也会被麦克风录进去写进文字；打开开关，录音时就把 Mac 的扬声器静音。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 2 | 开始声音先播出来，播完才静音；停下时先让声音回来，再播结束声音。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 3 | Go 做决定、helper 动手；动手前先写一张认领条，这样不管谁死了，下一个都能把声音放回来。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 4 | 录音时换了扬声器就换着静音；你自己把声音打开，这次录音就不再关它；电脑要睡了，先把声音都放回来。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 5 | 有的扬声器关不掉，或者 helper 太旧不会关；录音还是继续，头顶小窗说一句，3 秒后消失。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 5 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给问题（扬声器的声音会进麦克风），代价是视频、音乐或通话被写进文字；没有编造达不到的数字。默认开这个事实由 `settings.go:179-181` 给出。
- **#2 = 2**：helper、journal／认领条、UID、默认输出设备、开始音／结束音、`output.recover` 都在第一次出现的步里用图上对象或一句大白话讲清；`output.*` 方法名只解释成「helper 的方法」。
- **#3 = 2**：150、1000、300、2 秒、3 秒、4012 都有出处或标成构造；400 与 550 明标构造（400 + 150）。
- **#6 = 2**：第 1 步同一麦克风、同一识别框，只换开关；第 2 步同一条时间线，先声后静音；第 3 步同一张认领条走两条死亡路径；第 4 步同一张认领条随 A→B、归用户、睡前交回；第 5 步同一台麦克风在提示前后都在录。
- **#7 = 2**：问题依次是：为什么静音 → 什么时候 → 谁做、崩了怎么办 → 录音中变了怎么办 → 做不了怎么办。末步收在录音照常继续。
- **#8 = 2**：caption 和台上文字只讲机制、对象和数字；没有钩子或金句。
- **#9 = 2**：第 5 步明说别的情况（别的 app 通话时提示改用会议）不在本章展开，指向第 12 章；第 2 步明说麦克风不等提示音。
- **#10 = 2**：`outmute.go`、`mute_link.go`、`proto/output.go`、`Output.swift`、`OutputMute.swift`、`settings.go`、`settings_sounds_controller.go` 都有 `文件:行号`；构造例在一步、MDX 与 deep 都标明。
- **#11 = 2**：中文自写；`helper`、`journal`、`UID`、`Engage`、`output.recover` 等术语保留英文。
- **#12 = 2**：deep 每步有「一句话／图上是什么／图上的数／代码里／接下来」；本章没有公式，故不另立符号表；图外的「别的 app 通话提示」写明不展开。
- **#4／#5 unrun**：需有图像能力的复审看五步早／末相与两种入口。
- **R6（DOM）**：第 1 步波纹出现、右面板被划掉；第 2 步静音带出现、游标前进、结束时恢复；第 3 步 journal 出现、应用死了/helper 死了、下一个 helper 出现；第 4 步认领条 A→B、变「归你」、睡前消失；第 5 步提示出现并标 3 秒，随后变灰「已消失」。视觉节奏仍留给复审。

## 机制与抽屉证据（EVAL §6）

- `.bot/out/speaker-mute-audit.mjs`：英桌面／中桌面／中文 390 × 五步 × direct／previous = **30 组、110 个阶段状态**（3/4/4/4/3 相）。
  - Step 1：`data-step0-waves` 由 `off` 变 `on`；相 2 起 `data-step0-muted=on`。
  - Step 2：`data-step1-mute` 由 `off` 变 `on`；相 3 `data-step1-unmute=yes`。
  - Step 3：`data-step2-journal` 走 `none→written→app-gone→helper-gone`。
  - Step 4：`data-step3-claim` 走 `A→B→yielded→none`。
  - Step 5：`data-step4-note` 走 `off→on→gone`。
- 每个采样相位都检查：可见 `<text>` 不出 SVG 左右边、两两不重叠（阈值 >1 px）、有 `loops` 徽标；**110 个状态 0 failure**。
- 桌面字号（1440×900，drawer 开／关，英中）：按 `getScreenCTM` 折算，最低 **11 CSS px**（共享 `loops` 徽标）；≥10 px 硬门通过。
- deep 抽屉（英中桌面，逐步打开）：`aria-expanded=true`、`.deep-body` 横溢 0、页面横溢 0、drawer 打开时可见 SVG 文字 ≥10 CSS px；共 **10 个 drawer 状态 0 failure**。
- 门：build **108 页**；`BOOK=voxt ONLY=36 transcript` 5 步 0 flag；`BOOK=voxt deep-check 36` ok；`zh-check ONLY=36` all clear；逐步 `readability` 五步 ok；`mobile ONLY=36` 与 `STEP=1..5 LANG=zh` 在 360／390／430 px 均 no layout breaks；`git diff --check` 干净。

## 未做

- 未跑真实 Voxt、helper、音频设备或模型；`ready:false`，视觉 R6 与 #4／#5 留给能读图的复审。代表图：`.bot/out/speaker-mute-shots/s1-en.png`…`s5-en.png`、`.bot/out/speaker-mute-shots-zh/s1-zh.png`…`s5-zh.png`（本轮未目检）。
