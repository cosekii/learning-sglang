# 第 31 章评分卡 · The local model servers（本机模型服务器）

日期：2026-12-07（新增章）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: true`，但视觉项 unrun。** 本模型 `Read` PNG 返回「不支持图像输入」，#4／#5 与视觉 R6 **unrun**；R6 的 DOM 机制分来自逐相状态审计，不等于看图通过。等到有图像能力的复审看过四步 early／final 后再补 #4／#5 与视觉 R6。

材料：`src/components/voxt/LocalModelServers.svelte`、双语 `src/deep/voxt-local-model-servers.{en,zh}.md`、`src/pages/voxt/ch/local-model-servers.mdx`、`transcript/voxt/local-model-servers.md`、审计 `.bot/out/local-model-servers-audit.mjs` 与 `.bot/out/local-model-servers-audit/report.json`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 语音模型不在应用身体里，是另一个程序；冷启动最多 180 秒，崩的是那个程序。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 2 | 第一次用到时，应用找到那个程序、启动它，等它说 ready；失败或 180 秒没等到就杀掉。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 3 | 每次用服务器都算一次租用；同时只跑一个语音模型，换模型要等旧的停。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 4 | 没人用满 10 分钟就停；回答沉默 15 秒就当了卡住，杀掉。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给代价：冷启动最多 180 秒，崩溃只影响服务器；不是空泛的「为什么要分开」。
- **#2 = 2**：`runtime`、`server`、`ready`、`lease`、`drain` 都在第一次出现的步里用一句话说清；`qwen3_asr_server` 是代码名，不要求读者先懂。
- **#3 = 2**：180 秒、5 秒、10 分钟、15 秒、250 毫秒、5／3 秒都有来源行；台上每个数字都能在 deep 的 `代码里` 找到。
- **#6 = 2**：第 3 步把 A 的 2→1→0 次租用画在同一对象上；第 4 步把「没人用」和「回答沉默」画成两条独立的时间条，不混成一条。
- **#7 = 2**：第 1 步问模型在哪里跑，第 2 步启动，第 3 步租用与换模型，第 4 步结束；末步收回到第 4／10／11／30 章。
- **#8 = 2**：caption 和台上文字只讲机制与数字，没有钩子或金句。
- **#9 = 2**：deep 明说 draft 模型、内存预算记账和 Local models 页面不在图上。
- **#10 = 2**：`Locate`、`spawn`、`waitReady`、`acquire`、`retire`、`waitDrained`、`armIdle`、`transcribe` 的 stall、`stop` 都有 `文件:行号`。
- **#11 = 2**：中文自写，`runtime`、`ready`、`lease`、`drain` 等术语保留英文。
- **#12 = 2**：deep 每步有「图上是什么／代入图上的数／代码里／接下来」；`On the stage` 与舞台文字逐句对过。
- **#4／#5 unrun**：需有图像能力的复审看四步 early／final；DOM 状态不能代替。

## 机制动画证据（EVAL §6）

- `.bot/out/local-model-servers-audit.mjs`：英桌面 1440、中桌面 1440、中文 390 × 四步 × `?step=N`／前一步→ArrowRight（第 1 步只有直开），共 **21 组运行**，每组采相 0 与末相（4／5／5／5），断言 `data-animation-step`、末相和至少一处文字变化；可见文字不出 SVG 边界、不重叠。`failures=[]`，截图在 `.bot/out/local-model-servers-audit/`。
- `BOOK=voxt ONLY=31 node scripts/transcript.mjs` 4 步 0 flag；`deep-check 31` ok；`zh-check ONLY=31` ok／all clear；`readability ONLY=31` 0 mechanical problem；`mobile ONLY=31` 与 `STEP=1..4 LANG=zh` 在 360／390／430 px 均 no layout breaks。
- 桌面字号未逐个实测；手机中文字号门通过。视觉项仍待复审。

## 来源与边界

- 公开基线 `sglang-omni origin/main@4c9e486a1d`：`Voxt/internal/omni/runtime.go:21-34,69-70,76-98,101-102,164-230,232-269,337-...`；`server.go:74-121,232-292,358-...`；`process.go:57-176,191-215`；`final.go:117-120,140-180`。
- 构造：进程号、0.4 秒 ready 回答、时钟时刻、A／B 两个模型。真实：180 秒启动、5 秒 BeforeLoad、10 分钟空闲、250 毫秒心跳、15 秒卡住、5／3 秒停止阶梯、一次一个语音模型。
- 未跑真实 Voxt、模型、音频；未跑全站回归、辅助技术或主人最终验收。视觉项仍待有图像能力的复审。
