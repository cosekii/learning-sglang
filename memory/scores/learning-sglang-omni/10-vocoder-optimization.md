# 第 10 章评分卡 · Optimize the streaming vocoder

## 2026-12-18 协调固定复审 `95ec314b88` · Omni-40 Step 7

**Omni-40 关闭。Ch.10 Step 7 与 Step 6→7→8 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩其他步、后续提交或全章。

- 图上只展示由 `0.575→0.635` 推导的 **10.4%**；paired **+10.55%** 已在独立「测量边界 · 图外内容」小节说明，**57.5%** 排除例另段保留。TTFA 的 H200 `−6.27%`／H100 `+0.02%`、音频工作差 `≤0.076%` 与 PR #1101 对上，未报告 chunk stalls 的边界保留。
- 固定 build **140 页**；transcript 双跑同 SHA-256 `7e2d3045fe6c4b1ff37f1ad1fa49687236a7d5578e73c9daace1363bf6b533de`，目标 readability／deep／zh／英中三宽 mobile 全过。协调审计 **32 entries、96 stage＋32 deep＋4 seam states、failures=[]**，最低可见字 **10.80625 CSS px**，手机 controls 最大底边 **842.796875**。
- 主线程已目检英文桌面、中文手机终相、deep 与相邻步代表图。首轮失败为探针断言问题，原输出留证，不记教程 finding。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／benchmark／session 验证未运行。证据 `state/coord-1218-1940-review/fixed-review.md`、`omni40-audit/report.json`。

日期：2026-11-26。评分办法：`.bot/EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。独立冷读者逐步核对 R1–R5 和文本可判项；主模型与独立冷读者均不能读取图片，所以 R6、原 #4「图自己说话」、原 #5「颜色一个意思」和总分均不记。
材料：最终中英桌面与 390 px 中英手机图共 32 张，位于 `/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/hmz-fence-ggjihowl/opencode/ls-k1-omni10-final/`。16 个双语深入讲解视图另通过打开状态、非空内容、KaTeX 错误、残留 `$` 和横向溢出检查。

| 步 | R1–R5 /10 | R6 /2 | R1 小学生复述 | 原分 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---|---:|---:|---|---|
| 1 | 10 | 未评 | 无状态窗口要重算 25 帧旧内容，但只把 10 帧新内容变成新声音。 | 未评 | 0 | R6、原 #4/#5 待目视 | 2026-11-26 |
| 2 | 10 | 未评 | 三个匹配窗口共用一次计算，每个请求仍拿到自己的声音。 | 未评 | 0 | R6、原 #4/#5 待目视 | 2026-11-26 |
| 3 | 10 | 未评 | slot 记住以前算过的内容，下个窗口只算 10 帧新内容。 | 未评 | 0 | R6、原 #4/#5 待目视 | 2026-11-26 |
| 4 | 10 | 未评 | 后续窗口少花 60.5% 时间，首个窗口因写入状态多花 9.2% 时间。 | 未评 | 0 | R6、原 #4/#5 待目视 | 2026-11-26 |
| 5 | 10 | 未评 | 请求数、帧数和窗口类型全相同才重放 graph，否则这次走 eager。 | 未评 | 0 | R6、原 #4/#5 待目视 | 2026-11-26 |
| 6 | 10 | 未评 | 一次旧测试里，graph 让每秒完成的请求从 0.575 增到 0.635。 | 未评 | 0 | R6、原 #4/#5 待目视 | 2026-11-26 |
| 7 | 10 | 未评 | 三个模型都减少重复工作；Fish 留旧 codes 和声音尾巴，另外两家留解码工作。 | 未评 | 0 | R6、原 #4/#5 待目视 | 2026-11-26 |
| 8 | 10 | 未评 | Fish 每个音频帧要从十张声音选项表各挑一个条目，下一章看谁负责挑选。 | 未评 | 0 | R6、原 #4/#5 待目视 | 2026-11-26 |

**当前状态：text-complete / visual-blocked-on-owner。8/8 步 R1–R5 为 10/10；R6、原 #4/#5 和总分不记；最终内容洞 0，机械显示洞 0。** 不把静态组件推断为视觉验收，也不声称主人的目测已经完成。

## 冷读与整改记录

- 首轮独立冷读指出第 1 步缺少 `stateless` 限定及中文 `左文`；第 2 步提前出现 slot 术语且 graph batch 中文生硬；第 3 步内部状态缺少大白话；第 4 步 20 次中位数解释错误、time/speed 混用且 c64/QPS 未解释；第 5、6 步中文有翻译腔。
- 首轮还指出第 7 步 `different subset` 与卡片矛盾、实现术语过多、512 samples 缺少感觉；第 8 步九 residual codebooks 与十次调用的关系未解释且引入下一章术语。逐项修复或删减，保留当前步骤需要的一件新事。
- 第二轮独立冷读确认第 1–6、8 步全部解决，第 7 步只剩一个 `native` 命名残留；该残留已统一为 full-duplex 路径。复审未发现新内容洞。
- 深入讲解浏览器检查另发现长源码路径和一行长 KaTeX 元组溢出。用已声明的路径缩写和独立公式行修复，16 个双语视图最终均无横向溢出。
- 2026-11-26 返修复审：第 5 步符号表改为 pinned `GraphKey.decode`；第 7 步图卡和双语元组补 `pending_tail` 声音尾巴。独立 reviewer 对两项均判 PASS，原 #10 恢复 2/2，内容洞均为 0；未评 R6、原 #4/#5 或视觉总分。
- 最终 `build`、本章 `transcript`、全章 `readability`、中英三种宽度 `mobile`、中文逐步字号、`deep-check 10`、`zh-check`、16 个深入讲解渲染视图和 `git diff --check` 均通过。只运行目标章检查，没有运行全站回归、真实模型、GPU benchmark 或音频质量评测。

## Omni-02 桌面字号返工（2026-11-29）

- 全章基线八步英文均低于 10 px，中文 Steps 2／3／5／8 低于 10 px。Step 1 英文最低 **9.479 CSS px**，失败对象是 `loops`。该步新增桌面 13px 小字规则后，英文／中文最低为 **12.323／13.198 CSS px**，中文 390 px 为 **11.760 CSS px**。build、readability、中文三宽度字号门、deep-check、zh-check 与 transcript 零 diff 全过；英中桌面、中文 390 px × direct／前章入口共 **6 组合、48 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 2 英文／中文最低分别为 **8.576／9.186 CSS px**。沿用桌面 13px 小字规则后分别为 **11.149／11.941 CSS px**，中文 390 px 为 **11.760 CSS px**。目标门与 transcript 零 diff 全过；direct／前步入口 **6 组合、42 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 3 英文／中文最低分别为 **8.442／9.042 CSS px**。沿用桌面 13px 小字规则后分别为 **10.975／11.755 CSS px**，中文 390 px 为 **11.760 CSS px**。目标门与 transcript 零 diff 全过；direct／前步入口 **6 组合、36 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 4 英文最低 **9.479 CSS px**，中文原已合格。沿用桌面 13px 小字规则后英文／中文最低为 **12.323／13.198 CSS px**，中文 390 px 为 **11.760 CSS px**。目标门与 transcript 零 diff 全过；direct／前步入口 **6 组合、36 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 5 英文／中文最低分别为 **8.442／9.042 CSS px**。沿用桌面 13px 小字规则后分别为 **10.975／11.755 CSS px**，中文 390 px 为 **11.760 CSS px**。目标门与 transcript 零 diff 全过；direct／前步入口 **6 组合、30 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 6 英文最低 **9.479 CSS px**，中文原已合格。沿用桌面 13px 小字规则后英文／中文最低为 **12.323／13.198 CSS px**，中文 390 px 为 **11.760 CSS px**。目标门与 transcript 零 diff 全过；direct／前步入口 **6 组合、24 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 7 英文最低 **9.648 CSS px**，中文原已合格。沿用桌面 13px 小字规则后英文／中文最低为 **12.543／13.434 CSS px**，中文 390 px 为 **11.760 CSS px**。目标门与 transcript 零 diff 全过；direct／前步入口 **6 组合、30 相位、0 failures**。内容分与洞数不变，修复待协调复审。
- Step 8 英文／中文最低分别为 **9.005／9.645 CSS px**。沿用桌面 13px 小字规则后分别为 **11.707／12.539 CSS px**，中文 390 px 为 **11.760 CSS px**。目标门与 transcript 零 diff 全过；direct／前步入口 **6 组合、30 相位、0 failures**。
- 全章八步英中桌面 direct 全相位共 **92 状态、0 failures**，英文／中文最低 **10.975／11.755 CSS px**。build、全章 readability、deep-check、zh-check、英中全章三宽度 mobile 与 transcript 零 diff 全过。内容分与洞数不变，Omni-02 的第 10 章部分只记作者修复完成，待协调固定复审。

## Omni-142 Step 2 图外 replay 限制返工（2026-12-15）

- 只调整 Step 2 双语 deep 的归类：把 `at most eight rows`、published graph batch size 和不同帧长不补位的规则从「代入图上的数」移到已有的「实现边界 · 本步不画」。保留原 pinned 来源和 Step 6 的 graph replay 落点；「代入图上的数」只余台上可见的 3 次独立调用、1 次共享调用和 3 份输出。舞台、caption、MDX 出处与前后步未改。
- 独立 reviewer scoped **GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**。R1：「A、B、C 一起经过一次模型调用，每个请求仍拿到自己的声音。」Step 1→2→3 接缝通过；MDX 的同类句保留在折叠出处中，不冒充图上数字。finding 保持开放，不转成协调 verdict。
- 定向浏览器复核为 **6 个舞台入口、12 个舞台状态，M=1／S=0／F=0／X=0，failures=[]**；覆盖英中桌面、中文 390 px、direct／previous，逐入口核对 `02 / 09`、终相、`[B=3]`、输出归属和当前 ARIA。双语桌面及 360／390／430 px 抽屉共 **8 个状态**，全部 `aria-expanded=true`、焦点在面板内，`.deep-body`、document、KaTeX／table 横溢均为 **0**。机械最终显示洞 **0**；PNG 未目检。
- build **137 页**；transcript 重生成均 **9 steps、0 flags**，SHA-256 同为 `478ffddb8374b5e3f0822e613affb171540221bd192def7b9e28d767c0602070`；Step 2 readability **0 mechanical problems**；deep-check **ok（9 steps）**；zh-check **all clear**；本章英文及 Step 2 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。一次 transcript harness 出现 unsettled top-level await，随后连续两次重跑成功且哈希一致，未将该次记为教程失败。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Steps 5／7 只渐亮固定 benchmark 结果，不再显示 `loops／循环`；其余正常机制步保留，九步在 reduced-motion 下都隐藏徽标。底层测量与演示未改。
- general reviewer 给第 7–12 章 **scoped GO**。本组审计 **100 entries**，本章占 **18 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把静态 benchmark 展示重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。

## 2026-12-17 · Omni-61 Step 1 默认路径与无状态回退（lane k1）

- 只改双语 MDX 出处和生成 transcript。默认语音配置申请正数个 `codec_state_slots`；Step 1 讲的是无状态回退，用于没有 slot 的流、首个阈值窗口前结束的短流和不支持 incremental codec 的模型。舞台、caption、deep 与 Step 3 未改。
- general reviewer 初审因回退条件误引 D2H 行段给 **NO-GO（12/12、23/24、1 内容洞）**。改为实际 slotless／short-stream／support gate 行段后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 机械最终显示洞**。pstack-reviewer 因配置模型不存在未运行。
- 最终 build **139 页**；transcript 连跑同 SHA-256 `7e2d3045fe6c4b1ff37f1ad1fa49687236a7d5578e73c9daace1363bf6b533de`、9 steps、0 flags；Step 1 readability **0 mechanical problems**；deep-check **ok（9 steps）**；zh-check **all clear**；本章英文及 Step 1 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- `.bot/out/omni61-source-notes/report.json` 覆盖英中桌面和 390 px 手机四个 direct Step 1 状态，source notes 均打开、counter 均为 01／09、panel/document 横溢均为 0、`failures=[]`。代表图 `.bot/out/omni61-source-notes/zh-390.png`；主模型与 reviewer 均不能读取 PNG，未目检。真实儿童冷读、真实模型／GPU 和全站回归未运行。Omni-61 作者范围完成，finding 保持开放等协调固定复审。

| 步 | R1 小学生复述（本项出处范围） | 易读分 /12 | 原十二项 /24 | 内容洞 | 机械最终显示洞 |
|---|---|---:|---:|---:|---:|
| 1 | 默认语音配置有保存解码工作的 slot；没有 slot、流太短或模型不支持时，才走重读旧帧的回退路径。 | 12 | 24 | 0 | 0 |

## 2026-12-18 · Omni-40 Step 7 图外 benchmark 数字归位（lane k1）

- 只改双语 deep。10.55% paired delta 移入独立的 `Measurement boundary · not drawn`／「测量边界 · 图外内容」小节，与 57.5% 排除例分成两段。图上仍只展示由 0.575 和 0.635 算出的 10.4% 平均 QPS 增幅；舞台、caption、MDX 和其他章未改。
- general reviewer 初审 **NO-GO**：inline 标签的 owning heading 仍是「代入图上的数」，且英文合并段最长 7 行。改为真实 `###` 小节并拆段后，同一 reviewer 终审 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。真实儿童冷读未运行。
- 英中 × 1440／360／390／430 共 **8 个 drawer 组合**均为 counter `07 / 09`、final phase 4， owning heading 正确，drawer／document／公式／表格横溢为 0。英文两段行数各为 **3／4／4／4**，中文 paired delta 为 **2／3／2／2**，57.5% 排除段为 **2／3／3／3**。
- 最终 build **140 页**；transcript 连跑同 SHA-256 `7e2d3045fe6c4b1ff37f1ad1fa49687236a7d5578e73c9daace1363bf6b533de`、9 steps、0 flags；Step 7 readability **0 mechanical problems**；deep-check **ok（9 steps）**；zh-check **all clear**；本章英文及 Step 7 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- 代表图 `.bot/out/omni40-deep/390/10-vocoder-optimization-en-s7.png`。主模型与 reviewer 均未读取 PNG，未声称视觉通过。真实儿童冷读、真实模型／GPU／benchmark 和全站回归未运行。Omni-40 作者范围完成，finding 保持开放等协调固定复审，新增／关闭协调 finding **0／0**。

| 步 | R1 小学生复述 | 易读分 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---|---:|---:|---:|---:|
| 7 | 16 个请求一起跑时，重放录好的操作让每秒完成的请求从 0.575 增加到 0.635，约多了 10.4%，但声音会不会卡住还没有数据。 | 12 | 24 | 0 | 0 |
