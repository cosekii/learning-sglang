# 第 32 章评分卡

## 2026-12-17 ML-241 Step 5：E10 副本定位到 dispatch（待协调固定复审）

- **范围**：只修 Step 5 及 Step 4→5 接缝，不改其他步、其他章或其他书。保留三张 EPLB 映射和 global 分支边界。
- **消费链**：六相依次展示 `phy2log → logcnt → log2phy → r0/r1 定义 → E10 r1 定位 → dispatch x`。`logcnt[E10]=2` 证明 `r=1` 合法，`log2phy[E10,1]=p10`，`⌊10÷2⌋=5` 定位 GPU5，`phy2log[p10]=E10` 复核后，构造的 dispatch 才把激活 `x` 送到该副本。
- **构造边界**：E10 路由和 `x` 是新构造消费例，不是 EPLB 自己执行 dispatch 的声明。Ch.29 Step 3 只提供同类型接口对照，不是同一请求。
- **独立 reviewer**：首轮指出 caption 对象、`r=1` 定义、GPU5 算式、中文标签和手机面板边界五个问题；修复并补面板断言后，general reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞**，must-fix 0。pstack-reviewer 因配置模型不存在未运行。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml241-audit/step5.json` 为 **16 entries／86 stage states、8 deep states、`failures=[]`**，覆盖英中桌面、英中三宽手机、direct／previous／reduced 和双语抽屉。最低可见字 **10.32625 CSS px**，手机 controls 最大底边 **838.390625 < 844**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `c0985ba35cc13993699e2975f8470e7e49d9466aad13b03ade2cc9507d125be9`、5 steps、0 flags；Step 5 readability **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文及 Step 5 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。代表图 `.bot/out/ml241-final-phone/s5-zh.png`；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实 EPLB／dispatch／模型／GPU、真实儿童冷读、辅助技术和全站回归未运行。ML-241 保持开放，新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 5 | 12 | router 选 E10 的第二份副本，三张表一起找到 GPU5 的 p10，dispatch 再把 x 送过去。 | 24 | 0 | 0 |
