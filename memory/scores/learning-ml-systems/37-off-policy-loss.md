# 第 37 章评分卡

## 2026-12-16 ML-225 Step 6：r=0.7788 的下界与最终 loss（待协调固定复审）

- **范围**：只补 Step 6 的 ML-225 收尾，不改 ML-224 已接受的同一个 x、通用 α 插值、精确／近似 loss 或手机布局；不处理 ML-226。章保持 `ready:false`，`transcript/README.md` 不含本章入口。
- **两条记录分开**：台上继续保留原 x 的精确 −4.80、近似 −4.1569 与差值 +0.6431，满足 finding 允许的原 x 对照。早先的 `r=w=0.7788` 则在双语 deep 和 MDX 出处中明确标为独立的图外构造例，不与 x 共用数值。
- **下界到最终 loss**：取 `a=+2`、`cap=None`，`clip(r)=0.80`。`max(−2×0.7788,−2×0.80)=max(−1.5576,−1.6000)=−1.5576`，再乘 `w=0.7788`，最终 loss 为 −1.2131。
- **独立 reviewer**：general reviewer 终审 **scoped GO**：Step 6 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞（含 own-card）**0**，must-fix 0；确认图外延续标记清楚，ML-225 留给协调关闭。真实儿童冷读未运行。
- **定向审计**：基线 `.bot/out/ml225-before/report.json` 有 **50** 个 deep／出处缺口。最终 `.bot/out/reviewer-ml225/report.json` 为 **24 stage entries／56 states、8 deep states、`failures=[]`**，覆盖英中、1440／360／390／430、direct／previous／reduced 和双语抽屉，own-card 包含检查全过。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `f34f6c25fb8b763a0e6a66c08c69c7a0e8f2f3e1bf1c9940c5383d72fb84093b`、6 steps、0 flags；Step 6 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=10000` zh-check **all clear**；本章英文 mobile 和 Step 6 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/reviewer-ml225/s6-en-1440-p2.png` 与 `.bot/out/reviewer-ml225/s6-zh-390-p2.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-225 保持开放，下一合格 P1 为 **ML-226**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 6 | 12 | 0.7788 的裁剪副本抬到 0.80，但原始候选 loss 更大，所以选 −1.5576，再乘权重得到 −1.2131。 | 24 | 0 | 0 |

## 2026-12-17 协调固定复审 · ML-222／223

- 固定 `a49621d802a3f760a88a25f0aa6e5c7c976a5d2c`，只审 Steps 4／5 与相邻接缝，不扩其他步、后续 ML-224 材料或全章。
- **Step 4：12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，ML-222 关闭。** valid mask、`w>cap ⇒ k=0` 硬过滤、原分母 `−0.50` 与反事实 `−1.00` 均已讲清，幸存项不重新归一化。
- **Step 5：12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，ML-223 关闭。** sequence 是不含 prompt 的生成 token；几何平均比率与算术平均 advantage 均在台上，token `−1.70`／sequence `−1.80` 对照完整。
- 合并 scoped 审计 **48 stage entries、112 stage states、16 deep states、failures=[]**；目标 readability／deep-check 通过，中英手机与英文桌面代表图已目检。标准 mobile runner 的 `no ready chapters matched` 是未 ready 章选择器限制，不冒充通过。
- 后续 `4740a951d01ea147116b9e45bcfa6dfd11fc3fee`（ML-224）只算未审材料。独立 coordination reviewer 因 API key 未授权未运行；真实儿童冷读和真实 AReaL／训练／GPU 验证未运行。证据 `state/coord-1217-0640-review/fixed-review.md`。

## 2026-12-16 ML-224 Step 6：同一个 x 与非零近似代价（待协调固定复审）

- **范围**：只返工 Step 6 与 Step 5→6 接缝，不处理 ML-225～226。章保持 `ready:false`，`transcript/README.md` 不含本章入口。
- **同一个 x**：沿用第 1–4 步的 `p_behave=0.25`、`p_prox=0.50`、`p_theta=0.75` 和 `a=+2`，副标题标出 `v0=0,v1=1,v2=2`。台上写出 `α=clamp((v_prox−v_behave)/(v_theta−v_behave),0,1)=0.50`、`prox̂=ln0.25+0.50(ln0.75−ln0.25)=−0.8370`、精确 `prox_logp=−0.6931` 和 `p̂_prox=0.4330`。双语 deep 把 `ln0.25=-1.3863` 与 `ln0.75=-0.2877` 明确标为图外推导。
- **完整 loss 与代价**：精确路径 `w=2.0000`、`r=1.5000`，近似路径 `ŵ=r̂=1.7321`，两边都只裁 r 到 1.20。精确加权 loss 为 −4.80，近似为 −4.1569，近似减精确为 +0.6431。v1 前向从 1 降为 0，未测耗时。
- **手机跟进**：初轮审计只测整个 SVG，漏掉橙色卡片内溢出。新增 own-card 基线 `.bot/out/ml224-own-card-before/report.json` 复现 **30** 个缺口，含 en 360 的 **15.130 CSS px** 和 zh 390 的 **16.533 CSS px**。手机现把 `p̂_prox` 与 `ŵ=r̂` 拆成两行，标题按 `t()` 本地化为「默认 · ln0.50=−0.6931 · v1 前向 = 1」和「可选 · log-linear · v1 前向 = 0」。
- **独立 reviewer**：general reviewer 跟进终审 **scoped GO**：Step 6 与 Step 5→6 接缝易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞（含 own-card）**0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：最终 `.bot/out/reviewer-ml224-interpolation/report.json` 为 **24 stage entries／56 states、8 deep states、`failures=[]`**，每个 `[data-card]` 的文字 bbox 均在自己的外层 `rect` 内；覆盖英中、1440／360／390／430、direct／previous／reduced 和双语抽屉。最低可见字 **10.760 CSS px**；三宽手机 controls 最大底边 **778.891／792.406／880.406**，均小于各自视口高度。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `61b24f20c89ce0a48844b09e59037edb56cc7f0ae8037b7a3ff704dbdf837db3`、6 steps、0 flags；Step 6 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=10000` zh-check **all clear**；本章英文 mobile 和 Step 6 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/reviewer-ml224-interpolation/s6-en-1440-p2.png` 与 `.bot/out/reviewer-ml224-interpolation/s6-zh-390-p2.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-224 保持开放，下一合格 P1 为 **ML-225**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 6 | 12 | 不重算 v1，只用 v0、v2 猜分数，x 的加权 loss 就从 −4.80 变成 −4.1569。 | 24 | 0 | 0 |

## 2026-12-16 ML-223 Step 5：sequence 单位、两种聚合与两种平均 loss（待协调固定复审）

- **范围**：只返工 Step 5 与 Step 4→5→6 接缝，不处理 ML-224～226。章保持 `ready:false`，`transcript/README.md` 不含本章入口。
- **单位与聚合**：台上把 C、D 标为新回答中的生成 token，prompt 不参与 loss。`r_seq=exp[(log 1.50+log 1.00)÷2]=1.2247` 是几何平均，`a_seq=(2+1)÷2=1.50` 是算术平均 advantage。桌面和手机都保留两种定义与白话解释。
- **完整对照**：token 模式的 loss 为 −2.40、−1.00，平均 −1.70；sequence 模式共用裁剪后的 1.20 和 advantage 1.50，两个 loss 都是 −1.80，平均也是 −1.80。两栏只改变聚合方式，未比较训练质量。双语 deep 另注明 pinned 二维 helper 不再 mask 传入的 advantage 总和，未给全空行指定通用 advantage。
- **独立 reviewer**：pstack-reviewer 因配置模型不存在未运行。general reviewer 初审 **NO-GO（11/12、22/24、2 内容洞）**，指出手机缺几何平均白话、台上缺新回答身份。补齐后，同一 reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。真实儿童冷读未运行。
- **定向审计**：基线 `.bot/out/ml37-before-ml223-scoped/report.json` 有 **349** 个内容与布局缺口。最终 `.bot/out/ml37-ratio-loss-audit/report.json` 为 **72 stage entries／168 states、8 chain entries／24 states、24 deep states、`failures=[]`**；其中 Step 5 为 **24 entries／56 states**。桌面最低可见字 **11.000 CSS px**，手机最低 **10.760 CSS px**；360／390／430 手机 controls 最大底边 **778.891／792.406／880.406**，均小于各自视口高度。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `ae16221b7a5e21b53be1d42e61904a783440291e692e3d7f3df651ad9770efca`、6 steps、0 flags；Step 5 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=10000` zh-check **all clear**；本章英文 mobile 和 Step 5 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-ratio-loss-audit/s5-en-1440-p2.png` 与 `.bot/out/ml37-ratio-loss-audit/s5-zh-390-p2.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-223 保持开放，下一合格 P1 为 **ML-224**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 5 | 12 | C、D 是新回答里的生成 token，不算 prompt；各算各的平均 loss 是 −1.70，共用平均后的比率和 advantage 则是 −1.80。 | 24 | 0 | 0 |

## 2026-12-16 ML-222 Step 4：cap 硬筛选、valid mask 与原分母（待协调固定复审）

- **范围**：只返工 Step 4 与 Step 3→4→5 接缝，不处理 ML-223～226。章保持 `ready:false`。
- **两种 mask**：原 `loss_mask` 用 `m=1` 标真实回答 token、`m=0` 标 padding，本例两个 token 都是真实回答。可选 cap 是硬筛选：`w1>1.50 ⇒ k1=0`，不把 w1 改成 1.50；`k2=1`。
- **原分母与反事实**：实现保留原分母，得到 `(0−1)/2=−0.50`；留下的 t2 项不重新归一化。另列 `−1.00/1=−1.00` 作为不采用的反事实。训练稳定性未测量。
- **独立 reviewer**：pstack-reviewer 因配置模型不存在未运行。general reviewer 终审 **scoped GO**：Step 4 与相邻接缝易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：加强断言的基线 `report-before-ml222.json` 有 **256** 个内容缺口；最终 `report.json` 为 **48 stage entries／112 states、8 chain entries／24 states、16 deep states、`failures=[]`**，覆盖英中、1440／360／390／430、direct／previous／reduced 和双语抽屉。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `c6d3af4d3e0e99c193ac66a8ec8cf2eceab4b4428b5941fe66c0fff7d0d8d7f7`、6 steps、0 flags；Step 4 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=10000` zh-check **all clear**；本章英文 mobile 和 Step 4 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`，transcript 索引不含本章。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-ratio-loss-audit/s4-en-1440-p2.png` 与 `.bot/out/ml37-ratio-loss-audit/s4-zh-390-p2.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-222 保持开放，下一合格 P1 为 **ML-223**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 4 | 12 | 上限让第一个 token 的贡献变成 0，但仍除以两个真实 token；第二个贡献保持 −1.00，所以结果是 −0.50，不是 −1.00。 | 24 | 0 | 0 |

## 2026-12-17 协调固定复审 `981bc0d49027` · ML-217 Step 1

**ML-217 关闭；Step 1 与 Step 1→2 接缝 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** Ch.37 保持 `ready:false`；不扩 ML-218、Steps 2–6、后续提交或全章 verdict。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | v0 生成一个 token 并记分；同一个 token 等着 v1 和 v2 再记分，训练随后广播 v3 进入下一轮。 | 24 | 0 | 0 |

- 五格顺序为 `v0 生成并记录 → 旧结果等待与复用 → v1 参照重算 → v2 当前前向与 loss → 更新、广播与版本发布`。同一个 x 贯穿，`p_behave=0.25`、`p_prox=0.50`、`p_theta=0.75` 是构造值；`update_weights`、`actor.set_version(3)`、`rollout.set_version(3)` 分开呈现，v3 不给本步 x 打分。
- 协调审计 **24 stage entries、88 stage states（含 reduced-motion）、8 deep states、1 个机制动画步、failures=[]**；英中桌面与 390 px 的五个相位已目检，手机终相保留完整因果链。
- 固定 build **138 页**；transcript 连跑同 SHA-256 `4834992f829603e8701a84c489cbdd5cce48f9d45382de2812cb6b231056af0d`、**6 steps、0 flags**；readability、deep-check、zh-check、本章英文 mobile、Step 1 中文字号门和 `git diff --check` 全过。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实 AReaL／训练／模型／GPU／辅助技术验证未运行。证据 `state/coord-1217-0310-review/fixed-review.md`、`k2/`。

## 2026-12-21 协调固定复审 `5128e46b1b` · ML-252 Ch.36→37 入口

**Ch.37 Step 1 与 Ch.36 Step 7→本步实际交棒 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；ML-252 关闭。** 只审固定 k2 `5128e46b1bccb94a93493b58b844516edf461b4f` 的入口和章间接缝，不扩 ML-253、Steps 2–6、后续提交或全章；Ch.37 的 `ready:true` 不变。

- Ch.36 的 t9 在这里明确成为 token x；同一个 v0 生成结果先等待，再由 v1／v2 重算，off-policy loss 的问题和对象没有换掉。公开 AReaL `areal/experimental/openai/client.py:157-189,547-570`、`areal/engine/ppo/actor.py:87-142` 支持这条缓存导出与训练读取链。
- 固定 build **145 页**，scoped readability／deep／zh／英中 360／390／430 px mobile、ancestry 和 `git diff --check` 全过；Ch.37 transcript 双跑同 SHA-256 `b2e69bf2bead0b4ccc30199d158b3e078f0ead15d0718ffe6a465ee4c20270b5`。权威 `ml252fixed4` 审计 **24 stage entries、88 stage states、8 deep entries、failures=[]**，英中桌面、手机、五相和章际代表图已目检；此前失败已分诊为审计采样或过期断言，不作为产品 finding。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1221-0600-review/fixed-review.md`、`k2-ml37-audit-fixed4.log`、`k2-audit/report-ml252fixed4.json`。

## 2026-12-16 ML-221 Steps 3→4：advantage 与 token 分名、t2 输入上台（待协调固定复审）

- **范围**：只返工 Steps 3／4 与 Step 3→4 接缝，不处理 ML-222～226。Step 5 的独立 `A` 记号和 cap/mask 机制保持不变，章保持 `ready:false`。
- **对象分名**：advantage 统一写 `a`，token 改为 `t1/t2`。Step 3 的候选 loss 在双语 deep 中写 `ℓ_raw／ℓ_clip`，Step 4 的 token 选中 loss 写 `ℓ1／ℓ2`，避免接缝两侧复用同一符号指不同对象。
- **t2 输入与两栏推导**：台上明确 `t2: p_prox=p_behave=0.40 → w2=1.00`、`r2=1.00, a2=+1 → ℓ2=−1.00`，再写 `w2ℓ2=−1.00`。t1 保留 `w1=2.00`、`ℓ1=max(−3.00,−2.40)=−2.40` 和默认贡献 −4.80；可选 cap 保留 t1=0、t2=−1.00、原分母 2 与 mean −0.50。
- **独立 reviewer**：初审 **NO-GO**，发现 MDX source note 仍混用 `A/a`，Step 3 为 11/12、23/24，Step 4 内容已 GO。补齐 MDX、新增只抽取 Step 3 双语 source note 的漂移断言，并恢复 `ready:false` 后，同一 reviewer 终审 **scoped GO**：两步均易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。
- **定向审计**：Step 3 基线负控 **149** 个缺口，最终 **24 entries／120 states＋8 deep** 全过；ratio 基线负控 **208** 个缺口，最终 **48 entries／112 states＋8 chain entries／24 states＋16 deep** 全过。覆盖英中、1440／360／390／430、direct／previous／reduced、章内连续入口和双语抽屉。最低可见字 **10.760 CSS px**；360／390／430 手机 controls 最大底边 **765.984／792.406／880.406**，均小于各自视口高度。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `102c6793873911e125906ed2c38e83cdaab1d9959d9c0919bcfdc398cdaa4470`、6 steps、0 flags；Steps 3／4 readability 均 **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=16000` zh-check **all clear**；本章英文 mobile 和 Steps 3／4 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`，transcript 索引不含本章。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-ratio-loss-audit/s4-en-1440-p2.png` 与 `.bot/out/ml37-ratio-loss-audit/s4-zh-390-p2.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-221 保持开放，下一合格 P1 为 **ML-222**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | 两个回答得 1 和 0，减去平均 0.50 就知道哪组 token 该增该减；a=+2 选 1.20 后不再推高，a=−2 选 1.50 继续压低。 | 24 | 0 | 0 |
| 4 | 12 | 不设上限时 t1、t2 平均 −2.90；上限 1.50 把 t1 算成 0，但仍除以 2，所以是 −0.50。 | 24 | 0 | 0 |

## 2026-12-16 ML-220 Step 3：clip/raw 边界与 max 方向（待协调固定复审）

- **范围**：只返工 Step 3 与 Step 2→3→4 接缝，不处理 ML-221～226。章保持 `ready:false`。
- **候选边界**：raw `r=1.50` 始终保留，只有 `clip(r)` 被限制在 `[0.80,1.20]`。原目标最大化 `min(A r, A clip(r))`，训练最小化它的负数，所以 `max(−A r, −A clip(r)) = −min(A r, A clip(r))`。正 advantage 选裁剪值，负 advantage 选原始值；原始值胜出不违反裁剪区间。
- **选中支路的方向**：独立 reviewer 初审发现正 advantage 的裁剪支路在界外保持不变，不能继续写成「推高 `p_theta`」。桌面、手机、双语 deep 和 MDX 现已改成「选中裁剪支路后不再推高 `p_theta`」；负 advantage 的原始支路仍压低 `p_theta`。reward→advantage 链和 `r=1` 平局保持不变。
- **独立 reviewer**：初审 **NO-GO（12/12、23/24、1 内容洞）**，指出正 advantage 选中裁剪支路后的概率方向错误。修正后，同一 reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。真实儿童冷读未运行。
- **定向审计**：基线负控 `report-before-ml220.json` 检出 **120** 个预期缺口，reviewer 跟进负控 `report-reviewer-no-go-ml220.json` 检出 **24** 个方向缺口。最终 `report.json` 为 **24 stage entries、120 stage states（含 reduced-motion）、8 deep states、`failures=[]`**，覆盖英中、1440／360／390／430、direct／previous／reduced 和双语抽屉。最低可见字 **10.760 CSS px**；360／390／430 手机 controls 最大底边 **772.438／792.406／880.406**，均小于各自视口高度。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `42ea052beabf03075460d0a3092757d7556dab94409590fb6235145c09ea27d8`、6 steps、0 flags；Step 3 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=16000` zh-check **all clear**；本章英文 mobile 和 Step 3 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-step3-audit/en-1440-p6.png` 与 `.bot/out/ml37-step3-audit/zh-390-p6.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-220 保持开放，下一合格 P1 为 **ML-221**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | 原始 1.50 不动，只有裁剪副本压到 1.20；正优势选裁剪后不再推高概率，负优势选原始值继续压低概率。 | 24 | 0 | 0 |

## 2026-12-16 ML-219 Steps 2／4：w×r 恒等式与完整默认 loss（待协调固定复审）

- **范围**：只返工 Steps 2／4 与 Step 1→2→3→4 接缝，不处理 ML-220～226。章保持 `ready:false`。
- **恒等式与分工**：`w×r=(0.50/0.25)×(0.75/0.50)=3.00`。`w` 校正 v0 样本到 v1 参照，`r` 衡量 v2 相对 v1 的变化。实现只裁 `r`，`w` 由独立可选 cap 处理；直接裁 `w×r` 是另一种算法。
- **完整默认 loss**：Step 4 台上写出 `ℓ=2.00×max(−3.00,−2.40)=−4.80`，并保留 B、默认 mean −2.90、可选 cap 的 −0.50 和原 valid 分母 2。`OFF_POLICY_COMBINED_RATIO=3` 与 `OFF_POLICY_FIRST_WEIGHTED_LOSS=−4.80` 都有漂移断言。
- **手机与接缝**：Steps 2／4 使用紧凑手机图，保留恒等式、两组比率含义、完整 loss、cap 对照和分母。审计从 Step 1 的三份概率走到 Step 2 的 w／r 和恒等式，再到 Step 3 的裁剪与 reward 链；Step 3→4 由 previous 入口覆盖，reviewer 另做连续 1→4 探针。
- **独立 reviewer**：初审 **NO-GO**，指出 Step 2 把未画出的配置名和 log/exp 实现细节写进 `On the stage`，Step 4 把图外恒等式写进 `On the stage`。分别移到 `Source background · not drawn` 和 `Derived · not drawn` 后，同一 reviewer 终审 **GO**：两步均易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。
- **定向审计**：`.bot/out/ml37-ratio-loss-audit/report.json` 为 **48 stage entries／112 stage states、8 chain entries／24 states、16 deep states、`failures=[]`**，覆盖英中、1440／360／390／430、direct／previous／reduced 和双语抽屉。最低可见字 **10.760 CSS px**；360／390／430 手机 controls 最大底边 **776.734／792.406／880.406**，均小于各自视口高度。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `dd068bc10178936ed513b86ee335afdb3e188c35b2e8335edd75517e1109bdca`、6 steps、0 flags；Steps 2／4 readability 均 **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=16000` zh-check **all clear**；本章英文 mobile 和 Steps 2／4 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-ratio-loss-audit/s2-en-1440-p2.png` 与 `.bot/out/ml37-ratio-loss-audit/s4-zh-390-p2.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-219 保持开放，下一合格 P1 为 **ML-220**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 2 | 12 | 2.00 把旧样本校正到 v1，1.50 表示 v2 相对 v1 的变化；乘积是 3.00。只裁 1.50，2.00 由自己的上限处理。 | 24 | 0 | 0 |
| 4 | 12 | 不设上限时 A、B 平均是 −2.90；上限 1.50 把 A 算成 0，但仍除以 2，所以是 −0.50。 | 24 | 0 | 0 |

## 2026-12-16 ML-218 Step 3：reward 到 advantage 的数值链（待协调固定复审）

- **范围**：只返工 Step 3 与 Step 1→2→3 接缝，不处理 ML-219～226。章保持 `ready:false`。
- **数值链**：同一 prompt 的两个回答有 `reward=[1,0]`，平均值为 `0.50`，回答 advantage 为 `[+0.50,−0.50]`。`x` 在 reward 为 1 的回答中，回答里的每个生成 token 继承该回答的 advantage。loss 卡另用 `A=±2` 手算，不把 ±2 当成上面推出的 ±0.50。最小化带符号的 loss 时，正 advantage 偏向提高 `p_theta`，负 advantage 偏向降低 `p_theta`。
- **回指**：同 prompt 居中指向 Ch. 6 Step 5，advantage 定义指向 Ch. 19 Step 1。Ch. 8 Step 4 只保留为另一种后端上的同类正负 loss 比较，不再充当定义出处。
- **独立 reviewer**：初审发现手机把负例文本放进正例蓝卡；二审发现新增分隔线穿过负例文字。改为无分隔线的中性共享面板、保留两个显式正负标签后，同一 reviewer 终审 **GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1：「两个回答的得分是 1 和 0，减去平均分 0.50 后，模型知道该提高一组 token 的机会、降低另一组的；裁剪则把 1.50 拉到 1.20。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml37-step3-audit/report.json` 为 **24 stage entries、120 stage states（含 reduced-motion）、8 deep states、`failures=[]`**，覆盖英中、1440／360／390／430、direct／previous／reduced 和双语抽屉。逐相检查 reward 揭示、token 继承、`r=1.50→1.20`、正负 loss、回指、字号、溢出、controls 纵向预算和中性面板；全部手机末相 `cardDividerCount=0`。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `40dbf5016806d977e221f3a5813bd5b90c4660cf1fcf5017f2d40327915149cf`、6 steps、0 flags；Step 3 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=16000` zh-check **all clear**；本章英文 mobile 和 Step 3 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-step3-audit/en-1440-p6.png` 与 `.bot/out/ml37-step3-audit/zh-390-p6.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-218 保持开放，下一合格 P1 为 **ML-219**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | 两个回答的得分是 1 和 0，减去平均分 0.50 后，模型知道该提高一组 token 的机会、降低另一组的；裁剪则把 1.50 拉到 1.20。 | 24 | 0 | 0 |

## 2026-12-16 ML-217 Step 1：旧 token 的版本时间线（待协调固定复审）

- **范围**：只返工 Step 1 与 Step 1→2 接缝。五格顺序为 `v0 生成并记录 → 旧结果等待与复用 → v1 参照重算 → v2 当前前向与 loss → 更新、广播与版本发布`。章保持 `ready:false`，不处理 ML-218 或后续步。
- **权重与时钟**：`update_weights` 广播 v3；`actor.set_version(3)` 推进训练端版本时钟；`rollout.set_version(3)` 推进 rollout 时钟和之后的准入额度。三个调用分开呈现，v3 不给本步的 x 打分。概率和 v3 后续都是构造值。
- **动画与手机**：五个相位逐格推进，末相保留完整因果链。手机保留生成与记录、复用、三份概率、两种时钟和 v3 边界。图例只在对应状态存在时显示，reduced-motion 直接到末相也不丢机制。
- **独立 reviewer**：初审 NO-GO，指出手机丢失生成／记录与 v3 边界、无对象图例和临时 ready 状态。修复并恢复 `ready:false` 后，同一 reviewer 终审 **GO**：Step 1 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**。R1：「v0 生成一个 token 并记分；同一个 token 等着 v1 和 v2 再记分，训练随后广播 v3 进入下一轮。」真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml37-step1-audit/report.json` 为 **24 stage entries、88 stage states（含 reduced-motion）、8 deep states、failures=[]**。覆盖英中、1440／360／390／430、direct／initial／reduced 和双语抽屉；逐相验证五格顺序、图例对象、手机终态、字号、溢出、controls 纵向预算和抽屉焦点。
- **硬门**：build **138 页**；transcript 连跑同 SHA-256 `4834992f829603e8701a84c489cbdd5cce48f9d45382de2812cb6b231056af0d`、6 steps、0 flags；readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=16000` zh-check **all clear**；本章英文 mobile 和 Step 1 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复 `ready:false`。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 AReaL／训练／模型／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml37-step1-audit/en-1440-p4.png` 与 `.bot/out/ml37-step1-audit/zh-390-p4.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-217 保持开放，下一合格 P1 为 **ML-218**。新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | v0 生成一个 token 并记分；同一个 token 等着 v1 和 v2 再记分，训练随后广播 v3 进入下一轮。 | 24 | 0 | 0 |

## 2026-12-17 协调固定复审 · ML-224／225（09:00 轮）

- **Step 6 与 Step 5→6 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，ML-224／225 关闭。** 固定 clean detached `020300a461`，含明确 queued ancestors `1a1e2a8504`、`943c9ae23d`、`4740a951d0`；不扩其他步、后续提交或全章。
- 同一个 x 的通用 α 插值、精确／近似 loss 与 `+0.6431` 非零代价完整；独立构造的 `r=w=0.7788` 继续算 `clip=0.80 → −1.5576 → −1.2131`。审计 **24 stage entries／56 states、8 chain entries／24 states、8 deep entries、failures=[]**；代表图 `state/coord-1217-0900-review/ml224/s6-zh-390-p2.png`。
- build **139 页**；Step 6 readability **0 mechanical problems**；deep-check **6 steps**；transcript 双跑同 SHA-256 `f34f6c25fb8b763a0e6a66c08c69c7a0e8f2f3e1bf1c9940c5383d72fb84093b`。章仍 `ready:false`，ready-only mobile 的 `no ready chapters matched` 是选择器限制，采用 direct-URL scoped 审计，不冒充标准 runner 通过。协调证据 `state/coord-1217-0900-review/fixed-review.md`。
