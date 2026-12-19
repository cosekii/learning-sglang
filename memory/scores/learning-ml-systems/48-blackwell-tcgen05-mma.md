# 第 48 章评分卡

## 2026-12-19 协调固定复审：`2042bff648`，ML-208 Step 4

- 固定 `2042bff648fa13e4761d5126a8474ca9f0eae857`，只审 **Step 4 与 Step 3→4 接缝**；不扩更晚 `13663b240e`、其他步或全章，Ch.48 保持 `ready:false`。
- **Step 4 与 Step 3→4 接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** **ML-208 的已审 Steps 2–4 范围通过，finding 保持开放**，只跟踪其余未闭合范围。本轮新增／关闭 finding **0／0**。
- 固定 build **143 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；transcript 两次同 SHA-256 `f705fe0364f75b374f9e3c12600aaa17bcc26ff07d8fcab7e147c5732cf1bb59`。
- 干净 Step 4 审计 **13 entries、68 stage states（含 2 reduced）、8 deep entries，failures=[]**；census **M1／S0／F0／X0**；最低桌面／手机字 **10.80625／10.088571 CSS px**，手机 controls 最大底边 **815.65625 < 844 CSS px**。中文 390 px 终相与 deep 代表图已目检。
- 已记录的 Step 3 接缝结果为 **13 entries、57 stage states、8 deep entries、failures=[]**；本轮未找到可重读的 `report-s3.json`，不声称重读该 artifact，也不使用含旧计数失败或显示失败的其他审计版本替代。
- 主线程按 pinned PTX 来源核对 block-scaled 输入路径、SFA 按 M 分片、完整 SFB 与四类 lane 区复制；构造记录未运行真实指令／kernel／模型／GPU。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读、辅助技术和全站回归未运行。证据 `state/coord-1219-1940-review/fixed-review.md`、`k2-audit-v2/report-s4.json`。

## 2026-12-19 ML-208 Step 4：block-scaled 的两级复制（待协调固定复审）

- **范围**：只新增 Step 4 与 Step 3→4 接缝，不改 Ch.47、其他章或已审 Steps 1–2。章保持 `ready:false`。本步覆盖 block-scaled 输入路径、SFA 按 M 分片、完整 SFB 组播，以及每个 CTA 内四类 lane 区的 `.warpx4` 复制；ML-208 的作者规划范围已覆盖，finding 保持开放等协调固定复审，新增／关闭协调 finding **0／0**。
- **机制与来源**：固定 `chapter_tensor_cores/index.md` 的「Block-Scaled MMA」和「Handing Data Between `tcgen05` Instructions」。在 `cta_group::2、M=256、N=16` 中，偶数 CTA 使用 SFA 0–127 行，奇数 CTA 使用 128–255 行；两边都保留完整 SFB 0–15 列。每个本地 SMEM 持有 8／16 个 B 列，pair MMA 使用完整 B=16。A、B 走 GMEM → TMA → SMEM → MMA；SFA、SFB 多走 `tcgen05.cp` 到 TMEM。每个 CTA 的本地 SFA 和完整 SFB 都复制到 0–31、32–63、64–95、96–127 四个 lane 区。复制按序完成后 MMA 才读取，未虚构具体完成指令。构造记录未运行指令、kernel、模型或 GPU。
- **独立 reviewer**：初审内容 **12/12、24/24、0＋0 洞**，但审计包 **NO-GO**：只比较 metadata，漏掉可见奇数 SFA 行范围写错的情况。为实际 A/B、SFA／SFB 输入和 TMEM 记录加逐 CTA 标识与逐相文字断言，并修正模板字符串的空白转义后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终 DOM 显示洞 0**，must-fix 0。R1：「两组线程各自保存本组 A 行的乘数和全部 B 列的乘数，再把这两组乘数在自己的内存里复制四份。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml208-step4-audit-r7/report-s4.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M=1／S=0／F=0／X=0。Step 3 接缝 `.bot/out/ml208-step4-seam-r2/report-s3.json` 为 **13 entries、57 stage states＋8 deep states、failures=[]**。最低桌面／手机字 **10.80625／10.08857 CSS px**，controls 最大底边 **815.65625 < 844**。可见文字负控只改奇数 SFA 期望值，metadata 保持正确，得到 **103** 个预期失败并以 1 退出；失败全部落在可见奇数 SFA 输入或 TMEM 断言。
- **硬门**：最终 build **143 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `f705fe0364f75b374f9e3c12600aaa17bcc26ff07d8fcab7e147c5732cf1bb59`、4 steps、0 flags；Step 4 readability **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；全章英文及 Step 4 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml208-step4-audit-r7/s4-zh-390-direct-final.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4327** dev server，轮末关闭。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4（含 Step 3→4 接缝） | 12 | 两组线程各自保存本组 A 行的乘数和全部 B 列的乘数，再把这两组乘数在自己的内存里复制四份。 | 24 | 0 | 0 |

## 2026-12-18 ML-208 Step 3：四种 CTA-group 映射（待协调固定复审）

- **范围**：只新增 Step 3 与 Step 2→3 接缝，不改 Ch.47、其他章或已审 Steps 1–2。章保持 `ready:false`。本步覆盖 `cta_group::1/2` 与 TLane／TCol 映射；block-scaled 输入路径留给下一规划步，ML-208 保持开放，新增／关闭协调 finding **0／0**。
- **机制与来源**：固定 `chapter_tensor_cores/index.md` 的「How `cta_group` Sets the Operation Scope」及 dense-A Layout B 图。图上的 `C/D` 标明来源 C 与 Step 2 的 D 是同一累计结果。C[50,11] 依次映射到当前／50／11、当前／98／11、偶数／50／11、偶数／114／3；额外的 M=256 检查把 C[130,11] 映射到奇数／2／11。四把尺共用 0–127 lane 刻度，所有结果由 `src/ml-sys/numbers.ts` 推导。坐标是构造算例，未运行指令、kernel、模型或 GPU。
- **独立 reviewer**：初审 **NO-GO**，指出 D→C 身份、`//`／`%`／`local` 未解释、手机 M=64 缺当前 CTA、reduced-motion 手机 M=256 缺 128 分组规则，以及 deep 的图上描述不符。逐项修复并加强探针后，复审只剩英文 deep 一条重复段落；删除后终审 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。R1：「一个指令可以用一组或两组线程，每种布局把同一个结果格放到不同的行和列。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml208-step3-audit-final3/report-s3.json` 为 **13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**，M=1／S=0／F=0／X=0。覆盖 direct／previous、英中桌面与三宽手机、reduced motion、双语抽屉、逐相记录、共享尺坐标、C/D 身份、白话算式、手机归属和终态因果链。最低桌面／手机字 **10.80625／10.7604 CSS px**，controls 最大底边 **840.75 < 844**。负控把 M=64 期望 lane 改为 99，得到 **57** 个预期失败并以 1 退出。
- **硬门**：最终 build **142 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `8847c1e67ccc67272cb7e8f85b4930fd904183a79152ee7b5dcd702544c71288`、3 steps、0 flags；Step 3 readability **0 mechanical problems**；deep-check **ok（3 steps）**；zh-check **all clear**；全章英文及 Step 3 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml208-step3-audit-final3/s3-zh-390-direct-final.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4342** dev server，轮末关闭。block-scaled 仍未实现，留作下一单元。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 3（含 Step 2→3 接缝） | 12 | 一个指令可以用一组或两组线程，每种布局把同一个结果格放到不同的行和列。 | 24 | 0 | 0 |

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
