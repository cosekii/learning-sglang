# 第 41 章评分卡 · Thinking level（思考档位）

## 2026-12-18 协调质量复核 · Voxt-261～264

- **Voxt-261（P1，开放）**：Steps 1–2 先回答档位改变什么、属于哪个功能，再讲服务默认与单次覆盖。
- **Voxt-262（P1，开放）**：Step 2 把 `off/on`、named effort、token budget 三类 ThinkModes 映射到菜单行；Low／Medium／High 不是所有服务的统一规则。
- **Voxt-263（P1，开放）**：Step 3 解释改档为何取消并重发，以及 segmented long text 中旧段落和半成品的状态。
- **Voxt-264（P1，开放）**：Step 5 与章末保留 Esc、同档幂等、无档位服务、恰好一个档位（实现要求 `len(llmThinkLevels)>1`）的完整 recap，并交代小标签／按钮和 answer cards 的对象。

以上分别来自 `voxt-1217-1603 C01+C02／C03／C04+C07／C05+C06+C08+C16`，Voxt-264 另合并 `voxt-1217-1326 C16`。只登记协调复核后的机制缺口，不继承报告严重度、读者分数、动画 census、呈现结论或 EVAL 提议；真实儿童冷读和真实 Voxt／模型／GPU／session 验证未运行。证据 `state/coord-1218-0050-review/quality-intake.md`。
