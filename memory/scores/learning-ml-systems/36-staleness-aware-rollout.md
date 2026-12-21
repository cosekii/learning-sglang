# 第 36 章评分卡

## 2026-12-17 协调固定复审 · ML-212 Steps 2–4／ML-214 Step 5 scoped GO

**固定 queued heads `61cc9b1331b2fce141a0e809a078ad79037c7254`、`d9bab9bae2f774d73d6820f190fba159ca522baa`、`fa29d1fdaccc62b042dfb6d3251f92033fa576e0`、`f552f493ed7b15052741fb49604aad976b7367af`；只审 Steps 2–5 及相邻接缝，不扩 Steps 1／6／7、后续提交或全章。** Steps 2–4 与 Step 5 各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO；ML-212／ML-214 关闭**。

- 固定 build **138 页**；替换探针 **24 states、failures=[]**。全章聚合审计余下 **18** 条失败全部属于范围外 Step 7 中文 390 px `tone key mismatch`，不据此否定本范围，也不新增 finding。
- 真实儿童冷读、实时动画 pacing 和真实训练／推理／模型／GPU 验证未运行。

## 2026-12-16 ML-211 Step 1 与 Step 1→2 接缝（待协调固定复审）

- **范围**：只返工 Step 1 及它进入 Step 2 的接缝，不处理 ML-212～216，也不扩评 Steps 3–7。Ch.37 保持 `ready:false`，ML-211 留待协调复审。
- **章首问题与地图**：舞台画出 `producer → admission gate → runner → results → trainer → weight update`。警告行写明：没有闸门，`A+R` 会在权重更新前不断增长。这里只承诺准入工作量上界，不推断训练损坏或最佳 `eta`。
- **首现定义与术语**：`A accepted` 是累计已接受的完成结果，`R running` 是已提交但未完成，`E enqueued` 是尚未运行的待提交输入。`B`、`C`、`eta` 在顶行有白话。全章统一使用 `concurrent left` 和 `version left`；Steps 1–2 不显示 `J`，Step 3 起写成 `J(rejected None)`。Step 2 的构造输入队列明确区分 `max_queue_size` 与 `C=10`。
- **动画与手机**：Step 1 共六相，容量计算与 t9 出现分成两相。手机保留同一地图、定义、任务 ID 和账本，以紧凑行显示相同记录。英文手机缩短章名 hook、Step 2 标题和四个相位说明，未删减机制。
- **独立 reviewer**：配置的 pstack-reviewer 模型不存在，改用 general 只读 reviewer。多轮整改后终审 **GO**：Step 1 易读 **12/12**、原十二项 **23/24**、内容洞 **0**、DOM／几何显示洞 **0**。唯一未满项是 #5 颜色图例 1 分，lane 标签有解释但没有独立 swatch key。R1：「8 个已准入任务占掉 12 格中的 8 格，还剩 4 格。」真实儿童冷读未运行。
- **定向审计**：Steps 1／2 共 **40 entries、264 stage states（含 8 个 reduced-motion states）、failures=[]**。全章审计为 **42 entries、336 stage states＋56 deep states、failures=[]**，动画步数 **7/7**。Step 1 最低可见字 **10.760 CSS px**；controls 底边在 780、844、900、932 px 视口分别不超过 **778.219、792.406、848.406、880.406 px**。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `319ef53627b6f7f6e452e0c7f4b5bf48afef2f11d794289d051dfebe58738780`、7 steps、0 flags；readability **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；本章英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml211-final-en/s1-final.png` 与 `.bot/out/ml211-final-zh390/s1-final.png`。本模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实 AReaL／训练／模型／GPU、辅助技术、实际儿童冷读和全站回归未运行。下一合格 P1 为 ML-212。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 8 个已准入任务占掉 12 格中的 8 格，还剩 4 格。 | 23 | 0 | 0 |

Step 2 只复核接缝与 t9 的入队、构造队列已满、成功重试序列，不在本单元重新评分。

## 2026-12-16 ML-212 Step 2 与 Step 2→3 接缝（待协调固定复审）

- **范围**：只返工 Step 2 及它进入 Step 3 的接缝。终态明确 t12 已提交、仍在 running、尚未 accepted，所以 `A=5`、`R=7`；手机保留 t9–t12 四张卡。Steps 3–4 的内容缺口留到各自提交。
- **手机纵向修复**：初评发现 900-unit 手机舞台把任务卡、caption 和控件挤出首屏。改为 302-unit 紧凑舞台，保留开始／当前计数、两项 capacity、动作、说明和卡片，不缩小文字。审计逐相新增卡片底边、caption 顶边和 controls 底边门。
- **独立 reviewer**：初审 **NO-GO**，易读 11/12，指出手机纵向阅读断裂；修复后同一 reviewer 终审 **GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。R1：「四个新任务（包括 t12）占满最后四格，仍在运行，所以累计接受数仍是 5。」
- **审计与硬门**：24 entries、168 states（含 reduced-motion）、`failures=[]`，覆盖英中、1440／360／390／430、direct／previous／reduced。英文 360 px 的 controls 底边为 778.22 < 780，中文 390 px 为 792.41 < 844。build 138 页；英中 Step 2 mobile、deep-check、zh-check、transcript、readability 全过。
- **证据边界**：代表图 `.bot/out/ml212-s2-final/s2.png`。本模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实 AReaL／训练／模型／GPU、辅助技术、实际儿童冷读和全站回归未运行。ML-212 保持开放。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 2 | 12 | 四个新任务（包括 t12）占满最后四格，仍在运行，所以累计接受数仍是 5。 | 24 | 0 | 0 |

## 2026-12-16 ML-212 Step 3 与相邻接缝（待协调固定复审）

- **范围**：只返工 Step 3 及 Step 2→3→4 接缝。t12 从 running 变为 rejected `None`，释放一格后由 t13 补上；被拒绝的 t12 卡一直留到末相，并保留 `t12 提交成功 → 拒绝并返回 None → t13 补入`。`None` 首现时解释为没有返回可用于训练的结果。
- **对象连续性**：接受 t6–t10 时，每相列出全部剩余 running ID 和累计 accepted ID。accepted 栏让最新任务在前，t10 末相可见；其余卡用 `+N` 标出，不再让当前移动对象消失。接受只改变任务位置，`A+R=12` 不变。
- **独立 reviewer**：初审 **NO-GO**，易读 10/12、原十二项 22/24，指出当前接受任务消失和 `None` 无白话。修复后同一 reviewer 终审 **GO**。整体验收又发现 reduced-motion 末相缺少 `None` 白话，改为常驻 t12 卡标签后，最终 reviewer 再次 **GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。R1：「t12 被拒绝后没有可训练的结果，空出一格让 t13 补上；其他任务完成后只换到 accepted 栏，不会多空出名额。」
- **审计与硬门**：24 entries、152 states（含 reduced-motion）、`failures=[]`，逐相验算 lane 完整成员、当前接受对象、`None` 白话、卡片／caption／controls 纵向边界。最低实测字约 10.76 CSS px。build 138 页；英中 Step 3 mobile、deep-check、zh-check、transcript、readability 全过。
- **证据边界**：代表图 `.bot/out/ml212-s3-final-v3/s3.png`。本模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实 AReaL／训练／模型／GPU、辅助技术、实际儿童冷读和全站回归未运行。ML-212 保持开放。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | t12 被拒绝后没有可训练的结果，空出一格让 t13 补上；其他任务完成后只换到 accepted 栏，不会多空出名额。 | 24 | 0 | 0 |

## 2026-12-16 ML-212 Step 4 与相邻接缝（待协调固定复审）

- **范围**：只返工 Step 4 及 Step 3→4→5 接缝。开账是 `11 份结果 = 10 份 accepted + t12 None`。`create_time` 最老优先选出 t1–t4，其余 7 份按排序放回；`[2,0,3,1]` 只改变选中项内部顺序，得到 `[t3,t1,t4,t2]`。pending 变为 7，累计 `A=10` 不变。
- **路径边界**：末相保留结果账、oldest-first 与 selected-only shuffle 的分工，以及 direct wait 构造例和 trainer 正常路径的区别。固定代码的实际调用链是 `PPOTrainer.train → actor.prepare_batch → active_submit_and_wait`，通常每次取一份并跳过 `None`；不声称生产统一 `wait(4)`。
- **独立 reviewer**：初审 **NO-GO**，易读 12/12、原十二项 23/24，指出误写不存在的方法 `PPOTrainer.prepare_batch`。修正后同一 reviewer 终审 **GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。R1：「系统取最老的 4 份结果，只打乱这 4 份，留下 7 份待取；accepted 总数仍是 10。」
- **审计与硬门**：24 entries、88 states（含 reduced-motion）、`failures=[]`，逐相验算完整 lane 成员、结果数和选中顺序。双语 deep 抽屉为 56 entries、`failures=[]`，含焦点、横向溢出、KaTeX 和表格检查。build 138 页；英中 Step 4 mobile、deep-check、zh-check、transcript、readability 全过。
- **证据边界**：代表图 `.bot/out/ml212-s4-final/s4.png`。本模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实 AReaL／训练／模型／GPU、辅助技术、实际儿童冷读和全站回归未运行。ML-212 保持开放。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 4 | 12 | 系统取最老的 4 份结果，只打乱这 4 份，留下 7 份待取；accepted 总数仍是 10。 | 24 | 0 | 0 |

## 2026-12-16 ML-214 Step 5 与 Step 4→5→6 接缝（待协调固定复审）

- **范围**：返工 Step 5 及相邻接缝，不扩评其他章。保留第一次 direct wait 的 `11→7` 待取账和 `[t3,t1,t4,t2]` 消费对象。ML-214 留待协调复审，下一合格 P1 为 ML-215，P2 的 ML-213 不插队。
- **事件顺序**：`actor.update_weights` 完成时仍为 `v=0,A=10,R=2`，7 份待取不变。t11、t13 随后完成，`A=12,R=0`。`set_version(1)` 把累计额度从 12 提到 16，capacity 在暂停中已为 4。独立的 resume 相只重新开放提交，仍有 7 份待取；下一相才把 t11、t13 接在旧 7 份后，得到 9 份。
- **接缝与呈现**：Step 5 末相和 Step 6 开相使用同一队列顺序。Step 6 改为提交占满额度、完成保持占满，不再把 capacity 0 归因于接受。两步都有桌面色块图例和手机逐栏色块，手机使用紧凑舞台保留全部记录。
- **独立 reviewer**：pstack-reviewer 因配置模型不存在未运行。general reviewer 初审 **NO-GO**（10/12、19/24），二审 **NO-GO**（12/12、22/24）；修复 resume 独立相、队列顺序、Step 6 归因、术语、中文语态、色块、transcript 和手机纵向后，终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、显示洞 **0**。R1：「只换好权重还不会增加名额；把版本从 v0 改成 v1 才多出 4 格，按“继续”后才又能交新任务，两份跑完的结果随后排到原来的 7 份后面。」
- **基线与终态**：`ml36-audit-ml214-before.json` 为 **747 failures**。最终 `ml36-audit-ml214-final.json` 为 **48 stage entries、304 stage states、16 deep states、`failures=[]`**，覆盖 Steps 5／6、英中、1440／360／390／430、direct／previous／reduced 和双语抽屉。最低桌面／手机字 **10.999989／10.760037 CSS px**；手机 controls 最大底边在 780／844／932 高视口分别为 **778.219／792.406／880.406**。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `22f10869e6879ccedc1bc9821cb55aaff873bf64601e357b06207772f33b498f`、7 steps、0 flags；readability 7 steps、0 mechanical problems；deep-check 7 steps；zh-check all clear；英中全章 mobile 与 Steps 5／6 中文字号门均 no layout breaks；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml214-desktop-resume/s5-en-resume.png`、`.bot/out/ml214-desktop-final/s5-en-final.png`、`.bot/out/ml214-phone-final/s6-zh390-final.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、实时 reduced-motion 切换、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 显示洞 |
|---|---:|---|---:|---:|---:|
| 5 | 12 | 换好权重不加名额；设成 v1 才多 4 格，按继续后才又能交新任务，两份结果随后排到旧 7 份后面。 | 24 | 0 | 0 |

## 2026-12-16 ML-215 Step 7 与 Step 6→7 接缝（待协调固定复审）

- **范围**：只返工 Step 7 的版本年龄账和 Step 6→7 接缝。保留第二次 direct wait、`[t7,t5,t8,t6]`、9 份待取、`A=16` 和 version 2 打开 4 格的既有顺序；不扩评其他步或其他章。Ch.37 保持 `ready:false`，不接前向导航。
- **构造 trace**：t1–t4 在 v0 生成并在 rollout v0 消费，lag 0；t5–t8 在 v0 生成并在 rollout v1 消费，lag 1；t9 在 v0 生成，到 rollout v2 仍待取，lag 2。t9 在 `set_version(2)` 从 lag 1 变为 2，已消费两组保留各自训练时的版本。台上、双语 deep 和 MDX 都标明这只是构造 trace，不证明一般 staleness。
- **动画与手机**：t5–t8 的 trace 在 `actor.ppo_update` 相位出现，t9 的版本年龄在 `set_version(2)` 相位变化。手机用紧凑布局保留同一账本、动作、结果 ID、完整三行 trace 和 t12 None 跳过规则；reduced-motion 直接到末相也保留完整因果链。
- **独立 reviewer**：general reviewer 初审 **scoped GO**，易读 12/12、原十二项 23/24，指出中文「只有消费时」措辞不清；改为「单靠消费」后，同一 reviewer 终审确认 **12/12、24/24、0 内容洞、0 DOM／几何显示洞**。R1：「拿走 4 份旧结果不会多出名额；第二次更新版本才多出 4 格，t9 还在等，已经旧了 2 版。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml36-audit/ml36-audit-ml215-final.json` 为 **48 stage entries、304 stage states、16 deep states、`failures=[]`**，覆盖 Steps 6／7、英中、1440／360／390／430、direct／previous／reduced 和双语抽屉。末相 trace 全部等于 `t1–t4:0:0:0|t5–t8:0:1:1|t9:0:2:2`。最低桌面／手机字 **10.212／10.760 CSS px**；手机 controls 最大底边在 780／844／932 高视口分别为 **769.609／792.406／880.406**。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `428c133c6a92205592b9e23f31d14782e35dd8369da993e1a6b694e85ed9e748`、7 steps、0 flags；readability 7 steps、0 mechanical problems；deep-check 7 steps；zh-check all clear；英中全章 mobile 与 Step 7 中文字号门均 no layout breaks；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/ml215-desktop/s7.png` 与 `.bot/out/ml215-phone/s7.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。finding 保持开放，下一合格 P1 为 **ML-217**，P2 的 ML-213／216 不插队。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 显示洞 |
|---|---:|---|---:|---:|---:|
| 7 | 12 | 拿走 4 份旧结果不会多出名额；第二次更新版本才多出 4 格，t9 还在等，已经旧了 2 版。 | 24 | 0 | 0 |

## 2026-12-16 协调固定复审 · ML-211

- 固定 `b769f4b4473f459ab1ebec9064e55a4ebe949a16`，只审 Step 1 与 Step 1→2 接缝：**scoped GO，易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，ML-211 关闭**。不扩 Steps 3–7、ML-212～216、后续提交或全章。
- 准入地图、`A／R／E` 与 `B／C／eta` 白话、8 个已准入任务占 12 格后剩 4 格，以及 Step 2 的 `max_queue_size`／`C=10` 区分均闭合；没有从工作量上界推出训练损坏或最佳 `eta`。
- 协调审计 **42 stage entries、336 stage states、0 deep entries、failures=[]**；代表英中桌面／手机图已目检。transcript 连跑同 SHA-256 `319ef53627b6f7f6e452e0c7f4b5bf48afef2f11d794289d051dfebe58738780`，目标硬门和 **138 页** build 通过。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 AReaL／训练／模型／GPU／辅助技术验证未运行。证据 `state/coord-1216-2040-review/fixed-review.md`、`k2-audit/report-coord-steps12.json`。

## 2026-12-16 协调固定复审 · ML-215

- 固定 `37f68f273218d958b1db698eaecd3461f9791802`，只审 Step 7 与 Step 6→7 接缝：**scoped GO，易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，ML-215 关闭**。不扩其他步、后续提交或全章。
- 第二次 direct wait 消费 4 份后保留 `A=16`；version 2 把累计额度从 16 提到 20、空出 4 格。构造 trace 为 `t1–t4:0:0:0|t5–t8:0:1:1|t9:0:2:2`，只解释本例的版本年龄，不证明一般 staleness。
- 协调审计 **48 stage entries、304 stage states、16 deep entries、failures=[]**；最低字 **10.212 CSS px**。`controlsBottom=880.40625` 对应 `viewportHeight=932`，不误用 844 阈值。六张英中桌面／手机、direct／previous 终相图已目检。
- 固定 build **138 页**，scoped transcript SHA-256 `428c133c6a92205592b9e23f31d14782e35dd8369da993e1a6b694e85ed9e748`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing 和真实 AReaL／训练／模型／GPU／辅助技术验证未运行。证据 `state/coord-1216-2310-review/ml215-final.json`、`ml-audit/`。

## 2026-12-21 协调固定复审 `5128e46b1b` · ML-252 Step 7 与 Ch.36→37 交棒

**Step 7 与 Step 7→Ch.37 Step 1 实际交棒 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；ML-252 关闭。** 只审固定 k2 `5128e46b1bccb94a93493b58b844516edf461b4f` 的这一步和章间接缝，不扩 ML-251／253、其他步、后续提交或全章；Ch.36 保持 `ready:false`，Ch.37 的 `ready:true` 不变。

- Step 7 把待取的 t9 明确交给下一章的 token x；Ch.37 Step 1 接住同一个 v0 生成结果，用 v1／v2 重算并回答 off-policy loss 问题。公开 AReaL `areal/experimental/openai/client.py:157-189,547-570`、`areal/engine/ppo/actor.py:87-142` 与教程固定文字相符，交棒不声称证明一般 staleness 或最佳训练设置。
- 固定 build **145 页**，scoped readability／deep／zh／英中 360／390／430 px mobile、ancestry 和 `git diff --check` 全过；Ch.36 transcript 双跑同 SHA-256 `46f62094adee1736767d990d840a2319b254bbdfb769d7c43b7e4dc5c55e3b75`。权威审计 **9 stage entries、57 stage states、8 deep entries、failures=[]**，英中桌面、手机、末相和章际代表图已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1221-0600-review/fixed-review.md`、`k2-ml36-audit-fixed.log`、`k2-audit/ml36-audit-ml252-final.json`。
