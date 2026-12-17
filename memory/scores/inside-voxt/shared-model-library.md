# 第 32 章评分卡 · The model library other apps share（几个应用共用的模型库）

日期：2026-12-07（2026-12-17 更新 Step 1 的 Voxt-244 作者返工）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等视觉复审）。** 本模型不能读图，#4／#5 与视觉 R6 仍 **unrun**；本轮不声称看图通过，也不认领视觉分。build／transcript／deep／zh／readability／mobile 的数字在临时 `ready: true` 树上跑，最终树只把 roster 标志改回 `false`。

材料：`src/components/voxt/SharedModelLibrary.svelte`、双语 `src/deep/voxt-shared-model-library.{en,zh}.md`、`src/pages/voxt/ch/shared-model-library.mdx`、`transcript/voxt/shared-model-library.md`、审计 `.bot/out/voxt244-audit.mjs` 与 `.bot/out/voxt244-audit/report.json`。2026-12-07 的旧审计脚本不在本 checkout，旧阶段映射不再引用。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 启动时先读设置；没设模型目录时，它先把别的应用的模型链接进自己的文件夹，全到齐后再把路径写进设置。 | 10/10 | 2/2（DOM） | unrun | 0 | 2026-12-17 |
| 2 | 认领条写着「我要用」；别人下过的同一个版本，第二个应用写张纸条就行，不用再下。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 3 | 只删本应用：去掉认领，文件别人还要就留着；所有应用一起删：先去认领，别人还用也删文件，再写删除条让别人下次也知道。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 4 | 一个应用最多用内存的 60%，还要减掉别人占的；不够先卸自己闲着的模型。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 5 | 两个应用共用一个剪贴板，每个粘贴时打标记，另一个最多等 500 毫秒；等不到就照样粘，超时后两次可能重叠。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20（非视觉十项） |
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

- `.bot/out/voxt244-audit.mjs`（报告 `.bot/out/voxt244-audit/report.json`）：**8 entries、48 states、3005 checks、0 failures**。
  - 普通矩阵：英中 × 1440 桌面、360／390／430 px 手机，Step 1 五行五相（direct URL `?step=1`）全部采样，逐相断言 `data-root` unset／set（相 3 起写 `models.root`）、library 相 2 起出现、检查与跳过文字（`format ok ✓`／`newer family format`，拒绝 `writable`／`read-only` 旧措辞）、Gather 相 2 与 `all here` 相 3、失败分支、箭头数、ARIA、模型名 `Qwen3-ASR-1.7B-8bit`、`blobs/`、`refs/main`、`snapshots/a8379a2/` 与 `2.47`／`4.94`。
  - 手机纵向预算为硬断言：英中 360／390／430 的 caption top **594–645 px**、controls bottom **792–843 px**（全部 ≤844）；低于 844 的旧布局会报错，负控把 controls 推过 844 被检出。
  - reduced-motion：英中桌面＋360／390／430 共 8 个 direct-URL 终相（phase 4），无 `loops` 徽标，逐相同样检查几何与纵向预算。
  - deep drawer：英中桌面＋360／390／430 共 8 组，`aria-expanded=true`、面板打开、焦点进入、`.deep-body`／表格横溢 0、含新条件与 `ReadOnly`，Escape 关闭并把焦点还回按钮。
  - 负控 2 项：删去 `[data-root="set"]`、把 controls 推到 844 外，均被检出。最低可见字桌面 **10.218／10.716 CSS px**、手机 **11.000 CSS px**。
- Step 2–5 本轮未改；2026-12-07 的旧审计脚本不在本 checkout，旧阶段表与旧抽屉数字不再引用。

## 硬门（临时 `ready: true` 树）

- `npm run build` **139 页**（交付树 `ready:false`，页数相同）。
- `BOOK=voxt ONLY=32 npm run transcript` 5 步、0 flags；双跑同 SHA-256 `c11edd75a0cc7f9d2a67c7160e88f59e07fc736711a3a69dd73e6d6f49a350f5`。
- `BOOK=voxt node scripts/deep-check.mjs 32` ok（5 sections 对 5 steps）。
- `BOOK=voxt ONLY=32 node scripts/zh-check.mjs` all clear。
- `BOOK=voxt ONLY=32 npm run readability` 5 步 0 mechanical problem。
- `BOOK=voxt ONLY=32 STEP=1 LANG=zh npm run mobile` 三宽 no layout breaks；全章 `mobile` 仅剩 Step 4 既有 `cap 9.6` svg-shape 1 条，未改。
- **交付树 `ready:false`**：`BOOK=voxt ONLY=32 npm run transcript` 与 `mobile` 会按设计返回 `no ready chapters matched`。上面的 transcript／readability／deep-check／zh-check／mobile 数字只在临时 `ready:true` 树成立，不是交付树的 ready-only gate 通过；交付树上可复跑的是 direct-URL 的 `.bot/out/voxt244-audit.mjs`。

## 来源与边界

- 公开基线 `sglang-omni origin/main@4c9e486a1d`：`Voxt/internal/actnow/actnow.go:83-92,103-110,142-152`；`manifest.go:1-5,108-117`；`library.go:1-5`；`shared.go:19-25`；`runtime.go:1-13,122-135,202-254,256-297`；`Voxt/family.go:60-72,77-108`；`Voxt/internal/models/claims.go:25-78,162-191,193-204,262-283,328-336`；`Voxt/internal/models/hub.go:106-114`；`Voxt/internal/settings/family.go:46-50`；`manager.go:197-211`；`actnowkit@v0.9.1/models/decide.go:185-241`；`actnowkit@v0.9.1/models/removed.go:119-142`；`actnowkit@v0.9.1/runtime/runtime.go:259-286`；`Voxt/docs/behavior.md:43-45,66-68,71,74,76`；`Voxt/docs/architecture.md:247,345-346`。
- 构造：16 GB 的 Mac、同系列应用的名字、2.5 GB 和 1.2 GB 的已加载／没在用模型、时间线位置。真实：小队文件名、`models.root`、HF 布局、认领与来源（`reused`／`migrated`）、两种删除范围与“先删文件再写删除条”的顺序、墓碑、`BusyError` 恢复认领、60% 上限、60 秒没在用、等 1 秒、500 毫秒粘贴等待、2.47 GB 模型大小。模型身份：`Qwen3-ASR-1.7B-8bit`、`a8379a2`（由 `VOXT_MODEL_COMMIT.slice(0, 7)` 派生）。
