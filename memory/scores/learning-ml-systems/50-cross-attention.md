# 第 50 章评分卡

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
