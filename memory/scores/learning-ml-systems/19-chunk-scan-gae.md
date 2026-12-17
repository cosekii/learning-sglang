# 第 19 章评分卡

## 2026-12-17 ML-226 Step 2：右到左递推的文字与动画同序（待协调固定复审）

- **范围**：只修 Step 2 与 Step 1→2→3 接缝，不改其他步、其他章或其他书。类型为「修旧」。
- **机制与文案**：动画仍依次显示 A3、A2、A1、A0。英文桌面和手机都完整写出 `the right-hand advantage finishes first; an earlier position cannot finalize until the advantage on its right exists`，中文写「先算完右边的优势分，才能算左边」。双语 deep 使用同一顺序。
- **独立 reviewer**：pstack-reviewer 因配置模型不存在未运行。general reviewer 初审 **NO-GO**，指出英文手机缩写漏掉必要从句、审计未覆盖该入口。补齐后，同一 reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：基线 `.bot/out/ml226-before/report.json` 有 **12** 个末相文案缺口。最终 `.bot/out/ml226-after/report.json` 为 **10 entries／50 states、`failures=[]`**，覆盖英中桌面与 390 px、direct／previous／reduced。逐相断言可见优势分集合，reviewer 的内存反转负控在 phases 1–3 检出顺序错误。`.bot/out/ml226-deep/report.json` 为 **8 deep states、`failures=[]`**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `a15a1505dab7b0e2c42a822d974f890c2ffbdde702645a84de5175bea1d1823f`、6 steps、0 flags；Step 2 readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文 mobile 和 Step 2 中文字号门均 **no layout breaks**；`git diff --check` 通过。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、GAE 正确性测试、benchmark、真实训练／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml226-after/s2-en-390-direct-p5.png` 与 `.bot/out/ml226-after/s2-zh-390-direct-p5.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-226 保持开放，新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 2 | 12 | 这四个优势分要从最右边开始，按 A3、A2、A1、A0 往左算，因为左边一格必须等右边一格先算出来。 | 24 | 0 | 0 |
