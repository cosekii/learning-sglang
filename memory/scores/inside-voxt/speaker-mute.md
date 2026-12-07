# 第 36 章评分卡 · Muting the speakers while you record（录音时把扬声器静音）

日期：2026-12-07（复审返工）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等人工视觉复审）。** #4／#5 与视觉 R6 由本机图像模型 `qwen2.5vl:7b` 的逐图冷读加真实 DOM 几何判分，**不是儿童或人类验收**；原始问答在 `.bot/out/speaker-mute-coldread/coldread.json`。本轮不声称看图通过，也不认领人类视觉分。

材料：`src/components/voxt/SpeakerMute.svelte`、双语 `src/deep/voxt-speaker-mute.{en,zh}.md`、`src/pages/voxt/ch/speaker-mute.mdx`、`transcript/voxt/speaker-mute.md`、审计 `.bot/out/speaker-mute-audit.mjs`、冷读 `.bot/out/speaker-mute-coldread.mjs`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 不静音的话，扬声器里视频的声音也会被麦克风录进去写进文字；打开开关，录音时就把 Mac 的扬声器静音。 | 10/10 | 2/2 | 2／2（图像模型） | 0 | 2026-12-07 |
| 2 | 开始声音先播出来，播完才静音；停下时先让声音回来，再播结束声音。 | 10/10 | 2/2 | 2／2（图像模型） | 0 | 2026-12-07 |
| 3 | Go 做决定、helper 动手；静音前先写认领条；helper 还活着就自己撤销，死了才等下一个 helper 恢复。 | 10/10 | 2/2 | 2／2（图像模型） | 0 | 2026-12-07 |
| 4 | 录音时换了扬声器就换着静音；你自己把声音打开，这次录音就不再关它；电脑要睡了，先把声音都放回来。 | 10/10 | 2/2 | 2／2（图像模型） | 0 | 2026-12-07 |
| 5 | helper 太旧或者调用超时，都不显示提示、录音照常；只有输出没有能设的静音，才显示 3 秒提示。 | 10/10 | 2/2 | 2／2（图像模型） | 0 | 2026-12-07 |
| 6 | 停止、取消、出错，或者在设置里关掉开关，都立即恢复声音；只有正常停止才再播结束音。 | 10/10 | 2/2 | 2／2（图像模型） | 0 | 2026-12-07 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 合计 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 24/24 |
| 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 24/24 |
| 3 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 24/24 |
| 4 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 24/24 |
| 5 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 24/24 |
| 6 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 24/24 |

- **#1 = 2**：第 1 步先给问题（扬声器的声音会进麦克风），代价是视频、音乐或通话被写进文字；默认开这个事实由 `settings.go:179-181` 给出。
- **#2 = 2**：helper、journal／认领条、UID、默认输出、开始音／结束音、`output.recover` 都在第一次出现的步里用图上对象或一句大白话讲清；第 5 步把三种失败分开，不再合称「失败」。
- **#3 = 2**：150、1000、300、2 秒、3 秒、4012 都有出处或标成构造；400 与 550 明标构造（400 + 150）；手机 120／45／90 来自同一把 0.3 单位/毫秒的尺。
- **#4 = 2**：英文桌面与中文手机的逐图冷读都能复述当前相位的主要对象；第 3 步的 `output` 在 app-gone 相明确写 `已恢复`，第 5 步三种失败各有一行，第 6 步四行在末相都写 `恢复`。原始问答保留了少量误读（中文第 4／5／6 步的末相），因此不记人类视觉通过。
- **#5 = 2**：第 2 步只让 accent 表示「输出静音」，游标改灰色虚线，`unmute` 用普通文字；第 1 步 gen 只表示声音、accent 只表示开关打开后的识别结果；第 3／5 步 accent 表示当前认领/提示，红色只表示失去。图例与图上对象一一对应。
- **#6 = 2**：第 1 步同一麦克风、同一识别框，只换开关；第 2 步同一条时间线，先声后静音；第 3 步同一张认领条走两条死亡路径；第 4 步同一张认领条随 A→B、归用户、睡前交回；第 5 步三种失败并排；第 6 步四种结束并排。
- **#7 = 2**：问题依次是：为什么静音 → 什么时候 → 谁做、崩了怎么办 → 录音中变了怎么办 → 做不了怎么办 → 怎样结束。末步收在四种结束都恢复、只有正常停止播结束音。
- **#8 = 2**：caption 和台上文字只讲机制、对象和数字；没有钩子或金句。
- **#9 = 2**：第 5 步明说别的情况（别的 app 通话时提示改用会议）不在本章展开，指向第 12 章；第 2 步明说麦克风不等提示音。
- **#10 = 2**：`outmute.go`、`mute_link.go`、`proto/output.go`、`Output.swift`、`OutputMute.swift`、`settings.go`、`settings_sounds_controller.go` 都有 `文件:行号`；构造例在一步、MDX 与 deep 都标明。
- **#11 = 2**：中文自写；`helper`、`journal`、`UID`、`Engage`、`output.recover` 等术语保留英文。
- **#12 = 2**：deep 六步各有「一句话／图上是什么／图上的数／代码里／接下来」；本章没有公式，故不另立符号表；图外的「别的 app 通话提示」写明不展开。

## 机制与呈现证据（EVAL §6）

- `.bot/out/speaker-mute-audit.mjs`：英桌面／中桌面／中文 390 × 六步 × direct／previous = **36 组、150 个阶段状态**（3/4/5/4/5/4 相）。
  - 精确序列：Step 1 `waves off→on→on`、`muted off→off→on`、`mute-side none→none→right`（手机为 `phone`，反向断言不许落在 `SWITCH OFF`）；Step 2 `mute off→on→on→on`、`unmute n/a→…→yes`；Step 3 `output muted→muted→unmuted→muted→unmuted`、`file absent→written→deleted→kept→deleted`、`actor none→helper→helper→none→next`；Step 4 `claim A→B→yielded→none`、`default A→B→B→B`；Step 5 `case none→old→pill→cleared→timeout`、`pill off→off→on→gone→off`；Step 6 `end none→stop→cancel→fail→switch`。
  - 负控：把第 3 步 app-gone 相的 `output` 改回 `muted`，检查器必须报错；`negativeControls.appGoneStillMuted=true`。
  - Step 2 三条提示音条从同一把尺算：400／150／300 ms 的宽度比误差 < 0.02；本轮实测 0 failure。
- **本轮复审返工**：Step 1 把 `muted` 与叉从 `SWITCH OFF` 左卡移到 `SWITCH ON` 右卡；Step 2 caption／deep 改为「恢复后最多等 300 ms，超时结束音也照播」，并补开始音也会进麦克风、乐音不是说话的证据（`docs/behavior.md` §9.2），删掉穿过文字的手机游标；Step 4 在设备卡上演 `default` 标记，睡眠相两台设备都标 `back` 并写 `Mac asleep: every claim given back`；Step 5 加一相 `cleared`，3 秒后移除提示、浮窗恢复原尺寸，不再只变灰写「已消失」。
- **手机纵向预算**：中文 360／390／430 px × 六步共 **18 个首屏状态**，记录 SVG 顶/底、caption 顶/底、控件底边、文档高。最差 **430 px**：SVG 顶 247.8、底 635.4，caption 顶 648.4，控件底 **840.3 < 844**；360 px 控件底 **786.2**，390 px **800.9**。机制在首屏可见。
- **drawer 矩阵**：英中 1440×900 ＋ 中文 360／390／430 × 六步 = **30 个 drawer 状态**；`aria-expanded=true`、焦点进入面板、`.deep-body` 与页面横溢 0；按 `getScreenCTM` 折算的最可见 SVG 字号最低 **11 CSS px**（共享 `loops`），其余 ≥12。
- **图像冷读**：`qwen2.5vl:7b`（temperature 0）读 **32 张图**：六步末相 × 英桌面／中手机 × direct／previous，加第 3／5 步早相 × 两入口 × 两视口；0 张缺失。原始问答 `.bot/out/speaker-mute-coldread/coldread.json`。多数答案正确复述机制；中文第 4（说「所有输出都静音」）、第 5（把「开始音之后才静音」说反）、第 6（说末相仍静音）有误读，与 DOM 和台上文字冲突，**不记人类视觉通过**。
- 门：build **108 页**；`BOOK=voxt ONLY=36 transcript` 6 步 0 flag；`BOOK=voxt deep-check 36` ok（6 节 == 6 步）；`zh-check ONLY=36` all clear；逐步 `readability` 六步 ok；`mobile ONLY=36` 与 `STEP=1..6 LANG=zh` 在 360／390／430 px 均 no layout breaks；`git diff --check` 干净。

## 未做

- 未跑真实 Voxt、helper、Core Audio 设备或模型；`ready:false`。视觉 R6 与 #4／#5 只有图像模型加 DOM 的作者证据，仍需人工复审。代表图在 `.bot/out/speaker-mute-shots*` 与 `.bot/out/speaker-mute-coldread/`。
