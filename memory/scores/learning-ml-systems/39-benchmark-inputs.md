# 第 39 章评分卡

## 2026-12-17 协调固定复审 · ML-230 Step 1／ML-232 Step 6

两项分别裁决，不合并共享 queue 行，不扩其他步、后续提交或全章；章保持 `ready:false`。

### ML-230 `99312472f3` — Step 1 scoped GO

**Step 1 与 Step 1→2 接缝易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；ML-230 的已审记录映射范围关闭。** 公开 ShareGPT 行 `QWJhYvA_0` 的 12 条消息只取第一对 human／GPT，原始 ID 不进入 canonical row；构造例总数仍为 **74／96**，自然选择 **B,E = 15**，覆盖选择 **B,D = 18**。先前 `wrong identity` 失败为过期断言。

- 权威显示证据取固定提交的 production preview：**8 entries、28 stage states、8 deep states、failures=[]**，最低可见字 **10.130859375 CSS px**，手机 controls 最大底边 **836.734375 px**。dev server 的 phase-0 等待异常原因未解释，不隐去也不转成教程失败；`74909128cd` 上的 ML-230 运行只作对照。

### ML-232 `74909128cd` — Step 6 scoped GO

**Step 6 与 Step 5→6→Ch.40 接缝易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；ML-232 的已审 cache 边界范围关闭。** generated-shared-prefix 的 pickle 数据行磁盘缓存与 `get_available_tokens` 的一项内存缓存已分开；K5 不含 model 名、数据行内容、GSP ratio 或多轮内容，K6 改输出后才重建并命中内存。终相不把两次运行混成同一状态，章末接 Ch.40 的 warmup 不计入规则。

- 固定审计 **16 entries、52 stage states、8 deep states、failures=[]**，最低可见字 **10.76008064516129 CSS px**，手机 controls 最大底边 **842.796875 px**。两组固定 build 均为 **139 页**，目标 readability／deep／zh／英中三宽 mobile 与 transcript 检查完成，代表实图已目检。
- 独立只读子代理因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实 SGLang／tokenizer／模型／服务器／GPU 与辅助技术验证未运行。证据 `state/coord-1217-1320-review/fixed-review.md`。

## 2026-12-17 协调固定复审 `a9af35009a` · ML-229 Steps 3／5

**Steps 3／5 与 Step 2→3→4→5→6 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；ML-229 关闭。** `88` 的指标 numerator、被计入的 output、覆盖后 `410` 的身份及分母／wall time 不变的原因已经连成同一笔账；不扩其他步、后续提交或全章。

- 协调审计 **40 entries、76 stage states、16 deep states、failures=[]**；最低可见字 **10.76008064516129 CSS px**，手机 controls 最大底边 **842.796875 px**。固定 build **139 页**，目标 readability／deep／zh／英中三宽 mobile 与 scoped `git diff --check` 通过，代表实图已目检。
- 上方 ML-230 及后续作者 section 原样保留，只算未审材料。独立只读子代理因 API key 未授权未运行；真实儿童冷读、真实 SGLang／tokenizer／服务器／GPU 与辅助技术验证未运行。证据 `state/coord-1217-1240-review/fixed-review.md`。

## 2026-12-17 协调固定复审 `f9091b5780` · ML-228 Steps 1／2／4

**Steps 1／2／4 与相邻接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；ML-228 的 Steps 1／2／4 范围关闭。** 构造 A–F、自然选择 B,E、覆盖选择 B,D，以及未检查行不生成 DatasetRow／replay 的机制均闭合；不扩 Steps 3／5、后续提交或全章。

- 协调审计 **32 entries、108 stage states、24 deep states、failures=[]**；最低可见字 **10.80625 CSS px**，手机 controls 最大底边 **843.796875 px**。固定 build **139 页**，scoped `git diff --check` 通过。
- 上方 ML-229 Step 3／Step 5 及 ML-228 作者 section 原样保留；作者段的「ML-228 保持开放」由本节按已审范围更新。真实儿童冷读、真实 SGLang／tokenizer／服务器／GPU 与辅助技术验证未运行。证据 `state/coord-1217-1010-review/fixed-review.md`。

## 2026-12-17 ML-231 Step 3：tokenizer 入口、信任边界与失败分支（待协调固定复审）

- **范围**：只返工 Ch.39 Step 3 及 Steps 2→3→4 接缝、双语 deep／MDX、规划来源、生成 transcript 和定向审计；不改 ML-230、ML-229、ML-232、其他章或其他书。章保持 `ready:false`，`transcript/README.md` 不含本章入口。
- **真实入口与加载对象**：台上从 `run_benchmark → get_tokenizer → AutoTokenizer.from_pretrained → tokenizer` 开始，再进入 X/A 的 `tokenizer.encode(prompt)`。deep 补充 `tokenizer_id` 的回退链： `--tokenizer`、`/model_info`、`args.model`，并把请求 `model_id` 与 tokenizer 分开；客户端不在这条路径加载模型权重。
- **信任与失败**：SGLang 写死 `trust_remote_code=True`，Transformers 5.19.0 默认 `False`，因此本 benchmark 不需要额外 trust CLI flag。自定义 tokenizer/config 代码可能在 benchmark 客户端执行，不来自 ShareGPT JSON。未捕获的加载错误会阻止数据集构造和生成请求，但此前的 HTTP 调用可能已经发生。构造例不证明某个仓库需要 remote code。
- **记录与终相**：真实 random 调用 `tokenizer.encode`，教程 ID `[10,20,30]` 仍是构造值。3 个 ID 重复为 9 个，保留前 8 个，申请输出仍是 4，不是原 assistant 的 50。`--tokenize-prompt` 保留 `input_ids`，默认解码为 `text`；两种模式都会加载 tokenizer。手机末相用一张完整摘要保留全部准备、信任、失败、重复、截断、输出与 X/A→Y 接缝。
- **独立 reviewer**：首轮 NO-GO 指出 reduced-motion 丢失准备信息、手机调用链绕开 `get_tokenizer`、默认文本分支缺失；跟进又指出早期标题把 tokenizer 放到 helper 前。逐项修正并补强 phase 0／终相顺序与内容断言后，同一 reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml231-final/report.json` 为 **24 entries／44 stage states、8 deep states、`failures=[]`**，覆盖英中桌面与 360／390／430 px、direct／previous／reduced、全部五相、Step 4 接缝和双语三宽抽屉。逐相检查入口顺序、加载对象、trust、CLI、客户端代码、失败、默认文本、重复截断、接缝、卡片包含、字号和手机纵向预算。最低可见字 **10.760417 CSS px**，controls 最大底边 **830.546875 < 844**；KaTeX error、deep overflow 均为 0。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `c14affb54c009831b59c006adf20afeb1f563778241ef08071a007afd898b065`、6 steps、0 flags；全章 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=23000` zh-check **all clear**；本章英文 mobile 和 Step 3 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。代表图 `.bot/out/ml231-final/s3-zh-390-reduced-p4.png`；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 tokenizer／SGLang／服务器／GPU、辅助技术和全站回归未运行。ML-231 保持开放，新增／关闭协调 finding **0／0**。下一单元先重读 direction／review，候选 **ML-233**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | SGLang 先准备把文字变成 ID 的工具，三个构造 ID 重复成九个，再去掉第九个，申请输出仍是 4。 | 24 | 0 | 0 |

## 2026-12-17 ML-230 Steps 1／4：公开原始行到 canonical fields 与覆盖身份（待协调固定复审）

- **范围**：只返工 Ch.39 Step 1、Step 4 及 Step 1→2、Step 3→4→5 接缝、共享数字、双语 deep／MDX、生成 transcript 和定向审计；不改 ML-228 已关闭的筛选结果、ML-229、ML-232、其他章或其他书。章保持 `ready:false`，`transcript/README.md` 不含本章入口。
- **公开记录与字段**：Step 1 用公开 ShareGPT 行 `QWJhYvA_0` 展示 12 条消息＝6 轮对话，保留第 0、1 条，去掉其余 10 条和原始 ID。human `Summarize…` 成为 prompt；GPT `Here are…` 经 tokenizer 决定自然 `output_len`，参考原文不保存。原始行没有 tools 或行级 language，数据集元数据标 en；这些字段都不进入本 loader 的 `DatasetRow`。未运行 tokenizer，所以没有编造公开行长度。X／Y 是另一组 constructed random 示例，仍是 74／96。
- **覆盖身份**：Step 4 的构造溯源标签 `raw-A` 到 `raw-F` 在两个分支中都对应同一 canonical A–F。SGLang 在洗牌前丢弃真实原始 ID，因此这些标签只保留教学身份，不冒充运行时字段。覆盖只改 `output_len`；自然选择 B,E＝15，覆盖选择 B,D＝18，未检查行仍不生成 DatasetRow／replay。
- **独立 reviewer**：general reviewer 对 Step 1／Step 4 及上述接缝均给 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、源／DOM 最终显示洞 **0**，must-fix 0。独立获取公开行与元数据，并复算两个分支。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml230-audit-final/report.json` 为 **20 entries／92 stage states、16 deep states、`failures=[]`**，覆盖英中桌面与 390 px、direct／previous／reduced、全部相位和双语三宽抽屉。逐相检查公开行、字段损失、X／Y 身份、raw ID、筛选结果、接缝、卡片包含、字号和手机纵向预算。最低可见字 **10.130859 CSS px**，controls 最大底边 **836.734375 < 844**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `50679631e18c35310b73b11bf13ef4126c4f230148e393b512096e38c3bff76c`、6 steps、0 flags；全章 readability **0 mechanical problems**；deep-check **ok（6 steps）**；`WAIT=23000` zh-check **all clear**；本章英文 mobile 和 Steps 1／4 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。代表图 `.bot/out/ml230-audit-final/s1-zh-390-direct-p2.png`；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 tokenizer／SGLang／服务器／GPU、辅助技术和全站回归未运行。ML-230 保持开放，新增／关闭协调 finding **0／0**。下一单元按 direction 接 **ML-231**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | 源／DOM 显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 公开对话留下第一个问题，数第一个回答的 token；另一组构造行分别合计 74 和 96。 | 24 | 0 | 0 |
| 4 | 12 | 输出都改成 4 后，raw-D 和 raw-B 入选，合计从 15 变 18，原始行没变。 | 24 | 0 | 0 |

## 2026-12-17 ML-232 Step 6：cache key、内存／磁盘复用与失效边界（待协调固定复审）

- **范围**：按 direction 先复核 ML-228 后续，独立 reviewer 对 `f9091b5780` 及当前接缝给 scoped GO，无新增工作。随后只新增 Ch.39 Step 6 并改 Step 5→6→Ch.40 接缝、共享数字、双语 deep／MDX、生成 transcript 和定向审计；不改 ML-229／230／231、其他章或其他书。章保持 `ready:false`，`transcript/README.md` 不含本章。
- **真实缓存路径**：台上用独立的 GSP 构造例说明 generated-shared-prefix 的 pickle 数据行缓存，以及 `get_available_tokens` 的一项内存缓存。K5 由设置和 tokenizer 类型组成，model 名不进入 key，文件名不来自数据行内容。输出 6 改用 K6；GSP ratio 改变长度但不改 key，所以绕过磁盘；多轮也留在 key 外。model-B 类型相同但 ID 不同，可能读到旧行；损坏文件报错且不自动重建。
- **终态与接缝**：末相保留首次内存未命中和磁盘写入，K5 命中不调用内存，K6 重建才命中内存，不把两次运行混成同一状态。GSP ratio 与第 2 步 `random_range_ratio` 分开。最后回到 A–D，问 warmup W 是否加入 88 token；Ch.40 Step 1 回答 W 的 24 token 不进入报告。
- **独立 reviewer**：第一轮 NO-GO 指出终态状态混用、术语未解释、deep／舞台不一致、ratio 撞名和章末断链。第二轮确认这些修复后又指出临时 ready 和首相“已有副本”错误；恢复 `ready:false`、改成未来保存，并补 ratio／turns 不进 key 的原因后，同一 reviewer 终审 **scoped GO**：Step 6 与相邻接缝易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**，must-fix 0。独立冷读确认剩余理解洞为 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml232-audit/report.json` 为 **32 entries／88 stage states、16 deep states、`failures=[]`**，direct／previous 覆盖英中 1440／390 的全部九相，360／430 只覆盖 reduced-motion 末相，另测双语抽屉。逐相检查内存／磁盘状态、K5／K6、GSP ratio、冷启动、model-B、损坏文件、章末交棒、own-card containment、字号和手机纵向预算。最低可见字 **10.760 CSS px**，controls 最大底边 **842.797 < 844**。
- **硬门**：build **139 页**；跟进把 pickle 写入分支引用从 `355-362` 更正为 `361-365`，并把覆盖描述限定为 direct／previous 的 1440／390 全九相与 360／430 reduced-motion 末相。修正后 transcript 连跑同 SHA-256 `505235b949648d13f098d4490900345d5a69b5ce4197e3d73db7275f4d0bdc86`、6 steps、0 flags；全章 readability **0 mechanical problems**；deep-check **ok（6 steps）**；zh-check **all clear**；本章英文 mobile 和 Step 6 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。代表图 `.bot/out/ml232-audit/s6-zh-390-direct-p8.png`；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 tokenizer／pickle／模型／服务器／GPU、辅助技术和全站回归未运行。ML-232 保持开放，新增／关闭协调 finding **0／0**。下一单元按 direction 接 ML-233。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 6 | 12 | 设置不变时直接读旧行；输出长度变了就换新文件，内存仍留一份有序 ID 供重建。 | 24 | 0 | 0 |
## 2026-12-17 ML-229 Step 3：X/A 到 Y 的记录身份与 ShareGPT 接缝（待协调固定复审）

- **范围**：只返工 Step 3 及 Step 2→3→4 接缝，不改 Step 5 的指标账、其他章或其他书。Step 4 只标明新的 ShareGPT 记录集并保留全部筛选规则与结果。章保持 `ready:false`，`transcript/README.md` 不含本章入口。
- **记录与手机**：台上区分 X/A 的 prompt 8、申请输出 4 与 Step 5 Y 的 prompt 16、申请输出 8；Step 4 的 A–F 是另一套构造 ShareGPT 记录。手机保留九个 ID、截断、独立输出长度、六行筛选、两本合计和未检查行不生成 DatasetRow／replay。360／390／430 px 的 controls 最大底边为 **830.547 < 844**。
- **独立 reviewer**：初审及两轮跟进指出手机页脚碰撞、p／o 含义、ShareGPT 身份、审计入口、三宽度纵向预算、未检查行后果与 repeat-cell  containment。逐项修正后，同一 reviewer 终审 **scoped GO**：Step 3 与相邻接缝易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml229-step3-r4/report.json` 为 **24 entries／40 stage states、8 deep states、`failures=[]`**，覆盖英中桌面与 360／390／430 px、direct／previous／reduced、Step 4 next-seam 和双语抽屉。逐步检查记录身份、相位变化、repeat-cell  containment、页脚与卡片碰撞、字号和手机纵向预算。最低可见字 **10.760 CSS px**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `15f640b8a62bf4ca046381e09a9ff5b79d9df9b42ea984f45d3a80f8f18462ac`、5 steps、0 flags；Steps 3／4 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文 mobile 和 Steps 3／4 中文字号门均 **no layout breaks**；`git diff --check` 通过。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。代表图 `.bot/out/ml229-step3-r4/s3-zh-390-direct-p3.png`；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 SGLang／tokenizer／服务器／GPU、辅助技术和全站回归未运行。ML-229 保持开放，Step 5 的 88／410 账留到下一提交。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 3 | 12 | X/A 把三个 prompt ID 重复成九个，去掉第九个；它的申请输出仍是 4，第 5 步会换用 Y 的记录。 | 24 | 0 | 0 |

## 2026-12-17 ML-229 Step 5：88 个返回 token、410 ms 平均 E2E 与 2.000 s 报告窗口（待协调固定复审）

- **范围**：只返工 Step 5 及 Step 4→5→Ch.40 接缝、共享数字、双语 deep／MDX、生成 transcript 和定向审计；不改 Ch.40、其他章或其他书。Step 3 已在 `d972ec30d3` 提交并推送。
- **同一组响应账**：A–D 的 `(c,L)` 为 `(8,320)、(3,620)、(8,360)、(5,340)`。每行 `prompt + completion` 是 24、19、24、21，所以返回 token 分子是 88，不是申请时的 96。平均 E2E 是 `1,640 ÷ 4 = 410 ms`；报告窗口是 `1,840 + 160 = 2,000 ms = 2.000 s`，不是 410 ms。总吞吐为 `88 ÷ 2.000 = 44 token/s`，输出吞吐 12 token/s 和 `1,900／60+100` 归入图外推导。warmup W 不计入，Step 4 只改申请输出，不改响应字段。
- **手机与接缝**：手机保留四行 c／L、96→88、平均 L、D 和总吞吐，以及 ratio 1 与 warmup W 排除。360／390／430 px 的 controls 最大底边为 **842.797 < 844**。Ch.40 继续使用同一个 W、88、2.000 s 和 44 token/s。
- **独立 reviewer**：初审指出 response-row 文字越框、英文 caption 把 88 错写成输出分子、deep 把图外对象列为图上内容。逐项修正后，同一 reviewer 终审 **scoped GO**：Step 5 与相邻接缝易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：基线 `.bot/out/ml229-before-step5/report.json` 复现缺失的 c／L／410／D／44 和手机断裂。最终 `.bot/out/ml229-step5-r3/report.json` 为 **16 entries／36 stage states、8 deep states、`failures=[]`**，覆盖英中桌面与 360／390／430 px、direct／previous／reduced 和双语抽屉；逐相检查 c／L、96→88、平均 L、D、总吞吐、caption 分子、warmup 排除、response-row containment、字号和手机纵向预算。最低可见字 **10.760 CSS px**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `5a5afe53e19abe8c5dee5cbed1b03225dd96685ff7f1d9d542ad0bafd0f98174`、5 steps、0 flags；Step 5 readability **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文 mobile 和 Step 5 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。代表图 `.bot/out/ml229-step5-r3/s5-zh-390-direct-p4.png`；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 SGLang／tokenizer／服务器／GPU、辅助技术和全站回归未运行。ML-229 保持开放，下一合格 P1 为 ML-230。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 5 | 12 | 四个响应实际生成 8、3、8、5 个 token；输入加实际输出是 88，除以 2 秒得 44。平均每个响应耗时 410 ms，它不是那 2 秒。 | 24 | 0 | 0 |

## 2026-12-17 ML-228 Steps 1／2／4：构造记录与筛选规则可复算（待协调固定复审）

- **范围**：只返工 Steps 1、2、4 及相邻接缝，不改 Step 3、Step 5、其他章、其他书或已接受的 ML-226。类型为「修旧」。章保持 `ready:false`，`transcript/README.md` 不含本章入口。
- **记录与筛选**：Step 1 标明 `DatasetRow = prompt text + prompt_len + output_len`，Step 2 给出 A(8,4)、B(11,6)、C(14,7)、D(16,8) 及 49 + 25 = 74。Step 4 逐相演自然 A–E、未检查 F，再演覆盖 A–D、未检查 E／F；台上写明 prompt ≥ 2、检查到的 output ≥ 2、合计 ≤ 10、覆盖 output=4、保留两行即停。自然选 B、E＝15，覆盖选 B、D＝18。未检查行不生成 `DatasetRow`，也没有 replay。
- **手机与颜色**：Steps 1／2／4 使用紧凑手机布局，保留同一记录与全部机制。`N = natural`、`O4 = output 4` 及中文分支名就地定义；X／Y 与 trace 卡不占用输入／输出语义色，Step 4 的 KEEP 使用所属分支颜色。终态 controls 最大底边 **843.797 < 844**。
- **独立 reviewer**：general reviewer 初审 **NO-GO**，指出 A–F 检查范围、手机上缩写、Step 1 提前使用 ratio、两处形状越界及颜色复用。逐项修正并重新生成 transcript 后，同一 reviewer 终审 **scoped GO**：Steps 1／2／4 均易读 **12/12**、原十二项 **24/24**、内容洞 **0**、DOM／几何显示洞 **0**，must-fix 0。真实儿童冷读未运行。
- **定向审计**：`.bot/out/ml228-audit/report.json` 为 **32 entries／108 stage states、24 deep states、`failures=[]`**，覆盖英中桌面与 390 px、direct／previous／reduced、Step 4 全部 14 相和双语抽屉；逐相比对 natural／override 的每行结果及 B、E／B、D 选择，检查 swatch 相交和结果行包含。最低可见字 **10.806 CSS px**。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `7eaf956a66c999837e8c49b0dc13355f7dadfb4633bbe65175f61cb09567f6fe`、5 steps、0 flags；全章 readability **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文 mobile 和 Steps 1／2／4 中文字号门均 **no layout breaks**；`git diff --check` 通过。临时 ready 只用于生成与检查，交付前已恢复。
- **冷读范围**：`sequential: all previous ready chapters + current transcript`。真实儿童冷读、真实 SGLang／tokenizer／服务器／GPU、辅助技术和全站回归未运行。
- **证据边界**：代表图 `.bot/out/ml228-audit/s4-en-390-direct-p13.png` 与 `.bot/out/ml228-audit/s4-zh-390-direct-p13.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。ML-228 保持开放，新增／关闭协调 finding **0／0**。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 | DOM／几何显示洞 |
|---|---:|---|---:|---:|---:|
| 1 | 12 | 同样四个请求，X 的四行加起来是 74 个 token，Y 每行都是 16＋8，所以四行是 96 个。 | 24 | 0 | 0 |
| 2 | 12 | ratio 0.5 时，输入从 8 到 16 里抽，输出从 4 到 8 里抽；改成 1 后，只能抽到 16 和 8。 | 24 | 0 | 0 |
| 4 | 12 | 把检查到的输出改成 4 后，D 也能留下，所以入选行从 B、E 变成 B、D；留够两行就停，没检查的行不会变成请求。 | 24 | 0 | 0 |
