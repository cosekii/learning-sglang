# 第 4 章评分卡 · Three waiting rules

日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：最终中英桌面截图、360／390／430 px 中文手机截图、390 px 英文手机截图、双语深入讲解截图及逐步 transcript；冷读者先读 Omni 前三章。第 1 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s01-20261125-0550/final/`；第 2 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s02-20261125-0750/final/`；第 3 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s03-20261125-0935/final/`；第 4 步截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s04-20261125-0943/final/`。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | thinker 等 image_encoder 和 preprocessing 各交来一份完整结果，才把请求交给 scheduler。 | 24 | 0 | — | 2026-11-25 |
| 2 | 12 | 整份结果还没到，talker_ar 也会把先到的小段结果按先后顺序存好。 | 24 | 0 | — | 2026-11-25 |
| 3 | 12 | 默认攒够五段能用的内容就能提前组装请求；内容送完后，不到五段也能组装。 | 24 | 0 | — | 2026-11-25 |
| 4 | 12 | 文字还没送完时，feedback 和文字都到才能算下一步；文字送完后，pad 能顶替文字，但 feedback 还是要有。 | 24 | 0 | — | 2026-12-07 |

**当前平均：24 / 24；最低：24；已制作步总洞数：0；4/4 步易读满分。** 第 1 步讲清 two-source one-shot fan-in，第 2 步讲清早到的 chunk 按到达顺序存下，第 3 步讲清默认五段可提前构建及流结束例外，第 4 步讲清 feedback 与下一段文字的逐步就绪条件；本章完成。

## 冷读与整改记录

- 初版用「图 + 声音」构造两路输入。独立源码核查发现 speech 路线的这种请求还应等 `preprocessing`，所以 0/2→2/2 不成立。终稿改为 image-only 请求，应等 `image_encoder` 和 `preprocessing` 两份结果；「thinker 开始」也收窄为「把请求交给 scheduler」，不暗示 prefill 已开始。
- 初版冷读指出「一次」可能被理解为同时到达、到达位置和去向不清、上图例及 caption 在手机上过宽。终稿明确每个来源各自交来整份结果，先到的留在 thinker 收件格；手机改为三行三列快照，并缩短 caption。
- 最终独立冷读的中文桌面、360／390／430 px 中文手机和英文桌面均 **12/12、24/24、0 内容洞、0 显示洞**。遮住 caption 后仍能复述；手机三列标题和完整 caption 均可见。英文手机也无截断或重叠。
- 最终检查：`build`、本章 `transcript`、本步 `readability`、`deep-check 04`、`zh-check`、本步中文 `mobile`、100／1400 ms 静态图逐字节一致及 `git diff --check` 均通过。双语深入讲解截图最终以 `aria-expanded=true` 和标题断言确认抽屉确实展开。
- 第 2 步独立源码核查确认：`talker_ar` 的配置允许 pre-payload 流数据；未知请求的 chunk 追加到 `pending_stream_ingress`，payload 到达后接过列表；顺序只属于同一 request/source receive lane。图文收窄为接收和保存，不把 chunk 编号说成全局排序，也不暗示收到 chunk 就开始计算。
- 第 2 步初版成人模拟冷读为中文桌面／手机和英文手机 **9/12**，英文桌面 **8/12**。终稿标明图片序号和从 0 开始的 chunk 编号，用蓝／橙图例区分已收到和新到的小段，高亮每张的新 chunk，并把固定流长度、存储与计算的说明改成大白话。
- 第 2 步最终独立成人模拟冷读：中文桌面、360／390／430 px 中文手机、英文桌面和 390 px 英文手机均 **12/12、0 内容洞、0 显示洞**；中英遮住 caption 后都能复述，原 12 项自评 **24/24**。报告：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s02-20261125-0750/checks/cold-read-final.md`。
- 第 2 步最终检查：`build`、本章 `transcript`、本步 `readability`、`deep-check 04`、本章 `zh-check`、本步中文及 Omni 全书 `mobile`、100／1400 ms 静态图逐字节一致、双语抽屉 DOM、键盘往返、HTTP 200、8 个源码链接及 `git diff --check` 均通过。
- 第 3 步源码核查发现最新 `origin/main@6d8ed2` 的默认提前构建阈值仍为 5，但可配置硬下限已改为 1，不能沿用旧测试注释把 5 写成硬下限。终稿固定展示默认配置，区分 build-ready、准入和 GPU 开始，并说明末尾 `im_end` 不计入可用段。
- 第 3 步初读发现「request builder」循环定义、流结束后的灰空格写「还没到」会造成误解；终稿改为「把已存数据构建成请求」和「条件未满足」。最终成人模拟冷读覆盖中英桌面、360／390／430 px 中文手机及 390 px 英文手机，均 **12/12、0 内容洞、0 显示洞**；遮住 caption 能复述默认阈值与流结束例外，原 12 项自评 **24/24**。报告：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s03-20261125-0935/checks/cold-read-final.md`。
- 第 3 步最终检查：`build`、本章 `transcript`、本步 `readability`、`deep-check 04`、本章 `zh-check`、本步中文及 Omni 全书 `mobile`、100／1400 ms 静态图逐字节一致、双语抽屉展开与标题断言及 `git diff --check` 均通过。
- 第 4 步源码核查确认 feedback 是 code predictor 产生的 summed embeddings，codes 发往 `code2wav`，feedback 进入逐请求队列。文字流未结束时，下一步必须有 feedback 和下一段文字；流结束后才可由 `tts_pad_embed` 补上文字。未就绪行单独排除，不要求整个 batch 等待。
- 第 4 步初读发现图顶的 code predictor 和声音 codes 未在 Omni 前序章节解释，会引入两个无关新词；终稿只画 feedback 与文字的来源，把预测实现留在深入讲解。最终成人模拟冷读覆盖中英桌面、360／390／430 px 中文手机及 390 px 英文手机，均 **12/12、0 内容洞、0 显示洞**；遮住 caption 能复述两类输入都到才算下一步，原 12 项自评 **24/24**。独立 subagent 因 API key 不可用未运行，冷读按 EVAL 的换视角自检完成。报告：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch04-s04-20261125-0943/checks/cold-read-final.md`。
- 第 4 步最终检查：`build`、本章 `transcript`、本步 `readability`、`deep-check 04`、本章 `zh-check`、本步中文及 Omni 全书 `mobile`、100／1400 ms 静态图逐字节一致、双语抽屉展开与标题断言、HTTP 200 及 `git diff --check` 均通过。

## 2026-12-07 · Omni-73 来源缺口：缺文字与结束后的 pad

- **范围**：只改第 4 步及第 4→5 步接缝，不改其他步。第一例保留文字先到、feedback 后到的顺序，并用固定测试向量算出 `[1,2]+[20,20]=[21,22]`。另起独立 A 例，演出有 feedback 但没有文字时在流未结束期间继续等待；流结束后 `tts_pad_embed=[7,8]` 才可使用，算出 `[1,2]+[7,8]=[8,10]`。两个 A 例子在舞台、caption、双语 deep 和 MDX 中都明确分开。
- **作者侧复审**：general reviewer 首轮只发现生成 transcript 早于最新组件；重生成两次后复审 **GO**。本步 R1–R6 **12/12**、原十二项 **24/24**、内容洞／证据内显示洞 **0/0**。R1 为「文字还没送完时，feedback 和文字都到才能算下一步；文字送完后，pad 能顶替文字，但 feedback 还是要有。」动画 census **M=1、S=0、F=0、X=0**。这些是作者材料，Omni-73 保持开放。
- **硬门**：默认 `npm run build` **113 页**；本章 transcript 连续两次 SHA-256 均为 `d9d056176981a730beb64ad5d4889b19f401233c3a98fe43d052c99fb34ce3bd`，**7 步、0 flags**；Step 4 readability **0 机械问题**；deep-check／zh-check 通过；英文章级与中文 Step 4 的 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过。未跑全站回归。
- **逐相证据**：`.bot/out/omni73-feedback-pad-audit/report.json` 为 **14 entries、24 舞台状态＋8 deep 状态、`failures=[]`、`negativeFeedbackControlDetected=true`**，覆盖英中桌面、中文 390 px、direct／前步入口及全部六相，最低可见 SVG 字号 **11.00008 CSS px**。代表图 `.bot/out/omni73-feedback-pad-audit/s4-zh-390-direct-p5.png`。本模型不能读取 PNG，未声称人类视觉通过。
- **图像代理冷读**：`.bot/out/omni73-feedback-pad-audit/coldread.json` 保存 qwen2.5vl:7b 对三组前后相图的原始回答。代理未报文字碰撞或裁切，但漏述部分求和与 feedback 条件，因此不把它当作满分或人类冷读证据；最终判断来自固定源码、最终 transcript、实时 DOM、机械门和 general reviewer 复审。未运行上游 Python 测试、真实 SGLang-Omni、模型、GPU、辅助技术、实际儿童冷读或主人最终视觉验收。

## 2026-12-16 协调固定复审 `21828acb` · Omni-153 Step 1

**Step 1 与上一章末→Step 1→Step 2 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-153 的本步子项通过。** 只评固定版及相邻接缝，不扩其他步、后续提交或全章。

- R1：S#8 的请求 A 沿用绑定的 thinker:0；image_encoder 和 preprocessing 各交来一份完整结果后，才 one-shot 交给 scheduler，这不等于开始 prefill。
- 蓝框、灰虚线、两份到达记录及 waiting map 把本步与后续 buffered stream／decode feedback 分开；上一章的 S#8 身份和下一步的分段到达接缝可读。
- 固定 build **137 页**；目标 readability／deep／zh／英中 mobile 通过；本章 transcript 双跑同 SHA `0eb49d074ea257bfadb6178fa11e8ac9c7a7b54aae98a8ab9e5cf8097acdf836`。中文 390 px 与英文桌面代表终相已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0143-review/fixed-review.md`。

## 2026-12-16 协调固定复审 `21828acb` · Step 9 状态写入与还原

**Step 9 与 Step 8→9→10 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 只评固定版本步与相邻接缝，不扩其他步、后续提交或全章。

- R1：`state.stream_state` 里的 `token_ids=[7,11]`、`text="Hi"`、`emitted_text="H"` 先由 `store_state` 整体写入 `payload.data`，再由 `load_state` 还原成同样三项；写入是替换而不是合并，请求仍是 A。
- 四相依次区分尚未写入、完成写入、完成还原和 `3 / 3 fields match`；第 8 步的就绪条件、下一步空 `stream_state` 的边界与本步不混讲。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；本章 transcript 双跑同 SHA `0eb49d074ea257bfadb6178fa11e8ac9c7a7b54aae98a8ab9e5cf8097acdf836`。
- 独立审计 **16 entries、24 stage＋8 deep states、failures=[]**，direct／previous 终相一致，最低可见 SVG 字约 **11 CSS px**；中文 390 px 与英文桌面代表终相已目检。报告 `negativeControlDetected=false`，本轮未把负控执行记为通过。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0250-review/fixed-review.md`、`omni/readiness-s9/report.json`。

## 2026-12-16 协调固定复审 `dcc016a1` · Step 1 手机几何纠正

**Step 1 与 Ch.3 Step 9→Step 1→Step 2 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 内容机制与 `21828acb` 的前次 scoped GO 一致；本次用更完整的 controls-bottom 探针纠正其「0 最终显示洞」结论，不重开已关闭的 Omni-153，新增共享手机几何 finding Omni-167。不扩其他步、后续提交或全章。

- R1：S#8 的请求 A 沿用 thinker:0；image_encoder 和 preprocessing 各交来一份完整结果后，才 one-shot 交给 scheduler，这不等于开始 prefill。与 Ch.3 Step 9 的 `S#8 · A → thinker:0` 身份接缝闭合。
- `dcc016a1..21828acb` 不改 Step 1 机制；本章 transcript 变化来自 Step 9 标签。固定版本章 transcript 双跑同 SHA `7a10637d00338087a28cfa5ac2d706d5b19f448fc1a65f1140ebcb560fe15a05`，目标 build／readability／deep／zh／英中三宽 mobile 通过。
- 专用探针 **4 entries、12 states、6 个手机失败行**：英文 390 px controls 底边 **978.46875**，中文 390 px 为 **885.21875**，均超过 844 px；桌面和深入讲解内容一致。前次只记录代表图 caption 可见，未记录 controls 底边，故不能据此保留显示 GO。
- Ch.4 Step 10 与 Ch.4→Ch.5 接缝的越界回归均通过，不计入本步 verdict。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1920-review/omni04-step1/report.json`、`omni03-04-seam-final/report.json`。

## 2026-12-17 · Omni-74 reduced-motion 徽标（lane k1）

- 十步的正常机制动画和 `loops／循环` 徽标保留；reduced-motion 直接到末相时隐藏不再循环的徽标。教程文字和 transcript 未变。
- general reviewer 给第 1–6 章 **scoped GO**。本组审计 **170 entries**，本章占 **20 entries**，`failures=[]`；build、transcript、readability、deep-check、zh-check 和英文 mobile 全过。
- 原评分不变。PNG 目检、真实儿童冷读和全站回归未运行；Omni-74 全书范围保持开放。

## 2026-12-17 · Omni-167 Step 1 手机首屏（lane k1）

**Step 1 与 Ch.3 Step 9→Step 1→Step 2 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 这是作者范围记录，finding 保持开放，等协调固定复审，不扩其他步或全章。

- R1：thinker 等 image_encoder 和 preprocessing 各交来一份完整结果，才把 S#8 的请求 A 交给 scheduler；交给 scheduler 不等于开始 prefill。
- 手机图高由 400 缩到 256 units，等待地图上移，保留 0/2、1/2、2/2 三相、image 先到、完整输入、scheduler 去向和下一步分段输入问题。桌面与其他步未改。
- general reviewer 独立核对跨章入口、Step 1→2 接缝、reduced-motion 和手机几何，终审 **scoped GO：12/12、24/24、0＋0 洞**。真实儿童冷读未运行。
- 本章审计 **26 entries、42 stage states、2 reduced states、8 deep states、`failures=[]`**；合并 Ch.3 后共 **52 entries、116 stage states、4 reduced states、16 deep states**，两个负控均检出。最低手机字 **10.7604 CSS px**，本章手机 controls 最大底边 **792.40625 < 844**。证据 `.bot/out/omni167-final/report.json`。
- build **139 页**；本章 transcript 连跑同 SHA-256 `0eb49d074ea257bfadb6178fa11e8ac9c7a7b54aae98a8ab9e5cf8097acdf836`；Step 1 readability、deep-check、zh-check、英中目标 mobile 全过。当前模型与 reviewer 不能读取 PNG，未目检；真实 SGLang-Omni、模型、GPU、辅助技术和全站回归未运行。
