# ML Systems 53 · Run a BitsAndBytes checkpoint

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
