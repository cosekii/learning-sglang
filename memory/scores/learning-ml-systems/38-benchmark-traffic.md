# 第 38 章评分卡 · 协调固定复审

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
