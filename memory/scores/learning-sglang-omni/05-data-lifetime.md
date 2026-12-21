# 第 5 章评分卡 · Data references and reclamation

## 2026-12-18 协调固定复审 `2b94742906` · Omni-166

**Steps 1／2 与 Step 1→2→3 接缝 scoped GO：各 12/12、24/24、0 内容洞、0 最终显示洞；Omni-166 已审范围关闭。** 不扩其他步、后续提交或全章。

- 固定 build **139 页**，目标 readability／deep／zh／英中手机门通过，transcript 双跑同 SHA-256 `0af0310952c8c0980d0e55ea613597d68d1b12c501c3471dc0e2968eda78a055`。正确 Ch.5 审计 **28 entries、112 states、84 transitions、minFont=10.76、failures=[]**，另有 **8 个双语抽屉状态**。误生成的 Omni 01 证据全部弃用。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／session／部署／辅助技术验证未运行。证据 `state/coord-1217-1541-review/fixed-review.md`。

日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：最终中英桌面截图、360／390／430 px 中文手机截图、390 px 英文手机截图、双语深入讲解截图及逐步 transcript；冷读者先读 Omni 前四章。截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch05-20261125-1130/final/`。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | A 还没读完时，B 不能抢走这一格；等 A 读完，B 才能进来。 | 24 | 0 | — | 2026-11-25 |
| 2 | 12 | DataRef 像一张取货小卡片，只写数据叫什么、走哪条路、放在哪里，数据本体还留在原处。 | 24 | 0 | — | 2026-11-25 |
| 3 | 12 | 发送方先写好 A，再留一张等回执的记录，最后把小卡片发给读者；回执没来，活不能收尾。 | 24 | 0 | — | 2026-11-25 |
| 4 | 12 | 接收方照小卡片取回并还原 A，读完先回一张 ACK，再把 A 交给后面计算。 | 24 | 0 | — | 2026-11-25 |
| 5 | 12 | 发送方用 A 的名字找到等待记录，等操作收尾后删掉记录，后端才可以回收资源。 | 24 | 0 | — | 2026-11-25 |

**2026-11-25 旧评分卡平均：24.00 / 24；最低：24；当时制作步总洞数：0；5/5 步易读满分。** 本章依次讲清安全复用、DataRef、发布时的 pending、读取后的 ACK 和发送方收尾。后续独立复核新增 Omni-09／50，旧分不关闭这些 finding，也不作为当前整章 GO。

## 冷读与整改记录

- 章末冷读发现第 4 步手机流程标题截断，以及中英顶部说明和脚注的实际 SVG 溢出。终稿缩短手机文案，保留桌面完整说明；中英 360／390／430 px 共 30 个逐步视图的 SVG bounding-box 审计均为 **0 溢出**，手机截图逐张打开复核。
- 中文冷读把含混的「主人」统一为「发送方」，补上 `version = 1` 的「格式」含义，并把「线格式」「删除 sender 数据」改成自然中文。最终主线程换视角逐洞复读：每步的动机、名词、数字来源、图上因果、前后衔接和省略边界都能在本步、前序章或深入讲解中找到答案；中英内容洞与最终显示洞均为 **0**，遮住 caption 后仍可复述。
- 两次独立 subagent 冷读均因 `Invalid or unauthorized API key` 未运行，未产生独立报告；最终冷读按 `EVAL.md` 的换视角自检由主线程完成，不声称通过独立冷读。
- 最终检查：`build`、本章 `transcript`、全章 `readability`、`deep-check 05`、本章 `zh-check`、中英三种手机宽度 `mobile`、上述 SVG 溢出审计、双语抽屉 `aria-expanded=true` 及 `git diff --check` 均通过。只跑本章检查，未跑全站回归。

## 2026-11-27 · Omni-50 作者复评（待协调固定复审）

| 步 | R1–R5 /10 | 机制 R6 /2 | 原十个非视觉项 /20 | R1 小学生复述 | 新内容洞 |
|---|---:|---:|---:|---|---:|
| 4 | 10 | 2 | 20 | 接收方先把 SHM 字节复制到自己的空间，再关句柄、去掉共享块名字；还原用副本，不再读旧名字。 | 0 |
| 5 | 10 | 2 | 20 | 回执到了，发送方才让 SHM put 收尾；等待内部归还一个写入名额，watcher 再删等待记录。 | 0 |

- Step 4 用七相依次形成解析、`get_async → ShmGetOperation`、等待内复制、等待内 close/unlink、接收空间返回、用副本还原、成功 ACK。Step 5 用六相形成 ACK 匹配、`pending.ack.set_result`、`mark_receiver_done`、`wait_for_completion`、其 `finally: sem.release`、`pending.pop(A)`。未完成阶段显示等待状态，不提前显示完成标签。
- 独立 `explore` 冷读首轮提出五项机制问题，随后提出 ACK 提前完成一项；修正后最终 **PASS**。这是作者复评和独立源码／transcript／DOM 冷读，不是协调 verdict；Omni-50 不自行销项。
- 最终 `npm run build`：60 页通过；五步 `readability`：0 机械问题；`BOOK=omni node scripts/deep-check.mjs 05`、`zh-check`、英中全章 360／390／430 px `mobile`、中文 Steps 4／5 字号门与 `git diff --check` 全过。transcript 为 **1,213 词**，SHA-256 `95f15493306158f1eb7f6ecbf5674e4d6fb306435eb61d0b1a147002e183bd78`。
- `.bot/out/omni50-phase-audit.mjs` 覆盖 Steps 4／5 × 英文桌面／中文桌面／中文 390 px × 直接 URL／前步入口，共 **12 组合、78 状态、66/66 机制转变**。最低 **11.760 CSS px**，重叠、SVG 出界、页面横溢均为 0；提前完成标签断言也通过。代表图：`.bot/out/omni50-s4-endesktop-direct/s4-p3.png`、`.bot/out/omni50-s5-zh390-direct/s5-p4.png`。
- `.bot/out/omni50-deep-audit.mjs` 在 360／390／1440 px 覆盖双语 Steps 4／5，共 **12 个打开抽屉视图**；目标文本、`aria-expanded=true`、页面和抽屉横溢、KaTeX 与 raw-math 检查通过。桌面抽屉打开后的舞台最低 **8.006 CSS px**，且焦点记录为空，归既有共享 ML-21／22，本单元未改也不声称这两项通过。
- 当前模型不能读取 PNG；结论来自构建、transcript、源码、独立冷读、DOM 与几何检查，未声称看过图片或视觉通过。未跑全站回归、真实 SGLang-Omni、SHM 进程间传输、模型、GPU 或 reduced-motion 动态切换。
- **Omni-50 单元不关闭 Omni-09。** 该单元只把 Steps 4／5 改为机制动画，Steps 1–3 留待后续 Omni-09 单元，见下节。

## 2026-11-27 · Omni-09 作者复评（待协调固定复审）

| 步 | R1–R5 /10 | 机制 R6 /2 | 原十个非视觉项 /20 | R1 小学生复述 | 新内容洞 |
|---|---:|---:|---:|---|---:|
| 1 | 10 | 2 | 20 | A 没读完时 B 不能抢这格；A 读完后，B 才能进来。 | 0 |
| 2 | 10 | 2 | 20 | DataRef 是找数据的小卡片，不带数据本体；接收方用卡片字段找 A，发布发生在下一步。 | 0 |
| 3 | 10 | 2 | 20 | 先写入并留 pending，再发 DataReady；随后启动 watcher，最后 `send_payload()` 才返回，这不表示读者已读。 | 0 |

- 教程提交：`b89db6c`（Step 1）、`975362f`（Step 2）、`54777a1`（Step 3）。Steps 4–5 沿用上一轮已验证的七相和六相，不重做。
- Step 1 四相为共同初态、左栏覆盖并读错、右栏读完 A、右栏 B 进入。标题写明 initially，蓝色只表示 A、橙色只表示 B，面板和读者边框保持 neutral。
- Step 2 三相为只有 payload、构造 DataRef、接收方使用字段。末相明确 `FIELDS IN USE · NOT SENT`，发布和读取都留给 Step 3；SHM 解释为 shared memory。
- Step 3 六相为写入中、返回 DataRef 和 live operation、登记 pending、发送 DataReady、启动 watch_pending、完成 job.ready 和 `send_payload()`。pending 先于通知，watcher 跟随通知，job.ready 最后完成。
- 独立 `explore` 对 Step 1 初轮指出标题时态和颜色双义，修正后 **PASS**；Steps 2、3 分别 **PASS**。整单元复核确认 **18 组合、78 状态、60/60 机制转变**，五步均非静态，Steps 4–5 无回归。这些是作者复评和独立源码／transcript／DOM 冷读，不是协调 verdict，Omni-09 不自行销项。
- 最终 `npm run build`：60 页通过；五步 `readability`：0 机械问题；`deep-check 05`、`zh-check`、英中全章 360／390／430 px `mobile`、中文 Steps 1–3 字号门与 `git diff --check` 全过。transcript 为 **1,249 词**，SHA-256 `4d0035fb99ad5d7f6970a5372d4b9390ae78657bf0d497f5fa7d81836609ea04`。
- `.bot/out/omni09-phase-audit.mjs` 覆盖 Steps 1–3 × 英文桌面／中文桌面／中文 390 px × 直接 URL／跨步入口，共 **18 组合、78 状态、60/60 机制转变**，最低 **11.760 CSS px**，重叠、SVG 出界、页面横溢均为 0。
- `.bot/out/omni09-deep-audit.mjs` 在 360／390／1440 px 覆盖双语 Steps 1–3，共 **18 个打开抽屉视图**；目标文本、展开身份、页面和抽屉横溢、KaTeX 与 raw-math 检查通过。桌面抽屉打开后的舞台最低 **8.006 CSS px**，焦点记录为空，仍属共享 ML-21／22。
- 当前模型不能读取 PNG；结论来自构建、transcript、源码、独立冷读、DOM 与几何检查，未声称看过图片或视觉通过。未跑全站回归、真实 SGLang-Omni、SHM 进程间传输、模型、GPU 或 reduced-motion 动态切换。

## 2026-11-27 · Omni-09 Steps 4–5 动画补完作者复评（待协调固定复审）

| 步 | R1–R5 /10 | 机制 R6 /2 | 原十个非视觉项 /20 | R1 小学生复述 | 新内容洞 |
|---|---:|---:|---:|---|---:|
| 4 | 10 | 2 | 20 | 接收方先把 SHM 字节复制到自己的空间，再关句柄、去掉共享块名字，最后用副本还原并回 ACK。 | 0 |
| 5 | 10 | 2 | 20 | ACK 到了，发送方先标记读者读完，再把空闲名额从一个变回两个，最后删除 pending。 | 0 |

- 教程提交：`05543c7`（Step 4）、`abc9a49`（Step 5）。Step 4 第 2 相先让接收空间显示 `copy ✓`，源 SHM 块仍在；第 3 相才把源块改为 `SHM A · unlinked` 并关闭句柄。Step 5 依次改变 ACK future、`receiver: reading → done`、`wait_for_completion`、`free permits = 1 → 2` 和 pending 是否存在。
- 两步的独立 `explore` 源码／transcript 冷读均为 **PASS**，没有阻塞内容洞。它们未读取 PNG，也不是协调 verdict；Omni-09 不自行销项，Omni-50 已提交文字没有另行返工。
- 最终 `npm run build`：60 页通过；五步 `readability`：0 机械问题；`deep-check 05`、`zh-check`、英中全章 360／390／430 px `mobile`、中文 Steps 4／5 字号门与 `git diff --check` 全过。连续重生成 transcript 与提交一致，**1,290 词**，SHA-256 `6875248e2fac15a75735ebb6c4620bffc4abca3e4dae233f7ed460a75347364b`。
- `.bot/out/omni50-phase-audit.mjs` 覆盖 Steps 4／5 × 英中 × direct／前步入口 × 桌面／360／390／430 px，共 **32 组合、208 状态、176/176 机制转变、176 个唯一 PNG 哈希**。最低 **10.760 CSS px**，重叠、SVG 出界、页面横溢和提前完成状态均为 0。
- 双语 Steps 4／5 在 360／390／430／1440 px 共 **16 个打开抽屉视图**通过目标文本、展开身份、页面和抽屉横溢、KaTeX 与 raw-math 检查。桌面抽屉打开后的舞台最低 **8.006 CSS px**，焦点记录为空，仍属共享 ML-21／22，本单元不改也不声称这两项通过。
- 当前模型不能读取 PNG；结论来自构建、transcript、源码、独立冷读、DOM 与几何检查，未声称看过图片或视觉通过。未跑全站回归、真实 SGLang-Omni、SHM 进程间传输、模型、GPU 或 reduced-motion 动态切换。剩余是 Omni-09 的协调固定复审、共享 ML-21／22、具备图像能力的复审和主人最终视觉验收。

## 2026-12-16 协调固定复审 `21828acb` · Omni-153 Step 7

**Step 7 与 Step 6→7→下一章 Step 1 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-153 的本步子项通过。** 只评固定版及相邻接缝，不扩其他步、后续提交或全章。

- R1：30 秒内没有回执时，普通 SHM 会清理并归还名额；标记 KV 因没有终态 ACK，改为保留 pending 和租约，不把 retained transfer 当成可继续计算的就绪工作。
- 两个独立构造例分开 `receiver_terminal=false`、SHM 的 `sem.release`／`pending.pop` 与 KV retained list；明确 30 s 是每次等待的固定默认值、未运行真实计时器。下一章另起就绪 Llama 例，不把 KV 等待混入 batch。
- 固定 build **137 页**；目标 readability／deep／zh／英中 mobile 通过；本章 transcript 双跑同 SHA `a2ae26b714bb04be533e53154e5a40c27f1972e8bfff51b428495380d940945c`。中文 390 px 与英文桌面代表终相已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0143-review/fixed-review.md`。

## 2026-12-16 协调固定复审 `21828acb` · Steps 1／2 数据本体与描述卡

**Steps 1／2 与相邻接缝各 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 共享手机纵向阅读断裂新增 **Omni-166（P2）**；只评固定版两步及接缝，不扩其他步、后续提交或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | A 没读完时 B 不能覆盖同一格；A 读完后 B 才能安全复用。 | 23 | 0 / 1 |
| 2 | 12 | DataRef 只写对象名字、SHM 路径和缓冲区信息，不带 tensor 本体；接收方据此找数据。 | 23 | 0 / 1 |

- Step 1 的错误覆盖、A 读完和 B 安全进入分相出现；Step 2 的 `object_id`、`transport = SHM`、`buffer = info + length`、`version = 1` 与「不带 tensor 字节」闭合。构造、状态保留与投影接缝按公开实现核对，未把 DataRef 说成数据本体。
- 固定 build **137 页**；目标 readability／deep／zh／英中三宽 mobile 通过；本章 transcript 双跑同 SHA `a2ae26b714bb04be533e53154e5a40c27f1972e8bfff51b428495380d940945c`。
- 修正后的独立审计 **32 entries、16 stage entries、44 stage＋16 deep states、`negativeControlDetected=true`**，最低可见 SVG 字约 **11 CSS px**。剩余 **22 条**失败全部是英中 390 px 的 controls 底边超过 844 px：Step 1 有 12 条，Step 2 有 10 条；中文为 **1201.5625 px**，英文为 **1262.015625 px**。direct／previous 终相一致，桌面、抽屉、SVG 出界与文字重叠检查通过，代表实图已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0250-review/fixed-review.md`、`omni/c5-steps1-2-audit-v3/report.json`。

## 2026-12-16 · Omni-157 Step 2 作者复评（待协调固定复审）

**Step 2 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、1 个既有最终显示洞（Omni-166 P2）。只评本步的双 DataRef 与 Step 2→3 接缝，不把 Step 3 的单 target 后续提交提前计入。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---|
| 2 | 12 | 发送方给每个读者各备一张小卡片，卡片写明去哪里找 A，不带 A 的大块数据，也不记读者人数。 | 24 | 0 / 1（既有 Omni-166） |

- general reviewer 初审 NO-GO，指出发布措辞超前、`transport` 和 buffer 白话缺失、两个 target 同相变化；修订后同一 reviewer 终审 **GO，无剩余 must-fix**。pstack-reviewer 因配置模型不存在未运行；真实儿童冷读和 PNG 目检未运行。
- 两个 target 依次形成 DataRef 并使用字段：相位 1／2 为 `talker_ar`，相位 3／4 为 `code2wav`。每张卡片分别列出 `version = 1 · format`、`transport = SHM`、`buffer = info + length` 和 `info = find A · length = byte count`；没有 reader count 或 global ACK。`object_id` 的教学简称带目标 stage，与 pinned `stage_io.py:521-524` 一致。
- `.bot/out/omni157-s2-*/report.json` 覆盖英中桌面、中文 390 px、direct／previous，共 **6 entries、30 stage states、24/24 机制转变**；逐相 built 数为 **0/1/1/2/2**，字段使用数为 **0/0/1/1/2**，最低 **11 CSS px**，文字重叠、SVG 出界和页面横溢均为 0。中文 390 px controls bottom 仍为既有 **1201.5625 > 844**，归 Omni-166，不在本 P1 单元扩修。
- `.bot/out/omni157-deep-*/report.json` 为 **8 个双语抽屉状态**，`aria-expanded=true`、焦点进入 Close、页面与抽屉横溢均为 0。build **137 页**、transcript **7 steps／0 flags**、Step 2 readability、deep-check、zh-check、英中 Step 2 三宽 mobile 和 `git diff --check` 全过。

## 2026-12-16 · Omni-157 Step 3 作者复评（待协调固定复审）

**Step 3 与 Step 3→4→5 身份接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 个本范围最终显示洞。Steps 4／5 只复核身份连续与标签溢出，不重评其既有整步布局。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---|
| 3 | 12 | 两次发送留下两张等待记录；每张读取回执只唤醒目标名字相同的那张记录。 | 24 | 0 / 0 |

- `talker_ar` 在相位 1–5 依次完成 write→pending→DataReady→watch→job.ready，`code2wav` 在相位 6–10 重走同一顺序。相位 11 只有 `talker_ar` 的 ACK 完成，相位 12 才完成第二个 ACK。pending 不提前删除，没有 global ACK；两个 ACK 到齐后两条 operation 链才可收尾。
- `RelayOperation` 旁有 `write still open`／`写入操作未完成`，ACK 后改为 `watcher can finish`／`watcher 可收尾`。Step 4 使用 `DataRef(A→talker_ar)` 和同名 `object_id`，Step 5 以同名 `DataAck` 找到 pending，再用 `pending.pop(A→talker_ar)` 删除；小卡中的 `key` 由双语 deep 明确定义。
- general reviewer 初审 NO-GO，指出 Step 4 的裸 `object_id = A` 无法匹配 Step 3 的 target 键，以及 `RelayOperation` 缺少白话；修订后同一 reviewer 终审 **GO，无剩余 must-fix**。pstack-reviewer 因配置模型不存在未运行；真实儿童冷读和 PNG 目检未运行。
- `.bot/out/omni157-s3-*/report.json` 为 **6 entries、78 stage states、72/72 机制转变**，最低 **11 CSS px**，重叠、SVG 出界和页面横溢均为 0；中文 390 px controls bottom **837 < 844**。`.bot/out/omni157-seam/report.json` 为 **8 个 Steps 4／5 英中桌面／手机状态，failures=[]**。`.bot/out/omni157-deep-*/report.json` 共 **32 个 Steps 2–5 双语抽屉状态**，无页面／抽屉横溢，焦点进入 Close。
- build **137 页**；transcript 连跑均 **7 steps、0 flags**，SHA-256 同为 `eeb4b41c87dc77771c111f6a23c43f3bb8b4bb46f4d9726140ef23672877f169`；全章 readability **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；全章英中三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。

## 2026-12-16 · Omni-157 跟进 Step 1：单读者释放边界

**Step 1 scoped GO：易读 12/12、原十二项 24/24、0 新增内容洞、0 新增显示洞；既有 Omni-166 P2 使整单元仍不是 gate-clean。**

- R1：B 必须等 A 唯一的读者读完，才能占用 A 原来的格子。caption、舞台、双语 deep 和 MDX 都明确本例只有 `talker_ar`，没有 `code2wav`；第 2 步才加入第二个读者，第 3 步给每个 target 独立的 Pending/ACK 链。释放规则不再外推到两读者 fan-out。
- general reviewer 终审 **GO，无 must-fix**。英中桌面／390 px 共 **4 states、0 failures**，截图在 `.bot/out/omni157-followup-s1/`。build **137 页**、Step 1 readability、deep-check、zh-check、英中 Step 1 三宽 mobile 和 `git diff --check` 全过。英文 390 px controls **1262.015625**、中文 **1201.5625** 仍归 Omni-166；PNG 目检和真实儿童冷读未运行。

## 2026-12-16 · Omni-157 跟进 Step 6：新构造例的独立 ID

**Step 6 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 新增显示洞；整单元仍不是 gate-clean。**

- R1：F 收到最终失败回执，所以等待记录可以删除；K 没有最终回执，所以记录和它持有的资源必须留下。SHM 例使用共享常量 `F→talker_ar` 贯穿 `DataAck`、SHM block、pending 和 `pending.pop`；独立 KV 例使用 `K→kv_reader` 贯穿活动表和 retained list，不再冒充第 5 步的 A。
- general reviewer 终审 **GO，无 must-fix**。双语 deep 和 MDX 都声明 F／K 是新构造例。英中桌面／390 px 共 **4 states、0 failures**，`bareObjectId=[]`，截图在 `.bot/out/omni157-followup-s6/`。build **137 页**、全章 readability、deep-check、zh-check、英中 Step 6 三宽 mobile 和 `git diff --check` 全过；PNG 目检和真实儿童冷读未运行。

## 2026-12-16 协调固定复审 `223df018` · Omni-157 Steps 2–3

**Step 2 与 Step 1→2→3 接缝 scoped NO-GO：12/12、23/24、0 内容洞、1 最终显示洞；既有 Omni-166 记录中文 390 px controls bottom 1201.5625 > 844，不重复立项。Step 3 与 Step 2→3→4→5 身份接缝 scoped GO：12/12、24/24、0＋0 洞。Omni-157 的已审机制范围关闭，不扩其他步、后续提交或全章。**

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 2 | 12 | 发送方为每个 target 各留一张 DataRef 小卡；卡片只写怎样找到 A，不搬 A 的大块数据。 | 23 | 0 / 1（Omni-166） |
| 3 | 12 | 两个 target 各有一条等待记录；每张 ACK 只完成名字相同的那一条。 | 24 | 0 / 0 |

- Step 2 固定中文 390 px 探针为 **5 states／4 transitions**，`maxControlsBottom=1201.5625`；Step 3 中文 390 px 为 **13 states／12 transitions**，`maxControlsBottom=837`，英文桌面为 `848.40625/900`。双语 deep390 共 **8 states**；Step 3→4→5 接缝 **8 states，failures=[]**。
- 固定 build **137 页**，目标 readability／deep／zh／英中三宽 mobile 通过，transcript 双跑同 SHA。独立 Omni source-check 因 `Invalid or unauthorized API key` 未运行；真实儿童冷读、实时动画 pacing 和真实模型／GPU／辅助技术验证未运行。代表图 `state/coord-1216-1120-review/k1/s2-zh390/s2-p4.png`。

## 2026-12-17 · Omni-74 reduced-motion 徽标（lane k1）

- 七步的正常机制动画和 `loops／循环` 徽标保留；reduced-motion 直接到末相时隐藏不再循环的徽标。教程文字和 transcript 未变。
- general reviewer 给第 1–6 章 **scoped GO**。本组审计 **170 entries**，本章占 **14 entries**，`failures=[]`；build、transcript、readability、deep-check、zh-check 和英文 mobile 全过。
- 原评分不变。PNG 目检、真实儿童冷读和全站回归未运行；Omni-74 全书范围保持开放。

## 2026-12-17 · Omni-166 Steps 1／2 手机首屏返工（lane k1，待协调固定复审）

**Steps 1／2 与 Step 1→2→3 接缝 scoped GO：两步易读均 12/12、原十二项均 24/24、内容洞 0、最终显示洞 0。** 只评这两步的手机布局及相邻接缝，不扩其他步、其他章或全书。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | 12 | B 必须等 A 唯一的读者读完，才能占用 A 原来的格子。 | 24 | 0 / 0 |
| 2 | 12 | 每个读者各拿一张找 A 的小卡片，A 的 tensor 字节留在发送方，两张卡片都还没有发出。 | 24 | 0 / 0 |

- 基线 `.bot/out/omni166-before/report.json` 复现英文 390 px controls bottom **1262.015625 > 844**、中文 **1201.5625 > 844**。两步改为 **304-unit** 手机图：Step 1 保留错误覆盖与安全等待的同尺对照；Step 2 保留蓝色发送方数据块、两张 DataRef 的逐张构造、全部字段和「使用字段 · 尚未发布」。桌面 markup、caption、双语 deep、MDX 和机制相位未改。
- Step 1 的 general reviewer 初审发现零基索引条件误裁 Step 2，给 scoped NO-GO；条件改为只匹配当前步后，同一 reviewer 复验两步接缝并给 **scoped GO：12/12、24/24、0＋0 洞**。Step 2 的 general reviewer 另给 **scoped GO：12/12、24/24、0＋0 洞**，并独立检查 **6 cases／30 phase states** 和 **44 个接缝 phase states／34 assertions**。pstack-reviewer 因配置模型不存在未运行。
- 最终 `.bot/out/omni166-final/report.json` 为 **28 stage entries、16 deep states、failures=[]**，覆盖英中桌面、英中 360／390／430 px、direct／previous、normal／reduced-motion 和双语三宽抽屉。Step 1 每例保存 **4** 个相位，Step 2 保存 **5** 个；手机 controls bottom 最大 **812.859375 < 844**，最低可见字 **10.7604 CSS px**，负控可检出。
- 最终 build **139 页**；transcript 连跑同 SHA-256 `0af0310952c8c0980d0e55ea613597d68d1b12c501c3471dc0e2968eda78a055`、**7 steps／0 flags**；全章 readability **0 mechanical problems**；deep-check **ok（7 steps）**；zh-check **all clear**；全章英文及 Steps 1／2 中文三宽 mobile 均 **no layout breaks**；`git diff --check` 通过。
- 当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实 SGLang-Omni／SHM／GPU、辅助技术和全站回归未运行。Omni-166 作者范围完成，finding 保持开放，等协调固定复审。

## 2026-12-21 协调固定复审 `a07889463b` · Omni-216 Step 6

**Step 6 与 Step 5→6→7 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-216 关闭。** 只审固定 k1 `a07889463b496a304287f9eb4de8cd77213c3cee` 的这一步和相邻接缝，不扩其他步、后续提交或全章；Ch.5 保持 `ready:false`，Omni-218／219 独立。

- Step 6 的 0–10 相依次演清普通 SHM 超时清理、归还名额和删除等待记录，与标记 KV 没有终态 ACK 时保留 pending／租约的反例边界。公开 pin `sglang-omni@2657adefcc` 的 `core/data_pipe.py:650-665,693-697,758-766`、`core/payload.py:52-75` 与 `backends/omni_sglang.py:1199-1253` 支持这组状态和记录转变；构造例不声称运行了真实计时器、SHM、模型或 GPU。
- 固定 build **145 页**，scoped readability／deep／zh／英中 360／390／430 px mobile、ancestry 和 `git diff --check` 全过；transcript 双跑同 SHA-256 `305dee0e0c372aaa491569e90812b2a338d932959fdcbcc96164ae78271cfbf5`。权威 run3 审计 **18 stage entries、84 stage states、64 deep entries、failures=[]**，英中桌面、手机、接缝、中间相和末相代表图已目检。
- 初次零延迟 close→open 探针偶发重开失败；在 Escape 后等待两个 `requestAnimationFrame` 的 run3 全过。它属于合成事件顺序／采样 artifact，不记产品 finding，也不据此否定本范围。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU／SHM／session、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1221-0600-review/fixed-review.md`、`k1-audit-run3.log`、`k1-audit/`。
