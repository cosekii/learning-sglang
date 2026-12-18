# 第 8 章评分卡 · FSDP2 training backend

## 2026-12-18 协调固定复审 · ML-165 scoped GO

- 固定 k2 **`17ba40e80a40836820c42c3347cbdd1ad29e7f9b`**，只审 Ch.8 Steps 6–7 与 Step 5→6→7→8 接缝：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，**scoped GO，ML-165 关闭**；不扩其他步、后续提交或全章，也不继承作者或其他 lane 的 GO。
- 协调独立 build **140 页**；transcript 两次同 SHA；目标 readability、deep、zh 与英中 360／390／430 px mobile 全过。协调审计 **112 entries、80 stage＋8 deep＋4 chain＋4 short-phone states、failures=[]**；最低可见字 **10.91015625 CSS px**，844 px 手机 controls 最大底边 **792.40625**。
- 主线程重读固定 slime：`actor.py:701-702` 在 `optimizer.step()` 后 `zero_grad(set_to_none=True)`；`train.py:92-94` 在 offload→onload 后更新；`update_weight_utils.py:45-74` 只遍历模型权重。主线程冷读与英中代表截图目检未发现余洞。两个独立复核子代理均因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／session 验证未运行。
- 证据：`state/coord-1218-1750-review/fixed-review.md`、`audit-report.json`、`build.log`、`transcript-run1.md`、`transcript-run2.md`、目标检查日志与代表截图。

## 2026-12-18 ML-165 · Step 7 梯度清空边界与手机首屏

- **ML-165 作者修复完成，待协调固定复审，不自行销项。** Step 7 改为 `Gradients were cleared in Step 5; optimizer state stays in training. Neither is exported.`，卡片和双语 deep／MDX 同步说明梯度已清空、优化器状态留下、两者都不导出。Step 6 的 caption 补上 `When gradients are stored`／「保存梯度时」，避免 Step 5 清空后又把 8 GB 读成当前仍有梯度。固定 slime 源码在 `optimizer.step()` 后调用 `zero_grad(set_to_none=True)`，更新器只遍历模型状态里的权重。
- 手机图由 600 改为 **266 units**，四相依次展示清空边界、`weight shards → full tensor`、桶和 rollout。末卡保留 Ch. 7 Steps 5–6 的按桶交接、等待完整 v1 和拒绝旧 KV，末行保留双语颜色图例。桌面权重输入改为中性色，橙色只表示优化器状态。
- pstack-reviewer 因配置模型不存在未运行。general reviewer 首轮指出手机输入、Step 6 作用域、桌面颜色和短手机四个问题，第二轮指出 stale transcript 与手机图例两项；全部修复后终审 **scoped GO：R1–R6＝12/12、原十二项＝24/24、内容洞 0、最终显示洞 0**，must-fix 0。R1：「第 5 步清空梯度，优化器状态留下，rollout 按桶收到完整权重。」真实儿童冷读未运行。
- `.bot/out/ml165-audit/report.json` 为 **112 条记录、80 个舞台状态、8 个 deep 状态、4 个链式状态、4 个短手机状态，`failures=[]`**。覆盖英中桌面、英中三宽手机、direct／previous、normal／reduced-motion、四相、双语抽屉、Step 5→6→7→8 接缝和 360×740／780。最低可见字 **10.91015625 CSS px**；844 px 高手机的 controls 最大底边 **792.40625**，英文 360×740 的完整控制行底边 **739.484375 < 740**。
- 最终 build **140 页**；transcript 连跑同 SHA-256 `edf0e9380d049cc183d454c24b7df8ec1ba3a25c59c52853a92f6b640bd88e6c`、8 steps、0 flags；Steps 6／7 readability 均 **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；本章英文及 Steps 6／7 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。代表图 `.bot/out/ml165-after/s7-zh-390-final.png`；当前模型与 reviewer 均未读取 PNG，不声称视觉通过。真实 FSDP2 训练、GPU 和全站回归未运行。

| 步 | R1 小学生复述 | 易读分 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---|---:|---:|---:|---:|
| Ch.8 Steps 6–7（含 Step 5→6→7→8 接缝） | 保存梯度时训练账是 8 GB；第 5 步清空梯度后，优化器状态留下，rollout 按桶收到完整权重。 | 12 | 24 | 0 | 0 |

## 2026-11-27 ML-48 · Step 4 actor loss、backward 与 offload

- **ML-48 的第二段作者修复完成，待协调固定复审，不自行销项。** Step 4 以八相展示 forward／拆包、ratio、advantage＋clip、裁剪后的 loss、逐记录 masked mean、两包 backward、一次 `optimizer.step()` 和条件 `sleep/offload`。DP1 打包与 DP8 显存例明确分开，旧评分与当前训练两次计算分开；保留 Step 3 packing 和 DP8 的 7 GB 参数表账。TIS 不在本构造例展开，未开第 14 章。
- 构造例取 A／B 的 log-probability 差值 +0.3365／−0.3567，ratio 为 1.40／0.70，clip 到 1.28／0.80。负乘积取大值后 A 为 −1.1973、B 为 +0.7483；两条 response mask 都是 `[1]`，逐记录均值求和得 `pg_loss=-0.4490`。双语 deep 另验全零或空 mask 的贡献为 0，并保留 `offload → rollout onload → update_weights` 的源码顺序，rollout 恢复标为未画出。
- 独立 `explore` 最终冷读 **GO**：R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**、剩余硬阻塞 **0**。R1 复述：「模型用两包回答决定怎样改变权重，但直到第 2 包结束才更新一次。」这不是协调 verdict 或整章 GO。
- 最终 `build`（60 页）、Step 4 `readability`、`deep-check 08`、`zh-check`、英中全章与中文 Step 4 三宽度 `mobile`、`git diff --check` 全过。transcript 连续两次逐字一致，**2,511 词**，SHA-256 `e6e76f60acc1bcf4a28c7b217adfbb2d208bf57f73054acc06adcf56fb939056`。
- `.bot/out/ml48-step4-audit.mjs` 覆盖英中桌面与 390 px × direct／前步入口，共 **64 状态、56/56 个机制转变、8 个双语 deep 状态**。普通舞台最低 **10.806249999999999 CSS px**，重叠、SVG 或卡片出界、页面或 deep 横溢和 `failures` 均为 **0**。证据：`.bot/out/ml48-step4-audit/report.json`；代表图：`.bot/out/ml48-step4-audit/zh-390-direct-p7.png`。
- 桌面 deep 打开后的舞台字号仍属共享 ML-21，手机焦点属 ML-22，本单元未改。当前模型不能读 PNG，视觉与整章 verdict 留待协调。ML-48 的 Ch.6 Step 7 和其余范围仍未闭合。未跑全站回归、真实 FSDP2 训练、GPU benchmark 或 reduced-motion 动态切换。

## 2026-11-27 ML-48 · Step 3 统一 train 与动态 packing

- **ML-48 的第一段作者修复完成，待协调固定复审，不自行销项。** 新增 Step 3 在 forward 前展示统一 `train`、`process_rollout_data`、按 `response_lengths` 重复归一化 rewards、first-fit 包数、DP `MAX`、均衡 `pack_sequences`、`flat_tokens → tokens` 和总 token 边界的 `cu_seqlens`。构造 DP1/CP1、cap 4 的例子得到 A+B 与 C、`[0,2,4]`、`[0,4]` 和 `grad_accum=[2]`；生产 cap 9,216 单独标注。
- Step 3 作者参考值：R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、新内容洞 **0**。R1 复述：「训练把每条记录的分数复制给它的回答 token，再按总 token 数分成两包，并用边界数记住每条记录的位置。」独立 `explore` 首轮发现手机文字出界，返工后复审 **PASS**；这不是协调 verdict。
- 最终 `build`（60 页）、Step 3 `readability`、`deep-check 08`、`zh-check`、英中 Step 3 三宽度 `mobile` 和 `git diff --check` 全过。transcript **2,228 词**，SHA-256 `9dd1068015b42a2b28b24e41a86c20250c4b9ace2617dd5b3938c5fb4a7f9542`。
- `.bot/out/ml48-step3-audit.mjs` 覆盖英中桌面与手机 × direct／前步入口，共 **48 状态、40/40 个机制转变**，另有 **8 个双语 deep 状态**。普通舞台最低 **10.390625 CSS px**，重叠、SVG 或卡片出界、页面或 deep 横溢和 `failures` 均为 **0**。证据：`.bot/out/ml48-step3-audit/report.json`。
- 桌面 deep 打开后的舞台字号仍属共享 ML-21，手机焦点属 ML-22，本单元未改。当前模型不能读 PNG，视觉与整章 verdict 留待协调。未跑全站回归、真实 FSDP2 训练、GPU benchmark 或 reduced-motion 动态切换。

## 2026-11-27 ML-17 · Step 2 DTensor 舞台返工

- 教程提交 `cebc7bd`。只改第 2 步及其双语深入讲解、出处说明和生成 transcript；第 4 步 FP32 AVG 与其他步未改。固定 `f358bbf` 的协调 GO 仍是既有基线，本项作者返工待协调核销，不自行改成协调关闭。
- 舞台按五相展示 logical tensor `W` → `Shard(0)` placement → 各 rank 的 local shard → 同尺度训练状态对照 → 后续聚合指引。`ALL SAVED TABLES` 把单参数的一行分片与每个 rank 的 8 GB 整体训练状态分开；`250 px = 512 GB` 的双柱保留 512 GB 对 64 GB 的同尺度比较。末相用一个「需要完整数值时拼回去」的指引连接第 3 步 all-gather 和第 6 步 `Replicate()`，不把它们另教成两个新概念。
- 独立 explore 冷读首轮发现分片范围和术语解释两个阻塞，返工后复读为 **ML-17 PASS、R1–R5 10/10、机制 R6 2/2、剩余阻塞 0**。小学生复述：「8 张 GPU 把每张权重表按行分开，各留一片，所以每卡保存的训练表从 64 GB 变成 8 GB。」作者非视觉原项 **20/20**；原 #4／#5 与整章原十二项新总分不自行提分，留待协调实图复审。
- 后续独立 explore 复审发现 caption 的 `every tensor` 会误含 activation 等不分片张量。`75bb176` 把英中 caption 收窄为 `every parameter tensor`／`每个参数张量`，不改舞台机制或 Step 4 的 FP32 AVG。复读为 **ML-17 PASS、R1–R5 10/10、机制 R6 2/2、非视觉原项 20/20、剩余内容洞 0**。
- 可重跑脚本 `.bot/out/ml08-step2-audit.mjs` 审计 **40 个普通状态**：英中桌面五相 10 个，英中 360／390／430 px 五相 30 个。counter／step／phase 身份均正确，**32/32** 个相邻相位改变机制，文字重叠和 SVG 出界均为 **0**，最低可见字体 **10.407 CSS px**。另存 2 张双语 deep 图，`aria-expanded=true`、`Shard(0)`／`Replicate()` 文本、KaTeX 和横向溢出检查通过。报告为 `.bot/out/ml08-step2-audit/report.json`。
- `build`（60 页）、Step 2 readability、英中全章及中文 Step 2 三宽度 mobile、`deep-check 08`、`zh-check`、`git diff --check` 均通过。`75bb176` 的默认 transcript 连续两次逐字一致，**1,884 词**，SHA-256 `9cbc88c326308bb17fa6fc6c7cffe0a6bffbddae8c348e15fe2e9d010e8faf36`。
- 当前模型不能读 PNG，未声称视觉通过。未跑全站回归、真实 FSDP2 训练、GPU benchmark、故障注入或 reduced-motion 动态切换；主人最终视觉与产品验收另计。

## 2026-11-26 ML-09 静态机制返工与 ML-14 事实修复

- 六步加入 `[3,3,5,5,3,4]` 个相位，逐步机制变化数为 **2、2、4、4、2、3**。完整副本与分片依次形成；forward 从 7 GB 开始，all-gather 临时完整层，release 后回到 7 GB；loss 先乘 R/B，FP32 AVG 后留下梯度分片；训练账、临时层和中间结果分别出现；权重经 `Replicate()` 进入 bucket 再到 rollout。
- 本轮作者 DOM 机制分为 **R6 12/12**，ML-14 的 AVG 事实修复保持。R1–R5 沿用旧 **60/60** 内容基线；原 #4/#5、原十二项总分和协调 verdict 留待复审，不记 `complete-under-EVAL`。
- 厚度边界：transcript **1,726 词**，薄于原版同类章约 2,000 词。本章只覆盖完整复制、分片、forward gather/release、FP32 AVG、峰值类别和 Replicate 导出；不展开完整 DTensor placement、FSDP1 公式、allocator trace、精确峰值或混合精度规则。ML-17 的 DTensor 舞台展开仍是独立待修内容项，本行不销项。
- 证据目录 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-hu5cwwuz/opencode/ml08-phases/` 保存 **23 个**桌面相位 PNG 和可见文本签名；文字重叠、SVG 出界均为 **0**，最低 **10.390625 CSS px**。当前模型无图像输入，未把 PNG 记为已读图或视觉通过。
- `build`（60 页）、默认 transcript、6 步 readability、英中全章及中文逐步三宽度 mobile、`deep-check 08`、`zh-check`、`git diff --check` 均通过。未跑全站回归、真实 FSDP2 训练、GPU benchmark 或 reduced-motion 动态切换。

## 2026-11-26 旧协调基线

日期：2026-11-26。协调人对 `78e20ad` 的旧复审结果为 R1–R5 **60/60**、非视觉原项 **120/120**、静态 R6 **12/12**、原 #4／#5 **24/24**，原十二项 **144/144**。后续协调台账把第 4 步的归约事实单列为 ML-14：旧文误把 FP32 FSDP2 的默认 AVG 写成 sum，旧满分不覆盖该事实项。本轮已修正第 4 步并完成动画，待协调复审；旧静态场景记录不替代主人的最终视觉验收。

材料：协调人在固定提交快照读取英中 6 步桌面和 390 px 手机共 24 张舞台图，并补读第 3 步英中手机底部 2 张图，共 26 张。证据目录为 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-coord-20261126-1053-ml08/`。

| 步 | 协调 R1–R5 /10 | R1 小学生复述 | 静态 R6 与原 #4／#5 | 洞数 | 最差的两条 |
|---|---:|---|---|---:|---|
| 1 | 10 | 八张 GPU 各自保存同样的 64 GB 训练表，所以一共占了 512 GB。 | 2/2；4/4 | 0 | 当前动画硬门待评 |
| 2 | 10 | 每个 rank 只留一个 8 GB 分片，八个 rank 合计仍是 64 GB，不再是 512 GB。 | 2/2；4/4 | 0 | 当前动画硬门待评 |
| 3 | 10 | zero_grad 清掉旧梯度后，forward 先留 7 GB 的表，再借来完整一层；backward 加入 1 GB 梯度后回到 8 GB。 | 2/2；4/4 | 0 | 当前动画硬门待评 |
| 4 | 10 | 每个 rank 先把 loss 乘以 R/B，FP32 FSDP2 再取平均，合起来就是全批梯度均值。 | 2/2；4/4 | 0 | ML-14 修复待协调复审 |
| 5 | 10 | 8 GB 是完整训练状态账，不是 forward 的永久常驻量；临时层和中间结果还会把峰值推到 8 GB 以上。 | 2/2；4/4 | 0 | 当前动画硬门待评 |
| 6 | 10 | 训练后，完整权重按桶交给 rollout，梯度和优化器状态留在训练端。 | 2/2；4/4 | 0 | 当前动画硬门待评 |

**旧协调基线：内容与已读静态视图 144/144。** 本轮 ML-14 事实修复与当前动画硬门仍待协调复审，主人的最终视觉验收另计。

## 协调复审整改

- 第 3、5 步不再把 8 GB 写成永久常驻。第 3 步明确 `optimizer.zero_grad(set_to_none=True)` 后的初始 forward 为 `1 GB 权重 + 6 GB 优化器相关表 = 7 GB`，临时层另记 `U`；backward 保存 1 GB 梯度分片后，完整训练状态账才是 8 GB。第 5 步保留 `peak > 8 GB`，并把 8 GB 称为逻辑和峰值状态账。
- ML-14：第 4 步在图、caption、双语深入讲解和出处说明中同时写明 slime 的 `loss = loss * dp_size / global_batch_size` 预缩放与 FP32 FSDP2 默认 `ReduceOp.AVG`。公式展开为 `AVG(R/B × 未缩放梯度) = 1/B × 未缩放梯度之和`，并用 `R=2`、`B=8` 的标量例验证；不再误写为 sum 或声称不能取平均。
- 独立冷读复审首次发现手机卡片把梯度本身写成“backward 前已预缩放”，已改为“由预缩放 loss 算出”；复读为 PASS。

## 硬门槛与边界

- `build`（57 页）、本章 `transcript`、全章 `readability`（6 步、0 机械问题）、中英三种宽度全章 `mobile`、第 3–5 步逐步中文 `mobile` 字号与布局视图、`deep-check 08`、本章 `zh-check` 和 `git diff --check` 全部通过。
- 英文手机图例返修由 `78e20ad` 完成。本 lane 在自己的 checkout 上运行 `BOOK=ml-sys ONLY=8 node scripts/mobile.mjs http://localhost:4331/learning-sglang`，得到 `no layout breaks at 360, 390, 430 px`。这条结果供协调人核销英文手机图例项，不代表真人视觉验收已完成。
- 未跑全站回归、真实 FSDP2 训练、权重更新或 GPU benchmark。显存数字是构造算式，不是训练实测；`U` 和精确峰值没有来源数值。
- 固定事实来源：`THUDM/slime@55e41ffef7193fdd4c8bc14720233e446446b1d7` 的 `actor.py:522-535,687-702`。
