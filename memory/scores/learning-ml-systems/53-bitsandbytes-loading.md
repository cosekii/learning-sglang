# ML Systems 53 · Run a BitsAndBytes checkpoint

## 2026-12-23 Step 4：元数据与两个选中权重的还原（待协调固定复审）

- **范围**：起点 HEAD＝`c9adc83e6c`，工作树干净。direction 没有新的 k2 指派；最新回归只有 `(exit 127)`。接续已推 Step 3，只交付 Step 4 与 Step 3→4 接缝，不改其他章、其他书或 `.bot/memory/`。Ch.53 保持 `ready:false`，临时 ready 和 transcript 索引均恢复零 diff。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：同一构造的单分片 8 × 8 BF16 `down_proj` 保留 `[32,1]` uint8 槽。`QuantState.from_dict` 只读五条序列化元数据，`model.load_weights` 再把 `.weight` 装入第 3 步的空 `qweight`，随后才挂 `qweight.bnb_quant_state`。反量化由 `nested_quant_map[127]=0`、`nested_absmax=1`、`nested_offset=2` 还原共用乘数 2，再把 NF4 码 0 和 15 分别还原成 `−1×2=−2`、`+1×2=+2`。只展示 64 个码中的两个；字段是反序列化构造输入，不是量化器输出或真实 checkpoint 数值。来源固定 SGLang `09cd93015a...` 的 `loader.py:2972-3014,3121-3125,3178` 和 BitsAndBytes `4bca84499a...` 的 `functional.py:349-401,607-655,885-901,1116-1137`。未运行模型、checkpoint、量化器、kernel 或 GPU。
- **独立复核**：general reviewer 首轮 Step 4 **11/12、19/24，scoped NO-GO**，指出 `from_dict` 输入、缺失的打包权重生产者、Step 3 层身份和首轮术语；接缝为 **11/12、20/24**。第二轮 Step 4 为 **12/12、23/24**，只剩序列化输入仍被误写成已解包；接缝已达到 **12/12、24/24，0 洞**。修正后，同一 reviewer 终审 **Step 4 与 Step 3→4 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml53-step4-audit/report-s4.json` 为 **13 entries、101 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct／previous、全部 9 相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。Steps 1／2／3 回归分别 **42／68／68 stage states、`failures=[]`**。`.bot/out/ml53-step4-negative/report-s4.json` 得到 **575** 条预期失败，覆盖 pending 泄漏、蓝底蓝字、缺失 `model.load_weights`、错误元数据与还原结果、路线图、交棒和 reduced-motion loops。
- **硬门**：最终 `ready:false` 树上 build **159 页**；transcript 双跑同 SHA-256 `da119e0662976c00f40958cfeed37ef8a8736935a436434ff27d8e3676d11c8b`，**4 steps、0 flags**；Step 4 readability **0**；英文章节与中文 Step 4 三宽 mobile、`deep-check 53`、`zh-check` 和 `git diff --check` 全过。
- **证据边界与剩余**：代表图 `.bot/out/ml53-step4-audit/s4-direct-en-1440-p8.png`、`s4-direct-zh-390-p8.png`、`s4-previous-zh-390-p8.png` 和 `s4-deep-zh-390.png` 已生成；当前模型和 reviewer 不支持图像输入，PNG 目检未运行，呈现结论来自实际 DOM、相位和几何探针。真实儿童冷读、真实模型／checkpoint／量化器／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 5 的 shard offset 与 4-bit matmul。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/53-bitsandbytes-loading/?step=4`；检查使用本树 5126 dev server，轮末关闭。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 4 | 12 | 小注先让打包权重找到位置，再用查值表算出共用乘数 2，最后把两个 NF4 码变成 −2 和 +2。 | 24 | 0 | 0 | 0 |
| Step 3→4 | 12 | 第 3 步留下空槽，第 4 步先装进打包权重，再用附带的说明还原两个数。 | 24 | 0 | 0 | 0 |

## 2026-12-23 Step 3：BF16 的 uint8 空槽大小（待协调固定复审）

- **范围**：起点 HEAD＝`aaa38b47ba`，工作树干净，接续已推 Step 2。本单元只交付 Ch.53 Step 3 与 Step 2→3 接缝，不改其他章、其他书或 `.bot/memory/`。Ch.53 保持 `ready:false`，临时 ready 和 transcript 索引均恢复零 diff。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：构造的 8 × 8 BF16 层使用 `quant_ratio=16÷8=2`、`total_size=8×8=64`；`64 % 2 = 0`，所以分配 `[64÷2,1]=[32,1]` 个空 uint8 格，共 32 字节。`pack_factor=quant_ratio=2`，`qweight` 注册为 `layer.weight`，此时已分配但未初始化，没有装入 checkpoint 数值。小形状明确标为教学构造，不是 Phi-4-mini 的尺寸。来源为固定 `bitsandbytes.py:183-189,226-251,263-270`、`layers/linear.py:245-279` 与 checkpoint 的 `torch_dtype="bfloat16"`。未运行模型、checkpoint、kernel 或 GPU。
- **独立复核**：general reviewer 首轮 Step 3 与接缝均 **10/12、20/24，scoped NO-GO**，指出分配术语、中文未译、手机缺 `64÷2=32` 和 deep 图外声明。第二轮均 **11/12、22/24**，只剩手机缺比例白话。逐项修复后，同一 reviewer 终审 **Step 3 与 Step 2→3 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml53-step3-audit/report-s3.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct／previous、全部 6 相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。Step 1／2 回归分别 **42／68 stage states、`failures=[]`**。`.bot/out/ml53-step3-negative/report-s3.json` 得到 **340** 条预期失败，覆盖 pending 泄漏、蓝底蓝字、错误槽大小、缺失除法与比例白话、注册、交棒、路线图和 reduced-motion loops。
- **硬门**：最终 `ready:false` 树上 build **159 页**；transcript 双跑同 SHA-256 `5f19e7073e02daba149d10b190e083b6d6d93e9f24c331db60290c94a3dacb37`，**3 steps、0 flags**；Step 3 readability **0**；英文章节与中文 Step 3 三宽 mobile、`deep-check 53`、`zh-check` 和 `git diff --check` 全过。
- **证据边界与剩余**：代表图 `.bot/out/ml53-step3-audit/s3-direct-en-1440-p5.png`、`s3-direct-zh-390-p5.png`、`s3-previous-zh-390-p5.png` 和 `s3-deep-zh-390.png` 已生成；当前模型和 reviewer 不支持图像输入，PNG 目检未运行，呈现结论来自实际 DOM、相位和几何探针。真实儿童冷读、真实模型／checkpoint／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 4 的量化元数据与数值还原。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/53-bitsandbytes-loading/?step=3`；检查使用本树 5126 dev server，轮末关闭。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 3 | 12 | 程序数出 64 个权重位置，除以 2，先留出 32 个空的一字节格，保存的数值还没到。 | 24 | 0 | 0 | 0 |
| Step 2→3 | 12 | 第 2 步选好 4-bit 路，第 3 步造出这条路需要的空槽，里面还没有保存的权重。 | 24 | 0 | 0 | 0 |

## 2026-12-23 Step 2：配置选择 BNB 与 4-bit 分配分支（待协调固定复审）

- **范围**：起点 HEAD＝`f40696ec0a`，工作树干净，接续已推 Step 1。本单元只交付 Ch.53 Step 2 与 Step 1→2 接缝，不改其他章、其他书或 `.bot/memory/`。Ch.53 保持 `ready:false`，临时 ready 和 transcript 索引均恢复零 diff。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：固定 checkpoint 声明 `quant_method="bitsandbytes"`、`load_in_4bit=true`、`load_in_8bit=false`，启动例不设置 `--quantization`。注册表先选择 `BitsAndBytesConfig`，`from_config` 保留两个加载标记；普通、未跳过的 `LinearBase` 再由 `get_quant_method` 得到 `BitsAndBytesLinearMethod`。下一步 `create_weights` 检查 `load_in_8bit`，false 走 4-bit `else` 空槽分支。本步没有分配槽或加载数值，也不声称端到端加载成功。来源为固定 HF `config.json:32-50` 与 SGLang `09cd93015a...` 的 `model_config.py:2544-2564,2590-2593`、`layers/quantization/__init__.py:67-83,172-199`、`bitsandbytes.py:108-167,205-270`、`layers/linear.py:245-279`。
- **独立复核**：general reviewer 首轮 Step 2 与接缝均 **12/12、21/24，scoped NO-GO**，指出 Next 误写 BF16 打包、Step 1 路线图仍把 Step 2 标为待做、手机丢失 3–6 待做状态、reduced-motion 仍显示 loops。逐项修正并补审计后，同一 reviewer 终审 **Step 2 与 Step 1→2 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml53-step2-audit/report-s2.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct／previous、全部 6 相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。`.bot/out/ml53-step1-regression/report-s1.json` 为 **10 entries、42 stage states＋8 deep states、`failures=[]`**。`.bot/out/ml53-step2-negative/report-s2.json` 得到 **141** 条预期失败，覆盖 pending 泄漏、蓝底蓝字、错误方法、缺失交棒、路线图状态、手机摘要和 reduced-motion loops。
- **硬门**：最终 `ready:false` 树上 build **158 页**；transcript 双跑同 SHA-256 `d4e423d475363cd1e1ac891a7106b36bdf5227a227a9ad41c380b3cedc974083`，**2 steps、0 flags**；Step 2 readability **0**；英文章节与中文 Step 2 三宽 mobile、`deep-check 53`、`zh-check` 和 `git diff --check` 全过。
- **证据边界与剩余**：代表图 `.bot/out/ml53-step2-audit/s2-direct-en-1440-p5.png`、`s2-direct-zh-390-p5.png`、`s2-previous-zh-390-p5.png` 和 `s2-deep-zh-390.png` 已生成；当前模型和 reviewer 不支持图像输入，PNG 目检未运行，呈现结论来自实际 DOM、相位和几何探针。真实儿童冷读、真实模型／checkpoint／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 3 的 `params_dtype` 与 uint8 空槽大小。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/53-bitsandbytes-loading/?step=2`；检查使用本树 5126 dev server，轮末关闭。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 2 | 12 | 保存的配置选择 BNB；8-bit 关闭，下一步就为权重准备空的 4-bit 槽。 | 24 | 0 | 0 | 0 |
| Step 1→2 | 12 | 4-bit checkpoint 少占显存，它的配置先选择 BNB，再准备空的 4-bit 权重槽。 | 24 | 0 | 0 | 0 |

## 2026-12-23 Step 1：同尺比较两种 checkpoint 的显存（待协调固定复审）

- **范围**：起点 HEAD＝`7d4572c317`，工作树干净，Ch.52 Step 6 已接受。按 SOUL 扩展下一部分 `prequantizedModels`，规划 Ch.53 的 BNB 加载与 Ch.54 的 Unsloth 动态加载；本单元只交付 Ch.53 Step 1 与 Ch.52→53 接缝，不改其他章、其他书或 `.bot/memory/`。两章保持 `ready:false`，Ch.53 的临时 ready 和 transcript 索引均恢复零 diff。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：文章报告 `Phi-4-mini-instruct` 的 GPU 显存为 7.27 GB，`Phi-4-mini-instruct-bnb-4bit` 为 2.86 GB。两根柱共用 0–8 GB 尺，桌面宽度分别为 454.375 和 178.75 SVG 单位，手机为 181.75 和 71.5；减少量为 4.41 GB，占原值约 61%。这些是运行时显存，不是 checkpoint 文件大小或本地实测。图上给出两个完整模型名，限定 4 bit 只覆盖 BNB 量化的 linear 权重；`lm_head` 和其他跳过模块保持未量化。来源为 `Awesome/sglang/quantization/unsloth.md:67-89`、固定 SGLang `bitsandbytes.py:39-174,192-263` 和 `unsloth/Phi-4-mini-instruct-bnb-4bit@cece1fd36f04ff79f55ec861f206ca4e16acea6e` 的配置。未运行模型、checkpoint、kernel 或 GPU。
- **独立复核**：general reviewer 首轮 Step 1 为 **11/12、20/24，内容洞 3、最终显示洞 5、中间显示洞 2**，指出模型名缺失、4-bit 范围过宽、橙色误写、交棒重复、末相删除尺说明和中文措辞等问题；接缝首轮即 **12/12、24/24，0 洞**。补齐模型身份、混合精度范围、单一交棒、持续尺说明、颜色与中英文表述后，同一 reviewer 终审 **Step 1 与 Ch.52→53 均 scoped GO：12/12、24/24，三类洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml53-step1-audit/report-s1.json` 为 **10 entries、42 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、全部 5 相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。审计逐视口验算柱宽、模型名、混合精度范围、单一交棒和持续尺说明。`.bot/out/ml53-step1-negative/report-s1.json` 得到 **82** 条预期失败，覆盖蓝底蓝字、错误节省值、缺失 `lm_head`、重复交棒、删尺说明和错误柱宽。
- **硬门**：最终 `ready:false` 树上 build **158 页**；transcript 双跑均为 **1 step、0 flags**，SHA-256 同为 `099c93ebec19251efcf431c577114de73839d8889fb6292db41bc392b267a8cf`；Step 1 readability **0**；英文章节与中文 Step 1 三宽 mobile 均通过；`deep-check 53` 通过；`zh-check` 通过；`git diff --check` 通过。
- **证据边界与剩余**：代表图 `.bot/out/ml53-step1-audit/s1-direct-en-1440-p4.png`、`s1-direct-zh-390-p4.png` 和 `s1-deep-zh-390.png` 已生成；当前模型不支持图像输入，PNG 目检未运行，呈现结论来自实际 DOM、相位、颜色和几何探针。真实儿童冷读、真实模型／checkpoint／kernel／GPU、辅助技术和全站回归未运行。下一提交接 Step 2 的 BitsAndBytes 配置选择。
- **复看**：`http://localhost:5126/learning-sglang/ml-sys/ch/53-bitsandbytes-loading/?step=1`；检查使用本树 5126 dev server，轮末关闭。复看前运行 `./node_modules/.bin/astro dev --background --port 5126`。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 1 | 12 | BNB 4-bit 模型用 2.86 GB，比未量化的 7.27 GB 少 4.41 GB，约少 61%。 | 24 | 0 | 0 | 0 |
| Ch.52→53 | 12 | 第 52 章已把结果送回原 token；第 53 章另起预量化加载，先看能省多少显存。 | 24 | 0 | 0 | 0 |
