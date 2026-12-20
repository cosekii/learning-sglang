# 第 18 章评分卡 · Change a live session

## 2026-12-20 23:10 协调固定复审 `01e2442d91` · Omni-213

**Ch.18 Step 3、Step 2 回归与实际探测的 Step 2→3→4 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO。Omni-213 关闭；不扩其他步、后续提交或全章，Ch.18 保持 `ready:false`。**

| 范围 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 3（含 Step 2 回归与 Step 2→3→4 接缝） | 12 | model 是服务端工作节点，不是请求字段；候选里任一处非法就整次拒绝，合法重试才保存。 | 24 | 0 / 0 | GO · 协调固定 |

- 固定源码 `sglang-omni@ef7d3106e0aa0d900faf9151c34276e487d5becf` 的 `negotiation.py:64-94,347-355`：合并后的完整候选先统一校验；`model` 和 `type` 最后由服务端写入。图与白话保留「字段被拒绝 ≠ 请求字段消失 ≠ 工作节点更换 ≠ 历史清空」，未选字段不预设工作节点，非法 patch 不保存。
- 固定 build **145 页**，目标 readability、deep-check、zh-check、英文章节 mobile、中文 Step 3 三宽 mobile 与范围 `git diff --check` 全过。transcript 双跑均为 **4 steps、0 flags**，同 SHA-256 `9fce9c824b767d07cd7be93adecbeffb2b819f2f6ae5cd519820be8615b1eb5d`。
- Step 3 与 Step 2 回归审计各 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**；接缝探针 **2 entries、18 boundary states、failures=[]**。英中桌面／手机、direct／previous、reduced、deep 与接缝代表图已目检。
- 本轮两项固定复审合计新增／关闭 finding **0／2**；本项关闭 Omni-213。两个独立 reviewer 均因 `Invalid or unauthorized API key` 未运行；真实儿童冷读、真实 realtime session／模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2310-review/fixed-review.md`。

## 2026-12-20 22:40 协调固定复审 `ec7292be6b` · Omni-212

**Ch.18 Step 2 与 Step 1→2→3 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO。Omni-212 关闭；不扩其他步、后续提交或全章，Ch.18 保持 `ready:false`。**

| 范围 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 2（含 Step 1→2→3 接缝） | 12 | adapter 先收到新设置和样本数，返回后 runtime 才保存；B 下一次再读新设置。 | 24 | 0 / 0 | GO · 协调固定 |

- 固定源码 `sglang-omni@ef7d3106e0aa0d900faf9151c34276e487d5becf` 的 `runtime.py:250-262,295-317`：negotiation 产出 candidate/granted；adapter 接收 candidate 与 accepted_samples 并返回后，runtime 才保存内部 config/granted，再发出删去参考声音的公开副本。A 不重建，B 下一次读取新设置。
- 固定 build **145 页**，目标 readability、deep-check、zh-check、英文章节 mobile、中文 Step 2 三宽 mobile 与范围 `git diff --check` 全过。transcript 双跑均为 **4 steps、0 flags**，同 SHA-256 `14468ffd07aa5b97f37a5a2cb684a3e1b47c0e2fec805b60e5d2e3dfab44e86e`。
- Step 2 审计 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**。英中桌面／手机、direct／previous、reduced、deep 与接缝代表图已目检。已审 k1 `ec7292be6b` 出队；后续 k2 `30b1fcfb78` 只留 **ML-249 未审材料**，不形成 verdict。
- 独立 reviewer、真实儿童冷读、真实 realtime session／模型／GPU、辅助技术、公开 Python 测试和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2240-review/fixed-review.md`。

## 2026-12-20 21:40 协调固定复审 `0dae2f90a7` · Omni-211

**Ch.18 Steps 1／3／4、Step 2 回归及实际探测的 Ch.17 Step 5→Ch.18 Steps 1→2→3→4→Ch.19 Step 1 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO。Omni-211 关闭；不扩后续提交或全章，Ch.18 保持 `ready:false`。**

| 范围 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 1（含 Ch.17→18 入口） | 12 | 对外说话和服务器内部记账用不同名字；协议认识的字段，也要看这个 profile 准不准改。 | 24 | 0 / 0 | GO · 协调固定 |
| Step 2 回归 | 12 | A 先按旧设置构造，更新先保存，B 下一次才读新设置，A 不重建。 | 24 | 0 / 0 | GO · 协调固定 |
| Step 3 | 12 | 两个 patch 各有一个 profile 不准改的字段，所以温度仍是 0.8；第三次只改温度才保存成 0.9。 | 24 | 0 / 0 | GO · 协调固定 |
| Step 4（含 Ch.18→19 出口） | 12 | 文字的最多 token 数和每段声音的毫秒数不是一回事；回到同一个 S，A 后面才产生 B。 | 24 | 0 / 0 | GO · 协调固定 |

- 固定源码 `sglang-omni@ef7d3106e0aa0d900faf9151c34276e487d5becf`：`schema.py:134-160` 区分公开 `max_new_tokens_per_unit` 与 `max_new_tokens`；`generators.py:301-357` 在请求构造时使用内部 `max_tokens`；音频 `unit_ms` 保持时间粒度含义。
- 固定 build **145 页**，目标 readability、deep-check、zh-check、英文章节 mobile、中文 Step 2 三宽 mobile 与范围 `git diff --check` 全过。transcript 双跑均为 **4 steps**，同 SHA-256 `11f625a495102279a476ce8c8059b4b80814a3e515aa8985fb7bda1aa77acd4d`。
- Step 2 回归审计 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**；受影响步审计 **22 entries、114 stage states、6 deep states、failures=[]**；接缝审计 **2 entries、18 boundary states、failures=[]**。初版失败均为过期探针断言，修正后原页面全过，不记产品缺陷；英中桌面、手机、reduced、deep 与接缝代表图已目检。
- 已审 `0dae2f90a7` 出队；后续 `ec7292be6b` 与 k2 `090d2e04dd` 分别只留 Omni-212／ML-248 未审材料。独立 reviewer、真实儿童冷读、真实 realtime session／模型／GPU、辅助技术、公开 Python 测试和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2140-review/fixed-review.md`。

## 2026-12-20 21:00 协调固定复审 `fe16ff6d15` · Omni-210

**Ch.18 Step 2 与 Step 1→2→3 机制接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO。Omni-210 关闭；不扩其他步、后续提交或全章，Ch.18 保持 `ready:false`。**

| 范围 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 2（含 Step 1→2→3 接缝） | 12 | A 已按旧说明、0.2 和 64 构造；更新先存入 session，B 构造时才读新说明、0.8 和 128，A 不倒回重建。 | 24 | 0 / 0 | GO · 协调固定 |

- 固定源码 `sglang-omni@ef7d3106e0aa0d900faf9151c34276e487d5becf`：`generators.py:301-357` 在请求构造时序列化消息并读取 token 上限与 temperature；`runtime.py:250-317` 先应用更新、保存配置，再发出 `Updated`；`session.py:125-148,176-202` 在后续输入边界应用 pending replacement。台上构造、保存、下一次读取的顺序与源码一致。
- 固定 build **145 页**，目标 readability、deep-check、zh-check、英文章节 mobile、中文 Step 2 三宽 mobile 与范围 `git diff --check` 全过。transcript 双跑均为 **4 steps**，同 SHA-256 `f63fb14b7154e209502346d32bceb1610ba715ec7309a6b91c6b92fb510ad02f`。
- Step 2 审计 **18 entries、130 stage（含 2 reduced）＋16 deep states、failures=[]**；接缝审计 **2 entries、8 boundary states、failures=[]**。初版接缝断言的 6 条失败为大小写与中文措辞不匹配的 harness 问题，修正后原页面全过，不记产品缺陷。英中舞台、手机、reduced、deep 与接缝代表图已目检。
- 已审 k1 `fe16ff6d15 d6a9478afd` 与被取代的 Omni-204 行 `33399e4332` 出队；后者不形成 verdict，也不改变 Omni-204。独立 reviewer、真实儿童冷读、真实 realtime session／模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-2100-review/fixed-review.md`，代表图 `state/coord-1220-2100-review/omni210-audit/fixed-zh-390-direct-p7.png` 与 `state/coord-1220-2100-review/seam/zh-390-s2-final.png`。

## 2026-12-20 · Omni-200 作者返工：Ch.18→19 身份交棒

**作者材料，finding 保持开放，不转成协调 verdict。** Step 4 的常驻地图明确 S、当前模型输出 A、B 的模型输入 prompt、下一模型输出 B；章末问题改问 A、B 之前，S 创建时能覆盖什么，不再提前使用 `at open`。Ch.19 Step 1 回放同一个 S，而不是另起 session 或 utterance 标签。general reviewer 对 Ch.18 Step 4→Ch.19 Step 1 及后续身份链终审 **scoped GO：12/12、24/24、0 内容洞、0 最终显示洞**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4（含 Ch.18→19 接缝） | 12 | profile 上限要重启；回到同一个 S 的 open，A 是当前回答，下一 prompt 产生 B，TTS 停顿能设成 400 ms。 | 24 | 0 / 0 | GO · 作者材料 |

- 接缝审计 `.bot/out/omni200-seam-report.json` 为 **8 entries、failures=[]**，覆盖英中桌面与 360／390／430 px 的实际章链、地图身份、重启时点和双语 drawer。Ch.19 Step 1–3 审计及 Ch.18／19 全部硬门记录在同书第 19 章评分卡。
- Ch.18 transcript 双跑同 SHA-256 `277cb8886445055636bc34a55771dcf8d54cead8966f327149b04a1f9c372c50`、4 steps、0 flags；最终 build **145 页**，目标 readability、deep-check、zh-check、英文章节与中文 Step 4 三宽 mobile 全过。本章最终恢复 `ready:false`。
- 当前模型与 reviewer 均不能读取 PNG，未目检。真实儿童冷读、真实 session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4789** dev server，轮末关闭。

## 2026-12-18 协调固定复审 `f755fea11c` · Omni-170

**Ch.18 Step 4、Ch.19 Step 1 与 Ch.18→19 接缝 scoped GO：各 12/12、24/24、0 内容洞、0 最终显示洞。Omni-170 已审范围关闭；不扩 Ch.18 其他步、Ch.19 其他步、后续提交或全章。**

- profile 默认停顿仍为 200 ms；本 session 可设 400 ms 而不重启；修改服务器 profile 上限才重启。Ch.18 的 open-patch／session 链与 Ch.19 的 pending replacement、最终 `nodeRecap=true` 保留，接缝承接同一 session／override 对象。
- 固定 build **139 页**；目标检查 **16/16 rc=0**：Ch.18／19 transcript 各双跑、readability、deep、zh-check、英中指定步 mobile。transcript SHA-256：Ch.18 `9ef98cabcff12d3f22496164d0869deef3bcb11fdc09b12f6db3474d98e2604f`，Ch.19 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`。
- 固定 preview 的 Ch.19 Step 1：**10 entries、42 stage states、8 deep states、2 reduced states，failures=[]**；接缝审计 **8 entries、failures=[]**。
- 独立 source-review 子代理因 API key 未授权未运行；真实儿童冷读和真实 Voxt／SGLang-Omni／模型／GPU／session／部署／辅助技术验证未运行。证据 `state/coord-1218-0050-review/fixed-review.md`。

## 2026-12-17 · Omni-170 作者返工：Step 4 与 Ch.18→19 手机首屏

**作者材料，finding 保持开放，不转成协调 verdict。** 基线在英中 direct／previous 复现 6 个 360×800 controls 越界，底边均为 **810.8125 > 800**。Step 4 手机图由 310 缩到 **298 units**，下方面板与 recap 保持 14-unit 行距；Ch.19 Step 1 同步压缩。general reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4（含 Ch.18→19 接缝） | 12 | 改服务器 profile 上限要重启；S 创建时能把本 session 的 TTS 停顿设为 400 ms，不重启，profile 仍是 200 ms。 | 24 | 0 / 0 | GO · 作者材料 |

- `.bot/out/omni170-final/report.json` 为 **16 entries、64 stage states、failures=[]**，覆盖英中、1440／360／390／430、direct／previous 和首末机制状态。360×800 最大 controls 底边 **797.90625 < 800**，其余手机最大 **827.078125 < 844**，最低可见字约 **11 CSS px**。`.bot/out/omni170-after-seam.json` 另有 **8 entries、failures=[]**，双语抽屉与章间链接通过；reviewer 复验 normal／reduced-motion 终相完整。
- 硬门联调另发现 Step 2 中文桌面的两行代码重叠 1.53 px。第二行下移 2 units 后，reviewer 又发现它越出所属卡；把该卡由 64 扩到 **68 units** 后，英中底边余量分别为 **2.065／1.425 px**，下一张卡仍有约 3.4 px 间隔。`.bot/out/omni170-step2-final/final-report.json` 为 **18 entries、130 stage states、16 deep states、failures=[]**。字段、数值、相位和双语 deep 均未改。
- 最终 build **139 页**。Ch.18 transcript 连跑同 SHA-256 `9ef98cabcff12d3f22496164d0869deef3bcb11fdc09b12f6db3474d98e2604f`，Ch.19 为 `8ccbb0b61598f3bf71e8c712a2172da2b7fc9db4ce062c9605e8c4f81952462f`；目标 readability、deep-check、两章 zh-check、英文章级与目标中文三宽 mobile 均通过；`git diff --check` 通过。两章仅在 scoped 检查时临时 `ready:true`，最终恢复 `ready:false`。
- 代表图 `.bot/out/omni170-final/zh-360x800-direct-ch18.png` 与 `zh-390x844-direct-ch19.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 realtime session／服务器重启／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4325** dev server，轮末关闭。

## 2026-12-17 · Omni-163 作者返工：Step 1 手机与桌面卡片边界

**作者材料，finding 保持开放，不转成协调 verdict。** 本轮只修 Omni-163 的 Step 1 显示问题，不改 Omni-145 已关闭的设置交棒机制。general reviewer 初审 **NO-GO**，另发现手机消费者卡标题、`max_sessions` 和桌面英文说明也越出所属卡片。逐项修正并扩大全卡审计后，同一 reviewer 跟进终审 **scoped GO**：易读 **12/12**、原十二项 **23/24**、内容洞 **0**、中间相显示洞 **0**、最终显示洞 **0**。#1 保持 1/2，因为本章仍由 Ch.17 的问题开场，没有新的数字代价；#4 恢复 2/2。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.17→18 与 Step 1→2 接缝） | 12 | 新说明给下一次 prompt，新随机程度和 token 上限给下一次回答，服务器上限在重启后改变。 | 23 | 0 / 0 | GO · 作者材料 |

- A 卡扩到 50 units，定义缩为 `token = text piece · temperature = randomness` 并缩进；更新行和消费者卡重新排入同一个 **292-unit** SVG，不增加高度。
- 手机标题与 `max_sessions` 均留在各自卡内。桌面 `higher = more random choices` 缩为 `higher = more random`，不再越过回答卡。字段、数值、caption、相位和双语 deep 未改。
- `.bot/out/omni162-163-layout/after-163-v3/report.json` 为 **20 entries、0 failures**；reviewer 独立复跑 **56 states**，无负的 text-to-card 余量。最终 `.bot/out/omni162-163-layout/after-all-v2/report.json` 合并两章为 **32 entries、0 failures**。最低可见字约 **11 CSS px**，手机 controls 最大底边 **843.203125 < 844**。
- build **139 页**；transcript 连跑同 SHA-256 `9ef98cabcff12d3f22496164d0869deef3bcb11fdc09b12f6db3474d98e2604f`、4 steps、0 flags；Step 1 readability 0 mechanical problems；deep-check ok（4 steps）；zh-check all clear；英文全章和中文 Step 1 三宽 mobile 均 no layout breaks；`git diff --check` 通过。本章最终恢复 `ready:false`，transcript 索引不加入本章。
- reviewer 使用 DOM 与几何证据，未目检 PNG。真实儿童冷读、真实 session／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4971** dev server，轮末关闭。

## 2026-12-17 · Omni-194 Step 3 跟进：白话、同相记录与共享常量

**作者跟进，finding 保持开放。** 上一轮独立复审指出三处小问题：`schema-known` 没有白话、桌面 phase 4 的 u2 错误先于 u2 历史记录一相、两个 u2 卡片硬编码 128。本轮只修这三处，分数保持易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3 | 前两次更新各有一个字段不被允许，所以 temperature 仍是 0.8；第三次只改 temperature，才保存成 0.9。 | 12 | 24 | 0 / 0 | GO · 作者跟进 |

- 台上改为 `protocol knows field · not in profile list`，中文为「协议含此字段 · 不在 profile 清单」；双语 deep 和 MDX 同步为协议里有这个字段。
- 桌面 phase 4 现在同相显示 `ERROR · not_applicable` 与 `→ u2 rejected 0.8 → retry ?`；中文手机同相显示 `not_applicable · session.sglang.sampling` 与 `u1、u2 保持 0.8 · 重试 ?`。
- 桌面与手机的 `max_new_tokens` 都改从 `SETTINGS_UPDATED_MAX_TOKENS=128` 派生。DOM 探针同时确认两个视口没有 `schema-known`，且都显示 128。
- build **139 页**；transcript 连跑同 SHA-256 `c660a32ca00f1f48a507a08d96f75f6b9a55199952300f0cee33ed8297093035`、4 steps、0 flags；readability 4 steps、0 mechanical problems；deep-check 4 steps；zh-check all clear；全章英文及 Step 3 中文三宽 mobile 均 no layout breaks。最终恢复 `ready:false`，transcript 索引不加入本章。
- 代表图 `.bot/out/omni194-followup/s3-en-phase4.png` 和 `.bot/out/omni194-followup/s3-zh-390.png`。PNG 目检、真实儿童冷读、真实 session／GPU 和全站回归未运行。检查使用本树 **4971** dev server，轮末关闭。

## 2026-12-17 · Omni-194 可定位范围作者返工：Step 3 的完整 patch 准入

**作者材料，finding 保持开放，不转成协调 verdict。** 原 finding 的 Ch.24 坐标与 Magenta 内容不符；本轮只修 Ch.18 Step 3 已存在但未展开的 unsupported sampling 拒绝分支，不改 Ch.24，不处理未定位的 generation／policy update error。general reviewer 初审 **NO-GO（12/12、21/24）**，指出 schema-known 未上台、桌面文字出卡、手机 controls 越出首屏和颜色图例无对象。逐项修正后，同一 reviewer 终审 **scoped GO**：Step 3 与 Step 2→3→4 接缝均为易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3（含相邻接缝） | 12 | 前两次更新各有一个字段不被允许，所以 temperature 仍是 0.8；第三次只改 temperature，才保存成 0.9。 | 24 | 0 / 0 | GO · 作者材料 |

- u1 保留 `invalid_state · session field is frozen`。u2 新增协议里有、但 profile 不支持的 `max_new_tokens=128`，台上给出 `not_applicable`、`session.sglang.sampling` 和 `protocol knows field · not in profile list`。构造 profile 只允许 `temperature` 与 `max_new_tokens_per_unit`。两次拒绝都不保存其中的 temperature 0.9，u3 才产生 `session.updated` 并保存 0.9。
- 三次更新有独立 u1／u2／u3 身份，不再画成同一请求的三种结果。相位依次揭示 u1 拒绝、u2 拒绝和 u3 接受；reduced-motion 末相保留完整因果链。每张请求卡保留橙色请求标记，拒绝色块只在有拒绝对象时出现。
- reviewer 复核 **32 entries、144 Step 3 states、16 deep states**：英中 × 1440／360／390／430 × direct／previous × normal／reduced-motion。正常入口覆盖 phases 0–7，无文字重叠、SVG 出界、卡片越界、缺色对象或 controls 越出首屏；最大手机 controls 底边 **827.5 < 844 px**。双语 drawer 的 body／document overflow、公式和表格边界均通过。
- build **139 页**；Ch.18 transcript 连跑同 SHA-256 `8349f1987caa7a45362510cf1f8b2be564e982ecb5ce3d4aabcfa741add631be`、4 steps、0 flags；readability 4 steps、0 mechanical problems；deep-check 4 steps；zh-check all clear；全章英文及 Step 3 中文三宽 mobile 均 no layout breaks；`git diff --check` 通过。本章最终恢复 `ready:false`，transcript 索引不加入本章。
- 代表图 `.bot/out/omni194-final/s3-zh-390.png`，双语 deep 图在 `.bot/out/omni194-deep/`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 realtime session／服务器／模型／GPU、辅助技术和全站回归未运行。检查使用本树 **4969** dev server，轮末关闭。

## 2026-12-17 协调固定复审 · Omni-181 Step 2 scoped GO

**固定提交 `409199bfbff236b27488a39fc76133b5d1250ed3`；只审 Step 2 与 Step 1→2→3 接缝，不扩其他步、后续提交或全章。** Step 2 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，Omni-181 关闭**。

- 构造 profile 以 `ports.hot_settings={instructions,sampling}` 声明热更新能力；`supports_sampling_updates=true` 由声明产生，再写入 accepted record。运行中的回答 A 保持旧 sampling，新值经下一 prompt 进入回答 B；不把 negotiation 讲成任意实现的普遍保证。
- 固定 build **138 页**；审计 **18 entries、130 stage states（含 reduced-motion）、16 deep states、failures=[]**。真实儿童冷读、实时动画 pacing 和真实模型／GPU／session 验证未运行。

## 2026-12-16 · Omni-181 作者返工：Step 2 的 hot 声明到能力链

**作者材料，finding 保持开放，不转成协调 verdict。** general reviewer 首轮 **NO-GO（9/12、21/24）**，指出手机末相丢失下一 prompt 和 hot 缺少台上白话；二轮确认两项修复，只指出并行生成尚未完成的 transcript。重生成后，同一 reviewer 终审 **scoped GO**：Step 2 与 Step 1→2→3 接缝均为易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 2（含相邻接缝） | 12 | 服务器的规则清单允许这次修改，所以已经运行的回答 A 保持旧数值，下一 prompt 和回答 B 得到新值。 | 24 | 0 / 0 | GO · 作者材料 |

- 台上把 hot 解释为 session 打开后可改，并在这个构造 profile 中声明 `hot = ports.hot_settings = {instructions, sampling}`。第 2 相由 `sampling` 声明得到 `supports_sampling_updates=true`，第 3 相才写入 accepted record；不支持热 sampling 的 profile 可以拒绝修改。pinned `session_bridge.py:126-137` 与 `negotiation.py:33-59` 支持这条链。
- 手机保留同一机制。B 始终可见，下一 prompt 从第 5 相留到末相；末相和 reduced-motion 同时保留 `prompt: Answer in Chinese.`、B 和 accepted→B 回顾。双语 deep 的公式、图上说明和出处同步，短符号 $C_s$ 避免抽屉公式横向溢出。
- `.bot/out/omni181-hot-settings/after-final-evidence-report.json`：**18 entries、130 stage states（含 reduced）、16 deep states、`failures=[]`**，覆盖英中、1440／360／390／430、direct／previous。全部 18 个末相都保留下一 prompt。最低桌面／手机字 **10.975／10.568 CSS px**，deep 打开后的最低舞台字 **10.568**；手机 controls 最大底边 **840.8125 < 844**。计算颜色、卡片包含、文本重叠、SVG／页面／drawer 横溢和焦点返回均通过。
- build **138 页**；Ch.18 transcript 连跑同 SHA-256 `4f0b9b4126f2022d3783b9b654caa0b036a17b948610b84a23c1744d22cf4f24`、4 steps、0 flags；readability 4 steps、0 mechanical problems；deep-check 4 steps；zh-check all clear；英文全章 mobile 和中文 Step 2 mobile／字号门均 no layout breaks；`git diff --check` 通过。本章最终恢复 `ready:false`，`transcript/README.md` 不加入未 ready 章。
- 代表图 `.bot/out/omni181-hot-settings/after-final-evidence-zh-390-direct-p7.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、实时 pacing、真实 realtime session／模型／GPU、辅助技术和全站回归未运行。检查使用本树 4969 dev server，轮末关闭。下一单元按 owner rule 取最老无待审材料开放项；新增 P1 已处理到 **Omni-181**，P2 不插本轮。新增／关闭协调 finding **0／0**。

## 2026-12-16 协调固定复审 `ad57be89` · Omni-156 Step 4 与 Ch.18→19 接缝

**Omni-156 的机制范围关闭；Step 4 与 Ch.18→19 接缝 scoped NO-GO：易读 12/12，原十二项 23/24，0 内容洞，1 最终显示洞。共享手机首屏几何另记 Omni-170（P2），不扩其他步、后续提交或全章。**

- Ch.18 Step 4 把同一个 session S 和 `params.nodes.tts.sentence_pause_ms=400` 交给 Ch.19 Step 1；启动 profile 仍为 200 ms。S 创建时的 node override 与需要重启的 profile 上限已分清。
- 固定 build **137 页**；目标 readability、deep、zh、英中三宽 mobile 通过，transcript 双跑同 SHA-256 `9ccbf7f9831a22c10f8e3ba6e616d0c7d40d5091903f264e042fb3e10d15eba2`。
- 修正审计 **20 rows**。4 个 previous-entry-only 失败标签是探针导航 artifact：direct 与 previous 的实际几何相同，中文 390 px controls bottom **848.97 > 844**，两种入口均支持本 verdict；代表实图已目检。
- 后续 `48496f8f a265360b b5c51427` 只算未审材料，不继承本 verdict。独立 `4f13` 因模型不可用未运行且未换模型；真实儿童冷读、真实 realtime session／服务器重启／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0600-review/fixed-review.md`。

## 2026-12-16 作者跟进复审 · closing question 与 deep 指代

**作者材料，Omni-156 保持开放。** general reviewer 跟进终审 **GO，无剩余 must-fix**：Step 4 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

- closing question 改为 `What can S override when it is created?`，中文改为 `S 创建时能不用重启覆盖什么？`，不再提前使用 `at open`。双语 deep `Next` 明写 Ch.19 回到本步重启之前，本章 session 更新在第 2–3 步。
- `.bot/out/omni156-seam-report.json` 的 **8 entries、failures=[]** 覆盖英中桌面与三宽手机；Ch.18 Step 4 drawer 的 `.deep-body` 与 document overflow 均为 **0**，实际下一章链接和 Next 指代一致。
- build **137 页**；transcript 双跑同 SHA-256 `00ef8157615b35a89e8aff02ba9b36a759e3884111ba0094327e63902525dff2`；readability、deep-check、zh-check、英中三宽 mobile 全过。本章最终恢复 `ready:false`。

## 2026-12-16 作者 scoped 复审 · Omni-156 Step 4 与 Ch.18→19 接缝

**作者材料，Omni-156 保持开放，不转成协调 verdict。** general reviewer 初审为 Ch.18 Step 4 **11/12、22/24**，指出中文手机 recap 未翻译和末相文字相碰；修复后，同一 reviewer 终审 **GO**。两步均为易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4（含 Ch.18→19 接缝） | 12 | 改服务器上限要重启；回到 S 创建时，只改它的发声停顿不用重启，200 ms 变成 400 ms。 | 24 | 0 / 0 | GO · 作者材料 |

- Step 4 把第 1–3 步的构造 session 命名为 S，保留 `max_sessions 16→32` 需要重启的机制，末相追问 S 创建时能不用重启覆盖什么。Ch.19 Step 1 回到 S 创建时，而不是改写后续记录，用 `params.nodes.tts.sentence_pause_ms=400` 回答；profile 保持 200 ms，只有这个 session 的 TTS 停顿变为 400 ms。
- `.bot/out/omni156-seam-report.json`：**8 entries、failures=[]**，覆盖英中 × 1440／360／390／430。探针核对实际 Ch.18 下一章链接、Ch.19 上一章链接、双语 deep `Next`、S 的身份与时间顺序、全部可见 SVG 文本碰撞、文档横溢和 controls 首屏底边。
- build **137 页**；Ch.18 transcript 双跑同 SHA-256 `9ccbf7f9831a22c10f8e3ba6e616d0c7d40d5091903f264e042fb3e10d15eba2`，Ch.19 为 `7d357964358220d5bad834b50ba1e6be9c6cfa3968f758a314fe778ef36e2a50`；两章 readability、deep-check、zh-check、英中三宽 mobile 均通过。两章仅在 scoped 检查时临时 `ready:true`，最终均恢复 `ready:false`。
- pstack-reviewer 因配置模型不存在未运行，改用 general reviewer。真实儿童冷读、PNG 目检、真实 realtime session／服务器重启／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-15 协调固定复审 `e73bd35d` · Omni-145 Step 1 与 Ch.17→18 接缝

**Step 1 与 Ch.17→18 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 中间相显示洞。Omni-145 的内容交棒关闭；手机 phase 0 的设置说明与 A 卡边框相交另记 Omni-163（P2）。不扩其他步或全章。**

- 台上明确 `NEW CONSTRUCTED SESSION = this live conversation`，排除 Ch.17 的 `item_1` 与修复历史；正在运行的回答 A 保持 0.2，不被新值重写。末相正确保留 `Answer in Chinese.`、0.2→0.8、64→128 和 `max_sessions 16→32`。
- 英文 390 px phase 0 的 `token = small text · temperature = random choices` 穿过 A 卡下边框，中文同相也有对应相交候选；这是动画中间相显示洞，不影响末相内容结论。代表图 `state/coord-1215-1811-review/omni145-audit/18-session-settings-s1-en-390-p0-highlight.png`。
- 固定 build **137 页**；Ch.17／18 scoped readability、deep、zh、英中 mobile 通过，transcript 双跑同 SHA：Ch.17 `8998508ba9283dc8d968198e1f7ff0bdc10fd2b925f816059d3fee613d0ab6ba`，Ch.18 `cb05f092090fdbfc32496a2463ad388d399113d03e5c54f37b2f5190bb8ee66b`。独立审计 **58 states、0 hard failures**；上述问题由中间相实图确认，未被硬门空失败覆盖。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 realtime session／服务器重启／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1811-review/fixed-review.md`。

## 2026-12-15 作者 scoped 复审 · Omni-145 Step 1 与 Ch.17→18 接缝

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。复审曾指出 session 白话缺失、手机末相丢字段名和纵向布局洞；均已修复后复核。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1（含 Ch.17→18 接缝） | 12 | 下一次 prompt 用新说明，下一次回答用新的随机程度和 token 上限，下次服务器运行用新的启动设置。 | 24 | 0 / 0 | GO · Omni-145 作者材料 |

- 台上明写 `NEW CONSTRUCTED SESSION = this live conversation`，并排除 Ch. 17 的 `item_1` 与修复历史；跨章的只有候选设置的名字。手机用 `NEW SESSION = live conversation · no Ch. 17 item_1` 保留同一边界。
- 末相逐项回答 Ch. 17 Step 5：`instructions → next prompt`，`temperature` 和 `max_new_tokens_per_unit → next reply`，`server profile → next server run`。正在运行的回答 A 保持 0.2，不被新值重写。
- 手机把字段名和去向放进原有的三张消费者卡，保留 `Answer in Chinese.`、0.2→0.8、64→128 和 `max_sessions 16→32`。早相解释 token、temperature、scope 和 AI model，不把未解释的 LLM 缩写塞进紧凑布局。
- `.bot/out/omni145-audit/report.json`：共享审计为 **20 ordinary entries、46 stage states（含 6 reduced）＋16 drawer states，M=2／S=0／F=0／X=0，failures=[]**。最低可见 SVG 字 **10.80625 CSS px**，手机 controls 最大底边 **843.203125 < 844**。`.bot/out/omni145-seam.json` 另验证英中两种视口的章间链接，`failures=[]`。
- build **137 页**；transcript 连跑均 **4 steps、0 flags**，SHA-256 同为 `cb05f092090fdbfc32496a2463ad388d399113d03e5c54f37b2f5190bb8ee66b`；四步 readability 均 **0 mechanical problems**；deep-check **ok（4 steps）**；zh-check **all clear**；本章英文及 Step 1 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 本评分卡只覆盖 Step 1 与 Ch.17→18 接缝，不给 Steps 2–4 新的独立内容分。真人儿童冷读、PNG 目检、真实 realtime session／服务器重启／模型／GPU、辅助技术和全站回归未运行。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- 四步都改变设置记录、回答取值或服务器上限，正常模式继续显示 `loops／循环`；四步在 reduced-motion 下都隐藏徽标。底层设置生效机制未改。
- general reviewer 给第 13–18 章 **scoped GO**。本组审计 **82 entries**，本章占 **8 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
