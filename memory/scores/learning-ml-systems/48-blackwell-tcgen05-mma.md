# 第 48 章评分卡

## 2026-12-16 ML-208 Step 1：两段 K 更新同一个 TMEM 输出格（待协调固定复审）

- **范围**：新增 Ch.48 outlined roster 与草稿第 1 步，固定 `128 × 16` 输出 tile 和两段 K=16 构造算例。`accum=0` 把旧值 999 覆盖为 32，`accum=1` 再加 192，最终为 224。章保持 `ready:false`。
- **来源**：`chapter_tensor_cores/index.md@3a24144defa6da03d4ab8a1dfcf513b18007d15f` 的开场 K 分片机制；NVIDIA PTX ISA 8.7（CUDA 12.8.0）的 `enable-input-d` 名称。数值是构造教学例，不是实测结果。
- **冷审整改**：general reviewer 初审 NO-GO，指出提前读取措辞、K 范围、shape 与元素记号、block 账、手机定义、账户提前揭示和图例问题。删除无关 block-grid，补出 K 范围、手机白话、逐生产者揭示和 `current` 图例，并明确本步只记算术后，同一 reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。finding 保持开放，真实儿童冷读未运行。
- **回归矩阵**：Step 1 为 **10 entries、42 stage states（含 2 reduced）＋8 deep states、failures=[]**，M=1／S=0／F=0／X=0。覆盖英中桌面、英中 360／390／430、direct、reduced motion 和双语抽屉。最低桌面字 **10.80625 CSS px**、手机字 **10.760416666666666 CSS px**，controls 最大底边 **840.75 < 844**。
- **硬门**：build **138 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `584e533d8f86f69ca1b83f42573db9d898938f21cb48a438b85bbc0e005d7f88`、1 step、0 flags；readability **0 mechanical problems**；draft-aware deep-check **ok（1 step）**；zh-check **all clear**；本章英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。R1：「第一段的 16 对相乘再相加得到 32，替换 999；第二段得到 192，32 加 192 就是 224。」真实儿童冷读未运行。
- **证据边界**：代表图 `.bot/out/ml48-audit/s1-zh-390-direct-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 第一段的 16 对相乘再相加得到 32，替换 999；第二段得到 192，32 加 192 就是 224。 | 24 | 0 | 0 |
