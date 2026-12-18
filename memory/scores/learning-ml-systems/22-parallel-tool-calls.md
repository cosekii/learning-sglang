# 第 22 章评分卡 · ML-185 章间接缝（待协调固定复审）

## 2026-12-18 协调固定复审 `330e7f2ebe` · ML-166 Step 1

**ML-166 关闭。Ch.22 Step 1 与 Step 1→2 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩其他步、后续提交或全章。

- `200−120=80 ms saved by overlap`／「并行少等」已正确表示总等待之差；Step 3 的 `120−80=40 ms` 仍表示完成时刻间隔。两条同刻度时间尺、`savedMs`、构造例和未测 server 的边界保留。
- 固定 build **140 页**；transcript 双跑同 SHA-256 `e109612745f750ca34ad09c8598691c3480ee0b0aac4c2fbabcd97bc108fcf7c`，目标 readability／deep／zh／英中三宽 mobile 全过。协调审计 **32 entries、80 stage＋32 deep＋2 seam states、failures=[]**，最低可见字 **11.2984375 CSS px**，手机 controls 最大底边 **793.453125**。
- 主线程已目检英中代表图。范围外 Step 2 手机纵向预算 warning 留证，不用于扩大本 verdict。真实儿童冷读和真实工具／server／模型／GPU／辅助技术验证未运行。证据 `state/coord-1218-1940-review/fixed-review.md`、`ml166-audit/report.json`。

## 2026-12-18 ML-166：Step 1 的并行省时标签（待协调固定复审）

- **范围**：只改 Ch.22 Step 1 桌面与手机终相的 `200−120=80 ms` 标签，以及双语 deep 的同句说明；保留 `savedMs`、两条时间尺、构造例边界和 Step 3 的 `120−80=40 ms` 完成间隔。英文改为 `saved by overlap`，中文改为「并行少等」。ML-166 的作者范围已覆盖，finding 保持开放。
- **独立 reviewer**：pstack-reviewer 因配置模型不存在未运行。general reviewer 独立复跑定向审计和硬门，终审 **scoped GO：R1–R6＝12/12、原十二项＝24/24、内容洞 0、Step 1 最终显示洞 0**，must-fix 0。R1：「两个工作一起做，等待从 200 ms 变成 120 ms，少等 80 ms。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml166-audit/report.json` 为 **32 条舞台记录、64 个普通动画状态＋16 个 reduced-motion 终态、32 个 deep 状态、2 个接缝状态，`failures=[]`**。覆盖英中桌面、英中三宽手机、direct／previous、四相机制、双语抽屉和 Step 1→2 接缝；最低可见字 **11.2984375 CSS px**，手机 controls 最大底边 **793.453125 < 844**，drawer body／document 横溢均为 0。reviewer 独立输出与本报告 SHA-256 同为 `a89cf95921cfca7475c7fcb004db791a6cd8bf18a62694fc26c5abf183326d55`。
- **硬门**：build **140 页**；transcript 连跑同 SHA-256 `e109612745f750ca34ad09c8598691c3480ee0b0aac4c2fbabcd97bc108fcf7c`、6 steps、0 flags；Step 1 readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文及 Step 1 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 与审计脚本语法检查通过。
- **边界与剩余**：代表图 `.bot/out/ml166-audit/s1-zh-390-direct-p3.png`；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。探针另记录到未改动的 Step 2 在中文 390 px 的既有纵向预算警告（caption **1115.078125**、controls **1191.453125 > 844**）；它在 ML-166 范围外，本卡不声称 Step 2 或全章通过纵向预算。真实工具／server／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | Step 1 最终显示洞（DOM） |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 两个工作一起做，等待从 200 ms 变成 120 ms，少等 80 ms。 | 24 | 0 | 0 |

## 2026-12-16 协调固定复审 `5940e4d3` · ML-195 Step 1

**ML-195 关闭。Ch.22 Step 1 与 Ch.21 Step 6→本步→Step 2 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩其他步、后续提交或全章。

- `200 ms serial · 120 ms overlapped`、`A add(2,3)=120 ms、B multiply(4,5)=80 ms` 在 caption、持续可见标签、脚注和双语 deep 中均标为构造时长；图中只推理想重叠，未把结果冒充真实 server 延迟、吞吐或成功结果。
- 固定审计 **38 entries、110 stage states（含 6 reduced）＋16 deep states、72/72 visible-state checks、failures=[]**；最低可见字 **11.2984375 CSS px**，手机 controls 最大底边 **840.640625 < 844**。固定 build **137 页**，目标硬门通过，transcript 双跑同 SHA-256 `2e9bb400437382e6254d5a8a45a72553a1af781b00d8e9eab8e46468d77c7c82`。
- 主线程已目检中文 390 px phase 3 代表图。真实儿童冷读、真实工具／server／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0900-review/k2/report.json`、`ch22-zh-390-direct-p3.png`。

## 2026-12-15 ML-195：构造时长与理想模型边界

- **范围**：只改 Step 1 的构造标注、测量边界和相邻接缝说明，并统一 Steps 3／4 脚注里的构造时长身份；不改执行机制、数值、其他章或其他书。Step 1 的 caption、手机标题、持续可见的 r3 标签和脚注都标出构造例。桌面脚注明确未测 server 延迟、吞吐和成功结果，手机脚注明确未测 server；双语 deep 与出处写出本对照没有运行 server。
- **独立冷审**：pstack-reviewer 因配置模型不存在未运行。general reviewer 按 `sequential: Ch.21 Steps 1–6 + Ch.22 Step 1 and its next-step seam` 终审 **GO，12/12、24/24、0 内容洞、0 个 DOM／几何最终显示洞**，认为证据支持关闭 ML-195。R1 为「在这个编造例子里，两个互不需要对方答案的工作，一个接一个要 200 毫秒，一起做要 120 毫秒。」这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **定向矩阵**：`.bot/out/ml195-audit/report.json` 为 **38 entries、110 stage states（含 6 reduced）＋16 deep states、72/72 visible-state checks、failures=[]**。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **11.2984375 CSS px**，手机 controls 最大底边 **840.640625 < 844**。另逐项检查其中 **51 个 Ch.22 stage states**，每个相位均保留构造 caption、构造台上标签和 server 非实测边界。
- **硬门**：build **137 页**；transcript 连跑均 **6 steps、0 flags**，SHA-256 同为 `2e9bb400437382e6254d5a8a45a72553a1af781b00d8e9eab8e46468d77c7c82`；六步 readability 均 **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英中及 Step 1 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **图像边界**：代表图 `.bot/out/ml195-audit/ch22-zh-390-direct-p3.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人目检、真实儿童冷读、真实工具／server／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM） |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 在这个编造例子里，两个互不需要对方答案的工作，一个接一个要 200 毫秒，一起做要 120 毫秒。 | 24 | 0 | 0 |

## 2026-12-15 ML-209：手机同屏比较串行与理想并行

- **范围**：只改 Step 1 手机布局，两章桌面合计 18 个 direct 状态的文字逐项不变。手机 viewBox 高从 640 收至 254，串行和理想并行改为同屏双栏；同一 r3、独立定义、四个时间条、两种算式和 80 ms 差值保留，四条柱共用一把尺。
- **独立冷审**：同一 reviewer 终审 **GO，12/12、24/24、0 内容洞、0 最终显示洞（DOM）**。R1 为「两个互不需要结果的工作，一个接一个要 200 ms，一起做只要 120 ms。」这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **定向矩阵**：与 Ch.21 合计 **38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible-state checks、failures=[]**。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；手机 controls 最大底边从协调记录的 1238.640625 和本树复现的 1346.0625 降至 **840.640625 < 844**。
- **硬门**：build **137 页**；transcript 重跑均 **6 steps、0 flags**，SHA-256 同为 `362adef92fefaf4d11282aa80c5d70c994c03f0a102370b9337adf5c4c61804a`；Step 1 readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文及 Step 1 中文 360／390／430 px mobile 均 **no layout breaks**。
- **图像边界**：代表图 `.bot/out/ml209-final/phone/ch22-zh.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人目检、真实儿童冷读、真实工具／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM） |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 两个互不需要结果的工作，一个接一个要 200 ms，一起做只要 120 ms。 | 24 | 0 | 0 |

## 2026-12-15 Ch.22 Step 1：用同一组 r3 调用回答共享等待

- **范围**：只改 Ch.21 Step 6 与本步接缝。台上明示 r3 来自 Ch.21 Step 6，A 仍是 `add(2,3)`、120 ms，B 仍是 `multiply(4,5)`、80 ms。串行 `120+80=200 ms` 与理想并行 `max(120,80)=120 ms` 共用时间刻度和起点，回答上章问题。ML-185 保持开放，下一单元 ML-186。
- **独立冷审 GO**：general reviewer 按 `sequential: Ch.21 Steps 1–6 + Ch.22 Step 1` 冷读，Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0（DOM）**。这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **硬门**：build **137 页**；transcript 连跑均 **6 steps、0 flags**，SHA-256 同为 `362adef92fefaf4d11282aa80c5d70c994c03f0a102370b9337adf5c4c61804a`；六步 readability 均 **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文及 Step 1 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **定向矩阵**：与 Ch.21 Step 6 合计 **38 entries、110 stage states、6 reduced、16 drawer states、72/72 visible state changes、failures=[]**。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **10.760416666666666 CSS px**。末相验证两条柱保持 `120:80`，串行首尾相接、理想并行同起点。
- **图像边界**：代表图 `.bot/out/ml185-final/ch22-zh-390.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人目检、真实儿童冷读、真实工具／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞（DOM） |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 120 ms 的加法和 80 ms 的乘法分开做要 200 ms，一起做只要 120 ms，共享了 80 ms 等待。 | 24 | 0 | 0 |

## 2026-12-15 协调固定复审 · `306bcf4e`

**ML-185 的章间内容接缝关闭；Step 1 与 Ch.21 Step 6→本步→Step 2 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 新增 **ML-209（P1）** 只记录中文手机纵向阅读断裂，不扩全章。

- 同一组 r3 调用从 Ch.21 末原样进入本步；串行 `120+80=200 ms` 与理想并行 `max(120,80)=120 ms` 共用时间刻度和起点，两条柱保持 `120:80`，明确只讲理想重叠，不冒充 server 实测。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 全过。transcript 两次均 **6 steps、0 flags**，SHA-256 同为 `362adef92fefaf4d11282aa80c5d70c994c03f0a102370b9337adf5c4c61804a`。
- 与 Ch.21 合计 **38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible-state checks、failures=[]**。主线程实读中文手机终相图；Step 1 的 controls bottom **1238.640625**，位于 caption 之后且首屏不可见，独立记为最终显示洞。
- 证据 `state/coord-1215-1140-review/ml22-transcript-run2.log`、固定树 `.bot/out/ml185-audit/`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实工具／模型／GPU／辅助技术验证未运行。

## 2026-12-15 协调固定复审 `783cb930` · ML-209 Step 1

**ML-209 关闭。Ch.21 Step 6、Ch.22 Step 1 及两章相邻接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** ML-185 的章间内容接缝子项保持关闭，不扩全章，后续提交不继承本 verdict。

- 主线程冷读确认同一 r3 的两个独立调用共用一把时间尺：串行 `120+80=200 ms`，理想并行 `max(120,80)=120 ms`；构造值、零调度开销和非实测边界保留。
- 固定 build **137 页**；readability、deep-check、zh-check、英中三宽 mobile 通过；transcript 双跑同 SHA-256 `362adef92fefaf4d11282aa80c5d70c994c03f0a102370b9337adf5c4c61804a`。
- 两章协调审计 **38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible-state checks、failures=[]**；最低可见 SVG 字 **11.2984375 CSS px**，手机 controls 最大底边 **840.640625 < 844**。
- 主线程实读中文手机与英文桌面代表图，未见文字碰撞、出界或纵向阅读断裂。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
