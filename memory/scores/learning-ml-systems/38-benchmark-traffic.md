# 第 38 章评分卡 · 协调固定复审

## 2026-12-22 · lane k2 作者材料 · ML-261 Step 5 事件顺序与同相标题

**只记录 Step 5 与 Step 4→5→6 的可重跑作者证据，不转成协调 verdict，ML-261 留待固定复审；Ch.38 保持 `ready:false`。** 先前口头 reviewer 分数没有仓库内 artifact，本节不再引用它。下表是作者按 EVAL 复评，机制结论以逐相 DOM 断言为准。

| 范围 | R1 小学生复述 | 作者易读分 /12 | 作者原十二项 /24 | 内容洞 | 最终显示洞 | 中间显示洞 | 作者检查 |
|---|---|---:|---:|---:|---:|---:|---|
| Step 5 | B 经过 600 ms 失败，所以只用 A、C、D 的 300 ms；四个请求成功三个，整段仍用 1,800 ms。 | 12 | 24 | 0 | 0 | 0 | 通过 |
| Step 4→5→6 | 先看实际启动，再按完成和失败形成记录，最后把同一批记录交给客户端设置回顾。 | 12 | 24 | 0 | 0 | 0 | 通过 |

- 相位依次是 A 已成功／B 等待、C 启动、B 在 1,100 ms 失败且历时 600 ms、C 完成、D 启动、D 完成、median（中间值）、wall、throughput。样本依次为 `[300]`、`[300,300]`、`[300,300,300]`；最终 median **300 ms**、wall **1,800 ms**、throughput **1.67 requests/s** 不变。
- **同相标题跟进**：手机标题改由 `traceSuccessCount` 推导，依次为 `1 / 4 succeeded`、`2 / 4 succeeded`、`3 / 4 succeeded`，中文同步。新增断言在 `.bot/out/ml261-title-before/report.json` 复现 **28 条**「D 完成前泄露最终标题」失败；修复后 `.bot/out/ml261-audit/report.json` 为 `failures=[]`，phase 0–4 不再出现最终标题，phase 5 起才出现。
- `.bot/out/ml261-audit/report.json` 为 **12 entries、92 stage states（含 2 reduced）、78/78 状态变化记录、`failures=[]`**。direct 覆盖相位 0–8，previous 覆盖 0、2、5、6、7、8；最低可见 SVG 字 **10.760416666666666 CSS px**，手机 controls 最大底边 **837.546875 < 844**。78/78 只记录包含行动行的状态变化，真正的机制证据是逐相 START／END／OUTCOME／E2E、样本增长和标题相位断言。
- 最终 build **150 页**；transcript **6 steps、0 flags**，双跑同 SHA-256 `2e63af219c60ae4d01cdc44fdcc1c41820e3b010648e9c211f2832e56e4fc4ce`；Step 5 readability **0**；英文章节与中文目标步三宽 mobile 均 **no layout breaks**；deep-check **ok（6 steps）**；zh-check **all clear**；`git diff --check` 通过。
- 代表图 `.bot/out/ml261-audit/s5-zh-390-direct-p0.png` 与 `s5-zh-390-direct-p8.png`。当前模型不能读取 PNG，未目检或声称视觉通过；呈现结论来自实际 DOM、相位和几何探针。真实儿童冷读、固定外部实现的本次复核、真实 benchmark／GPU、辅助技术和全站回归未运行。

## 2026-12-14 · `5d333c45` · Step 5 的 ML-176 回归 scoped GO

**只评 Step 5 的请求结束时刻、E2E 样本和中位数修复，ML-176 关闭；不扩成其他步或全章 verdict。** 本范围易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

- 图为 `E2E = END − START`：A／C／D 各 **300 ms**，成功样本 `[300,300,300]`、median **300 ms**；B 在 1,100 ms 失败，不进入延迟样本，但总 wall time **1800 ms** 与 throughput **1.67 requests/s** 不变。
- 协调审计 **12 entries、38 stage＋2 reduced states、24/24 机制检查、`failures=[]`**；最低 **10.760416666666666 CSS px**，手机 controls 最大底边 **842.8125 < 844**。
- 证据 `state/coord-1214-1231-quality/fixed-review.md`、`ml176-audit/`。独立冷读因 API key 未授权未运行；真实 benchmark／GPU／部署验证未运行。

## 2026-12-08 · `ba6cbf7c` · 整章 scoped NO-GO

固定提交 `ba6cbf7c612babb457afb50e2bf0cee43d9789b5`。本卡只覆盖本章六步及相邻接缝，不扩到其他章，也不把作者的 `ready:true` 或 GO 当成协调 verdict。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞／最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 四个请求按构造间隔发出，完成时间由各自耗时决定。 | 24 | 0／0 | GO |
| 2 | 12 | 客户端最多让两个请求同时在途，完成一个才补下一个。 | 24 | 0／0 | GO |
| 3 | 11 | trace 用同一个重放起点算绝对目标，但 `slowdown = 1` 没有解释为原速、间隔不变。 | 23 | 1／0 | NO-GO · ML-146 |
| 4 | 12 | 实际开始减计划开始就是迟到；C 晚 60 ms 不会推迟 D 的目标。 | 24 | 0／0 | GO |
| 5 | 12 | 失败请求没有延迟样本，但整次 benchmark 的墙钟时间仍算吞吐分母。 | 24 | 0／0 | GO |
| 6 | 12 | 并发上限和 trace 时间可以一起用；记录计划、实际、迟到、成功数和总墙钟。 | 24 | 0／0 | GO |
| **全章** | **71/72** | 六步完整 transcript 冷读 | **143/144** | **1／0** | **scoped NO-GO** |

- **ML-146（P1，开放）**：Step 3 的 `slowdown = 1` 与 `target = replay start + trace time × 1` 只给符号和数值，没有告诉首次读者 `1` 就是原速重放、trace 间隔不变。首次出现处补一句白话，并用 `2 = twice the waiting time` 之类对照说明速度因子的作用；保留绝对目标公式。Step 3 的 R3=1，原十二项 #2=1，其余项满分。
- 固定 transcript 连跑两次，SHA-256 均为 `50bb7687cf61100b85b4d155e71c51f2846fad9ac309067150972e9b825e0816`，零 diff。build、六步 readability、deep／zh、英中 360／390／430 px mobile 与 `git diff --check` 全过。
- 审计为 **36 stage entries、168 stage states、48 deep entries、failures=[]**；census **M=6／S=0／F=0／X=0**；最低桌面字号 **10.291666666666666 CSS px**。代表图与完整证据存 `state/coord-1208-1430-ml38/`。
- 独立英文、中文与 reviewer 子代理因 API key 无效／未授权而未运行。本卡依据协调来源复核、完整 transcript 冷读、DOM／几何与截图，不声称独立双读者、真实儿童或主人最终视觉验收已完成。
