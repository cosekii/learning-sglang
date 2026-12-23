# ML Systems 51 · A W4AFp8 layer

## 2026-12-22 Step 7：同一层从打包存储到 hidden states（待协调固定复审）

- **范围**：起点 HEAD＝`91981ece17`，工作树干净。只交付 Step 7 与 Step 6→7 接缝，并补齐 Step 6 手机末端的模型消费者；不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「新书收尾」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：同一个 `mlp.experts` 记录贯穿六张结果卡。卡片依次保留 96 KiB 直接 W4 账、`W4AFp8MoEMethod`、两个权重和四个 scale 槽、加载后的 int8 权重与两个 BF16 权重 scale、FP32 `[0.75]` 和 `[0.5]`，以及 `1×(0.25×E0+0.75×E1)` 得到的 BF16 `[1,256]`。末相由 `StandardCombineInput→StandardDispatcher.combine` 交给模型前向路径。来源沿用前六步固定的 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`，没有新增执行路径或 GEMM 数值结果。
- **独立复核**：general reviewer 首轮 NO-GO，指出手机把加权合成写成 `E0+E1`、漏掉 direct／BF16 reference／scale 形状／模型消费者、96 KiB 与六份张量重复计数、deep 把图外输入写成图上内容、中文总结未翻译和探针漏检七组问题。逐项修复后，同一 reviewer 终审 **Step 7 与 Step 6→7 均 scoped GO：12/12、24/24，内容洞／最终显示洞／中间显示洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml51-step7-audit/report-s7.json` 为 **14 entries、86 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**；Step 6 回归为 **110 stage states＋8 deep states、`failures=[]`**。最低桌面／手机字 **10.390625／10.760416666666666 CSS px**，controls 最大底边 **842.796875 < 844**。`.bot/out/ml51-step7-negative/report-s7.json` 把手机和桌面的合成权重 0.25 改成 0.99，得到 **26** 个预期失败并以 1 退出。
- **硬门**：最终 `ready:false` 树上 build **155 页**；transcript 双跑同 SHA-256 `01eaa3fc6da7a5c458a8059e1d3370eff011a86c7e6302557a436f2a59ee53e4`，**7 steps、0 flags**；Step 7 readability **0**；英文章节与中文 Step 7 三宽 mobile 均 **no layout breaks**；ML `deep-check 51` **ok（7 steps）**；`zh-check` **all clear**；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml51-step7-audit/s7-zh-390-direct-p5.png`、`s7-zh-390-direct-p6.png` 和 `s7-en-1440-direct-p6.png` 已生成。当前模型不能读取 PNG，reviewer 未做 PNG 目检；不声称视觉通过，呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实 checkpoint／模型／kernel／GPU、辅助技术和全站回归未运行。作者七章范围完成，下一单元按 direction／review 取最老合格项。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 7 | 12 | 同一层备好六份张量，把两个加权的 expert 行合成一行交给模型。 | 24 | 0 | 0 | 0 |
| Step 6→7 | 12 | 一个 token 和六份张量算出两个加权 expert 行，再合成一行；下一页回顾同一层。 | 24 | 0 | 0 | 0 |

## 2026-12-22 Step 6：`apply` 的标准 MoE 计算与完整消费者链（待协调固定复审）

- **范围**：起点 HEAD＝`e8a678ce08`，工作树干净。只交付 Step 6 与 Step 5→6 接缝，不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「新书」，未处理 P2；开放 P0／P1 的已推修复批次保持原样，协调 finding 新增／关闭 **0／0**。
- **机制与来源**：`w4afp8.py:302-338` 把 `StandardDispatchOutput` 的 token／top-k 和六份层参数交给 `cutlass_w4a8_moe`。先用 `[0.75]` 展开并量化成 FP8 `[2,256]`，再经过 gate/up GEMM、`SiLU(gate) × up` 加 `[0.5]` 静态量化、down GEMM，得到 `[2,256]→[2,256]→[2,128]→[2,256]`。`moe_runner_config` 单独提供系数 1，合成 `0.25 × E0 + 0.75 × E1` 为 `[1,256]`，最后由 `StandardCombineInput→StandardDispatcher.combine` 交回 hidden states。只推形状、dtype 和路由，未计算 GEMM 数值。
- **独立复核**：同一 general reviewer 经四轮复审，依次指出输入量化生产者、解释与完整消费者、跨视口字段、recap 链接、记录所有权等问题；全部修复后，**Step 6 与 Step 5→6 均 scoped GO：12/12、24/24，内容洞／最终显示洞／中间显示洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml51-step6-audit/report-s6.json` 为 **14 entries、110 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。最低桌面／手机字 **10.390625／10.760416666666666 CSS px**，controls 最大底边 **842.796875 < 844**。负控把 c1 形状改成 `[2,999]`，得到 **62** 个预期失败并以 1 退出。
- **硬门**：最终 `ready:false` 树上 build **154 页**；transcript 双跑同 SHA-256 `87f646ae806bc0a121275890424ee04e413b318b0cac3909e9d2d36d1d590c0a`，**6 steps、0 flags**；Step 6 readability **0**；英文章节与中文 Step 6 三宽 mobile 均 **no layout breaks**；ML `deep-check 51` **ok（6 steps）**；`zh-check` **all clear**；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml51-step6-audit/s6-zh-390-direct-p5.png`、`s6-zh-390-direct-p7.png` 和 `s6-en-1440-direct-p8.png` 已生成；当前模型不能读取 PNG，未目检或声称视觉通过，呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实 checkpoint／模型／kernel／GPU、辅助技术和全站回归未运行。同层 recap 仅保留为 `PLANNED · not linked`，当前六步草稿不承诺已实现后续步。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 6 | 12 | 一个 token 走到两个选中的 expert，再把两份答案合成一份。 | 24 | 0 | 0 | 0 |
| Step 5→6 | 12 | 第 5 步的两个单值 scale 加入先前四份张量，apply 用完六份且不重复准备。 | 24 | 0 | 0 | 0 |

## 2026-12-22 Steps 4–5：权重 scale 重排与输入 scale 最大值（待协调固定复审）

- **范围**：接续已推的 Step 3，交付 Step 4 的加载与权重 scale 重排、Step 5 的输入 scale 全张量最大值，以及 Step 3→4→5 接缝。独立 reviewer 首轮指出两条机制不应挤在一步，因此把原 Step 4 拆成两步，apply 顺延为规划中的 Step 6；只改本章、定向审计、生成 transcript、评分卡和本报告，不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：`loader.py:1134-1169,1185-1195` 先加载再后处理。`w4afp8.py:112-128,257-270` 把 `w13_weight_scale_inv` 从 `float32 [2,256,2]` 转成 `bfloat16 [2,2,256]`，把 `w2_weight_scale_inv` 从 `float32 [2,256,1]` 转成 `bfloat16 [2,1,256]`。加载相先显示 `rows [[1,2],[3,4]]`，处理后才补 `groups [[1,3],[2,4]]`。`w4afp8.py:271-284` 对两个输入张量各取全局最大值，得到 `float32 [0.75]` 和 `float32 [0.5]`。固定实现为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`；构造值不来自真实 checkpoint。
- **舞台与接缝**：Step 4 的两条打包 int8 权重记录从加载前保留到末相，dtype 和第 1 步形状不变。Step 5 只演一条规则：每个输入张量各留一个 FP32 最大值。手机和 reduced-motion 都保留输入、操作、结果与下一棒；双语 deep 另列全零得到 FP32 零、空张量报错的图外边界。
- **独立复核**：general reviewer 首轮 **NO-GO：8/12、18/24**，指出一步两条规则、缺权重记录、顺序输入出现太晚、手机缺全张量范围、缺零／空输入边界和旧 transcript。拆分并补齐后第二轮 Step 4 为 **12/12、23/24**，只剩 deep 把未画输入张量写成图上内容；改成「本步四条记录＋本步不画」后，同一 reviewer 终审 **Step 4、Step 5、Step 3→4、Step 4→5 均 scoped GO：12/12、24/24，内容洞／最终显示洞／中间显示洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：Step 4 `.bot/out/ml51-step4-audit/report-s4.json` 为 **14 entries、62 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**；Step 5 `.bot/out/ml51-step5-audit/report-s5.json` 为 **14 entries、50 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。两步最低桌面／手机字均为 **10.390625／10.760416666666666 CSS px**，controls 最大底边 **842.796875 < 844**。Step 3 回归为 **14 entries、98 stage states＋8 deep states、`failures=[]`**。Step 4／5 负控分别得到 **76／38** 个预期失败并以 1 退出。
- **硬门**：最终 `ready:false` 树上 build **153 页**；transcript 双跑同 SHA-256 `f49add2787cb5c42beec264c58906d295507117845e6c7319b5748947d3a3bdb`，**5 steps、0 flags**；Steps 4／5 readability 均 **0**；英文章节与中文 Steps 4／5 三宽 mobile 均 **no layout breaks**；ML `deep-check 51` **ok（5 steps）**；`zh-check` **all clear**；两个课程链接均 HTTP 200；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml51-step4-audit/s4-zh-390-direct-p2.png`、`.bot/out/ml51-step4-audit/s4-zh-390-direct-p4.png` 和 `.bot/out/ml51-step5-audit/s5-zh-390-direct-p3.png` 已生成。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实 checkpoint／模型／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 6 的 `apply`，不改本批已审范围。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 4 | 12 | 加载器填满六个盒子，再把两张权重 scale 表换成 16 位，并把 group 排到 row 前。 | 24 | 0 | 0 | 0 |
| Step 5 | 12 | 每张输入表只留下最大的数，各存成一个值。 | 24 | 0 | 0 | 0 |
| Step 3→4 | 12 | 第 3 步准备六个盒子，第 4 步填满它们并重排两张权重 scale 表。 | 24 | 0 | 0 | 0 |
| Step 4→5 | 12 | 第 4 步装入两张输入表，第 5 步各留最大的数。 | 24 | 0 | 0 | 0 |

## 2026-12-22 Step 3：`create_weights` 在加载前注册槽位（待协调固定复审）

- **范围**：接续已推的 Step 2，只交付 Step 3 与 Step 2→3 接缝，并修正 z2s 中 Step 2 的“草稿”标记；不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。Step 1 的字节账和 Step 2 的 config 路由保持原样。
- **机制与来源**：`fused_moe_triton/layer.py:642-655` 调用选中方法的 `create_weights`。`w4afp8.py:38-59,132-211` 依次注册 `w13_weight`、`w2_weight` 两个空 int8 权重，`w13_weight_scale_inv=[2,256,2]`、`w2_weight_scale_inv=[2,256,1]` 两个 float32 零权重 scale，以及 `w13_input_scale=[2,2]`、`w2_input_scale=[2]` 两个 BF16 一输入 scale。固定实现为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`。`loader.py:1134-1169,1185-1195` 给出后续先加载、再后处理的顺序。
- **舞台与接缝**：八相从选中方法和六条 pending 记录开始，逐条注册六个参数，最后交给 `model.load_weights`。空权重沿用第 1 步形状；scale 形状由 `256÷128=2`、`128÷128=1` 和 gate/up/down 记录推导。全部记录处于加载前，不把 empty／zeros／ones 当作 checkpoint 内容。stride、offset 和 problem size 在图与 deep 中明确未展开。
- **独立复核**：general reviewer 首轮 **NO-GO：10/12、22/24**，指出 `Parameter` 和 `float32` 未解释，以及 deep 把 weight-loader 调用参数和探针 `checkpointLoaded=false` 误写成图上文字。修复后第二轮为 **12/12、23/24**，只剩 deep 指向桌面独有位置；改成跨视口表述后，同一 reviewer 终审 **Step 3 与 Step 2→3 均 scoped GO：12/12、24/24，内容洞／最终显示洞／中间显示洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml51-step3-audit/report-s3.json` 为 **14 entries、98 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct／previous、八相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.390625／10.760416666666666 CSS px**，controls 最大底边 **842.796875 < 844**。Step 2 回归为 **14 entries、62 stage states＋8 deep states、`failures=[]`**。`.bot/out/ml51-step3-negative/report-s3.json` 把 w13 形状改成 `[2,256,999]`，得到 **86** 个预期失败并以 1 退出。
- **硬门**：最终 `ready:false` 树上 build **153 页**；transcript 双跑同 SHA-256 `056f49ecfeacc896eb4d8eaa1996e6a2708c157fe15b47da59ade2ab7199d5b5`，**3 steps、0 flags**；Step 3 readability **0**；英文章节与中文 Step 3 三宽 mobile 均 **no layout breaks**；ML `deep-check 51` **ok（3 steps）**；`zh-check` **all clear**；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml51-step3-audit/s3-zh-390-direct-p1.png`、`s3-zh-390-direct-p4.png`、`s3-zh-390-direct-p7.png` 和 `s3-deep-zh-390.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过，呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实 checkpoint／模型／kernel／GPU、辅助技术和全站回归未运行。协调 finding 新增／关闭 **0／0**。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 3 | 12 | 程序先把六个装数字的盒子准备好，再读保存的值。 | 24 | 0 | 0 | 0 |
| Step 2→3 | 12 | 第 2 步选好方法，第 3 步由同一个方法准备六个空槽和初始 scale。 | 24 | 0 | 0 | 0 |

## 2026-12-22 Step 2：config 给 linear 和 MoE 选方法（待协调固定复审）

- **范围**：接续已推的 Step 1，只交付 Step 2 与 Step 1→2 接缝，不改其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。Step 1 的字节账和已推作者材料保持不变。
- **机制与来源**：`w4afp8.py:77-105` 让 `from_config` 从 `quant_method="w4afp8"` 的两个子串得到两个 true 标记，并把普通 `LinearBase` 路由到 `Fp8LinearMethod`、`FusedMoE` 路由到 `W4AFp8MoEMethod`。`fp8.py:741-788` 支撑动态 linear activation；`w4afp8.py:257-289` 支撑标准 MoE 路径的静态 checkpoint scale。固定实现为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`。图和 deep 均限定标准 MoE 路径，不把静态 scale 推广到 DeepEP low-latency。
- **舞台与接缝**：五相依次展示输入、config 字段、linear 路由、MoE 路由和 `create_weights` 交棒。手机与 reduced-motion 保留 `from_config → W4AFp8Config`、两个 true 标记的名字推导、两个 prefix、两种方法及标准路径范围。无 weight block、group size 或 ignored 字段挤入这张路由图；其他分支在 deep 标为未展开。
- **独立复核**：general reviewer 首轮 **NO-GO：9/12、20/24**，指出标准路径范围、额外 config 字段、手机缺名字推导和中文桌面 previous 缺证据四项。修复后第二轮为 **12/12、23/24**，只剩 deep 符号表的 raw Markdown pipe；修掉并加探针后，同一 reviewer 终审 **Step 2 与 Step 1→2 均 scoped GO：12/12、24/24，内容洞／最终显示洞／中间显示洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml51-step2-audit/report-s2.json` 为 **14 entries、62 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct／previous、五相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.390625／10.760416666666666 CSS px**，controls 最大底边 **842.796875 < 844**。Step 1 回归 `.bot/out/ml51-step1-audit/report-s1.json` 为 **10 entries、42 stage states＋8 deep states、`failures=[]`**。`.bot/out/ml51-step2-negative/report-s2.json` 把 linear 的可见方法改成 MoE 方法，得到 **52** 个预期失败并以 1 退出。
- **硬门**：最终 `ready:false` 树上 build **153 页**；transcript 双跑同 SHA-256 `aa33c8da0095a54dddba0b1225f83748e296e8fca05aa7150b6d528ee35874c1`，**2 steps、0 flags**；Step 2 readability **0**；英文章节与中文 Step 2 三宽 mobile 均 **no layout breaks**；ML `deep-check 51` **ok（2 steps）**；`zh-check` **all clear**；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml51-step2-audit/s2-zh-390-direct-p1.png`、`s2-zh-390-direct-p3.png`、`s2-zh-390-direct-p4.png` 和 `s2-deep-zh-390.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过，呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实模型／checkpoint／kernel／GPU、辅助技术和全站回归未运行。协调 finding 新增／关闭 **0／0**。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 2 | 12 | 设置让普通计算层在运行时算缩放数，让标准 expert 路径读模型里存好的缩放数。 | 24 | 0 | 0 | 0 |
| Step 1→2 | 12 | 先看到打包槽的目标，再看 config 把 MoE 层交给会分配这些槽的方法。 | 24 | 0 | 0 | 0 |

## 2026-12-22 Step 1：直接分配 W4 槽，不做 BF16 转换（待协调固定复审）

- **范围**：扩展规划到 Chapter 51，只交付 Step 1 与全书接线；章保持 `ready:false`。不改其他章、其他书或 `.bot/memory/`。通用 PTQ 仍归第 1 本 Ch. 22；Ch. 10 Steps 1、6 只作比例和打包规则回指。
- **机制与来源**：构造 E=2、H=256、I=128、TP=1、EP=1。`unquant.py:1379-1438` 给逻辑 BF16 形状，`w4afp8.py:132-169` 给直接分配的 int8 打包形状，`cutlass_w4a8_moe.py:77-85,109-125` 证明每字节装两个 INT4 编码。两笔独立合计为 `262,144 + 131,072 = 393,216 B = 384 KiB` 和 `65,536 + 32,768 = 98,304 B = 96 KiB`，少 `294,912 B = 288 KiB = 75%`。固定实现为 `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`。
- **舞台**：五相依次展示参照、等待分配 w13、分配 w13、分配 w2 并得到打包合计、计算少用部分，最后交给 config 路由。手机和 reduced-motion 都保留 `NO BF16 CONVERSION`、两条记录、独立合计、少用部分和六步地图。没有 192 KiB 混合账，也没有 BF16→W4 运行时转换箭头。
- **独立 reviewer**：pstack 角色因配置模型不存在未运行。general reviewer 首轮 **NO-GO：7/12、17/24**，指出混合账像运行时转换、首现已分配、图例无对象、手机缺范围、中文未翻译和 config 出处七项问题。逐项修复后，同一 reviewer 终审 **scoped GO：12/12、24/24，内容洞／最终显示洞／中间显示洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml51-step1-audit/report-s1.json` 为 **10 entries、42 stage states（含 2 reduced）＋8 deep states、`failures=[]`**，M1／S0／F0／X0／H1。最低桌面／手机字 **10.390625／10.760416666666666 CSS px**，controls 最大底边 **842.796875 < 844**。`.bot/out/ml51-step1-negative/report-s1.json` 把可见 w13 负载改成 65,999 B，得到 **34** 个预期失败并以 1 退出。
- **硬门**：最终 `ready:false` 树上 build **152 页**；transcript 双跑同 SHA-256 `bcf96ec5b2f1e2e3d9f459de4cf0e187b1cd5eb61bf67c05a65339360a2d93b9`，**1 step、0 flags**；Step 1 readability **0**；英文章节与中文 Step 1 三宽 mobile 均 **no layout breaks**；`deep-check 51` **ok（1 step）**；`zh-check` **all clear**；两个课程链接均 HTTP 200；`git diff --check` 通过。临时 ready 和 transcript 索引行均已恢复。
- **证据边界**：代表图 `.bot/out/ml51-step1-audit/s1-en-1440-direct-p4.png`、`.bot/out/ml51-step1-audit/s1-zh-390-direct-p4.png` 和 `.bot/out/ml51-step1-audit/s1-deep-zh-390.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过，呈现结论来自实际 DOM、相位和几何探针。真实儿童冷读、真实模型／checkpoint／kernel／GPU、辅助技术和全站回归未运行。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。协调 finding 新增／关闭 **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| 1 | 12 | 两个权重槽直接分好，合起来只占大参照的四分之一。 | 24 | 0 | 0 | 0 |
