# 第 11 章评分卡 · Model storage and app updates（模型仓库与应用更新站）

日期：2026-11-27（同步协调固定 `26941bb` 复审：Step 5 GO）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。
材料：协调人固定 `fa8d912` 的 Step 1／2 复审、固定 `2760565` 的 Step 3 复审、固定 `3aa0d2d` 的 Step 4 复审（GO）、固定 `26941bb` 的 Step 5 复审（GO），及本轮 transcript、双语深入讲解、动画相位 DOM 审计。本轮模型不能读 PNG，不另记自评分，也不把静态视觉分或机械门当成内容通过。

> **分数状态：** 协调 `6467ab7` 内容基线 **R1–R5 54/60**、原 10 项非视觉 **119/120**、静态 R6 **12/12**、原 #4／#5 **24/24**，合计 R1–R5＋静态 R6 **66/72**；原十二项 **143/144**（协调记录纠偏后基线，见差异记录）。**不通过**（易读基线 R1–R5 54/60）；下表按最新协调分重记。

> **EVAL 第 6 节：** 协调固定 `26941bb` 复审通过 Step 5 的机制返工（GO：四相依次形成 feed 查询、应用内 `Voxt 2.0 → 2.1` 替换、无 feed 时匹配 DMG／发布页、helper 因版本不匹配而拒绝，3/3 转变均改变机制对象），机制 R6 从 `3aa0d2d` 的 **11/12** 升为 **12/12**，逐步 **2、2、2、2、2、2**；原十二项维持 **143/144**（协调记录纠偏：`26941bb` 只升机制分，见差异记录）。整章仍因易读基线 **NO-GO**。

## 协调人独立复审（`6467ab7`）

| 范围 | 分数 |
|---|---|
| 易读 R1–R5 | **54/60** |
| 静态 R6 | 12/12（无 phase 时的静态场景补评） |
| 原十个非视觉项 | **119/120**（逐步 19、20、20、20、20、20；第 1 步 #1 扣分保留） |
| 原 #4／#5 静态视觉 | 24/24 |
| 合计 | **143/144**；R1–R5＋静态 R6 **66/72** |
| 机制 R6（第 6 节，协调 `26941bb`） | **12/12**（逐步 2、2、2、2、2、2） |

**差异记录（已关闭，2026-11-27）：** 固定 `26941bb` 的复审正文曾把原十二项写成 144/144。协调人在 `.bot/memory/review.md` 的「记录纠偏：Voxt 11 原十二项 143/144」一节裁定：该 diff 只改 Step 5 组件相位与生成 transcript，逐步非视觉分仍为 19/20/20/20/20/20＝119/120（第 1 步 #1 扣分保留），原 #4/#5 仍为 24/24，算术合计只能是 **143/144**；上一轮写成 144/144 是协调记录错误，不对应任何内容加分。`.bot/memory/direction.md` lane d 段据此要求 d 撤回 144 的未决差异记录，本卡按纠偏后基线 **143/144** 记录，`866b58b` 的「公布 144/144、差异未决」记录作废。

结论：第 5 步 DMG／发布页条件路由已在各层统一，旧修复未回退；`c3a7773` 关闭第 5 步路由与评分卡合计，第 6 步机制 2/2；固定 `fa8d912` 通过第 1／2 步机制（各 2/2）；固定 `2760565` 通过第 3 步机制（2/2，GO）；固定 `3aa0d2d` 通过第 4 步机制（2/2，GO）；固定 `26941bb` 通过第 5 步机制（2/2，GO）。

| 步 | R1–R5（协调 `6467ab7`） | 原 10 项非视觉（协调） | R1 小学生复述 | 本轮处理 | 日期 |
|---|---|---|---|---|---|
| 1 | 8/10 | 19/20 | 装好应用时只有 280 MB；模型后来单独下载 2.47 GB，约是应用的 9 倍。 | 本轮改为 4 相位，每相只变一个对象、红框跟着它：模型卡 `0 B → 2.47 GB / 9 files`（红框停在模型卡）→ 加法式出现（红框在公式）→ 顶部出现 `2,467,856,503 ÷ 280,000,000 ≈ 8.8×`（红框在比值）；#1 数字代价扣分保留。 | 2026-11-26 |
| 2 | 9/10 | 20/20 | 一个固定提交决定模型库里的九个文件，每个文件都要用指纹核对。 | 本轮改为 4 相位，每相只变一个对象、红框跟着它：固定提交（红框在仓库卡）→ `model.safetensors` 的 SHA-256 打勾（红框在这两行）→ `vocab.json` 的 git blob ID 打勾（红框在这三行）→ `all checks pass`（红框在这一行）。修掉 `c3a7773` 复审的「末相同相新增 vocab ✓ 和 all checks pass，红框却已移到磁盘路径」。 | 2026-11-26 |
| 3 | 9/10 | 20/20 | 一个下载任务同时下模型和小模型，取消后已下的字节留着，下完要每个文件校验通过。 | 本轮改为 4 相位，每相只形成一个机制状态，红框跟随变化对象：进度停在取消点、已下字节保留（红框在进度条）→ 从取消点续传到 70%（红框在进度条）→ 续传满格（红框在进度条）→ 校验全部通过、出现 ✓（红框在状态行）。修掉 `c3a7773` 的「`next start continues` 下直接画满进度，末相校验文字变化在红框外」。 | 2026-11-27 |
| 4 | 9/10 | 20/20 | 用模型会启动一个服务器进程，空闲十分钟请求它停止，文件留在磁盘。 | 本轮改为 4 相位，每相只形成一个机制状态，红框跟随变化对象：服务器卡出现 `starting… → ready`（红框在服务器卡）→ `ready · idle 10/10 min`（红框在状态行）→ `stop request sent` 配 `the process still runs`（红框在状态行）→ `process exits → memory freed` 配 `files stay on disk`（红框在状态行）。修掉 `c3a7773` 的「首相红框在磁盘而服务器状态已变，末相把停止请求与进程退出合在同一相」。 | 2026-11-27 |
| 5 | 9/10 | 20/20 | 发布版有更新源时应用内换应用包；没有更新源时，有匹配的 DMG 就下载安装，没有匹配的才打开发布页；两条路都不碰模型。 | 本轮改为 4 相位，每相只形成一个机制状态，红框跟随变化对象：feed 查询待定（虚线 `update list ?`，红框在左侧面板）→ 应用内替换完成（`Voxt 2.1 on disk`，红框在左侧面板）→ 无源路线决定（`matching DMG` 与 `no match → release page`，红框在决定块）→ 重启前 helper 被拒（红框在拒绝盒）。`RESTART VOXT → UPDATE DONE` 改静态行；条件路由、开发版无更新、15 词 caption 与双语 deep 未动。协调固定 `26941bb` 复审 GO。 | 2026-11-27 |
| 6 | 10/10 | 20/20 | 下载看校验通过，卸载看进程退出，应用更新看重启完成。 | 加 3 相位：下载条件的 ✓ → 卸载条件的 ✓ → 更新条件的 ✓ 依次出现。 | 2026-11-26 |

**合计（协调 `6467ab7` 内容分 + `26941bb` 机制分，未通过）：** R1–R5 **54/60**；原 10 项非视觉 **119/120**；静态 R6 **12/12**，原 #4／#5 **24/24**；原十二项 **143/144**（协调记录纠偏后基线，`26941bb` 只升机制分）；R1–R5＋静态 R6 **66/72**；机制 R6 **12/12**（逐步 2、2、2、2、2、2）。整章仍因易读基线 R1–R5 **54/60** 记 **NO-GO**。

## 本轮修复（第 9 次，只第 4 步；作者证据，协调固定 `3aa0d2d` 已复审 GO）

- 按 direction 的最小单元只改第 4 步；保留第 1／2 步已通过相位，不回改待审第 3 步，不动第 5／6 步、caption、空闲 10 分钟、设置的 5/15/30/60 分钟边界和磁盘字节（2.47 GB、快照文件夹留着）。
- 第 4 步 `PHASE_COUNTS` 3→4：服务器卡 `starting… → ready` → `ready · idle 10/10 min`、`next use → restart` → `stop request sent` 配 `the process still runs` → `process exits → memory freed` 配 `files stay on disk`。旧版末相把「已发停止请求」和「进程退出 → 内存释放」合在同一相，现已拆成两个可逐一辨认的状态：请求发出时进程还在，退出才释放内存。
- 四相红框：首相随变化对象移到服务器卡（旧版红框在磁盘卡，服务器状态却在变），后三相都包住两行状态文字（桌面 y 184–234、手机 y 382–432），不再指向没有变化的对象。手机第 4 步的 LoopProgress 由 `H−44` 上移到 `H−60`，避开 H−28 的脚注。
- 末相舞台文字与旧末相比只多出 `files stay on disk`（字节边界保留），transcript 重生成只差这一行；连续两次生成逐字一致，**1502 词**，SHA-256 `b8e0a68bf731d07bdb93bf73545ea6cf24fe72b283d94feca7046d6338463444`。
- 审计 `.bot/out/voxt11-step4-audit.mjs`（可重跑，证据在 `.bot/out/voxt11-step4-audit/`）：英中桌面 1440×900 ＋ 英中 360／390／430 px 共 **8 组 × 4 相 = 32 个视图**，采集前核对 hydration（相位实际循环）、counter `04 / 06`、`data-animation-step/phase`、响应式 viewBoxWidth（桌面 720／手机 300）和 600 ms settling，按组件 bbox 完整截取。断言：四相状态行互不相同；相位 2 只含停止请求、不含进程退出；相位 3 只含进程退出、不含请求行；相位 1 含空闲上限；每相都保留「服务器退出后还留着」和 `2.47 GB`；相邻相位变化的文字必须完整落在当相红框内（含相位 3→0 回绕）；文字重叠、SVG 出界、红框描边压字均为 **0**，最低可见字体 **10.76 CSS px**（zh-360 的「循环」）。
- 首次采集发现 6 组视图里各有 2 张相邻相位 PNG 逐字节相同（DOM 状态互异，为后台 compositor 冻结帧，同 k2 在 ML 08 的问题）。已按同一修法把每组视图改用独立浏览器，并在采集时即时断言 PNG 不得与早先相位重复；重跑后 **32/32 张 PNG 全部不同**。
- 当前模型不能读 PNG，未记成已读视觉证据；以上相位证据为作者 DOM／几何实测，协调固定 `3aa0d2d` 已实读 32 张相位图并记本步 GO。

### 机械门槛（本轮，只第 4 步）

- `npm run build`：60 页通过。
- `BOOK=voxt ONLY=11 node scripts/transcript.mjs http://localhost:4473/learning-sglang`：6 步，无出界、重叠或脚注告警；连续两次生成逐字一致。
- `BOOK=voxt ONLY=11 STEP=4 npm run readability`：0 机械问题。`BOOK=voxt node scripts/deep-check.mjs 11`：通过。`BASE=…4473 BOOK=voxt ONLY=11 node scripts/zh-check.mjs`：all clear。
- `BOOK=voxt ONLY=11` 英、`LANG=zh` 中、`LANG=zh STEP=4` 中 `mobile`（位置参数指向 4473）：360／390／430 px 均 no layout breaks，中文第 4 步字号门通过。

## 本轮修复（第 8 次，只第 3 步，协调 `2760565` 已复审 GO）

- 按 direction 的最小单元只改第 3 步；第 4／5 步留给后续轮，不动第 1／2／6 步、caption、2 GB 空位、Silero VAD、取消语义和字节／百分比算式。本 clone 的 `node_modules` 又是指向主 checkout 的符号链接，已换成本目录真实安装，未再经过主 checkout。
- 第 3 步 `PHASE_COUNTS` 3→4：取消停在 40%、字节保留 → 从取消点续传到 70% → 续传满格 → `Checks: all 9 files pass; the job is done.` 与 `2.47 GB ✓`。取消标记线在四相都保留，只作已发生取消的记录，不再随相位消失。
- 四相红框：前三相包住进度条、取消标记和状态行（填充宽度与状态文字都在框内），末相移到状态行（变化对象是校验文字与 ✓）；不再指向没有变化的 CHECK 卡。复审指出第一版前三相框底在状态文字上方、相位 1／2 变化的状态行在框外（live DOM `statusInsideFocus: false`），已把前三相框加高到含状态行，桌面框底 y=184、手机 y=176。末相舞台文字与旧末相逐字相同，transcript 重生成无 diff。
- 审计补「变化元素必在框内」断言：逐视图配对相邻相位的文本槽位与填充宽度，任何变化元素的 bbox 必须完整落在当相 `.motion-focus` 内（相位 0 校验下一相要变的对象）；32 个视图全部通过，桌面相位 1／2 的 `statusInsideFocus` 与 `fillInsideFocus` 均为 true。

### 机械门槛（本轮，只第 3 步）

- `npm run build`：60 页通过。
- `BOOK=voxt ONLY=11 node scripts/transcript.mjs http://localhost:4471/learning-sglang`：6 步，无出界、重叠或脚注告警；生成文件与已提交版本**无 diff**。
- `BOOK=voxt ONLY=11 STEP=3 npm run readability`：0 机械问题。`BOOK=voxt node scripts/deep-check.mjs 11`：通过。`BASE=…4471 BOOK=voxt ONLY=11 node scripts/zh-check.mjs`：all clear。
- `BOOK=voxt ONLY=11` 英、`LANG=zh` 中、`LANG=zh STEP=3` 中 `mobile`（脚本只认位置参数，前一次误用 `BASE=` 连到 4321 外部服务的结果作废）：360／390／430 px 均 no layout breaks，中文第 3 步字号门通过。
- 逐相审计 `.bot/out/voxt11-step3-audit.mjs`（可重跑，证据在 `.bot/out/voxt11-step3-audit/`）：英中桌面 1440×900 ＋ 英中 360／390／430 px 共 **8 组 × 4 相 = 32 个视图**，相位身份由 `data-animation-phase` 轮询确认，核对 hydration、counter `03 / 06`、响应式 viewBoxWidth 和 settling 后截取完整组件。填充宽度逐相 248→434→620→620（手机 96→168→240→240），取消标记四相均在，✓ 只在末相出现；文字重叠、SVG 出界、红框描边压字均为 **0**，最低可见字体 **10.76 CSS px**。32 张 PNG 已保存；当前模型不能读 PNG，未记成已读视觉证据。

## 本轮修复（第 7 次，只第 2 步，已经 `fa8d912` 复审通过）

- 按 direction 的最小单元只改第 2 步；第 3–5 步留给后续轮。本 clone 的 `node_modules` 曾是指向主 checkout 的符号链接（Vite 写缓存被围栏拒），本轮换成本目录真实安装，未再经过主 checkout。
- 第 2 步 `PHASE_COUNTS` 3→4：`all checks pass` 与 vocab ✓ 拆成两相，磁盘路径一相取消（它从不变，不该被红框指）。四相红框：仓库卡 → safetensors 两行 → vocab 三行 → `all checks pass` 一行。
- 桌面仓库卡内英文 `= first 7 of the full commit` 宽 251 px、越出卡片并被相位 0 红框边穿过，改为与手机一致的 `= first 7 chars`；中文未动。transcript 重生成只差这一行。
- 逐相 DOM 审计（英桌面 1440×900 ＋ 中文 390 px 手机，相位身份由 `data-animation-phase` 确认，focus rect 经 240 ms 过渡后采 `getBBox()`）：p1 只新增 SHA-256 ✓、p2 只新增 git blob ✓、p3 只变 `all checks pass`，红框严格包住当相变化行，全部 8 个采样的 stroke 与相邻文字相交数为 **0**。

### 机械门槛（本轮，只第 2 步）

- `npm run build`：60 页通过。
- `BOOK=voxt ONLY=11 npm run transcript`：6 步，无出界、重叠或脚注告警；与组件一致（仅上述一行英文变化）。
- `BOOK=voxt ONLY=11 STEP=2 npm run readability`：0 机械问题。`BOOK=voxt node scripts/deep-check.mjs 11`：通过。`BOOK=voxt ONLY=11 node scripts/zh-check.mjs`：all clear。
- `BOOK=voxt ONLY=11` 英、`BOOK=voxt ONLY=11 STEP=2 LANG=zh` 中 `mobile`：360／390／430 px 均 no layout breaks。
- 当前模型不能读 PNG；以上相位证据为作者 DOM／bbox 实测，协调固定 `fa8d912` 已实读相位图并记本步 GO。

## 本轮修复（第 6 次，只第 1 步，已经 `fa8d912` 复审通过）

- 按 direction 的最小单元，从 `ls-d-1126-163623` 旧草稿只移植第 1 步相关 hunks；第 2–5 步留给后续轮，旧草稿原树未动。
- 第 1 步 `PHASE_COUNTS` 3→4：模型卡 `0 B / 0 files` → `2.47 GB / 9 files` 单独一相（红框留在模型卡），加法式单独一相（红框移到底部公式），顶部比值 `2,467,856,503 ÷ 280,000,000 ≈ 8.8×` 单独一相（红框移到副标题）。修掉 `c3a7773` 复审的「第二相同相改模型卡＋顶部数字＋底部公式、第三相红框移到没变化的应用卡」。
- 副标题改为 `the model arrives separately from the app`，末相才换比值；公式前两相留空。末相舞台文字与旧末相逐字相同，transcript 重生成无 diff。
- 组件根节点补 `data-animation-step` / `data-animation-phase` / `data-animation-final-phase`，transcript 末相位采集可复现（对六步都生效，其余五步内容未改）。
- 同步机制栏为协调 `c3a7773` 的 **7/12**（逐步 1、1、1、1、1、2），关闭 review.md 的评分卡同步项；本轮不自行把第 1 步记为 2/2。

### 机械门槛（本轮，只第 1 步）

- `npx astro build --config .astro/local.config.mjs`：60 页通过（node_modules 是主 checkout 的符号链接，Vite 缓存走本 clone 的 `.astro/vite-cache`，dev 用独立端口 4399）。
- `BOOK=voxt ONLY=11 node scripts/transcript.mjs http://localhost:4399/learning-sglang`：6 步，无出界、重叠或脚注告警；生成文件与已提交版本无 diff。
- `BOOK=voxt ONLY=11 STEP=1 npm run readability`：0 机械问题。`BOOK=voxt node scripts/deep-check.mjs 11`：通过。`BASE=...4399 BOOK=voxt ONLY=11 node scripts/zh-check.mjs`：all clear。
- `BOOK=voxt ONLY=11 STEP=1` 英／中 `mobile`：360／390／430 px 均 no layout breaks。
- 桌面 1440×900 `getScreenCTM()` 字号：英文最低 **11.50 CSS px**、中文最低 **12.31 CSS px**（≥10 门）。
- 逐相 DOM 审计（英桌面＋英手机，相位身份由 `data-animation-phase` 确认）：p0→p1 只变模型卡两行（红框留模型卡），p1→p2 只出现公式（红框在公式），p2→p3 只变副标题比值（红框在副标题）；截图存 `.bot/out/voxt11-step1-phases/`。当前模型不能读 PNG，未记成已读视觉证据。

## 本轮修复（第 5 次，协调 `c3a7773` 已复审：机制 7/12）

- 六步都加了 `phase`／`nextLap()`／`<LoopProgress>`：每步 3 个 hold 相位，相位里改舞台对象和数字，不只是红框巡游。
- 第 1 步：模型大小从 `0 B` 长到 `2.47 GB`，再出现模型／应用的比值。
- 第 2 步：两个指纹检查分别打勾，最后显示全部通过。
- 第 3 步：下载条从取消点续传满格，末尾显示校验通过。
- 第 4 步：服务器从启动到就绪、空闲十分钟、发停止请求、进程退出释放内存。
- 第 5 步：应用包替换、重启前 helper 被拒、重启后更新完成。
- 第 6 步：三种完成条件的 ✓ 依次出现。
- 评分卡：按协调 `6467ab7` 的逐步分与合计重记（54/60、119/120、24/24、143/144，逐步 R1–R5 8/9/9/9/9/10、原 10 项 19/20/20/20/20/20），并明确机制 R6 旧值 0/12。

## 机械门槛（本轮修复后）

- `npm run build`：60 页通过。
- `BOOK=voxt ONLY=11 node scripts/transcript.mjs http://localhost:4322/learning-sglang`：6 步，无出界、重叠或脚注告警；连续两次逐字一致（SHA-256 `22f8695915e45441d6f38bbec9ccf996a6be5dd0d05cbf922d74cc13cbea696a`，1510 词，较 pinned 只多 `a card then asks for a restart` 一行）。
- `BOOK=voxt ONLY=11 STEP=5 node scripts/readability.mjs`：0 机械问题。
- `BOOK=voxt node scripts/deep-check.mjs 11`：通过。
- `BASE=http://localhost:4322/learning-sglang BOOK=voxt ONLY=11 node scripts/zh-check.mjs`：通过。
- 英中本章 `mobile`：360、390、430 px 无布局断裂；`ONLY=11 STEP=5 LANG=zh` 字号门通过。
- DOM 相位审计（`.bot/out/voxt11-step5/audit.mjs`，英中 × 桌面／390 px）：第 5 步 p0→p1、p1→p2、p2→p3 每次只有一个对象的文字新增／消失，且全部落在红框内；四相均无文字出界、无重叠。

## 待办与边界

- 协调固定 `2760565` 已复审第 3 步四相证据（`.bot/out/voxt11-step3-audit/`）并记 GO；固定 `3aa0d2d` 已复审第 4 步（32 张相位图与双语高 viewport 重拍）并记 GO；固定 `26941bb` 已复审第 5 步并记 GO（两次 transcript 均 **1,510 词**、SHA-256 `22f8695915e45441d6f38bbec9ccf996a6be5dd0d05cbf922d74cc13cbea696a`，英中各四相最低可见字 **10 CSS px**），机制 R6 升为 **12/12**。整章仍因易读基线 R1–R5 **54/60** 记 **NO-GO**，不能记整章完成。Voxt 10 displayed Step 1 的 `bd884d2` 冻结待协调固定复审；Voxt 12 排在性能公开谱系（`docs/plan-voxt.md`）与本书 P0 清理之后，当前不开。
- 本 lane 模型无图像输入，上述 **80 张**相位图（第 3 步 32、第 4 步 32、第 5 步 16）为作者证据；协调固定 `2760565`（第 3 步）、`3aa0d2d`（第 4 步）与 `26941bb`（第 5 步）已分别实读相位图并各记 GO。
- 本轮未跑真实 Voxt、模型下载、更新或模型进程；事实按 pinned `sglang-omni origin/main@c2fc0f102c61daee13c73ced280970a7d72ed12d` 核对。模型不能读 PNG；六步的视觉验收已由上述固定复审完成，主人最终视觉与产品验收另计。

## 2026-12-15（Voxt-185：第 4 步 caption 英中同步；覆盖矩阵为第 16 章章级说明）

> **状态：scoped 文本／机制修复，Voxt-185 保持开放。** 视觉 #4／#5 未目视；第 4 步的 R2 已由拆分修复（删除另起第 5 步，见下节）。EVAL §0 的 12/12 仍缺截图验收、§2 缺截图评分，因此不记内容验收通过。

- **范围（最新到 13:55）**：把第 4 步拆成两步（服务器的一生、删除一个模型），保存第一个请求机制；改两步的英中 caption；第 16 章覆盖矩阵的标签与总数。第 1～3、6、7 步内容未动。
- **范围内冷读（读者＝本 lane，不是真实儿童；只看第 4 步的图、caption 与双语深讲）**：读到的疑问都在这步或前章有答案——「服务器是什么」在图里 `qwen3_asr_server` 与「从文件夹读模型」；「ready 是什么」在相位行 `starting… → ready`；「不就绪会怎样」在 `No ready in 180 s kills that process`；「哪些文件留下」在磁盘卡 `stays after the server exits` 与 `2.47 GB`；「claim／tombstone／repo lock」在图注与失败条。无未决洞。
- **R1–R6（本步）**：R1 **2**（复述：「用模型时第一次要等服务器准备好，才拿到第一段文字；十分钟没人用就要求它停，文件还在磁盘上」）；R2 **2**（13:20 拆分后本步只讲服务器的一生，删除另起第 5 步）；R3 **2**；R4 **2**（按 `scripts/readability.mjs` 的口径：英文 15＋9 词、两句；中文 22＋15 字、两句）；R5 **2**；R6 **2**（同一行 p0 等就绪 → p1 第一段文字 → p3 又空闲，红框从整块收到该行）。**R1–R5 10/10、R6 2/2，但仍不记 12/12 为内容通过**（缺截图评分与视觉实读）。
- **原十二项（只本步）**：#1 动机 2、#2 不假设 2、#3 数字来源 2、#6 前后对比 2、#7 步步相连 2、#8 没有修辞 2、#9 深度说明 2、#10 事实对 2、#11 中文说人话 2、#12 深讲完整 2 ＝ 非视觉 10 项 **20/20**；**#4 图自己说话、#5 颜色一个意思：NO-GO（未目视；本模型无图像输入）**。本步只记「文本与机制 GO，视觉未验收」，不写 24/24。
- **机制两态证据**：`.bot/out/voxt185-step4-states.mjs` → `.bot/out/voxt185-step4-states/states.json`。现在同时采第 4／5 步：英桌面／中桌面／中文 390 × 直接步与「上一步 + ArrowRight」× p0／p1／p3，共 **36 状态、36 张互不相同的 PNG、`failures=[]`**。第 4 步断言同一行 `x|y` 在三个相位不变、文字依次为等就绪／第一段文字／请求完成；第 5 步断言同一行计数 `1/4 → 2/4 → 4/4`；两步最低可见字号都 **11 CSS px**，双语 caption 都点名各自机制。
- **覆盖矩阵记录（第 16 章）**：基础表 139 条 = 5 shown／88 named only／46 omitted／0 deferred；加 11-29／30 的 6 个 PR（7 个主题成员）= 5／93／48、145 个不同 PR／146 个成员；主题 5 的落点按相位写第 4 步内存面板最后一行，主题 6 的未测带在第 6 步。`npm run voxt-coverage` 通过；**七个负控**均以非零退出：总数 93→94、`0 deferred`→9、未测带 Step 6→Step 3、删掉 `ready → first text back`、计划基础数 88→93、shown `#4497`↔named `#4407`（双语原位互换）、omitted `#4640`／`#4644`↔named `#4063`／`#4324`（双语原位互换）。后两个只有钉住分类的断言能抓到，总数与英中对照都仍然成立。
- **机械门（dev 4325，13:20 复跑）**：build **137 页**；`BOOK=voxt ONLY=11 transcript` 两次同 SHA `58007baabf4cd92e0959b5a65df95d2e25e4ef7eace3e5a5ea9e3d6a47c96926`（7 步、0 flag）；`mobile` 英文三宽与 `ONLY=11 STEP=4/5 LANG=zh` 均 no layout breaks；`readability` 第 4／5 步各 ok；`deep-check 11` ok（7 节）；`zh-check 11` all clear；`npm run voxt-coverage` 通过。

### 2026-12-15 13:20（第 4 步拆成「服务器的一生」与「删除一个模型」两步）

- **改动（教程文件）**：`ModelStorageUpdates.svelte` 从 6 步扩成 7 步：第 4 步只留服务器的一生（首次使用→就绪→空闲→停止请求→退出、第一个请求行、180 秒边界）；删除另起第 5 步；原第 5／6 步顺延为 6／7。双语深讲各加一节（`Step 5 · Deleting a model`／`第 5 步 · 删除一个模型`），第 4 步的删除段落移过去；MDX 双语出处段落同步改号。会议章的 `Ch. 11 Step 6` 回指改到 Step 7；`release-pipeline` 的「更新是第 11 章第 6 步」在新编号下才成立，保留。
- **第 4 步评分**：R1–R5 **10/10**（R2 由拆分修复：本步只讲服务器的一生）、R6 **2/2**；原十二项非视觉 10 项 **20/20**；**#4／#5 NO-GO（未目视）**。
- **第 5 步旧评分已撤回**：13:20 版把四件事、两种范围结果与锁失败画成同一次完成（`4/4`＋`BusyError`＋`nothing removed`），违反 EVAL 的分支与删除链规则；那一版的 20/20 不作数。

### 2026-12-15 13:55（第 5 步按分支重画：成功链 + 二选一 + 另一次失败）

- **改动（教程文件）**：第 5 步分三段，各自标身份：**SUCCESS RUN · four events · one scope**——卡 1 改为 `REQUEST UNLOAD`，状态 `asked`（不是完成；进程可能还在跑），`2 · STOP DOWNLOAD`→`stopped`、`3 · DROP CLAIM`→`dropped`、`4 · REQUEST DELETE`→`requested`，计数写 `event n of 4`，不写 done；**ONE SCOPE PER RUN · the two outcomes are alternatives**——CASE A This App 留着别人还在认领或加载的文件，CASE B All Apps 删掉并写墓碑；**CASE C · LOCK HELD · a different run**——BusyError、认领留着、第 3、4 件不发生。手机同标签的单行版。双语深讲、MDX 出处段同步；caption 改为「一次一个范围；锁被占就失败」。
- **第 5 步评分（已撤回——见 14:05 节；事实 #10 当时写错）**：R1 **2**（复述：「删一个模型按顺序做四件事，一次只选一个范围；锁被占那一次不算这四件」）、R2 **2**、R3 **2**、R4 **2**（按 `readability.mjs` 计数器：英 9＋15 词；中 20＋22 字）、R5 **2**、R6 **2**（探针实测同一行计数 1/4→2/4→4/4，卡状态随相位变）。原十二项非视觉 10 项 **20/20**：锁失败与成功链现在是不同运行，事件 3、4 不在失败路径；**#4／#5 仍 NO-GO（未目视）**。
- **证据**：探针新增分支断言（成功链标签、A/B/C 标签、`claim kept`、`no event 3 or 4`、`REQUEST UNLOAD` 只记 `asked`、禁止 `done`／`events done`／`做完：`）与 `branchViolations()` 规则 + `SELF_TEST=1` 自检：旧场景（`4/4 done + BusyError + nothing removed`）被拒 **4 条**，新场景 0 条。截图改为截前读相位、截后再读一次，相位或 counter 变动即重拍（900 ms 相位下此前会拍到下一相）。结果 **36 状态、36 张不同 PNG、`failures=[]`**。
- **仍缺**：视觉实读（无图像输入，36 张相位图在 `.bot/out/voxt185-step4-states/` 分步分视图存好）、真实儿童冷读。**Voxt-185 保持开放**；关闭条件：视觉实读通过。
- **未跑**：真实 Voxt／模型下载／更新。第 1～3、6、7 步的旧分数与证据不变。


## 2026-12-15 协调固定复审 `1ad393dc28d8` · Voxt-185 Step 4

**Voxt-185 关闭；Step 4 与 Step 3→4→5 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩其他步、后续提交或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 第一次先启动并等到 ready 才接收请求；第二次复用同一服务器。空闲到期只发停止请求，进程退出后模型文件还在。 | 24 | 0 / 0 |

- 首次 `launch → starting → ready`、第二次复用、Server settings 的空闲上限、后台 tick 停止请求与磁盘保留均和固定公开实现一致；中文手机恢复图→caption→controls 阅读顺序。
- 固定 build **137 页**；transcript 双跑同 SHA，目标 readability／deep／zh／英中三宽 mobile 全过。Ch.11／Ch.16 着陆审计 **12 entries**，本步无失败，最低 **10.03071933962264 CSS px**。
- coverage 双跑均 **5 shown／93 named only／48 omitted，145 distinct PRs／146 memberships**，base **139/5/88/46/0**。
- 后续 `c071696b`、`e895a6f2`、`fc972789` 不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2100-review/fixed-review.md`。

### 2026-12-15 14:05（第 5 步按 `decide.go` 的真实顺序改正：认领先去掉，锁失败再放回）

- **错在哪**：13:55 版写「claim 从未去掉、第 3、4 件不发生」。`actnowkit@v0.9.1/models/decide.go:185-241` 的顺序相反：先 Unclaim，再 `TryLockRepo` 不等待；锁被占时恢复存下的认领并返回 `BusyError`，`DeleteSnapshot` 不调用。仓库自己的共享模型库章（`voxt-shared-model-library` 深讲）也记的是这个顺序。
- **改动（教程文件）**：第 5 步 CASE C 改成真实顺序——`3 · claim dropped → 4 · ask for the repo lock → another app holds it`，再一行 `the saved claim is restored · DeleteSnapshot never runs`；手机为 `claim dropped → lock fails → restored` / `BusyError · no snapshot removed`。ARIA、双语深讲、MDX 出处段同步改成同一顺序，并引用 `decide.go:185-241`。桌面／手机高度各 +20／+10，标签用词与成功链一致。
- **评分（恢复并重记）**：第 5 步 R1–R6 全 **2**；原十二项非视觉 10 项 **20/20**，#10「事实对」的依据是 `decide.go:185-241` 的 Unclaim→TryLockRepo→restore→无 `DeleteSnapshot` 顺序，与舞台、深讲、MDX 一致。**#4／#5 仍 NO-GO（未目视）**；DOM 探针的 `failures=[]` 不当作视觉通过。
- **证据**：探针的 `branchViolations()` 改为要求「认领去掉 → 恢复 → 不删快照」，并把 `claim kept`／`no event 3 or 4`／`done`／`events done` 列为禁止文本；`SELF_TEST=1` 自检：「claim kept / no event 3 or 4」场景被拒 **5 条**、旧的 `4/4 + BusyError` 场景被拒 **6 条**、新场景 0 条。截图仍为截前／截后双检相位。
- **机械门（dev 4325）**：build **137 页**；`ONLY=11 transcript` 两次同 SHA `060164beb4ab1ee75390bcb1a5a9e47f2348b397f897aa4312a535ffb41c7c40`（7 步、0 flag）；`mobile` 英文三宽与中文 Step 4／5 三宽 no layout breaks；`readability` 第 4／5 步 ok；`deep-check 11` ok；`zh-check 11` all clear；`voxt-coverage` 通过；探针 **36 状态、36 张不同 PNG、`failures=[]`**。
- **仍缺**：视觉实读（无图像输入）、真实儿童冷读。**Voxt-185 保持开放**；关闭条件：视觉实读通过。

## 2026-12-15 协调固定复审 `e895a6f2a639` · Voxt-185 Steps 4／5

固定 `e895a6f2a6392ad5dd475bb61772e634fb299bcf`，含 queued ancestor `c071696b`。**Step 4 与 Step 3→4 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Voxt-185 保持已关闭，不重复累计。Step 5 与 Step 4→5→6 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞；新增 Voxt-213（P2）。** 不扩其他步、后续提交或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 第一次等服务器 ready 才收到文字；再次使用会复用它，空闲停止后模型文件还在。 | 24 | 0 / 0 |
| 5 | 12 | 删除按顺序做四件事；文件范围看 This App／All Apps，repo lock 被占时会报 BusyError。 | 23 | 0 / 1 |

- Step 4 的首次 ready、复用、空闲停止和文件保留均可复述；180 秒是就绪超时，不是下载时长。Step 5 的四事件、共享文件、tombstone 与 BusyError 边界闭合，删除请求不等待服务器退出。
- 固定 build **137 页**；transcript 双跑同 SHA，目标 readability／deep／zh／英中三宽 mobile 与 `voxt-coverage` 全过。审计 **36 states、24 failures**：**18 server checks passed**；delete 的 **18 `no row matched`＋6 caption-mechanism mismatches** 均为寻找旧行／旧 caption 的 stale harness，不计产品失败。
- Step 5 的 `.motion-focus` 红框在英文桌面和中文 390 px 末相穿过事件文字／卡片，记 **Voxt-213（P2）**。代表图 `state/coord-1215-2140-review/d-audit/delete-en-desktop-direct/p3.png`、`delete-zh-390-direct/p3.png`。
- 后续 `241e8fd4`、`e795de5a`、`8a957515`、`8f625956` 及其他提交只算未审材料，不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2140-review/fixed-review.md`。
