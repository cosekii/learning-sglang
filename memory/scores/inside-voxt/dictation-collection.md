# 第 25 章评分卡 · What leaves for the benchmark（为评测送出的那些话）

日期：2026-12-03（新建章，作者自评，待协调固定复审）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **评审限制：** 本模型无图像输入，PNG 未目检。R6 只记 DOM 逐相证据；原 #4 图自己说话、#5 颜色一个意思标 **unrun**。不据此记整章 GO 或满分。

材料：`src/components/voxt/DictationCollection.svelte`、双语 `src/deep/voxt-dictation-collection.{en,zh}.md`、`transcript/voxt/dictation-collection.md`、动画／几何／字号／drawer 审计 `.bot/out/voxt25-audit/report.json`（可重跑 `.bot/out/voxt25-audit.mjs`）。

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 评测要三样：录音、听出来的字、最后发出去的字；三样都先留在本机，打包你自己送。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 2 | 打开「保存录音」，以后每段听写才有录音；默认清理 90 天后删条目，别的保留设置会改变它。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 3 | 导出脚本只读数据库，只留做完、有字、有录音的听写，别的都数出来。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |
| 4 | 本机开个页面给你挑，取消不想给的，填代号、勾同意，打成一个 zip 自己送。 | 10/10 | 2/2 | unrun | 0 | 2026-12-03 |

**作者自评：** R1–R5 文本各 2（`readability` 四步 0 机械问题；PCM、WAV 头在 Ch.3 已解释，90 天在 Ch.9 Step 2 已解释），R6 各 2（仅 DOM 证据），文本冷读洞 0。**#4／#5 与 R6 的视觉判断未跑**，因此不记整章完成。

## 机制动画证据（EVAL §6）

- `.bot/out/voxt25-audit.mjs`：英桌面 1440×900、中桌面 1440×900、中文 390 px × 四步 × **直开 `?step=N` 与「前一步→ArrowRight／ArrowLeft」两条入口**，共 **24 组运行、每组采相 0 与末相（5／5／6／5）两个机制状态**。每步断言同一对象随相位改变：Step 1 `parts filled` 0→3 且末相出现留本机框；Step 2 开关 `OFF→ON`、录音格 `—→32,044`、只收 Transcribe 行；Step 3 判定 `…→IN/skip`、计数 `in 0→1`／`left out 4`；Step 4 取消勾选、`Pack` 可用、zip 三件套与 `manifest` 哈希行、`NEVER IN THE ZIP`。全部 `failures=[]`。
- 同一审计对每个采相断言文字不出 SVG 左右边界、可见 `<text>` 两两不重叠（排除装饰 `loops`）：`failures=[]`。
- 桌面 1440×900 英中逐可见 SVG 文字最低 **10.14 CSS px**（en Step 4；其余 10.52–12.24）。注：本步脚注用 11px，因第 4 步 viewBox 较高、缩放后仍 ≥10。

## deep drawer 矩阵

- 英／中 × 桌面 1440／手机 360／390／430 px × 四步 = **32 个 drawer 状态**：`aria-expanded=true`、焦点进入面板、`.deep-body` 与页面横溢均为 **0**、无 KaTeX error；桌面另测 drawer 打开时可见 SVG 文字仍 ≥10 CSS px、caption ≤3 行；每个状态按 6 次 Tab 均留在面板内，Escape 关闭并把焦点还给 Deep dive 按钮。`failures=[]`。审计总计 **56 个状态**（24 组机制运行 + 32 个 drawer）。

## 硬门

- `npx astro build --config .bot/out/astro-d.mjs` **91 页**（本工作树用 `.bot/out` 的本地 vite cache，避开共享 `node_modules` 的只读缓存）。
- `BOOK=voxt ONLY=25 node scripts/transcript.mjs …` 4 步 0 flag；连续两次 SHA-256 均为 `d45f5955c9a10305e4c136e6c79612dc51a406b96c981c605a583da9b0b8a7e1`。
- `BOOK=voxt ONLY=25 node scripts/readability.mjs` 4 步 **0 机械问题**；`BOOK=voxt node scripts/deep-check.mjs 25` **ok（4 步）**（24、26 同步 ok）；`BOOK=voxt ONLY=25 node scripts/zh-check.mjs` all clear。
- `BOOK=voxt ONLY=25 node scripts/mobile.mjs` 与中文 `STEP=1/2/3/4 LANG=zh` 在 360／390／430 px 均 **no layout breaks**；`ONLY=24` 与 `ONLY=26` 也通过。

## 来源与边界

- 公开基线 `sglang-omni origin/main@150d01265e9ba1b2e2b39b748a2f77b86a28950d`：`Voxt/docs/dictation-collection.md`；`Voxt/scripts/collect-dictations.py`（只读快照、过滤、页面、打包）；`Voxt/internal/store/store.go:69-138`；`Voxt/internal/session/run.go:523,561-596`；`Voxt/internal/session/run_audio.go`。
- 构造：1 秒录音、三个页面条目及勾选、五行过滤记录及计数、代号 `ljx`。真实：三样条目、开关与默认清理范围、只读快照与七条跳过规则、状态、页面绑定与 Host 检查、导出字段、当前设置快照与同意范围、zip 布局与边界。
- 未跑真实 Voxt、模型、上传或音频；未跑全站回归、辅助技术或主人最终验收。章节间衔接：Ch.24 末步 deep 已改指本章；本章末步 deep 指向设置页附录（现第 26 章）。

## 复审修正（2026-12-03，作者自评仍待固定复审）

- Step 4 的哈希说法收窄：`write_bundle` 只把录音和 `entries.jsonl` 的 SHA-256 放进 `files`，`manifest.json` 自己不算；舞台、ARIA、双语 deep 与 MDX 已改。
- Step 4 补上「什么离开本机」：`entries.jsonl` 带前台 app、标签域名、规则、ASR／语言模型 id 和各阶段计时；`manifest.json` 带**当前**设置（Transcribe 开关、自定义提示词、语言、词典开关、provider 模型、命中场景提示词），Voxt 不按条存设置，所以可能与旧条目当时不同；同意范围写明录音、文字和应用信息。
- Step 1 改为「历史有三样的格子，录音打开保存录音才填上」，不再与 Step 2 和默认配置矛盾。
- 90 天改为默认自动清理的寿命：默认删超过 90 天的条目和每种功能超过 `KeepCount` 的条目，`CleanupOff` 可关，`KeepDays` 可选 365／180／90／30／7；数字复用 `VOXT_HISTORY_KEEP_DAYS`，不再另设 `VOXT_COLLECT_RETENTION_*`；`numbers.ts` 的设置页注释改为 Ch. 26。
- 文案修正：Step 4 英文改为「Untick what you do not want to share」；Step 3 中文改为「被排除的每一行都计数」；Step 2 ARIA 的 32,000 改为 32,044。
- 审计扩到直开＋前一步两条入口、桌面与手机 drawer、Tab／Escape／焦点归还；仍**未目检 PNG**，#4／#5 与 R6 视觉判断保持 unrun，必须有图像能力的复审者看过这些步并补完冷读分，本章才算完成。
