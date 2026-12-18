# 第 40 章评分卡 · 作者材料

## 2026-12-18 协调固定复审 `514b7e8c6c` · ML-233 Step 1

**Ch.40 Step 1 与相邻接缝 scoped GO：12/12、24/24、0 内容洞、0 最终显示洞。ML-233 保持开放，仅关闭 Step 1 已审范围；Step 3 仍须补 B–D 原始事件。** 不扩其他步、后续提交或全章，章继续 `ready:false`。

- 固定 build **139 页**，目标 readability／deep／zh／英中手机门通过，transcript 双跑同 SHA-256 `693798355e2c7b5e1475ce74d31c9069b070919edfd74c3e01adecffc37254a4`。审计 **totalSteps=5、12 stage entries、42 stage states、8 deep entries、failures=[]**，手机 controls 最大底边 **842.796875 < 844**，最低可见字 **10.80625 CSS px**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1217-2230-review/fixed-review.md`。

## 2026-12-17 · ML-237 Step 5：可独立阅读的构造报告

**scoped 范围为 Ch.40 Step 5 与 Step 4→5 接缝，不扩成其他步或全章 verdict。ML-237 的 Steps 1／5 作者范围均已覆盖，finding 保持开放，等待协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 5 | 12 | 四个回答在 2 秒内完成，所以每秒完成 2 个；token 数也除以同一个 2 秒，构造值不代表真实模型速度。 | 24 | 0 / 0 |

- **finding 修复**：末相汇总 `2.000 s、4/4、64、24、88、45 ms ITL、85.18 ms TPOT` 和 `2／32／12／44` 四种速率。输出吞吐解释为生成速度，总吞吐是输入加输出的报告口径；末卡明确写构造值不代表模型性能，并保留 `calculate_metrics` 与 Ch. 14 Step 7 的记录格式接缝。
- **手机与 reduced-motion**：桌面保留四个输入和计算卡，手机末相用一张报告保留全部分子、分母、速率、两种延迟均值与边界。普通动画依次算四种速率，reduced-motion 直接保留完整报告。
- **检查器修复**：`scripts/ml40-audit.mjs` 的浏览器表达式原来把 `/s+/` 当空白匹配，删掉机制文字中的小写 `s`；改为 `/\s+/` 后，`requests/s`、`calculate_metrics` 和 `constructed values` 均完整保留。
- **独立 reviewer**：初审确认组件、双语 deep、MDX 与接缝内容通过，但生成 transcript 仍是旧 Step 5，给出 artifact NO-GO。重生成并缩短英文 caption 后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0、artifact 洞 0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml40-audit/ml40-audit-all-s5.json` 为 **12 entries／62 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、中文 360／390／430 px、direct／previous／reduced 和双语抽屉。桌面与手机终相都保留完整因果链。
- **硬门**：最终 build **139 页**；transcript 连跑同 SHA-256 `cb1258f584199ce1734f9a7fb17adc374de970949c8da4bcb8613250f535036d`、5 steps、0 flags；Step 5 readability **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；Step 5 英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。临时 ready 与 transcript 索引已恢复。
- **来源与边界**：读取 zero-to-sglang Part I Chapter 5 中英文 §§3–5 和既有 pinned `serving.py` 路径。两种延迟均值来自 Steps 3／4，四种速率来自同一 2.000 s 窗口，未运行服务器、tokenizer 或性能测量。代表图 `.bot/out/ml40-audit/s5-zh-390-direct-p5.png`；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、辅助技术和全站回归未运行。

## 2026-12-17 · ML-237 Step 1：同一批响应与三个报告口径选择

**scoped 范围为 Ch.40 Step 1 与 Step 1→2 接缝，不扩成其他步或全章 verdict。ML-237 的 Step 1 作者范围已覆盖，finding 保持开放，等待 Step 5 与协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | W 是正式测量前的 1 个练习请求，它的 24 个 token 不计入；A–D 合计 88 个，错算 W 才会得到 112 个。 | 24 | 0 / 0 |

- **finding 修复**：开场用同一批 A–D 响应引出 warmup、计时和平均方式三个口径选择，保留完整 fixture、W 排除和 88／112 的对照。桌面与手机都定义 warmup；手机 W 卡在所有相位保留短定义，reduced-motion 也不会漏掉。
- **独立 reviewer**：初审指出手机定义缺失，复审指出 reduced-motion 跳到末相仍看不到定义。补上持久 W 卡定义后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml40-audit/ml40-audit-all-s1.json` 为 **12 entries／42 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、中文 360／390／430 px、direct／previous／reduced 和双语抽屉。探针逐步检查三个口径选择、两种 warmup 定义、完整 fixture 和接缝。
- **硬门**：最终 build **139 页**；transcript 连跑同 SHA-256 `5efd26855725cb201c20cc00bffbebac7ce9e0cb223c86ff321011217c614617`、5 steps、0 flags；Step 1 readability **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；Step 1 英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。临时 ready 与 transcript 索引已恢复。
- **来源与边界**：读取 zero-to-sglang Part I Chapter 5 中英文 §§3–5 和既有 pinned `serving.py` 路径。本步只增加报告口径动机和 warmup 定义，不改变构造记录或计算。代表图 `.bot/out/ml40-audit/s1-zh-390-direct-p3.png`；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实服务器／性能测量、辅助技术和全站回归未运行。

## 2026-12-17 · ML-236 Steps 3–4：平均方式与 [DONE] 尾段的 2×2 对照

**scoped 范围为 Ch.40 Steps 3–4 及 Step 2→3→4 接缝，不扩成其他步、ML-237 或全章 verdict。ML-236 作者范围已覆盖，finding 保持开放，等待协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 3 | 12 | 20 段间隔放在一起，不算 `[DONE]` 尾段，900÷20=45 ms。 | 24 | 0 / 0 |
| 4 | 12 | 可以把 20 段一起平均，也能先算每个响应再平均；含不含 `[DONE]` 尾段是另一个选择，正式结果是 45 和 85.18 ms。 | 24 | 0 / 0 |

- **finding 修复**：末相以同一组 A–D 记录画出 2×2。合并 20 段且不含／含尾段为 `900÷20=45`、`1,140÷20=57` ms；按响应等权且不含尾段为 `(200/7+300/2+200/7+200/4)÷4=64.29` ms，含尾段为 85.18 ms。四条轨道共用 0–90 ms，DOM 验算每条柱长都满足 `数值÷90`。蓝色实线是两个正式指标，57 和 64.29 用橙色虚线、`what-if／反事实` 标明，不是新增 SGLang 指标。
- **接缝与动画**：Step 2 仍在 2,000 ms 停表。Step 3 走完原生事件到 20 个 ITL 样本，再合并得到 45 ms；Step 4 先算 A–D 四个 TPOT，再出现正式均值和四格对照。末相与 reduced-motion 都保留两条精确响应平均算式及 `A 31.43 · B 210 · C 34.29 · D 65 ms`。
- **独立 reviewer**：general reviewer 对 Steps 3–4 与 Step 2→3→4 接缝给 **scoped GO：两步易读均 12/12、原十二项均 24/24、内容洞 0、最终显示洞 0**，must-fix 0。reviewer 独立验算四个均值、柱长比例、pinned `serving.py` 行为和 reduced-motion 终相；真实儿童冷读未运行。reviewer 指出旧 Step 3 审计文件残留七条已修复溢出，随后完整重跑已归零。
- **定向审计**：最终 Step 3 `.bot/out/ml40-audit/ml40-audit-all-s3.json` 为 **12 entries／92 stage states、8 deep states、`failures=[]`**；Step 4 `.bot/out/ml40-audit/ml40-audit-all-s4.json` 为 **12 entries／72 stage states、8 deep states、`failures=[]`**，补充符号表后的 `.bot/out/ml40-audit/ml40-audit-deep-s4.json` 也为 **8 deep states、`failures=[]`**。覆盖英中桌面、中文 360／390／430 px、direct／previous／reduced、全部相位和双语三宽抽屉。Step 3／4 桌面最低可见字均 **10.80625 CSS px**，手机最低 **10.999994／10.760417 CSS px**，手机 controls 最大底边 **842.796875 < 844 px**。
- **硬门**：最终 build **139 页**；transcript 连跑同 SHA-256 `4044d9ca8e330de7d4ccc81c14cd8bdf9e3b2d49fc2f71b864fc4bb79bc8219b`、5 steps、0 flags；Steps 3／4 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；`WAIT=14000` zh-check **all clear**；本章英文 mobile 和 Steps 3／4 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 与 transcript 索引已恢复。
- **来源与边界**：读取 zero-to-sglang Part I Chapter 5 中英文 §§3.1、4.2、5.1 和 pinned `serving.py`。正式实现合并 ITL 列表，却按响应各算一个 TPOT 再等权平均；57 和 64.29 只是同一构造记录的反事实。没有运行服务器、tokenizer 或性能测量。代表图 `.bot/out/ml40-audit/s4-zh-390-direct-p6.png`；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、辅助技术和全站回归未运行。

## 2026-12-17 · ML-235 Step 3：同一事件的分配 ITL 样本

**scoped 范围为 Ch.40 Step 3 及 Step 2→3→4 接缝，不扩成其他步、ML-236～237 或全章 verdict。ML-235 作者范围已覆盖，finding 保持开放，等待协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 3 | 12 | 一条消息一起带来 3 个 token，客户端只知道消息的到达时刻，所以把 60 ms 分成 3 个 20 ms 的分配样本。 | 24 | 0 / 0 |

- **finding 修复**：180 ms 行保留 `a1…a4`、计数 `1→4` 和同一事件标记，再用 `180−120=60`、`60÷3=20` 得到 `[20,20,20]`。桌面样本列改名为 `A · ASSIGNED ITL SAMPLES`。两个视口都说明 `completion_tokens` 是累计计数，客户端没有每个 token 各自的到达时刻；这些样本不是三次独立实测。
- **接缝与动画**：保留 ML-233 的 B–D 原始事件、第 5～7 相推导和第 8 相汇总，也保留 ML-234 的 2,000 ms 计算入口。Step 4 仍由每个响应的 done、E2E 和 TTFT 计算 TPOT，45 ms 平均 ITL 与 85.18 ms 平均 TPOT 的区别不变。普通动画与 reduced-motion 终相都保留同一事件到分配样本的因果链。
- **独立 reviewer**：general reviewer 对 Step 3 与 Step 2→3→4 接缝给 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。reviewer 核对 pinned `serving.py:739-795` 的单一时间戳、累计计数和 `output.itl.extend`，未读取 PNG。真实儿童冷读未运行。
- **定向审计**：Step 3 `.bot/out/ml40-audit/ml40-audit-all-s3.json` 为 **12 entries／92 stage states、8 deep states、`failures=[]`**；Step 4 接缝 `.bot/out/ml40-audit/ml40-audit-all-s4.json` 为 **12 entries／62 stage states、8 deep states、`failures=[]`**。覆盖英中桌面、中文 360／390／430 px、direct／previous／reduced、全部相位和双语三宽抽屉。Step 3 桌面最低可见字 **10.80625 CSS px**，手机最低 **10.999994 CSS px**，手机 controls 最大底边 **842.796875 < 844 px**。
- **硬门**：最终 build **139 页**；transcript 连跑同 SHA-256 `a8e091bdd1451ca302ea74a612c4484ead78790fb0838eb5ded0c619e175c6da`、5 steps、0 flags；Steps 3／4 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；`WAIT=14000` zh-check **all clear**；本章英文 mobile 和 Step 3 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 与 transcript 索引已恢复。
- **来源与边界**：pinned `serving.py:775-778` 记录每个非空文本事件的一个客户端时刻和累计字段，`787-792` 按新增 token 数分配并重复追加样本。所有事件与数值仍是构造例，没有运行服务器、tokenizer 或性能测量。代表图 `.bot/out/ml40-audit/s3-zh-390-direct-p8.png`；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、辅助技术和全站回归未运行。

## 2026-12-17 · ML-234 Step 2：正式墙钟窗口与误停表对照

**scoped 范围为 Ch.40 Step 2 及 Step 2→3 接缝，不扩成其他步、ML-235～237 或全章 verdict。ML-234 作者范围已覆盖，finding 保持开放，等待协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 四个回答在 1,840 ms 都回来了，客户端再用 160 ms 收尾，所以报告用 2,000 ms；提前停表会让四种速率都显得更大。 | 24 | 0 / 0 |

- **finding 修复**：舞台明确 `1,840 + 60 + 100 = 2,000 ms` 是客户端 benchmark 墙钟时间，不是纯服务器生成时间。末相用同一组 `4/64/24/88` 对照正式 2.000 s 的 `2/32/12/44` 与误在 gather 停表的 1.840 s 的 `2.17/34.78/13.04/47.83`，并标明只是对照，不是另一份报告。总速率直接由 88 计算后取整，不加已取整的分项。
- **动画与手机**：新增第 4 相，在正式时长和计算器边界之后揭示对照；reduced-motion 终相保留同一因果链。手机改成紧凑记录，保留所有事件、两种分母和四种速率，430 px controls 从基线 882.078125 降至全矩阵最大 842.796875 px。
- **独立 reviewer**：初审确认机制与接缝通过，但指出双语 deep 把 `var(--gen)` 的橙色误写为绿色，给 12/12、22/24、1＋0 洞。改为 Orange／橙色后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：Step 2 `.bot/out/ml40-audit/ml40-audit-all-s2.json` 为 **12 entries／52 stage states、8 deep states、`failures=[]`**；Step 3 接缝为 **12 entries／92 stage states、8 deep states、`failures=[]`**。覆盖英中桌面、中文 360／390／430 px、direct／previous／reduced、全部相位和双语抽屉。Step 2 桌面最低可见字 **10.80625 CSS px**，手机最低 **10.760417 CSS px**。
- **硬门**：最终 build **139 页**；transcript 连跑同 SHA-256 `1d8cfeda95063c422af21eccaea5e6ac8ee941ee3b5fce3013c0a539c527ee6c`、5 steps、0 flags；五步 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文 mobile 和 Step 2 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 与 transcript 索引已恢复。
- **来源与边界**：固定 `serving.py:1569-1570,1638-1643,1663-1698` 证明时钟顺序，`1275-1279` 证明四种速率共用 `dur_s`。所有时刻和速率都是构造例，1.840 s 只用于误停表反事实。代表图 `.bot/out/ml40-audit/s2-zh-390-direct-p4.png`；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实服务器／性能测量、辅助技术和全站回归未运行。

## 2026-12-17 · ML-233 Step 1：完整记录与两种 24

**scoped 范围为 Ch.40 Step 1，不扩成 Step 3、其他步或全章 verdict。ML-233 保持开放，等待 Step 3 的 B–D 原始事件与协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | W 的 24 是输入加输出，不进入正式集合；A–D 的 24 只是输出，输入加输出合计是 88。 | 24 | 0 / 0 |

- **finding 修复**：首相先给 A–D 的输入、输出、开始、首段文本与完成时刻，再显示合计。W 的 `24 returned = 16 input + 8 output` 与 A–D 的 `24 output` 分开命名；桌面写 `Same 24`，不用数值不等号。两个视口都显示 4/4 成功，首相占位改为等待合计。
- **独立 reviewer**：初审 NO-GO，指出首相合计过早、`24 ≠ 24`、成功状态只在 deep。修正后，同一 reviewer 对 Step 1 给 **scoped GO，12/12、24/24、0＋0 洞**。Step 3 的 B–D 原始事件不在本次 verdict 内。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml40-audit/ml40-audit-all-s1.json` 为 **12 entries／42 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、中文 360／390／430 px、direct／previous／reduced 和双语抽屉。探针检查完整 fixture、首相无汇总、两种 24、成功状态、文字几何、字号、手机 controls 和抽屉。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `693798355e2c7b5e1475ce74d31c9069b070919edfd74c3e01adecffc37254a4`、5 steps、0 flags；Step 1 readability **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文 mobile 和 Step 1 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 与 transcript 索引已恢复。
- **证据边界**：代表图 `.bot/out/ml40-audit/s1-zh-390-direct-p3.png`。当前模型与 reviewer 均不能可靠读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实服务器、tokenizer、性能测量、辅助技术和全站回归未运行。

## 2026-12-17 · ML-233 Step 3：B–D 原始事件与 ITL 推导

**scoped 范围为 Ch.40 Step 3 及 Step 1→3→4 接缝，不扩成其他步、ML-234～237 或全章 verdict。ML-233 作者范围已覆盖，finding 保持开放，等待协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 3 | 12 | 每段后来到达的文本会带来新 token，SGLang 把距上一段文本的时间平分给它们；四条响应共有 20 段，900÷20=45 ms。 | 24 | 0 / 0 |

- **finding 修复**：B–D 的时间与累计 `completion_tokens` 始终可见。第 5、6、7 相依次推导 B、C、D，第 8 相才汇总为 20 段和 45 ms。手机用紧凑行保留同一记录，不再只给预写合计。Step 4 保留已有 done，只新增 E2E 与 TTFT。
- **独立 reviewer**：首轮指出 deep 的手机替代说明和 done 来源不清。补上 `/generate`、桌面／手机分工、手机 200 ms 的图外推导标记，以及 done 保留关系后，同一 reviewer 对 Step 3 与接缝给 **scoped GO，12/12、24/24、0＋0 洞**。真实儿童冷读未运行。
- **定向审计**：Step 3 `.bot/out/ml40-audit/ml40-audit-stage-s3.json` 为 **12 entries／92 stage states、`failures=[]`**；最新 `.bot/out/ml40-audit/ml40-audit-deep-s3.json` 为 **8 deep states、`failures=[]`**。Step 4 接缝 `.bot/out/ml40-audit/ml40-audit-stage-s4.json` 为 **12 entries／62 stage states、`failures=[]`**，另有 8 deep states 通过。430 px controls 最大底边 **842.796875 < 844**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `7a45c21d6df70a570c5e52471092eb564bffec116e59e195b696296b639d9dbc`、5 steps、0 flags；Steps 3／4 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文 mobile 和 Steps 3／4 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 与 transcript 索引已恢复。
- **证据边界**：代表图 `.bot/out/ml40-audit/s3-zh-390-direct-p8.png`。当前模型与 reviewer 均不能可靠读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实服务器、tokenizer、性能测量、辅助技术和全站回归未运行。

## 2026-12-15 · ML-186 Step 5：报告只引用第 14 章的记录格式

**scoped 范围为 Ch.40 Step 5 与它指向 Ch.14 Step 7 的接缝，不扩成其他步或全章 verdict。ML-186 保持开放，等待协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 5 | 12 | 4 个请求、64 个输入 token、24 个输出 token 和 88 个总 token 都除以 2 秒，就能知道每秒完成多少工作。 | 24 | 0 / 0 |

- **finding 修复**：舞台、双语 deep、MDX、规划表和生成 transcript 不再说 A–D 的四种速率已经交给第 14 章第 7 步，只说这份报告使用那里讲过的记录格式。A–D、4/4 成功、排除 warmup、2.000 s、4/64/24/88 和 2/32/12/44 的构造账保持不变，没有新增真实运行或性能声明。
- **独立 reviewer**：首轮 NO-GO，指出英文桌面 17 行文字只有 9.5584375 CSS px；只把 Step 5 桌面的 `.mono`、`.boxtitle`、`.footnote` 从 12px 提到 13px 后，同一 reviewer 终审 **GO，12/12、24/24、0＋0 洞**。这是作者材料，不是协调 verdict；真实儿童冷读未运行。
- **动画与显示矩阵**：英文桌面 direct／previous、中文桌面 direct／previous、中文 390px direct／previous 都走完 0–5 相，共 **36 个普通状态＋2 个 reduced＋4 个抽屉状态**。每步速率依次完成，记录格式卡最后出现；38 个舞台状态的 counter、ARIA、构造账、文字重叠、SVG 出界和字号均通过，抽屉焦点与 Escape 返回也通过。英文桌面最低字号升至 **10.354973958333334 CSS px**，最终显示洞 **0**。证据 `.bot/out/ml186-review/verdict.json`、`dom-audit.json`、`dom-summary.json`。
- **硬门**：build **137 页**；transcript 连跑均 **5 steps、0 flags**，SHA-256 同为 `e298b8530826b6254ef37d1b0a78086da3284ca5f893996e1a3d4b56277d6364`；五步 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文及 Step 5 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **边界**：代表图 `.bot/out/ml186-final/ch40-en-desktop-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真实服务器、tokenizer、性能测量、辅助技术和全站回归未运行。Steps 1–4 英文桌面仍有本次范围外的 9.5584375 CSS px 观察，未借本单元扩修或核销。

## 2026-12-15 协调固定复审 `cbedf273` · ML-186 Step 5

**ML-186 关闭。Ch.40 Step 5 与它指向 Ch.14 Step 7 记录格式的接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩其他步或全章；ML-209 独立保留，后续提交不继承本 verdict。

- 协调主线程确认舞台、deep 与 transcript 只称这份构造报告使用 Ch.14 Step 7 的 `record schema`，不再声称 A–D 已进入该章既有记录；4／64／24／88 与 2.000 s 的构造账及四种速率保持一致，没有真实性能测量声明。
- 固定 build **137 页**；readability、deep-check、zh-check、英中目标 mobile 通过；transcript 双跑同 SHA-256 `e298b8530826b6254ef37d1b0a78086da3284ca5f893996e1a3d4b56277d6364`。
- 协调审计 **12 stage entries、62 stage states、8 deep entries、failures=[]**；英文桌面最低可见字 **10.354973958333334 CSS px**。
- 主线程实读中文手机与英文桌面 Step 5 代表图，未见文字碰撞、出界或纵向阅读断裂。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
