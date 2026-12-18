# 第 19 章评分卡

## 2026-12-18 协调固定复审 `1b2ff65dee` · ML-240 Step 6 与跨章接缝

**Ch.19 Step 6 与 Step 5→6→Ch.20 Step 8 消费者链接缝 scoped GO：12/12、24/24、0＋0 洞。ML-240 保持开放，只关闭已审范围。** 不扩其他步、后续提交或全章。

- 固定 build **139 页**；目标 readability／deep／zh／英中手机门通过，transcript 双跑同 SHA-256 `e8a94c3276a7eef22136f301ac666e145446c13a41b47f304d7b7f6953559382`。Step 6 审计 **16 entries、72 stage states、8 deep states、failures=[]**，最低可见字 **10.8259 CSS px**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实训练／GPU／部署／辅助技术验证未运行。证据 `state/coord-1218-0050-review/fixed-review.md`。

## 2026-12-17 ML-240 Step 6：8 个优势分的 actor loss 消费者（待协调固定复审）

- **范围**：只修 Step 6 的 GAE 输出消费者及 Ch.19→20 接缝，不改其他步、其他章或其他书。Ch.20 Step 8 在下一提交继续同一消费者链。
- **消费者示意**：末相新增 `Step 5: 8/8 advantages → actor loss input · Ch. 8 Step 4 type`。台上明确标为新增接口示意，不把构造值写入 Ch. 8 的既有记录，并写出 `same GAE ≠ same full training`。原有复杂度、511 次传递、322.8× GAE-only 计时和 Ch. 20 Step 6 局部矩阵接缝均保留。
- **独立 reviewer**：general reviewer 对 Step 6 与 Ch.19→20 接缝给 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml240-audit/step6.json` 为 **16 entries／72 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、英中三宽手机、direct／previous／reduced 和双语抽屉。最低可见字 **10.8259 CSS px**；手机 controls 最大底边 **829.703125 < 844**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `e8a94c3276a7eef22136f301ac666e145446c13a41b47f304d7b7f6953559382`、6 steps、0 flags；Step 6 readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文及 Step 6 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实训练／GPU、GAE 测试、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml240-audit/step6-zh-390-direct-final.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-240 保持开放，新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 6 | 12 | 8 个优势分算好后，可以交给 actor loss；这只是接口示意，不会把数塞进旧例子，也不代表整个训练都一样。 | 24 | 0 | 0 |

## 2026-12-17 ML-238 Step 6：复杂度收尾与下一章矩阵接缝（待协调固定复审）

- **范围**：只修 Step 6 与 Step 5→6→Ch.20 Step 6 接缝，不改其他步、其他章或其他书。类型为「修旧」。
- **复杂度与白话**：舞台先给 `T/C = 131,072/256 = 512`，再用 `O(...) = cost growth` 和 `512 × C² = TC` 解释局部工作。Chunk-Scan 卡写出时间 `O(TC)`、空间 `O(T+C²)`、`196,608` 格和 511 次块间传递；计时柱仍共用 0–6 秒刻度。
- **章末接缝**：末相保留 `same GAE result · measure training separately`、`Ch. 20 Step 6 · deltas_flat @ M` 和 `same local-matrix mechanism · new uneven example`。下一章实际展示 `[6,3] @ [3,3]`，使用不等长回答新例，不沿用本章计时记录。末问仍指向不等长回答怎样合批 GAE。
- **手机与动画**：普通相位依次出现三种成本、计时柱和章末链；reduced-motion 末相保留完整记录。手机改用紧凑比较，仍保留 512 的来源、两种复杂度、时间柱、训练边界和下一章机制。
- **独立 reviewer**：首轮指出 Big-O 没有白话、手机丢失训练边界；第二轮指出 512 的来源被删且 transcript 未重生成。补齐后，同一 reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**、生成物洞 **0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml238-audit/step6.json` 为 **16 entries／72 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、英中 360／390／430 px、direct／previous／reduced 和双语抽屉。最低可见字 **10.8259 CSS px**，手机 controls 最大底边 **829.703125 < 844**，计时柱比例误差不超过 **2.35×10⁻⁷**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `b6483b00cb16a437754e2feedc6ce10e537487f854793f656f295dbf4d414cc3`、6 steps、0 flags；六步 readability 均 **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；Step 6 英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。Step 4 最终审计也保持 **16／72／8、failures=[]**。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、GAE 正确性测试、benchmark、真实训练／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml238-audit/step6-zh-390-direct-final.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-238 保持开放，新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 6 | 12 | 长回答切成 512 块，各块先算自己的部分，再传递 511 次结果；工作量看 token×块长，存储看 token+块长平方。 | 24 | 0 | 0 |

## 2026-12-17 ML-238 Step 4：两个小块共享一张 4×4 矩阵（待协调固定复审）

- **范围**：只修 Step 4 与 Step 3→4→5 接缝，不改其他步、其他章或其他书。类型为「修旧」。
- **共享矩阵**：桌面用两行 delta、一个 16 格上三角 `W` 和两行局部结果展示 `[1,2,3,4] @ Wᵀ → [3.25,4.5,5,4]` 与 `[5,6,7,8] @ Wᵀ → [10.75,11.5,11,8]`。手机保留同一个 `W` 和两条完整算式。两种视口都写明它不是 8×8 全序列矩阵，也不是逐块副本。`GAE_EXAMPLE_MATRIX_LOCAL` 独立验算两输出。
- **动画与接缝**：相位依次出现 `W`、两行输入、chunk 0 输出和 chunk 1 输出；reduced-motion 末相保留全部输入、共享矩阵和结果。Step 5 继续以 `L=[3.25,4.5,5,4]` 和 `carry=A4=10.75` 补全前一块，没有改传递机制。
- **独立 reviewer**：初审 **NO-GO**，发现英文 430 px controls 越出首屏及手机缺少颜色图例。压缩手机构图、补齐英中手机审计和两种色块后，同一 reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，must-fix 0。英文 430 px 的 controls 底边为 **829.703125 < 844**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml238-audit/step4.json` 为 **16 entries／72 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、英中 360／390／430 px、direct／previous／reduced 和双语抽屉。逐相核对 16 个共享权重格、输入和输出的出现顺序及数值，并检查颜色变量、文字重叠、SVG 出界、字号、controls 和抽屉溢出。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `8e6a4253c0c882ad90fe9809a75b9f62828430735653099ec2c5ed14497b6385`、6 steps、0 flags；Step 4 readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；Step 4 英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、GAE 正确性测试、benchmark、真实训练／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml238-audit/step4-zh-390-direct-final.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-238 保持开放，新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4 | 12 | 两组四个数共用一张叫 W 的 4×4 小表，各自算出结果，不用等另一组，也不用造 8×8 大表或第二张 W。 | 24 | 0 | 0 |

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
