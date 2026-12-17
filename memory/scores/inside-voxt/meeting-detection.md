# 第 24 章评分卡 · Noticing a meeting

> 2026-12-16 修订：本章在原有 4 步的安静结束之前新增「谁来判定说话」（Step 4），把有 Silero 流的实时检测路径和没有 Silero 流的房间底噪兜底路径分开；原 Step 4 顺延为 Step 5，现共 5 步。本轮修 Voxt-204。Steps 1–3 本轮未改；Steps 4–5 只做作者文本、DOM 几何与定向相位审计，待协调固定复审，不记为整章完成。

| 步 | 题材 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---|---:|---|---:|---:|---|---|
| 1 | 谁在用麦克风 | —（既有步，待协调固定复审） | 只看哪个进程在用麦克风，不听声音；会议 app 和会议网页会问，微信不问。 | — | — | 本轮未改 | 2026-12-16 |
| 2 | 卡片只问一次 | —（既有步，待协调固定复审） | 屏幕左边的卡片问一次，八秒缩成一行，同一个 app 离开两分钟才会再问。 | — | — | 本轮未改 | 2026-12-16 |
| 3 | 按 app 决定等多久 | —（既有步，待协调固定复审） | Zoom 马上问，其他会议 app 等一秒，聊天 app 要攒两分钟麦克风时间。 | — | — | 本轮未改 | 2026-12-16 |
| 4 | 谁来判定说话 | —（作者自检，待协调固定复审） | 有 Silero 流时它的实时检测决定说话，听到一次就把安静计时清零；没开流就走第 5 步的兜底。 | —（待复审） | — | 作者自检：R1–R5 10/10、机制 R6 2/2；独立冷读与最终视觉待协调 | 2026-12-16 |
| 5 | 没有 Silero 时的安静五分钟 | —（作者自检，待协调固定复审） | 没有 Silero 流时，声音高出 30 秒房间底噪 8 dB 并持续 250 毫秒才算说话；连续 5 分钟没说话就问会议结束。 | —（待复审） | — | 作者自检：R1–R5 10/10、机制 R6 2/2；独立冷读与最终视觉待协调 | 2026-12-16 |

**当前平均：不记总分。** 本轮只确认 Voxt-204 的内容已上台、两条检测路径已分开，机械易读与硬门见下方记录；独立冷读、协调固定复审与主人最终视觉验收未完成。

## 2026-12-16 Voxt-204 修复记录（Silero 路径与 no-Silero 兜底）

- **范围：** 只改 `src/components/voxt/MeetingDetection.svelte`、双语 deep、MDX、`src/voxt/numbers.ts`、`docs/plan-voxt.md`、本章 transcript／README、本卡与 `memory/progress.md`；不改其他步、其他书或 `.bot/memory/`。类型「修旧」。Voxt-204 待协调固定复审。
- **Step 4（有 Silero 的路径）：** 上面板画 `WITH SILERO STREAM · tr.silero = true`：`Speech.Push` 按 10 毫秒小帧前进；Silero 每 512 个样本（32 毫秒）给一个说话概率，和阈值 0.5 比较；构造概率 0.07／0.64／0.88／0.09／0.06 逐相出现，柱子 0.64 与 0.88 是说话（蓝，其余灰）。安静计时按相读 32、0、0、32、64 毫秒：说话时 `live.spoke()` 改变，`noteSpeech()` 把 `heard = Elapsed`，`Quiet = Elapsed − heard` 清零；第 6 相明确时间跳变到 `quiet 5 min = 300 s`，卡片问会议是不是结束了。下面板 `NO SILERO STREAM · tr.silero = false` 说明 `Speech` 退回能量 VAD、`Quiet` 用第 5 步的房间底噪规则，并且 `tr.silero` 为 true 时 `track.go` 不调用 `floor.heard`。
- **Step 5（没有 Silero 的兜底）：** 原标题／副标题改为 `NO SILERO · FIVE QUIET MINUTES`／`room-floor fallback · 5 min quiet asks`，保留原波形、底噪线、`+8 dB`、250 毫秒门槛、300 毫秒停顿、时间跳变和结束卡片；caption 改为 `No Silero: speech is 8 dB over the room's 30 s floor for 250 ms. Five quiet minutes ask if the meeting ended.`（15＋9 词；中文 22＋19 字）。桌面和手机都明确这是没有 Silero 流的兜底路径。
- **源码依据（pinned `sglang-omni origin/main@150d01265e9ba1b2e2b39b748a2f77b86a28950d`）：** `track_transcribe.go:65-78,92`（有 VAD 模型时打开 Silero 流、`tr.silero = vadStream != nil`、`NewSpeech(..., vadStream)`）、`:127-136`（`live.spoke()` 改变且 `tr.silero` 时调 `noteSpeech()`）；`speech.go:9,48-102`（10 毫秒帧、概率与 `Threshold()` 比较、`model == nil` 时退回 `vad.NewDetector`）；`manager.go:523-528`（`noteSpeech()` 设 `heard = timeline.Elapsed()`）；`track.go:109-112`（只有 `!tr.silero` 才跑 `floor.heard`，`Quiet = max(Elapsed - heard, 0)`）；`internal/omni/models.go:141-152,288`（`VADTuning{Threshold: 0.5, Chunk: 512}`）；`quiet.go:26-79`（兜底底噪、8 dB、250 毫秒、300 毫秒）；`meeting_detect_end.go:16-18,46-62`（5 分钟询问）。
- **数字同源：** `numbers.ts` 新增 `VOXT_MEETING_SILERO_THRESHOLD = 0.5`、`VOXT_MEETING_SILERO_CHUNK_SAMPLES = 512`、`VOXT_MEETING_SILERO_CHUNK_MS = 512 ÷ 16,000 × 1000 = 32`、`VOXT_MEETING_SPEECH_FRAME_MS = 10`；组件、ARIA、deep 和 transcript 都引用这些常量或由它们推导。
- **手机纵向预算：** 新 Step 4 手机用 `W=340、H=360`，Step 5 手机用 `W=340、H=368`；手机英文／中文 controls 底边分别为 Step 4 的 **834.4／810.5**、Step 5 的 **842.7／818.8**（均 ≤844 首屏），caption 顶边进入 844 内且未被裁，页面无横向滚动；`LoopProgress` 在新两步移到右上 `y=4`，不与正文相交。桌面 Step 4／5 的可见 SVG 文本最低 **10.13／10.17 CSS px**（≥10），无文字重叠或越出 SVG。
- **定向审计（`.bot/out/voxt204-audit.mjs`，证据 `.bot/out/voxt204-evidence/report.json` 与 8 张 PNG）：** **8 个终态视图**（Steps 4／5 × en／zh × 1440×900 桌面＋390×844 手机）全部 `data-animation-step`、`phase=final-phase`、caption 未裁、无重叠／出界／小字（<10 CSS px 为 0）、手机 controls ≤844；Step 4 的 6 个相位样本按序为 `quietMs=32→0→0→32→64→300000`、概率柱子 `1→2→3→4→5→5` 且说话标记为 `0/1/1/0/0`；**8 个 deep drawer**（同上四组合 × 两步）全部 `aria-expanded=true`、焦点进入面板、`.deep-body` 与 document 横溢为 0、KaTeX 错误为 0。代表图 `s4-en-desktop-final.png`、`s5-en-desktop-final.png`、`s4-zh-phone390-final.png`、`s5-zh-phone390-final.png`；本模型无图像输入，PNG 未由人眼查看，不声称视觉通过。
- **硬门（dev 4349，`BOOK=voxt ONLY=24`）：** `npm run build` **138 页**；transcript 重生成 **5 steps**、0 flag；`BOOK=voxt ONLY=24 readability` 5 步 0 mechanical problem；`BOOK=voxt deep-check 24` ok（5 steps）；`BASE=... BOOK=voxt ONLY=24 zh-check` all clear；英中本章 360／390／430 px mobile 均 no layout breaks；中文 Steps 4／5 逐步三宽 mobile 均 no layout breaks；`git diff --check` 干净。
- **边界与下一步：** 本模型无图像输入，未做真人／儿童冷读、真实 Voxt、真实模型或真实会议录音验证；图上的 Silero 概率是构造的，阈值、块大小和两条代码路径来自 pinned 源码；`Feed` 失败后 `modelBroken` 退回能量检测的分支在 deep 中写明未画。Voxt-204 待协调固定复审；下一轮按台账取本书最老合格开放 P1，同章 P2 不抢占 P1。
