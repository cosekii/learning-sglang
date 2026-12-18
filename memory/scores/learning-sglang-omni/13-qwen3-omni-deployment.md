# 第 13 章评分卡 · Qwen3-Omni deployment choices

## 2026-12-18 协调固定复审 · Omni-59 Step 10

固定 `e0a4150532cd51326b58b75dd8f5fa6f365c1c4e`。Ch.13 Step 10 与 Step 9→10→Ch.14 接缝 **12/12、24/24、0 内容洞、0 最终显示洞 scoped GO，Omni-59 关闭**，不扩其他步、后续提交或全章，不重开 Omni-43。

- 协调审计 **18 stage entries、130 stage states（含 2 reduced）＋8 deep entries、failures=[]**；手机 controls 最大底边 **793.453125 < 844**。
- pinned 公开实现 `9725235249df851281d4dc62a04b2d34b02ac0fe` 的 `config.py:446-448` 为 thinker `gpu=0`、talker `gpu=1`；GPU 来源行与 NOT-RUN 边界一致。
- 固定 build **141 页**；目标 readability、deep-check、英中三宽 mobile 和中文层门全过，transcript 两次同 SHA。
- 协调 verdict 晚于作者 scoped GO；它只覆盖 Omni-59，不覆盖同线后续 Ch.26。真实儿童冷读和真实模型／GPU／session／部署／辅助技术验证未运行。

## 2026-12-18 作者 scoped 复审 · Omni-59 Step 10 的 TP1 摆卡归属

**作者材料，Omni-59 保持开放，不转成协调 verdict，也不扩为全章新结论。** 独立 general reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**，must-fix 0。Step 9→10→Ch.14 接缝通过。

| 范围 | R1 小学生复述 | 易读分 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---|---:|---:|---:|---:|
| Omni-59 · Step 10 | 两种 checkpoint 的检查表都写明 thinker 在 GPU 0、talker 在 GPU 1；还没真跑，不能选赢家。 | 12 | 24 | 0 | 0 |

- 手机配置卡、手机末相和桌面 A/B 卡都写明 GPU 0 上有一个 TP1 thinker 进程，GPU 1 上是 talker；GPU 编号从 `QWEN_SPEECH_DEFAULT_STAGE_PROCESSES` 派生。双语 deep 与出处说明同步，A/B 输入、空记录、NOT-RUN 门槛和没有赢家的结论未改。
- 作者与 reviewer 独立审计的 SHA-256 同为 `86fc724d07ee8496e93eb888a59e621462e46beb4affc6af037d183b4b676230`：各 **18 entries、130 stage states（含 2 reduced）＋8 deep states，`failures=[]`**。最低桌面字 **10.0225 CSS px**、最低手机字 **10.7604 CSS px**，手机 controls 最大底边 **793.453 < 844**。
- build **140 页**；transcript 连跑同 SHA-256 `c7030430ad88c120cc4bf7bdf7003927f3fe761d366ddcf875787da39aacafa5`、**10 steps、0 flags**；Step 10 readability **0 mechanical problems**；deep-check **ok（10 steps）**；zh-check **all clear**；本章英文及 Step 10 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- 代表图 `.bot/out/omni59-step10/zh-390-direct-p7.png`。主模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。新增／关闭协调 finding **0／0**。

## 2026-12-17 协调固定复审 `f232d35defc6` · Omni-149／150

**Omni-149／150 关闭；两项已审范围均 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** 不扩其他步、后续提交或全章 verdict。

| 范围 | R1 小学生复述 | 易读 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---|---:|---:|---:|---:|
| Omni-149 · 全章循环徽标 | 循环标记留在图里，不碰标题，也不跑出画面。 | 12 | 24 | 0 | 0 |
| Omni-150 · Step 3 均值／结束标签 | 同一把 0–11 秒尺上，shared 与 isolated 的首音和结束标签不再相撞。 | 12 | 24 | 0 | 0 |

- Step 3 保留 shared／isolated 身份、首音均值 `2.680 s → 1.439 s` 与请求结束 `10.0475 s → 9.1875 s`；Step 4 的 H100 TP1 新例和 Step 6 的 `NO GB TOTAL · NO WINNER` 边界未改。
- 协调 direct 审计 **80 entries**，previous 审计 **80 entries**，均 `failures=[]`；英中桌面与 390 px 代表终相图已目检，caption 和 controls 可见。
- 固定 build **138 页**；Ch.13 transcript 连跑同 SHA-256 `b2f506bdb1b5cfebea7465101f20b35c921c2d241accf141a18e190a7d647faf`、**10 steps、0 flags**；英中全章 mobile、readability、deep-check、zh-check、`git diff --check` 全过。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、实时动画 pacing、真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1217-0310-review/fixed-review.md`、`k1/`。

## 2026-12-16 作者 scoped 复审 · Omni-149／150 循环徽标与均值标签

**作者材料，Omni-149／150 保持开放，不转成协调 verdict，也不扩为全章新结论。** general reviewer 终审 **scoped GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 范围 | R1 小学生复述 | 易读分 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---|---:|---:|---:|---:|
| Omni-149 · 全章循环徽标 | 循环标记留在图里，不碰标题，也不跑出画面。 | 12 | 24 | 0 | 0 |
| Omni-150 · Step 3 均值标签 | 同一把 0–11 秒尺上，talker 独占 GPU 后，首音等待从 2.680 秒变成 1.439 秒。 | 12 | 24 | 0 | 0 |

- `LoopProgress` 只在本章改为桌面 `y=20`、手机 `y=6`，共享组件和其他书未改。手机标题缩短后仍保留 Step 4 的新 H100 TP1 例与整卡 100% 分母，以及 Step 6 的 `NO GB TOTAL · NO WINNER／无 GB 总账或赢家` 边界。首轮 reviewer 指出这两条边界和桌面小字被误删或漏检，已在终审前补回。
- Step 3 首音标签改为从首音标记向右写，结束标签改为到结束标记向左写。当前基线未复现重叠，但 360 px 间距只有约 **1.60 CSS px**；修后三宽间距为 **45.38／49.60／55.22 CSS px**。0–11 秒尺、0–120 指数尺、shared／isolated 身份、p50／p90 样本和显示均值均未改。
- 最终定向矩阵：direct **80 entries**、previous **80 entries**，均 `failures=[]`；360 px 的 phase 0／1 各 **20 entries**，Step 3 正常 phase 4 **8 entries**，均零失败。桌面最低可见 SVG 字 **10.022537 CSS px**，Step 3 英文均值标签 **10.32625 CSS px**，循环徽标最低 **10.999964 CSS px**。探针另检查桌面全部可见文字字号、出界、徽标与均值标签碰撞。
- build **138 页**；Ch.13 transcript 连跑同 SHA-256 `b2f506bdb1b5cfebea7465101f20b35c921c2d241accf141a18e190a7d647faf`、**10 steps、0 flags**；英中全章 mobile、readability **10 steps、0 mechanical problems**、deep-check、zh-check、`git diff --check` 全过。
- 代表图 `.bot/out/omni149-150-final-v5/s3-en-1440-direct-final.png` 与 `s3-zh-390-direct-final.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、实时 pacing、真实模型／GPU／部署、辅助技术和全站回归未运行。新增／关闭协调 finding **0／0**。

## 2026-12-16 协调固定复审 `ddad4c15738d` · Omni-155 Step 10

**Omni-155 关闭；Step 10 与 Step 9→10 接缝 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** 不扩其他步、后续提交或全章；Omni-149 等独立 finding 不受影响。

- `a9968054` 的 Qwen A/B 仍是未运行记录，不是完成验证或测出的赢家；`ddad4c15` 只让 changing-record 图例出现在 phases 1–6。phase 0 没有 changing run，phase 7 仍无 winner。
- 当前实现保留 BF16 纸面算术、FP8 `UNKNOWN`、runtime/readiness `NOT RUN`、每臂 5 个空 `run 1/5` 模板；没有来源支持的 expected duration，不把空记录写成测量结果。
- 固定 build **137 页**；目标 readability、deep-check、zh-check、英中三宽 mobile 通过；transcript 双跑同 SHA。定向审计 **18 entries、130 stage states、2 reduced states、8 deep entries，failures=[]**，census `M:1/S:0/F:0/X:0`，20 张图。
- 最低桌面字 **10.022536764705881 CSS px**、最低手机字 **10.760334645669293 CSS px**；手机 controls 最大底边 **840.640625 < 844**。共享 loops badge 不并入本步。
- 独立 `4f13` 冷读因本机无此模型且 LM Studio 端口未监听而未运行，未换模型；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0500-review/fixed-review.md`，代表图 `omni155-step10/zh-390-direct-p7.png`。

## 2026-12-15 协调固定复审 `5e5066b0432a` · Omni-148 Step 10

**Omni-148 关闭；Step 10 与 Step 9→10→Ch.14 接缝 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** 不扩为其他章或整章新 verdict；Omni-149 等独立 finding 不受影响。

- 中文手机末相保留完整固定路线、GPU 0／1、TP1、BF16 余量、HTTP 200、A/B 记录和决策规则；前六相仍逐项展开，direct、previous 与 reduced motion 落到同一完整末相。
- 固定 build **137 页**；transcript 双跑均 **10 steps、0 flags**，SHA-256 同为 `a023764bd3cfcd75934823bf4c12bc6589dbe22f50e40cbc296a94a179efcf7e`；目标 readability、deep-check、zh-check、英中 mobile 全过。
- 独立审计 **18 entries、114 stage states（含 2 reduced）＋8 deep states，failures=[]**；手机 controls 最大底边 **840.640625 < 844**。代表桌面、手机和 deep 实图已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1711-review/fixed-review.md`、`omni148-audit/`。

## 2026-12-15 作者 scoped 复审 · Omni-148 Step 10 手机末相保留部署证据

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 general reviewer 终审 **GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0（DOM 几何）**，Step 9→10→Ch.14 接缝通过。R1：「先检查两种模型版本能否装下并启动，再在同样两张 GPU 上跑同样 8 路语音请求，只把 BF16 改成 FP8，比较所有记录后再选。」

- 旧手机末相只留六个栏目名，缺少固定路线、GPU 0／1、TP1、BF16 余量和 HTTP 200。现在末相保留这些证据、A/B 次数、首音与其他记录、决策规则、queued audio 定义和章末问题。前六相仍逐项展开一张卡，reduced motion 直接落到同一完整末相。
- 桌面最小可见 SVG 字从 **9.870680** 提到 **10.022537 CSS px**，中文两条 footnote 不重叠。手机图高为 254 units，三宽 controls 最大底边 **840.640625 < 844**；最低可见字 **10.760335 CSS px**。双语 deep 的公式、构造计划和未实测边界与本图一致，无需改写。
- 定向审计 `.bot/out/omni148-step10/report.json`：**18 entries、114 stage states（含 2 reduced）＋8 drawer states，M=1／S=0／F=0／X=0，failures=[]**。覆盖英中桌面、英中 360／390／430 px、direct／previous、reduced motion 和双语抽屉；逐相核对六组证据和末相完整记录。Step 9 默认回归另为 **18 entries、130 stage states＋8 drawer states，failures=[]**。
- build **137 页**；transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `a023764bd3cfcd75934823bf4c12bc6589dbe22f50e40cbc296a94a179efcf7e`；Step 10 readability **0 mechanical problems**；deep-check **ok（10 steps）**；zh-check **all clear**；本章英文及 Step 10 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 代表图 `.bot/out/omni148-step10/zh-390-direct-p6.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。Omni-149 不在本单元范围。

## 2026-12-15 作者 scoped 复审 · Omni-143 Step 6 量化范围而非显存总账

**作者材料，finding 保持开放，不转成协调 verdict。** 独立 reviewer 终审 **GO**：易读 **12/12**、原十二项 **23/24**、内容洞 **0**。R1：「BF16 每个权重用 16 bit；INT4 只压 thinker 层，talker 和 code2wav 仍用 16 bit。」Step 5→6→7 与 Step 6→10 接缝通过。

- 删除 BF16≈60、FP8≈40、INT4≈30 GB 柱及全部派生比例和常量。六行表格改列五个组件的参数量与量化范围，另用一行说明输出、每个 token 的数列、数值缩放和 gate 的排除范围。INT4 只量化 thinker 层；talker 和 code2wav 仍用 BF16，gate 的 float 与其他 tensor 的 BF16 不再混写。参数来源 `Learning SGLang Ch. 19 Step 1`、`30.5B ≈ 9 × 3.3B`、KV 和工作显存均在台上。
- 动画拆为组件行→FP8→INT4 范围→KV／工作显存与大小比较。Step 10 改为 `native FP8 checkpoint`，仍分别检查显存和 readiness，再保留质量证据与本地 A/B；没有实测赢家。双语 deep 只把 `p_w ÷ 8` 称为标称载荷，不含 scales、打包和 metadata；60/40/30 只在出处里作为不采用的含义不明数字。
- 定向审计 `.bot/out/omni143-audit.mjs`：**11 个动画入口、44 个逐相状态＋2 个 reduced 状态，M=1／S=0／F=0／X=0，failures=[]**。覆盖英中桌面、英中 360／390／430 px、direct／previous，核对六行记录、相位分离、ARIA、文字几何、字号和手机纵向预算；最低 **10.32625 CSS px**，手机 controls 最大底边 **840.59375 < 844**。双语桌面与三宽抽屉共 **8 个状态**，焦点、展开、document／drawer／KaTeX／table 横溢全过。机械最终显示洞 **0**；PNG 未目检。
- build **137 页**；transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `a023764bd3cfcd75934823bf4c12bc6589dbe22f50e40cbc296a94a179efcf7e`；Step 6 readability **0 mechanical problems**；deep-check **ok（10 steps）**；zh-check **all clear**；本章英文及 Step 6 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-15 协调固定复审 `040e50bfb193` · Omni-137

**Omni-137 关闭；Step 8 与 Step 7→8→9 接缝 scoped GO：易读 12/12，原十二项 24/24，0 内容洞，0 最终显示洞。** 不扩为 Steps 1–7、9–10 或整章 verdict，也不改其他 finding。

- 固定教程 `0827bb3e` 独立核对：137 页 build；transcript 两次同 SHA `6fb3c567b6f988976ab08aa52da8a87e8bc4b3ff27e22b082b3c4f7de468c50d`；本章 readability、deep-check、zh-check、英中 mobile 全过。
- 独立矩阵 **22 entries、96 stage＋2 reduced＋8 drawer states、84 transitions、failures=[]**；最低 **10.32625 CSS px**，手机控件最大底边 **840.59375**。状态池身份、无状态接收、25 旧帧丢弃／10 新帧输出与 Step 9 播放推导一致；代表中文手机中相、终相和 deep 实图已目检。
- 证据 `state/coord-1214-2220-review/fixed-review.md`、`omni137-audit/report.json`。独立 reviewer 子代理因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## 2026-12-14 协调固定复审 `e55cc3a128a2` · Omni-135／136

**Omni-135／136 关闭；Steps 2／5 与各自相邻接缝均 scoped GO，不扩成 Step 8、其他步或全章 verdict。** 后续 `040e50bf` 的 Omni-137 作者材料不继承本 verdict。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 2 | 12 | 图片和文字先各自变成输入，再在 `mm_aggregate` 汇合后进 thinker；语音模式把汇合移到 thinker 内，只亮当前真正走通的边。 | 24 | 0 / 0 | GO · Omni-135 关闭 |
| 5 | 12 | 80.9 GB 比 80 GB 多 0.9 GB，所以默认要两张卡； held-back budget 已经在 80.9 里，不能再减一次。 | 24 | 0 / 0 | GO · Omni-136 关闭 |

- Step 2 用模态会变化的同一请求上演输入分支、汇合位置和语音模式的差别；Step 5 先给 `80.9 − 80 = 0.9 GB over` 的判断和默认两卡结论，完整乘法留在 deep，并写全 `Learning SGLang Ch. 19 Step 4` 的回指。
- 两步定向审计各 **18 entries、82 stage states、2 reduced states、8 deep states、failures=[]**。固定 build **137 页**；目标 readability、deep-check、zh-check、英中 mobile 通过；transcript 双跑 SHA-256 均为 `696d7a0d2db8200c733a482086892c92f2f619a2a0ab3a7e5684434a0f8e8d08`。
- 独立 reviewer 因 API key 未授权未运行；协调人按固定源码、双语 transcript、机制审计与实图直接裁决。真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1214-2101-review/`。

## 2026-12-14 作者 scoped 复审 · Omni-137 Step 8 状态池满后的无状态解码

**Scoped GO，不扩成其他步、全章或协调 verdict；Omni-137 保持开放。** 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 8 | 12 | 两个声音转换器各有 64 个保存工作的位置。位置全满时仍会接收请求，把最多 25 帧旧内容和 10 帧新内容一起重算，丢掉旧声音，只发出新声音。 | 24 | 0 / 0 |

- 前四相保留默认 `32 × 1 = 32` 和 replica2 每个 code2wav 的 `2 × 32 = 64`，并明确 r0、r1 是两个独立状态池。后四相让同一条构造流 S 经历 `64/64 → ACCEPTED → stateless for life → 25 旧＋10 新＝35 帧输入 → 丢弃 25 帧旧输出 → 只发 10 帧新声音`。窗口间不保存 decoder 状态；重读会增加工作，本章没有实测延迟成本或收益。
- 独立 general reviewer 初审发现 `800 ms` 没有台上推导、蓝色同时表示接收和新声音，判 **NO-GO、21/24、1＋1 洞**。本步删去该时长，播放时长仍由 Step 9 推导；接收卡改为中性色，蓝色只表示新帧和新声音。复审为 **GO、12/12、24/24、0＋0 洞**。不转成协调 verdict，真人儿童冷读未运行。
- `.bot/out/omni137-step8/report.json`：**12 个常规入口、96 stage states、84/84 机制相变，另有 2 reduced、8 drawer 和 2 个 Step 9 接缝记录，failures=[]**，M=1/X=0。覆盖英中桌面、英中 360／390／430、direct／previous、reduced motion 与抽屉；逐相核对池容量、接收、无状态、25:10 输入比例、旧输出丢弃、新输出发出、ARIA、文字几何与手机纵向预算。最低可见 SVG 字 **10.32625 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **137 页**；preview transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `fa46c8ea8213268cc874bfce77bb3f01b67ef059258cbacd964db1f0d8eff865`；本章英文及 Step 8 中文 360／390／430 px mobile 均 **no layout breaks**；Step 8 readability **0 mechanical problems**；deep-check **ok（10 steps）**；zh-check **all clear**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `e0ca06d17f2c` · Steps 4／5／7／9 与相邻接缝

**Omni-131／132／133／134 关闭；Steps 4／5／7／9 均 scoped GO，不扩成 Step 10 或全章 verdict。** Omni-148 只保留 Step 10 的开放子项，Omni-149 继续跟踪共享标签问题。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 4 | 12 | 新的 H100 TP1 同卡例里，不填设置时 AR 得 73 格并另留 5 格；显式写 0.78 得 78 格且跳过预留，写 0.73 会被拒绝。 | 24 | 0 / 0 | GO · Omni-131 关闭 |
| 5 | 12 | 用每个 token 的 KV 下账和十进制 GB 换算，解释为什么可保存 token 数减半后能装下。 | 24 | 0 / 0 | GO · Omni-132 关闭 |
| 7 | 12 | r0、r1 是两对独立的 talker＋code2wav；每对有自己的上限，不是把两路声音塞进同一进程。 | 24 | 0 / 0 | GO · Omni-133 关闭 |
| 9 | 12 | 启动服务器后依次发两个小请求，两个 HTTP 200 才表示就绪；之后的 A/B 只改一个设置，客户端耗时与播放卡顿分开记。 | 24 | 0 / 0 | GO · Omni-134 关闭 |

- Step 4 在图上和 caption 明说本例为 unset，并区分显式 0.78／0.73；Step 3 的 H200／TP2 测量与 Step 4 新的 H100／TP1 同卡例已在接缝处分开。Step 5 的常量、构造下限和换算均在台上，Step 7 的副本身份和 vocoder 名称一致，Step 9 保留启动、readiness 和后续 A/B 的先后顺序。
- 固定审计四步各 **18 entries、8 drawer states、2 reduced states、failures=[]**；Steps 4／5／7／9 分别 **50／82／50／130 stage states**。最低手机字 **10.760237068965516 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- 固定 build **137 页**；本章 transcript SHA-256 为 `6642b3feabdd719d8dba377eda875e99a68fbcf69f55dcc542e38991aa0f2da6`。证据 `state/coord-1214-1730-review/omni13-step{4,5,7,9}-audit.log`。
- 独立只读复审因 API key 未授权未运行；真实儿童冷读、真实模型／GPU／部署和辅助技术验证未运行。本次只审固定提交和上述接缝，之后的作者提交不继承本 verdict。

## 2026-12-14 作者 scoped 复审 · Omni-136 Step 5 先判断溢出，再展开账目

**Scoped GO，不扩成其他步、全章或协调 verdict；Omni-136 保持开放，Omni-132 的常量与推导仍然保留。** 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 5 | 12 | 旧例移卡前是 85.7 GB，当前默认移卡后仍是 80.9 GB，超过 80 GB；把 token 上限减半后，账上还余 2.254272 GB。 | 24 | 0 / 0 |

- 台上先给 `80.9 − 80 = 0.9 GB over` 和默认两卡仍放不下的结论，再列常量与结果。完整回指写成 Learning SGLang Ch. 19 Step 4，并说明旧例 32,768 token 的视频测试最低账在移卡前为 85.7 GB，所以 talker 移到 GPU 1。当前 65,536 token 的 80.9 GB 是移卡后的另一个时点。
- 权重、token 数和百分比的完整乘法移到双语深入讲解的 `Worked numbers behind the stage／图外推导`；台上保留 Omni-132 要求的常量含义、来源和 `48 × 4 × 128 × 2 × 2 B = 98,304 B → 96,000 B = 96 KB` 推导。4.8 GB 比例外预留已在 82.6 GB 中计一次，移卡只减 8.0 GB talker，不再减预留。
- 独立 general reviewer 首轮给 **GO、12/12、24/24、0＋0 洞、must-fix 0**，但沿用了过期的 readability 结果，漏检英文新 caption 的 R4；该结论不替代后续硬门复测。不转成协调 verdict，真人儿童冷读未运行。
- `.bot/out/omni136-step5/report.json`：**18 entries、82 stage states（含 2 reduced）、8 drawer states、failures=[]**，M=1/X=0。覆盖英中 × 1440／360／390／430 × direct／previous 全五相、reduced motion 和抽屉；逐相检查开头判断、回指顺序、常量、柱宽、ARIA、文字几何与手机纵向预算。最低桌面字 **11.063839285714286 CSS px**，最低手机字 **10.760237068965516 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **137 页**；preview transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `a756225343e99eb99b6d642aba136f89c4d1f778456bcff93b24142dcd7041f7`；本章英文及 Step 5 中文 360／390／430 px mobile 均 **no layout breaks**；Step 5 readability **首轮误在重生成前检查旧 transcript，新英文首句实际 18 words、未过；20:35 follow-up 缩至 15 words，重生成后复测为 0 mechanical problems，新 SHA-256 `696d7a0d2db8200c733a482086892c92f2f619a2a0ab3a7e5684434a0f8e8d08`**；deep-check **ok（10 steps）**；zh-check **all clear**；真实 numbers 模块算术断言和 `git diff --check` 通过，第 1 本受保护路径零 diff。
- 当前模型不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 作者 scoped 复审 · Omni-135 Step 2 输入汇合与输出分支

**Scoped GO，不扩成其他步、全章或协调 verdict；Omni-135 保持开放。** 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 同一条文字＋图像＋声音请求，纯文字在 mm_aggregate 汇合，语音在 thinker 汇合；要声音时仍保留文字回答，再增加 talker 和 code2wav。 | 24 | 0 / 0 |

- 同一条构造请求 R 在两种部署中保持相同输入。三条活跃输入分支分别进入 `mm_aggregate` 或 thinker，语音 thinker 持有同一项 `wait_for + merge_for_thinker`。`modalities` 加入 `"audio"` 后保留 decode，只新增 talker 和 code2wav。图中明确限定为 thinker 的输入汇合与输出路线，不冒充展开 talker 的早到输入投影。
- 独立 general reviewer 初审发现手机橙色 talker 路径完整覆盖蓝色 decode 路径，判 **NO-GO、23/24、0＋1 洞**。decode 与 talker 改用 x=245／270 的分离几何，审计新增逐相路径重叠检查和旧路径负控；同一 reviewer 终审 **GO、24/24、0＋0 洞**。不转成协调 verdict，真人儿童冷读未运行。
- `.bot/out/omni135-step2/report.json`：**18 entries、82 stage states（含 2 reduced）、8 drawer states、failures=[]**，M=1/X=0。覆盖英中 × 1440／360／390／430 × direct／previous 的全部五相、reduced motion 和抽屉。最低桌面字 **10.32625 CSS px**，最低手机字 **10.760091145833332 CSS px**，手机 controls 最大底边 **837.96875 < 844**。
- build **137 页**；transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `0f6b034bca5e833d692824baabc6c0158fe6fb34dab735917d8a01fb2b09af5f`；本章英文及 Step 2 中文 360／390／430 px mobile 均 **no layout breaks**；Step 2 readability **0 mechanical problems**；deep-check **ok（10 steps）**；zh-check **all clear**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 当前模型不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 作者 scoped 复审 · Omni-134 章题与 Step 9 执行链

**Scoped GO，不扩成其他步、全章或协调 verdict；Omni-134 保持开放。** 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 9 | 12 | 先启动服务器，依次发两个小请求；两个 HTTP 200 表示服务器就绪，再只改一个设置比较 A/B。客户端耗时和播放卡顿分开记，本章还没有选出赢家。 | 24 | 0 / 0 |

- 章题由「部署调优」收窄为 `Qwen3-Omni deployment choices／Qwen3-Omni 部署选择`，不再承诺已经调优或选出结果。Step 9 台上给出公开文档的完整启动命令、`POST /v1/chat/completions`、两个顺序 HTTP 200、`UP` 和之后的 A/B。launcher 的 `modalities=["text","audio"]`、小图、一秒声音、短指令与每生成 stage 最多 8 tokens 均保留；没有本地赢家或 HTTP 实测声明。
- 独立 general reviewer 初审发现 Step 8 的 `Next` 把后续 A/B 计划写成了真实流量测量，双语已改为「给出启动命令和 readiness 链，再规划真实流量 A/B」。同一 reviewer 终审 **GO、12/12、24/24、0＋0 洞**，不转成协调 verdict；真人儿童冷读未运行。
- `.bot/out/omni134-step9/report.json`：**18 entries、130 stage states（含 2 reduced）、8 drawer states、failures=[]**，M=1/X=0。覆盖英中 × 1440／360／390／430 × direct／previous 的全部八相、reduced motion 和抽屉。最低桌面字 **10.32625 CSS px**，最低手机字 **10.760237068965516 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **137 页**；transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `6642b3feabdd719d8dba377eda875e99a68fbcf69f55dcc542e38991aa0f2da6`；本章英文及 Step 9 中文 360／390／430 px mobile 均 **no layout breaks**；Step 9 readability **0 mechanical problems**；deep-check **ok（10 steps）**；zh-check **all clear**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 当前模型不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 作者 scoped 复审 · Omni-131 Step 4 后续

**Scoped GO，不扩成其他步、全章或协调 verdict；Omni-131 保持开放。** 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 把新的 H100 想成 100 格：不填设置时，73 格给逐个写新 token/code 的 AR，5 格给输入处理；显式写 0.78 时 AR 拿全部 78 格，不再另留 5 格；写 0.73 会被拒绝。 | 24 | 0 / 0 |

- 台上把本例 `thinker.engine.mem_fraction_static = unset → AR 73%` 与显式替代设置分行：0.78 保持 78% 并跳过预留，0.73 被拒绝。手机也保留 `skip reserve／跳过预留`，不靠 deep 补这条区别。Step 4 标题明说新的 H100 TP1 同卡示例，双语 deep 和出处把它与 Step 3 的 H200 TP2 测量分开。
- 独立 general reviewer 初审发现手机漏写 `skip reserve／跳过预留`，补回后终审 **GO、must-fix 0**。该结论是作者材料，不转成协调 verdict；真人儿童冷读未运行。
- `.bot/out/omni131-step4/report.json`：**18 entries、50 stage states（含 2 reduced）、8 drawer states、failures=[]**，M=1/X=0。最低桌面字 **13.5078125 CSS px**，最低手机字 **10.760416666666666 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **137 页**；transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `9f654ea8c1d6e38f075e838b4f1df6a68cb96070f9abdcde4afee1a51a5b206e`；本章英文及 Step 4 中文 360／390／430 px mobile 均 **no layout breaks**；Step 4 readability **0 mechanical problems**；deep-check **ok（10 steps）**；zh-check **all clear**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- 当前模型不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `e072842c` · Omni-131 Step 4 与 Step 3→4→5 接缝

**Step 4 scoped NO-GO；不扩成其他步或全章 verdict。** 易读 **11/12**、原十二项 **22/24**、内容洞 **2**、最终显示洞 **0**。统一分母、逐段内容账和 94%／6% 的边界已补齐，但 **Omni-131 保持开放**，只收窄到配置状态与换例接缝，不新增重复 finding。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 4 | 11 | 把整张 H100 分成 100 份：thinker 的 78 份留下 5 份给 encoder 工作，73 份给 AR；表格其余份额合计后，还有 6 份没有声明用途。 | 22 | 2 / 0 |

- 两个保留内容洞：① 台上 `explicit AR fraction … · unset` 没有直白说出**本例就是 unset**，以及默认 unset 与显式 0.78／0.73 三条分支的区别；深入讲解虽有说明，首次读图仍会把当前配置与条件分支混在一起。② Step 3 是 H200／TP2／GPU 4、5、2，Step 4 在同样的 `2 of 5 · PLACEMENT` 标题下换成整卡 H100，却没有在图上或 caption 明说**新的 TP1 同卡示例**；深入讲解的 `colocated config` 不能完全补上这一步接缝。
- 独立冷读另提的术语、`100−94=6`、reserve 内容和 Step 4→5  outgoing question 经协调逐项复核：本步已有 94% 算式、6% 非实测空闲说明、encoder reserve 与两个 2% 的区分；深入讲解也明确 unset、显式分支及 TP1 同卡条件，因此不把这些重复算成额外内容洞。真实儿童冷读仍未运行。
- 固定审计 **18 entries、50 stage states（含 2 reduced）、8 drawer states、failures=[]**；最低桌面字 **13.5078125 CSS px**，最低手机字 **10.760416666666666 CSS px**，手机 controls 最大底边 **840.59375 < 844**。英中桌面与手机终相实图无新增裁切、碰撞或横溢；共享 `loops` 问题仍归 Omni-149，不在本 scoped 审计重复计洞。
- 固定 build **137 页**；transcript 两次 SHA-256 同为 `838b629a76c2b4dbdbec5a35874054b3d6c86559c9feeb55fb994a75e6e39d2c`；Step 4 readability、整章 deep-check、zh-check、英中 360／390／430 px mobile 与 `git diff --check` 全过。第 1 本受保护路径零 diff。
- 公开实现核对支持 94% 申报、`78%−5=73%`、encoder reserve 与未声明 6% 的机制解释；真实模型／GPU／部署和辅助技术验证未运行。证据 `state/coord-1214-1441-review/fixed-review.md`、`omni131-report.json`、两张终相图。

## 2026-12-14 作者 scoped 复审 · Omni-133 Step 7

**Scoped GO，不扩成其他步、全章或协调 verdict；Omni-133 保持开放。** 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 7 | 12 | 第二种部署增加一对 talker + code2wav：r0 是 GPU 1 的第一对，r1 是 GPU 2 的第二对；每个 talker 仍同时处理最多 32 个请求。 | 24 | 0 / 0 |

- 首次出现 `r0/r1` 前，台上就解释它们是第一、第二组 `talker_ar + code2wav` 副本对。vocoder 在 Step 7 与 Step 7→8 接缝统一称 `code2wav`，`codec_state_slots` 等技术字段不变。默认摆放、两对副本、32 请求上限、独立配对与容量非吞吐的含义均未改。
- 独立 reviewer 终审 **GO、must-fix 0**，只按源码、transcript、DOM 与几何证据判断；不转成协调 verdict，真人儿童冷读未运行。
- `.bot/out/omni133-step7/report.json`：**18 entries、50 stage states（含 2 reduced）、8 drawer states、failures=[]**，M=1/X=0。英中 × 1440／360／390／430 × direct／previous 全相位一致，r0/r1 身份、code2wav 名称和上限均通过。最低桌面字 **11.178879310344827 CSS px**，最低手机字 **10.760416666666666 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **137 页**；transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `988fc8b98bc90626f1d658884d1d1fd76bd378de899fbbe29c0b4ce86305e32e`；Step 7 readability **0 mechanical problems**；英中目标 mobile、deep-check、zh-check 和 `git diff --check` 全过。第 1 本受保护路径零 diff。
- 当前模型不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 作者 scoped 复审 · Omni-132 Step 5

**Scoped GO，不扩成其他步、全章或协调 verdict；Omni-132 保持开放。** 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 5 | 12 | talker 移到另一张卡后，第一张卡还多出 0.9 GB；把可保存的 token 数减半，就能装下。 | 24 | 0 / 0 |

- 台上先列出 `30.5B`、`2 B`、`65,536` 和四项 GB 常量的含义与来源，再由 `48 × 4 × 128 × 2 × 2 B = 98,304 B` 推出 KV 结构。构造下限账明确取小为 `96,000 B = 96 KB/token`，按 `1 GB = 1,000,000 KB` 计算，不冒充精确字节或实测占用。既有 `80.891456`、`77.745728` 和 `2.254272 GB` 结论保持不变。
- 独立 reviewer 终审 **GO、must-fix 0**，同样无法读取 PNG，只按源码、算术、DOM 与几何证据判断；不转成协调 verdict，真人儿童冷读未运行。
- `.bot/out/omni132-step5/report.json`：**18 entries、82 stage states（含 2 reduced）、8 drawer states、failures=[]**，M=1/X=0。英中 × 1440／360／390／430 × direct／previous 全相位一致，末相常量、算式和柱宽均通过。最低桌面字 **11.578125 CSS px**，最低手机字 **10.760416666666666 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **137 页**；transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `084a9b7466d404d83442a5af2a15d6066844e5a3669f3eba9e0623f49773c3d9`；Step 5 readability **0 mechanical problems**；英中目标 mobile、deep-check、zh-check、真实模块算术断言和 `git diff --check` 全过。第 1 本受保护路径零 diff。
- 当前模型不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `5d333c45` · Steps 7／9／10 与相邻接缝

**Step 7 scoped GO；Steps 9／10 scoped NO-GO；不扩成其他步或全章 verdict。** Omni-148 的 Step 7 子项通过，但 Steps 9／10 的最终手机画面仍缺本步关键证据，finding 保持开放；Omni-149 也保持开放。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 7 | 12 | 两个 talker 各自和一个 code2wav 配对；复制的是整条配对，不是把两个声音塞进同一个解码进程。 | 24 | 0 / 0 |
| 9 | 12 | 两个预热请求依次完成、返回 HTTP 200，才算 replica2 就绪；手机末相却看不到这个 HTTP 证据。 | 23 | 0 / 1 |
| 10 | 12 | 先固定精度、路线和摆卡，再分别检查显存与 readiness；手机末相只剩栏目名，具体检查证据没有展开。 | 23 | 0 / 1 |

- 固定 Omni 审计 **150 states、56 个原始失败行**：Step 7 **26 states、0 failures**；Step 9 **66 states、8 个手机末相缺 `HTTP200`**；Step 10 **58 states、48 个手机末相缺失**，涉及 `77.745728`、`2.254272`、`HTTP200`、`TP1`、`GPU0`、`GPU1`。
- 中文 390 px 实图确认 Step 9 缺 readiness 的 HTTP 证据，Step 10 末相只剩检查栏目名，固定路线、摆卡和显存证据未展开。内容仍完整，故两步各记一个最终显示洞，不记内容洞；通用机械门通过不抵消该问题。
- 固定 build **137 页**，目标 readability 与整章静态检查通过；十步 transcript 两次 SHA-256 均为 `f139403c56508394c5a4fd601282bdc9060c28752be77ed423b73192dc4a917f`。
- 独立冷读因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1214-1231-quality/fixed-review.md`、`omni-audit/`。

## 2026-12-14 作者 scoped 复审 · Omni-131 Step 4

**Scoped GO，不扩成其他步、全章或协调 verdict；Omni-131 保持开放。** 易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 把整张显卡分成 100 份：thinker 的 78 份里，73 份用来逐个生成新内容，5 份留给输入处理；表格还说明了其他每一份的用途。 | 24 | 0 / 0 |

- AR 已解释为 auto-regressive，所有份额共用整张 H100 的分母。表格分别标出 thinker 权重／工作显存／KV、两个 encoder stage、5% encoder 预留、talker、code2wav 和未申报 6% 的内容；没有编造三者的 GB 拆分。显式 0.78 匹配 stage 申报并跳过预留，显式 0.73 与申报冲突并被拒绝。
- 独立 reviewer 首轮指出显式匹配值不清，随后指出 stale transcript 和 reduced-motion 覆盖 normal audit entry；三项修正后终审 **GO**。报告同时修正了审计自身的文字归一化、CTM 尺度和 750 ms 末相采集。
- `.bot/out/omni131-step4/report.json`：**18 entries、50 stage states（含 2 reduced）、8 drawer states、failures=[]**。英中 × 1440／360／390／430 × direct／previous 全相位一致；M=1/X=0；最低桌面字 **13.5078125 CSS px**，最低手机字 **10.760416666666666 CSS px**，手机 controls 最大底边 **840.59375 < 844**。
- build **137 页**；transcript 连跑均 **10 steps、0 flags**，SHA-256 同为 `838b629a76c2b4dbdbec5a35874054b3d6c86559c9feeb55fb994a75e6e39d2c`；Step 4 readability **0 mechanical problems**；英中目标 mobile、deep-check、zh-check 和 `git diff --check` 全过。第 1 本受保护路径零 diff。
- 当前模型不能读取 PNG，未目检或声称视觉通过；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `9d625e9773e6` · Step 8 与 Step 7→8→9 接缝

**Step 8 定点 GO；不扩成 Step 9、其他步或全章 verdict。** 易读 **12/12**、原十二项 **24/24**、新增内容洞 **0**、最终显示洞 **0**。Omni-148 的 Step 8 子项通过，但 Step 9 手机纵向断裂仍未修，finding 保持开放；Omni-149 也保持开放。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 8 | 12 | 默认的一个 talker 让 code2wav 留 32 个状态位；replica2 的两个 talker 让每个 code2wav 各留 64 个，两个进程不共用状态池，也不代表速度翻倍。 | 24 | 0 / 0 |

- 同一图保留 `32 × 1 = 32`、`2 talkers × 32 = 64`、两个独立进程／状态池、pool 满时退回 stateless left-context decoding，以及 slots 是容量而不是吞吐的边界。六条把上述对象混成 `32 × 2` 的探针断言属 stale-harness，已逐条驳回，不记内容洞。
- 协调 Step 8 探针 **26 rows、0 个 scoped 失败行**，含英中 360／390／430 px、前步入口和 reduced motion；最低 **10.760416666666666 CSS px**，手机 controls 最大底边 **840.59375 < 844**。完整报告另有 Step 9 的既有 Omni-148 失败，不反向改变 Step 8 verdict。
- 固定 build **137 页**、目标 readability／deep／zh／英中 mobile 通过；transcript 两次 SHA-256 同为 `f139403c56508394c5a4fd601282bdc9060c28752be77ed423b73192dc4a917f`。
- 证据 `state/coord-1214-1121-review/fixed-review.md`、`omni-audit/`。独立冷读因 API key 未运行；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

## 2026-12-14 协调固定复审 `936748a416fd` · Step 6 与 Step 5→6→7 接缝

**Omni-148 的 Step 6 子项已修复，finding 保持开放；Step 6 定点 GO；不扩成其他步或全章 verdict。** 易读 **12/12**、原十二项 **24/24**、新增内容洞 **0**、最终显示洞 **0**。Omni-149 保持开放。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 |
|---|---:|---|---:|---:|
| 6 | 12 | BF16、FP8、INT4 每个数用的位数越来越少，所以约占的显存也从 60、40 到 30 GB；没量化的部分和别的卡还要另外算。 | 24 | 0 / 0 |

- 三种精度保留 16／8／4 bits、同一满尺和百分比；H100／H20、数量范围、其他数据与未量化部分、非单卡预算及非质量实测边界均闭合。
- 审计 **68 stage states、`failures=[]`**，最低 **10.760416666666666 CSS px**，手机 controls 最大底边 **840.59375**。固定 build **137 页**、目标 readability／deep／zh／英中 mobile 通过；transcript 两次 SHA-256 同为 `f139403c56508394c5a4fd601282bdc9060c28752be77ed423b73192dc4a917f`。
- 证据 `state/coord-1214-1011-review/fixed-review.md`、`omni-audit/`。独立冷读因 API key 未运行；真实儿童冷读、真实模型／GPU／部署、辅助技术和全站回归未运行。

日期：2026-12-14。当前状态：协调固定 `3068f02d213fcfbe1c151ed02155d16ed5609d24` 的 Step 3／5 均 **scoped NO-GO**；**Omni-130 关闭**，新增 **Omni-150**，Omni-148／149 保持开放。不扩为整章 verdict。

## 协调固定复审：Omni-130 与 Omni-148 Step 5

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 内容洞 / 显示洞 | verdict |
|---|---:|---|---:|---:|---|
| 3 | 11 | 两个 TP2 进程一起运行 thinker：GPU 4 的 leader 对外，GPU 5 的 follower 接队列并运行 code2wav；talker 移到 GPU 2。 | 23 | 0 / 1 | NO-GO |
| 5 | 12 | 当前默认移走 talker 仍超出 80 GB；两种 checkpoint 各自先放得下并就绪，再比较精度。 | 23 | 0 / 1 | NO-GO |

- **Omni-130 关闭，新增 Omni-150（P2）**：Step 3 的拓扑、外部 I/O／work queue、code2wav 位置、两种摆放与两种负载的同尺和证据边界均闭合；c=8 终相的 `10.0475 s` 与 `1.439 s` 标签贴撞是唯一新增 scoped 显示洞。
- **Omni-148 的 Step 5 子项已修复，finding 不关闭；Omni-149 保持开放。** Step 5 定向审计 **32 stage states、failures=[]**，最低 **10.760416666666666 CSS px**；共享 `loops／循环` 仍出界。Step 5→6 接缝的 Step 6 探针 **20 states、20 个纵向预算失败**，归属 Omni-148 Step 6；后续 `c94f485c` 只算未审修复材料。
- Step 2／3／4 探针共 **100 rows**。Step 3 手机 controls bottom **792.4–843.1 CSS px**，机制断言通过；其余失败分属既有 Omni-148／149 或相邻步探针假设，不新增 Step 3 内容洞。独立截图冷读确认 Step 3 的数字碰撞、Step 5 无新增最终碰撞。
- 固定 build **137 页**、目标 readability／deep／zh／英中三宽 mobile 通过；transcript 两次 SHA-256 同为 `f139403c56508394c5a4fd601282bdc9060c28752be77ed423b73192dc4a917f`。证据 `state/coord-1214-0921-review/fixed-review.md`、`omni130-probe/`、`omni148-audit/`、`omni148-step6-seam/`。真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## 协调固定复审：Omni-127／128

- **Step 1 与 Step 1→2 接缝：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞，scoped NO-GO。** 同一多模态请求先经过六个 stage，再数共享的一个 pipeline process；`text-only` 只限制输出。Omni-128 关闭。
- **Steps 5–10 及相邻接缝：各步易读 12/12、原十二项 23/24、0 内容洞，共享 1 个最终显示根因，scoped NO-GO。** 32,768 context cap 的构造账为 `80.891456−3.145728=77.745728 GB`、余量 `2.254272 GB`；两种 checkpoint 各自通过显存与 readiness 后才比较精度。Omni-127 关闭。
- **Omni-148（P1）**：中文 390×844 的 Step 5／10 SVG 高 **1093.7／1152.5 CSS px**，caption y **1310.4／1369.2**，controls bottom **1508.5／1614.5**；Steps 5–10 均需修复手机纵向阅读断裂。**Omni-149（P2）**：共享 `loops／循环` 在 24 个桌面行越出 SVG，并在英中手机 Step 1 与标题碰撞，手机最低约 **9.353 CSS px**。
- 独立 build **137 页**、目标 readability／deep／zh／英中三宽 mobile 通过；transcript 两次 SHA-256 同为 `88ab6df4760c37a406712fef99cc5cd7d312a4b00af16086cd827c973834afd9`。修正探针的 reduced-motion API 后完整前台重跑 **66 rows、26 个失败行**，全部归属上述两个共享显示根因；8 个 deep 行均展开且无横向溢出。
- 证据 `state/coord-1214-0711-review/fixed-review.md`、`probe/report.json`、`probe/zh-phone-s1-direct.png`、`probe/zh-phone-s10-controls.png`。独立冷读因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署验证未运行。

## 历史作者材料与旧基线

此前日期：2026-11-27。旧状态：协调固定 `bd4aa5d` **GO**；当时 **Omni-49 与 Omni-51 作者修复待固定复审**，不自行销项或改写整章 verdict。

## 本轮：Omni-51，Step 9 replica2 readiness

- direction 指定的 Omni-50 已由当前 HEAD 的 `ac65a00`、`308a9d5` 完成，本轮不重复返工待复审批次；按上一轮报告的下一单元处理本项。Step 9 用八相依次形成 warmup 1 发送、warmup 1 HTTP 200、warmup 2 发送、warmup 2 HTTP 200 后 `UP`、A/B、两类记录、听者时间线和 chunk 2 就绪。图上 `max(process.num_replicas) = 2`，首个 200 后仍是 `STARTING`，与 pinned `sglang_omni/serve/launcher.py:552-605,666-675,761-770` 一致。
- Step 9 作者参考值：R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、新内容洞 **0**。R1 复述：「replica2 要依次跑完两个预热请求，两个都返回 HTTP 200，服务器才算就绪。」独立 `explore` 冷读 **PASS**，指定范围无剩余内容洞；这不是协调销项。
- `npm run build`（60 页）、十步 `readability`、`deep-check 13`、`zh-check`、英中全章及中文 Step 9 的 360／390／430 px `mobile`、`git diff --check` 全过。transcript 连续两次一致：**3,586 词**，SHA-256 `9f5e5a3fb73903051a860917ca49c1218a68a10c25b9de7c72824aabff987796`。
- `.bot/out/omni51-step9-audit.mjs` 覆盖英文桌面、中文桌面、中文 390 px × 直接／前步入口，共 **6 组合、48 状态、42/42 机制转变**。最低 **10.806 CSS px**，重叠、SVG 出界和页面横溢均为 0；脚本断言两个 warmup 的顺序、各自 HTTP 200 和全部成功前不就绪。
- `.bot/out/omni51-deep-audit.mjs` 覆盖双语 360／390／430／1440 px 共 **8 个打开抽屉视图**，展开身份、目标文本、页面与抽屉横溢、KaTeX 和 raw-math 检查均通过。桌面抽屉打开后舞台最小字为 **4.855 CSS px**，焦点记录为空，属于既有共享 ML-21／22，本单元未修也不声称该共享呈现项通过。
- 当前模型不能读取 PNG；上述结论来自构建、transcript、源码、独立冷读、DOM 和几何检查，未声称视觉通过或完成主人最终验收。未跑真实服务器、warmup、模型或全站回归。协调固定 `bd4aa5d` 的整章基线不变，后续修改不继承该 verdict。

## 本轮：Omni-49，Step 5 当前默认的容量账

- 教程提交 `5f8d372`：旧例标为 `PREVIOUS · 32,768 tokens`，当前默认标为 `CURRENT DEFAULT · 65,536 tokens`。两栏的四根柱共用 0–90 GB 刻度与 80 GB 虚线。当前 KV 为 **6.291456 GB**，移卡前合计 **88.891456 GB**；移走 8 GB talker 后剩 **80.891456 GB**，仍超出 **0.891456 GB**。旧例保留 **77.745728 GB 放得下**的对照。
- 协调固定 `bd4aa5d` 的整章基线不变：R1–R5 **100/100**、机制 R6 **20/20**、R1–R6 **120/120**、原十个非视觉项 **200/200**、原 #4/#5 **40/40**、原十二项 **240/240**。后续修改不继承该 verdict。
- Step 5 作者参考值：R1–R5 **10/10**、机制 R6 **2/2**、原十个非视觉项 **20/20**、新内容洞 **0**。R1 复述：「旧例移走 talker 后放得下；当前默认仍比 80 GB 卡多 0.891456 GB。」独立 `explore` 冷读 **PASS**，指定范围无剩余内容洞；这不是协调销项。
- `npm run build`（60 页）、十步 `readability`、`deep-check 13`、`zh-check`、英中全章及中文 Step 5 的 360／390／430 px `mobile`、`git diff --check` 全过。transcript 连续两次一致：**3,519 词**，SHA-256 `d0349f418a0aeda2160dc6bdd61fbc33a98aa0bc35f5463e408ae1465a4beaf9`。
- `.bot/out/omni49-step5-audit.mjs` 覆盖英文桌面、中文桌面、中文 390 px × 直接／前步入口，共 **6 组合、30 状态、24/24 机制转变**。最低 **11.578 CSS px**，重叠、SVG 出界和同尺几何失败均为 0。
- `.bot/out/omni49-deep-audit.mjs` 覆盖双语 360／390／1440 px 共 **6 个打开抽屉视图**，展开身份、目标文本、页面与抽屉横溢、KaTeX 和 raw-math 检查均通过。桌面抽屉打开后舞台最小字为 **5.202 CSS px**，属于既有共享 ML-21，本单元未修也不声称该共享呈现项通过。
- 当前模型不能读取 PNG；上述结论来自构建、transcript、源码、独立冷读、DOM 和几何检查，未声称视觉通过或完成主人最终验收。

## 历史协调基线：`c7d3d86` 的十步树

协调完整 EVAL **NO-GO**：R1–R5 **97/100**、机制 R6 **20/20**、R1–R6 **117/120**、原十个非视觉项 **198/200**、原 #4/#5 **40/40**、原十二项 **238/240**。Omni-01／30／36／39／41／42／43／44 均保持关闭。

Step 9 的 readiness／A/B／两类时钟信息密度仍扣一分；Step 10 的舞台决策范围和中文冷读仍各留扣分。后续 Step 9／10 作者返工由固定 `bd4aa5d` 复审通过，见上方协调 GO 基线。

## 历史协调基线：`03cb6cb` 的八步树

协调完整 EVAL **NO-GO**：R1–R5 **70/80**、机制 R6 **16/16**、R1–R6 **86/96**、原十个非视觉项 **157/160**、原 #4/#5 **32/32**、原十二项 **189/192**。Omni-01 已关闭；Omni-41 和逐步冷读扣分当时仍开放。

| 旧步 | R1–R5 /10 | 机制 R6 /2 | R1–R6 /12 | 原十二项 /24 | 当时未决项 |
|---|---:|---:|---:|---:|---|
| 1 | 9 | 2 | 11 | 24 | 两种启动形态与输出限制同步引入 |
| 2 | 10 | 2 | 12 | 24 | 英文手机末相标题出界 |
| 3 | 10 | 2 | 12 | 24 | 无 |
| 4 | 8 | 2 | 10 | 23 | 术语和概念过载 |
| 5 | 9 | 2 | 11 | 24 | 三种精度与混合边界同步引入 |
| 6 | 7 | 2 | 9 | 24 | cap、副本和状态池过载 |
| 7 | 9 | 2 | 11 | 24 | `c`、8 token、config resolve 与 deadline 已接通；信息密度仍留一分扣分 |
| 8 | 8 | 2 | 10 | 22 | 决策范围和中文冷读 |

## 十步树：此前作者与独立只读复核

- **Omni-41**：英文 Step 2 phase 4 在 360／390／430 px 的自定义末相审计均无 SVG 出界。
- **机制动画**：十步均有本步对象、可见性或数值变化，作者复核 **20/20**；共 **42 个桌面相位**。这不是协调新增分数。
- **冷读**：独立 reviewer 曾指出 Step 7 默认 code2wav 拓扑冲突和 Step 5 深入讲解的来源误述；两项修正后，同一 reviewer 全部判 **CLOSED**。本轮新的独立 source reviewer 对当前固定树再次判 assigned findings 全关闭、无开放 source finding，给出 source-derived R1–R5 **100/100**、机制 R6 **20/20**。这些不是协调新增分数。
- **视觉与总分**：当前模型不能读取 PNG。原 #4/#5、当前 R1–R5／R1–R6 的协调总分和主人视觉验收留给协调复审，不自行写协调满分。

| 当前步 | 机制状态数 | R1 小学生复述 | 本轮修复与当前洞 |
|---|---:|---|---|
| 1 | 3 | 纯文字开一卡一进程，默认语音开两卡七进程。 | 输出路线移到第 2 步；0 |
| 2 | 5 | 请求只要文字就绕过 talker，要声音才走 talker 和 code2wav。 | 手机短标题；0 |
| 3 | 6 | talker 移卡后，8 路首音等待接近减半，单请求总耗时变长。 | 保留已通过的拓扑和测量；0 |
| 4 | 3 | thinker 的 78% 留出整卡 5 个百分点后，AR 得 73%。 | 只讲份额拆分；0 |
| 5 | 5 | 旧例移走 talker 后放得下；当前默认仍比 80 GB 卡多 0.891456 GB。 | Omni-49 作者修复：旧例／当前同尺对照；待协调复审 |
| 6 | 3 | 文档估计从 60 降到 40、30 GB，INT4 约为 BF16 的一半。 | 混合 stage 精度移到图外；0 |
| 7 | 3 | replica2 有两对语音副本，每个 talker 仍最多运行 32 个请求。 | 默认 codec 只在 GPU 0；0 |
| 8 | 4 | 两个 talker 让每个 code2wav 进程各有 64 个状态位。 | 容量计算与逐流路由分开；0 |
| 9 | 6 | readiness 只查小请求能否跑完，A/B 测量另记客户端和听者结果。 | 保留 `c`、8 token 和配置衔接；0 |
| 10 | 6 | 决策表列出起步选择和要补的证据，再问客户端读慢时排队声音怎么办。 | 保留收窄后的证据范围；0 |

## 此前验证记录

- 本轮固定当前树重跑 `npm run build`：60 页通过。全章 10 步 `readability`、`deep-check 13`、`zh-check`、英中全章 `mobile`、中文十步字号门和 `git diff --check` 通过。
- 默认 `transcript` 本轮连续两次逐字一致：**3484 词**，SHA-256 `09c6cd90035f1fae25600f4261e80adfa6ffdb9e600a0bb944c1e48969ad77c8`。
- `.bot/out/omni13-rereview/report.json`：**42 个桌面相位 + 60 个英中手机末相 + 20 个双语 deep = 122 个状态**，身份和末相编号一致。102 个普通状态的出界、重叠、小字和页面横溢均为 **0**；20 个 deep 的 `aria-expanded`、横向溢出、KaTeX 错误和残留 `$$` 检查均为 **0**。桌面最低 **10.329503676470589 CSS px**，手机最低 **10.760289634146341 CSS px**。
- 同目录保存全部相位、手机末相、deep PNG 和 28 张接触表；模型无图像输入，未声称已看图或视觉通过。未跑真实模型、服务、GPU benchmark、音频质量、故障注入或 reduced-motion 动态切换。

## 2026-12-15 协调固定复审 · `97f41ed0`（隔离树固定 `306bcf4e` 的祖先链）

**Omni-143 关闭。Step 6 与 Step 5→6→7、Step 6→10 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** Step 10 的 `native FP8 checkpoint` 措辞及 Step 9→10 接缝也 scoped GO（12/12、24/24、0＋0 洞）；这只验收该措辞，不提前关闭其他 Step 10 finding，不扩全章。

- Step 6 不再给出来源不明的 60／40／30 GB 预算；同一组件表保持参数量、量化范围和 KV／工作显存的边界，INT4 只压 thinker 层，talker／code2wav 仍 BF16。Step 10 把 native FP8 checkpoint 与另行检查 readiness、显存、质量和本地 A/B 连起来，没有实测赢家。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 全过。transcript 两次均 **10 steps、0 flags**，SHA-256 同为 `a023764bd3cfcd75934823bf4c12bc6589dbe22f50e40cbc296a94a179efcf7e`。
- 协调审计 **13 entries、44 stage＋2 reduced＋8 deep states、failures=[]**；另保存终相截图。中文 390 Step 6／10 最低可见字约 **10.33 CSS px**，Step 10 controls bottom **792.40625 < 844**。主线程实读英中桌面与中文手机终相图，未见文字碰撞、出界或纵向阅读断裂。
- 证据 `state/coord-1215-1140-review/omni143-audit.log`、`omni143-coord/`、`omni-transcript-run2.log`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## Omni-169 Steps 3／5 SVG 前景变量（2026-12-16，lane k1）

- **范围**：只把本组件七处未定义的 `var(--text)` 改成项目已定义的 `var(--fg)`，不改 caption、机制、数字、双语 deep 或其他章。`--fg` 在 `src/styles/global.css:4` 定义为 `#1c1b19`，计算为 `rgb(28, 27, 25)`。
- **负控与终态**：`report-before.json` 为 **880 checks、376 failures**，真实复现黑圆点和 `stroke:none`。`report-after.json` 为 **880 checks、0 failures**，覆盖 Steps 3／5 × 英中 × 桌面／360／390／430 × direct／previous 的初相与末相，共 **32 entries、64 states**。Step 3 初相检查 opacity 0 的 removed 圆点／线，Step 5 初相检查 opacity 0.08／0.12 的 idle 显存上限线；末相全部可见且前景计算一致。
- **独立冷审**：general reviewer scoped **GO**，两步均 **易读 12/12、原十二项 24/24、内容洞 0、显示洞 0（DOM／计算样式范围）**。reviewer 另核对 **248 个前后 primitive 比较**，无 mismatch。R1：「深色圆点标出时间，80 GB 虚线标出卡的上限；它们现在和文字用一样的深色。」这是 reviewer 转写，不是实际儿童冷读。
- **硬门**：build **137 页**；transcript 连跑同 SHA-256 `38d59cd812a067298236a8b7efe5c63c4a4ea05df902ff46a8eb1334a5bcef35`、10 steps、0 flags；readability 10 steps、0 mechanical problems；deep-check 10 steps；zh-check all clear；英中本章 mobile 与 Steps 3／5 中文字号门均 no layout breaks；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/omni169-svg-color/after-s3-en-desktop-direct-final.png` 与 `after-s5-zh-390-direct-final.png`。当前模型与 reviewer 均无 PNG 图像输入，未目检或声称视觉通过。真实儿童冷读、真实辅助技术和全站回归未运行。Omni-169 保持开放，等协调固定复审。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Steps 1／6／7／8 只渐亮静态部署、精度、容量或状态池结果，不再显示 `loops／循环`；其余正常机制步保留，十步在 reduced-motion 下都隐藏徽标。Step 5 的手机在同一显存例上改变状态和数值，保留徽标。
- general reviewer 给第 13–18 章 **scoped GO**。本组审计 **82 entries**，本章占 **20 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把静态结果重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
