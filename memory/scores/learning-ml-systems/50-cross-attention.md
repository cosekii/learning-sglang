# 第 50 章评分卡

## 14:40 ML Systems Ch.50 Step 4 固定复审（2026-12-20）

**固定范围**：k2 `0c7820a644926826840628daa345ee6d2f65d3b6` 的 Step 4 与 Step 3→4 接缝；不扩其他步、后续提交或全章，Ch.50 保持 `ready:false`。

| 范围 | 易读分 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---:|---:|---|
| Step 4 与 Step 3→4 接缝 | 12 | 24 | 0 / 0 | GO |

- 末相只保留一个下一问；三份 value 分别乘权重、相同位置逐项相加和 decoder 输出的机制未变。独立复算权重 `0.0900,0.6652,0.2447`、三份贡献与 `[0.8410,0.1801]` 一致。Step 3 的 cache 与注意力权重能直接接入 Step 4，接缝通过。
- 固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与范围 `diff --check` 全过；transcript 双跑同 SHA-256 `cecc0272271e841aaa8d80ae9e638dd8e71d05556cc7b60920043b35b43c34e2`。Step 4 审计 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，Step 3→4 接缝审计 **13 entries、101 stage（含 2 reduced）＋8 deep states、failures=[]**；英中代表图已目检。接缝前两次 `exit 13` 均未产生报告，第三次同固定代码通过，记为瞬时浏览器／harness 中断而非教程失败。
- **ML-262 关闭**。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。证据 `state/coord-1220-1440-review/fixed-review.md`、`ml50-step4-audit/`、`ml50-step3-seam-audit-r3/`。

## 13:40 ML Systems Ch.50 Step 5 固定复审（2026-12-20）

**固定范围**：k2 `d232c599bb335419d6caa26f531541f077b48f88` 的 Step 5 与 Step 4→5 接缝；不扩其他步、后续 `3d89d123beca728ebaee41ea1aaeb08b55e6c1de` 或全章，Ch.50 保持 `ready:false`。

| 范围 | 易读分 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---:|---:|---|
| Step 5 与 Step 4→5 接缝 | 12 | 24 | 0 / 0 | GO |

- 三个候选块逐一复用同一份 Encoder K/V；未缩放分数为 `0,0,√2`，softmax 权重为 `0.1636,0.1636,0.6728`，新 Encoder K/V 计算为 **0**，图、caption、深入讲解和固定 T5 实现一致。Step 4 的 cache 与权重能直接接入 Step 5，接缝通过。
- 固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 与 `diff --check` 全过；transcript 双跑同 SHA-256 `ea9f8ea4397e9f2805bbe01f8619b52caa119fee880cb4b1719b973295d8985d`。Step 5 与 Step 4→5 审计 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，中文 390 px 末相实图已目检。
- **ML-262 保持开放**：它属于 Step 4 的重复「下一问」，本次没有重审或关闭。后续 `3d89d123be` 是 Ch.45 tile-reuse 材料，与本 verdict 无关，留审。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、公开 Python 测试、真实模型／GPU、辅助技术和全站回归未运行。证据 `state/coord-1220-1340-followup/fixed-review.md`。

## 2026-12-20 ML-262 作者修复：Step 4 末相只留一个下一问（待协调固定复审）

- **范围**：起点 HEAD＝`3d89d123be`，工作树干净。按 direction 先修 **ML-262（P2）**，只改 Step 4 与 Step 3→4 接缝，不改已审 Step 3、Step 4→5、其他章、其他书或 `.bot/memory/`。ML-243 的已提交作者材料保持不变；章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「修旧」。
- **修复**：桌面和手机在末相隐藏重复的 `actionText`，保留 `value-final` 的同一个下一问。三份加权 value、逐项相加、`out=[0.8410, 0.1801]`、相位和 reduced-motion 机制均未改。审计新增末相下一问数量必须等于 1 的断言。
- **独立 reviewer**：general reviewer 终审 **scoped GO：Step 4 与 Step 3→4 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。其 HEAD 对当前树的 transcript 探针得到修复前 2 个下一问、修复后 1 个。R1：「三份 value 各乘自己的权重，再把相同位置的数相加，得到 decoder 的两格输出。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml262-step4-audit-r3/report-s4.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；`.bot/out/ml262-seam-step3/report-s3.json` 为 **13 entries、101 stage states（含 2 reduced）＋8 deep states、failures=[]**。Step 4 的 13 个末相各只有 1 个下一问，并保留全部三份贡献、两条输出算式和 decoder 消费者。最低桌面／手机字 **10.130859／10.9999999 CSS px**，手机 controls 最大底边 **838.515625 < 844**。Node 26 的两次 CDP promise 挂起没有产生报告；用同一脚本外套 interval keepalive 后完成，未改共享 browser harness。
- **硬门**：最终 `ready:false` 树上 build **145 页**；transcript 双跑同 SHA-256 `cecc0272271e841aaa8d80ae9e638dd8e71d05556cc7b60920043b35b43c34e2`、5 steps、0 flags；Step 4 readability **0**；deep-check **ok（5 steps）**；zh-check **all clear**；英文章节与中文 Step 4 三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml262-step4-audit-r3/s4-zh-390-direct-p5.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。协调 finding 新增／关闭 **0／0**；本轮修复 **ML-262**，留待固定复审。下一单元按 direction 取 **ML-244**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4（含 3→4 接缝） | 12 | 三份 value 各乘自己的权重，再把相同位置的数相加，得到 decoder 的两格输出。 | 24 | 0 | 0 |

## 2026-12-20 13:10 固定协调复审 `c6d0678e2f` · Steps 3–4

- **范围**：固定 `c6d0678e2f22dec3ec3e2525fc55dcec43048a07`（含 `4b329c3920`、`d4e1e25441`），只审 Steps 3–4 与相邻接缝，不扩 Step 4→5、后续 `d232c599bb` 或全章；章保持 `ready:false`，后续 Step 5 作者段原样保留且不继承本次 verdict。
- **协调 verdict**：**Step 3 与 Step 2→3 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。**Step 4 与 Step 3→4 接缝各 12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**。末相先把下一问显示为粗体，紧接着又把同一问显示为灰色行动行；新增 **ML-262（P2）**，只跟踪这处重复，不否定加权 value 的机制、算式或后续接缝。
- **证据**：固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 全过；transcript 双跑同 SHA-256 `8a7b46695432bfa1a318e51f912e15a9abae747c55a49b42093fc72825c2dab0`。Step 3 审计 **13 entries、101 stage states（含 2 reduced）＋8 deep states、failures=[]**；Step 4 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**。独立复算 `[0.8410249694400485, 0.18006114634076092]`，图上 `[0.8410, 0.1801]` 正确。重复问题见 `state/coord-1220-1310-review/ml50-step4-audit/s4-zh-390-direct-p5.png`。
- **边界**：机械门不检查文字重复，故 `failures=[]` 不覆盖人工显示洞。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实逐次 A/B、公开 Python 测试、真实模型／GPU、辅助技术和全站回归未运行。完整证据 `state/coord-1220-1310-review/fixed-review.md`。

## 2026-12-20 Step 5：cross K/V 复用与 self K/V 增长（待协调固定复审）

- **范围**：只新增 Step 5 与 Step 4→5 接缝，不改已审 Steps 1–4；五步链闭合，章保持 `ready:false`，不改其他章、其他书或 `.bot/memory/`。类型「新书」，未处理 P2。
- **机制与来源**：固定 `huggingface/transformers@53fad641cfdb5105e2470bcf3ef17ea8e25cc300` 的 `modeling_t5.py:485-526,553-568,673-683,741`。T5 layer 先为「喜欢」追加 self K/V（2→3），再让新 Q′ 复用三对 cross K/V（3→3，零次新计算）。T5 不除以 `√2`，原始分数为 `0,0,√2`，权重为 `0.1636,0.1636,0.6728`。
- **舞台与接缝**：六相按 self append→新 Q′→cross reuse→raw scores/weights→收尾执行。末相与 reduced-motion 保留 `self first` 链、长度相同条件、零次新计算、原始分数、权重和两组计数。Step 4 的问题得到回答；当前 roster 无下一章，不编造收尾问题。
- **独立 reviewer**：general reviewer 首轮指出 T5 分数规则、执行顺序、手机长度条件、术语和临时 ready 状态问题；逐项修正后，复审指出末相丢失 self→cross 顺序。补齐终相与 reduced-motion 的 `self first` 链并加断言后，同一 reviewer 终审 **scoped GO：Step 5 与 Step 4→5 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**。R1：「self 先为『喜欢』加一对 K/V，随后新 query 直接读原来三对 encoder K/V，不用重算。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml50-step5-audit-r8/report-s5.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；Step 4 接缝为 **13 entries、68 stage states＋8 deep states、failures=[]**。最低桌面／手机字 **10.130859／10.9999999 CSS px**，controls 最大底边 **838.515625 < 844**。早期 transient 检查未采用。负控 `.bot/out/ml50-step5-negative-r1/report-s5.json` 得到 **31** 个预期失败并以 1 退出。
- **硬门**：最终 build **145 页**；transcript 连跑同 SHA-256 `ea9f8ea4397e9f2805bbe01f8619b52caa119fee880cb4b1719b973295d8985d`、5 steps、0 flags；Step 5 readability **0**；deep-check **ok（5 steps）**；zh-check **all clear**；英文章节与中文 Step 5 的三宽 mobile 均通过；`git diff --check` 通过。临时 ready 和 transcript roster 行均已恢复。
- **证据边界**：代表图 `.bot/out/ml50-step5-audit-r8/s5-zh-390-direct-p5.png`；当前模型与 reviewer 均不能读取 PNG，不声称视觉通过。真实儿童冷读、真实 T5／模型／GPU、辅助技术和全站回归未运行。Ch.50 单元完成，下一单元按 direction 取最老合格 **ML-243**。协调 finding 新增／关闭 **0／0**；本轮修复 reviewer 的内容与终相洞，无既有 finding ID。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 5（含 4→5 接缝） | 12 | self 先为「喜欢」加一对 K/V，随后新 query 直接读原来三对 encoder K/V，不用重算。 | 24 | 0 | 0 |

## 2026-12-20 Step 4：加权 value 与 decoder 输出（待协调固定复审）

- **范围**：只新增 Step 4 与 Step 3→4 接缝，保留已审 Steps 1–2；章保持 `ready:false`，不改其他章、其他书或 `.bot/memory/`。类型「新书」，未处理 P2。
- **机制与来源**：固定 Vaswani et al. §3.2、§3.2.1 与 `Awesome/transformers/attention/cross_attention_en.md:26-42`。三份 V 各乘 Step 3 的同一组未取整权重，得到 `C0≈[0,0.1801]`、`C1≈[1.3305,0]`、`C2≈[-0.4895,0]`；逐项相加得到 `out=[0.8410,0.1801]`，交给 decoder 后续计算。
- **舞台与接缝**：六相显示来源、三份贡献、输出和下一问。末相与 reduced-motion 保留全部输入、两条输出算式和消费者；手机保留同一记录。Step 3 的问题得到回答，下一问指向新 query 是否重算 encoder K/V。
- **独立 reviewer**：pstack 角色配置模型不存在。general reviewer 首轮 **NO-GO**，指出十位小数输出未标图外推导；移入 `Derived · not drawn`／「图外推导 · 不画在图上」后，同一 reviewer 终审 **scoped GO：Step 4 与 Step 3→4 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**。R1：「三份 value 各乘自己的权重，再把相同位置的数相加，得到一个交给 decoder 的向量。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml50-step4-audit-r3/report-s4.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；Step 3 接缝为 **13 entries、101 stage states＋8 deep states、failures=[]**。最低桌面／手机字 **10.130859／10.9999999 CSS px**，controls 最大底边 **838.515625 < 844**。r2 的空页面状态错误未采用。负控 `.bot/out/ml50-step4-negative-r1/report-s4.json` 得到 **59** 个预期失败并以 1 退出。
- **硬门**：最终 build **145 页**；transcript 连跑同 SHA-256 `8a7b46695432bfa1a318e51f912e15a9abae747c55a49b42093fc72825c2dab0`、4 steps、0 flags；Step 4 readability **0**；deep-check **ok（4 steps）**；zh-check **all clear**；英文章节与中文 Step 4 的三宽 mobile 均通过；`git diff --check` 通过。临时 ready 和 transcript roster 行均已恢复。
- **证据边界**：代表图 `.bot/out/ml50-step4-audit-r3/s4-zh-390-direct-p5.png`；当前模型与 reviewer 均不能读取 PNG，不声称视觉通过。真实儿童冷读、真实 tokenizer／模型／GPU、辅助技术和全站回归未运行。下一提交接 Step 5 的 cross K/V 复用与 self K/V 增长。协调 finding 新增／关闭 **0／0**；本轮修复 reviewer 的图外数字标记洞，无既有 finding ID。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4（含 3→4 接缝） | 12 | 三份 value 各乘自己的权重，再把相同位置的数相加，得到一个交给 decoder 的向量。 | 24 | 0 | 0 |

## 2026-12-20 Step 3 补洞：softmax 分子来源（待协调固定复审）

- **范围**：只修 Step 3 的 `e^score` 来源、softmax 白话、缩放原因和手机摘要布局；章保持 `ready:false`，不改其他步、其他章、其他书或 `.bot/memory/`。
- **机制与来源**：从 phase 4 到末相和 reduced-motion，三行 K 旁都保留 `e^-1=0.3679`、`e^1=2.7183`、`e^0=1.0000`，再进入同一个分母和权重算式。phase 4 改成「每个分数 s 变成 e^s，相加后各自除以总和」，不再使用未解释的 exponentiates。双语 deep 的符号来源改为实际 source 行，并补一句为什么除以 `√d_k`；手机摘要移出分母卡。
- **独立 reviewer**：general reviewer 终审 **scoped GO：Step 3 与 Step 2→3 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**。R1：「每个分数先变成 e 的分数次方，再把三份数相加，各自除以总和。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml50-step3-exp-audit-r2/report-s3.json` 为 **13 entries、101 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0。最低桌面／手机字 **10.130859／10.9999999 CSS px**，controls 最大底边 **838.515625 < 844**。负控 `.bot/out/ml50-step3-exp-negative-final/report-s3.json` 同时改错 `e^-1` 和 w0，得到 **116** 个预期失败并以 1 退出。
- **硬门**：build **145 页**；transcript 连跑同 SHA-256 `48a83bd5926d5d4c2c877f4a26980e4f1b99d57b5de006d8666fc3f8f5e44904`、3 steps、0 flags；Step 3 readability **0**；deep-check **ok（3 steps）**；zh-check **all clear**；英中目标 mobile 通过；`git diff --check` 通过。临时 ready 和 transcript roster 行均已恢复。
- **证据边界**：代表图 `.bot/out/ml50-step3-exp-audit-r2/s3-zh-390-direct-p8.png`；作者与 reviewer 均不能读取 PNG，不声称视觉通过。真实儿童冷读、真实 tokenizer／模型／GPU、辅助技术和全站回归未运行。下一提交接 Step 4 的三份加权 value 与 decoder 输出。协调 finding 新增／关闭 **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 3 补洞 | 12 | 每个分数先变成 e 的分数次方，再把三份数相加，各自除以总和。 | 24 | 0 | 0 |

## 2026-12-20 10:00 协调固定复审：Step 2 与 Step 1→2 接缝

- **固定范围**：k2 `6a50d1e880d31e631bec25000ee7964621cb05b7`，只审 Step 2 与 Step 1→2 接缝，不扩其他步、后续提交或全章；Ch.50 保持 `ready:false`。
- **协调 verdict**：Step 2 与接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。新增／关闭 finding **0／0**。
- **独立检查**：固定 build **145 页**；目标 readability、Ch.50 deep-check、zh-check、英中 360／390／430 px mobile 全过。transcript 双跑同 SHA-256 `cb67fed6d88218a7740449240ad140e351c14a15f6a00aa4549ff54d6c30cada`。
- **定向审计**：**13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**；最低桌面／手机字 **10.130859／10.999994 CSS px**，手机 controls 最大底边 **822.8125 < 844**。英中 direct／previous、phase 0–4 和 deep 代表图已目检。
- **来源与冷读**：Vaswani et al. §3.2.3 与固定 Awesome `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 均支持 Q 来自当前 decoder 状态、K/V 来自 encoder 输出。主评审冷读未发现指定范围的内容或最终显示洞；独立 pstack-reviewer 因 API key 未授权未运行。真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。

## 2026-12-20 Step 3：缩放分数与 softmax 权重（待协调固定复审）

- **范围**：只新增 Step 3 与 Step 2→3 接缝，保留已审 Steps 1–2；章保持 `ready:false`，不改其他章、其他书或 `.bot/memory/`。类型「新书」，未处理 P2。
- **机制与来源**：固定 Vaswani et al. §3.2.1 与 `Awesome/transformers/attention/cross_attention_en.md:26-42`。沿用 Step 2 的 Q 与三个 K，依次算出缩放分数 `-1,1,0`、softmax 分母 `4.0862` 和权重 `0.0900,0.6652,0.2447`。末相保留全部代入、like 约 `2/3` 的权重、未取整总和 1 与显示总和 `0.9999`，下一问指向三份 value 的加权混合。
- **舞台与接缝**：九相分别改变 key 长度与除数、三行分数、分母和三行权重。桌面与手机都保留同一 Q/K、完整算式、分母、权重和下一问题；手机另保留 like 约 `2/3` 与两个总和。Step 2 的权重问题由本步回答，V 留给 Step 4。
- **独立 reviewer**：pstack-reviewer 配置模型不存在。general reviewer 首轮指出双语 deep 的十位小数分母末位错误；修正为 `4.0861612696` 后，同一 reviewer 终审 **scoped GO：Step 3 与 Step 2→3 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**。R1：「decoder 的问题给 like 最大的那一份，大约占三分之二。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml50-step3-audit-final/report-s3.json` 为 **13 entries、101 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0。最低桌面／手机字 **10.130859／10.9999999 CSS px**，controls 最大底边 **838.515625 < 844**。负控 `.bot/out/ml50-step3-negative-final/report-s3.json` 把可见 w0 改成 `0.9000`，得到 **46** 个预期失败并以 1 退出。
- **硬门**：build **145 页**；transcript 连跑同 SHA-256 `53e42a88d46fb67a9a015563efad8eeb0c00ef7ef7faf41ec7917f1c5ff568a0`、3 steps、0 flags；Step 3 readability **0**；deep-check **ok（3 steps）**；zh-check **all clear**；英中目标 mobile 通过；`git diff --check` 通过。临时 ready 和 transcript roster 行均已恢复。
- **证据边界**：代表图 `.bot/out/ml50-step3-audit-final/s3-zh-390-direct-p8.png`；作者与 reviewer 均不能读取 PNG，不声称视觉通过。真实儿童冷读、真实 tokenizer／模型／GPU、辅助技术和全站回归未运行。下一提交接 Step 4 的三份加权 value 与 decoder 输出。协调 finding 新增／关闭 **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | decoder 的问题给 like 最大的那一份，大约占三分之二。 | 24 | 0 | 0 |

## 2026-12-20 Step 2：Q/K/V 的各自来源（待协调固定复审）

- **范围**：只新增 Step 2 与 Step 1→2 接缝，保留已审 Step 1；章保持 `ready:false`，不改其他章、其他书或 `.bot/memory/`。类型「新书」，未处理 P2。
- **机制与来源**：固定 Vaswani et al. §3.2.3 与 `Awesome/transformers/attention/cross_attention_en.md:26-42`。第二个读取器命名为 cross-attention；当前 decoder 状态产生 `Q=[√2,0]`，E0/E1/E2 分别提供 `K0=[-1,0]、V0=[0,2]`，`K1=[1,0]、V1=[2,0]`，`K2=[0,1]、V2=[-2,0]`。分数和 softmax 留给 Step 3。
- **舞台与接缝**：五相依次改变 Q 来源和三张 encoder 卡的 `pending→具体 K/V`，末相与 reduced-motion 保留 Q、三对 K/V 和来源图。英中桌面与手机都有 constructed／单头标识及蓝色当前来源图例。Step 1 的来源问题由本步直接回答，末步只问 Q 与三个 K 怎样变成三个权重。
- **独立 reviewer**：general reviewer 首轮 NO-GO，指出 deep 把七个向量写成四个、手机缺构造例标识及蓝色缺图例；修复并重生成 transcript 后，同一 reviewer 终审 **scoped GO：Step 2 与 Step 1→2 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**。R1：「decoder 提出一个问题，三个 encoder 状态各给第二个读取器一把 key 和一份 value。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml50-step2-audit-r5/report-s2.json` 为 **13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0。最低桌面／手机字 **10.130859／10.999994 CSS px**，controls 最大底边 **822.8125 < 844**。最终负控 `.bot/out/ml50-step2-negative-final/report-s2.json` 把可见 K1 改成 `[9,0]`，得到 **36** 个预期失败并以 1 退出。
- **硬门**：transcript 连跑同 SHA-256 `cb67fed6d88218a7740449240ad140e351c14a15f6a00aa4549ff54d6c30cada`、2 steps、0 flags；Step 2 readability **0**；deep-check **ok（2 steps）**；zh-check **all clear**；英中目标 mobile 通过；`git diff --check` 通过。临时 ready 和浏览器启动等待改动均已恢复。
- **证据边界**：代表图 `.bot/out/ml50-step2-audit-r5/s2-zh-390-direct-p4.png`；作者与 reviewer 均不能读取 PNG，不声称视觉通过。真实儿童冷读、真实 tokenizer／模型／GPU、辅助技术和全站回归未运行。下一提交接 Step 3 的三个缩放分数与 softmax 权重。协调 finding 新增／关闭 **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 2 | 12 | decoder 提出一个问题，三个 encoder 状态各给第二个读取器一把 key 和一份 value。 | 24 | 0 | 0 |

## 2026-12-19 Step 1：self-attention 的 encoder 读取缺口（待协调固定复审）

- **范围**：扩展 ML Systems 规划到 Ch.50，只交付 Step 1 与全书接线；章保持 `ready:false`。Ch.49、其他章和其他书不改。open ML P0/P1 均已有推送的作者覆盖，本轮没有返工待审批次。
- **机制与来源**：固定 `Awesome/transformers/attention/cross_attention_en.md:26-42` 和 Vaswani et al. §3.1、§3.2.3。构造的 source 位置是 `I / like / cats`，decoder 前缀是 `<start>, 我`。self-attention 只读 decoder 的 2 个位置，3 个 encoder 状态不在其中；第二个 attention 读取器读取全部 3 个 encoder 状态。cross-attention 的正式名字留给 Step 2。
- **舞台与接缝**：四相依次改变 encoder 计数、decoder self K/V 集合、第二个读取器的 `0→3` 读取记录和最终对照。末相与 reduced-motion 保留 3 个 encoder 状态、2 个 decoder 位置、0 个共有位置和第二个读取器，不提前出现 encoder K/V。手机保留角色定义与 `K,V = key + value`。
- **独立 reviewer**：pstack-reviewer 配置模型不存在。general reviewer 两轮 NO-GO，指出首现术语、提前出现 encoder K/V、集合公式类型不一致和蓝色语义冲突；修正后，同一 reviewer 终审 **scoped GO：12/12、24/24、0 内容洞、0 最终显示洞**。R1：「英文读取器有三张卡，中文写出器自己的读取器只有两张中文卡，所以第二个读取器看全部三张英文卡。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml50-step1-audit-r9/report-s1.json` 为 **10 entries、34 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0／H1。最低桌面／手机字 **10.130859／10.999994 CSS px**，controls 最大底边 **835.90625 < 844**。负控把可见 `3 / 3` 改成 `4 / 3`，得到 **18** 个预期失败并以 1 退出。
- **硬门**：transcript 连跑同 SHA-256 `f55f5b1b2ddc6366514f6e66781e0e04beb5d4b57d793e378a901bb1730713c2`、1 step、0 flags；Step 1 readability **0**；deep-check **ok（1 step）**；zh-check **all clear**；英文章节与中文 Step 1 的三宽 mobile 均通过；四个课程链接均返回 HTTP 200；`git diff --check` 通过。临时 ready 和 transcript roster 行均已恢复。
- **证据边界**：代表图 `.bot/out/ml50-step1-audit-r9/s1-zh-390-direct-p3.png`；作者与 reviewer 均不能读取 PNG，不声称视觉通过。真实儿童冷读、真实 tokenizer／模型／GPU、辅助技术和全站回归未运行。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。协调 finding 新增／关闭 **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 英文读取器有三张卡，中文写出器自己的读取器只有两张中文卡，所以第二个读取器看全部三张英文卡。 | 24 | 0 | 0 |
