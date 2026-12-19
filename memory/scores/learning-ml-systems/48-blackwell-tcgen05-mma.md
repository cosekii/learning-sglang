# 第 48 章评分卡

## 2026-12-19 协调固定复审：`41d3cb48c5`，ML-208 Step 2

- 固定 `41d3cb48c5cb2bedbc365a793ea69bb12f785537`，只审 **Step 2 与 Step 1→2 接缝**；不扩 Ch.47、其他步、后续提交或全章，Ch.48 保持 `ready:false`。
- **Step 2 与 Step 1→2 接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** 本轮新增／关闭 finding **0／0**；ML-208 保持开放，`cta_group`、TLane／TCol 映射与 block-scaled 具体覆盖仍未实现。
- 固定 build **141 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；transcript 两次同 SHA-256 `5c9ef4f6f7b314c2d2cfc4bae00d73023ebdc9225ab10751cc385ff6ec9a5555`。
- audit v2 取代初版 phase-timeout harness 失败：**13 entries、68 stage states（含 2 reduced）、8 deep states，failures=[]**；census **M1／S0／F0／X0**；最低桌面字 **10.80625 CSS px**、手机字 **10.760416666666666 CSS px**，最大手机 controls bottom **840.75 < 844 CSS px**。direct、previous、双语抽屉及中文手机代表图已目检。
- 主线程按 pinned 来源与 NVIDIA PTX ISA 8.7／CUDA 12.8.0 核对 `tcgen05.commit`、mbarrier 跟踪、消费者等待、`tcgen05.fence::after_thread_sync`、`tcgen05.ld` 和 `tcgen05.wait::ld` 的完成链；构造 `D=224` 不冒充硬件实测。
- 独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实指令／kernel／模型／GPU 验证未运行。证据 `state/coord-1219-0340-review/fixed-review.md`、`ml48-step2-audit-v2report-s2.json`。

## 2026-12-18 ML-208 Step 2：一个发起者与完成等待（待协调固定复审）

- **范围**：只新增 Step 2 及 Step 1→2 接缝，不改 Ch.47 或其他章。ML-172、ML-183～185、ML-197、ML-199～207 已有作者覆盖，ML-208 是最老仍有未实现机制的 P1。章继续保持 `ready:false`，`cta_group` 留给后续步，不把本段扩成全章通过。
- **机制与来源**：固定 `chapter_tensor_cores/index.md` 的「How `tcgen05.mma` Executes」和「The Accumulator in TMEM」。一个当选线程发起整个 tile，同一线程用 `tcgen05.commit` 让 mbarrier 跟踪先前异步操作；硬件完成后 D=224 在 TMEM 并发出信号。消费者完成 mbarrier 等待并执行 `tcgen05.fence::after_thread_sync`，再经 `tcgen05.ld` 和 `tcgen05.wait::ld`，输出才能读取 register 中的 224。具体 mbarrier 等待指令、布局和性能不展开。
- **六相与接缝**：依次展示发起、commit、完成信号、等待与 fence、register 装入、输出。Step 1 的问题由本步回答。末相和 reduced-motion 保留完整顺序；手机保留当选线程白话和 mbarrier 的完成跟踪作用。
- **独立 reviewer**：general reviewer 初审 **NO-GO**，指出手机漏掉 elected-thread 白话和末相漏掉 mbarrier 作用。补齐两处手机文本与探针断言后，同一 reviewer 终审 **scoped GO：R1–R6＝12/12、原十二项＝24/24、内容洞 0、最终显示洞 0**，must-fix 0。R1：「一个当选的计算单元让 GPU 算整块，GPU 算完、数值装好后，输出才读到 224。」真实儿童冷读未运行。
- **定向审计**：作者 `.bot/out/ml208-step2-audit-final2/report-s2.json` 与 reviewer `.bot/out/ml208-step2-independent-final/report-s2.json` 的 SHA-256 同为 `e2473d9ac80baaa88ae91993d21f24fa8b2d56667a7289a8515ee151bf73a74e`，各 **13 entries、68 stage states（含 2 reduced）＋8 deep states、`failures=[]`**，M=1／S=0／F=0／X=0。Step 1 回归为 **10 entries、42 stage states、`failures=[]`**。最低桌面／手机字 **10.80625／10.7604 CSS px**，controls 最大底边 **840.75 < 844**。负控把发起线程数期望改为 2，得到 **68** 个断言失败并退出 1。
- **硬门**：最终 build **141 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `5c9ef4f6f7b314c2d2cfc4bae00d73023ebdc9225ab10751cc385ff6ec9a5555`、2 steps、0 flags；Step 2 readability **0 mechanical problems**；deep-check **ok（2 steps）**；zh-check **all clear**；全章英文及 Step 2 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml208-step2-audit-final2/s2-zh-390-direct-final.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。ML-208 保持开放，后续 `cta_group` 与 block-scaled 具体覆盖仍未实现。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 2（含 Step 1→2 接缝） | 12 | 一个当选的计算单元让 GPU 算整块，GPU 算完、数值装好后，输出才读到 224。 | 24 | 0 | 0 |

Step 1 只重跑回归，不在本单元重新评分。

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
