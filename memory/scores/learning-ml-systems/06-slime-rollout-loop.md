# 第 6 章评分卡 · One RL round in slime

## 2026-12-15 协调固定复审 `59513c44` · ML-182 Steps 4–7 与相邻接缝

**ML-182 关闭；Steps 4–7 及 Step 3→4→5→6→7→8 接缝各 scoped GO，易读均 12/12、原十二项均 24/24、内容洞 0、最终显示洞 0。** 同一张 A0 回答卡持续经历 `reward ?→1/0→raw−mean→normalized`，随后同一训练 batch 依次产生 actor loss、gradient G，并由 optimizer 用 G 与旧权重 v0 得到 v1；不再用三组互不相干的预写数组替代记录变化。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 检查器在同一张 A0 卡上填入原始分。 | 24 | 0 / 0 |
| 5 | 12 | 同一张卡留下原始分，再写上减平均分的结果。 | 24 | 0 / 0 |
| 6 | 12 | 同一张卡再写上归一化分，前两个数仍保留。 | 24 | 0 / 0 |
| 7 | 12 | 这 256 条记录一起算出梯度，优化器用梯度和旧权重得到新权重。 | 24 | 0 / 0 |

- 固定 build **137 页**；协调审计 **76 entries、228 stage states（含 8 个 seam states）、12 reduced states、32 deep states，failures=[]**，可见文本 **144/144** 通过。最低可见字体 **11.2984375 CSS px**，手机 controls 最大底边 **842.796875 < 844**。
- 本 verdict 只覆盖上述四步与相邻接缝，不扩成全章 GO；后续提交和活跃 dirty 不继承。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-0750-review/fixed-review.md`、`ml182-audit.log`。

## 2026-12-14 ML-182 · Steps 3–7 持续记录与训练数据链

- **ML-182 作者修复完成，待协调固定复审，不自行销项。** 共享 `SLIME_EXAMPLE_ANSWER_RECORDS` 让 Step 3 的 `A0`–`A7` 原位经历 `reward ?→1/0→raw−mean→normalized`。Step 7 保留 `A0.normalized = +0.9354` 和其余 255 条记录，依次展示 `ACTOR LOSS → BACKWARD → gradient G → optimizer(v0,G) → v1`；不编梯度数值或标量优化器公式。Step 3 桌面 ID 已与手机及后续步统一。
- **独立 reviewer 初审 NO-GO，三项问题已修**：Step 3 桌面把 `answer 0` 改名为 `A0` 的身份断链；中文 deep 引用了不存在的手机标签；Step 7 缺少 actor loss 和 optimizer 的白话。复审确认三项全部闭合，另跑 **60 个 live DOM 状态、0 失败**，最终 **scoped GO**。这是作者材料，不转成协调 verdict。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 4 | 12 | 检查器在同一张回答卡上填写分数，A0 从没有分数变成 1 分。 | 24 | 0 | 0（DOM） |
| 5 | 12 | 同一张 A0 卡留下原始分 1，再写上 1−0.5 得到的 +0.5。 | 24 | 0 | 0（DOM） |
| 6 | 12 | 同一张 A0 卡再写上归一化分 +0.9354，原来的两个数还在。 | 24 | 0 | 0（DOM） |
| 7 | 12 | 这 256 条记录一起算出梯度，优化器再用梯度和旧权重得到新权重。 | 24 | 0 | 0（DOM） |

- **硬门**：build **137 页**；transcript 连跑均 **8 steps、0 flags**，SHA-256 同为 `4ee6dee7b04c4046cec4dc1f826d5193f12e02f029c6a1981142a42023d7a767`；Steps 3–7 readability 均 **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；本章英文及 Steps 3–7 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。
- **定向矩阵**：`.bot/out/ml182-audit/report.json` 为 **76 entries、228 stage states（含 8 个 Step 3→4 seam states）、12 reduced、32 drawer states、failures=[]**。覆盖英中桌面、英中 360／390／430、direct／previous 和 reduced motion；可见状态变化 **144/144**，其中持续记录或训练对象的机制变化 **80/144**，M=4／S=0／F=0／X=0。最低可见 SVG 字 **11.298437499999999 CSS px**，本单元手机 controls 最大底边 **842.796875 < 844**。
- **证据边界**：代表图 `.bot/out/ml182-after/phone/s7.png`，同目录有 Steps 3–7 英中终相图，`.bot/out/ml182-audit/` 另有逐相和 drawer 图。当前模型与独立 reviewer 均不能读取 PNG，未目检或声称视觉通过；真人儿童冷读、真实训练／GPU、辅助技术和全站回归未运行。下一单元 ML-183。

## 2026-11-27 ML-48 · Step 7 统一 train 的跨章接缝

- **ML-48 的 Ch.6 Step 7 作者修复完成，待协调固定复审，不自行销项。** 八相把 32 组、控制器、256 条全局记录、统一 `train` 调用的五项工作依次展开：pack、actor loss、backward、optimizer update 和返回后的 offload。舞台明确本章使用 Megatron，Ch.8 Steps 3 and 4 只提供另一后端 FSDP2 的详细构造例，不导入其两包和一次更新计数。
- 本章自带 `--colocate` 在 pinned `arguments.py:968-970` 启用 `args.offload`，训练模型在调用返回后 offload 到 CPU，随后 Step 8 把 `v1` 复制到 rollout。舞台与双语 deep 分开优化器更新和 rollout 传输，并保留 ML-60 的图外字段与首份样本 metadata 条件。
- 独立 `explore` 经后端归属、offload 范围、两种 update、图例、逐相节奏、actor 白话和出处范围返工后，最终 **PASS**：R1–R5 **10/10**、机制 R6 **2/2**、原十二项 **24/24**、剩余内容洞 **0**。R1 复述：「一次训练调用把 256 条回答记录分成小批次，算出怎样修改模型并修改它，再把训练模型从 GPU 移到 CPU。」这不是协调 verdict 或整章 GO。
- 最终 `build`（60 页）、Step 7 `readability`、`deep-check 06`、`zh-check`、英中全章与中文 Step 7 三宽度 `mobile`、`git diff --check` 全过。transcript 连续两次逐字一致，**1,730 词**，SHA-256 `c1b6a8806754da3c8a8f49d10b9c3d15e8c8031a5574ae2ec289acd8864af040`。
- `.bot/out/ml48-step7-audit.mjs` 覆盖英中桌面与中文 390 px × direct／前步入口，以及英中 360／390／430 px 末相，共 **54 状态、42/42 个机制转变、8 个双语 deep 状态**。普通舞台最低 **10.390625 CSS px**，重叠、SVG 出界、页面或 deep 横溢和 `failures` 均为 **0**。证据：`.bot/out/ml48-step7-audit/report.json`；代表图：`.bot/out/ml48-step7-audit/zh-390-direct-p7.png`。
- 桌面 deep 打开后的舞台字号仍属共享 ML-21，手机焦点属 ML-22，本单元未改。当前模型不能读 PNG，未声称视觉通过。未跑全站回归、真实 Megatron/FSDP2 训练、rollout、GPU benchmark 或 reduced-motion 动态切换。

## 2026-11-27 ML-60 · Step 7 分清图上字段与图外条件

- **ML-60 作者修复完成，待协调固定复审，不自行销项。** 舞台与 caption 保持 `tokens · lengths · rewards`，双语 deep 的「图上是什么」只描述这些可见字段；新增的「图外字段 · 未画出」说明 `raw_reward` 等额外字段。只有首份样本的 metadata 含有 `raw_reward` 时，源码才用各样本 metadata 中的值替换后处理得到的原始分列表；双语 MDX 出处说明保持一致。
- 定向审计另发现本步符号表在 360／390 px 的既有横溢，给 `global-batch-size`、`buffer.py:118-154` 和 `actor_model.async_train` 加断行机会后，双语四种宽度的 deep 均无横溢。
- Step 7 作者参考值：R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、新内容洞 **0**。R1 复述：「控制器把 32 组变成 256 份训练记录，一次训练调用用它们算出新权重。」独立 `explore` 首轮指出条件门过宽，修为 `samples[0].metadata` 的首份样本条件后复审 **PASS**；这不是协调 verdict，固定协调 **80/80、16/16、191/192** 基线不改写。
- 最终 `build`（60 页）、Step 7 `readability`、`deep-check 06`、`zh-check`、英中 Step 7 三宽度 `mobile` 和 `git diff --check` 全过。连续两次 transcript 均为 **1,551 词**，SHA-256 `f203326b17cd1c8a9d8b8538f4ed936664e1582b3e630c9505d740bef7d13cf7`。
- `.bot/out/ml60-step7-audit.mjs` 覆盖英中桌面、中文 390 px × direct／前步入口，共 **24 状态、18/18 个机制转变**，另有双语 1440／360／390／430 px 共 **8 个 deep 状态**。普通舞台最低 **11.760416666666666 CSS px**，重叠、SVG 出界、页面或 deep 横溢和 `failures` 均为 **0**。证据：`.bot/out/ml60-step7-audit/report.json`。
- 桌面 deep 打开后舞台最低 **8.00564236111111 CSS px**，属于既有共享 ML-21；手机 drawer 焦点属于 ML-22，本单元未改也不声称这两项通过。当前模型不能读取 PNG，原 #4/#5、视觉判断和整章 verdict 留待协调与主人。未跑全站回归、真实 slime 训练、GPU benchmark 或 reduced-motion 动态切换。

## 2026-11-27 ML-37 · Step 3 区分两种分数

- **ML-37 作者修复完成，待协调固定复审，不自行销项。** Step 3 展开一份 rollout record：`rollout_log_probs` 是模型写每个回答 token 时的分数，`reward = ?` 留给第 4 步的回答检查器填写。前者逐 token 记录，后者给整个回答打分；caption、图、双语 deep 和出处说明使用同一区分。
- Step 3 作者复评：R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、新内容洞 **0**。R1 复述：「模型给每个回答 token 各记一个生成分数；检查器下一步才给整个回答 reward，两种分数不一样。」`log probability` 在图上解释为模型写 token 时的分数，reward 只作下一步的占位，不同时展开两种计算。
- 四相依次显示 prompt group、SGLang rollout、8 份记录和一份完整记录，最后只在记录卡中补出字段；英中桌面各 **3/3** 个机制转变。其余七步没有教程 diff，既有协调基线和全章 verdict 不因本次作者复评改变。
- `build`（60 页）、八步 readability、连续两次 transcript、`deep-check 06`、`zh-check`、英中全章及中文 Step 3 三宽度 mobile 均通过。transcript **1,517 词**，SHA-256 `58c569eaa3a84b8619bc12e641c9f228ae2623aad0faecb4020f52bae8c686f6`。
- 定向审计保存 **16 个状态**：英中桌面各四相、英中 360／390／430 px 末相、双语 deep。counter 和 phase 身份正确，桌面最低 **10.194575 CSS px**，文字重叠、SVG 出界和页面横溢均为 **0**；deep 均展开，KaTeX、raw math 和抽屉横溢失败均为 **0**。证据：`.bot/out/ml37-step3-audit/report.json`，代表图 `.bot/out/ml37-step3-audit/zh-desktop-p3.png`。
- 主线程按 transcript、组件、双语 deep 和逐相 DOM 冷读，未发现新增内容洞。当前模型不能读取 PNG，原 #4／#5、原十二项总分、图像判断和协调 verdict 留待复审。独立 `pstack-reviewer` 因配置模型不存在而未启动，未计为证据。未跑全站回归、真实 slime 训练、GPU benchmark 或 reduced-motion 动态切换。

## 2026-11-26 ML-07 静态机制返工

- 八步加入 `[4,3,4,4,3,3,4,4]` 个相位，逐步机制变化数为 **3、2、3、3、2、2、3、3**。同一 prompt group 先复制，再经 rollout 形成记录；reward、居中值和归一化值依次出现；256 份记录经 controller 进入训练并产生 v1；更新完成后才出现使用 v1 的 rollout 1。
- 本轮作者 DOM 机制分为 **R6 16/16**。R1–R5 沿用既有 **80/80** 文本基线，不重打已关闭内容项；原 #4/#5、原十二项总分和协调 verdict 留待复审，不记 `complete-under-EVAL`。
- 厚度边界：transcript **1,475 词**，薄于原版同类章约 2,000 词。本章只跟随一轮 prompt 复制、rollout record、reward、GRPO、训练和权重版本；不展开完整 PPO／GRPO 推导、reward model 训练、异步调度细节或生产实验，避免超出 pinned 代码与配置能核对的一轮闭环。
- 证据目录 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-hu5cwwuz/opencode/ml06-phases/` 保存 **29 个**桌面相位 PNG 和可见文本签名；文字重叠、SVG 出界均为 **0**，最低 **11.7459 CSS px**。当前模型无图像输入，未把 PNG 记为已读图或视觉通过。
- `build`（60 页）、默认 transcript、8 步 readability、英中全章及中文逐步三宽度 mobile、`deep-check 06`、`zh-check`、`git diff --check` 均通过。未跑全站回归、真实 slime 训练、GPU benchmark 或 reduced-motion 动态切换。

## 2026-11-25 历史内容与静态视觉评分

日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：最终中英桌面、390×1400 中英手机、双语深入讲解共 48 张图位于 `/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-mlsys-ch06-20261125-2253/final/`；检查日志在相邻的 `checks/`。360／390／430 px 的中英手机布局另由本章 `mobile` 检查覆盖。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | slime 先让模型回答 32 道题，每题写 8 次，共 256 个回答，再训练。 | 24 | 0 | — | 2026-11-25 |
| 2 | 12 | 每道题先复制成 8 张相同的问题卡，等会儿分别写回答。 | 24 | 0 | — | 2026-11-25 |
| 3 | 12 | 模型用现在的权重写 8 个回答，每个回答都记下 token 和长度。 | 24 | 0 | — | 2026-11-25 |
| 4 | 12 | 对照标准答案检查这 8 个回答，示例里 4 个得 1 分、4 个得 0 分。 | 24 | 0 | — | 2026-11-25 |
| 5 | 12 | 同组平均分是 0.5，每个原始分减去它，就变成正 0.5 或负 0.5。 | 24 | 0 | — | 2026-11-25 |
| 6 | 12 | 再把同组分数的离散程度除掉，正负 0.5 变成约正负 0.9354。 | 24 | 0 | — | 2026-11-25 |
| 7 | 12 | 32 组摊开成 256 条训练数据，一次训练调用把权重从 v0 算成 v1。 | 24 | 0 | — | 2026-11-25 |
| 8 | 12 | 等新权重装进 SGLang 才开始下一轮，所以第 1 轮用的是 v1。 | 24 | 0 | — | 2026-11-25 |

**当前平均：24.00 / 24；最低：24；总内容洞数：0；总最终显示洞数：0；8/8 步易读满分。** 中英逐步 R1–R6 均为 2，原 12 项均为 2。本章完成。

## 八步集中冷读

- **第 1 步**：`32 × 8 = 256` 可由图核对；slime、RL、权重和颜色都在图上有白话定义。配置数字与训练调用分开，不暗示实测加速。
- **第 2 步**：prompt 是问题文本，8 份副本起初相同，回答尚未生成；普通空 buffer 起点与源码中的旧组 buffer 路径在来源说明里分开。
- **第 3 步**：8 份问题经当前 v0 权重变成 8 条记录；`tokens` 包含问题和回答的 token ID，`response_length` 只数回答 token，此步不改权重。
- **第 4 步**：reward 是对照标准答案检查；4 个 1 和 4 个 0 明确标为构造值，1／0 的含义和 DeepScaler 的数学检查均在图上。
- **第 5 步**：均值算式完整列出，逐个 1／0 减去 0.5 后得到 ±0.5；只讲同组均值中心化，原始分仍保留。
- **第 6 步**：std 是分数离散程度，ε 防止除以零；无偏标准差分母 `8 − 1 = 7`，代入后 `0.534522`，再算得约 ±0.9354，四舍五入边界已注明。
- **第 7 步**：控制器把 32 组展开并打包为 256 条记录，对应配置中的 global batch size 256；训练内部仍可分小批次、多次更新权重，图中不展开这些步骤。
- **第 8 步**：训练完成后先等待权重更新，再让 SGLang 用 v1 生成；下一轮写「next 32 groups」，不假定 buffer 中一定是新题，传输机制交给第 7 章。

## 看图、来源与检查

- 主线程按只读过前文的读者视角，打开全部 48 张终稿图，并对照 transcript 和双语深入讲解完成冷读，未把源码或规划当作图上缺字的解释。独立冷读 subagent 因 API key 不可用未运行。
- 冷读初次发现 slime 未在第 1 步定义、第 7 步脚注和深入讲解引入未解释的 Megatron、micro-batch、optimizer update；已补白话定义，并把训练内部边界改成「更小批次、可能多次更新权重」后复读。最终内容洞和显示洞均为 0。
- 终稿桌面、手机和深入讲解图已逐张复核；深入讲解按按钮 `aria-expanded` 状态确认打开。中英三种宽度均无布局断裂，图上文字、公式、箭头和脚注无最终显示缺口。
- `build`、本章 `transcript`、全章 `readability`、三种宽度中英 `mobile`、`deep-check 06`、本章 `zh-check` 和 `git diff --check` 均通过；未跑全站回归。
- 实现结论固定到 `THUDM/slime@261ecee700b30429ba2cf4d4c27e3fc7ae0a12c7` 及其 Qwen3-4B 配置；256 条记录来自 `32 × 8`，奖励与 GRPO 数值是构造教学例，不是本地训练结果。首次评分校准沿用 2026-11-22 记录，本轮无需重复。
