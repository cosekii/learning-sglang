# 第 37 章评分卡

## 2026-12-16 ML-218 Step 3：reward 到 advantage 的数值链（待协调固定复审）

- **范围**：只返工 Step 3 与 Step 1→2→3 接缝，不处理 ML-219～226。章保持 `ready:false`。
- **数值链**：同一 prompt 的两个回答有 `reward=[1,0]`，平均值为 `0.50`，回答 advantage 为 `[+0.50,−0.50]`。`x` 在 reward 为 1 的回答中，回答里的每个生成 token 继承该回答的 advantage。loss 卡另用 `A=±2` 手算，不把 ±2 当成上面推出的 ±0.50。最小化带符号的 loss 时，正 advantage 偏向提高 `p_theta`，负 advantage 偏向降低 `p_theta`。
- **回指**：同 prompt 居中指向 Ch. 6 Step 5，advantage 定义指向 Ch. 19 Step 1。Ch. 8 Step 4 只保留为另一种后端上的同类正负 loss 比较，不再充当定义出处。
- **独立 reviewer**：初审发现手机把负例文本放进正例蓝卡；二审发现新增分隔线穿过负例文字。改为无分隔线的中性共享面板、保留两个显式正负标签后，同一 reviewer 终审 **GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1：「两个回答的得分是 1 和 0，减去平均分 0.50 后，模型知道该提高一组 token 的机会、降低另一组的；裁剪则把 1.50 拉到 1.20。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml37-step3-audit/report.json` 为 **24 stage entries、120 stage states（含 reduced-motion）、8 deep states、`failures=[]`**，覆盖英中、1440／360／390／430、direct／previous／reduced 和双语抽屉。逐相检查 reward 揭示、token 继承、`r=1.50→1.20`、正负 loss、回指、字号、溢出、controls 纵向预算和中性面板；全部手机末相 `cardDividerCount=0`。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `40dbf5016806d977e221f3a5813bd5b90c4660cf1fcf5017f2d40327915149cf`、6 steps、0 flags；Step 3 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=16000` zh-check **all clear**；本章英文 mobile 和 Step 3 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-step3-audit/en-1440-p6.png` 与 `.bot/out/ml37-step3-audit/zh-390-p6.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-218 保持开放，下一合格 P1 为 **ML-219**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | 两个回答的得分是 1 和 0，减去平均分 0.50 后，模型知道该提高一组 token 的机会、降低另一组的；裁剪则把 1.50 拉到 1.20。 | 24 | 0 | 0 |

## 2026-12-16 ML-217 Step 1：旧 token 的版本时间线（待协调固定复审）

- **范围**：只返工 Step 1 与 Step 1→2 接缝。五格顺序为 `v0 生成并记录 → 旧结果等待与复用 → v1 参照重算 → v2 当前前向与 loss → 更新、广播与版本发布`。章保持 `ready:false`，不处理 ML-218 或后续步。
- **权重与时钟**：`update_weights` 广播 v3；`actor.set_version(3)` 推进训练端版本时钟；`rollout.set_version(3)` 推进 rollout 时钟和之后的准入额度。三个调用分开呈现，v3 不给本步的 x 打分。概率和 v3 后续都是构造值。
- **动画与手机**：五个相位逐格推进，末相保留完整因果链。手机保留生成与记录、复用、三份概率、两种时钟和 v3 边界。图例只在对应状态存在时显示，reduced-motion 直接到末相也不丢机制。
- **独立 reviewer**：初审 NO-GO，指出手机丢失生成／记录与 v3 边界、无对象图例和临时 ready 状态。修复并恢复 `ready:false` 后，同一 reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。R1：「v0 生成一个 token 并记分；同一个 token 等着 v1 和 v2 再记分，训练随后广播 v3 进入下一轮。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml37-step1-audit/report.json` 为 **24 stage entries、88 stage states（含 reduced-motion）、8 deep states、failures=[]**。覆盖英中、1440／360／390／430、direct／initial／reduced 和双语抽屉；逐相验证五格顺序、图例对象、手机终态、字号、溢出、controls 纵向预算和抽屉焦点。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `4834992f829603e8701a84c489cbdd5cce48f9d45382de2812cb6b231056af0d`、6 steps、0 flags；readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=16000` zh-check **all clear**；本章英文 mobile 和 Step 1 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-step1-audit/en-1440-p4.png` 与 `.bot/out/ml37-step1-audit/zh-390-p4.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-217 保持开放，下一合格 P1 为 **ML-218**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | v0 生成一个 token 并记分；同一个 token 等着 v1 和 v2 再记分，训练随后广播 v3 进入下一轮。 | 24 | 0 | 0 |
