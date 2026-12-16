# 第 11 章评分卡

## 2026-12-16 协调固定复审 `54fb356f`（含 `41fbd0d8`）· ML-194 Step 1

**ML-194 关闭；Step 1 与 Step 1→2 接缝 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** 不扩其他步、后续提交或全章。

- 讲清 ratio 从 `0.999975` 而非 1 开始，同分得到 `w = 1` 的对照、训练端给同一 token 的概率略小、`exp` 白话和两章回指均保留。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；transcript 双跑同 SHA `7dc159a7…34b6ea4`。
- 与 Ch.34 合计定向审计 **35 entries、123 stage states、24 deep states、88 mechanism transitions，failures=[]**，负控可检出；最低可见字 **11.298214285714286 CSS px**，手机 controls 最大底边 **841.046875 < 844**。
- 独立 `4f13` 冷读因本机无此模型且 LM Studio 端口未监听而未运行，未换模型；真实儿童冷读和真实模型／训练／GPU／辅助技术验证未运行。证据 `state/coord-1216-0500-review/fixed-review.md`。

## 2026-12-15 ML-194 Step 1：更新前的 ratio 为什么不是 1（待协调固定复审）

- **范围**：只改 Step 1 及 Step 1→2 接缝。台上保留 `0.999975` 的起点，新增同分得到 `w = 1` 的对照，并说明本例训练端给同一 token 的概率略小。桌面和手机都保留 `exp` 的白话解释、`e`、两章回指、差距和完整算式。
- **冷审整改**：pstack-reviewer 因配置模型不存在未运行。general reviewer 首轮 **NO-GO**，指出手机缺少 `exp` 白话解释，英中多个宽度 controls 越过 844。逐项修复后，同一 reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。这是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- **定向矩阵**：`scripts/ml194-audit.mjs` 与 Ch.34 合计 **35 entries、123 stage states＋24 deep states、88 mechanism transitions、failures=[]**。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 和双语抽屉；最低可见 SVG 字 **11.298214285714286 CSS px**，手机 controls 最大底边 **841.046875 < 844**，负控可检出小字。
- **硬门**：build **137 页**；transcript 连跑均 **7 steps、0 flags**，SHA-256 同为 `a6eb63edc4c07e945a9274487a3e0b029851cda319de022812084b7366c6aab2`；readability **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；本章英文及 Step 1 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。
- **边界**：代表图 `.bot/out/ml194-audit/ml11-s1-en-390-direct-p3.png` 和 `ml11-s1-zh-390-direct-p3.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；结论来自 pinned 来源、双语 transcript、真实 DOM、逐相几何和独立文本冷审。真实儿童冷读、真实模型／GPU／训练、辅助技术和全站回归未运行。ML-194 保持开放，下一合格 P1 为 ML-195。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 同一个模型两边给同一个词的分数差一点，所以更新时乘的是 0.999975，不是 1。 | 24 | 0 | 0 |
