# 第 25 章评分卡 · What leaves for the benchmark（为评测送出的那些话）

## 2026-12-14 协调固定复审 `5d333c45` · Step 4 与 Step 3→4→5 接缝

**Step 4 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞；不扩成其他步或全章 verdict。** Voxt-155 的隐私边界子项通过并关闭；新增 **Voxt-183（P2）** 记录红框穿过 ZIP 内容文字。本章保持 `ready:false`。

- 固定实现明确 dictionary list 字段不进 ZIP，同时说明 custom／scene prompt 原文仍可含同一个词；consent 前也有提示词可能带名字的反例。隐私承诺不再过宽，故内容洞为 0。
- 作者探针 **6 组、0 failures** 只证明 consent、ZIP 行和新增文本存在。协调实图 `state/coord-1214-1231-quality/voxt25-s4/zh-desktop-final.png` 可见红框穿过 `entries: app · tab · rule · models · timings` 与 SHA-256 区域文字，故最终显示洞为 1；作者零失败不转成协调通过。
- 本章 `ready:false`，`deep-check` 的 `no ready chapters matched` 是 roster 选择结果，不记通过，也不据此判章节失败。
- 独立冷读因 API key 未授权未运行；真实儿童冷读和真实 Voxt／部署／辅助技术验证未运行。证据 `state/coord-1214-1231-quality/fixed-review.md`、`voxt25-s4/`。

日期：2026-12-03（第四轮修正后）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿）。** 按复审要求，本章在有图像能力的复审者看过每步 early/late 图、补完 #4／#5 与视觉 R6 之前不标 ready。本模型 `Read` PNG 返回 `this model does not support image input`；`pstack-reviewer` 模型配置不存在；`general` 子代理返回 `NO_IMAGE_INPUT`。因此视觉项仍 **unrun**，本章不是完成章。
>
> 下面的机械门与 DOM 证据是在 `ready: true` 的临时树上跑的，用来确认内容本身；最终树只把 roster 标志改回 `false`，组件、deep、MDX、transcript 与跑门时逐字节一致。`ONLY=25` 的 roster 选择器在最终树上会按设计报 `no ready chapters matched`。

材料：`src/components/voxt/DictationCollection.svelte`、双语 `src/deep/voxt-dictation-collection.{en,zh}.md`、`transcript/voxt/dictation-collection.md`、审计 `.bot/out/voxt25-audit/report.json`（含每步 early/late 截图）。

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
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 19/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 19/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 19/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 19/20 |

- **#1 = 2**：Step 1 现在给出可核对的默认清理代价：90 天或按条数，且清理可以关掉；90 天规则在第一次出现时就解释。
- **#2 = 2**：`benchmark` 在 Step 1 脚注有白话；Step 3 舞台把 `SQLite` 换成「内存中的副本」；Step 4 脚注解释 `manifest`／`SHA-256`／`alias`／`consent`。
- **#10 = 2（本轮修正）**：`entries.jsonl` 的时间字段改为 `audio_ms`／`sent_ms`／`asr_ms`／`llm_ms`／`total_ms`，补上 `created_at`、`delivery`、`audio` 归档路径与 `audio_sha256`；Step 1 的构造例标为 `final`／`applied`，并写明 `salvaged`／`failed`／`off` 的回退；设置声明收窄为「没有逐条提示词或完整整理设置快照」，历史仍保留 provider／模型 id、规则、DSP 和 gain。
- **#12 = 1（本轮下调）**：deep 的 `On the stage` 已按实际舞台重写（去掉不存在的 bracket、把 manifest 自哈希排除／语言与词典开关／四类同意移到 `In code`），但 `On the stage` 与舞台文字的逐句对齐仍缺一次真正的冷读；先记 1，冷读后再评 2。
- **#3、#6–#9、#11 = 2**：数字有算式或出处；Step 1／2／4 有同尺前后对比（含 3 条→2 条的取消勾选结果）；步间相连；caption 无修辞；deep 标出构造／真实／图外；中文保留术语。
- **#4／#5 unrun**：需有图像能力的复审看 early/late 图；不能由 DOM 状态代替。

## 机制动画证据（EVAL §6）

- `.bot/out/voxt25-audit.mjs`：英桌面 1440×900、中桌面 1440×900、中文 390 px × 四步 × **直开 `?step=N` 与「前一步→ArrowRight／ArrowLeft」两条入口**，共 **24 组运行、每组采相 0 与末相两个机制状态**，并保存每组的 early/late PNG。
- 每步断言同一对象随相位改变：Step 1 `parts filled` 0→3、清理行出现；Step 2 开关 `OFF→ON`、录音格 `—→32,044`、只收 Transcribe；Step 3 判定 `…→IN/skip`、计数 `in 0→1`；Step 4 取消勾选后该行写 `left out`、Pack 由 `3 selected` 变 `2 selected`、zip 三件套与 SHA-256 行、`NEVER IN THE ZIP`。Step 4 同时断言 **early 是 3、不是 2；late 是 2**，且 `left out` 只在 late 出现。全部 `failures=[]`。
- 同一审计对每个采相断言文字不出 SVG 左右边界、可见 `<text>` 两两不重叠（排除装饰 `loops`）：`failures=[]`。
- 桌面 1440×900 英中逐可见 SVG 文字最低 **10.14 CSS px**。

## deep drawer 矩阵

- 英／中 × 桌面 1440／手机 360／390／430 px × 四步 = **32 个 drawer 状态**：`aria-expanded=true`、焦点进入面板、`.deep-body` 与页面横溢均为 **0**、无 KaTeX error；桌面另测 drawer 打开时可见 SVG 文字 ≥10 CSS px、caption ≤3 行；每个状态按 6 次 Tab 都留在面板内，Escape 关闭并把焦点还给 Deep dive 按钮。`failures=[]`。审计总计 **56 个状态**。

## 硬门（临时 `ready: true` 树）

- `npm run build` **91 页**；`npx astro build --config .bot/out/astro-d.mjs` 同样 91 页。
- `BOOK=voxt ONLY=25 node scripts/transcript.mjs …` 4 步 0 flag；连续两次 SHA-256 均为 `1aa3c6bdc0319b80af90f850b62fd7641638e1b0552f44be50e8bb32f7308cd9`。
- `readability` 4 步 **0 机械问题**；`deep-check 24／25／26` ok；`zh-check 25` all clear。
- `mobile ONLY=25` 与中文 `STEP=1/2/3/4 LANG=zh` 在 360／390／430 px 均 **no layout breaks**；`ONLY=24`、`ONLY=26` 也通过。
- 最终树 `ready: false`：上述不断言 roster 的检查（build、直链审计）仍成立；`ONLY=25` 选择器按设计跳过本章。

## 复审修正

- **第一轮**：哈希只覆盖录音与 `entries.jsonl`；补导出字段、当前设置快照、提示词与含应用信息的同意范围；90 天改为默认清理并复用 `VOXT_HISTORY_KEEP_DAYS`。
- **第二轮**：录音措辞收窄到成功的可导出条目并写明失败／取消的临时重试例外；44 B 移到 Step 2；状态移到 `Derived · not drawn`；Step 4 图上补 alias 规则、SHA-256 与 `left out`／`2 selected`。
- **第三轮**：Pack 计数按相位 3→2，审计断言 early 3／late 2；`0 recordings` 改为 `0 permanent recordings`；加 90 天动机与 `benchmark` 白话；去掉 `SQLite` 舞台术语；脚注解释 manifest／SHA-256／alias／consent；修两处脚注相交。
- **第四轮**：Step 1 的 90 天改为「默认清理删记录和录音，或按条数更早，清理可关」；Step 1 构造例标为 `final`／`applied` 并写明 `salvaged`／`failed`／`off`；`entries.jsonl` 字段名与 `record()` 额外字段修正；设置声明收窄到「无逐条提示词或完整快照」；摘要改为只打印非零原因；MDX 中文改为「被排除的记录」；Step 2 的 Next 改为「存下的录音决定可导出行，数据库随时能读」；deep 的 `On the stage` 去掉不存在的 bracket 与舞台没有的细节，ARIA 同步；按复审要求最终 `ready: false`。
- **未提交只有记录的改动**：本轮评分／报告与组件、deep、MDX、transcript、roster、transcript 索引同批提交。

## 来源与边界

- 公开基线 `sglang-omni origin/main@150d01265e9ba1b2e2b39b748a2f77b86a28950d`：`Voxt/docs/dictation-collection.md`；`Voxt/scripts/collect-dictations.py:71-100,158-172,175-215,216-290,310-319,322-365,487-491`；`Voxt/internal/store/store.go:69-138`；`Voxt/internal/session/run.go:523,588-596`；`Voxt/internal/session/run_audio.go`；`Voxt/internal/settings/history.go:6-37,41-52`。
- 构造：1 秒录音、三个页面条目及勾选、五行过滤记录及计数、代号 `ljx`。真实：三样条目、默认清理与临时重试例外、只读快照与七条跳过规则、导出字段、当前设置快照与同意范围、zip 布局与边界。
- 未跑真实 Voxt、模型、上传或音频；未跑全站回归、辅助技术或主人最终验收。视觉项仍待有图像能力的复审。
