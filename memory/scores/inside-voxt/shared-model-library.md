# 第 32 章评分卡 · The model library other apps share（几个应用共用的模型库）

## 2026-12-18 协调固定复审 `7faf44903b` · Voxt-243、Voxt-260～269

**Steps 1／2／4／6 与相邻接缝 scoped GO：各 12/12、24/24、0＋0 洞；Step 5 与 Step 4→5→6 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞。Voxt-243 已审机制范围关闭，新增 Voxt-260（P2）只跟踪 Step 5 手机显示失败。** 不扩 Step 3、后续提交或全章，章保持 `ready:false`。

- 固定 build **139 页**，目标 readability／deep／zh／voxt-coverage、transcript 双跑同 SHA 通过；Step 5 的英中三宽手机门保留 **6 个 `svg-shape` 失败**，其余指定步通过。协调审计 **58 entries、338 states、6,830 checks、0 failures**，但独立手机门仍检出碰撞。
- Step 5 的 `soft target 9.6`／`软目标 9.6` 与横线相交：英 360／390／430 为 **3.6×1.4、3.8×1.6、4×2.5 CSS px**，中文同量级。保留该 NO-GO，不把审计零失败解释为视觉通过。
- **Voxt-261（P1）**：Step 1 加导入前固定选择库根的独立相位，再进入 models.root 设置和 Gather；来源 `models.go:84-123`。
- **Voxt-262（P1）**：Step 1 加 Gather 为每个 repo 派生 claims 并先写 `<root>/models/claims/<repo>.json` 的相位；来源 `gather.go:10-33`、`claims.go:162-191`。
- **Voxt-263（P1）**：Step 2 动画从共享查找进展到 sibling blob 检查、source／target 计算、硬链接或复制、写入目标、认领记录和刷新。
- **Voxt-264（P1）**：Step 2 补目标 repo 命中时跳过下载、复用目标自身 blobs，以及同一内容 ID 跨 repo 只存一份完整字节；不能讲成无条件复制 source。
- **Voxt-265（P1）**：Step 3 补当前仓库身份从 main ref 解析、加载全部 claims、选择 import／reuse／link、保留 skip 原因；来源 `gather.go:66-176`。
- **Voxt-266（P1）**：Step 4 按 app 分别显示 Voxt、另一模型和 family service，并在 repo ID 一致且坐标已核实时复用同一 `models.Shared` 键。
- **Voxt-267（P1）**：Step 4 补 unload 请求在 active session 时先排队、最后消费者完成后执行的顺序。
- **Voxt-268（P1）**：Step 5 把 `models.Shared` 注册表、app 请求、权重 resident state、预检与 Reserve 调用连成一条机制线，不把 eviction 讲成释放全部内存。
- **Voxt-269（P1）**：Step 6 用 concrete A 的 `session.warm` → B 的 `session.warm` → A 的 `model.unloaded` 顺序图解释请求串行化和等待超时的实际含义。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／模型／GPU／session／部署／辅助技术验证未运行。证据 `state/coord-1217-2230-review/fixed-review.md`、`state/coord-1217-1541-review/quality-intake.md`。

## 2026-12-17 作者返工 · Voxt-243（两个角色、两个文件夹、一致 ID 与读写删操作）

**范围：Steps 1／2／4／5／6（旧编号 1／3–5）的 actor、目录、资源和操作者身份；Step 3 保持不动；章仍 `ready:false`。Voxt-243 待协调固定复审。**

- Step 1：舞台固定 `voxt` / `sister` 两个 actor；`ActNow/`（coordination records）与 `SGLang Omni/models/`（model bytes）分开；模型身份 `Qwen3-ASR-1.7B-8bit @ a8379a2`，画 `refs/main → a8379a2 → snapshots/a8379a2/ → blobs/`，标出 disk / RAM / clipboard 三条线；桌面和手机都写清 read/write 操作，保留 Voxt-244 的 Gather 前提和 Voxt-259 的手机预算。
- Step 2：终相停在两张认领（`sister.json`、`voxt.json` origin reused）指向同一快照，移除认领归 Step 4 This App；补 `ActNow/models/claims/` 与 `refs/main`。
- Step 4：补 `In Voxt` 两个操作、先请求 unload（idle now / busy after last use）、`voxt.json` / `sister.json` / `removed.json` 路径、All Apps 删快照并写墓碑、sister 下次刷新掉认领；Busy 分支独立成 BUSY panel，写清 per-repo shared/exclusive lock、`BusyError` 恢复 `voxt.json`、快照不变、不写 `removed.json`。
- Step 5：软目标 60%（非硬上限）；`ActNow/runtime/voxt.json` / `sister.json` 的 reads/writes；`Reserve` 输入 2.47 GB 与 Ch. 11 的 2.47 GB job total（含 VAD）分开并给出 `2,467,856,503 B + 1,238,323 B = 2,469,094,826 B`；unused 1.2 画进 voxt 条内虚线段，标出最大先卸。
- Step 6：正常和 500 ms 超时拆成 A / B 两次运行；写 runtime 文件路径、pasting 读写、写剪贴板 → ⌘V → 恢复旧内容；超时终态写 final clipboard / pasted text not determined；去掉指向 draft Ch.33 的旧章末问题。
- 审计：`.bot/out/voxt243-audit.mjs` → `.bot/out/voxt243-audit/report.json`：**58 entries、338 states、6,830 checks、0 failures、48 reduced、24 deep、2 negative controls**（en/zh × 桌面/360/390/430、全部相位、previous-step、reduced-motion、deep drawer；最低可见字 10.029 CSS px，手机 controls 最大底边 840.22 ≤844）。旧 `.bot/out/voxt244-audit.mjs` 更新后 **16 entries、104 states、11,925 checks、0 failures**。
- 硬门（临时 `ready:true` 取证后恢复 `false`）：build **139 页**；transcript 6 steps，双跑同 SHA-256 `c74ff5d9ed467beac697ab841bdfb3676b2a4f396b4af8a2e48462717f18977c`；readability 6 步 0；deep-check 32 ok；zh-check all clear；mobile 360／390／430 no layout breaks；voxt-coverage 通过；`git diff --check` 干净。
- 边界：PNG 未人工目检（本模型无图像输入），R6／#4／#5 待视觉复审；未跑真实儿童冷读、真实 Voxt／麦克风／GPU／session；Step 3 旧文案未动。下一单元按 direction 为 **Voxt-194**。

## 2026-12-17 协调固定复审 `5e8768e569` · Voxt-259 Step 1 与新增 Step 3

**Step 1 与 Step 1→2 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，Voxt-259 关闭。新增 Step 3 的 Gather 五种输入及相邻接缝同为 12/12、24/24、0＋0 洞 scoped GO。** 固定 clean detached `5e8768e5694e1f855c38b65b96d5d3cd5305e25f`，不扩其他步、后续提交或全章，章保持 `ready:false`。

- Step 1 英中手机终相 controls bottom 最大 **827.125 px**，低于 844 px 首屏预算；启动时 root 已设置且非空才进入 Gather 的机制不变。Step 3 的 **24 个 scenario rows** 均判定 A／B／D／E 为 `write`、C 为 `no-write`，来源缺失且 `want` 非空时挡住写入，没有把空 `want` 误写成同一拒绝理由。
- 固定 build **139 页**；`git diff --check` 通过。协调审计 **16 entries、104 states、12,366 checks、failures=[]**，另有 **16 个 reduced-motion states、12 个 deep states、3 个负控全部捕获、10 张审计截图**。公开实现固定到 `sglang-omni@4c9e486a1d`；依赖出处使用下载的 `actnowkit@v0.9.1/models/import.go:228-237` 与 `models/v08_test.go:134-144`，不套用当前 `origin/main` 行号。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实 Voxt／模型／GPU／session 与辅助技术验证未运行。证据 `state/coord-1217-1520-review/fixed-review.md`、`d/`。

## 2026-12-17 协调固定复审 `aeba8b1dca` · Voxt-244 Step 1

**Step 1 与 Step 1→2 接缝 scoped NO-GO：易读 12/12、原十二项 24/24、0 内容洞、1 最终显示洞。Voxt-244 的已审启动 Gather 机制范围关闭；新增 Voxt-259（P2）跟踪手机纵向阅读断裂。** 不扩其他步、后续提交或全章，章保持 `ready:false`。

- 公开 `sglang-omni origin/main@4c9e486a1d` 的 `Voxt/family.go:60-72` 与 `Voxt/internal/models/claims.go:162-191` 支持启动前提链：root 已设置且非空才进入 `models.Gather`，缺少 root 不能静默继续；Step 1→2 不把收集模型误写成已经下载全部模型。
- 固定 build **139 页**；目标 readability／deep／zh／英中三宽 mobile 与 transcript 检查完成。机制审计 **6 entries、30 states、1,448 checks、failures=[]**，负控 `remove-models-root-set` 捕获 **2** 个失败。
- 390×844 两语终相 controls bottom 为 **1098.73–1149.19 px**，超出首屏预算 **254.73–305.19 px**。有效实图只来自 `localhost:5043`；中文实图仍显示英文，中文视觉目检不完整，中文 DOM／几何已审计。该显示洞归 **Voxt-259**，不改写已通过的机制结论。
- 独立只读子代理因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实 Voxt／模型／GPU／session 与辅助技术验证未运行。证据 `state/coord-1217-1320-review/fixed-review.md`。

## 2026-12-17 作者核对 · Voxt-259（待协调固定复审）

**Voxt-259 在当前 HEAD（含迟到后续 `5e8768e569`）已不在舞台上复现。** 作者在交付树重跑 `.bot/out/voxt244-audit.mjs`（base `http://localhost:4377/learning-sglang`）：**16 entries、104 states、12,366 checks、0 failures、16 reduced、12 deep、24 scenario rows**；Step 1 手机（英中 × 360／390／430）caption top 594–629 px、controls bottom 792–827 px，全部 ≤844。`5e8768e569` 只算未审后续，不改固定 `aeba8b1dca` 的 verdict；Voxt-259 是否关闭待协调固定复审，本轮未修改本章教程文件。

日期：2026-12-07（2026-12-17 更新 Step 1 与新增 Step 3 的 Voxt-244 作者返工）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等视觉复审）。** 本模型不能读图，**#4／#5 视觉截图目检与视觉 R6 未跑**；协调评审的独立文本／DOM 冷读对上一版判 **FAIL**（互相矛盾的成功／失败相位与未解释术语），修复后的**新独立冷读尚未运行**；Voxt-244 作者返工后单元仍**未完成验收**，不声称看图通过，也不认领视觉分或满易读分。DOM 审计与临时 `ready:true` 树门不替代视觉／冷读，机械 readability 脚本只查句长与术语表，不是小学生冷读。build／transcript／deep／zh／readability／mobile 的数字在临时 `ready: true` 树上跑，最终树只把 roster 标志改回 `false`。

材料：`src/components/voxt/SharedModelLibrary.svelte`、双语 `src/deep/voxt-shared-model-library.{en,zh}.md`、`src/pages/voxt/ch/shared-model-library.mdx`、`transcript/voxt/shared-model-library.md`、审计 `.bot/out/voxt244-audit.mjs` 与 `.bot/out/voxt244-audit/report.json`。2026-12-07 的旧审计脚本不在本 checkout，旧阶段映射不再引用。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 启动时先读共享设置；没设模型目录且格式受支持时，把同系列的模型用硬链接带进自己的文件夹，再写下这个模型文件夹。 | 待独立冷读 | 待复审 | unrun | 未判 | 2026-12-17 |
| 2 | 认领条写着「我要用」；别人下过的同一个版本，第二个应用写张纸条就行，不用再下。 | 待独立冷读 | 待复审 | unrun | 未判 | 2026-12-17 |
| 3 | Gather 五种输入：来源有但 hub 没有会挡住写入；没有来源装过、没有认领、或文件在另一块盘，仍会写 `models.root`。 | 待独立冷读 | 待复审 | unrun | 未判 | 2026-12-17 |
| 4 | 只删本应用：去掉认领，文件别人还要就留着；所有应用一起删：先去认领，别人还用也删文件，再写删除条让别人下次也知道。 | 待独立冷读 | 待复审 | unrun | 未判 | 2026-12-17 |
| 5 | 一个应用最多用内存的 60%，还要减掉别人占的；不够先卸自己闲着的模型。 | 待独立冷读 | 待复审 | unrun | 未判 | 2026-12-17 |
| 6 | 两个应用共用一个剪贴板，每个粘贴时打标记，另一个最多等 500 毫秒；等不到就照样粘，超时后两次可能重叠。 | 待独立冷读 | 待复审 | unrun | 未判 | 2026-12-17 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 待冷读 | 待冷读 | 待冷读 | unrun | unrun | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 未评 |
| 2 | 待冷读 | 待冷读 | 待冷读 | unrun | unrun | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 未评 |
| 3 | 待冷读 | 待冷读 | 待冷读 | unrun | unrun | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 未评 |
| 4 | 待冷读 | 待冷读 | 待冷读 | unrun | unrun | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 未评 |
| 5 | 待冷读 | 待冷读 | 待冷读 | unrun | unrun | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 未评 |
| 6 | 待冷读 | 待冷读 | 待冷读 | unrun | unrun | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 待冷读 | 未评 |

- **#1 = 2**：第 1 步先给代价：2.47 GB 一份；两份各 2.47 GB，共 4.94 GB。
- **#2 = 2**：`family folder`、`manifest`（名片）、`claim`（认领条）、`tombstone`（墓碑）、`idle` 都在第一次出现的步里用大白话讲清；Step 1 舞台已简化为共享文件夹、`settings.json`、`models.root`、Gather 与 hard link，其余术语在 deep 的代码段或后续步定义。待独立冷读确认。
- **#3 = 2**：2.47、4.94、60%、9.6、2.5、7.1、5.0、7.47、0.37、1.20、6.27、500 毫秒都有来源或同页推导；构造的 16 GB／2.5 GB／1.2 GB 在台上和 deep 明说。
- **#6 = 2**：第 1 步两个用共享设置的构造应用指向同一文件夹；第 3 步五种输入逐行出现各自结局；第 2 步认领条、第 4 步两条删除路径、第 5 步内存条、第 6 步两个 `pasting` 标记逐相变化。
- **#7 = 2**：问题依次是：为什么一份够 → 怎么知道别人下过 → Gather 哪些输入写／哪些挡 → 谁能删 → 内存怎么分 → 剪贴板怎么让；末步收回第 9／11／30／31 章。
- **#8 = 2**：caption 和台上文字只讲机制与数字，没有口号。
- **#9 = 2**：deep 的 `Not on the stage` 明说快捷键冲突、共享语言／代理、换模型文件夹和分段下载锁不在图上；Step 1 的 deep 另明说 family 文件与 HF 布局没有画在图上。
- **#10 = 2**：`actnow.go`、`manifest.go`、`library.go`、`shared.go`、`runtime.go`、`claims.go`、`manager.go` 都有 `文件:行号`；Step 3 的 `ImportAbsent`／空 `want` 另核 `actnowkit@v0.9.1/models/import.go:228-237`、`v08_test.go:134-144` 与 `claims.go:175-190,230-240`。
- **#11 = 2**：中文自写，`claim`／`tombstone`／`pasting` 等术语保留英文。
- **#12 = 2**：deep 每步有「图上是什么／代入图上的数／代码里／接下来」，`On the stage` 与舞台逐句对过。
- **#4／#5 unrun**：需有图像能力的复审看每一步 early／final；Step 1／3 的易读分与其余非视觉项也待独立冷读后才可记。

## 机制与抽屉证据（EVAL §6）

- `.bot/out/voxt244-audit.mjs`（报告 `.bot/out/voxt244-audit/report.json`）：**16 entries、104 states、12366 checks、0 failures**（检查数随动画采样时机略变，零失败可复现）。
  - 普通矩阵：英中 × 1440 桌面、360／390／430 px 手机，**Step 1（5 相）与 Step 3（6 相）** 全部采样 = 16 entries；Step 1 逐相断言 `data-root` unset／set（相 3 起写）、library 相 2 起出现、共享文件夹／`settings.json`／`models.root`／格式检查／skip／Gather／hard link／`all came over`／`using this setting` 与 2.47／4.94，拒绝 Step 1 出现 `claim`、`snapshots`、`blobs/`、`refs/main`、`a8379a2`、`Import`、`notBrought`、`NO write` 等未定义或后步术语。Step 3 逐相断言 A–E 五行的输入与结局只在各自相位出现，C 行 `data-outcome=no-write` 且文字为 `NO write` 不含 `models.root`／`WRITE`，A/B/D/E 为 `write` 且含 `WRITE`，故矛盾的成功／失败混跑会报错。
  - 水平与垂直都做硬断言：SVG 文字不得跑出左右边界，也不得 `getBBox().y < 0` 或低于底边；屏幕边界同样检查。手机（英中 360／390／430）Step 1 caption top **594–629 px**、controls bottom **792–827 px**；Step 3 caption top **594–600 px**、controls bottom **792–798 px**（全部 ≤844）。
  - reduced-motion：英中桌面＋360／390／430 × Step 1／3 共 16 个 direct-URL 终相（phase 4／5），无 `loops` 徽标，逐相同样检查几何、预算与场景结局。
  - deep drawer：12 组 —— Step 1 direct（英中桌面＋360／390／430）与 Step 3 从 Step 2 按 ArrowRight 进入的 previous-step 入口（英中桌面＋390）；逐组断言 `aria-expanded=true`、面板打开、焦点进入、`:modal`、背景 focus 不逃出、Shift+Tab／Tab 双向往返包含、`.deep-body`／表格横溢 0、抽屉打开时舞台最少可见字 ≥10 CSS px 与 caption 不裁、Escape 关闭还焦、抽屉面板尺寸在视口内。Step 1 drawer 断言 `ReadOnly`、`hard link`、`Not drawn on this stage`；Step 3 drawer 断言 A–E 行、`Import`／`notBrought`／`ImportAbsent`／`len(want) > 0`、C 行 `NO write`，并拒绝全部旧措辞。
  - 负控 3 项：删去 `[data-root="set"]`、把 controls 推到 844 外、把标题移到 viewBox 上方（检出垂直出界），均被检出。最低可见字桌面 **10.218／10.716 CSS px**、手机 **11.000 CSS px**。
- Step 2／4／5／6 已于 2026-12-17 按 Voxt-243 改写，最新相位、手机预算和抽屉证据见上节 `voxt243-audit`；2026-12-07 的旧审计脚本不在本 checkout，旧阶段表与旧抽屉数字不再引用。

## 硬门（临时 `ready: true` 树）

- `npm run build` **139 页**（交付树 `ready:false`，页数相同）。
- `BOOK=voxt ONLY=32 npm run transcript` 6 步、0 flags；双跑同 SHA-256 `362b0a2c518c43bc7a02789dcc28eaea8234fb79242b6240f2f95933c1f5e5ae`。
- `BOOK=voxt node scripts/deep-check.mjs 32` ok（6 sections 对 6 steps）。
- `BOOK=voxt ONLY=32 node scripts/zh-check.mjs` all clear。
- `BOOK=voxt ONLY=32 npm run readability` 6 步 0 mechanical problem（仅机械句长／术语表）。
- `BOOK=voxt ONLY=32 STEP=1 LANG=zh npm run mobile` 与 `STEP=3 LANG=zh` 三宽 no layout breaks；全章 `mobile` 仅剩 Step 5 既有 `cap 9.6` svg-shape 1 条，未改。
- **交付树 `ready:false`**：`BOOK=voxt ONLY=32 npm run transcript` 与 `mobile` 会按设计返回 `no ready chapters matched`。上面的 transcript／readability／deep-check／zh-check／mobile 数字只在临时 `ready:true` 树成立，不是交付树的 ready-only gate 通过；交付树上可复跑的是 direct-URL 的 `.bot/out/voxt244-audit.mjs`。

## 来源与边界

- 公开基线 `sglang-omni origin/main@4c9e486a1d`：`Voxt/internal/actnow/actnow.go:83-92,103-110,142-152`；`manifest.go:1-5,108-117`；`library.go:1-5`；`shared.go:19-25`；`runtime.go:1-13,122-135,202-254,256-297`；`Voxt/family.go:60-72,77-108`；`Voxt/internal/models/claims.go:25-78,162-191,175-190,180,193-209,230-240,262-283,328-336`；`actnowkit@v0.9.1/models/import.go:228-237`；`actnowkit@v0.9.1/models/v08_test.go:134-144`；`Voxt/internal/models/hub.go:106-114`；`Voxt/internal/settings/family.go:46-50`；`manager.go:197-211`；`actnowkit@v0.9.1/models/decide.go:185-241`；`actnowkit@v0.9.1/models/removed.go:119-142`；`actnowkit@v0.9.1/runtime/runtime.go:259-286`；`Voxt/docs/behavior.md:43-45,66-68,71,74,76`；`Voxt/docs/architecture.md:247,345-346`。
- 构造：16 GB 的 Mac、同系列应用的名字、2.5 GB 和 1.2 GB 的已加载／没在用模型、时间线位置、Step 1 的两个构造跟随应用与 Step 3 的五种输入。真实：小队文件名、`models.root`、HF 布局、认领与来源（`reused`／`migrated`）、两种删除范围与“先删文件再写删除条”的顺序、墓碑、`BusyError` 恢复认领、60% 上限、60 秒没在用、等 1 秒、500 毫秒粘贴等待、2.47 GB 模型大小、Gather 的 Import／notBrought／commit 与空 `want`、ImportAbsent 分支。模型身份：`Qwen3-ASR-1.7B-8bit`、`a8379a2`（由 `VOXT_MODEL_COMMIT.slice(0, 7)` 派生）。
