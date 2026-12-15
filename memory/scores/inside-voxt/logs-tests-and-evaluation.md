# Chapter 16 Scorecard · Logs, Tests, and Evaluation

日期：2026-12-15（协调固定 `1ad393dc28d8` 的 Steps 3／6 scoped 复审）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

## 2026-12-15 协调固定复审 `1ad393dc28d8` · Steps 3／6

**Steps 3／6 均 scoped NO-GO：各易读 12/12、原十二项 23/24、0 内容洞、1 显示洞；新增 Voxt-212（P2）。** 不扩其他步、后续提交或全章。

| Step | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3 | 12 | 每次都是同样 31 段录音；没有字典答对 7 个，有字典答对 4 个，所以多改对 3 个。 | 23 | 0 / 1 | NO-GO |
| 6 | 12 | 同一批评测可逐次重跑，字典让本例少错 3 个；但图和阅读顺序还需修。 | 23 | 0 / 1 | NO-GO |

- **Voxt-212**：英文桌面 Steps 3／6 的红框边穿过解释文字；英文 390 px Step 3 的 `29 + 2 = 31 fixed recordings · the same ones every run` 与 `without 4 / 10 · the dictionary lands +3 more` 越出所属盒子；中文 390 px Steps 3／6 的舞台→caption→controls 纵向阅读仍断裂。
- 内容已核对：**31** 段固定录音逐次相同；字典 **7/10 → 4/10**，改善为 **3** 个。该内容正确不抵消显示洞。
- 固定 build **137 页**；transcript 双跑同 SHA，目标 readability／deep／zh／英中三宽 mobile 全过。Ch.11／Ch.16 着陆审计 **12 entries**，最低 **10.03071933962264 CSS px**；唯一 case-level failure 为英文 390 px Step 3 out-of-bounds，退出 1 是产品几何失败。
- 后续 `c071696b`、`e895a6f2`、`fc972789` 不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2100-review/fixed-review.md`、`voxt185-landing/report.json`。
