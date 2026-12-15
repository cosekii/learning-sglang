# 第 22 章评分卡 · ML-185 章间接缝（待协调固定复审）

## 2026-12-15 Ch.22 Step 1：用同一组 r3 调用回答共享等待

- **范围**：只改 Ch.21 Step 6 与本步接缝。台上明示 r3 来自 Ch.21 Step 6，A 仍是 `add(2,3)`、120 ms，B 仍是 `multiply(4,5)`、80 ms。串行 `120+80=200 ms` 与理想并行 `max(120,80)=120 ms` 共用时间刻度和起点，回答上章问题。ML-185 保持开放，下一单元 ML-186。
- **独立冷审 GO**：general reviewer 按 `sequential: Ch.21 Steps 1–6 + Ch.22 Step 1` 冷读，Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0（DOM）**。这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **硬门**：build **137 页**；transcript 连跑均 **6 steps、0 flags**，SHA-256 同为 `362adef92fefaf4d11282aa80c5d70c994c03f0a102370b9337adf5c4c61804a`；六步 readability 均 **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文及 Step 1 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **定向矩阵**：与 Ch.21 Step 6 合计 **38 entries、110 stage states、6 reduced、16 drawer states、72/72 visible state changes、failures=[]**。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **10.760416666666666 CSS px**。末相验证两条柱保持 `120:80`，串行首尾相接、理想并行同起点。
- **图像边界**：代表图 `.bot/out/ml185-final/ch22-zh-390.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人目检、真实儿童冷读、真实工具／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM） |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 120 ms 的加法和 80 ms 的乘法分开做要 200 ms，一起做只要 120 ms，共享了 80 ms 等待。 | 24 | 0 | 0 |
