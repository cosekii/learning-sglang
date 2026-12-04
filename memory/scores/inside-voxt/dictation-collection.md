# 第 25 章评分卡 · What leaves for the benchmark（为评测送出的那些话）

日期：2026-12-03（草稿，作者自评，待有图像能力的复审补完视觉项）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **评审限制：** 本模型无图像输入，PNG 未目检。R6 只记 DOM 逐相证据；原 #4 图自己说话、#5 颜色一个意思与 R6 的视觉判断标 **unrun**。因此本章**不是完成章**：`src/voxt/chapters.ts` 已把 `dictation-collection` 记为 `ready: false`，等有图像能力的复审者看过四步、补完冷读与视觉分后再改回 `true`。

材料：`src/components/voxt/DictationCollection.svelte`、双语 `src/deep/voxt-dictation-collection.{en,zh}.md`、`transcript/voxt/dictation-collection.md`、动画／几何／字号／drawer 审计 `.bot/out/voxt25-audit/report.json`（可重跑 `.bot/out/voxt25-audit.mjs`）。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 评测要三样：录音、听出来的字、最后发出去的字；成功的条目打开保存录音才有录音，失败或取消的可能留一段临时重试录音。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 2 | 打开「保存录音」，以后成功的听写才有录音；默认清理 90 天后删条目，别的保留设置会改变它。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 3 | 导出脚本只读数据库，只留做完、有字、有录音的听写，被排除的都数出来。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 4 | 本机开个页面给你挑，取消不想给的，填代号、勾同意，打成一个 zip 自己送。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |

**作者自评：** R1–R5 文本各 2（`readability` 四步 0 机械问题），R6 各 2（仅 DOM 证据），文本冷读洞 0。**#4／#5 与 R6 的视觉判断未跑**；视觉复审未完成前不记整章完成。

## 原 12 项（0 / 1 / 2）

`#4 图自己说话` 与 `#5 颜色一个意思` 需要看图，标 **unrun**；其余十项按当前树给出作者分。

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 1 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 18/20 |
| 2 | 1 | 1 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 18/20 |
| 3 | 1 | 1 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 18/20 |
| 4 | 1 | 1 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 18/20 |

- **#1 = 1（章级）**：Step 1 给出 32,000 B/s 和「不打包不离开本机」，但没有可核对的代价或问题。扣 1。
- **#2 = 1**：`benchmark`、`manifest`、`SHA-256`、`alias`、`consent`、`SQLite` 等词在图上没有同一句大白话；只在 deep 里解释。扣 1。
- **#3、#6–#12 = 2**：数字有算式或出处；Step 1／2／4 有同尺前后对比；步间相连；caption 无修辞；deep 标出构造／真实／图外；事实指到 pinned 行号；中文保留术语；deep 结构完整（一句话、图上是什么、数字或图上没画、代码里、接下来）。
- **#4／#5 unrun**：没有图像输入，需视觉复审；不能由 DOM 逐相状态代替。

## 机制动画证据（EVAL §6）

- `.bot/out/voxt25-audit.mjs`：英桌面 1440×900、中桌面 1440×900、中文 390 px × 四步 × **直开 `?step=N` 与「前一步→ArrowRight／ArrowLeft」两条入口**，共 **24 组运行、每组采相 0 与末相两个机制状态**。每步断言同一对象随相位改变：Step 1 `parts filled` 0→3；Step 2 开关 `OFF→ON`、录音格 `—→32,044`、只收 Transcribe；Step 3 判定 `…→IN/skip`、计数 `in 0→1`；Step 4 取消勾选后该行写 `left out`、`Pack · 2 selected`、zip 三件套与 SHA-256 行、`NEVER IN THE ZIP`。全部 `failures=[]`。
- 同一审计对每个采相断言文字不出 SVG 左右边界、可见 `<text>` 两两不重叠（排除装饰 `loops`）：`failures=[]`。
- 桌面 1440×900 英中逐可见 SVG 文字最低 **10.14 CSS px**（en Step 4；其余 10.52–12.24）。

## deep drawer 矩阵

- 英／中 × 桌面 1440／手机 360／390／430 px × 四步 = **32 个 drawer 状态**：`aria-expanded=true`、焦点进入面板、`.deep-body` 与页面横溢均为 **0**、无 KaTeX error；桌面另测 drawer 打开时可见 SVG 文字 ≥10 CSS px、caption ≤3 行；每个状态按 6 次 Tab 都留在面板内，Escape 关闭并把焦点还给 Deep dive 按钮。`failures=[]`。审计总计 **56 个状态**。

## 硬门

- `npm run build` **91 页**：本工作树把 `node_modules` 从共享 symlink 换成工作树内的本地副本（204 MB），标准命令不再写只读目标。
- `npx astro build --config .bot/out/astro-d.mjs` 同样 **91 页**（本地 vite cache）。
- `BOOK=voxt ONLY=25 node scripts/transcript.mjs …` 4 步 0 flag；连续两次 SHA-256 均为 `d98b2ce75a75e95774f9403f7fcb1461f85a75b4221774c25c44e747f4688766`。
- `readability` 4 步 **0 机械问题**；`deep-check 24／25／26` 均 ok；`zh-check 25` all clear。
- `mobile ONLY=25` 与中文 `STEP=1/2/3/4 LANG=zh` 在 360／390／430 px 均 **no layout breaks**；`ONLY=24`、`ONLY=26` 也通过。这些 roster 检查在 `ready` 翻成 `false` 之前跑；翻成 `false` 后，`ONLY=25` 选择器会按设计报 `no ready chapters matched`，页面本身仍由 `npm run build`（91 页）与直链审计覆盖。

## 复审修正

- **第一轮**：只把录音和 `entries.jsonl` 的 SHA-256 放进 `files`，`manifest.json` 自己不算；补上 `entries.jsonl` 的 app／标签／规则／模型／计时与 manifest 的**当前**设置快照、提示词、场景提示词和含应用信息的同意范围；90 天改为默认清理并复用 `VOXT_HISTORY_KEEP_DAYS`。
- **第二轮**：录音措辞收窄到「成功的、可导出的 Transcribe 条目」，并在 caption、脚注、双语 deep 与 MDX 写明失败或取消的条目在开关之前也可能留临时重试录音（`run.go:588-596` 的 `keepsRecording`）；Step 1 的 `44 B` 移到 Step 2（该步图上画了）；Step 3 的 `asr_status`／`llm_status` 移到标记的 `Derived · not drawn`；Step 4 图上补 `1–32 · A-Z a-z 0-9 - _` 与 `SHA-256`，并恢复 `left out`／`Pack · 2 selected` 的取消勾选结果；中文 deep 补齐导出字段与设置快照。

## 来源与边界

- 公开基线 `sglang-omni origin/main@150d01265e9ba1b2e2b39b748a2f77b86a28950d`：`Voxt/docs/dictation-collection.md`；`Voxt/scripts/collect-dictations.py`；`Voxt/internal/store/store.go:69-138`；`Voxt/internal/session/run.go:523,588-596`；`Voxt/internal/session/run_audio.go`；`Voxt/internal/settings/history.go:6-37,41-52`。
- 构造：1 秒录音、三个页面条目及勾选、五行过滤记录及计数、代号 `ljx`。真实：三样条目、默认清理与临时重试例外、只读快照与七条跳过规则、导出字段、当前设置快照与同意范围、zip 布局与边界。
- 未跑真实 Voxt、模型、上传或音频；未跑全站回归、辅助技术或主人最终验收。`ready: false` 表示草稿，待视觉复审。
