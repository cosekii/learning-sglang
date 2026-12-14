# 第 15 章评分卡 · Meeting Summary and Export

## 2026-12-14 协调固定复审 `880e5820a7c5` · Steps 5–8 与相邻接缝

**Voxt-154、Voxt-178 关闭；Step 6 定点 GO，Steps 5／7／8 定点 NO-GO；不扩成 Step 9 或全章 verdict。** 新增 **Voxt-181／182（均 P2）** 分别跟踪 Step 5 与 Step 7 的手机纵向断裂；Voxt-179 继续跟踪 Step 8 英文桌面小字，Voxt-180 与此前 Step 9 NO-GO 不变。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 5 | 12 | 九个短答案先按三份分组再总结，最后只剩一段；4,000 字是 app 自己设的上限，不是模型的上限。 | 23 | 0 / 1 |
| 6 | 12 | 标题单独存一列；正文、待办和保存时间装进总结 JSON，模型答案里的 content 和 todo_list 会换成 body 和 todos。 | 24 | 0 / 0 |
| 7 | 12 | 短稿全取，整场问题取首尾，其余按问题词出现次数取前三；同分先取靠前的窗，第一次提问没有旧问答可带。 | 23 | 0 / 1 |
| 8 | 12 | 复制和导出读同一份存稿；复制放纯文本，保存可写 txt 或 md，翻译行也一起保留。 | 23 | 0 / 1 |

- Step 5 中文 360 px 有 `答案裁到 4,000 字` 与上限说明碰撞，中文 360／390／430 px controls bottom 分别为 **1081.953125／1143.953125／1190.15625 > 844**；Step 7 对应为 **1017.390625／1073.390625／1111.59375 > 844**。两步各记一个 scoped 显示洞。
- Step 6 的存储映射、标题列、总结 JSON 与 `generated_at` 毫秒时间均闭合，**10 rows、0 个 scoped 失败行**。Step 8 手机纵向问题已修，只剩英文桌面 **9.781519396551724 CSS px** 小字，Voxt-179 不关闭。通用门的通过不覆盖扩展探针。
- 固定审计共 **50 rows、40 个原始失败行**；其中 Step 7 的 top-3／首次历史／pre-cut fixture 断言经固定 transcript 逐项复核为 stale-harness，实际 `w3/w5/w6`、首次无旧问答与预切窗说明均在图上，不记内容洞。
- 固定 build **137 页**、目标 readability／deep／zh／mobile 与存储／ARIA／机制门通过；transcript 两次 SHA-256 同为 `a200ca866074aa8ca19ec44bec5581ddebde64111d51ed5f56b2c34e69cf284d`。
- 证据 `state/coord-1214-1121-review/fixed-review.md`、`voxt154-audit-full/`。独立冷读因 API key 未运行；真实儿童冷读、真实 Voxt／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `936748a416fd` · Steps 6／8／9 与相邻接缝

**Voxt-154 的存储映射子项已修复，finding 保持开放；Steps 6／8／9 均定点 NO-GO；不扩成其他步或全章 verdict。** 新增 **Voxt-178／179／180（均 P2）**，分别跟踪各步的手机纵向断裂、英文桌面小字和 fallback 裁切。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 6 | 12 | 会议总结存成标题、正文、待办和生成时间；时间用毫秒记下，导出时再变成人能读的日期。 | 23 | 0 / 1 |
| 8 | 12 | 复制和导出拿的是已经存好的总结；剪贴板能不能用要单独处理，不能把复制失败说成总结没存上。 | 22 | 0 / 2 |
| 9 | 12 | 没有纠正稿时就退回原稿，并明确告诉读者这次用的是退回内容；不能悄悄把原稿当纠正稿。 | 23 | 0 / 2 |

- 公开 Voxt `origin/main=40f0524db92e` 确认 `meetings.summary` JSON 为 `{title,body,todos,generated_at}`，时间戳为毫秒。Voxt-154 的存储映射内容洞闭合。
- 修正 stale-harness 后的固定审计 **30 rows、26 个失败行**。Step 6 中文 390 px controls bottom **1143.953125**；Step 8 为 **1285.078125**，英文桌面两处最低 **9.781519396551724 CSS px**；Step 9 为 **1285.21875**，六组 `corrected or not` fallback 裁切。
- 固定 build **137 页**、目标 readability／deep／zh／mobile、存储／ARIA／机制门通过；transcript 两次 SHA-256 同为 `a200ca866074aa8ca19ec44bec5581ddebde64111d51ed5f56b2c34e69cf284d`。
- 证据 `state/coord-1214-1011-review/fixed-review.md`、`voxt154-fixed-audit/`。后续 `880e5820` 材料留在 `voxt154-audit-880e-unreviewed/`，不继承本 verdict。独立冷读因 API key 未运行；真实儿童冷读、真实 Voxt／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `a12dafcd36b1` · Step 3 与 Step 2→3→4 接缝

**Voxt-153 关闭，Step 3 定点 NO-GO；不扩成其他步或全章 verdict。** 易读 **12/12**、原十二项 **23/24**、新增内容洞 **0**、最终显示洞 **1**；新增 **Voxt-177（P2）** 记录英中手机共享 `loops／循环` 标签与 Mac-local-model 说明碰撞。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 3 | 12 | 麦克风那 250 行先转完，就先纠正并存起来；系统那 1 行后转完，正式纠正时前 250 行直接用，剩下 1 行再问。 | 23 | 0 / 1 |

- 首次定义、250 行麦克风＋1 行系统构造例、整批复用条件、失败重问、回声剔除、总结读存稿和两个提案状态均已闭合。drawer 明确写出整批每一行都在纠正表中才可复用；transcript-only 冷读的对应候选缺口经实读驳回。
- 原 #9「首屏完整可读」为 1/2，其余原项均 2/2。探针 **14 rows、6 个失败行**，全部归属同一个手机标签碰撞：英文 **28.41×5.42 CSS px**、中文 **22×5.42 CSS px**；桌面与 drawer 行通过。
- 固定快照通过 **137 页 build**、两次同 SHA 的 9-step transcript、Step 3 readability、deep／zh、英文整章与中文 Step 3 的 360／390／430 px mobile。transcript SHA-256 `e0355a9e576aebb27f1b01b17b0ffcdfcd618fea005b0c0ac1ed8a365af45a44`。
- 证据：`state/coord-1214-0821-review/fixed-review.md`、`voxt153-probe/report.json`，代表图 `voxt153-probe/zh-phone-s3-direct.png`。真实儿童冷读、真实 Voxt／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-01 协调固定复审 `86649f6870dc` · Step 3

**Voxt-42 关闭，Step 3 定点 GO；不扩成整章 verdict。** 主线程独立冷读为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、新增内容洞和显示洞 **0**。R1 复述：「总结重读存好的终稿，每窗 12,000 字；这个 145 字的例子用一窗，交回标题、正文和待办。」

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 3 | 12 | 总结重读终稿；145 字用一窗，交回标题、正文和待办。 | 24 | 0 / 0 |

- 英中 ARIA 已包含 corrected／recognized 回退、每段答案裁到 4,000 字和主要语言。手机保留完整记录与 JSON，说明行均落在面板内。
- 独立 **50 状态、10 个末相、`failures=[]`**，最低 **10.130859375 CSS px**。五条记录和四个换行在手机 DOM 中复算为 **145**，与台上 `145 ≤ 12,000 字 → 1 个窗` 一致；未裁切手机全页图通过。
- 固定快照通过 **79 页 build**、六步 transcript／deep／zh、Step 3 readability、英中三宽度 mobile 和 diff check。transcript SHA-256 `6142f6fd6d6c2ef66eeca21e415f743e83f30504a876a3c8ea3f7cf7f541e3c3`。
- 证据：`state/coord-1201-1252-866/.coord/voxt-target/`，代表图 `voxt42-zh-390-direct-p4.png`。两次只读冷读子代理均因 API key 未授权而失败，未计证据；主线程已冷读并实读代表图。未跑真实 Voxt、模型、CI、全站回归、辅助技术或主人最终验收。

## 2026-12-14 协调固定复审 `b710b4cb46d7` · Step 1 与 Step 1→2 接缝

**Voxt-150、Voxt-151 关闭，Step 1 与 Step 1→2 接缝定点 NO-GO；不扩成 Step 2 整步或全章 verdict。** Step 1 易读 **12/12**、原十二项 **23/24**、新增内容洞 **0**、最终显示洞 **1**；新增 **Voxt-176（P2）** 记录共享 `motion-focus` 末相红框穿过可见文字。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | 会后稿子还可能认错名字，也没有总结；电脑先自动纠正再总结，提问和导出要你点。 | 23 | 0 / 1 |

- 动机、自动／点击边界和 `constructed` 的首次白话解释已经闭合；Step 1→2 保留同一份 Preeya→Priya 五行终稿、漏行识别原文和失败批次原文。原 #9「首屏完整可读」为 1/2，其余原项均 2/2。
- 固定快照通过 **137 页 build**、两次同 SHA 的 8-step transcript、Step 1 readability、deep／zh、英文全章与中文 Step 1 的 360／390／430 px mobile。transcript SHA-256 `002b1d72f7c196b2ade732c79263cd6a6b10c8898ca13b10eb3f4a01b16dcbed`。
- 定制探针 **12 rows**；普通文字重叠和 SVG 出界均为 0，但焦点框审计有 **10 个失败行**，全部归属同一个 `motion-focus` 穿字根因。代表图 `state/coord-1214-0631-review/shots/zh-390-step1-final.png`、`state/coord-1214-0631-review/shots/en-desktop-step1-final.png`。
- 证据：`state/coord-1214-0631-review/fixed-review.md`。独立 reviewer 的来源审查未使用浏览器，作者分数和模拟冷读均未采用；真实儿童冷读、真实 Voxt／模型／GPU、辅助技术和全站回归未运行。后续 `d39e68a7` 只算 Voxt-152 未审材料，不继承本 verdict。
