# 第 33 章评分卡

## 2026-12-15 ML-193 Step 1：五次前向的代价与全章地图（待协调固定复审）

- **范围**：新增章首 Step 1，把后续顺序固定为 setup→schedule→decode→output；全章由七步变为八步。Step 1 先用 `4 + 1 = 5` 说明一块不能一次算完，再以同一 r0 和 b0…b3 展示四道工序。桌面与手机都保留块内身份、首次术语解释和末相因果链。
- **冷审整改**：pstack-reviewer 因配置模型不存在未运行。general reviewer 首轮 **NO-GO**，指出 bN 未定义、蓝色多义和动机滞后，以及手机 controls／Schedule 文本出界；第二轮内容满分，但英文 430 px controls 仍低 **0.21875 px**。逐项修复并严格取消 1 px 容差后，同一 reviewer 终审 **GO**。Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1 为「一个块要算五次，前四次每次填一个空位，最后一次把整块算完，再输出结果。」这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **定向矩阵**：`.bot/out/ml193-full/s1/` 至 `s8/` 合计 **123 entries、902 stage states＋64 deep states、failures=[]**，覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉。最低可见 SVG 字 **10.039409722222222 CSS px**；英文 430 px controls 最大底边 **842.90625 < 844**。FAST 全章另有 **40 entries、229 states、failures=[]**，八步均有本步对象状态变化，M=8／S=0／F=0／X=0。
- **硬门**：build **137 页**；transcript 连跑均 **8 steps、0 flags**，SHA-256 同为 `fa35686ab8256028d5ae7342a68173563ab8103a3cfc0e2fd8bb068a3423bd56`；readability **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；本章英中及 Steps 1／2／4 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml193-full/s1/s1-en-1440-direct-p8.png` 与 `s1-zh-390-direct-p8.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人目检、真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。检查使用本树 4889 dev server，轮末关闭。ML-193 保持开放，下一合格 P1 为 ML-194；ML-210 是 P2，不抢占本项。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 一个块要算五次，前四次每次填一个空位，最后一次把整块算完，再输出结果。 | 24 | 0 | 0 |

## 2026-12-15 协调固定复审 `4341390a5bb6` · ML-191 Step 3 后续

**ML-191 保持在 `e786ef98` 的已关闭状态；Step 3 与 Step 2→3 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 本次 fresh review 不重开、不重复累计关闭，不扩为 Step 3→4、其他步或全章 verdict。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 3 | 12 | 每次先重读笔记本里的旧 KV，再只给当前块生成新的 Q／K／V，不把旧字重新写进输入。 | 24 | 0 / 0 |

- 可见 transcript、caption、图上身份和 deep 一致：两次前向均重读缓存 prompt KV，旧 prompt ID 不重新注入 `forward_batch.input_ids`；**ML-192** 的 Step 3→4 跟进不受本 verdict 影响。
- 固定 build **137 页**；transcript 双跑均 **7 steps、0 flags**，SHA-256 同为 `2a58effac63466fd10d9361106bd49ce45e6b016a65f7837f55676297868d1ef`；目标 readability／deep／zh／英中三宽 mobile 全过。
- 独立审计 **21 entries、117 stage states（含 3 reduced）＋8 deep states、96/96 visible-state checks、failures=[]**；最低可见字 **11.172395833333333 CSS px**，手机 controls 最大底边 **838.9375 < 844**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2020-review/fixed-review.md`、`k2/ml191-audit/report.json`。

## 2026-12-15 ML-192 Steps 4–7：同一请求从 ForwardBatch 到流式提交（待协调固定复审）

- **范围**：接续 ML-191，只改 Steps 4–7 与相邻接缝、双语 deep／出处、规划、生成 transcript、定向审计和本报告；不改其他章、其他书或 `.bot/memory/`。请求 `r0` 在块准备、EXTEND、迭代 `ForwardBatch` 和输出处理间保持身份，`prefix_len = 2`、当前输入 4 与 `start = 0` 不再混用。
- **机制闭环**：候选与选择只改当前 `ForwardBatch`，`r0.output_ids` 到 Step 7 才依次变为 `[A]`、`[A,EOS]`。输出处理选择 `batch.reqs[0] = r0`，以 `req.finished()`、`finished_len = 2` 和 `FINISH_MATCHED_TOKEN` 停止，随后 `stream_output([r0])` 一次。`max_new_tokens = 4` 排除长度门抢先停止；图外分支分别说明上限大于四和实际上限四的结果。
- **独立冷审**：general reviewer 经多轮 NO-GO 后终审 **GO**，Steps 4–7 各 **12/12、24/24、0 内容洞、0 显示洞**。修复包括 plain logits、EOS 同期解释、deep 的 `N` 定义、未写入槽而非虚构旧值、`max_new_tokens` 条件、中文手机措辞、中文断言、无停止分支的长度结局、英文手机 controls 和卡内文字。R1 见表；这是作者材料，不转成协调 verdict。真人儿童冷读未运行。
- **定向矩阵**：`.bot/out/ml192-audit/report.json` 为 **64 entries、402 stage states＋32 deep states、failures=[]**，由 `scripts/ml33-audit.mjs` 重跑。覆盖英中桌面、英中 360／390／430 px、direct／previous、reduced motion 和双语抽屉；检查逐相机制、请求身份、卡内文字 containment、文字几何、字号、controls 纵向预算和 deep 焦点／公式／表格。英文 Step 7 controls 在 360／390／430 px 的最大底边分别为 **826.39／810.94／841.61 < 844**。
- **硬门**：build **137 页**；transcript 连跑均 **7 steps、0 flags**，SHA-256 同为 `1aee9998b362acd8a36bed62eb13bae3b0188f598954924909ace179642a5577`；全章 readability **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；本章英中及 Step 7 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **边界**：代表图 `.bot/out/ml192-audit/s7-en-390-direct-p5.png`，同目录有各步英中桌面／手机的逐相图和双语抽屉图。当前模型不能读取 PNG，未目检或声称视觉通过；reviewer 使用 live DOM 与几何证据。真人目检、真实儿童冷读、真实模型／GPU／SSE、辅助技术和全站回归未运行。`node_modules` 原指向协调 checkout，只删除本目录符号链接并 `npm ci`，package 文件未变。检查使用本树 4888 dev server，轮末关闭。ML-192 保持开放，下一合格 P1 为 ML-193。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 显示洞 |
|---|---:|---|---:|---:|---:|
| 4 | 12 | 一次前向给每个空格一个候选和它的可能性分数。 | 24 | 0 | 0 |
| 5 | 12 | 每次填一个空格，再重算其余空格，还没有写下最终回答。 | 24 | 0 | 0 |
| 6 | 12 | 五次前向复用同样四个格子，每个格子写入五次新值。 | 24 | 0 | 0 |
| 7 | 12 | 块给出 A、EOS、B、C，请求只保留 A 和停止标记，再发送一次结果。 | 24 | 0 | 0 |

## 2026-12-15 协调固定复审 `e786ef98` · ML-191 Step 3

**ML-191 关闭；Step 3 与 Step 2→3→4 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩为其他步或全章 verdict。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 3 | 12 | 每次只重算新块里的四格，再从笔记本里重读旧的两格，不把旧字重新写进输入。 | 24 | 0 / 0 |

- 两次前向均先重读缓存 prompt KV，再为当前块生成新的 Q/K/V；当前块逐行重建 `4 × (2 + 4) = 24` 个可读格，旧 prompt ID 不重新注入 `forward_batch.input_ids`。固定源码没有候选报告所称的 noise／context schedule 或 repeat-static／temporal 分支，不补写不存在的功能。
- 固定 build **137 页**；transcript 双跑均 **7 steps、0 flags**，SHA-256 同为 `896fa641b1599cac1205aff0448813567d221e5cf09b3910972231c9f03638e3`；目标 readability／deep／zh／英中 mobile 全过。
- 独立审计 **19 entries、115 stage states（含 3 reduced）＋8 deep states、96/96 visible-state checks、failures=[]**；最低可见 SVG 字 **11.2984375 CSS px**，手机 controls 最大底边 **838.9375 < 844**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1930-review/fixed-review.md`、`k2/ml191-audit/report.json`。

## 2026-12-15 协调固定复审 `13c23472bfa1` · ML-190 Step 2

**ML-190 关闭；Step 2 与 Step 1→2→3 接缝 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** 不扩为其他步或全章 verdict。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 请求记住两个旧 token，但这次计算只拿到编号 0、1、2、3 的四个空格。 | 24 | 0 / 0 |

- 图上使用真实 `DllmConfig.block_size`，分别落点配置、调度、掩码初始化与缓存 ID 切除、位置覆盖、当前块／缓存 KV 读取及低置信度调用；固定源码树没有 `dllm/block_diffusion.py`，不再使用失效指针。
- 固定 build **137 页**；transcript 双跑均 **7 steps、0 flags**，SHA-256 同为 `1e87b851394933efec7229955697e8ce63bdab991313c9898de335579352efec`；目标 readability、deep-check、zh-check、英中 mobile 全过。
- 独立审计 **35 entries、155 stage states（含 3 reduced）＋8 deep states、120/120 visible-state checks、failures=[]**；手机 controls 最大底边 **841.546875 < 844**。代表桌面、手机和 deep 实图已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1711-review/fixed-review.md`、`ml190-audit/`。

## 2026-12-15 协调固定复审 `1610afa9` · ML-189 Steps 1／5 与相邻接缝

**Steps 1／5 与 Step 1→2、Step 4→5→6 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。ML-189 关闭，不扩其他步或全章。**

- 共享 `p1 → p3 → p0 → p2` 的每个位置先 `selected`、后 `revealed`；revealed 位置退出后续 `topk`，Step 5 只重算仍存活的掩码候选。
- 使用固定提交的 `.bot/out/ml189-audit.mjs` 重跑：**38 entries、230 stage states（含 6 reduced）＋16 deep states、192/192 visible-state checks、M=2、failures=[]**。固定 build **137 页**，目标 readability／deep／zh／英中 mobile 通过。
- transcript 最终双跑均为 7 steps，SHA-256 同为 `c3197828843957320d994d011b4aa27ec3a7f9120e1f83a16d236aec06413d28`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1452-review/fixed-review.md`、`ml-audit-1610.log`。

## 2026-12-15 ML-191 Step 3：每次前向重算当前块、重读缓存前缀（待协调固定复审）

- **范围**：direction 的 k2 queued 为空，上一轮报告把 ML-188–192 列为活跃批次，因此先修 **ML-191**，较低编号开放项不按全局数字顺序插队；ML-115／116 不重复返工。只改 Step 3、Step 2→3 接缝、双语出处和本章规划，不改其他步、其他章、其他书或 `.bot/memory/`。固定 `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18` 的算法目录只有 `LowConfidence`，没有 `noise_schedule`、`context_schedule`、`repeat-static` 或 `temporal` 分支，因此不补写不存在的功能；ML-191 保持开放，下一合格 P1 为 ML-192。
- **真实执行顺序**：动画连续演示两次前向。每次先让两个缓存列和读取标记亮起，再为当前块生成新的 Q/K/V，逐行重建 `4 × (2 + 4) = 24` 个可读格；缓存 prompt 通过 KV cache 重读，prompt ID 不再加入 `forward_batch.input_ids`。块内位置用 `b0,b1,b2,b3`，与 prompt 的 `p0,p1` 分开，Step 2 手机标签同步。`ENCODER_ONLY` 只解释双向矩形，不冒充执行 schedule。未解释的 schedule 名称只留在 deep 和出处，台上不再堆术语。
- **独立冷审**：pstack-reviewer 因配置模型不存在未运行；general reviewer 按当前源码、双语 deep、transcript、公开固定源码和 live DOM 终审 **GO**。Step 3 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0（DOM 文本与几何）**。R1 为「每次只重算新块里的四格，再从笔记本里重读旧的两格，不把旧字重新写进输入。」原始输出（**pre-follow-up**）归档为 `.bot/out/ml191-reviewer.md`，仅作作者材料，不转成协调 verdict。后续 reviewer 复核标签、缓存读取、transcript 隐藏文本和报告准确性后终审 **GO**，归档为 `.bot/out/ml191-followup-reviewer.md`。动态审计覆盖 Step 2→3；Step 3→4 归 ML-192，不提前宣称已通过。真人儿童冷读未运行。
- **定向矩阵**：`.bot/out/ml191-audit/report.json` 为 **21 entries、117 stage states（含 3 reduced）＋8 deep states、96/96 visible mechanism transitions、M=1／S=0／F=0／X=0、failures=[]**，由 `.bot/out/ml191-audit.mjs` 重跑。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **11.172395833333333 CSS px**，手机 controls 最大底边 **838.9375 < 844**。探针逐相核对前向身份、行数、格数、24 格分母、两个缓存高亮与一个读取标记、唯一块标签、版本边界、文字几何和失效图例；另有两个 Step 2 手机标签状态。
- **硬门**：build **137 页**；`scripts/transcript.mjs` 的 `walk` 已复用 `shown` 并检查 `<svg>` 根，末相不再收进隐藏的读取标记；transcript 连跑均 **7 steps、0 flags**，SHA-256 同为 `2a58effac63466fd10d9361106bd49ce45e6b016a65f7837f55676297868d1ef`；Step 3 readability **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；本章英文及 Step 3 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **边界**：代表图 `.bot/out/ml191-audit/s3-zh-390-direct-p11.png`，同目录有英文桌面和中文手机的第 0–11 相图。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真人目检、真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。`node_modules` 原指向协调 checkout，只删除本目录符号链接并 `npm ci`，package 文件未变。检查使用本树 4887 dev server，轮末关闭。本提交推 `origin/tutorials`；新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM 文本与几何） |
|---|---:|---|---:|---:|---:|
| 3 | 12 | 每次只重算新块里的四格，再从笔记本里重读旧的两格，不把旧字重新写进输入。 | 24 | 0 | 0 |

## 2026-12-15 ML-190 Step 2 与 Step 1→2→3 接缝：真实 dLLM 模块与逐相职责图（待协调固定复审）

- **范围**：只改 Step 2 的配置、模块职责、手机布局和相邻 Step 3 接缝，不改 Steps 4–7、其他章、其他书或 `.bot/memory/`。ML-188／189 的未审内容保持原样；ML-188 回归按 Step 2 的新末相重跑，仍为零失败。
- **机制闭环**：图上使用真实 `DllmConfig.block_size`，分别标出 `config.py` 的配置、`scheduler.py` 的调度、`schedule_batch.py` 的掩码初始化与缓存 ID 切除、`forward_batch_info.py` 的位置覆盖、`flashinfer_backend.py` 的当前块／缓存 KV 读取，以及 `tp_worker.py → algorithm/low_confidence.py` 的调用。双语 deep 明确固定源码树没有 `dllm/block_diffusion.py`。
- **冷审整改**：独立 reviewer 首轮 **NO-GO**，指出位置行仍被称末行、手机箭头反向且悬空、cached-prompt 图例没有对象、末相成组揭示。修正后，手机始终保留两个 cached-prompt 对象，位置在第 5 相出现，三行模块图在第 6–8 相逐行出现；同一 reviewer 终审 **GO**。Step 2 **12/12、24/24、0 内容洞、0 个 DOM 最终显示洞**，Step 1→2→3 接缝通过。这是作者材料，不转成协调 verdict；真人儿童冷读和 PNG 目检未运行。
- **定向矩阵**：`.bot/out/ml190-audit/report.json` 为 **35 entries、155 stage＋3 reduced＋8 deep states、120/120 visible mechanism transitions、M=2／S=0／F=0／X=0、failures=[]**，由 `.bot/out/ml190-audit.mjs` 重跑。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **10.222395833333332 CSS px**，手机 controls 最大底边 **841.546875 < 844**。探针另验路线顺序、两个 cached-prompt 对象、逐相模块数和失效的 deep 指针。
- **硬门**：build **137 页**；transcript 连跑均 **7 steps、0 flags**，SHA-256 同为 `1e87b851394933efec7229955697e8ce63bdab991313c9898de335579352efec`；Steps 2／3 readability 均 **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；本章英文及 Steps 2／3 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **边界**：代表图 `.bot/out/ml190-final/phone-zh/s2-final.png`，同目录有早相图，`.bot/out/ml190-audit/` 有第 0–8 相图。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真人目检、真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。检查使用本树 4325 dev server，轮末关闭。ML-190 保持开放，下一合格 P1 为 ML-191。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM 文本与几何） |
|---|---:|---|---:|---:|---:|
| 2 | 12 | 请求记住两个旧 token，但这次计算只拿到编号 0、1、2、3 的四个空格。 | 24 | 0 | 0 |

## 2026-12-15 ML-189 Steps 1／5：同一位置先 `selected`，再 `revealed`（待协调固定复审）

- **范围**：只改 Steps 1／5 的选择与揭开状态、相邻接缝及双语出处，不改其他步、其他书或 `.bot/memory/`。共享构造顺序仍是 p1 → p3 → p0 → p2，cached-prefix 仍只属于 Step 2。
- **机制闭环**：`selected` 卡片仍保留 `mask_id`，表示 `topk` 已选位置但尚未写入；下一相，同一卡片变成 `revealed`，写入候选并退出后续 `topk`。Step 5 在下一次前向只重算剩余掩码，p2 仍按 `B / 0.63 → D / 0.69 → B / 0.66 → B / 0.63` 变化。末相保留四次选择、完整顺序和 `[A,EOS,B,C]`。
- **独立冷审**：general reviewer 终审 **GO**。Steps 1／5 各 **12/12、24/24、0 内容洞、0 最终显示洞（DOM）**，Step 1→2 和 Step 4→5→6 接缝通过。这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **定向矩阵**：`.bot/out/ml189-audit/report.json` 为 **38 entries、224 ordinary stage＋6 reduced＋16 deep states、192/192 visible mechanism transitions、failures=[]**，由 `.bot/out/ml189-audit.mjs` 重跑。覆盖英中桌面、英中 360／390／430、direct／keyboard、reduced motion 和双语抽屉；最低可见 SVG 字 **11.2984375 CSS px**。
- **硬门**：build **137 页**；transcript 连跑均 **7 steps、0 flags**，SHA-256 同为 `c3197828843957320d994d011b4aa27ec3a7f9120e1f83a16d236aec06413d28`；Steps 1／5 readability 均 **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；本章英文及两步中文 360／390／430 px mobile 均 **no layout breaks**。
- **边界**：代表图 `.bot/out/ml189-audit/s5-zh-390-direct-p12.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。既有手机长页不是本单元修复对象，纵向预算未记为已验收。真人目检、真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM 文本与几何） |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 每次先选一个空格，再公开它的候选；四次选择后，再跑一次完整块。 | 24 | 0 | 0 |
| 5 | 12 | 已选的位置先保留空格，写入候选后退出下一次选择，其余空格在下一次前向重算。 | 24 | 0 | 0 |

## 2026-12-15 Steps 2／7：六格请求记录与四格当前输入不再混用

- **范围**：只改 Step 2 的输入记录、Step 7 的切片起点及相邻接缝，不改其他步、其他书或 `.bot/memory/`。`req.fill_ids = [p0,p1,mask_id × 4]` 是完整请求记录；`schedule_batch.py:1291` 去掉两个缓存前缀 ID 后，`forward_batch.input_ids = [mask_id × 4]` 才是当前 extend 输入。
- **机制闭环**：`LowConfidence.run` 在四个掩码上算出 `start = 4 − 4 = 0`，完成后的当前输入是 `[A,EOS,B,C]`，从零切片返回全部四个 ID。Step 7 不再出现六输入或 `start = 2`，也不把 p0、p1 加回最终前向。输出仍按 EOS 停在 `[A,EOS]`。
- **独立冷审**：首轮发现后续 caption 改动使 transcript 和审计过期，判 NO-GO；恢复已验收的 caption 并重生成 transcript 后，同一 reviewer 终审 **GO**。Steps 2／7 各 **12/12、24/24、0 内容洞、0 最终文本洞、0 个已观察 DOM 几何洞**。这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **定向矩阵**：`.bot/out/ml188-audit/report.json` 为 **38 entries、134 stage＋6 reduced＋16 deep states、96/96 visible-state checks、failures=[]**。四种 caption 与组件、transcript、live DOM 和全部 **134 个 stage states** 逐字一致；最低可见 SVG 字 **11.2984375 CSS px**。
- **硬门**：build **137 页**；transcript 连跑均 **7 steps、0 flags**，SHA-256 同为 `20e7c6d37b5faf4d622474a14da4e8dbd8d9643ae75bd00a3357f2eff6ef0d7e`；Steps 2／7 readability 均 **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；本章英文及两步中文 360／390／430 px mobile 均 **no layout breaks**。
- **边界**：代表图 `.bot/out/ml188-final/phone/s7-zh.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。本章既有手机长页不是本单元修复对象，纵向预算未记为已验收。真人目检、真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM 文本与几何） |
|---|---:|---|---:|---:|---:|
| 2 | 12 | 请求记住两个旧 token 和四个空格，但这次计算只拿到编号 0 到 3 的四个空格。 | 24 | 0 | 0 |
| 7 | 12 | 完成的块返回 A、EOS、B、C，答案加入 A 和 EOS 就停了。 | 24 | 0 | 0 |

## 2026-12-15 协调固定复审 `fc972789aaa9` · ML-192 Steps 4–7

**ML-192 关闭；Steps 4／5／6／7 与相邻接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩其他步、后续提交或全章；ML-191 保持在 `e786ef98` 的已关闭状态，不重复累计。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 一次前向给每个 mask 一个候选和概率。 | 24 | 0 / 0 |
| 5 | 12 | 按 `b1 → b3 → b0 → b2` 逐格揭开，再重算存活 mask，尚未提交回答。 | 24 | 0 / 0 |
| 6 | 12 | 五次前向复用四个 KV 槽，每层共更新 `5 × 4 = 20` 次位置。 | 24 | 0 / 0 |
| 7 | 12 | 从 `start = 0` 取回四个 ID，只提交 A 和 EOS，再发一次流式结果。 | 24 | 0 / 0 |

- 同一 `r0` 在块准备、EXTEND、迭代 ForwardBatch 和输出处理间身份连续：`prefix_len = 2`、四个当前输入、`start = 0`、`finished_len = 2`、`FINISH_MATCHED_TOKEN`，并只调用一次 `stream_output([r0])`。
- 固定 build **137 页**；transcript 双跑同 SHA，Steps 4–7 readability／deep／zh／英中三宽 mobile 全过。`ml33-audit.mjs` 为 **64 entries、402 stage states、32 deep entries、failures=[]**。
- 代表实图 `state/coord-1215-2140-review/k2-audit/s4-en-1440-direct-p4.png`、`s5-zh-390-direct-p12.png`、`s6-en-1440-direct-p5.png`、`s7-zh-390-direct-p5.png` 及相邻相图已目检，未见碰撞、裁切或阅读断裂。
- 后续提交只算未审材料，不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2140-review/fixed-review.md`、`k2-audit/report.json`。

## 2026-12-15 协调固定复审 `7fcc5cbd` · ML-193 Step 1

**ML-193 关闭；新 Step 1 与相邻接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩其他步、后续提交或全章。

- 固定 build **137 页**，目标硬门通过；transcript 双跑同 SHA-256 `630424b58f7b42a89830d9df9a361b53ca225a206b6d1c2bbcd8d5becfbe9ae3`。定向审计覆盖 **5 stage entries、29 stage states、failures=[]**。
- 协调主线程冷读确认同一 r0 的 setup→schedule→decode→output、`4 + 1 = 5`、b0…b3 身份和 `[A,EOS]` 输出闭合。后续 `eb6192c8` 仅属 ML-193 follow-up 未审材料，不重复累计关闭。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## 2026-12-15 协调固定复审 `eb6192c8` · ML-193 Step 1 跟进

**ML-193 保持已关闭；Step 1 与 Step 1→2 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不重开或重复关闭 finding，不扩 Steps 3–8、后续提交或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | 一次公开评测只看整体：170 答对 160；再把 170 块放进大小 8 的块里，只能估出最后一块要生成几个 token。 | 24 | 0 / 0 |

- 协调冷读确认 `overall accuracy`、`realization factor`、真实 8-token 块和示例数 12 的来源闭合；没有把 `L − 2` 改写成普遍新公式，Step 2 的 prefill 18／decode 160 对照仍保留。
- 固定 build **137 页**；transcript 双跑同 SHA；readability／deep／zh／目标英中三宽 mobile 通过。修正后审计 **27 entries、195 stage＋16 deep states、failures=[]**；中文 390 终相、英文桌面终相和中文 early 实图已目检，未见碰撞或裁切。ML-210 的独立英文手机 Step 1 长文裁切仍开放，不借本 GO 关闭。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。后续提交只算未审材料，不继承本 verdict。证据 `state/coord-1216-0031-review/fixed-review.md`、`k2/audit-4976report.json`。
