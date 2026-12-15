# 第 33 章评分卡 · ML-188 当前 extend 输入与 `start`（待协调固定复审）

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
