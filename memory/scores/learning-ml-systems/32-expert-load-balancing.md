# 第 32 章评分卡

## 2026-12-21 ML-259 Step 3：持续更新候选记录与固定运行时并列例（待协调固定复审）

- **范围**：只修 Step 3 及 Step 2→3→4 接缝，不改其他步、其他章或其他书。两个 P0 与 ML-251、ML-253～258 已有本线修复材料，不重复返工；ML-154、ML-125、ML-241 和 ML-263 不在本单元。
- **记录链**：六个相位依次展示初始候选、第一轮选择、同一行 `logcnt:1→2` 与分数更新、第二轮选择、第二行更新、并列例与合计。N0 第二轮使用 `61 104 82.5 39 4 73`，选 E4；N1 使用 `56 91.5 86 90 132 40`，选 E1。手机末相和 reduced-motion 也保留这两组候选分数及 `max=104→E4 1→2,52`、`max=132→E1 1→2,66`。
- **固定运行时**：直接执行 `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d` 的 `eplb.py`，PyTorch 2.16.0 CPU 上，`weight=[104,104,40]`、`logcnt=[1,1,1]` 的 `.max(dim=-1).indices` 返回 0。空 `[1,0]` 在无新增副本时返回三个空张量，新增一个时抛出指定 `IndexError`；三个零权重返回 index 0 和 `logcnt=[[2,1,1]]`。这些结果不推广为跨设备或跨版本规则。
- **独立 reviewer**：首轮给 NO-GO，指出手机 reduced-motion 缺第二轮候选证明，以及 deep 缺空集和零输入边界。补齐后，同一 reviewer 终审 **Step 3 与相邻接缝 scoped GO：易读 12/12、原十二项 24/24，内容洞／最终显示洞／中间显示洞均 0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml259-replication-audit/report.json` 为 **29 entries、83 stage states、64／64 次机制转变、3 个 reduced-motion 状态、8 个双语抽屉状态、2 个接缝状态，`failures=[]`**。最低可见 SVG 字 **10.32625 CSS px**，手机 controls 最大底边 **833 < 844**。负控把 E5 在相位 2 的错误预期设为 `logcnt=1`，得到 **2 条预期失败**。
- **硬门**：build **149 页**；transcript **5 steps、0 flags**，双跑同 SHA-256 `545380f7f105ae6e5bbc1483cf48e95499d4c8d836dc93fa25ba1df352756c30`；Step 3 readability **0 mechanical problems**；英文章节及中文 Step 3 三宽 mobile 均 **no layout breaks**；deep-check **ok（5 steps）**；zh-check **all clear**；`git diff --check` 通过。
- **冷读范围与边界**：`sequential: all previous ready chapters + current transcript`。代表图 `.bot/out/ml259-replication-audit/s3-zh-390-direct-p5.png`；当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过，呈现结论来自实际 DOM、相位和几何探针。真实儿童冷读、真实 EPLB 服务／模型／GPU、辅助技术和全站回归未运行。ML-259 保持开放，新增／关闭协调 finding **0／0**。

| 步／接缝 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 |
|---|---:|---|---:|---:|---:|---:|
| Step 3（含 Step 2→3→4） | 12 | 每组先复制最忙的 expert，把它的副本数从 1 改成 2，分数减半，再用这个新分数选下一份。 | 24 | 0 | 0 | 0 |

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
