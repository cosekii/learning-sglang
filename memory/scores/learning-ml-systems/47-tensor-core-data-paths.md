# 第 47 章评分卡

## 2026-12-20 ML-250：Ch.46 Step 5 → Ch.47 Step 4 的 128 B swizzle 与错读后果（待协调固定复审）

- **范围**：只修 Ch.46 Step 5 → Ch.47 Step 4 的 descriptor 接缝与错读反例，不改其他步、其他章、其他书或 ML-251／P2。章保持 `ready:false`，临时 ready 与 transcript 索引行均已恢复。协调 finding 新增／关闭 **0／0**，ML-250 留待固定复审。
- **机制与来源**：固定 `chapter_layout_generations/index.md` 要求 TMA 与 WGMMA 的两份 descriptor 描述同一物理排布。第 1 行逻辑 3 号块按 `3 XOR 1=2` 存入 2 号槽；无 swizzle 错读 3 号槽，拿到逻辑 2 号块的 5，所以 `Dwrong=2×5+4=14`。匹配的 128 B descriptor 读 2 号槽，取回 B0=3，所以 `D0=2×3+4=10`，仍写入 register。数值来自 `src/ml-sys/numbers.ts`，错读例明确标为构造例。
- **舞台与接缝**：Step 4 从五相扩为六相，依次展示 B tile、descriptor、下一组、错误模式、匹配读取和正确结果。末相与 reduced-motion 同时保留 WRONG／MATCH、XOR 规则、两个槽号和 14／10。手机改为两条全宽对照行，保留同样的输入、操作和输出。Ch.46 Step 5 审计延伸到 Ch.47 Step 4，双语接缝各一条，均 `failures=[]`。
- **独立复核**：general reviewer 首轮 **NO-GO**，指出双语 deep 把不同高度的手机面板误称为同样大小；删除该表述后，同一 reviewer 终审 **scoped GO：12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。R1：「读槽的方式错了，就会拿到 5 而不是 3，所以答案变成 14 而不是 10。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml250-step4-final-r2/report-s4.json` 为 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；最低桌面／手机字 **10.2124／10 CSS px**，手机 controls 最大底边 **831.1875 < 844**。`.bot/out/ml250-ch46-seam/report-s5.json` 为 **13 entries、46 stage（含 2 reduced）＋2 seam＋8 deep states、failures=[]**。负控把 `sdo=64` 改成 65，得到 **136** 条预期失败并退出 1。
- **硬门**：最终 `ready:false` 树上 build **145 页**；transcript 双跑同 SHA-256 `1e162e117701f5e2685f6293e32da172bf3b792b18573ddd3daf3fac8f5960c8`、6 steps、0 flags；Step 4 readability **0**；deep-check **ok（6 steps）**；zh-check **all clear**；英文章节与中文 Step 4 三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。最初两次 transcript 默认打到 4321 的其他 server，未采用；改传本树 4995 URL 后通过。
- **证据边界与剩余**：代表图 `.bot/out/ml250-step4-final-r2/s4-zh-390-direct-final.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 descriptor 编码／指令／kernel／GPU、辅助技术和全站回归未运行。下一 P1 为 **ML-251**，ML-263 保持 P2 次序。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| Ch.47 Step 4（含 Ch.46 Step 5 接缝） | 12 | 读槽的方式错了，就会拿到 5 而不是 3，所以答案变成 14 而不是 10。 | 24 | 0 | 0 |

## 2026-12-18 ML-202 Step 6：scale-factor 路径与三代对照（待协调固定复审）

- **范围**：只新增 Step 6 及 Step 5→6 接缝，不重写 Steps 1–5。六步机制链已闭合，但本章继续保持 `ready:false`，待协调固定复审；本段不冒充全章通过。新增／关闭协调 finding **0／0**。
- **机制与来源**：固定 `chapter_layout_generations/index.md` 的「Scale Factors for Block-Scaled MMA」与「Comparing the Three Data Paths」。TMA 把 A、B、SFA、SFB 搬到 SMEM 后停下，A、B 直接进入 MMA，SFA、SFB 再经 `tcgen05.cp` 到 TMEM。构造例从每个 K 块各取一个元素，以 `SFA0=0.5`、`SFB0=2` 算出 `1×6+4=10`；完整矩阵点积、`scale_vec` 打包与性能不展开。
- **六相与接缝**：依次展示按块乘数定义、GMEM 输入、TMA 到 SMEM、`tcgen05.cp` 到 TMEM、MMA 结果和三代对照。Step 5 的按块乘数问题由本步回答。末相与 reduced-motion 保留完整路径和 `D0=10`，手机保留同一记录和数值。
- **独立 reviewer**：general reviewer 终审 **scoped GO：R1–R6＝12/12、原十二项＝24/24、内容洞 0、最终显示洞 0**，must-fix 0。R1：「主要数值直接进入乘加指令，按块乘数多复制一次到 TMEM，再算出 10。」真实儿童冷读未运行。
- **定向审计**：作者 `.bot/out/ml202-step6-audit-final/report-s6.json` 与 reviewer `.bot/out/ml202-step6-independent/report-s6.json` 的 SHA-256 同为 `ab5d2e959d2f5ed0b05e9aa83816688724e4938337613e2bc890270ccf5bdf8a`，各 **13 entries、68 stage states（含 2 reduced）＋8 deep states、`failures=[]`**，M=1／S=0／F=0／X=0。最低桌面／手机字 **10.2124／10 CSS px**，controls 最大底边 **831.1875 < 844**。负控把 SFA 期望从 0.5 改为 0.6，得到 **68** 个断言失败并退出 1。
- **硬门**：最终 build **141 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `d184bc546430559fc240a8ce3ec3b5219dc95f5e06ac8f9e7f6cd3c1a635e361`、6 steps、0 flags；Step 6 readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；全章英文及 Step 6 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml202-step6-audit-final/s6-zh-390-direct-final.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。ML-202 的作者范围已覆盖，finding 保持开放等协调固定复审。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 6（含 Step 5→6 接缝） | 12 | 主要数值直接进入乘加指令，按块乘数多复制一次到 TMEM，再算出 10。 | 24 | 0 | 0 |

Steps 1–5 不在本单元重新评分；既有协调 verdict 保留。

## 2026-12-18 协调固定复审 · ML-202 Step 5

固定 `6b4b59b00a53e5e361ccab72d6ae0a38dcc21922`。Step 5 与 Step 4→5 接缝各 **12/12、24/24、0 内容洞、0 最终显示洞 scoped GO**，**ML-202 的 Steps 1–5 已审范围通过，finding 保持开放，只余 Step 6**；本章保持 `ready:false`，不扩其他步、后续提交或全章。

- 协调逐项核对两条 async 路径：`tcgen05.mma` 完成才让 `D0=2×3+4=10` 在 TMEM 可读并允许 `tcgen05.ld` 开始；`tcgen05.wait::ld` 完成后，输出才读取目的地 register。台上写出 `2 waits = 1 for MMA + 1 for the register load`，没有新增时间或性能声明。Step 4 的问题由 Step 5 的两道等待门回答。
- Step 5 独立审计 **13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**；Step 4 接缝回归同计数零失败。覆盖英中桌面、英中三宽手机、direct／previous、五相、reduced motion、双语抽屉、ARIA 和当前对象 accent。最低桌面／手机字 **11.0000097／10 CSS px**，controls 最大底边 **831.1875 < 844**。
- 固定 build **141 页**；transcript 两次同 SHA-256 `6578b005cf8bc2fa19132c7c7d04a51808dbc1e70fa4ba1ecd874d4a03c598bb`、5 steps、0 flags；Step 5 readability **0 mechanical problems**，deep-check **ok（5 steps）**，zh-check **all clear**，全章英文及 Step 5 中文三宽 mobile 均 **no layout breaks**。
- 协调已目检英中桌面／手机、中间相、终相和双语抽屉代表图；代表图 `state/coord-1218-2200-review/ml47-step5-audit/s5-zh-390-direct-final.png`。R1：「先等矩阵算完，再等结果装进小存储，输出才能读 10。」
- 独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。新增／关闭 finding **0／0**；ML-202 仅余 Step 6。

| 范围 | 易读 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 | verdict |
|---|---:|---:|---:|---:|---|
| Step 5 与 Step 4→5 接缝 | 12 | 24 | 0 | 0 | scoped GO |

## 2026-12-18 协调固定复审 · ML-202 Step 4

固定 `712761ce86ad9249128a2ffebbd2591ee01316fe`。Step 4 与 Step 3→4 接缝 **12/12、24/24、0 内容洞、0 最终显示洞 scoped GO**，ML-202 仅余 Steps 5–6，本章保持 `ready:false`，不扩其他步、后续提交或全章。

- 协调复核 descriptor 64 位字段、16 字节地址单位、K-major `ldo=1`、每八行的 `sdo=64`、`8×128 B=1,024 B`、`next=0x0400`，以及 A/C register、B shared memory、`D0=10` 的输出归属。Step 3 的问题与 Step 4 的回答相接。
- 作者与协调审计均为 **13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**；最低桌面字 **10.68 CSS px**，手机 controls 最大底边 **820.96875 < 844**。代表图 `state/coord-1218-2050-review/ml47-step4-audits4-zh-390-direct-final.png`。
- 固定 build **141 页**；目标 readability、deep-check、英中三宽 mobile 和中文层门全过，transcript 两次同 SHA。
- 后续 k2 `6b4b59b00a53e5e361ccab72d6ae0a38dcc21922` 只算 ML-202 Step 5 未审材料，不继承本 verdict；Step 6 仍待写。独立子评审因 API key 未授权未运行；真实儿童冷读和真实 CUDA／GPU／benchmark 验证未运行。

## 2026-12-18 ML-202 Step 5：Blackwell TMEM 结果与两次完成等待（待协调固定复审）

- **范围**：只新增 Step 5 及 Step 4→5 接缝，不重写 Steps 1–3 的既有机制。本章保持 `ready: false`，scale-factor 路径与三代对照仍留到后续 Step 6，不把 ML-202 记为完成。
- **机制与来源**：固定 `chapter_layout_generations/index.md` 的「Accumulators in TMEM」支持两条 async 路径和两次等待。`tcgen05.mma` 完成后，D0 才在 TMEM 准备好并允许 `tcgen05.ld` 开始；装入也是 async，`tcgen05.wait::ld` 完成后，输出才能读取目的地 register。舞台用同一构造记录算出 `D0=2×3+4=10`，并写出 `2 waits = 1 for MMA + 1 for the register load`，没有时间或性能声明。
- **五相与接缝**：依次展示两次等待的地图、MMA 运行、D0 在 TMEM 准备好、register 装入中、输出等待完成后读取 D0。末相保留 `MMA → TMEM → 装入 → 输出` 完整链。Step 4 收尾改问 Blackwell 何时能读 TMEM 中的 D0，Step 5 用两道门回答。scale factor 只用「按块乘数」留作后续规划问题，没有前向链接。
- **独立 reviewer**：general reviewer 终审 **scoped GO**：Step 5 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，must-fix 0。R1：「计算机要先算完，再把答案装完，输出才能读它。」reviewer 首轮漏相未采用，未改代码的重跑通过。真实儿童冷读未运行。
- **回归与动画证据**：Step 5 为 **13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**，M=1／S=0／F=0／X=0；Step 4 同计数通过。reviewer 独立重跑 `.bot/out/ml202-step5-reviewer/retry/report-s5.json` 同计数零失败。最低桌面字分别为 **11.0000097／10.68375 CSS px**，手机字均 **10 CSS px**，controls 最大底边 **831.1875 < 844**。探针覆盖英中桌面、英中三宽手机、direct／previous、双语抽屉、逐相顺序、ARIA 和当前对象 accent。负控把等待次数期望改为 3，得到 **57** 个断言失败并退出 1。
- **硬门**：build **141 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `6578b005cf8bc2fa19132c7c7d04a51808dbc1e70fa4ba1ecd874d4a03c598bb`、5 steps、0 flags；Step 5 readability **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；全章英文及 Step 5 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml202-step5-audit/s5-zh-390-direct-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。ML-202 保持开放，剩余 scale-factor 路径与三代对照留到后续步。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 5 | 12 | 计算机要先算完，再把答案装完，输出才能读它。 | 24 | 0 | 0 |

Step 4 只重跑接缝回归，不在本单元重新评分；Steps 1–3 既有内容不变。

## 2026-12-18 ML-202 Step 4：Hopper descriptor 与 register 结果（待协调固定复审）

- **范围**：只新增 Step 4 及 Step 3→4 接缝，不重写 Steps 1–3 的既有机制。本章保持 `ready: false`，不连接未实现的 Blackwell completion slide，也不把 ML-202 的剩余 Steps 5–6 记为完成。
- **机制与来源**：固定 `chapter_layout_generations/index.md` 支持 64 位 matrix descriptor、16 字节地址单位、K-major 的 `ldo=1`、按八行前进的 `sdo` 和 register 累计结果。构造例算出 `8×128 B=1,024 B`、`sdo=64`、`next=0x0400`。RS 路径保留 A/C 在 register、B 在 SMEM，`D0=2×3+4=10` 仍交给 register 的输出处理。
- **五相与接缝**：依次展示 B 的地址问题、descriptor 字段、下一组地址推导、WGMMA 输入和 register 结果。K-major、start、ldo、sdo、base offset 和 swizzle 都在舞台上有白话说明，手机保留 `descriptor@register`。Step 3 改问 WGMMA 怎样找到 B，Step 4 回答同一问题。
- **独立冷审整改**：general reviewer 首轮给 NO-GO，指出新词未解释、手机漏 descriptor 的位置和高亮不一致；次轮给 NO-GO，指出 stale transcript 和两条桌面文字出卡。逐项修复后，同一 reviewer 终审 **scoped GO**：Step 4 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。finding 保持开放，真实儿童冷读未运行。
- **回归与动画证据**：Step 4 为 **13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**，M=1／S=0／F=0／X=0；Step 3 为 **13 entries、46 stage states＋8 deep states、failures=[]**。最低桌面字分别 **10.68375／10.521875 CSS px**，手机字均 **10 CSS px**，controls 最大底边 **831.1875 < 844**。探针覆盖英中桌面、英中三宽手机、direct／previous、双语抽屉、descriptor 卡片 containment 和当前对象 accent。负控把 `sdo=64` 的期望改为 65，得到 **114** 个断言失败，证明检查可检出。
- **硬门**：build **140 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `86db38d38d392ce927725eb89eb65ecdea97dcc427f18c0ecb015315a3aff6ef`、4 steps、0 flags；readability **0 mechanical problems**；draft-aware deep-check **ok（4 steps）**；zh-check **all clear**；全章英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml202-step4-audit/s4-zh-390-direct-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／descriptor 编码／kernel／模型／GPU、辅助技术和全站回归未运行。ML-202 的剩余 Blackwell completion 与 scale-factor 路径留到后续步。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 4 | 12 | 矩阵指令照着一张寻址说明，到共享存储里找到 B，算出的 10 仍留在原来的小存储里。 | 24 | 0 | 0 |

Steps 1–3 只重跑接缝回归，不在本单元重新评分；既有内容不变。

## 2026-12-16 ML-206 Step 1：同一组数值沿三条数据路径移动（待协调固定复审）

- **范围**：只返工 Step 1。固定构造记录 `A0=2`、`B0=3`、`C0=4`，每一代都算 `D0=2×3+4=10`。Ampere 从 register 读取输入并写回 D0；Hopper 的 B0 来自 SMEM、A0 可来自 register 或 SMEM、C0/D0 留在 register；Blackwell 的 A0/B0 来自 SMEM、C0/D0 放在 TMEM，再由 `tcgen05.ld` 把 D0 装入 register。ML-207／208 不在本单元处理，本章保持 `ready:false`。
- **机制与来源**：固定 `chapter_layout_generations/index.md` 支持三条存储路径和 `tcgen05.ld` 输出路径。2、3、4、10 是构造教学值，不是实测指令结果。输入记录逐相从来源移入指令行，D0 随后出现；Blackwell 的 D0 再改变到 register。手机末相和 reduced-motion 保留三个可见 `D0=10→registers`，并先显示 Blackwell 的 `D0=10→TMEM`。
- **冷审整改**：general reviewer 初审 NO-GO，指出手机末相只在 metadata 保留输出位置，终端因果链缺少可见文字。补出持久输出标签和逐相可见计数断言后，同一 reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。finding 保持开放，真实儿童冷读未运行。
- **回归与动画证据**：Step 1 为 **10 entries、74 stage states（含 2 reduced）＋8 deep states、failures=[]**，M=1／S=0／F=0／X=0；Steps 2／3 分别 **57＋8、46＋8 stage＋deep states，failures=[]**。Step 1 最低桌面字 **10.999989 CSS px**、手机字 **10.416667 CSS px**，controls 最大底边 **831.1875 < 844**。负控检出故意的 `128→129` preview 数量变化。
- **硬门**：build **137 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `f8008d749fa75cf2d52384bbd7800860f25423e08aa756b6f44cb9f460e64a99`、3 steps、0 flags；readability **0 mechanical problems**；draft-aware deep-check **ok（3 steps）**；zh-check **all clear**；全章英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml206-audit/s1-zh-390-direct-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。下一合格 P1 为 ML-207。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 同样的 2、3、4 都算出 10，但三代 GPU 读写这些数时经过的存储不同。 | 24 | 0 | 0 |

Steps 2／3 只重跑回归，不在本单元重新评分；既有内容不变。

## 2026-12-16 ML-202 Step 3：A/B fragment 与 ldmatrix（待协调固定复审）

- **范围**：新增实际 Step 3，补上原 deep 已承诺但不存在的 lane 5 A/B fragment 与 `ldmatrix.x1`。本章保持 `ready: false`，不连接未实现的 Hopper descriptor slide；ML-206／207／208 不在本单元重做。
- **机制与来源**：按固定 `chapter_layout_generations/index.md`，例型限定为 `mma.sync.m16n8k16`、row-major A、column-major B 和 fp16／bf16 输入。A 的八个坐标为 `(1,2) (1,3) (9,2) (9,3) (1,10) (1,11) (9,10) (9,11)`；B 的四个坐标为 `(2,1) (3,1) (10,1) (11,1)`。`ldmatrix.x1` 只搬一个 `8 × 8` tile，lane 5 指出第 5 行起始位置，却接收第 1 行第 2、3 列。
- **冷审整改**：general reviewer 初审 NO-GO，指出精度与 SMEM→register 路径缺失、中文未翻译、图例与手机高亮缺失；随后指出 base address 白话和手机 swatch 与 LoopProgress 碰撞。逐项修复后，同一 reviewer 终审 **GO**：Step 3 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。finding 保持开放，真实儿童冷读未运行。
- **回归与动画证据**：Steps 1／2／3 分别 **42＋8、57＋8、46＋8 stage＋deep states，failures=[]**。Step 3 为 **M=1／S=0／F=0／X=0**，最低桌面字 **10.521875 CSS px**、手机字 **10 CSS px**，controls 最大底边 **831.1875 < 844**。探针逐相核对 A/B 记录、地址与接收结果、实际 accent、图例、双语抽屉、direct／previous 和 reduced motion。
- **硬门**：build **137 页**；临时 ready 生成后恢复 `ready:false` 和 README roster，transcript 连跑同 SHA-256 `9237063b87396e562b57b41ba6360bc2c2b5544915c40e06877cdb9fc7114aab`、3 steps、0 flags；readability **0 mechanical problems**；draft-aware deep-check **ok（3 steps）**；zh-check **all clear**；全章英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml202-audit/s3-zh-390-direct-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。下一合格 P1 为 ML-206。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | 第 5 个计算单元有 8 个 A 值和 4 个 B 值；它指出第 5 行起点，却收到第 1 行第 2、3 列。 | 24 | 0 | 0 |

Steps 1／2 只重跑回归，不在本单元重新评分；既有内容不变。

## 2026-12-19 协调固定复审：`440cd1df69`，ML-202 Step 6

- 固定 `440cd1df69838e9f29a425608fdb447631913b0a`，只审 **Step 6 与 Step 5→6 接缝**；Steps 1–5 沿用此前已审通过范围，不重打分。不扩更晚 `41d3cb48c5`、其他章或全章，Ch.47 保持 `ready:false`。
- **Step 6 与 Step 5→6 接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** Steps 1–6 的指定范围现已全部通过，故 **ML-202 关闭**。
- 固定 build **141 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；transcript 两次同 SHA-256 `d184bc546430559fc240a8ce3ec3b5219dc95f5e06ac8f9e7f6cd3c1a635e361`。
- 最终审计 **13 entries、68 stage states（含 2 reduced）、8 deep states，failures=[]**；census **M1／S0／F0／X0**；最低桌面字 **10.212408088235295 CSS px**、手机字 **10 CSS px**，最大手机 controls bottom **831.1875 < 844 CSS px**。中文手机与英文桌面终相已目检。
- 主线程按 pinned 来源核对：A/B 为 GMEM→TMA→SMEM→MMA，SFA/SFB 为 SMEM→`tcgen05.cp`→TMEM；三代对照一致。构造算术只表示一个标量贡献，不冒充完整矩阵点积、指令或硬件 benchmark。
- 本轮 **新增 finding 0／关闭 1（ML-202）**；下一 ID 仍 **Omni-200、ML-243、Voxt-269**。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读和真实指令／kernel／模型／GPU／session 验证未运行。证据 `state/coord-1219-0230-review/fixed-review.md`、`ml47-step6-final-audit/`、`ml47-pinned-layout-generations.md`。
