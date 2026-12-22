# 第 30 章评分卡 · Two stages, four microbatches

## 2026-12-22 作者复核 · ML-260 Step 7 原地拆分与 Step 6→7→8 接缝

**ML-260 保持开放；本节是作者修复材料，不转成协调 verdict。** general reviewer 首轮指出 Step 6→7 的对象与耗时重置未解释；补上回到 Step 5 的桥接后，同一 reviewer 终审 Step 7 与完整接缝均 **scoped GO，must-fix 0**。

| 范围 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 / 中间显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 7 · ML-260 | 12 | 每个大工作框拆成两个小框，同样 32 行和 32 MB 从交接四次变成八次，空闲等待减半。 | 24 | 0 / 0 / 0 | GO |
| Step 6→7→8 接缝 | 12 | 先回到四组和每段一片，再逐组拆半交接，最后看哪些已有工作能拆。 | 24 | 0 / 0 / 0 | GO |

- Step 7 先在 A 原来的位置按四行边界拆成 A1、A2，保留 `4+4=8` 行和 `4 MB+4 MB=8 MB`，再把同一对记录从 S0 移到 S1。B、C、D 依次重复，交接数为 `4→5→6→7→8`；全部交接后才出现 makespan 和 bubble 对照。ML-181 的 `2t→1t`、`5t→4.5t`、8t 有效工作、`8→4` 行/份、`4c→8c` 和 50 px = 1t 均未改变。
- 手机表头现明确写 `original 4 hand-offs／原 4 次交接`，只表示原方案；实时行继续写当前总数。`data-original-header` 探针逐相要求这个限定词，并排除旧的未标计数，因此 p2 的 `交接 5 次` 和 p8 的 `交接 8 次` 不再与另一个未标 `交接 4 次` 并存。
- Step 6 的双语舞台、deep 和 MDX 都明确回到 Step 5 的 A–D 与每段一片。手机把两张网格压到 308 viewBox 单位，A/B 记录、相位和公式不变，两种网格共用 18-unit 格宽；桌面共用 44-unit 格宽。
- 定向矩阵 `.bot/out/ml260-split-audit/report.json` 为 **46 entries、294 stage states（含 6 reduced 与 16 条接缝记录）、16 deep states、8 组实际 Step 6→7 接缝、240/240 visible state changes、failures=[]**。最低可见 SVG 字 **10.80625 CSS px**，手机 controls 最大底边 **842.078125 < 844**。scoped census 为 M=2／S=0／F=0／X=0，覆盖 Steps 7／8；接缝另有八组记录。
- 最终 build **150 页**；transcript **8 steps、0 flags**，双跑同 SHA-256 `59d733089656b9781eef38fbfd57bceb5ccb4aea077f9b2f4695f56da5de67a4`；Steps 6／7 readability 均 **0**；英文章节及中文 Steps 6／7 三宽 mobile 均 **no layout breaks**；deep-check **ok（8 steps）**；zh-check **all clear**；`git diff --check` 通过。
- 当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过；呈现结论来自实际 DOM、相位和几何探针。真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-15 协调固定复审 `7d8bbce6deea` · ML-181 follow-up

**Steps 7／8 及 Step 7→8 接缝各 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞；ML-181 保持关闭。** 不重开或关闭 ML-179／180，不扩为整章 verdict。

- 固定教程 `0827bb3e` 独立核对：137 页 build；transcript 两次同 SHA `7278f9a07fb1a7462d65035d39289a8695b0d133f547a4d4637e3ad29293ebfb`；本章 readability、deep-check、zh-check、英中 mobile 全过。
- 独立矩阵 **38 entries、110 stage＋6 reduced＋16 deep states、72/72 visible state changes、failures=[]**；最低 **11.2984375 CSS px**，手机控件最大底边 **843.4375**；census **M=2／S=0／F=0／X=0**。矩阵行与请求身份已分开，未来 token 不能组成 decode、已有 prompt 分块可走 prefill、填入／收尾气泡与交接代价均闭合；代表中文手机中相、终相和 deep 实图已目检。
- 证据 `state/coord-1214-2220-review/fixed-review.md`、`ml181-audit/report.json`。独立 reviewer 子代理因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## 2026-12-14 协调固定复审 `e55cc3a128a2` · ML-179／180／181

**ML-179／180／181 关闭；Steps 1／3／7／8 与相邻接缝均 scoped GO，不扩全章。** 后续 `7d8bbce6` 的 ML-181 作者 follow-up 不继承本 verdict。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 一层装不下就拆到两张卡；权重和 KV 是分开的显存账，拆完才看 pipeline 气泡。 | 24 | 0 / 0 | GO · ML-180 关闭 |
| 3 | 12 | 一请求一格只是 decode 反例；真实多请求 PP 用含请求的 `ScheduleBatch` 和 `running_mbs[mb_id]`，先启动当前 microbatch，再处理前一个结果。 | 24 | 0 / 0 | GO · ML-179 关闭 |
| 7 | 12 | 同样 32 行工作拆成八份后气泡更小，但每份矩阵工作更少，交接从 4c 增到 8c；总工作不变。 | 24 | 0 / 0 | GO · ML-181 关闭 |
| 8 | 12 | prompt 分块能减少气泡，但分块越多交接越多；未来 token 不能凑组，填入和收尾都会留下空格。 | 24 | 0 / 0 | GO · ML-181 关闭 |

- Step 3 已限定单请求反例的适用范围并接到真实多请求实现；Step 1 在气泡前先给明标构造的拆层理由，KV 不混入权重预算。Steps 7／8 同屏保持 `4×8 = 8×4 = 32` 行／段、`32 MB` 构造激活账和 8t 有效工作，收益与固定交接代价同时出现，不宣布实测赢家。
- 定向审计：Step 1 **66 stage states、48/48 机制检查**；Step 3 **58 stage states、40/40**；Steps 7／8 **38 entries、110 stage states、16 deep states、72/72**。三者均 `failures=[]`。Step 8 手机 controls 最大底边 **843.4375 < 844**；`documentHeight: 895` 只记录，不设该断言。
- 固定 build **137 页**；目标 readability、deep-check、zh-check、英中 mobile 通过；transcript 双跑 SHA-256 均为 `1190bce92db7d5c967422c3d2b9d3998e1761dbcb8dd568e9673986c034026f4`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1214-2101-review/`。

## 2026-12-14 作者复核 · ML-181 矩阵行语义、气泡锚点与审计口径 follow-up

**ML-181 保持开放；本节是作者材料，不转成协调 verdict。** 独立 reviewer 对修正后的 Steps 7、8 及接缝均为 scoped GO。

| 范围 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 7 | 12 | A 仍只有 r1、r2 两个请求；八个矩阵行是八行计算，不是八个请求。A1、A2 各分四行，请求身份不变。 | 24 | 0 / 0 | GO |
| Step 8 与 Step 7→8 接缝 | 12 | 开头和结尾的空格是填入和收尾气泡；已有 prompt 分块可以交接，未来 token 不能凑组。 | 24 | 0 / 0 | GO |

- 台上和双语 deep 明确 `matrix row = one row of a request’s matrix work`，并说清不是一个请求；deep 用 first／second strip 表示两条布局带，不再用 row 同时指矩阵行和布局行。审计的中文断言改为新措辞，并带旧句负控。
- Step 8 caption 恢复 `fill and drain leave idle cells／填入和收尾会留下空格`，桌面收尾保留 `remaining bubbles = fill and drain idle cells`。原有 decode 反例、八格计算和两格空闲不变。
- 审计改报 **visible state changes 72/72**，不再把文字签名变化叫作机制相变。M=2 的对象证据分别是：Step 7 的小份 microbatch 记录与同尺 makespan／bubble 对象；Step 8 的当前 token 填色／描边、未来 token 的 `t2→?`，以及 prefill 的八格 compute 和两格 idle。
- 定向矩阵仍为 **38 entries、110 stage states（含 6 reduced）、16 drawer states、failures=[]**，最低可见 SVG 字 **11.298437499999999 CSS px**，手机 controls 最大底边 **843.4375 < 844**。build **137 页**；transcript 为 **8 steps、0 flags**，SHA-256 `7278f9a07fb1a7462d65035d39289a8695b0d133f547a4d4637e3ad29293ebfb`；本章英文及 Steps 7／8 中文 mobile、两步 readability、deep-check、zh-check 全过。
- 独立 reviewer 终审 **GO**，两步均 **12/12、24/24、0＋0 洞**，并确认 A 的两个请求与八个矩阵行不再冲突。真人儿童冷读、PNG 目检、真实模型／GPU／部署与辅助技术验证未运行。

## 2026-12-14 作者复核 · ML-181 Steps 7／8 与 Step 7→8 接缝

**ML-181 保持开放；本节是作者材料，不转成协调 verdict。** 独立 reviewer 对 Steps 7、8 及接缝均为 scoped GO。

| 范围 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 7 | 12 | 同样工作拆成八小份后，GPU 等得更少，但每份矩阵工作更少，还要各自交接一次；总工作不变。 | 24 | 0 / 0 | GO |
| Step 8 与 Step 7→8 接缝 | 12 | 已有 prompt 分块可以减少气泡时间，但分块越多，交接也越多；未来 token 不能凑组。 | 24 | 0 / 0 | GO |

- Step 7 同屏演出收益与代价：`4×8 = 8×4 = 32` 行／段，激活均为 `4×8 MB = 8×4 MB = 32 MB`，有效计算均为 8t；理想气泡从 2t 减到 1t，整批 makespan 从 5t 减到 4.5t。每份矩阵行数从 8 减到 4，固定交接成本从 4c 增到 8c。桌面柱共用 50 px = 1t，手机保留同一算式。行数、字节和 c 都是构造账，未测延迟，也不宣布真实赢家。
- 双语 deep 推导 `5t+4c` 与 `4.5t+8c`，并在图外说明小份方案只在 `c<t/8` 时降低该模型的总成本；GPU 利用率下降可能破坏理想的耗时减半。Step 8 收尾沿用同一权衡，不给 p1–p4 新增字节或延迟数字。
- 定向矩阵 `.bot/out/ml181-audit/report.json` 为 **38 entries、110 stage states（含 6 reduced）、16 drawer states、72/72 机制相变、failures=[]**，M=2／S=0／F=0／X=0。最低可见 SVG 字 **11.298437499999999 CSS px**，手机 controls 最大底边 **843.4375 < 844**。
- 固定 build **137 页**；transcript 连跑均 **8 steps、0 flags**，SHA-256 同为 `1190bce92db7d5c967422c3d2b9d3998e1761dbcb8dd568e9673986c034026f4`；本章英文及 Steps 7／8 中文 360／390／430 px mobile 均 **no layout breaks**；两步 readability 均 **0 mechanical problems**；deep-check **ok（8 steps）**；zh-check **all clear**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 独立 reviewer 终审 **GO**，两步均 **12/12、24/24、0＋0 洞**，并独立重算行数、字节、8t、气泡、makespan 和固定成本。真人儿童冷读、真实模型／GPU／部署与辅助技术验证未运行；当前模型和 reviewer 均未读取 PNG，未声称视觉通过。

## 2026-12-14 协调固定复审 `e0ca06d17f2c` · Step 8 与 Steps 2／5 分母解释

**ML-198／ML-178 关闭；两个范围分别 scoped GO，不互相替代，也不扩成其他步或全章 verdict。** Step 8 及 Step 7→8→9 接缝为一组；Steps 2／5 的 20%／25% 分母解释为另一组。

| 范围 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 8 与相邻接缝 | 12 | 把 microbatch 再拆成 chunk 后，两段流水线按顺序交接并重叠工作；手机也能从图读到 caption 和 controls。 | 24 | 0 / 0 | GO · ML-198 关闭 |
| Steps 2／5 分母解释 | 12 | 同样两格空闲，除以全部十个 stage 格是 20%，除以八格有效工作是 25%；两个分母回答不同问题。 | 24 | 0 / 0 | GO · ML-178 关闭 |

- Step 8 审计 **18 entries、58 stage states（含 2 reduced）、40/40 机制检查、failures=[]**；最低字 **11.298437499999999 CSS px**，手机 controls 最大底边 **843.4375 < 844**。此前超过 844 px 的纵向阅读断裂已消失。
- 分母审计 **24 entries、118 stage states（含 4 reduced）、90/90 机制检查、failures=[]**；最低字 **11.298437499999999 CSS px**，手机 controls 最大底边 **840.171875 < 844**。20% 与 25% 是不同分母，不是算术矛盾；1.6 仍只比较构造整批 makespan，不是实测加速比。
- 固定 build **137 页**；本章 transcript SHA-256 为 `a28f743ad7e86e3f6bb052b554b34ea3f2a20cbd55336d65f7eb6f80448ac176`。证据 `state/coord-1214-1627-review/ml198-audit.log`、`state/coord-1214-1730-review/ml178-audit-fixed2.log`。
- 独立只读复审因 API key 未授权未运行；真实儿童冷读、真实模型／GPU／部署和辅助技术验证未运行。之后的 ML-179／180 作者材料不继承本 verdict。

## 2026-12-14 作者复核 · ML-180 Step 1 与 Step 1→2 接缝

**ML-180 保持开放；本节是作者材料，不转成协调 verdict。** 独立 reviewer 终审 GO。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 模型需要 26 GB，一张卡只有 16 GB，所以两张卡分层装；A 先用一张再用另一张，还是留下两格空闲。 | 24 | 0 / 0 | GO |

- Step 1 在气泡网格前先给明标构造的显存例：八层各 3 GB，权重共 24 GB；KV 另计两份各 1 GB。单卡需要 26 GB，超过 16 GB；拆成两段后每段有 12 GB 权重和 1 GB KV，合计 13 GB，装得下。两条显存条共用 26 GB 尺度和 16 GB 标线，手机随后把详细条收进等价算式，不丢机制。
- `PP_MEMORY` 从每层权重、每段 KV、层数和段数推导全部数值并带漂移断言。双语 deep 和 MDX 明确这不是实测，也不表示 PP 是唯一部署办法。
- 定向矩阵 **18 entries、66 stage states（含 2 reduced）、8 drawer states、48/48 机制相变、failures=[]**，覆盖英中桌面、英中 360／390／430、直接打开、Step 2 返回和 reduced motion。最低可见 SVG 字 **11.2984375 CSS px**，手机 controls 最大底边 **839.515625 < 844**。
- 独立 reviewer 终审 **12/12、24/24、0＋0 洞 GO**，并核对 Step 2 串行基线接缝。这是作者材料，不转成协调 verdict；PNG 目检和真人儿童冷读未运行。

## 2026-12-14 作者复核 · ML-179 Step 3 与 Step 2→3→4 接缝

**ML-179 保持开放；本节是作者材料，不转成协调 verdict。** 独立 reviewer 终审 GO。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 3 | 12 | 每个 batch 装两个请求，电脑先做 A，再做 B，又回到 A，因为它保存了 A 的位置。 | 24 | 0 / 0 | GO |

- Step 3 先限定构造网格不表示默认一请求一格，再用两个构造请求列表展示真实的多请求 decode 结构。`running_mbs[mb_id]` 恢复保存的 running batch，真实顺序由共享数据派生为 A→B→A，C 只属于构造网格。
- stage 0 的 non-last 路径逐相执行 launch current → process previous result → send current proxy；末段发送 outputs。单请求反例只排除同一请求尚未生成的未来 token。
- 独立 reviewer 前两轮分别指出 batch 连续性、rank 作用域、术语负担、手机字段和终相断链；修订后终审 **12/12、24/24、0＋0 洞 GO**。真人儿童冷读未运行。

## 2026-12-14 协调固定复审 `b5fb932a470c` · Steps 1／7／8 及相邻接缝

**ML-177 关闭；Steps 1／7 scoped GO，Step 8 scoped NO-GO；不扩成其他步或全章 verdict。** 新增 **ML-198（P1）** 记录 Step 8 的手机纵向阅读断裂。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 1 | 12 | 同一组请求分成四个 microbatch，依次经过两张 GPU；slot 的含义不在后文改变。 | 24 | 0 / 0 | GO |
| 7 | 12 | 两张卡可以重叠处理不同 microbatch；同一组先 S0 后 S1 不等于两卡永远串行。 | 24 | 0 / 0 | GO |
| 8 | 12 | 把 microbatch 再拆成 chunk 后，两段流水线按顺序交接并重叠工作。 | 23 | 0 / 1 | NO-GO · ML-198 |

- ML-177 的术语与对象含义缺口已闭合：request group、microbatch、slot、decode／prefill、chunk 和 KV 在所属位置解释，Steps 1／7／8 的网格不再换义。
- 探针 **30 entries、108 stage＋6 reduced states、72/72 机制检查**，最低 **11.2984375 CSS px**。189 条失败中 **160 条**为过期 exact-string 断言，**29 条**为 Step 8 的真实手机几何失败；Steps 1／7 无 scoped 失败行。
- Step 8 的 controls 底边为 **1495.546875–1714.890625 CSS px**，超过 **844 px** 手机视口，故原十二项布局项记 23/24、最终显示洞为 1。代表图 `state/coord-1214-1341-review/ml30-s8-zh-390-final.png`。
- 固定 build **137 页**，八步 readability、deep-check、英中 360／390／430 px 通用 mobile 通过；transcript 两次 SHA-256 同为 `79d9a8938a059ec4fb971db3fba59eaeb15bffbb8fbc1d008ea79bb1c89e4680`。通用 mobile 通过不抵消定向几何失败。
- 证据 `state/coord-1214-1341-review/fixed-review.md`、`ml177-report.json`。独立冷读因 API key 未授权未运行；真实儿童冷读、真实模型／GPU／部署和辅助技术验证未运行。
