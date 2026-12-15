# 第 39 章评分卡 · Setup Guide

## 2026-12-15 协调固定复审 `2556134402f6` · Voxt-188 Step 2

**Voxt-188 关闭，新增 Voxt-211（P2）；Step 2 与 Step 1→2 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 不扩为其他步或全章 verdict。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 蓝色当前框会跟着 Continue／Back 移动；Skip 是跳过这一步，不是已经通过。 | 23 | 0 / 1 |

- 固定序列实测为 **Welcome → Permissions → Models → Permissions → Models**，动作依次为 `open, Continue, Continue, Back, Skip step`；末相 `skipped=1`、`passed=none`。公开 `obGo` 只移动并夹住步号，与台上机制一致，**Voxt-188 的 Current／Back／Skip 子项关闭**。
- **Voxt-211**：英文 430×844 下 Step 2 五相和 Step 1→2 入口的 controls 底边均为 **875.765625 > 844**，越出首屏 **31.765625 CSS px**。Step 1 replay badge 裁切继续归 **Voxt-175**，不重复计洞；后续 `5c3809ae`、`c8b03b69` 未审。
- 固定 build **137 页**；transcript 双跑均 **5 steps、0 flags**，SHA-256 同为 `c7c4a179c17a74be96d26cb55bbf9dfcc4cf0cf7ba2cc2950b99b93245315ece`；目标 readability／deep／zh／英中三宽 mobile 全过。
- 协调审计 **59 entries、40 Step 2 states、16 seam states、3 reduced-motion states**。58 条原始失败分诊为 **40 条过期探针断言＋18 条产品几何行**；除既有 Voxt-175 和本项 Voxt-211 外，Step 2 无文字交叠或越界，最低可见字 **10.760416666666666 CSS px**。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2020-review/fixed-review.md`、`d/sg188-coordinator-audit/report.json`。

## 2026-12-14 协调固定复审 `d023bdd690dc` · Step 1 与 Step 1→2 接缝

**Voxt-148 关闭，新增 Voxt-175（P2）；Step 1 定点 NO-GO，不扩为 Step 2 整步、Voxt-149 或全章 verdict。** Step 1 易读 **12/12**、原十二项 **23/24**、新增内容洞 **0**、最终显示洞 **1**。Step 1→2 双语接缝已复核，未另记接缝洞。

| 步 | 易读分 /12 | 分数 /24 | 内容洞 / 显示洞 | 结论 |
|---|---:|---:|---:|---|
| 1 | 12 | 23 | 0 / 1 | NO-GO：共享重播标签碰撞且未区分手动回放 |

- 隐私例外已闭合：台上写 `audio: this Mac, unless you pick remote`／「声音：默认留本机，选了远程才外发」，并区分文字地址、本机 History／录音与 Settings → Privacy。caption 和双语 deep 覆盖远程 ASR、配置语言模型两个外发例外及 Ch.4 Step 1、Ch.5 Step 1 回指；公开 `b287191d` 的 `Voxt/onboarding_steps.go:29-39` 支持该口径。
- Voxt-175：`replays／会重播` 与第一张权限卡及循环轨道碰撞；390 px 为 **9.3539／9.35341 CSS px**，430 px 为 **8.40129／8.40095**，中文桌面 **9.97571**。`opens once／只开一次` 指自动弹出，共享控件指手动回放；改为 `manual replay／手动重播` 或等效白话，给标签独立空间且至少 10 CSS px，不改变自动打开一次的行为。
- 固定快照通过 **137 页 build**、五步 transcript／deep／zh、Step 1 readability、英文全章与中文 Step 1 三宽度 mobile、范围 `git diff --check`。transcript 连跑两次 SHA-256 均为 `7524f77b8bff40ae3f400749fb62626fab501d888ae695c74cc13a422361528e`。
- 定制探针 **15 rows、failures=[]**，负控产生预期 **6** 个失败。修正后的可见文本审计 **20 rows、9 个失败行**，全部归属同一个 replay-label 缺陷；普通 mobile 与探针未覆盖该碰撞，不抵消实图和 DOM 几何。
- 已实读 390 px 英中 direct-final、双语 deep drawer 与分别加载语言后的英中 Step 2 图。Step 2 图 SHA-256：英文 `bd7eb11c4413a1bdbc47b50a59c22626e86ad26ae7c1fd985b33c92c5cb9095c`，中文 `09b115952c8f0354318dcf2c4c6a7a87ee10fc0558b6b9ae71c43fc0dcd2f34f`。
- 证据：`state/coord-1214-0351-review/fixed-review.md`、`fixed-audit.json`、`shots/390-en-direct-final.png`、`shots/390-zh-direct-final.png`。不采用作者混合隐藏 ARIA 与可见文本且未读图的满分自评；替代独立冷读因 API key 未授权而未运行。未跑真实儿童冷读、真实 Voxt／模型／GPU、辅助技术、全站回归或主人最终验收。
- 后续 `dd421123`、`22c4071f` 只算 Voxt-149 未审材料，不继承本 verdict，也不提前关闭 Voxt-149。


## 2026-12-15 协调固定复审 `1ad393dc28d8` · Voxt-175／211 跟进

**Step 2 与 Step 1→2 接缝仍 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。Voxt-175 与 Voxt-211 保持开放，Voxt-188 不 reopen。** 不扩其他步或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | Current 会跟着操作移动，Skip 是跳过而不是通过；但英文宽手机仍要往下找控制按钮。 | 23 | 0 / 1 |

- Step 1 重播徽标碰撞已修复，但标签仍是 `replays／会重播`，未区分手动回放；**Voxt-175 仅几何子项闭合，finding 开放**。
- 英文 430×844 Step 2 controls 底边仍为 **875.765625 > 844**，越出首屏 **31.765625 CSS px**，显示洞继续归 **Voxt-211**。
- setup 审计 **152 entries、`failures=[]`**，最低 **10.760416666666666 CSS px**；该探针未将 controls-bottom>844 列为失败，不抵消实测几何。固定 build **137 页**，transcript 双跑同 SHA，目标硬门全过。
- 后续 `c071696b`、`e895a6f2`、`fc972789` 不继承本 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／realtime session／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-2100-review/fixed-review.md`。
