# 第 12 章评分卡 · Full-duplex strategies and measurement

日期：2026-11-28（lane k1 Omni-16 修复轮，自评文本冷读，模型无图像输入）。八步改为逐相机制动画（`PHASE_COUNTS [6,5,7,6,7,7,7,8]`、1400 ms 相位 + 1800 ms 间歇循环、LoopProgress、reduced-motion 直跳末相；与 Omni 01／03／04／06／07／08／09／10 同型脚手架），同轮合并 Omni-20（Step 3 的 pacer／unread queue 上图为第四个 DROP 框）、Omni-56（Step 7 的 `first output` 标签移到真实端点 x=570 居中）、Omni-57（Step 8 的 R→N 等待段改灰虚线并标 `no new ASR word yet`，蓝色只留 N 之后）。R1–R5 沿用上一轮 80/80 文本评审；本表补 R6 自评与易读／原分自评，协调固定复审裁定前不记最终 GO。

| 步 | R1–R5 /10 | R6 自评 | 易读自评 | R1 小学生复述 | 原分自评 /24 | 已知文本洞 | 日期 |
|---|---:|---:|---:|---|---:|---:|---|
| 1 | 10 | 2 | 12 | 服务器交出 2.0 秒声音，播放器只播了 1.2 秒，另有 800 ms 已不在服务器队列里。 | 24 | 0 | 2026-11-28 |
| 2 | 10 | 2 | 12 | 三种系统都能处理纠正：按轮次回答、三个服务接力，或一个模型自己选听或说。 | 24 | 0 | 2026-11-28 |
| 3 | 10 | 2 | 12 | 服务器删掉还拿着的旧工作（连没送出的输出也算）并挡住迟到输出，但收不回已交付声音。 | 24 | 0 | 2026-11-28 |
| 4 | 10 | 2 | 12 | Qwen 按交付和播放位置的较小者裁切，在 1.2 秒留下 18 个 token 位置。 | 24 | 0 | 2026-11-28 |
| 5 | 10 | 2 | 12 | cascade 留下声音在切点前已经结束的所有句子，所以只剩第 1 句。 | 24 | 0 | 2026-11-28 |
| 6 | 10 | 2 | 12 | MiniCPM-o 只留完整的一秒单元，因此留下 unit 0，删掉听过 200 ms 的 unit 1。 | 24 | 0 | 2026-11-28 |
| 7 | 10 | 2 | 12 | 服务器的 200 ms 是接纳加首输出，不说明何时播放或停答。 | 24 | 0 | 2026-11-28 |
| 8 | 10 | 2 | 12 | 旧回答在打断开始 1.3 秒后停止，新 ASR 词在打断结束 1.1 秒后出现；中间灰色虚线就是干等。 | 24 | 0 | 2026-11-28 |

机制矩阵（`.bot/out/omni16-steps1-8-audit.mjs`，report.json 与 45 张 PNG 在 `.bot/out/omni16-steps1-8-audit/`；模型无图像输入，未肉眼读图，PNG 主人可直接看）：8 步 × {英桌面、中桌面、中 390 px} × {direct、前步 ArrowRight 入口}（Step 1 只 direct）共 **45 状态、0 失败**：counter 全为 `0N / 08`、`data-animation-step/final` 身份全对、相位 0→final 可见文字逐步增加、最低 **11.760 CSS px**，重叠、SVG 出界、页面横溢均为 0。首轮 17 处失败：探针在 300 ms 淡入淡出未稳定时采样（相位 0 把淡出中的文字计入、末相漏计淡入中的文字）加 450 ms 稳定等待后消失；中文手机 s3／s4 标题与 `循环` 标记相碰，缩短为「图设一道删除边界」「1/3 · Qwen3-Omni」后全绿。

门（dev server 自起在 4350）：`npm run build` 71 页 rc=0；`BOOK=omni ONLY=12` transcript 静默（无 CLIPPED／OVERLAP／RULE），两次重生成 SHA-256 均为 `99612ec4…c853`（2,336 词）随教程提交入库；readability 8 步 0 机械问题；`BOOK=omni node scripts/deep-check.mjs 12` ok；`BOOK=omni ONLY=12 zh-check` all clear；mobile 英 + `LANG=zh` 中 360/390/430 均 no layout breaks；中文 8 步逐步 `STEP=M LANG=zh` 字号门全过；`git diff --check` 干净。只跑目标章检查，未跑全站回归、真实模型、FDB、GPU 或音频评测。

**当前状态：Omni-16／20／56／57 作者修复完成，待协调固定复审，不提前核销。** Omni-28（realtime 连接层）、Omni-55（cascade 公式空集默认值）、Omni-02 本章小字复核与共享 ML-21／22 不动。

---

## 协调固定复审（2026-12-20 07:10）：Step 10 与 Ch.13 handoff scoped GO

- 固定 k1 `e6e8deb0416270dd065b7036f6321a52bb5e8c92`；只审 Step 10、Step 9→10 与 Ch.12→13 handoff，各 **12/12、24/24、0 内容洞、0 最终显示洞 scoped GO**。Omni-28 的 Step 10 范围通过，其余范围不关闭；不扩 Steps 1–9、Ch.13、更晚提交或全章。
- 独立 build **144 页**、目标 readability/deep/zh/英中 360、390、430 px 全过；transcript 双跑同 SHA `4a95bbdcc53c971a62e2453097921e5d33e5e70abbcb1f695b1ecc948703c46e`（10 steps、0 flags）。最终审计 **13 entries、65 stage states（含 2 reduced）＋8 deep states、failures=[]**，中英文代表图已目检。
- Step 10 保留旧首输出迟到触发 `lateReplyDueToPreemptedBargeIn`、对 FDB `L-S=1.3` 与 `L-W=0.3` 作差得到本例 **1.0 s**，且只把它称作指标外边界而非第二个统一 `bargein_count`；Ch.13 Step 1 接住同一 late reply，并明确内部 barge-in server cost 仍缺统一公开值。
- 独立 cold/source 复核因 API key 未授权未运行，不记教程失败；真实儿童冷读、真实模型／音频解码／GPU／realtime session 验证未运行。证据 `state/coord-1220-0510-review/k1-audit/`、`k1-zh-shots/`、`decisions.tsv`。

## 2026-11-26 评审记录（上一轮）

日期：2026-11-26。本轮终审 `0a7b279` 的三项返工。R1–R5 沿用协调人的全章文本评审，并复读改动的第 5、8 步；第 8 步无效样例修正后，R5 恢复满分。R6、原 #4「图自己说话」、#5「颜色一个意思」和 #6「前后对比」仍需截图冷读。当前模型和独立文本冷读者都不能读取图片，因此不给 R6、易读总分或原分 `/24`，也不记最终完成。

本轮材料：`/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-ylivnoee/opencode/ls-k1-omni12-review/`。其中有第 5、8 步的 8 张中英桌面／390 px 手机舞台图和 4 张双语深入讲解图。浏览器另完成桌面坐标、SVG 文字边界和深入讲解 DOM 检查；这些检查不代替 PNG 视觉评分。

| 步 | R1–R5 /10 | R6 | 易读总分 | R1 小学生复述 | 原分 /24 | 已知文本洞 | 待评项 | 日期 |
|---|---:|---:|---:|---|---:|---:|---|---|
| 1 | 10 | — | — | 服务器交出 2.0 秒声音，播放器只播了 1.2 秒，另有 800 ms 已不在服务器队列里。 | — | 0 | R6、#4–#6 目测 | 2026-11-26 |
| 2 | 10 | — | — | 三种系统都能处理纠正：按轮次回答、三个服务接力，或一个模型自己选听或说。 | — | 0 | R6、#4–#6 目测 | 2026-11-26 |
| 3 | 10 | — | — | 服务器删掉还拿着的旧工作并挡住迟到输出，但收不回已交付声音。 | — | 0 | R6、#4–#6 目测 | 2026-11-26 |
| 4 | 10 | — | — | Qwen 按交付和播放位置的较小者裁切，在 1.2 秒留下 18 个 token 位置。 | — | 0 | R6、#4–#6 目测 | 2026-11-26 |
| 5 | 10 | — | — | cascade 留下声音在切点前已经结束的所有句子，所以只剩第 1 句。 | — | 0 | R6、#4–#6 目测 | 2026-11-26 |
| 6 | 10 | — | — | MiniCPM-o 只留完整的一秒单元，因此留下 unit 0，删掉听过 200 ms 的 unit 1。 | — | 0 | R6、#4–#6 目测 | 2026-11-26 |
| 7 | 10 | — | — | 服务器的 200 ms 是接纳加首输出，不说明何时播放或停答。 | — | 0 | R6、#4–#6 目测 | 2026-11-26 |
| 8 | 10 | — | — | 旧回答在打断开始 1.3 秒后停止，新 ASR 词在打断结束 1.1 秒后出现。 | — | 0 | R6、#4–#6 目测 | 2026-11-26 |

**当前状态：assigned-review-fixes-verified / owner-visual-review-pending。** R1–R5 为 80/80。R6、原 #4–#6 均未完成截图冷读，不记 R6 分数、8/8 步易读 12/12、原分 24.00/24、零显示洞或 `complete-under-EVAL` 结论。

## 本轮三项返工终审

- 第 8 步使用 `S=3.0`、`R=4.5`、`L=4.3`、`N=5.6`，所以 `L−S=1.3 s`、`N−R=1.1 s`，且 `L<R`，旧声音没有覆盖 R，不再落入 `speaking_at_end`。`numbers.ts`、MDX、双语深入讲解、transcript 与本评分卡一致。
- 桌面坐标与数值一致：`S=80`、`R=380`、`L=340`、`N=600`。用户纠正结束于 380，旧声音结束于 340，新 ASR 词从 600 开始；新回答矩形结束于 690，仍在 720 宽的 SVG 内。
- 第 8 步首次写出 `Full-Duplex Bench (FDB) v1.0`，并用大白话说明它给录下的语音评分；stage、MDX、双语深入讲解和 transcript 一致。
- 第 5 步双语深入讲解明确写出回答句间无空档，第 2 句跨 `1.0–2.0 s`；stage 与 MDX 也保留同一说明。
- 独立文本冷读确认三项修复，没有发现残留的 `R=4.0`、`N=5.1` 或新 R1–R5 内容问题。`0a7b279` 已包含教程源码修复，本轮没有重复改写。

## 视觉边界

- 八步各只有一张静态场景，没有步内相位或循环。静态结构已经核对，但 R6 仍需截图冷读，不能仅凭组件结构记分。
- 原 #4–#6 的直接标签、图例、同布局对照和几何结构已核对，但 PNG 目视未完成，本轮不给这些项打分。
- 颜色说明按各步自己的图例核对。第 7 步蓝色是 ready→admitted，橙色是 admitted→first output，不能沿用其他步骤的「回答／保留项」解释。

## 验证记录

- `npm run build`：60 页，通过。
- `BOOK=omni ONLY=12 npm run transcript -- http://localhost:4323/learning-sglang`：8 步，无布局问题，无生成差异。
- `BOOK=omni ONLY=12 npm run readability`：8 步，0 机械问题。
- 英文和中文 `BOOK=omni ONLY=12 npm run mobile -- http://localhost:4323/learning-sglang`：360、390、430 px 均无布局断裂；中文第 5、8 步的字号硬门也分别通过。
- `BOOK=omni node scripts/deep-check.mjs 12` 与 `BASE=http://localhost:4323/learning-sglang BOOK=omni ONLY=12 node scripts/zh-check.mjs`：通过。
- 第 5、8 步的 4 个双语深入讲解 DOM 视图均打开成功，必需文本齐全，无残留 `$`、KaTeX 错误或横向溢出。
- 桌面与手机的第 5、8 步必需文本都在真实 SVG 中，文字未超出所属 SVG；桌面时间线坐标经浏览器读取确认。
- 只运行目标章检查，没有运行全站回归、真实模型、FDB、GPU benchmark 或音频质量评测。代码出处固定到 `sglang-omni origin/main@9725235249df851281d4dc62a04b2d34b02ac0fe`。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Step 1 只渐亮构造的 G／D／H 结果，Step 9 只渐亮回顾卡，不再显示 `loops／循环`；其余正常机制步保留，九步在 reduced-motion 下都隐藏徽标。底层演示未改。
- general reviewer 给第 7–12 章 **scoped GO**。本组审计 **100 entries**，本章占 **18 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把上述静态结果重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。

## 2026-12-17 · Omni-75 Step 2 首现定义（lane k1）

- 只评 Step 2 与 Step 1→2→3 接缝。VAD 检测语音、800 ms 静音结束一轮、full duplex 在回答时仍接收一秒单元、模型每秒选择听或说，均在舞台上出现；双语 deep 标明 800 ms 时间轴没有重画，来源为 Learning SGLang Ch. 21 Step 1。
- general reviewer 终审 **scoped GO：R1–R6＝12/12、原十二项＝24/24、内容洞 0、最终显示洞 0、生成 artifact 洞 0**。R2 按仓库的并列机制地图规则评分：本步只回答哪三种替代方案处理同一次打断，卡片逐相出现。
- R1 小学生复述：「三种设计收到同一句纠正：一种等 800 ms 安静，一种让三个服务接力，一种回答时仍每秒听声音并自己选听或说。」
- 定向矩阵 **48 reports、192 DOM states**，覆盖英中桌面、英中三宽手机、direct／previous、normal／reduced-motion、双语抽屉和章间接缝；`rowsWithFailures=[]`、`finalContentFailures=[]`、`drawerContractFailures=[]`。英文 430 px controls 底边 **836.5 px**，中文 390 px 为 **792.40625 px**，最低可见字约 **11 CSS px**。
- build **139 页**；transcript 连跑同 SHA-256 `269372738d43e3b3804290c9ba547c73629763e2ab0e987336662582a0846154`；Step 2 readability **0 mechanical problems**；deep-check **ok（9 steps）**；zh-check **all clear**；英中目标 mobile 均 **no layout breaks**；`git diff --check` 通过。
- 证据 `.bot/out/omni75-review/matrix-summary.json`；代表图 `.bot/out/omni75-after/s2-en-430.png`。当前模型和 reviewer 均无图像输入，未目检或声称视觉通过。真实儿童冷读、真实模型／GPU／realtime session、辅助技术和全站回归未运行。Omni-75 作者范围完成，finding 保持开放等协调固定复审。

## 2026-12-19 · Omni-28 Step 10 realtime 连接生命周期（lane k1）

- 只评新增的 Step 10、Step 9→10 接缝、Step 10→Ch.13 Step 1 交棒，以及 Ch.20 对本步 WebSocket 定义的回指。既有 Steps 1–9 的编号不变，Ch.20 保持 `ready:false`。Omni-28 的作者范围完成，finding 保持开放等协调固定复审。
- R1 小学生复述：「打开连接后，服务器保存一个 session；清理完又把它删掉。另一个满员例子里，已有 128 个 session，所以新连接被 503 拒绝。」
- general reviewer 首轮只看到生成前的旧 transcript，给 NO-GO；当前 Chapter 12 双跑同 SHA、Chapter 20 重生成后，同一 reviewer 终审 **scoped GO：R1–R6＝12/12、原十二项＝24/24、内容洞 0、最终显示洞 0、生成 artifact 洞 0**。
- `.bot/out/omni28-step10-audit/report.json` 为 **21 entries、65 stage states（含 1 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0。覆盖英中桌面与三宽手机、direct／previous、七相、双语抽屉、ARIA、几何和实际字号。最低可见字 **10.7604 CSS px**，最大手机 controls 底边 **840.421875 < 844**。负控把期望 session ID 改错，得到 **65** 个预期舞台失败并以 1 退出；恢复后再次全过。
- build **144 页**；Chapter 12 transcript 连跑同 SHA-256 `4a95bbdcc53c971a62e2453097921e5d33e5e70abbcb1f695b1ecc948703c46e`、10 steps、0 flags；Chapter 20 transcript SHA-256 `cb2410d26591bab18b1494a7042fc7ac28000ee69592094d8d7059e0d45a375d`、4 steps、0 flags。Step 10 readability **0 mechanical problems**；deep-check **ok（10 steps）**；zh-check **all clear**；英中目标 mobile 均 **no layout breaks**；`git diff --check` 通过。
- 代表图 `.bot/out/omni28-step10-audit/s10-zh-390-direct-p6.png`。当前模型和 reviewer 均无图像输入，未目检或声称视觉通过。真实儿童冷读、真实模型／GPU／realtime session、辅助技术和全站回归未运行。

| 步 | R1–R5 /10 | R6 | 易读 /12 | R1 小学生复述 | 原分 /24 | 内容洞 | 最终显示洞 | 日期 |
|---|---:|---:|---:|---|---:|---:|---:|---|
| 10（含 Step 9→10 与 Ch.13 接缝） | 10 | 2 | 12 | 打开连接后服务器保存一个 session，清理后删除；满 128 个时另一个新连接被 503 拒绝。 | 24 | 0 | 0 | 2026-12-19 |
