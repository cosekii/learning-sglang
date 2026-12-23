# ML Systems 52 · Grouped GEMM metadata

## 2026-12-23 Step 6：post-reorder 加权还原（待协调固定复审）

- **范围**：起点 HEAD＝`126b76ccac`，工作树干净。direction 没有新的 k2 指派；最新回归只有 `(exit 127)`。接续已推 Step 5，只交付 Step 6 与 Step 5→6 接缝，不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引均恢复零 diff。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：`c_map=[0,2,3,1]` 按原 token 找回打包行，构造的 BF16 `c2` 首值为 `8、4、0、2`，其余 255 个值未指定。token 0 用第 0、2 行算出 `1×(0.25×8+0.75×0)=2`，token 1 用第 3、1 行算出 `1×(0.5×2+0.5×4)=3`。实现用 FP32 累加，再乘 `routed_scaling_factor=1` 并转成 BF16 `[2,256]`，由 `StandardDispatcher.combine` 交回模型。八相依次保留身份、揭示四行、生成两个输出并接上消费者；末相和 reduced-motion 保留完整因果链。来源固定 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `cutlass_w4a8_moe.py:250-265`、`ep_moe_kernels.py:1344-1417`、`w4afp8.py:302-338` 和 `standard.py:81-89,304-316`。未运行模型、checkpoint、kernel 或 GPU。
- **独立复核**：general reviewer 首轮 Step 6 为 **11/12、22/24，2 个内容洞**，接缝为 **11/12、23/24，1 个内容洞**：`scale=1` 与第 5 步量化 scale 混淆，且把本例 `[4,256]` 错归给第 51 章。统一改成 `routed_scaling_factor=1`，并明确「把第 51 章的形状链用于本章四条 route」后，同一 reviewer 终审 **Step 6 与 Step 5→6 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml52-step6-audit/report-s6.json` 为 **14 entries、98 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct／previous、全部 8 相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。`.bot/out/ml52-step6-negative/report-s6.json` 得到 **156** 条预期失败，覆盖蓝底蓝字、错误输出、缺失末相标记、把系数缩回 `scale=1` 和中文替换。
- **硬门**：最终 `ready:false` 树上 build **157 页**；transcript 双跑均为 **6 steps、0 flags**，SHA-256 同为 `58eb9765ffae10275ff305dc02475d8ab14a5e03d9155ab7ddab486ece36ff92`；Step 6 readability **0**；英文章节与中文 Step 6 三宽 mobile 均通过；`deep-check 52` 为 **6 steps**，`zh-check` 通过；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml52-step6-audit/s6-direct-en-1440-p7.png`、`s6-direct-zh-390-p7.png` 和 `s6-deep-zh-390.png` 已生成；当前模型不支持图像输入，PNG 目检未运行，呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实模型／kernel／GPU、辅助技术和全站回归未运行。下一单元按 SOUL 续写 ML 规划，再开始下一章。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/52-grouped-gemm-metadata/?step=6`；检查使用本树 5126 dev server，轮末关闭。复看前运行 `./node_modules/.bin/astro dev --background --port 5126`。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 6 | 12 | 每个 token 找回自己的两行结果，乘各自权重后加成一行；两个 token 的首值分别是 2 和 3。 | 24 | 0 | 0 | 0 |
| Step 5→6 | 12 | 第 5 步找到矩阵数据，第 6 步把结果行加权送回原 token。 | 24 | 0 | 0 | 0 |


## 2026-12-23 Step 5：stride 与矩阵起点（待协调固定复审）

- **范围**：起点 HEAD＝`c3788a8514`，工作树干净。direction 没有新的 k2 指派；最新回归只有 `(exit 127)`。接续已推 Step 4，只交付 Step 5 与 Step 4→5 接缝，不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引均恢复零 diff。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：四条 `int64 [2,3]` stride 记录依次填 256、256、128、256。图上把 stride 解释为下一个索引移动的格数，把 start 解释为 expert 的第一格，并说明 `[2,3]`、`int64`、去掉末尾总数 4 的 offset、`A1/B1/C1` 和 `e`。E0 留在第一格；E1 的 gate/up 输入和输出都偏移 512 个元素，打包权重按 `H×(2I)÷2=H×I` 得到 `1×256×256÷2=32,768` 个 int8 槽。down 的代入标为图外推导。来源固定 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `w4afp8.py:213-243`、`cutlass_w4a8_moe.py:201-248` 和 `w4a8_get_group_starts.cuh:27-34`。未运行模型、checkpoint、kernel 或 GPU。
- **独立复核**：general reviewer 首轮 Step 5 **NO-GO：8/12、20/24，内容洞 4**，指出 stride/start 太抽象、记录记号和矩阵符号未解释、权重起点缺推导。第二轮 **10/12、22/24，内容洞 1、最终显示洞 1**，只剩手机缺每槽两个权重及中文说明残留英文。逐项补齐后，同一 reviewer 终审 **Step 5 与 Step 4→5 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml52-step5-audit/report-s5.json` 为 **14 entries、74 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct／previous、全部 6 相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。采集器等待每个当前记录的 fade 达到 opacity≥0.95，并拒绝空的高亮记录；最终报告无空白高亮文本。`.bot/out/ml52-step5-negative/` 的蓝底蓝字、错误起点、缺失末相标记和中文替换负控均按预期失败。
- **硬门**：最终 `ready:false` 树上 build **157 页**；transcript 双跑均为 **5 steps、0 flags**，SHA-256 同为 `471dec758b18e70f8d2fa8a043c0b9415fdd2617e892efca01e30641cdb93703`；Step 5 readability **0**；英文章节与中文 Step 5 三宽 mobile 均通过；`deep-check 52` 为 **5 steps**，`zh-check` 通过；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml52-step5-audit/s5-direct-en-1440-p5.png`、`s5-direct-zh-390-p5.png` 和 `s5-deep-zh-390.png` 已生成；当前模型不支持图像输入，PNG 目检未运行，呈现结论来自实际 DOM、相位、颜色、几何探针和独立文本复核。真实儿童冷读、真实模型／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 6 的 post-reorder 加权还原。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/52-grouped-gemm-metadata/?step=5`；检查使用本树 5126 dev server，轮末关闭。复看前运行 `./node_modules/.bin/astro dev --background --port 5126`。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 5 | 12 | stride 说下一行走多远，start 说 expert 从哪格开始；E1 的输入和输出走 512 格，权重走 32,768 个 int8 槽。 | 24 | 0 | 0 | 0 |
| Step 4→5 | 12 | 第 4 步给出两次 GEMM 的尺寸，第 5 步用 stride 和 offset 找到这些矩阵的起点。 | 24 | 0 | 0 | 0 |


## 2026-12-23 Step 4 中文层返修：恢复 R11

- `991311dbb0` 的中文舞台残留三处英文说明，原 12/12、24/24 满分撤回。三处现均通过 `t()` 翻译，H/I、problem_sizes、gate/up、route、数字和公式保持原样。previous 入口的相位闪现也已通过先重置 phase 修复。
- reviewer 重查中文桌面和 390 px direct／previous 后，R11＝2/2，Step 4 与 Step 3→4 恢复 **scoped GO：12/12、24/24，三类洞均 0**。最终审计 **14 entries、62 stage states（含 2 reduced）＋8 deep states、failures=[]**，负控 **59** 条预期失败。build、transcript、readability、英中三宽 mobile、deep-check、zh-check 与 `git diff --check` 全过；章保持 `ready:false`。本节取代下方旧满分结论，旧段保留过程证据。


## 2026-12-23 Step 4：两组 `problem_sizes` 描述两次 GEMM（待协调固定复审）

- **范围**：起点 HEAD＝`54ba2dc5af`，工作树干净。direction 没有新的 k2 指派；最新回归只有 `(exit 127)`。接续已推 Step 3，只交付 Step 4 与 Step 3→4 接缝，不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引均恢复零 diff。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：固定 `transpose_problem_sizes=True`，每行依次保存输出数、route 数和每个输出累加的乘积数。`H=256`、`I=128`，每个 expert 各两条 route；gate/up 生成 gate 和 up 两个 I 宽部分，所以 `[2I,routes,H]` 给出两行 `[256,2,256]`，down 按 `[H,routes,I]` 给出两行 `[256,2,128]`。来源固定 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `cutlass_prepare_moe_input.cuh:17-47` 和 `cutlass_w4a8_moe.py:109-132,149-166,201-248`。只推尺寸，没有执行矩阵乘法、模型、kernel 或 GPU。
- **独立复核**：general reviewer 首轮 Step 4 **NO-GO：9/12、20/24，内容洞 4、最终显示洞 5、中间显示洞 0**，指出概念过载、flag 被误写成图上内容、手机交棒缺失和中文 Markdown；接缝首轮即 GO。补齐白话、图外标记和手机记录后，第二轮为 **12/12、23/24，最终显示洞 2**，只剩两处中文 deep 文字。修完后同一 reviewer 终审 **Step 4 与 Step 3→4 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml52-step4-audit/report-s4.json` 为 **14 entries、62 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct／previous、全部 5 相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。`.bot/out/ml52-step4-negative/report-s4.json` 得到 **52** 条预期失败：12 个非 reduced entry 各 4 条，2 个 reduced entry 各 2 条。
- **采集修复**：相位切换时，初次 `current` 与第二次 `state` 可能跨相，旧采集器因此在末相 fade 仍为 0 时误报缺字。现在按第二次 `state.phase` 等待最终记录文本出现且 opacity≥0.95，再采集最终 DOM；正向零失败，负控仍能检出蓝底蓝字、错误记录和缺失末相标记。
- **硬门**：最终 `ready:false` 树上 build **156 页**；transcript **4 steps、0 flags**，双跑同 SHA-256 `ffe907b0627bc44ccc91f7453e1ef8fecde431e3dfdbf9d7a1031f884b0b9e0f`；Step 4 readability **0**；英文章节与中文 Step 4 三宽 mobile 均通过；`deep-check 52` 与 `zh-check` 通过；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml52-step4-audit/s4-direct-en-1440-p4.png`、`s4-direct-zh-390-p4.png` 和 `s4-deep-zh-390.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过，呈现结论来自实际 DOM、相位、颜色和几何探针。共享 `--muted` 仍为既有全站 token，reviewer 测得 record fill／白底对比度 4.25:1／4.47:1，本单元未改全局样式，不计入 Step 4 新增洞。真实儿童冷读、真实 checkpoint／模型／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 5 的 stride 与矩阵起点。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/52-grouped-gemm-metadata/?step=4`；检查使用本树 5126 dev server，轮末关闭。复看前运行 `./node_modules/.bin/astro dev --background --port 5126`。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 4 | 12 | 每个 expert 有两张三数标签，分别告诉两次计算用几条 route、造几个输出、累加几个乘积。 | 24 | 0 | 0 | 0 |
| Step 3→4 | 12 | 第 3 步把 route 放进打包行，第 4 步用同样的计数和宽度写出两次 GEMM 的尺寸。 | 24 | 0 | 0 | 0 |


## 2026-12-23 Step 3：`c_map` 把原 route 放进打包行（待协调固定复审）

- **范围**：起点 HEAD＝`9b1612472f`，工作树干净。接续已推 Step 2（`95ff9d03c7`），只交付 Step 3 与 Step 2→3 接缝，不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：构造顺序依次让 `r0→0`、`r3→1`、`r1→2`、`r2→3`，每个 expert 的下一个空行分别为 `0→1→2`、`2→3→4`。按原 route 顺序得到 `c_map=[0,2,3,1]`，打包行顺序为 `r0、r3、r1、r2`。`gateup_input` 只推 FP8 `[4,256]` 布局，其中 `2×2=4` 行、构造行宽 256，没有计算 FP8 数值。来源固定 `cutlass_prepare_moe_input.cuh:71-102`、`cutlass_w4a8_moe.py:149-184` 和 `ep_moe_kernels.py:294-362`；原子 cursor 的顺序不作保证。
- **独立复核**：general reviewer 首轮 Step 3 **NO-GO：11/12、23/24，最终显示洞 1、中间显示洞 1**，指出当前 route 卡的蓝色文字与蓝色背景相同，以及末相打包输入没有高亮；接缝首轮即 GO。保留卡片背景、增加末相蓝色方块并扩展两类探针后，同一 reviewer 终审 **Step 3 与 Step 2→3 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml52-step3-audit/report-s3.json` 为 **14 entries、74 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。`.bot/out/ml52-step3-negative/report-s3.json` 得到 **76** 条预期失败并以 1 退出：48 条蓝底蓝字、14 条错误打包记录、14 条缺失末相标记。
- **硬门**：最终 `ready:false` 树上 build **156 页**；transcript 双跑同 SHA-256 `2cc484a8a8bc88b69a07f427cc987e908518c6afaa9b3b445eb74e5d5910c573`，**3 steps、0 flags**；Step 3 readability **0**；英文章节与中文 Step 3 三宽 mobile 均 **no layout breaks**；`deep-check 52` 通过；`zh-check` **all clear**；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml52-step3-audit/s3-direct-en-1440-p4.png`、`s3-direct-zh-390-p5.png` 和 `s3-deep-zh-390.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过，呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实 checkpoint／模型／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 4 的两组 `problem_sizes`。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/52-grouped-gemm-metadata/?step=3`；检查使用本树 5126 dev server，轮末关闭。复看前运行 `./node_modules/.bin/astro dev --background --port 5126`。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 3 | 12 | 每个 expert 把自己的 route 放进连续空行，c_map 记下原来每条 route 分到哪一行。 | 24 | 0 | 0 | 0 |
| Step 2→3 | 12 | 第 2 步先给两个 expert 各留两行，第 3 步把每条 route 放进对应空行。 | 24 | 0 | 0 | 0 |


## 2026-12-22 Step 2：`expert_offsets` 划出两段行区间（待协调固定复审）

- **范围**：接续已推 Step 1（`ad125af44c`），只交付 Step 2 与 Step 1→2 接缝，不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：`offset[0]=0`，`offset[1]=0+2=2`，`offset[2]=2+2=4`。半开区间含起点、不含终点，所以 E0 拥有 `[0,2)` 的第 0、1 行，E1 拥有 `[2,4)` 的第 2、3 行。末相单独总结 `expert_offsets=[0,2,4]`，不提前显示 `starts` 或 `c_map`。来源固定 `cutlass_prepare_moe_input.cuh:48-66`；`cutlass_w4a8_moe.py:201-248` 的 GEMM 起点消费者只在 deep 和出处中说明。
- **独立复核**：general reviewer 首轮 **NO-GO：Step 2 为 9/12、21/24**，指出桌面 `starts` 无来源、footer 提前讲 `c_map`、末相同时改两条记录且没有高亮；接缝通过。拆分末相并删去提前内容后，第二轮为 **11/12、23/24**，只剩手机 footer 与负控竞态。统一 footer 并把负控改为捕获状态突变后，同一 reviewer 终审 **Step 2 与 Step 1→2 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml52-step2-audit/report-s2.json` 为 **14 entries、62 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。`.bot/out/ml52-step2-negative/report-s2.json` 篡改 offsets 记录后在全部 **14 entries** 得到 **14** 条预期失败并以 1 退出。
- **硬门**：最终 `ready:false` 树上 build **156 页**；transcript 双跑同 SHA-256 `c82840ed98fa693bc66258cab321d25099013e11fea3130b8224f3affe13c007`，**2 steps、0 flags**；Step 2 readability **0**；英文章节与中文 Step 2 三宽 mobile 均 **no layout breaks**；`deep-check 52` 通过；`zh-check` **all clear**；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml52-step2-audit/s2-en-1440-direct-p3.png`、`s2-zh-390-direct-p4.png` 和 `s2-deep-zh-390.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 checkpoint／模型／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 3 的 `c_map` 与打包输入。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 2 | 12 | 从 0 开始，先加 E0 的两条得到 2，再加 E1 的两条得到 4；E0 用第 0、1 行，E1 用第 2、3 行。 | 24 | 0 | 0 | 0 |
| Step 1→2 | 12 | 第 1 步的两个计数，在第 2 步变成两个 expert 各自的行区间。 | 24 | 0 | 0 | 0 |


## 2026-12-22 Step 1：两个 token 的四条 route 与计数交棒（待协调固定复审）

- **范围**：起点 HEAD＝`4eb78aeb58`，工作树干净。direction 没有新的 k2 指派；最新回归只有 `(exit 127)`，没有可定位布局行。扩展规划到 Chapter 52，只交付 Step 1、Step 1→2 接缝与全书接线；不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：新构造例固定 `topk_ids=[[0,1],[1,0]]`。两个 token 各有 choice 0 和 choice 1，产生四条 route；原顺序 `E0,E1,E1,E0` 未按 expert 分组，各有两条。计数交棒明确写出 `[2,2] → expert_offsets=[0,2,4]`，用 `0+2=2`、`2+2=4` 推导，E0 用第 0–1 行，E1 用第 2–3 行。来源固定 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` 的 `cutlass_w4a8_moe.py:109-132` 与 `cutlass_prepare_moe_input.cuh:17-66,71-101`。只讲标准 CUDA 路径，未执行 kernel 或 GPU。
- **舞台与动画**：七相依次读取 r0、r1、r2、r3，再计数并交棒；每相只有一条记录变化，蓝色标当前记录与收尾。手机明确 `choice 0 = first, 1 = second`，保留新例身份、四条 route、计数、完整交棒和 planned 地图。reduced-motion 直接显示同一末相。首轮“alternating”措辞错误已改为“not grouped”；H/I、c_map、stride 等后续概念没有提前进入本步。
- **独立复核**：general reviewer 首轮 **NO-GO：Step 1 为 8/12、16/24，接缝为 8/12、20/24**，指出措辞不准确、缺目的与消费者、多个新词、deep 图外内容、未来概念未标 planned、颜色含义不明、一次揭示两张卡和交棒缺推导。修复后第二轮 Step 1 为 **11/12、22/24**，只剩手机 choice 白话和 MDX 术语不统一；接缝已达 **12/12、24/24**。补齐后同一 reviewer 终审 **Step 1 与 Step 1→2 均 scoped GO：12/12、24/24，内容洞／最终显示洞／中间显示洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml52-step1-audit/report-s1.json` 为 **10 entries、58 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。`.bot/out/ml52-step1-negative/report-s1.json` 使用同一七相版本，篡改交棒后得到 **40** 条预期失败并以 1 退出，覆盖 next、offsets 和两组行分配检查。
- **硬门**：最终 `ready:false` 树上 build **156 页**；transcript 双跑同 SHA-256 `d66a3d31ce8e6009d60b0a8ca0ed0b907959de1626d2cd751ea37b2e8b59bfe7`，**1 step、0 flags**；Step 1 readability **0**；英文章节与中文 Step 1 三宽 mobile 均 **no layout breaks**；ML `deep-check 52` 通过；`zh-check` **all clear**；两个课程链接均 HTTP 200；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml52-step1-audit/s1-en-1440-direct-p5.png`、`s1-zh-390-direct-p6.png` 和 `s1-deep-zh-390.png` 已生成。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实 checkpoint／模型／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 2 的 `expert_offsets`，不改本步已审范围。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/52-grouped-gemm-metadata/?step=1`；检查使用本树 5126 dev server，轮末关闭。复看前运行 `./node_modules/.bin/astro dev --background --port 5126`。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 1 | 12 | 两个 token 各选两个 expert，共有四条 route；原来没分组，每个 expert 各两条。 | 24 | 0 | 0 | 0 |
| Step 1→2 | 12 | 两个 expert 各有两条，所以 E0 放第 0、1 行，E1 放第 2、3 行。 | 24 | 0 | 0 | 0 |
