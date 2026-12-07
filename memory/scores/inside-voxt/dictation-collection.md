# 第 25 章评分卡 · What leaves for the benchmark（为评测送出的那些话）

日期：2026-12-07（第五轮修正后）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿）。** 按复审要求，本章在有图像能力的复审者看过每步 early/late 图、补完 #4／#5 与视觉 R6 之前不标 ready。本模型 `Read` PNG 返回 `this model does not support image input`；`pstack-reviewer` 模型配置不存在；`general` 子代理返回 `NO_IMAGE_INPUT`。因此视觉项仍 **unrun**，本章不是完成章。
>
> 下面的机械门与 DOM 证据是在 `ready: true` 的临时树上跑的，用来确认内容本身；最终树只把 roster 标志改回 `false`，组件、deep、MDX、transcript 与跑门时逐字节一致。`ONLY=25` 的 roster 选择器在最终树上会按设计报 `no ready chapters matched`。

材料：`src/components/voxt/DictationCollection.svelte`、双语 `src/deep/voxt-dictation-collection.{en,zh}.md`、`transcript/voxt/dictation-collection.md`、审计 `.bot/out/voxt25-audit.mjs` 与 `.bot/out/voxt25-audit/report.json`（Step 4 英中桌面与中文 390 px × direct／previous × 全部 0–5 相，共 6 组、36 张截图；逐相断言高亮对象与 zip 几何）。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 评测要三样：录音、听出来的字、最后发出去的字；默认清理 90 天后删记录和录音，按条数也可能更早。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 2 | 打开「保存录音」，以后成功的听写才有录音；默认清理 90 天后删条目，别的保留设置会改变它。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 3 | 导出脚本只读数据库，只留做完、有字、有录音的听写，被排除的都数出来。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 4 | 本机开个页面给你挑，取消不想给的，填代号、勾同意，打成一个 zip 自己送。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |

## 原 12 项（0 / 1 / 2）

原 #4 与 #5 需要看图，标 **unrun**；其余十项按当前树给出作者分。

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：Step 1 现在给出可核对的默认清理代价：90 天或按条数，且清理可以关掉；90 天规则在第一次出现时就解释。
- **#2 = 2**：`benchmark` 在 Step 1 脚注有白话；Step 3 舞台把 `SQLite` 换成「内存中的副本」；Step 4 脚注解释 `manifest`／`SHA-256`／`alias`／`consent`。
- **#10 = 2（本轮修正）**：`entries.jsonl` 的时间字段改为 `audio_ms`／`sent_ms`／`asr_ms`／`llm_ms`／`total_ms`，补上 `created_at`、`delivery`、`audio` 归档路径与 `audio_sha256`；Step 1 的构造例标为 `final`／`applied`，并写明 `salvaged`／`failed`／`off` 的回退；设置声明收窄为「没有逐条提示词或完整整理设置快照」，历史仍保留 provider／模型 id、规则、DSP 和 gain。
- **#12 = 2（本轮冷读）**：逐句把双语 deep 的 `On the stage` 与四步实际舞台对照：Step 1 的三格、计数与清理行，Step 2 的开关、录音格与清理条，Step 3 的数据库框、五行、计数和两条补充说明，Step 4 的页面三行、代号、同意、Pack 计数、zip 三件套和「永远没有」都逐项对上；Step 3 补上先前漏写的两条补充说明，Step 4 补上 zip 外层文件夹。
- **#3、#6–#9、#11 = 2**：数字有算式或出处；Step 1／2／4 有同尺前后对比（含 3 条→2 条的取消勾选结果）；步间相连；caption 无修辞；deep 标出构造／真实／图外；中文保留术语。
- **#4／#5 unrun**：需有图像能力的复审看 early/late 图；不能由 DOM 状态代替。
- **Step 4 R6（DOM）= 2/2 的依据**：高亮框逐相落在本相变化的对象上——页面卡（0）、被取消勾选的第 2 行（1）、代号 + 同意（2）、Pack（3）、zip 面板（4）、`NEVER IN THE ZIP`（5）；桌面与手机四个陈旧目标（手机第 1 相指错行、第 5 相指到设置行、zip 高度仍旧 300／240、桌面第 2 相短于同意框）已修，审计逐相比对 `.motion-focus` 的 x／y／w／h，并用旧高度做负控。

## 机制动画证据（EVAL §6）

- `.bot/out/voxt25-audit.mjs`：英桌面 1440×900、中桌面 1440×900、中文 390 px × Step 4 × **直开 `?step=4` 与「第 3 步→ArrowRight」两条入口**，共 **6 组运行**，每组采齐 **相 0–5**（6/6）。
- 每组逐相断言：`data-animation-step=3`、`data-animation-final-phase=5`、计数器 `4 / 4`、中文组不出现英文占位符、英文组不出现中文占位符。
- 逐相文本：相 0 没有 `left out`／`没选`；相 1 出现本语言的未勾选行标签，且高亮框包含它；相 2 出现 `ljx` 与同意行并落在同一高亮框；相 3 出现 `Pack · 2 selected`／`打包 · 选 2 条`；相 4 文件夹名称按语言出现且排在 `audio/<id>.wav` → `entries.jsonl` → `manifest.json` 之前，`设置：`／`settings:` 也在框内；相 5 出现 `NEVER IN THE ZIP`／`ZIP 里永远没有`。
- 几何：逐相把 `.motion-focus` 的 x／y／w／h 与独立常量比对（桌面 zip 焦点 `416,76,288,334`，底 410；手机 `11,456,278,328`，底 784），并要求相 4 焦点包含 zip 面板文字、底部不短于 zip 底边（桌面 406、手机 780）。负控用旧高度（桌面 308、手机 248）重跑同一检查，必须报错；本轮负控两处均报 `focus != expected` 与 `focus bottom < zip bottom`。
- 回归检查一并保留：每相标题、相 0 的 `Pack · 3 selected`／`打包 · 选 3 条`、相 4 之前不出现文件夹、可见 `<text>` 两两不重叠、文字不越出 SVG 边界。六项负控（旧 zip 高度、缺标题、相 0 仍是 Pack 2、相 0 提前出现文件夹、人工重叠、越界）均按预期报错。
- 其余三步沿用 12-03 的四步 × 三视口 × 两入口 **24 组** 机制证据：Step 1 `parts filled` 0→3 与清理行出现，Step 2 开关 `OFF→ON`、录音格 `—→32,044`，Step 3 判定 `…→IN/skip`、计数 `in 0→1`。
- 桌面 1440×900 逐可见 SVG 文字最低沿用 12-03 的 **10.14 CSS px**；本轮只移动同字号 11 px 的 mono 行与高亮框，未加新字号。中文手机 Step 4 的 `≥10 CSS px` 门本轮重跑通过。

## deep drawer 矩阵

- 英／中 × 桌面 1440／手机 360／390／430 px × 四步 = **32 个 drawer 状态**：`aria-expanded=true`、焦点进入面板、`.deep-body` 与页面横溢均为 **0**、无 KaTeX error；桌面另测 drawer 打开时可见 SVG 文字 ≥10 CSS px、caption ≤3 行；每个状态按 6 次 Tab 都留在面板内，Escape 关闭并把焦点还给 Deep dive 按钮。`failures=[]`。审计总计 **56 个状态**。

## 硬门（临时 `ready: true` 树）

- 本线 `node_modules` 指向主 checkout 的只读软链，`npm run build` 会写 `node_modules/.vite` 而失败；改用临时配置 `npx astro build --config .bot/out/astro-d25.mjs`（`vite.cacheDir` 指向 `.bot/out/vite-cache-d25`）通过，**102 页**。
- `BOOK=voxt ONLY=25 node scripts/transcript.mjs <base>` 4 步 0 flag；连续两次 SHA-256 均为 `f1836e40d273daf7ddb1dd1f65325d6100ba539c6c9545e71ac27bce907807fa`。
- `BOOK=voxt node scripts/deep-check.mjs 25` ok（4 steps）；`BASE=<base> BOOK=voxt ONLY=25 node scripts/zh-check.mjs` ok／all clear；`BOOK=voxt ONLY=25 node scripts/readability.mjs` 4 步 **0 mechanical problem**。
- `BOOK=voxt ONLY=25 node scripts/mobile.mjs <base>` 与 `BOOK=voxt ONLY=25 STEP=4 LANG=zh node scripts/mobile.mjs <base>` 在 360／390／430 px 均 **no layout breaks**。
- 最终树 `ready: false`：上述不断言 roster 的检查（临时配置 build、直链审计）仍成立；`ONLY=25` 的 roster 选择器按设计跳过本章。

## 复审修正

- **第一轮**：哈希只覆盖录音与 `entries.jsonl`；补导出字段、当前设置快照、提示词与含应用信息的同意范围；90 天改为默认清理并复用 `VOXT_HISTORY_KEEP_DAYS`。
- **第二轮**：录音措辞收窄到成功的可导出条目并写明失败／取消的临时重试例外；44 B 移到 Step 2；状态移到 `Derived · not drawn`；Step 4 图上补 alias 规则、SHA-256 与 `left out`／`2 selected`。
- **第三轮**：Pack 计数按相位 3→2，审计断言 early 3／late 2；`0 recordings` 改为 `0 permanent recordings`；加 90 天动机与 `benchmark` 白话；去掉 `SQLite` 舞台术语；脚注解释 manifest／SHA-256／alias／consent；修两处脚注相交。
- **第四轮**：Step 1 的 90 天改为「默认清理删记录和录音，或按条数更早，清理可关」；Step 1 构造例标为 `final`／`applied` 并写明 `salvaged`／`failed`／`off`；`entries.jsonl` 字段名与 `record()` 额外字段修正；设置声明收窄到「无逐条提示词或完整快照」；摘要改为只打印非零原因；MDX 中文改为「被排除的记录」；Step 2 的 Next 改为「存下的录音决定可导出行，数据库随时能读」；deep 的 `On the stage` 去掉不存在的 bracket 与舞台没有的细节，ARIA 同步；按复审要求最终 `ready: false`。
- **第五轮**：按源码 `write_bundle`（`collect-dictations.py:322-365`，文件夹名在 `:330`）把 zip 画成**一个文件夹** `voxt-history-<alias>-<time>/`，里面放 `audio/<id>.wav`、`entries.jsonl`、`manifest.json`；桌面和手机舞台、ARIA、双语 deep、MDX 与 `numbers.ts` 注释同步；deep Step 3 的 `On the stage` 补上舞台原有的两条补充说明（别的测试也计数、数据库只复制进内存）。源码复核仍以 `collect-dictations.py` 的 `SKIP_REASONS`、`snapshot_db`、`write_bundle` 为准。
- **第六轮（复审几何／审计跟进）**：按复审实测修正 Step 4 的 `motionFrames`：手机第 1 相改指第 2 行（被取消勾选的那行）、第 2 相改覆盖代号 + 同意、第 3 相单独覆盖 Pack、第 4 相高度跟 zip 面板 320、第 5 相改指 `NEVER IN THE ZIP` 块；桌面第 2 相加高到覆盖同意框底边、第 4 相高度跟 zip 面板 326、第 3 相单独覆盖 Pack、第 5 相覆盖永远没有清单。中文舞台的文件夹占位符改为 `voxt-history-<代号>-<时间>/`，与中文 ARIA／deep 一致；英文仍 `voxt-history-<alias>-<time>/`。审计重写为逐相 0–5、逐相高亮几何、语言／计数／末相身份、文件夹在文件之前、zip 焦点包含与底边，并加旧高度负控。
- **未提交只有记录的改动**：本轮评分／报告与组件、deep、MDX、transcript、roster、transcript 索引同批提交。

## 来源与边界

- 公开基线 `sglang-omni origin/main@150d01265e9ba1b2e2b39b748a2f77b86a28950d`：`Voxt/docs/dictation-collection.md`；`Voxt/scripts/collect-dictations.py:71-100,158-172,175-215,216-290,310-319,322-365,487-491`（复核时 origin/main 为 `4c9e486a1d`，上述行号未变）；`Voxt/internal/store/store.go:69-138`；`Voxt/internal/session/run.go:523,588-596`；`Voxt/internal/session/run_audio.go`；`Voxt/internal/settings/history.go:6-37,41-52`。
- 构造：1 秒录音、三个页面条目及勾选、五行过滤记录及计数、代号 `ljx`。真实：三样条目、默认清理与临时重试例外、只读快照与七条跳过规则、导出字段、当前设置快照与同意范围、zip 的外层文件夹与三件套边界。
- 未跑真实 Voxt、模型、上传或音频；未跑全站回归、辅助技术或主人最终验收。视觉项仍待有图像能力的复审。
