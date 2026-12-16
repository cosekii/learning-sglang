# 第 37 章评分卡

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
