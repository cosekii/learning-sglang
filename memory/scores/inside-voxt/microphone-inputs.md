# 第 34 章评分卡 · Which microphone, and what if it goes away（用哪个麦克风，设备没了怎么办）

日期：2026-12-07。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等视觉复审）。** 本模型不能读图，#4／#5 与视觉 R6 仍 **unrun**；本轮不声称看图通过，也不认领视觉分。build／transcript／deep／zh／readability／mobile 与审计数字在临时 `ready: true` 树上跑，最终树只把 roster 标志改回 `false`。

材料：`src/components/voxt/MicrophoneInputs.svelte`、双语 `src/deep/voxt-microphone-inputs.{en,zh}.md`、`src/pages/voxt/ch/microphone-inputs.mdx`、`transcript/voxt/microphone-inputs.md`、审计 `.bot/out/microphone-inputs-audit.mjs` 与 `.bot/out/microphone-inputs-audit/report.json`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | helper 按你排的顺序试麦克风，都不行用系统默认；第一段声音到之前，说的话不算。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 2 | 停下只是关掉麦克风，发动机还留着；下一次录音直接用它，快一点。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 3 | 蓝牙耳机停后会睡着；留着它但关掉声音，下一次就不会从一段安静开始。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 4 | 麦克风 1.2 秒没声音就重试两次，第三次还不行就结束；设备被拔掉就换下一个。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给问题：输入选不出来就没有声音，选出来以后也要等第一段声音（200–400 ms）才开始听见。
- **#2 = 2**：`input`（麦克风）、`engine`（发动机／引擎）、`IOProc`、`hold`（保持）、`watchdog`（看门狗）、`deviceLost`／`noCallback` 都在第一次出现的步里用大白话或图上对象讲清；`IOProc` 在第 3 步说明是「留在输入上的一个读取器」。
- **#3 = 2**：200–400、400、5.9 s、280、370–450、1.2 s、44.1 kHz、100 ms、0.5 s、20 s 都来自 `helper-protocol.md` §capture.start 的同一段；15 s 是构造的演示，在台上和 deep 明说。
- **#6 = 2**：第 2 步同一引擎从「停住」到「约 280 ms」与并排的新引擎 370–450 ms；第 3 步同一条 AirPods 波形先画 100 ms 后 0.5 s 零，再画保持下不出现这段零；第 4 步同一输入连续三次没声音，两次重建、第三次结束，另起一条设备消失的换设备路。
- **#7 = 2**：问题依次是：用哪个输入 → 停下后引擎怎样 → 蓝牙睡着怎样 → 没声音或设备没了怎样；末步收回到第 3 章的「声音变成帧」和全书路线。
- **#8 = 2**：caption 与台上文字只讲机制和数字；没有口号、钩子或金句。
- **#9 = 2**：第 2 步明说配置变化会丢掉准备好的引擎；第 4 步明说 `device_unavailable` 与 `noCallback` 是两种不同结束；第 1 步的 5.9 s 标为记录里最慢的一次而不是常态。
- **#10 = 2**：`Voxt/docs/helper-protocol.md` §capture.start 与 §4、`Voxt/docs/settings.md:140` 都有出处；设备名和 15 s 明标构造。
- **#11 = 2**：中文自写，`helper`、`IOProc`、`AirPods Pro`、`deviceLost`、`noCallback`、`device_unavailable` 等术语保留英文。
- **#12 = 2**：deep 每步有「图上是什么／图上的数字／代码里／接下来」，`On the stage` 与舞台逐项对过；图外的配置变化、sleep 等写进正文而不是冒充图上的数。
- **#4／#5 unrun**：需有图像能力的复审看四步早／末相与两种入口。
- **R6（DOM）**：图上的对象随相位变化：第 1 步选中的输入与第一段声音；第 2 步引擎准备与两条启动条；第 3 步 0.5 s 零与保持条；第 4 步三次尝试与设备消失。视觉节奏仍留给复审。

## 机制与抽屉证据（EVAL §6）

- `.bot/out/microphone-inputs-audit.mjs`：英桌面／中桌面／中文 390 × 四步 × direct／previous（第 1 步只有直开）= **21 组、96 个阶段状态**。
  - Step 1：相 2 起 `data-chosen=usb`，相 3 起 `data-first-audio=in` 且出现 `200–400 ms` 与「Starting the microphone」。
  - Step 2：相 1 起 `data-engine=ready` 并出现 `280 ms`，相 3 起出现 `370–450 ms`；全程有配置变化说明。
  - Step 3：相 1 起 `data-zeros=yes` 并出现 `0.5 s of zeros`；相 2–3 `data-hold=on`；全程有 `44.1 kHz`、`20 s`。
  - Step 4：`data-silent` 与相位数一致；相 2 起出现「rebuild #2 → default」，相 3 起出现 `noCallback`，相 4 `data-lost=yes` 并出现设备消失的换设备行。
- **11 项负控**：分别改坏选中输入、第一段声音、引擎状态、370–450、保持、零段、20 s、第三次、尝试数、设备消失、noCallback，全部按预期报错；`negativeAllCaught=true`，基线状态本身通过。
- 桌面字号（1440×900，drawer 开／关）：四步最低 **11 CSS px**（共享 `loops` 徽标），其余最小 14.199 px；≥10 px 硬门通过。
- 门：build **106 页**；`BOOK=voxt ONLY=34 transcript` 4 步 0 flag；`BOOK=voxt deep-check 34` ok；`zh-check ONLY=34` all clear；逐步 `readability` 四步 ok；`mobile ONLY=34` 与 `STEP=1..4 LANG=zh` 在 360／390／430 px 均 no layout breaks。

## 未做

- 未跑真实 Voxt、真实模型、真实蓝牙设备或全站回归；`ready:false`，视觉 R6 与 #4／#5 留给能读图的复审。
