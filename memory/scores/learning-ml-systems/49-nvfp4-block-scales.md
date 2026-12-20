# 第 49 章评分卡

## 协调固定复审（2026-12-20 07:10）：Step 6 与 Step 5→6 scoped GO

- 固定 k2 `56db77b934dd1b1709db96996711fdced3982100`；只审 Step 6 与 Step 5→6 接缝，各 **12/12、24/24、0 内容洞、0 最终显示洞 scoped GO**。章保持 `ready:false`，不扩其他步、后续 Ch.50 `2eb4a7b131` 或全章；ML-208 的 Step 6 范围通过，其余项不关闭。
- 独立 build **144 页**、目标 readability/deep/zh/英中 360、390、430 px 全过；transcript 双跑同 SHA `faf479714c8edec32f450c54db129ced28770f1f22f22b7aecec4e80e8dda795`（6 steps、0 flags）。Step 6 与接缝审计各 **13 entries、79 stage states（含 2 reduced）＋8 deep states、failures=[]**；step6 的 reduced seam 唯一失败已更正为真实 seam 探针后归零，中英文代表图已目检。
- 四个副本 `(0,2,2)`、`(32,2,2)`、`(64,2,2)`、`(96,2,2)` 与 MMA 消费者保留；R1 能复述「同一个字节抄到四个区域，其他位置不变」。独立 cold/source 复核因 API key 未授权未运行，真实儿童冷读和真实 kernel／模型／GPU 验证未运行。证据 `state/coord-1220-0510-review/k2step6-audit/`、`k2step6-seam-audit/`、`k2step6-zh-shots/`。

## 协调固定复审（2026-12-20 07:10）：Step 5 与 Step 4→5 scoped GO

- 固定 k2 `e6f15e2b3aea8eb95e61a4b231bd3faa43a4761a`（后续作者 `353ea188e5779bcfed729c08c8e5c1eb3946b3a4`）；只审 Step 5 与 Step 4→5 接缝，各 **12/12、24/24、0 内容洞、0 最终显示洞 scoped GO**。章保持 `ready:false`，不扩其他步、更晚 `2eb4a7b131` 或全章；ML-208 其余项不关闭。
- 独立 build **144 页**、目标 readability/deep/zh/英中 360、390、430 px 全过；transcript 双跑同 SHA `f382bc3e391d4149499f6b55d8e885aa6021f34fbf84756260e7ff40c2f60bb5`（5 steps、0 flags）。最终审计 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，中英文代表图已目检。
- 同一 `cta_group0`、16 个 `sf_vec` 与四个地址／局部 offset 对齐；Step 4 的来源选择到 Step 5 的字节坐标到 Step 6 的四个 TMEM 副本保持同一对象链。
- 独立 cold/source 复核因 API key 未授权未运行，不记教程失败；真实儿童冷读、真实 kernel／模型／GPU／session 验证未运行。证据 `state/coord-1220-0510-review/k2-audit/`、`k2-zh-shots/`、`decisions.tsv`。

## 2026-12-19 Step 6：`.warpx4` 的四个 TMEM 副本（待协调固定复审）

- **范围**：只新增 Step 6 与 Step 5→6 接缝，章保持 `ready:false`。Step 5 的收尾和双语 Next 改为指向已写出的 Step 6；Steps 1–4 不重做，其他章和其他书不改。
- **机制与来源**：固定 `Awesome/kernels/data_layout.md:289-322` 和 MLC 同节。`SFA[64,2]` 从 local lane 0、TCol 2、byte 2、offset 10 B 出发，`.warpx4` 把同一 base tile 组播到四个 32-lane partition。逐相计算 `TLane=local_lane+32p`，得到 `(0,2,2)`、`(32,2,2)`、`(64,2,2)`、`(96,2,2)`；TCol、byte 和局部 offset 不变。`R[4:32@TLane]` 记录四个物理副本，不增加逻辑乘数。SFB 和性能不展开。
- **舞台与接缝**：七相依次显示来源、MMA 消费者和 `.warpx4` 规则、四个副本及最终复制账。末相与 reduced-motion 保留来源、四个地址、`R[4:32@TLane]`、一个逻辑字节到四个副本、MMA 消费者，以及第 5 步不同来源格与第 6 步同一来源副本的对照。手机也保留 MMA 消费者和完整地址。
- **独立 reviewer**：pstack-reviewer 配置模型不存在。general reviewer 首轮 NO-GO，指出手机缺 MMA 消费者、deep 把消费者归错相位、Awesome 引用从 292 而非 289 开始；逐项修复并加断言后，同一 reviewer 终审 **scoped GO：Step 6 与 Step 5→6 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。R1：「同一个字节被抄到四个区域，行号依次是 0、32、64、96，其他位置不变。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml49-step6-final4/report-s6.json` 为 **13 entries、79 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；Step 5 接缝 `.bot/out/ml49-step6-seam-s5-final4/report-s5.json` 为 **13 entries、68 states＋8 deep states、failures=[]**。最低桌面／手机字 **10.80625／10.08333 CSS px**，controls 最大底边 **837.734375 < 844**。负控 `.bot/out/ml49-step6-negative-final/report-s6.json` 把可见 `(32,2,2)` 改成 `(32,2,3)`，得到 **59** 个预期失败并以 1 退出，8 个 deep entries 均完成。
- **硬门**：最终 build **144 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `faf479714c8edec32f450c54db129ced28770f1f22f22b7aecec4e80e8dda795`、6 steps、0 flags；Step 6 readability **0**；deep-check **ok（6 steps）**；zh-check **all clear**；英文章节与中文 Step 6 的三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml49-step6-final4/s6-zh-390-direct-p6.png`。作者与 reviewer 均不能读取 PNG，不声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4342** dev server，轮末关闭。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。下一单元按 direction 取最老合格 ML 项。协调 finding 新增／关闭 **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 6（含 Step 5→6 接缝） | 12 | 同一个字节被抄到四个区域，行号依次是 0、32、64、96，其他位置不变。 | 24 | 0 | 0 |

## 2026-12-19 Step 5 复审修正：phase-0 措辞与 draft 收尾（待协调固定复审）

- **范围**：只修 Step 5 的两处读者问题。phase 0 改为「第 4 步已把这个逻辑字节装箱；现在找它的位置」，captionZh 补「在 local lane 0 内」；末相和双语 deep 的 Next 不再指向未写的 Step 6 或使用未定义的 TMEM／partition，而是在 offset 10 B 结束本稿。章保持 `ready:false`。
- **独立 reviewer**：**scoped GO**，修正范围易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，must-fix 0。真实儿童冷读和 PNG 目检未运行。
- **证据**：`.bot/out/ml49-step5-wording-fix-audit-r2/report-s5.json` 为 **13 entries、68 states（含 2 reduced）＋8 deep states、failures=[]**；审计断言覆盖新 phase-0 文案、中文 local-lane 范围、draft 收尾和不存在的 Step 6。transcript 连跑同 SHA-256 `f382bc3e391d4149499f6b55d8e885aa6021f34fbf84756260e7ff40c2f60bb5`；最终 build **144 页**，readability、deep-check、zh-check、英文章节与中文 Step 5 的三宽 mobile 均通过。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 5（复审修正） | 12 | 第 4 步已经装好这个字节；现在找到它在 lane 0 内的位置，本稿到 offset 10 B 结束。 | 24 | 0 | 0 |

## 2026-12-19 Step 5：SFA[64,2] 的 byte offset 10（待协调固定复审）

- **范围**：只新增 Step 5 与 Step 4→5 接缝，章保持 `ready:false`，生成 transcript 的临时 ready 和 roster 行均已恢复。沿用第 4 步的 base tile，定位一个逻辑 SFA 字节，再对照四行的不同 TCol 格；`.warpx4` 复制留给 Step 6。
- **机制与来源**：固定 `Awesome/kernels/data_layout.md:276-292` 和 MLC 同节。`SFA[64,2]` 计算 `local_lane=64%32=0`、`Mgroup=TCol=64//32=2`、`byte=sfk=2`，所以 `byte_offset=2×4+2=10 B`。`SFA[0,2]`、`SFA[32,2]`、`SFA[64,2]`、`SFA[96,2]` 的 offset 为 `2,6,10,14 B`，是不同 TCol 格而不是副本。
- **舞台与接缝**：六相依次显示目标、lane／TCol 坐标、byte 选择、offset 公式、四行对照和完整终相。末相与 reduced-motion 都保留四个 TCol 网格、四个 offset 和 `SFA[64,2] → lane 0 → TCol 2 → byte 2 → 10 B`。第 4 步已把第 64 行的四个字节放进 TCol 2，本步从中选出 sfk=2 的一字节；收尾问它怎样到达四个 TMEM partition。
- **独立 reviewer**：首轮 NO-GO，只指出临时 `ready:true`／roster 和旧动作文案证据两项；恢复 draft 状态并用最终源码重跑后，同一 reviewer 终审 **scoped GO：Step 5 与 Step 4→5 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml49-step5-audit-final2/report-s5.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；Step 4 接缝 `.bot/out/ml49-step5-seam-s4-r1/report-s4.json` 为 **13 entries、79 states＋8 deep states、failures=[]**。最低桌面／手机字 **10.80625／10.08333 CSS px**，controls 最大底边 **837.734375 < 844**。最终负控 `.bot/out/ml49-step5-negative-final/report-s5.json` 把可见 offset 10 改为 11，得到 **72** 个预期失败并以 1 退出。
- **硬门**：最终 build **144 页**；transcript 连跑同 SHA-256 `2ba73e1a13424e6a16fb9a9650379ed916ad561e963f03f5a7f21c8e4cb3c4b0`、5 steps、0 flags；Step 5 readability **0**；deep-check **ok（5 steps）**；zh-check **all clear**；英文章节与中文 Step 5 的三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml49-step5-audit-final2/s5-zh-390-direct-p5.png`。作者与 reviewer 均不能读取 PNG，不声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。下一提交接 Step 6 的 `.warpx4` 四个 partition 副本。协调 finding 新增／关闭 **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 5（含 Step 4→5 接缝） | 12 | 前两列占 8 B，再数到 TCol 2 的第 2 字节，所以 SFA[64,2] 在 lane 0 的 offset 10 B。 | 24 | 0 | 0 |

## 2026-12-20 协调固定复审：`893e21244e`，Step 4 与 Step 3→4 接缝

- 固定 `893e21244e784ae514c531ec735ca93fa5dcd26e`，只审 **Step 4 与 Step 3→4 接缝**；不扩其他步、后续提交或全章，Ch.49 保持 `ready:false`。
- **Step 4 与接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** 本轮新增／关闭 finding **0／0**。
- 固定 build **144 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；Ch.49 transcript 两次同 SHA-256 `d88a952dab5001291c1887384a31c26f5ca720db3eca040ec8b5158c5006e6ff`。
- 协调审计 **13 stage entries、79 stage states（含 2 reduced）、8 deep entries，failures=[]**；census **M1／S0／F0／X0**，最低桌面／手机字 **10.80625／10.08333 CSS px**。direct／previous 入口、中文 390 px、phase 7、reduced-motion 与 drawer 代表图已目检。
- 固定公开来源 `Awesome/kernels/data_layout.md:248-276`（pin `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`）与 MLC 同节（pin `3a24144defa6da03d4ab8a1dfcf513b18007d15f`）：`lane=m%32`、`Mgroup=m//32=TCol`，`m=0,32,64,96` 分布到 lanes `0…31`，SFA 与 base tile 均为 **512 B**。`byte_offset`、SFB、`.warpx4` 和性能不在本步范围。真实 kernel／模型／GPU 验证未运行。
- 独立 source／cold 子复核因 API key 未授权未运行；真实儿童冷读未运行。证据 `state/coord-1220-0103-review/`。

## 2026-12-19 Step 4：128 行 SFA 装进 32-lane base tile（待协调固定复审）

- **范围**：只新增 Step 4 与 Step 3→4 接缝，章保持 `ready:false`。新存储例与 D=100 算术分开，覆盖 `128×4=512 B`、`.32x128b` 的 512 B base tile 和四组行的 TCol 去向。
- **机制与来源**：固定 `Awesome/kernels/data_layout.md:248-276` 和 MLC 同节。每行四个一字节乘数，所以 SFA 为 `128×4×1 B=512 B`；base shape 为 `32×(128 bit÷8)=512 B`。图上用已知 lane 和白话「行组」演 `lane=m%32`、`行组=m//32=TCol`，来源名 `local_lane/Mgroup` 在 deep 对照。`byte_offset`、SFB、`.warpx4` 复制和性能不展开。
- **舞台与接缝**：七相依次显示两笔字节账、m=0、32、64、96 的代表行入格和完整合计。末相与 reduced-motion 保留四组范围、四条 `32 rows → lanes 0…31` 或桌面等价记录、四个 TCol 去向和 `32 lanes×4 TCol×4 B=512 B`。蓝色只标当前对象。
- **独立 reviewer**：首轮 NO-GO，指出手机可被读成 32 行全进 lane 0，以及 `base tile/local lane/Mgroup` 同步新词过多。改为 lane＋白话「行组」并恢复手机分布记录后，同一 reviewer 终审 **scoped GO：Step 4 与接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml49-step4-audit-final4/report-s4.json` 为 **13 entries、79 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0。最低桌面／手机字 **10.80625／10.08333 CSS px**，controls 最大底边 **837.734375 < 844**。Step 3 审计 `.bot/out/ml49-step4-seam-s3-r2/report-s3.json` 为 **13 entries、68 states＋8 deep states、failures=[]**。刷新负控 `.bot/out/ml49-step4-negative-final/report-s4.json` 只改可见 TCol 2→3，完整 79 states，得到 **35** 个预期失败并以 1 退出。
- **硬门**：最终 build **144 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `d88a952dab5001291c1887384a31c26f5ca720db3eca040ec8b5158c5006e6ff`、4 steps、0 flags；Step 4 readability **0**；deep-check **ok（4 steps）**；zh-check **all clear**；英中三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml49-step4-audit-final4/s4-zh-390-direct-p6.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。下一提交接 Step 5 的 `SFA[64,2]` 与 offset 10。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4（含 Step 3→4 接缝） | 12 | 512 B 的乘数分进 32 个行位置，四组 32 行分别装进每个位置的四个 4 B 列格。 | 24 | 0 | 0 |

## 2026-12-19 协调固定复审：`13663b240e`，Step 3 与 Step 2→3 接缝

- 固定 `13663b240eb57228ca0f5ed82feda87b88232e8c`，只审 **Step 3 与 Step 2→3 接缝**；不扩其他步或全章，Ch.49 保持 `ready:false`。
- **Step 3 与接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** 本轮新增／关闭 finding **0／0**；ML-208 属 Ch.48，不在本步 verdict 内。
- 固定 build **144 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；transcript 两次同 SHA-256 `f4b8644be30c23375c280f8d338158ab939fc024a3fa10d74865dc4800da9dc6`。
- 权威审计 **13 stage entries、68 stage states（含 2 reduced）、8 deep entries，failures=[]**；census **M1／S0／F0／X0**；最低桌面／手机字 **10.80625／10.08333 CSS px**，手机 controls 最大底边 **837.734375 < 844 CSS px**。direct／previous 入口覆盖接缝，中文 390 px 代表图已目检。零状态的 `k2-audit/report-s3.json` 未采用。
- 主线程核对构造算例 `D=4+16+32+32+16=100`，最终 caption 与 ARIA 一致；未运行真实指令／kernel／模型／GPU。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读、辅助技术和全站回归未运行。证据 `state/coord-1219-2200-review/fixed-review.md`、`k2-audit-final/report-s3.json`。

## 2026-12-19 Step 3：四组贡献累计到 D=100（待协调固定复审）

- **范围**：只新增 Step 3 与 Step 2→3 接缝，章保持 `ready:false`。同一个输出格从 C=4 开始，逐组加入 16、32、32、16，当前合计为 20、52、84、100。
- **机制与来源**：固定 `Awesome/kernels/data_layout.md:238-246` 及 MLC 同节的 `D=C+A_real×B_real`。四组贡献合计 96，最终 `D=4+96=100`。数值是构造的精确实数算例，0→3 只是教学顺序，不声明硬件调度或累计精度。
- **舞台与接缝**：六相依次显示起点、四组缩放与贡献、最终求和。末相和 reduced-motion 都保留 `4→20→52→84→100`、四张完整分组卡、`D=C+P0+P1+P2+P3` 和 `D=4+96=100`。蓝色只表示当前对象；本稿在 D=100 结束，没有指向不存在步骤的问题。
- **独立 reviewer**：pstack-reviewer 配置模型不存在；general reviewer 初审发现未来 Step 4 空链接、reduced-motion 缺少中间合计、末相蓝色含义变化和负控只改期望。后续又发现隐藏子文本与模板转义两个审计洞。逐项修复后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml49-step3-audit-r6/report-s3.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；Step 2 接缝 `.bot/out/ml49-step3-seam-r3/report-s2.json` 为 **13 entries、57 stage states＋8 deep states、failures=[]**。最低桌面／手机字 **10.80625／10.08333 CSS px**，controls 最大底边 **837.734375 < 844**。可见值改错、隐藏 P1 子文本和禁用 current 蓝色的负控分别得到 **46／46／55** 个预期失败。
- **硬门**：最终 build **144 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `f4b8644be30c23375c280f8d338158ab939fc024a3fa10d74865dc4800da9dc6`、3 steps、0 flags；Step 3 readability **0**；deep-check **ok（3 steps）**；zh-check **all clear**；英中三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml49-step3-audit-r6/s3-zh-390-direct-p5.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 3（含 Step 2→3 接缝） | 12 | 从 4 开始，依次加 16、32、32、16，得到 20、52、84，最后到 100。 | 24 | 0 | 0 |

## 2026-12-19 Step 2：A 和 B 分别缩放（待协调固定复审）

- **范围**：只新增 Step 2 与 Step 1→2 接缝，章保持 `ready:false`。第 0 组用 16 个 A=2 和 16 个 B=1，分别乘 SFA=1 和 SFB=0.5。
- **机制与来源**：固定 `Awesome/kernels/data_layout.md:238-246` 及 MLC 同节。实际贡献 `16×(2×1)×(1×0.5)=16`；同输入反事实把两个乘数设为 1，得到 `16×2×1=32`。两栏只有 B 乘数不同，不是另一种格式或硬件实测。
- **独立 reviewer**：general reviewer 初审发现 phases 1–3 的 `current-field` 只有 class 没有可见蓝色。补 `.current-field > text { fill: var(--accent) }` 和 computed-paint 断言后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 23/24、内容洞 0、中间显示洞 0、最终显示洞 0**，must-fix 0。R1：「A 用乘数 1，B 用乘数 0.5，所以 16 对输入合计 16，不是未缩放的 32。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml49-step2-audit/report-s2.json` 为 **13 entries、57 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；Step 1 接缝 `.bot/out/ml49-step2-seam/report-s1.json` 为 **10 entries、42 states、failures=[]**。最低桌面／手机字 **10.80625／10.08333 CSS px**，controls 最大底边 **837.734375 < 844**。元数据负控有 **57** 个预期失败；禁用 current 蓝色的样式负控有 **46** 个预期失败。
- **硬门**：最终 build **144 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `8c0ebeab0ddf44311a7af76de01878302d5793777b59e7780d89c08c25228b9a`、2 steps、0 flags；Step 2 readability **0**；deep-check **ok（2 steps）**；zh-check **all clear**；英中三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml49-step2/s2-zh-phone.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／GPU、辅助技术和全站回归未运行。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 2（含 Step 1→2 接缝） | 12 | A 用乘数 1，B 用乘数 0.5，所以 16 对输入合计 16，不是未缩放的 32。 | 23 | 0 | 0 |

## 2026-12-19 Step 1：四个输入算出所属 scale block（待协调固定复审）

- **范围**：扩展 ML Systems 规划到 Ch.49，只交付 NVFP4 的 Step 1 与全书接线；章保持 `ready:false`。K=64 和四个输入是构造的精确算术算例，不是实测结果。
- **机制与来源**：固定 `Awesome/kernels/data_layout.md:228-246` 及 MLC `chapter_data_layout/index.md@3a24144defa6da03d4ab8a1dfcf513b18007d15f` 对应节。输入依次计算 `0 // 16 = 0 余 0`、`17 // 16 = 1 余 1`、`33 // 16 = 2 余 1`、`63 // 16 = 3 余 15`，再进入四组。`SF_K=64÷16=4` 始终表示总组数，不是揭示计数。
- **独立 reviewer**：pstack-reviewer 的配置模型不存在；general reviewer 两轮 NO-GO 后逐项修复首现术语、SFA/SFB 提前出现、静态 reveal、SF_K 双重含义、图外 deep 描述、手机加号语义、失效 current 图例和终相精确算式缺失。终审 **scoped GO：易读 12/12、原十二项 23/24、内容洞 0、最终 DOM 显示洞 0**，must-fix 0。动机项 1/2；真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml49-step1-audit/report-s1.json` 为 **10 entries、42 stage states（含 2 reduced）＋8 deep states、failures=[]**，M=1／S=0／F=0／X=0。逐相核对 `k//16`、余数、入组记录、终相四个精确算式、手机记录一致性、reduced-motion、双语抽屉、ARIA、文字几何和实际字号。最低桌面／手机字 **10.80625／10.08333 CSS px**，controls 最大底边 **837.734375 < 844**。负控把第一组期望终点改为 16，得到 **42** 个预期失败并以 1 退出。
- **硬门**：最终 build **144 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `6026aad65fd7907675fec9d7c3db4bc818ac6b33317da42dc8af65a8834499a1`、1 step、0 flags；Step 1 readability **0 mechanical problems**；deep-check **ok（1 step）**；zh-check **all clear**；英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml49-step1/s1-zh-phone.png`。作者与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实指令／kernel／模型／GPU、辅助技术和全站回归未运行。zero-to-sglang 中英课程链接均返回 HTTP 200。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 把每个输入除以 16 并丢掉余数，商告诉它该进哪一组。 | 23 | 0 | 0 |
