# 第 47 章评分卡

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
