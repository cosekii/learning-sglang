# 第 44 章评分卡

## 2026-12-18 00:50 固定协调复审 `5f62a0f28d` · ML-242 scoped GO

**Ch.44 Step 2、Step 1→2→3 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，ML-242 已审范围关闭。** 不扩其他步、后续提交或全章。

- 固定 build **139 页**；目标英中 mobile、readability、deep-check、zh-check 与 transcript A/B 均通过。transcript SHA-256 `1437b840f19c4ad766e602cf9fe3d0b78909be52d2cf228d251caa3a83232237`。
- 审计 **16 stageEntries、100 stage states、8 deepEntries，failures=[]**。`43 → 21@laneid + 1@reg` 后已讲清操作数只由 owner lane 从 local slot 读取，再交给 Step 3 的 replication copies 与 offset。
- 02:00 只对账，不重复关闭。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Tensor Core／GPU／辅助技术验证未运行。证据 `state/coord-1218-0050-review/fixed-review.md`、`state/coord-1218-0200-review/fixed-review.md`。

## 2026-12-17 ML-242 Step 2：m8n8 操作数消费链（作者材料）

- **范围**：只修 Step 2 及 Step 1→2→3 接缝，不改其他步、其他章或其他书。保留 `43 = 5×8+3`、lane 21、slot 1 和 Step 3 的 replication／offset 对照。
- **消费链**：第 5 相在 `43 → 21@laneid + 1@reg` 后展示 `cell 43 → owner lane 21 → local slot 1 → operand value`。第 6 相保留这条链，再提出四个物理副本的问题。舞台、双语 deep 和 MDX 都说明只查询布局，不执行指令。
- **独立 reviewer**：初审发现生成 transcript 仍是旧稿，给 NO-GO；按正确本树地址重生成后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml242-audit/step2.json` 为 **16 entries／100 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、英中三宽手机、direct／previous／reduced 和双语抽屉。逐相核对坐标、消费者、未执行边界、终相因果链、文字几何、颜色变量、ARIA 和手机首屏。最低可见字 **10.08 CSS px**，手机 controls 最大底边 **843.734375 < 844**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `1437b840f19c4ad766e602cf9fe3d0b78909be52d2cf228d251caa3a83232237`、3 steps、0 flags；Step 2 readability **0 mechanical problems**；deep-check **ok（3 steps）**；zh-check **all clear**；本章英文及 Step 2 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。本章最终恢复 `ready:false`，transcript 索引不加入本章。
- **来源与边界**：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `kernels/data_layout.md:194-224` 给出 m8n8 风格 fragment 和坐标映射；zero-to-sglang Part I Chapter 3 §§2.2.5、3 提供 Tensor Core 从 register 读取数据进行矩阵运算的背景。只展示布局消费者，没有运行指令、模型或 GPU，也没有展开硬件 packing 或性能。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。代表图 `.bot/out/ml242-audit/step2-zh-390-direct-p6.png`；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 Tensor Core／GPU、辅助技术和全站回归未运行。本节只保留作者材料；ML-242 的协调状态以 00:50 固定 scoped GO 为准。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 2 | 12 | m8n8 先找 lane 21，再找它的 slot 1，就能拿到格子 43 的操作数；这里只查位置，不执行指令。 | 24 | 0 | 0 |
