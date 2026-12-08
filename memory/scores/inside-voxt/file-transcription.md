# 第 10 章评分卡 · A separate file-transcription route（文件转写的另一条传送带）

日期：2026-11-27（第 6 次返工后重记）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。
材料：协调人独立复审 `04ded697`（R1–R5 110/110，原 10 项非视觉 217/220，静态 #4／#5 44/44，机制 R6 0/22）及本轮 transcript、双语深入讲解、逐相 DOM 审计。本轮模型不能读图，只报 DOM 与几何证据，不另记自评分。

> **EVAL 第 6 节：** `04ded697` 复审时第 3 步的 RAF 不可见（clock 在 `step === 2` 推进，波形在 `step === 3` 分支），机制 R6 记 **0/22**。本轮把计时和渲染放到同一步（波形所在的第 4 步），播放头扫完全程 0–8 s，进入 2.90–3.35 s 安静窗时高亮；R6 待复审重评，仍不自我记分。

> **分数状态：** 采用协调人最新独立复审 `04ded697` 的 **R1–R5 110/110**、原 10 项非视觉 **217/220**（逐步 20/20/20/20/20/20/20/20/18/20/19）；原 #4／#5 静态视觉 **44/44**，原十二项合计 **261/264**；机制 R6 **0/22**，本轮修第 4 步动画可见性，R6 待复审重评。**不通过**，剩余项见下表。

## 协调人独立复审（`04ded697`，11 步结构）

| 范围 | 分数 |
|---|---|
| 易读 R1–R5 | **110/110**（逐步均 10） |
| 机制 R6 | **0/22**（复审时第 3 步 RAF 不可见，其余十步无动画；本轮修第 4 步） |
| 原十个非视觉项 | **217/220**（逐步 20/20/20/20/20/20/20/20/18/20/19） |
| 原 #4／#5 静态视觉 | 44/44 |
| 合计 | **261/264** |

结论：第 9／11 步 caption 与多处文本返工已关闭；剩余第 4 步动画不可见、第 9 步公式与 stdout 分支矛盾、中文第 9／11 步缺公式／符号表／代入、第 11 步 ARIA 与收窄后 caption 不一致、机制 R6。

| 步 | 复审独立分 | R1 小学生复述（本轮修后，待复审） | 本轮处理 | 日期 |
|---|---|---|---|---|
| 1 | R 10／原 20 | 听写从麦克风到光标；文件从磁盘转成 SRT 或 TXT，不打开 session。 | 无必修。 | 2026-11-27 |
| 2 | R 10／原 20 | 八秒声音变成 256,000 字节 PCM，再加 44 字节文件头。 | 无必修。 | 2026-11-27 |
| 3 | R 10／原 20 | 命令把 PCM 通过本机 socket 送给运行中的 Voxt。 | 本轮修：clock 移出本步，本步不再有看不见的 RAF 和死守卫。 | 2026-11-27 |
| 4 | R 10／原 20 | 切句器每 10 ms 看一小片，安静满 450 ms 就结束一句。 | 本轮修：clock 移到波形所在的本步，播放头扫 0–8 s（修掉 `/SLOW` 只扫半程的旧错），进入 2.90–3.35 s 安静窗时窗口加框；手机补上安静窗小框，loops 标签下移避开标题。 | 2026-11-27 |
| 5 | R 10／原 20 | 新的一句提前 300 ms 开始，保住第一个辅音。 | 无必修。 | 2026-11-27 |
| 6 | R 10／原 20 | 到 7 秒还没有停顿，就在最后 1 秒最安静的 100 ms 里切；报告切点 6.51 秒。 | 无必修。 | 2026-11-27 |
| 7 | R 10／原 20 | 每句单独送模型识别，空文字丢掉。 | 无必修。 | 2026-11-27 |
| 8 | R 10／原 20 | 同样的句子可以写成 SRT 字幕，也可以写成 TXT。 | 无必修。 | 2026-11-27 |
| 9 | R 10／原 18 | 识别失败就不打开输出；成功后才写一次，写盘失败仍可能留下部分文件。 | 本轮修：英文公式改三分支（失败无输出／`-o -` 或无 `-o` 写标准输出／`-o FILE` 一次 WriteFile），符号表补 `-o` 行，代入补 stdout 行；中文补整套公式、符号表和代入。 | 2026-11-27 |
| 10 | R 10／原 20 | 文件路线不写历史、不留录音，只记长度和句数。 | 无必修。 | 2026-11-27 |
| 11 | R 10／原 19 | 声音送给 Transcribe 选的模型：本机或远端。 | 本轮修：中文补 `provider = model(Transcribe)` 公式、符号表和 256,000 B 代入；ARIA 收窄为只问模型文件，与 caption、MDX、深入讲解一致。 | 2026-11-27 |

**合计（协调人最新独立复审，未通过）：** R1–R5 **110/110**；原 10 项非视觉 **217/220**；原 #4／#5 **44/44**；原十二项 **261/264**；机制 R6 复审时 **0/22**，本轮第 4 步动画待重评。

## 本轮修复（第 6 次，待复审）

- 第 4 步动画可见性：clock 的 `$effect` 从 `step === 2` 改到波形所在的 `step === 3`（第 4 步），删掉分支内恒假的 `step === 2` 守卫；修掉 `(now - t0) / SLOW` 只扫半程的旧错，改为 `* SLOW`，播放头在 5 s 内扫完 0–8 s，rest 1.4 s 后循环。手机波形补 2.90–3.35 s 安静窗小框和 quietNow 高亮；手机 loops 标签从 y=18 移到 y=62，不再撞标题。
- 第 9 步英文深入讲解：公式从「成功 = one WriteFile(buffer)」改为三分支；符号表补 `-o`（默认 `-`，标准输出，`transcribe_cli.go:43`）；代入表补 `-o -` 或无 `-o` 行；正文把 stdout 分支（`:94-97`）与 WriteFile（`:98-101`）分开引。
- 第 9 步中文深入讲解：补同一三分支公式、符号表和两句代入（含 stdout 行），结构对齐英文。
- 第 11 步中文深入讲解：补 `provider = model(Transcribe)` 公式、符号表和 256,000 B 代入，结构对齐英文。
- 第 11 步 ARIA：「下一章问模型文件和应用更新」收窄为只问模型文件，与 caption、MDX 和双语深入讲解一致。
- 评分卡：按 `04ded697` 的 110/110、217/220、44/44、261/264、机制 0/22 重记，本轮修复列为待复审，不自行记 GO。

## 机械门槛（本轮修复后，4488 服务）

- `npm run build`：60 页通过。
- `BOOK=voxt ONLY=10 node scripts/transcript.mjs http://localhost:4488/learning-sglang`：11 步，连续两次生成一致；相对 pinned 只多第 4 步一行 `loops`。
- `BOOK=voxt ONLY=10 node scripts/readability.mjs http://localhost:4488/learning-sglang`：11 步，0 机械问题。
- `BOOK=voxt node scripts/deep-check.mjs 10`：11 节通过。
- `BASE=http://localhost:4488/learning-sglang BOOK=voxt ONLY=10 node scripts/zh-check.mjs`：all clear。
- `BOOK=voxt ONLY=10 npm run mobile`（英）、`LANG=zh`（中）、`ONLY=10 STEP=4 LANG=zh`：360／390／430 px 均无布局断裂。

## 逐相审计（`.bot/out/voxt10-step4-audit.mjs`，可重跑）

- 英中桌面 1440×900 与英中 390 px 手机各 40 次采样：第 3 步无播放头、无 loops 标签；第 4 步播放头在 40 次采样中持续前进并扫过 6500 ms 以上，安静窗高亮只出现在 2.90–3.35 s 窗口内；loops／循环标签在场。
- 桌面可见 SVG 最小字号 ≥10 CSS px，文字重叠与 SVG 出界均为 0；证据图 `early.png`／`quiet.png`／`late.png` 与 `report.json` 在 `.bot/out/voxt10-step4-audit/`。
- 本模型无图像输入，未读 PNG；以上为 DOM 与几何证据，不声称视觉通过。

## 待办与边界

- 复审需按 `EVAL.md` §6 重评第 4 步 R6（两个以上机制状态已存证），其余十步仍无本步机制动画，整章机制 R6 仍为硬门。
- 复审需重评第 9 步英文公式三分支与中文第 9／11 步新结构。
- 本轮未跑真实 Voxt、音频文件或语音识别；事实按 pinned `sglang-omni@3a31bd72e034db37ce5115a03dd4827b449683be` 核对（stdout 分支 `transcribe_cli.go:94-97`、WriteFile `:98-101`、`-o` 默认 `-` 于 `:43`）。

## 跟进（同日，deep 抽屉溢出修复，待复审）

- 复审检出本轮新公式让第 9 步 deep 抽屉横向溢出（英文桌面 489/509，360 px 359/509、390 px 389/509，中文 360 px 359/390），第 11 步手机 360 px 也溢出（英 359/418、中 359/414）。`deep-check` 只查小节接线、`mobile` 不打开抽屉，既有门槛都漏掉了它。
- 根因：deep 的 `$$` 渲染成 `<p>` 内联 `.katex`，没有 `.katex-display` 包裹，CSS 的 `overflow-x: auto` 不生效，公式只能按真实宽度排版；表格里不可断行的长出处（`transcribe_socket.go:64-80`、`docs/transcribe.md`、`transcribe_cli.go:98-101`）把来源列撑宽。
- 修复（只改双语 deep 文字）：第 9 步三分支公式的条件收窄（`any cue fails`／`success, no -o or -o -`／`success, -o FILE`，中文对应），符号表补 `stdout` 行，表格出处用 `cli.go` 短写并各加一行说明；第 11 步 provider 公式拆成两个 display，表格出处改用 `socket.go`／`transcribe.md` 短写并各加一行说明。三个分支和全部数字未丢。
- 新证据 `.bot/out/voxt10-deep-overflow.mjs`（可重跑）：第 9／11 步 × 英中 × 1440／360／390／430 px 共 16 个视图，开抽屉（`localStorage deep=1`）核对 counter、`aria-expanded=true`、无残留 `$$`、无 `.katex-error`，`.deep-body` 的 `scrollWidth ≤ clientWidth` 全部通过；结果 `.bot/out/voxt10-deep-overflow/report.json`。
- 全章扫描（同脚本 `STEPS=1..11`，`.bot/out/voxt10-deep-overflow-all/report.json`）另发现**本轮之前就存在**的 360/390 px 抽屉溢出：第 2 步 afconvert 代码行、第 3 步 1 px、第 7 步 segments 公式、第 8 步 SRT 代入表、第 10 步 `fmt.Sprintf` 代码行。代码块 `<pre>` 若无 overflow 规则，或许该由共享 CSS 统一处理。
- 协调基线 `04ded697` 不变：R1–R5 **110/110**、原十个非视觉项 **217/220**、原 #4／#5 **44/44**、原十二项 **261/264**、机制 R6 **0/22**；本跟进待复审，不自行记 GO。修后重跑 build（60 页）、transcript（无 diff）、readability（0 机械问题）、deep-check、zh-check、英中 mobile 均通过。

## 跟进二（同日，全章抽屉溢出清零，待复审）

- 按复审要求修完全章剩余 10 处抽屉溢出：第 2 步 afconvert 续行与符号表瘦身、第 3 步 `uploaded` 符号与 `Request.Bytes` 格式、第 7 步 segments 公式拆两个 display（复审更正：肇事者是公式，不是 `asr.Recognize`）、第 8 步 SRT 表并成三列、第 10 步 `fmt.Sprintf` 改 inline code 与 `socket.go` 短写。溢出脚本的 widest 探测同步修正：排除被 overflow 祖先裁剪的元素，按内容盒判断。
- 全量 88 视图（11 步 × 英中 × 1440/360/390/430 px）连续两轮 `failures` 为 0：`.bot/out/voxt10-deep-overflow-all/report.json`、`-r2/report.json`。
- 协调基线不变，整章仍 **NO-GO**：其余十步机制动画 R6 未做，抽屉修复与机械门槛不构成整章完成。build、transcript（无 diff）、readability、deep-check、zh-check、英中 mobile 重跑通过。

## 跟进三（2026-12-08，caption 回到 15 词上限，待复审）

- 复审 `80515da` 的第 9 步 caption 词数问题在后续改写中重新超标：`d43db4e5` 的三运行改写把第 9 步升到 19 词，`56d49d32` 把第 10 步从 18 词升到 24 词（`91d85bbd` 此时仍为第 9 步 14 词、第 10 步 18 词，不是回归来源）。按本轮协调的整段 15 词上限，改为第 9 步 `Three runs share one talk.srt. One fails recognition, one writes, one fails the write.`（14 词），第 10 步 `The file route keeps no history and no recording. Its log line has no text.`（15 词）；中文 caption 未变。
- 11 步英文 caption 现为 12／15／12／8／9／13／8／11／14／15／15 词，均 ≤15；每步 2 句，每句 ≤15 词。
- 重跑：`npm run build` 113 页通过；`BOOK=voxt ONLY=10 node scripts/transcript.mjs` 11 步，`transcript/voxt/file-transcription.md` 同步；`STEP=9`／`STEP=10` readability 0 机械问题；`deep-check 10`、`zh-check`、`mobile` 360／390／430 px 全过。
- 其余待复审项不变：R6 机制待按 `EVAL.md` §6 重评；本记录不自行记 GO。

## 跟进四（2026-12-08，Step 1 的 115.2 MB 补本步可感比较，待复审）

- 复审 `bd884d2` 的 P2：Step 1 末相只有 `3,600 s` 与 `115.2 MB`。`3c548aa4` 已补 `decoded = unpacked into raw sound` 的白话和「Step 2 counts the bytes」指向；本轮再补本步可感比较：`115.2 MB ≈ 29 phone photos`（按每张 4 MB），中文「115.2 MB，约 29 张手机照片」。
- 数字不再手写：组件里 `115.2` 和 `29` 都从 `VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)`、`photoCount` 与 `VOXT_TRANSCRIBE_PHOTO_MB` 推导；双语 deep 的「图上是什么」和「代入图上的数」补同一条 `115.2 ÷ 4 = 28.8 ≈ 29`，舞台与 deep 对齐。
- 重跑：`npm run build` 113 页；`BOOK=voxt ONLY=10 node scripts/transcript.mjs` 11 步，Step 1 舞台现为 `115.2 MB ≈ 29 phone photos`；`STEP=1` readability 0 机械问题；`zh-check`、`mobile` 360／390／430 px 全过。
- 本步实读打分：R5 **2/2**（115.2 MB 旁边有 `≈ 29 phone photos`，精确数保留），原 #3 **2/2**（`115.2` 与 `29` 由 `numbers.ts` 推导，舞台指向 Step 2，deep 补 `115.2 ÷ 4 = 28.8 ≈ 29`）；R2 按 `review.md:1418` 的 `00365a2` 关闭结论为 **2/2**；Step 1 易读 **R1–R5 10/10、R6 2/2，合计 12/12**；原十个非视觉项 **20/20**；原 #4/#5 **4/4** 沿用协调人早前基线（本轮未读图，不算新视觉分），原十二项 **24/24**，整章仍待复审。
- 手机与无障碍：中文手机改为 `115.2 MB，约 29 张手机照片（第 2 步）`，不再只说「29 张」；`ariaLabels[0]` 中英都补 `约 29 张 4 MB 的手机照片`／`about 29 phone photos at 4 MB each`，与桌面舞台和 deep 一致。
- 截图冷读：已拍 `/tmp/ls-d-voxt10-step1-en/s1en.png`、`/tmp/ls-d-voxt10-step1-zh/s1zh.png`、`/tmp/ls-d-voxt10-step1-zh390/s1zh390.png`；本模型无图像输入，未读 PNG，只报 DOM／transcript 与机械门结果。text 冷读（只读 transcript 的 Step 1、不打开 deep）：`decoded` 有白话、`115.2 MB` 有照片比较、来源指向 Step 2；新增洞 **0**，4 MB 一档留在 Step 2 与 deep 的「图外推导 · 未画出」表，舞台只给张数与指向。
- 记录纠偏：上一节把 caption 回归误记为 `91d85bbd`，实际第 9 步由 `d43db4e5` 升到 19 词、第 10 步由 `56d49d32` 升到 24 词；`91d85bbd` 当时仍为 14／18 词。
