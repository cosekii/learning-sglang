# 第 41 章评分卡

## 2026-12-16 ML-207 Step 2：legacy 与 v2 的同布局对照（待协调固定复审）

- **范围**：只返工 Step 2 的两条加载路径对照；Step 3 另缩短一个被回归审计检出 2.36 px 越界的手机动作行，不改机制。ML-208 不在本单元处理，其他书不改，本章保持 `ready:false`。
- **机制与来源**：legacy 一栏展示 `stacked_params_mapping`、`.q_proj/.k_proj/.v_proj → .qkv_proj`、shard ID 和 `weight_loader(...)`；v2 一栏展示 `LlamaAttention.load_weights`、`STANDARD_QKV_MAPPING`、`StackedParamsDispatch.try_load` 和 `try_load → qkv_proj`。两栏逐相处理同一 Q/K/V 记录，最终都落到 Q `0–2,047`、K `2,048–2,559`、V `2,560–3,071`。手机把两条路径放进同一张卡，保留相同行段与 `stacked_params_mapping`。`weight_loader_v2` 内部不展开。
- **冷审整改**：general reviewer 初审 NO-GO，指出 deep 所称的 `stacked_params_mapping` 在手机舞台上缺席，违反跨视口一致性。把手机表头补为 `LEGACY TABLE · stacked_params_mapping` 并加入终相可见断言后，同一 reviewer 终审 **GO**：Step 2 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。finding 保持开放，真实儿童冷读未运行。
- **回归与动画证据**：Steps 1／2 各 **15 entries、67 stage states（含 2 reduced）＋8 deep states、failures=[]**；Steps 3／4 各 **106 stage states（含 2 reduced）＋8 deep states、failures=[]**。Step 2 为 **M=1／S=0／F=0／X=0**，最低桌面字 **10.130859 CSS px**、手机字 **10.208333 CSS px**，controls 最大底边 **835.65625 < 844**。覆盖 direct／previous、英中桌面、英中三宽手机、reduced motion 和双语抽屉。
- **硬门**：build **137 页**；临时 ready 生成后恢复 `ready:false` 和 transcript roster，transcript 连跑同 SHA-256 `1ab434c4fbb0346a43e0ee4173b4b5c3e395dae49bd62a593913c99df466ba1b`、4 steps、0 flags；readability **0 mechanical problems**；draft-aware deep-check **ok（4 steps）**；zh-check **all clear**；全章英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml41-audit/s2-zh-390-direct-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实模型／checkpoint／GPU、辅助技术和全站回归未运行。下一合格 P1 为 ML-208。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 2 | 12 | 两条加载路径把 Q、K、V 放进相同的三段行。 | 24 | 0 | 0 |

Steps 1／3／4 只重跑回归，不在本单元重新评分；既有机制不变。
