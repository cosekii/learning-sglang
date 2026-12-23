# ML Systems 54 · Unsloth quantizes only some layers

## 2026-12-23 Step 1：动态 BNB 的显存与三个新增跳过层（待协调固定复审）

- **范围**：起点 HEAD＝`670bbac5a0`，工作树干净。direction 没有新的 k2 指派；最新回归只有 `(exit 127)`，没有可定位布局行。接续已推 Ch.53 Step 6，只交付 Ch.54 Step 1 与 Ch.53→54 草稿接缝、生成 transcript、定向审计和本报告，不改其他章、其他书或 `.bot/memory/`。两章最终保持 `ready:false`，临时 ready 和 transcript 索引均恢复零 diff。类型「新书」，未处理 P2；协调 finding 新增／关闭 **0／0**。
- **机制与来源**：同一 Phi-4-mini 的文章报告值为 7.27、2.86、3.17 GB。动态 BNB 比 BNB 多 `3.17−2.86=0.31 GB`，比未量化少 `7.27−3.17=4.10 GB`，约 56%。动态配置在第 53 章四个跳过名称外增加 `model.layers.1.mlp`、`model.layers.3.mlp`、`model.layers.30.mlp`，共七项；新增 MLP 保持普通精度，其他 linear 层继续 BNB。来源为 `Awesome/sglang/quantization/unsloth.md:50-89`、`unsloth/Phi-4-mini-instruct-unsloth-bnb-4bit@592a72d622b2cfa275bf38b17fc4d2e5e83aa504` 和 SGLang `09cd93015a...` 的 `bitsandbytes.py:156-184`。文章没有逐层拆解 0.31 GB，未运行模型、checkpoint、kernel 或 GPU。
- **独立复核**：general reviewer 首轮 Step 1 为 **10/12、20/24**，接缝为 **12/12、19/24**，指出精确百分比、未实现的下一步、手机身份与 linear 范围、路线图术语和 ready 接缝问题。改为 56.40%、显式 deferred、完整手机记录与白话路线图，并恢复最终 `ready:false` 后，同一 reviewer 终审 **Step 1 与 Ch.53→54 均 scoped GO：12/12、24/24，内容洞／最终显示洞／中间显示洞均 0，must-fix 0**。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml54-step1-audit/report-s1.json` 为 **13 entries、90 stage states（含 2 reduced）＋8 deep states、`failures=[]`，M1／S0／F0／X0／H1**。覆盖英中桌面、英中 360／390／430 px、direct、实际 Ch.53→54 入口、全部 8 相、reduced-motion 和双语四宽抽屉。最低桌面／手机字 **10.005787／10.760081 CSS px**，controls 最大底边 **842.796875 < 844**。审计逐视口验算柱宽、七个跳过名称、linear 范围、deferred 交棒和机制变化。`.bot/out/ml54-step1-negative/report-s1.json` 得到 **215** 条预期失败，覆盖蓝底蓝字、未来值泄漏、错误数值／柱宽、缺失名称、术语回退、错误路线图和 reduced-motion loops。
- **硬门**：最终 `ready:false` 树上 build **161 页**；transcript **1 step、0 flags**，双跑同 SHA-256 `59895439f29917ecbd79ab4dc09aeba196b8afea70a76593508be7c82955c1d3`；Step 1 readability **0**；英文章节与中文 Step 1 三宽 mobile、`deep-check 54`、`zh-check` 和 `git diff --check` 全过。
- **证据边界与剩余**：代表图 `.bot/out/ml54-step1-audit/s1-direct-en-1440-p7.png`、`s1-direct-zh-390-p7.png`、`s1-previous-zh-390-p7.png` 和 `s1-deep-zh-390.png` 已生成；当前模型和 reviewer 不支持图像输入，PNG 目检未运行，呈现结论来自实际 DOM、相位与几何探针。真实儿童冷读、真实模型／checkpoint／kernel／GPU、辅助技术和全站回归未运行。下一单元按规划接 `gate_up` 的 shard offset；本步明确标为尚未实现的第 2 步，不把计划写成已交付。
- **复看**：`http://localhost:5127/learning-sglang/ml-sys/ch/54-unsloth-dynamic-loading/?step=1`；检查使用本树 5127 dev server，轮末关闭。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 1 | 12 | 动态版让另外三个 MLP 保留普通精度；它的显存比 BNB 多一点，比未量化少很多。 | 24 | 0 | 0 | 0 |
| Ch.53→54 | 12 | 第 53 章讲完四个跳过名称；第 54 章草稿沿用它们，再加三个 MLP prefix。 | 24 | 0 | 0 | 0 |
