# 第 21 章评分卡 · ML-185 章间接缝（待协调固定复审）

## 2026-12-15 ML-209：手机同屏保留 mask 链与章间交接

- **范围**：只改 Step 6 手机布局。两章桌面合计 18 个 direct 状态的文字逐项不变；补格、response attention、最终 mask、两个消费者、`[2,12]` batch 和 r3 预览仍按原相位出现。手机 viewBox 高从 680 收至 254，末相保留输入格、结果格、算式、消费者、batch 与 r3 定义。
- **独立冷审**：初审发现手机缺少 logits 白话、r3 的独立定义和中文计数措辞，均为内容洞；补齐后，同一 reviewer 终审 **GO，12/12、24/24、0 内容洞、0 最终显示洞（DOM）**。这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **定向矩阵**：与 Ch.22 合计 **38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible-state checks、failures=[]**。最低可见 SVG 字 **11.2984375 CSS px**；手机 controls 最大底边从协调记录的 1283.78125 和本树复现的 1398.4375 降至 **840.640625 < 844**。
- **硬门**：build **137 页**；transcript 重跑均 **6 steps、0 flags**，SHA-256 同为 `9340ba44ae352d30b453710bab8439b15b1c4448d69f596fd0f4453c45d14721`；Step 6 readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文及 Step 6 中文 360／390／430 px mobile 均 **no layout breaks**。
- **图像边界**：代表图 `.bot/out/ml209-final/phone/ch21-zh.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人目检、真实儿童冷读、真实工具／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM） |
|---|---:|---|---:|---:|---:|
| 6 | 12 | worker 把两行 response 都补成 12 格，再用 1 和 0 告诉模型读哪些格、训练学哪些格。 | 24 | 0 | 0 |

## 2026-12-15 Ch.21 Step 6：用同一组 r3 工具调用交给下一章

- **范围**：只改 Step 6 及 Ch.22 Step 1 接缝。末相保留补格、两种 mask、两个消费者和 `[2,12]` 矩形 batch，再另起构造请求 r3：A 是 `add(2,3)`、120 ms，B 是 `multiply(4,5)`、80 ms。两个调用都不需要对方的结果，末步问它们能共享哪段等待。ML-185 保持开放，下一单元 ML-186。
- **独立冷审 GO**：general reviewer 按 `sequential: Ch.21 Steps 1–6 + Ch.22 Step 1` 冷读，Step 6 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0（DOM）**。这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **硬门**：build **137 页**；transcript 连跑均 **6 steps、0 flags**，SHA-256 同为 `9340ba44ae352d30b453710bab8439b15b1c4448d69f596fd0f4453c45d14721`；六步 readability 均 **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文及 Step 6 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **定向矩阵**：与 Ch.22 Step 1 合计 **38 entries、110 stage states、6 reduced、16 drawer states、72/72 visible state changes、failures=[]**。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **10.760416666666666 CSS px**。手机 SVG、caption、controls 和 document 的纵向位置已记录，新增 r3 预览位于 caption 前；未把既有长页声明为首屏布局。
- **图像边界**：代表图 `.bot/out/ml185-final/ch21-zh-390.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人目检、真实儿童冷读、真实工具／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM） |
|---|---:|---|---:|---:|---:|
| 6 | 12 | worker 补两格让每行有 12 格，两张 mask 分别告诉模型读什么、训练学什么；两个互不需要结果的工具可以一起等。 | 24 | 0 | 0 |

## 2026-12-15 协调固定复审 · `306bcf4e`

**ML-185 的章间内容接缝关闭；Step 6 与 Step 5→6→Ch.22 Step 1 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 新增 **ML-209（P1）** 只记录中文手机纵向阅读断裂，不扩全章。

- Ch.21 末与 Ch.22 首现在共用 r3 的 `add(2,3) · 120 ms` 和 `multiply(4,5) · 80 ms`；串行 `200 ms` 与理想并行 `120 ms` 回答同一问题。保留补格、两种 mask、两个消费者及 `[2,12]` batch 的既有边界。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 全过。transcript 两次均 **6 steps、0 flags**，SHA-256 同为 `9340ba44ae352d30b453710bab8439b15b1c4448d69f596fd0f4453c45d14721`。
- 与 Ch.22 合计 **38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible-state checks、failures=[]**，最低可见字 **10.760416666666666 CSS px**。主线程实读中文手机终相图；Step 6 的 controls bottom **1283.78125**，明显位于 caption 之后且首屏不可见，故不能因零机制失败判布局 GO。
- 证据 `state/coord-1215-1140-review/ml21-transcript-run2.log`、固定树 `.bot/out/ml185-audit/`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实工具／模型／GPU／辅助技术验证未运行。

## 2026-12-15 协调固定复审 `783cb930` · ML-209 Step 6

**ML-209 关闭。Ch.21 Step 6、Ch.22 Step 1 及两章相邻接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** ML-185 的章间内容接缝子项保持关闭，不扩全章，后续提交不继承本 verdict。

- 主线程冷读确认补格、两种 mask、两个消费者和 `[2,12]` batch 均在下一章 preview 之前出现；r3 的 `add(2,3) · 120 ms` 与 `multiply(4,5) · 80 ms` 原样进入 Ch.22 Step 1。
- 固定 build **137 页**；readability、deep-check、zh-check、英中三宽 mobile 通过；transcript 双跑同 SHA-256 `9340ba44ae352d30b453710bab8439b15b1c4448d69f596fd0f4453c45d14721`。
- 两章协调审计 **38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible-state checks、failures=[]**；最低可见 SVG 字 **11.2984375 CSS px**，手机 controls 最大底边 **840.640625 < 844**。
- 主线程实读中文手机与英文桌面代表图，未见文字碰撞、出界或纵向阅读断裂。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
