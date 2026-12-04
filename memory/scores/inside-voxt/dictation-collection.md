# 第 25 章评分卡 · What leaves for the benchmark（为评测送出的那些话）

日期：2026-12-03（第三轮修正后）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **视觉项限制：** 本模型没有图像输入；`Read` 直接返回 `this model does not support image input`。可用的 `pstack-reviewer` 模型配置不存在，`general` 子代理返回 `NO_IMAGE_INPUT`。因此原 #4 图自己说话、#5 颜色一个意思与 R6 的视觉判断仍 **unrun**；这一项必须由有图像能力的复审者看过 `.bot/out/voxt25-audit/` 里每步的 early/late 图后补上。其余项已在本树按真实 DOM／几何与机械门给出。

材料：`src/components/voxt/DictationCollection.svelte`、双语 `src/deep/voxt-dictation-collection.{en,zh}.md`、`transcript/voxt/dictation-collection.md`、审计 `.bot/out/voxt25-audit/report.json`（可重跑 `.bot/out/voxt25-audit.mjs`，含每步 early/late 截图）。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 评测要三样：录音、听出来的字、最后发出去的字；成功条目的录音 90 天后被清理，要赶在那之前导出。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 2 | 打开「保存录音」，以后成功的听写才有录音；默认清理 90 天后删条目，别的保留设置会改变它。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 3 | 导出脚本只读数据库，只留做完、有字、有录音的听写，被排除的都数出来。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 4 | 本机开个页面给你挑，取消不想给的，填代号、勾同意，打成一个 zip 自己送。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |

**作者自评：** R1–R5 文本各 2（`readability` 四步 0 机械问题），R6 各 2（仅 DOM 逐相证据），文本冷读洞 0。**#4／#5 与 R6 的视觉判断未跑**；视觉复审由有图像能力的复审者补。

## 原 12 项（0 / 1 / 2）

原 #4 与 #5 需要看图，标 **unrun**；其余十项按当前树给出作者分。

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：Step 1 的 caption 现在给出可核对的代价：默认清理 90 天后删掉成功条目的录音，过期前要导出。
- **#2 = 2**：`benchmark` 在 Step 1 脚注有白话；Step 3 舞台把 `SQLite` 换成「内存中的副本」；Step 4 脚注解释 `manifest = 清单`、`SHA-256 = 文件指纹`、`alias = 昵称／1–32 字母数字 -_`、`consent = 同意分享`。
- **#3、#6–#12 = 2**：数字有算式或出处；Step 1／2／4 有同尺前后对比（含第 4 步 3 条→2 条的取消勾选结果）；步间相连；caption 无修辞；deep 标出构造／真实／图外；事实指到 pinned 行号；中文保留术语；deep 结构完整。
- **#4／#5 unrun**：需有图像能力的复审看 early/late 图；不能由 DOM 状态代替。

## 机制动画证据（EVAL §6）

- `.bot/out/voxt25-audit.mjs`：英桌面 1440×900、中桌面 1440×900、中文 390 px × 四步 × **直开 `?step=N` 与「前一步→ArrowRight／ArrowLeft」两条入口**，共 **24 组运行、每组采相 0 与末相两个机制状态**，并保存每组的 early/late PNG。
- 每步断言同一对象随相位改变：Step 1 `parts filled` 0→3；Step 2 开关 `OFF→ON`、录音格 `—→32,044`、只收 Transcribe；Step 3 判定 `…→IN/skip`、计数 `in 0→1`；Step 4 取消勾选后该行写 `left out`、Pack 由 `3 selected` 变 `2 selected`、zip 三件套与 SHA-256 行、`NEVER IN THE ZIP`。审计对 Step 4 同时断言 **early 是 3、不是 2；late 是 2**，并断言 `left out` 只在 late 出现。全部 `failures=[]`。
- 同一审计对每个采相断言文字不出 SVG 左右边界、可见 `<text>` 两两不重叠（排除装饰 `loops`）：`failures=[]`。
- 桌面 1440×900 英中逐可见 SVG 文字最低 **10.14 CSS px**（en Step 4；其余 10.52–12.24）。

## deep drawer 矩阵

- 英／中 × 桌面 1440／手机 360／390／430 px × 四步 = **32 个 drawer 状态**：`aria-expanded=true`、焦点进入面板、`.deep-body` 与页面横溢均为 **0**、无 KaTeX error；桌面另测 drawer 打开时可见 SVG 文字 ≥10 CSS px、caption ≤3 行；每个状态按 6 次 Tab 都留在面板内，Escape 关闭并把焦点还给 Deep dive 按钮。`failures=[]`。审计总计 **56 个状态**。

## 硬门（当前树，`ready: true`）

- `npm run build` **91 页**（本工作树 `node_modules` 是本地副本，标准命令不再写只读目标）。
- `BOOK=voxt ONLY=25 node scripts/transcript.mjs …` 4 步 0 flag；连续两次 SHA-256 均为 `44b2d2509d2a5064a8ba21eae410aa65a7669a5104de62d3b308b618c06059f4`。
- `BOOK=voxt ONLY=25 npm run readability` 4 步 **0 机械问题**；`BOOK=voxt node scripts/deep-check.mjs 24／25／26` 均 ok。
- `BOOK=voxt ONLY=25 node scripts/zh-check.mjs` **all clear**。
- `BOOK=voxt ONLY=25 npm run mobile` 与中文 `STEP=1/2/3/4 LANG=zh` 在 360／390／430 px 均 **no layout breaks**；`ONLY=24`、`ONLY=26` 也通过。
- 章节 `ready: true` 已恢复；Ch.24 Step 4 的 `Next` 指向本章的链接因此可用（`StepControls` 不再隐藏）。

## 复审修正

- **第一轮**：只把录音和 `entries.jsonl` 的 SHA-256 放进 `files`；补上导出字段、当前设置快照、提示词与含应用信息的同意范围；90 天改为默认清理并复用 `VOXT_HISTORY_KEEP_DAYS`。
- **第二轮**：录音措辞收窄到成功的、可导出的条目并在各处写明失败／取消的临时重试例外；Step 1 的 `44 B` 移到 Step 2；Step 3 状态移到 `Derived · not drawn`；Step 4 图上补 alias 规则、SHA-256 与 `left out`／`2 selected`；中文 deep 补齐导出字段与快照。
- **第三轮**：Step 4 的 Pack 计数按相位推导（取消前 3、取消后 2），审计同时断言 early 3 与 late 2；Step 2 的 `0 recordings` 改为 `0 permanent recordings` 并写明临时重试例外；Step 1 加 90 天清理的动机与 `benchmark` 白话；Step 3 去掉 `SQLite` 舞台术语；Step 4 脚注解释 manifest／SHA-256／alias／consent；修正两处脚注与图形相交；恢复 `ready: true` 并重跑全部 gate。

## 来源与边界

- 公开基线 `sglang-omni origin/main@150d01265e9ba1b2e2b39b748a2f77b86a28950d`：`Voxt/docs/dictation-collection.md`；`Voxt/scripts/collect-dictations.py`；`Voxt/internal/store/store.go:69-138`；`Voxt/internal/session/run.go:523,588-596`；`Voxt/internal/session/run_audio.go`；`Voxt/internal/settings/history.go:6-37,41-52`。
- 构造：1 秒录音、三个页面条目及勾选、五行过滤记录及计数、代号 `ljx`。真实：三样条目、默认清理与临时重试例外、只读快照与七条跳过规则、导出字段、当前设置快照与同意范围、zip 布局与边界。
- 未跑真实 Voxt、模型、上传或音频；未跑全站回归、辅助技术或主人最终验收。视觉项仍待有图像能力的复审。
