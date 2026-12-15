# 第 17 章评分卡 · Rewrite and Translate

## 2026-12-15 协调固定复审 `a18179f4` · Voxt-160 rev2 Step 6

**Voxt-160 的 Strict 分支机制子项关闭；Step 6 scoped NO-GO，易读 12/12、原十二项 23/24、内容洞 0、最终显示洞 1。** 重试保留第一份回答、照抄回显与最终失败检查已画成三条汇合路径；保留首答不是成功的替代终点，三条路都到 `FAILED · no insert`。中文 390 px 手机的 caption 和 controls 仍落到首屏之外，与 compose Step 7 的同类问题继续由 **Voxt-160** 记录，不并入 Voxt-195。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 6 | 12 | 请求失败、保留首答和收到照抄回显都要过同一个最终检查；检查仍失败，就不插入文字。 | 23 | 0 / 1 |

- 固定 build **137 页**。桌面与中文 390 px 手机的六相记录均保留 `first answer kept`、`same echo back`、`same final check`，终相均为 `FAILED · no insert`；焦点框几何通过。手机残余为 controls bottom **1507.69**、document height **1559**，视口高 **844**。
- 本 verdict 只覆盖 Voxt-160 rev2 的本步和 Strict 机制，不扩成全章 GO；后续 Voxt-161／162 提交和活跃 dirty 不继承。既有 Voxt-52／41 记录保留。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-0750-review/fixed-review.md`、`voxt160-states.log`、`voxt160-probe.log`。

## 2026-12-03 协调固定复审 `b8b6dcc4` · Voxt-52

**Voxt-52 关闭，Step 2 恢复 24/24 定点 GO。** 共享 LoopProgress 按 live CTM 保持 11 CSS px；把 `aria-hidden` 装饰标签重新纳入文字集后，独立舞台矩阵仍为 **54 状态、48/48 机制转变、26 截图、`failures=[]`**，最低 **10.130859375 CSS px**，drawer **8 状态、0 failures**。此前已通过的翻译、读取顺序、ARIA、内容和手机布局不倒改。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 | 最差项 |
|---|---:|---|---:|---:|---|
| 2 | 12 | 先读选中的文字；读不到就复制，读完把旧剪贴板放回。 | 24 | 0 / 0 | — |

- 主线程实读英文桌面代表图，证据：`state/coord-1203-0857-b8b6/.coord/voxt52-stage-r1/` 与 `voxt17-s2-deep-r2/`。这是 Step 2 定点 verdict，不扩成整章 GO；后续提交和活跃 dirty 不继承。未跑真实 Voxt、模型、CI、GPU、全站回归、辅助技术或主人最终验收。

## 2026-12-01 协调固定复审 `86649f6870dc` · Step 2

**Voxt-41 关闭；Step 2 因 Voxt-52 的共享 `loops` 小字仍为 23/24 NO-GO。** 主线程独立冷读为 R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **23/24**，内容洞 **0**、显示洞 **1**。R1 复述：「先让系统读选中的文字；读不到有效文字时，再用 ⌘C 复制，读完把旧剪贴板放回去。」

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 | 最差项 |
|---|---:|---|---:|---:|---|
| 2 | 12 | 先读选中的文字；读不到就复制，读完把旧剪贴板放回。 | 23 | 0 / 1 | 原 #4：Voxt-52 共享 `loops` 小字 |

- 中文操作说明、Path 2 面板、retry 行、停止时最后读取、长选区 1,500 ms 和 Steps 1／6 手机 ARIA 均通过目标复核。Voxt-41 的原缺陷已消失，Steps 1／6 不另发完整步分。
- 独立矩阵包含 Step 2 **72 状态、8 个末相**，以及 Steps 1／6 手机 ARIA **20 状态、4 个末相**。目标翻译、几何、ARIA、页面容纳和未裁切手机全页图通过。
- 英文桌面 direct／previous 各九相的共享 `loops` 均为 **9.6484375 CSS px**，低于 10 CSS px 门，共 **18 条失败**。这些失败只归 Voxt-52，不能写成目标步完整 EVAL 全绿。
- 固定快照通过 **79 页 build**、六步 transcript／deep／zh、Step 2 readability、英中三宽度 mobile 和 diff check。transcript SHA-256 `e7b06c8e87c5d2f6f13bbbf2b61402a75d65c095c4ab2b777c9e6a7e1e30d33b`。
- 证据：`state/coord-1201-1252-866/.coord/voxt-target/`。两次只读冷读子代理均因 API key 未授权而失败，未计证据；主线程已冷读并实读代表图。未跑真实 Voxt、模型、CI、全站回归、辅助技术或主人最终验收。
