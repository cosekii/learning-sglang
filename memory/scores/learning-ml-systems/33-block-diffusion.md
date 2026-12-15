# 第 33 章评分卡

## 2026-12-15 协调固定复审 `1610afa9` · ML-189 Steps 1／5 与相邻接缝

**Steps 1／5 与 Step 1→2、Step 4→5→6 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。ML-189 关闭，不扩其他步或全章。**

- 共享 `p1 → p3 → p0 → p2` 的每个位置先 `selected`、后 `revealed`；revealed 位置退出后续 `topk`，Step 5 只重算仍存活的掩码候选。
- 使用固定提交的 `.bot/out/ml189-audit.mjs` 重跑：**38 entries、230 stage states（含 6 reduced）＋16 deep states、192/192 visible-state checks、M=2、failures=[]**。固定 build **137 页**，目标 readability／deep／zh／英中 mobile 通过。
- transcript 最终双跑均为 7 steps，SHA-256 同为 `c3197828843957320d994d011b4aa27ec3a7f9120e1f83a16d236aec06413d28`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1452-review/fixed-review.md`、`ml-audit-1610.log`。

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
