# 第 32 章评分卡 · The model library other apps share（几个应用共用的模型库）

日期：2026-12-07。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等视觉复审）。** 本模型不能读图，#4／#5 与视觉 R6 仍 **unrun**；本轮不声称看图通过，也不认领视觉分。build／transcript／deep／zh／readability／mobile 的数字在临时 `ready: true` 树上跑，最终树只把 roster 标志改回 `false`。

材料：`src/components/voxt/SharedModelLibrary.svelte`、双语 `src/deep/voxt-shared-model-library.{en,zh}.md`、`src/pages/voxt/ch/shared-model-library.mdx`、`transcript/voxt/shared-model-library.md`、审计 `.bot/out/shared-model-library-audit.mjs` 与 `.bot/out/shared-model-library-audit/report.json`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 一个语音模型 2.47 GB；两个应用共用一份，盘上只放一份，不是两份。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 2 | 认领条写着「我要用」；别人下过的同一个版本，第二个应用写张纸条就行，不用再下。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 3 | 只删本应用：去掉认领，文件别人还要就留着；所有应用一起删：先去认领，别人还用也删文件，再写删除条让别人下次也知道。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 4 | 一个应用最多用内存的 60%，还要减掉别人占的；不够先卸自己闲着的模型。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 5 | 两个应用共用一个剪贴板，每个粘贴时打标记，另一个最多等 500 毫秒；等不到就照样粘，超时后两次可能重叠。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 5 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给代价：2.47 GB 一份，两份就是 4.94 GB。
- **#2 = 2**：`family folder`、`manifest`（名片）、`claim`（认领条）、`tombstone`（墓碑）、`idle` 都在第一次出现的步里用大白话讲清。
- **#3 = 2**：2.47、4.94、60%、9.6、2.5、7.1、5.0、7.47、0.37、1.20、6.27、500 毫秒都有来源或同页推导；构造的 16 GB／2.5 GB／1.2 GB 在台上和 deep 明说。
- **#6 = 2**：第 1 步两个应用指向同一快照；第 2 步认领条按相出现和消失；第 3 步两条删除路径分开演；第 4 步内存条随相变化；第 5 步两个 `pasting` 标记逐相翻转。
- **#7 = 2**：问题依次是：为什么一份够 → 怎么知道别人下过 → 谁能删 → 内存怎么分 → 剪贴板怎么让；末步收回第 9／11／30／31 章。
- **#8 = 2**：caption 和台上文字只讲机制与数字，没有口号。
- **#9 = 2**：deep 的 `Not on the stage` 明说快捷键冲突、共享语言／代理、换模型文件夹和分段下载锁不在图上。
- **#10 = 2**：`actnow.go`、`manifest.go`、`library.go`、`shared.go`、`runtime.go`、`claims.go`、`manager.go` 都有 `文件:行号`；规范数字用 `behavior.md:74,76`。
- **#11 = 2**：中文自写，`claim`／`tombstone`／`pasting` 等术语保留英文。
- **#12 = 2**：deep 每步有「图上是什么／代入图上的数／代码里／接下来」，`On the stage` 与舞台逐句对过。
- **#4／#5 unrun**：需有图像能力的复审看五步 early／final。

## 机制与抽屉证据（EVAL §6）

- `.bot/out/shared-model-library-audit.mjs`：英桌面／中桌面／中文 390 × 五步 × direct／previous（第 1 步只有直开）= **27 组、135 个阶段状态**。逐相断言：
  - Step 1：`family` 只在相 1 起出现，`library` 只在相 3 起出现，`models.root` 在相 2 起出现，相 4 有「both point at a8379a2」，并同时出现模型名 `Qwen3-ASR-1.7B-8bit`、`a8379a2` 和 `2.47`。
  - Step 2：`sister` 认领全程在；`voxt` 认领相 3 出现为 `claimed`、相 4 变 `gone`；相 2 起有 `download 0 B`；相 4 有 `files stay`。
  - Step 3：左边只删本应用，相 1 起 `files stay`、`nothing deleted`；右边所有应用一起删，相 2 起去认领，相 3 起同时出现 `delete files, even in use` 和 `delete note`，相 4 起才出现 `sister reads it`；`BusyError` 在相 1 起出现。审计读 `data-path`／`data-this-claim`／`data-all-claim`／`data-all-files`／`data-all-note`／`data-all-sister`，断言顺序不能在相 3 之前出现 `sister dropped`。
  - Step 4：相 1 起有 `7.47`，相 2 起有 `1.20`，相 3 起有 `6.27`，相 4 起有 `load anyway`。
  - Step 5：`sister` 标记相 0 为 `true`、相 1 起 `false`；`voxt` 标记只在相 2–3 为 `true`，相 4 两个都 `false`；`data-status` 相 0–4 依次为 `sister-pasting／sister-done／voxt-pasting／voxt-pasting／both-done`，相 4 不得再出现「voxt pasting」；相 3 起有恢复剪贴板，全程有 `500`。
  - 每相还检查文字不出 SVG 边界、可见文字两两不重叠；`failures=[]`。
- **抽屉矩阵**：五步 × 八种视口（英中 × 1440/430/390/360）= **40 个 drawer 状态**，`aria-expanded=true`、面板存在、焦点进入、`.deep-body` 与页面横溢均 0、桌面 caption ≤3 行、Escape 关闭并把焦点还给按钮；`failures=[]`。
- **负控**：`family` 提前、`library` 缺失、`voxt` 认领提前、没有 `0 B`、没有删除条、没有 `6.27`、`sister` 标记提前为 false——七项都按预期报错；另加一项：相 4 仍写 `voxt-pasting` 必须报错。

## 硬门（临时 `ready: true` 树）

- `npx astro build --config .bot/out/astro-d25.mjs` **104 页**。
- `BOOK=voxt ONLY=32 node scripts/transcript.mjs <base>` 5 步，无 caption／clipped／overlap／rule flag。
- `BOOK=voxt ONLY=32 node scripts/deep-check.mjs 32` ok（5 sections 对 5 steps）。
- `ONLY=32 node scripts/zh-check.mjs` all clear。
- `BOOK=voxt ONLY=32 node scripts/readability.mjs` 0 mechanical problem。
- `BOOK=voxt ONLY=32 node scripts/mobile.mjs` 与 `STEP=1..5 LANG=zh` 在 360／390／430 px 均 no layout breaks。
- 最终树 `ready:false`：`ONLY=32` 的 roster 选择器会按设计跳过本章；上面的数字只在临时 `ready:true` 树成立。

## 来源与边界

- 公开基线 `sglang-omni origin/main@4c9e486a1d`：`Voxt/internal/actnow/actnow.go:89-92`；`manifest.go:1-5,108-117`；`library.go:1-5`；`shared.go:15-21`；`runtime.go:1-13,122-135,202-254,256-297`；`Voxt/internal/models/claims.go:25-78,262-283,328-336`；`manager.go:197-211`；`actnowkit@v0.9.1/models/decide.go:185-241`；`actnowkit@v0.9.1/models/removed.go:119-142`；`actnowkit@v0.9.1/runtime/runtime.go:259-286`；`Voxt/docs/behavior.md:43-45,66-68,71,74,76`；`Voxt/docs/architecture.md:247,345-346`。
- 构造：16 GB 的 Mac、同系列应用的名字、2.5 GB 和 1.2 GB 的已加载／没在用模型、时间线位置。真实：小队文件名、`models.root`、HF 布局、认领与来源（`reused`／`migrated`）、两种删除范围与“先删文件再写删除条”的顺序、墓碑、`BusyError` 恢复认领、60% 上限、60 秒没在用、等 1 秒、500 毫秒粘贴等待、2.47 GB 模型大小。模型身份：`Qwen3-ASR-1.7B-8bit`、`a8379a2`（由 `VOXT_MODEL_COMMIT.slice(0, 7)` 派生）。

- 2026-12-17（Voxt-244，d）：Step 1 重写为启动 Gather 五相（open/read → 条件检查与跳过 → Gather 硬链接与失败分支 → 全部到齐写 `models.root` → 两应用指向同一快照）；双语 deep／MDX 与 transcript 同步，删除与 pinned 初始化代码矛盾的 `Sharing is not automatic`／`2.0.1 defaults to its own`。作者自评按 EVAL 文本与 DOM：R1「启动时先读设置；没设模型目录时把别的应用模型链接进自己的文件夹，全到齐再把路径写进设置」；定向审计 6 entries／30 states／1320 checks／0 failures、1 负控检出，最低桌面字 10.218／10.716、手机 11.000 CSS px；build 139、transcript 双跑同 SHA-256 `8892a536…`、readability／deep-check／zh-check／Step 1 中文 mobile 过。Voxt-244 待协调固定复审；手机纵向预算（controls 底边 1099–1149）与 reduced-motion 终相是本草稿章既有缺口，JSON 已记录；PNG 未目检，真实冷读未跑。
