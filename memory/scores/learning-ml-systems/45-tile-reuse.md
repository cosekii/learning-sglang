# 第 45 章评分卡

## 2026-12-22 · lane k2 作者材料 · ML-263 Step 2 维度注释 containment

**ML-263 保持开放，留待固定复审；Ch.45 保持 `ready:false`。本节只记录可重跑证据，不记录 reviewer-GO、作者分数或洞数结论。**

- 英文桌面原 `Mt: A and C rows · Nt: B and C columns` 越出自身面板并伸入下一面板 **42.6095 CSS px**，中文伸入 **27.8751 CSS px**。现将 Mt、Nt 定义分成两行，K 翻倍卡和图例下移但留在原面板内；公式、数值、相位、双语 deep 和其他步未改。
- `.bot/out/ml263-before/report-s2.json` 在旧布局复现 **50 条**面板 containment 失败；`.bot/out/ml263-audit/report-s2.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、`failures=[]`**。新增探针逐相检查注释不越出所属面板且不进入下一面板，最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。
- 最终 build **150 页**；transcript **4 steps、0 flags**，双跑同 SHA-256 `638e189d460af5ff0b22e3d3fd345cb4f3c4ff5afd605c93bc4875fbeb7e9c10`；Step 2 readability **0**；英文章节与中文目标步三宽 mobile 均 **no layout breaks**；deep-check **ok（4 steps）**；zh-check **all clear**；`git diff --check` 通过。
- 代表图 `.bot/out/ml263-audit/s2-en-1440-direct-final.png` 与 `s2-zh-1440-direct-final.png`。当前模型不能读取 PNG，未目检或声称视觉通过；呈现结论来自实际 DOM 和面板几何探针。真实儿童冷读、真实 kernel／GPU、辅助技术和全站回归未运行。

## 协调固定复审 · 2026-12-20 23:10 · ML-249 关闭

- 固定作者 **`30b1fcfb78169000c82e525be57f9792c5dbdd59`**；只审 **Ch.45 Step 4 的三条规则回顾与 Step 3→4 机制接缝**，各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**ML-249 关闭**。不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`，ML-263 独立开放。
- 同一组 C0／C1、A0、B0／B1 串起三条规则：输入相同时，输出方块越大，强度越高；重复读取同一输入可复用，独立输出不能相互复用；强度用 FLOP÷HBM bytes。Step 3 的固定 32-byte 预算、64 FLOP 和方形 **2 FLOP/byte** 交棒到 Step 4 的 128 FLOP、miss **2** 与 hit **≈2.67 FLOP/byte**，没有把 hit 的 L2 字节混进 HBM 分母。
- 固定 build **145 页**，目标 readability、deep-check、zh-check、英文章节 mobile、中文 Step 4 三宽 mobile 与范围 `git diff --check` 全过。transcript 以 `JOBS=1` 双跑同 SHA-256 `558bedee085964d36b6ee26bbd5dbc0bfd56ec8f4e3a7543527ed74eb9f98c43`、4 steps、0 flags；默认并发的一次 harness `exceptionDetails` 错误不记产品缺陷。
- Step 4 与 Step 3→4 接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，`census={M:1,S:0,F:0,X:0}`，最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。英中代表图已目检。
- 本轮两项固定复审合计新增／关闭 finding **0／2**；本项关闭 ML-249。两个独立 reviewer 均因 `Invalid or unauthorized API key` 未运行；真实儿童冷读、真实 kernel／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2310-review/fixed-review.md`。

| 范围 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 4 三条规则回顾（含 Step 3→4 接缝） | 12 | 同样输入，方形输出强度高；同一输入可复用；FLOP 除以 HBM 字节就是强度。 | 24 | 0 / 0 | GO · 协调固定 |

## 协调固定复审 · 2026-12-20 22:40 · ML-248 关闭

- 固定作者 **`090d2e04dd8292923e885784846117d2f7d09fc4`**；只审 **Ch.45 Step 4 与 Step 3→4 机制接缝**，各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**ML-248 关闭**。不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`，ML-263 独立开放；后续 `30b1fcfb78` 的 **ML-249 保留为未审材料**。
- `C0=A0×B0`、`C1=A0×B1` 共享 A0；结果 A（miss）为 64 HBM bytes，结果 B（hit）为 48 HBM＋16 L2 bytes，是独立 cache 结果。`I(HBM)` 只用 HBM bytes 作分母：`128÷64=2`、`128÷48≈2.67`；L2 的 16 bytes 不进入分母，与 Step 2 的全部输入分母分开。H100 对照仍是独立峰值模型，不冒充实测。
- 固定 build **145 页**，目标 readability、deep-check、zh-check、英文章节 mobile、中文 Step 4 三宽 mobile 与范围 `git diff --check` 全过。transcript 双跑同 SHA-256 `2703d6f00915fa3fd6a6bec0628d6ba0edc679b1afeaace8f2a5dd3a37416d4c`、4 steps、0 flags。
- Step 4 与 Step 3→4 接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，`census={M:1,S:0,F:0,X:0}`，最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。英中代表图已目检。
- 本轮两项固定复审合计新增／关闭 finding **0／2**；本项关闭 ML-248。独立 reviewer、真实儿童冷读、真实 kernel／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2240-review/fixed-review.md`。

| 范围 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | verdict |
|---|---:|---|---:|---:|---|
| Step 4 与 Step 3→4 机制接缝 | 12 | 两个小块都要用同一份 A0；第二次如果有留下的副本，大内存就少读一份，64 字节变成 48 字节，没有副本还是 64 字节。 | 24 | 0 / 0 | GO · ML-248 关闭 |

## 2026-12-20 ML-249 · Step 4 交棒前的三条规则回顾（待协调固定复审）

- **范围**：只修 Step 4 与 Step 3→4 接缝。末相在 A0→C0 交棒前加入三条规则：tile 内只装一次并复用；`I=F÷D`，固定 `D` 时方形的 `I` 最大；L2 命中少读 HBM bytes。桌面和手机保留完整规则、ML-248 的独立结果与 HBM-only 分母、H100 对照、字节／FLOP 链和原交棒；手机另保留构造命中与「计数，不是实测」边界。
- **复核**：general reviewer 首轮 NO-GO，指出手机少了 within-tile reuse、`I=F÷D` 和构造边界，原十二项为 21/24。手机压缩既有面板并为每条规则保留两行后，同一 reviewer 终审 **scoped GO：Step 4 与 Step 3→4 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。R1：「如果 C1 能在 L2 找到 C0 用过的 A0，HBM 就不用再搬一遍，64 bytes 就变成 48 bytes。」真实儿童冷读未运行。
- **审计与硬门**：`.bot/out/ml249-step4-r2/report-s4.json` 为 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0，最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。`.bot/out/ml249-step4-negative-r2/report-s4.json` 得到 **155 条预期失败：142 条既有检查＋13 recap**。最终 `ready:false` 树上 build **145 页**；transcript 双跑同 SHA-256 `558bedee085964d36b6ee26bbd5dbc0bfd56ec8f4e3a7543527ed74eb9f98c43`、4 steps、0 flags；readability、deep-check、zh-check、英文章节与中文 Step 4 三宽 mobile、`git diff --check` 全过。
- **边界**：64／48 HBM bytes、16 L2 bytes、128 FLOPs、`I(HBM)=2／≈2.67` 和 25% 均未改。代表图 `.bot/out/ml249-step4-r2/s4-zh-390-direct-final.png` 已生成，当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 kernel／GPU、辅助技术和全站回归未运行。协调 finding 新增／关闭 **0／0**；ML-249 留待固定复审，下一 P1 为 ML-250，ML-263 保持 P2 次序。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4（含 3→4 接缝） | 12 | 如果 C1 能在 L2 找到 C0 用过的 A0，HBM 就不用再搬一遍，64 bytes 就变成 48 bytes。 | 24 | 0 | 0 |

## 2026-12-20 ML-248 · Step 4 的独立结果与两种强度分母（待协调固定复审）

- **范围**：只修 Step 4 与 Step 3→4 接缝。桌面和手机把 miss／hit 标为结果 A／B，明确它们是独立结果，不是先后两次运行。常驻标题对照第 2 步的全部输入分母与 `I(HBM)` 的 HBM-only 分母，末相和手机卡片也不再把 `I(HBM)` 简写成 `I`。
- **复核**：general reviewer 首轮发现中文桌面行动行和手机卡片仍写裸 `I=2.67`，判 NO-GO；改为 `I(HBM)` 并加终态断言后，同一 reviewer 终审 **scoped GO：Step 4 与 Step 3→4 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。R1：「两个小块都要用同一份 A0；第二次如果有留下的副本，大内存就少读一份，64 字节变成 48 字节，没有副本还是 64 字节。」真实儿童冷读未运行。
- **审计与硬门**：`.bot/out/ml248-step4-r6/report-s4.json` 为 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0，最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。`.bot/out/ml248-step4-negative/report-s4.json` 得到 **142 条预期失败：48 alternative＋68 partition＋13 HBM＋13 peak**。最终 `ready:false` 树上 build **145 页**；transcript 双跑同 SHA-256 `2703d6f00915fa3fd6a6bec0628d6ba0edc679b1afeaace8f2a5dd3a37416d4c`、4 steps、0 flags；readability、deep-check、zh-check、英文章节与中文 Step 4 三宽 mobile、`git diff --check` 全过。
- **边界**：64／48 HBM bytes、16 L2 bytes、128 FLOPs、`I(HBM)=2／≈2.67` 和 25% 均未改。代表图 `.bot/out/ml248-step4-r6/s4-zh-390-direct-final.png` 已生成，当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 kernel／GPU、辅助技术和全站回归未运行。协调 finding 新增／关闭 **0／0**；ML-248 留待固定复审，下一 P1 为 ML-249，ML-263 保持 P2 次序。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4（含 3→4 接缝） | 12 | 两个小块都要用同一份 A0；第二次如果有留下的副本，大内存就少读一份，64 字节变成 48 字节，没有副本还是 64 字节。 | 24 | 0 | 0 |

## 协调固定复审 · 2026-12-20 20:30 · ML-247 关闭

- 固定作者 **`51245f8d7e7eb47bd903d876f9314511944bed8f`**；只审 **Ch.45 Step 4 与 Step 3→4 机制接缝**，各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。结合 19:40 已通过的 Step 1 子范围，**ML-247 关闭**；不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`，ML-263 独立开放。
- `C0=A0×B0`、`C1=A0×B1` 共享同一块 A0；miss 为 64 HBM bytes，hit 为 48 HBM＋16 L2 bytes。独立复算 `128÷64=2`、`128÷48≈2.67`、`16÷64=25%`，L2 字节不进入 HBM 分母；矩阵分块、FLOPs 与 Step 3→4 接缝一致。
- 固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 全过；transcript 双跑同 SHA-256 `bc118465f6fe59fe82531543341ef1c81d3d2d05c573f0677aa3c56ddd02cdfc`。Step 4 与 Step 3 接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，英中桌面／手机、direct／previous、reduced 与 deep 代表图已目检。
- 新增／关闭 finding **0／1**，总账 **816 项：462 raw／460 有效开放、351 关闭、3 STALE、2 并入**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实 kernel／模型／GPU、辅助技术和全站回归未运行，最新回归仍仅 `exit 127` 基础设施失败。证据 `state/coord-1220-2030-review/fixed-review.md`。

| 范围 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | verdict |
|---|---:|---:|---:|---|
| Step 4 与 Step 3→4 机制接缝 | 12 | 24 | 0 / 0 | GO · ML-247 关闭 |

## 协调固定复审 · 2026-12-20 19:40 · ML-247 Step 1 子范围通过

- 固定作者 **`3fe3b4aa43ebaadc9e605a0dff7612d7becdfa4b`**；只审 **Ch.45 Step 1 与 Step 1→2 机制接缝**，各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**。只完成 **ML-247 的 Step 1 子范围**，其 Step 4 矩阵分块继续开放；不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`。
- 16 FLOPs、32-byte 重读账和 16-byte 不同值账保持一致；后者只数逻辑输入，不指定存储层或搬运路径，Step 1→2 没有偷换成 HBM 账。
- 固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 全过；transcript 双跑同 SHA-256 `3fdf019e8ecf05f7e2560bd7f848ef1613f517a575fc5ddc223e6c3bb487b65b`。Step 1 审计 **10 entries、50 stage（含 2 reduced）＋8 deep states、failures=[]**；Step 2／接缝审计 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**。
- 英中 Step 1 代表图已目检。**ML-263 独立开放**：本固定头的 Step 2 英文桌面 phase-5 维度注释仍可见伸入下一面板，未因 `failures=[]` 误判关闭。
- 新增／关闭 finding **0／0**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实 kernel／GPU、辅助技术和全站回归未运行，最新回归仍仅 `exit 127` 基础设施失败。证据 `state/coord-1220-1940-review/fixed-review.md`。

| 范围 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | verdict |
|---|---:|---:|---:|---|
| Step 1 与 Step 1→2 机制接缝 | 12 | 24 | 0 / 0 | GO · ML-247 Step 1 子范围通过，Step 4 保持开放 |

## 2026-12-20 ML-247 · Step 4 的 A0 矩阵分块（待协调固定复审）

- **范围**：只修 Step 4 与 Step 3→4 接缝。桌面和手机常驻 `A0(4×2) × [B0(2×4)|B1(2×4)] = [C0(4×4)|C1(4×4)]`，保留完整 `B=2×8`、`C=4×8`；两张 tile 卡分别写 `C0=A0×B0`、`C1=A0×B1`，不再把矩阵关系写成加法。每块仍是 `8 values×2 bytes/value=16 bytes`，两 tile 共 128 FLOPs。deep 和出处明确 Step 1 不选存储层，Step 4 才另建跨 tile 的 L2／HBM 账。
- **复核**：general reviewer 给出 **scoped GO：Step 4 与 Step 3→4 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。R1：「两个计算需要同一组 A0 数，第二个用留下的副本，不再取一遍。」这不是实际儿童冷读。
- **审计与硬门**：`.bot/out/ml247-step4-r5/report-s4.json` 为 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0，最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。`.bot/out/ml247-step4-negative-r2/report-s4.json` 得到 **94 条预期 raw failures：68 partition＋13 HBM＋13 peak**。最终 build **145 页**；三次成功 transcript 同 SHA-256 `bc118465f6fe59fe82531543341ef1c81d3d2d05c573f0677aa3c56ddd02cdfc`、4 steps、0 flags；readability、deep-check、zh-check、英文章节与中文 Step 4 三宽 mobile 全过；`git diff --check` 通过。章保持 `ready:false`，临时 transcript 索引行已移除。
- **边界**：miss 64 bytes、hit 48 HBM＋16 L2 bytes、`16÷64=25%`、`I(HBM)=2` 与约 `2.67` 均未改。PNG 已生成但当前模型和 reviewer 不能读取，未目检；真实儿童冷读、真实 kernel／GPU 和全站回归未运行。协调 finding 新增／关闭 **0／0**，ML-247 两步作者修复完成，留待固定复审。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4（含 3→4 接缝） | 12 | 两个计算需要同一组 A0 数，第二个用留下的副本，不再取一遍。 | 24 | 0 | 0 |

## 2026-12-20 ML-247 · Step 1 的逻辑不同值账（待协调固定复审）

- **范围**：只修 Step 1 与 Step 1→2 接缝的账边界，不改 Step 2–4 的机制、ML-243～246 的已审数字、其他章或其他书。桌面标为 `LOGICAL LOAD-ONCE · DISTINCT A+B`，手机保留 `LOGICAL` 和 `distinct`；桌面与手机都说明不指定存储层，也不画搬运路径。来源的 shared-memory 路径只在 deep 和出处中另作示例。
- **复核**：general reviewer 给出 **scoped GO：Step 1 与 Step 1→2 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。R1：「两种方法得到同样四个答案；一种数 16 个输入数，另一种留下 8 个不同数，每个用两次。」这不是实际儿童冷读。
- **审计与硬门**：`.bot/out/ml247-step1-r3/report-s1.json` 为 **10 entries、50 stage（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0，最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。build **145 页**；transcript 4 steps、0 flags；readability、deep-check、zh-check、英文章节与中文 Step 1 三宽 mobile 全过；`git diff --check` 通过。章保持 `ready:false`，临时 transcript 索引行已移除。
- **边界**：16 FLOPs、32 bytes 重读账、16 bytes 不同值账及 C00→C11 均未改。PNG 已生成但当前模型和 reviewer 不能读取，未目检；真实儿童冷读、真实 kernel／GPU 和全站回归未运行。协调 finding 新增／关闭 **0／0**，ML-247 的 Step 4 范围随后继续。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1（含 1→2 接缝） | 12 | 两种方法得到同样四个答案；一种数 16 个输入数，另一种留下 8 个不同数，每个用两次。 | 24 | 0 | 0 |

## 协调固定复审 · 2026-12-20 18:30 · ML-246 关闭

- 固定作者 **`0d3a9477668ff906952f96c9161a27841aa13eb9`**（含 `a2892b6ea8`）；只审 **Ch.45 Step 3 与 Step 2→3→4 接缝**，各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 **ML-246**。不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`；ML-263 独立开放。
- 固定 32-byte 输入预算时，A、B、C 形状均随 `Mt,Nt` 改变；`Mt≤Nt` 的唯一形状为 `1×7`、`2×6`、`3×5`、`4×4`，且 `MtNt=16−(Mt−4)²≤16`，方形最多 16 个输出，`64÷32=2`。双语正文、deep 与舞台一致。
- 固定 build **145 页**，目标 readability／deep／zh／英中三宽 mobile 全过；transcript 双跑同 SHA-256 `b96dd72833c2b801500ead421493aa89d29af421dcd0068f8b53ecf670cb59ef`；Step 3 与接缝审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，英中代表图已目检。
- 新增／关闭 finding **0／1**。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／kernel／GPU、辅助技术和全站回归未运行，最新回归仍仅 `exit 127` 基础设施失败。证据 `state/coord-1220-1830-review/fixed-review.md`。

## 协调固定复审 · 2026-12-20 17:30 · ML-245 已审机制范围关闭，ML-263 新增

- 固定作者 **`a7eecefa6a9715c95c2b0b1d0d1faf91035e01f2`**；只审 **Ch.45 Step 2 与 Step 1→2→3 接缝**，不扩其他步、后续提交或全章，Ch.45 保持 `ready:false`。
- 固定范围各 **12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO**。同一固定输入 `(M,N,K)=(2,3,4)` 用 `2×4·4×3=2×3` 抵消 K，Step 3 再求 `(T,T)`，原始内容缺口已闭合。
- 固定 build **145 page(s)**，目标 readability／deep／zh／英中三宽 mobile 全过；transcript 双跑 SHA-256 均为 `3c09acd61bf6de23ed33bde817ad3fdacdc28917cd33ebd60cb6b7f6769a3b08`；审计 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**，负控原样回退注释得预期 **13 个 scoped failures**，英中代表图已目检。
- 英文桌面 1440×1000 phase 5 的 `Mt: A and C rows · Nt: B and C columns` 右端越出自身面板 **61.8996 CSS px**、伸入下一面板 **42.6095 CSS px**，新增 **ML-263（P2）**。**ML-245 已审机制范围关闭**；新增／关闭 finding **1／1**。
- 迟到 `a2892b6ea8` 只算 **ML-246 Step 3 未审材料**，不继承本次 verdict。证据 `state/coord-1220-1730-review/fixed-review.md`、`ml-s2-en-desktop-p5.png`。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术及全站回归未运行，最新回归仍仅 `exit 127` 基础设施失败。
## 2026-12-20 ML-246 跟进：固定输入预算的准确措辞

- 把「只改变输出形状」改成「固定 32-byte 输入预算，比较输出形状」，明确 A、B、C 的形状都会随 `Mt,Nt` 改变，只有 `D=b(Mt+Nt)K=32 bytes` 固定；证明标题改为中性的 `PROVE 4×4 HAS THE MOST OUTPUTS`。机制与评分不变。
- 最终 build **145 页**；transcript SHA-256 `b96dd72833c2b801500ead421493aa89d29af421dcd0068f8b53ecf670cb59ef`、0 flags；readability、英中 mobile 全过。`.bot/out/ml246-wording-r5/report-s3.json` 为 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**。PNG 目检与真实儿童冷读未运行。

## 2026-12-20 ML-246：Step 3 的固定输入实验、唯一形状枚举与方形证明（待协调固定复审）

- **范围**：起点 HEAD＝`fafbbbdac6`，工作树干净。按 direction 和上一轮报告接 **ML-246**，只修 Step 3 与 Step 2→3→4 接缝，不改 ML-243～245、ML-247～249、其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「修旧」，未处理 P2；最新回归只有 `(exit 127)`，没有可定位布局行。
- **固定实验**：候选出现前，台上固定 `Mt+Nt=8`、`K=2`、`b=2`，推导 `D=2×8×2=32 bytes`，并说明只改变输出形状。新对照把 Step 2 的 16-byte 输入加倍到 32 bytes，不再让读者猜为什么更换输入预算。
- **唯一枚举与证明**：台上列出 `Mt,Nt=1,2,3,...` 和 `Mt≤Nt`，解释交换后和不改、积不改，所以镜像只列一张。四张不重复的卡是 `1×7`、`2×6`、`3×5`、`4×4`。代数前先说明固定 `D,K` 时输出越多 `I` 越高，再证明和为 8 的正整数对不能超过 16 个输出；末相保留 `MtNt=16−(Mt−4)²≤16` 和方形的 `64÷32=2`。
- **评审**：pstack 角色的配置模型不存在，改用 general reviewer。终审 **scoped GO：Step 3 与 Step 2→3→4 接缝为 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。R1：「四种形状都用同样的 32 bytes，4×4 方形有最多的 16 个输出格，所以同样输入做的计算最多。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml246-step3-audit-r4report-s3.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。负控 `.bot/out/ml246-step3-negative/report-s3.json` 得到 **13** 个预期的 `64≠65` 错误，证明检查能发现结果漂移。
- **硬门**：最终 `ready:false` 树上 build **145 页**；连续两次 transcript 同 SHA-256 `246c653e4a8156754c0d7324e4e5076a4b1e472733764b1d72298fd9917173fa`、4 steps、0 flags；Step 3 readability **0**；deep-check **ok（4 steps）**；zh-check **all clear**；英文章节与中文 Step 3 三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界与下一步**：代表图 `.bot/out/ml246-step3-audit-r4s3-zh-390-direct-final.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 kernel／模型／GPU、辅助技术和全站回归未运行。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。协调 finding 新增／关闭 **0／0**；本轮修复 **ML-246**，留待固定复审，下一单元按 direction 取 **ML-247**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 3（含 2→3、3→4 接缝） | 12 | 四种形状都用同样的 32 bytes，4×4 方形有最多的 16 个输出格，所以同样输入做的计算最多。 | 24 | 0 | 0 |

## 2026-12-20 ML-245 跟进：手机单位与完整约分链（不代替固定视觉复审）

- **修复范围**：只改 Step 2 手机分支、桌面 Mt／Nt 措辞和对应审计。手机恢复 `b=2 bytes`、`Mt,Nt,b fixed`／`Mt、Nt、b 不变` 和 `K÷K=1 → I=2·Mt·Nt/[b·(Mt+Nt)]`，并在 H=390 内保留最终代入；桌面用 `A and C rows`／`B and C columns` 消除斜线歧义。
- **审计与硬门**：`.bot/out/ml245-phone-fix-audit-final/report-s2.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**。build **145 页**；transcript 双跑同 SHA-256 `3c09acd61bf6de23ed33bde817ad3fdacdc28917cd33ebd60cb6b7f6769a3b08`、0 flags；Step 2 readability **0**；deep-check、zh-check、英文章节与中文 Step 2 三宽 mobile 全过。
- **复核边界**：general reviewer 对全部 68 个状态检查单位、固定条件、简化公式和三张网格，未发现剩余内容缺陷；临时 `ready:true` 已恢复为 `ready:false`，transcript 索引也已还原。PNG 目检、真实儿童冷读、真实 kernel／GPU 与固定视觉复审未运行，不新增或抬高视觉评分。

## 2026-12-20 ML-245：Step 2 的矩阵形状与 K 约分（待协调固定复审）

- **范围**：起点 HEAD＝`4d1e469f9a`，工作树干净。按 direction 接 **ML-245**，只修 Step 2 与 Step 1→2→3 接缝，不改 ML-243、ML-244、ML-246～249、其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「修旧」，未处理 P2。
- **机制与来源**：固定 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:464-487`，并对照 zero-to-sglang Part I 第 3 章 §§3.3、4.2.3。三张网格画出 `A=Mt×K`、`B=K×Nt`、`C=Mt×Nt`；台上说明 Mt／Nt 是行数／列数，K 是 A 的列数、B 的行数和每个 C 输出的乘积数。
- **约分对照**：固定 Mt、Nt、b，把 K 从 2 增至 4，F 和 D 都从 16 增至 32，`16÷16 = 32÷32 = 1`。phase 4 的行动行说明两者一起翻倍，所以 K 在比值里约掉；末相和 reduced-motion 保留三张网格、维度含义、对照和原 `K÷K=1` 算式。Step 2→3 仍问 Mt×Nt 形状，ML-244 的 H100 独立峰值模型不变。
- **评审修复**：pstack-reviewer 的配置模型不存在，改用 general reviewer。首轮 **NO-GO：11/12、22/24、1 内容洞、1 最终显示洞**，指出 Mt／Nt 只在 deep 解释，舞台和手机未定义。补上双语、全视口的常驻定义后，同一 reviewer 终审 **scoped GO：Step 2 与 Step 1→2→3 接缝为 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml245-step2-audit-r7/report-s2.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。审计逐相断言三张网格共 12 格、维度含义、K 翻倍的两本账和末相保留情况。
- **硬门**：最终 `ready:false` 树上 build **145 页**；连续两次 transcript 同 SHA-256 `34223f401d383b9aa64a0005718c05e44ee7abf982e1ea23b009ee65ce4e1e99`、4 steps、0 flags；Step 2 readability **0**；deep-check **ok（4 steps）**；zh-check **all clear**；英文章节与中文 Step 2 三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml245-step2-audit-r7/s2-zh-390-direct-final.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 kernel／模型／GPU、辅助技术和全站回归未运行。`node_modules` 原指向协调 checkout，只删除本目录符号链接并做本地 `npm ci --cache .bot/out/npm-cache`，package 文件未变。协调 finding 新增／关闭 **0／0**；本轮修复 **ML-245**，留待固定复审，下一单元按 direction 取 **ML-246**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 2（含 1→2、2→3 接缝） | 12 | K 翻倍时，计算量和输入字节也翻倍，所以相除还是 1。 | 24 | 0 | 0 |

## 2026-12-20 ML-244：Steps 2／4 的独立 HBM 峰值模型（待协调固定复审）

- **范围**：起点 HEAD＝`0c7820a644`，工作树干净。按本轮报告接 **ML-244**，只修 Steps 2／4 与 Step 1→2、2→3、3→4 接缝，不改 ML-243、ML-245～249、其他章、其他书或 `.bot/memory/`。章保持 `ready:false`，临时 ready 和 transcript 索引行均已恢复。类型「修旧」，未处理其他 P2。
- **机制与来源**：复用第 1 本 Ch. 4 Step 8 的 H100 SXM 标称峰值，从 `src/numbers.ts` 的 `TFLOPS` 与 `BW` 推导 `989÷3.35≈295 FLOP/byte`。Step 2 只有明确把 `D` 算作 HBM 字节时，才把 `I=1` 与这个分界点比较；Step 4 的 miss／hit 分别保持 `128÷64=2` 与 `128÷48≈2.67`，L2 提供的 16 bytes 不进分母。双语 deep 和 MDX 明确这是独立峰值模型，不是耗时或实测性能。
- **舞台与接缝**：只替换两步的末相行动行，保留原有形状、相位、工作账和 L2 对照。末相显示 H100 分界点及当前强度的白话比较；手机缩短文案但保留条件、数值和单位语境。Step 2→3 仍问形状，Step 3→4 仍问跨 tile 复用。审计新增峰值记录、数字、条件分母和白话比较断言，并拒绝未解释的 `≪`。
- **评审修复**：general reviewer 首轮 **NO-GO：11/12、23/24、1 内容洞、0 最终显示洞**，指出所有语言和手机都用了未解释的 `≪`。改成 `far below`／`below`／`远低于`／`更低` 并缩短手机文本后，同一 reviewer 终审 **scoped GO：Steps 2／4 及三个接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml244-step2-audit-r6/report-s2.json` 与 `.bot/out/ml244-step4-audit-r4/report-s4.json` 均为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。串行负控 `.bot/out/ml244-step2-negative-r3/report-s2.json` 得到 **13** 个预期峰值错误，`.bot/out/ml244-step4-negative-r3/report-s4.json` 得到 **13** 个预期峰值错误及 **13** 个既有 HBM 错误。两次并行负控在关闭浏览器时挂起且没有报告，未采用；对应 Chrome 已清理，串行重跑完成。
- **硬门**：最终 `ready:false` 树上 build **145 页**；最后连续两次 transcript 同 SHA-256 `5378d4bdf02ab5a70031d54c3d6fa9be10021ff435a06990fce24a3fb11e0eb6`、4 steps、0 flags；Steps 2／4 readability 均为 **0**；deep-check **ok（4 steps）**；zh-check **all clear**；英文章节与中文 Steps 2／4 三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml244-step2-audit-r6/s2-zh-390-direct-final.png` 与 `.bot/out/ml244-step4-audit-r4/s4-zh-390-direct-final.png` 已生成；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 kernel／模型／GPU、辅助技术和全站回归未运行。协调 finding 新增／关闭 **0／0**；本轮修复 **ML-244**，留待固定复审。下一单元按 direction 取 **ML-245**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 2（含 1→2、2→3 接缝） | 12 | 这个 tile 每读 1 byte 做 1 FLOP；如果 byte 都从 HBM 来，1 比 H100 的 295 分界点小很多。 | 24 | 0 | 0 |
| 4（含 3→4 接缝） | 12 | A0 第二次从 L2 读，HBM 只读 48 bytes；每字节约 2.67 次计算，仍远低于 295。 | 24 | 0 | 0 |

## 2026-12-20 ML-243：Step 1 的输入字节动机、下标与具体复用（待协调固定复审）

- **范围**：只修 Ch.45 Step 1 与 Step 1→2 接缝，不改 Steps 3–4、其他章、其他书或 `.bot/memory/`；ML-244～249 不在本单元。章保持 `ready:false`，临时 ready 和 transcript 索引均已恢复。类型「修旧」，未处理 P2。
- **机制与来源**：固定 `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:464-483`。同一组构造矩阵有 4 个输出，每个输出 2 次乘法、2 次加法，共 16 FLOPs。每次重读为 `16 values × 2 bytes/value = 32 bytes`，只装一次为 `8 values × 2 bytes/value = 16 bytes`。C01 复用 C00 的 `A00=1`、`A01=2`，只新增 `B01=6`、`B11=8`。
- **舞台与接缝**：`i/j/k` 分别对应行、列、内层位置，矩阵标题和算式共享这些下标。phase 0 明写两个 `k` 乘积；后续逐相把下标、具体值和输出写在同一算式里。虚线只标非当前的保留值，图例只在有对应对象时出现。Step 2 沿用同一 16-FLOP、32/16-byte 账，且当前计算图例从首个高亮卡开始出现。
- **独立 reviewer**：general reviewer 首轮 **NO-GO：11/12、21/24、1 内容洞、0 最终显示洞**，指出 phase 0 漏掉求和及虚线／图例语义错误；另有非终相显示问题。逐项修复并加逐相断言后，同一 reviewer 终审 **scoped GO：Step 1 与 Step 1→2 接缝各 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。R1：「同样算出四个结果，把 8 个输入数各留一份、各用两次，就读 16 bytes，不用读 32 bytes。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml243-audit-r8/report-s1.json` 为 **10 entries、50 stage states（含 2 reduced）＋8 deep states、failures=[]**，M1／S0／F0／X0；`.bot/out/ml243-seam-step2-r2/report-s2.json` 为 **13 entries、68 stage states（含 2 reduced）＋8 deep states、failures=[]**。最低桌面／手机字 **10.999989／10 CSS px**，手机 controls 最大底边 **843.265625 < 844**。负控 `.bot/out/ml243-negative-r2/report-s1.json` 得到 **10** 个预期字节总额错误并以 1 退出。
- **硬门**：最终 `ready:false` 树上 build **145 页**；transcript 双跑同 SHA-256 `2f62003b873a1026a2661ee5c57c0b92065cf8c23047154a14807e45e0f3313c`、4 steps、0 flags；Step 1 readability **0**；deep-check **ok（4 steps）**；zh-check **all clear**；英文章节与中文 Step 1 三宽 mobile 均通过；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml243-audit-r8/s1-zh-390-direct-final.png` 已生成；当前模型不支持图像输入，未目检或声称视觉通过。真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。最新回归只有 `(exit 127)` 基础设施失败。协调 finding 新增／关闭 **0／0**；ML-243 留待固定复审，下一单元按 direction 取 ML-244。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1（含 1→2 接缝） | 12 | 同样算出四个结果，把 8 个输入数各留一份、各用两次，就读 16 bytes，不用读 32 bytes。 | 24 | 0 | 0 |

## 2026-12-20 协调固定复审：ML-243 已审范围关闭

- 固定 k2 `3d89d123beca728ebaee41ea1aaeb08b55e6c1de`，只审 **Step 1 与 Step 1→2 接缝**。两者各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 ML-243；不扩 Steps 2–4、ML-244～249、后续提交或全章，Ch.45 保持 `ready:false`。
- 主评审独立复算输出 `[[19,22],[43,50]]`、16 FLOPs、重读输入 32 bytes、只装一次 16 bytes，以及 C01 复用 `A00=1`、`A01=2`，只新增 `B01=6`、`B11=8`；固定来源 `kernels/data_layout.md:464-483` 与双语深入讲解一致。已按 zero-to-sglang Part I 第 3 章 §3.3.3 核对共享内存复用覆盖。
- 固定 build **145 页**；transcript 双跑同 SHA-256 `2f62003b873a1026a2661ee5c57c0b92065cf8c23047154a14807e45e0f3313c`；Step 1 readability **0**，deep-check、zh-check、英文章节与中文 Step 1 三宽 mobile 和范围 `diff --check` 全过。Step 1 审计 **10 entries、50 stage（含 2 reduced）＋8 deep entries、failures=[]**；Step 2 接缝审计 **13 entries、68 stage（含 2 reduced）＋8 deep entries、failures=[]**。英中桌面／手机、中间相／终相和 drawer 代表图已目检。
- 本轮新增／关闭 finding **0／1**，总账 **813 项：468 raw／466 有效开放、342 关闭、3 STALE、2 并入**。真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行；独立 pstack-reviewer 因 API key 未授权未运行。证据 `state/coord-1220-1420-review/fixed-review.md`。

| 范围 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | verdict |
|---|---:|---:|---:|---|
| Step 1 与 Step 1→2 接缝 | 12 | 24 | 0 / 0 | GO · 关闭 ML-243 |

## 2026-12-20 协调固定复审：ML-244 已审范围关闭

- 固定 k2 `4d1e469f9a835b630b498315275f50a5e968fe9f`，只审 **Steps 2／4 与 Step 1→2→3→4 接缝**。两者与接缝各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，关闭 ML-244；不重审已关闭的 ML-243，不扩 ML-245～249、后续提交或全章，Ch.45 保持 `ready:false`。
- 主评审独立复算 H100 标称峰值模型 `989÷3.35≈295.2239 FLOP/byte`、miss `128÷64=2`、hit `128÷48≈2.6667` 和 L2 带来的 HBM 节省 `16÷64=25%`。Step 2 只在分母明确为 HBM 字节时比较 `I=1`；Step 4 的 L2 16 bytes 不进入 HBM 分母。双语正文和 deep 均把该模型与耗时、实测性能分开。
- 固定 build **145 页**；transcript 双跑同 SHA-256 `5378d4bdf02ab5a70031d54c3d6fa9be10021ff435a06990fce24a3fb11e0eb6`；Steps 2／4 readability 均为 **0**，deep-check、zh-check、英中三宽 mobile 和范围 `diff --check` 全过。两步审计各 **13 entries、68 stage（含 2 reduced）＋8 deep states、failures=[]**；英中桌面／手机、接缝、reduced 与 deep 代表图已目检。
- 本轮新增／关闭 finding **0／1**，总账 **813 项：465 raw／463 有效开放、345 关闭、3 STALE、2 并入**。真实儿童冷读、真实 kernel／模型／GPU、辅助技术和全站回归未运行；独立 pstack-reviewer 因 API key 未授权未运行。证据 `state/coord-1220-1545-review/fixed-review.md`。

| 范围 | 易读 /12 | 原十二项 /24 | 内容洞 / 最终显示洞 | verdict |
|---|---:|---:|---:|---|
| Step 2 与 Step 1→2、2→3 接缝 | 12 | 24 | 0 / 0 | GO · 关闭 ML-244 |
| Step 4 与 Step 3→4 接缝 | 12 | 24 | 0 / 0 | GO · 关闭 ML-244 |
