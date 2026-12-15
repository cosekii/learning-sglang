# 第 19 章评分卡 · Answer cards and sessions（答案卡与会话）

日期：2026-12-15。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。本卡只记录协调固定 `8f6259568677`（实现 `8a957515dcf2`）的 Steps 4／5／6 与相邻接缝，不扩其他步、后续提交或全章。

## 2026-12-15 协调固定复审 · Voxt-186 标题身份与 Steps 4–6 手机布局

**Steps 4／5／6 与各自相邻接缝均 scoped NO-GO：易读各 12/12，原十二项各 23/24，内容洞各 0，最终显示洞各 1。** Step 5 的自动标题、模型概括与自定义名字身份已经闭合，**Voxt-186 关闭**；共享手机纵向阅读断裂另记 **Voxt-214（P2）**。Voxt-207 与 Voxt-213 保持独立，不并入本范围。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 切换会话时，原来那张卡还在自己的会话里；还在写的回答也会留在原会话继续写完。 | 23 | 0 / 1 |
| 5 | 12 | 第一条指令先当头，模型再概括成 `Tuesday reply`；你改成 `Ann reply` 后，自动标题不会把它换掉。 | 23 | 0 / 1 |
| 6 | 12 | 历史开着，重启能按保存的会话和卡片记录重建；历史关着，退出 Voxt 时会话结束。 | 23 | 0 / 1 |

- 固定 build **137 页**；transcript 双跑逐字一致，SHA-256 `eec523290866dad9efb644bf858f6e5145842b9ec94744bc67da2648db5a0f47`；六步 deep-check、目标 readability、zh-check 与 Step 5 英中 360／390／430 px mobile 全过。
- 机制审计 `failures=[]`：Step 4 **6 entries／36 states**、Step 5 **6／30**、Step 6 **6／36**；冻结相位负控分别抓到 **4／5／6**。Step 5 最低桌面字号 **10.131 CSS px**。相位 3 保留自动标题 `Tuesday reply`；相位 4 显示 `Ann reply (your name)`／`你起的名字`，符合公开 `origin/main=8a4d7d78eadf` 的标题优先级。
- 手机矩阵 **36 cases** 均出现真实几何失败：Step 4 caption **1234.56–1455.30**、controls **1432.73–1653.47**；Step 5 caption **1126.97–1324.36**、controls **1325.14–1522.53**；Step 6 caption **1152.80–1355.80**、controls **1398.16–1601.16**，均超出 844 px 首屏。中文与英文 390 px 代表终相图已目检。旧探针的 `automatic-title history absent from final explanation` 与当前展示模型不符，属于 stale assertion，不计产品失败。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2230-review/fixed-review.md`、`phone-matrix/report.json`、`audit-s5-corrected/report.json`。
