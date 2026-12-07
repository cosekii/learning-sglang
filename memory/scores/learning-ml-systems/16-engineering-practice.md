# 第 16 章评分卡 · ML 16 Step 8 作者材料

日期：2026-12-07。本章新增 Step 8，原 Steps 8–9 顺延为 9–10。这里只给新步评分，Steps 1–7、9、10 不重打分；本文件不是协调 verdict，不记 `complete-under-EVAL`。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 洞数 | 最差的两条 |
|---|---:|---|---:|---:|---|
| 8 | 12 | 有权限的人可以让 CI 检查现在的提交；又推了新提交，就要检查新的那个。 | 24 | 0 | 无未决内容项 |

- general 只读 reviewer 按 `sequential: ML 16 Steps 1–10 transcript plus Step 7/8 deep dives and pinned public sources` 审查。首轮发现手机第三张卡与第一行公式相交；卡片高度由 50 降为 44，公式首行由 224 移到 228，审计新增文字与卡框相交断言。终审 **GO、remaining must-fix 0、内容洞／证据内显示洞 0/0**，R1–R6 **12/12**、原十二项 **24/24**。
- 内容范围：固定 `sgl-project/sglang@50ed4c0` 的 `run-ci` 要求、`/tag-run-ci-label` 只影响未来提交、`/tag-and-rerun-ci` 同时检查当前提交，以及课程的 push 后重验。旧文中的 `non-draft`／头提交批准归因已移除，指南链接改为该提交实际存在的 `docs_new/docs/developer_guide/contribution_guide.mdx`。
- 最终矩阵 **40 舞台状态＋8 drawer 状态、`failures=[]`**，最低字号 **10.899717514124294 CSS px**，手机控件底边最高 **842.96875 < 844 px**。PNG 未目检，未运行真实 CI、实际儿童冷读或主人最终视觉验收；新步保持未审材料。

## 2026-12-07 · Step 8 五项跟进

- 中英 caption 明确点名 `/tag-and-rerun-ci`；颜色说明改为「触发状态或操作」，手机也渲染短颜色说明并有断言。删除 `green`，用白话定义 label、受信任的人和有限 CI 机器。PUSH A→B 只保留一个 `body2Zh`，Z25 的原六问和非代码贡献改记 Steps 9–10。
- general reviewer 终审 **GO、remaining must-fix 0**，R1–R6 **12/12**、原十二项 **24/24**。transcript 双跑 SHA-256 均为 `8c384e3a8deb553bbcb0afe71b6a88eabe2f8e448ce972465c3e4d5e16c153fc`；审计脚本 SHA-256 `2ccd224d33a16673ac7829a62a839b7a78342bafeccea0047d2271ab14f0b33e`，报告 SHA-256 `2d97beef11d81d4637b3c9e9bb2d0f3f9b39d842d2b69fa373e8733deca44903`。证据边界不变。
