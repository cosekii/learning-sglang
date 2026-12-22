# ML Systems 51 · A W4AFp8 layer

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
