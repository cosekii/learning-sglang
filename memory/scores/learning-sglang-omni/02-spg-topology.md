# 第 2 章评分卡 · Stage–Process–GPU layout

日期：2026-11-24。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：最终中英桌面截图、360/390 px 手机长截图、双语深入讲解及滚动截图和逐步 transcript；冷读者先读第 1 本 Ch.17 Step 3、Ch.19 Steps 2–3 与 Omni 第 1 章。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | 先把两个语音环节各放进一个进程，从 6 变 7、GPU 编号 0 和 1；再各添一份，变 9、GPU 编号 0、1、2。 | 24 | 0 | — | 2026-11-24 |
| 2 | 12 | talker_ar 和 code2wav 仍是两个 stage，各有自己的 scheduler；把它们从两个进程放进一个共用进程后，交接可以留在进程内。 | 24 | 0 | — | 2026-11-24 |
| 3 | 12 | 同一个活儿，原来一个进程用一张 GPU 做，现在两个进程用两张 GPU 一起做。 | 24 | 0 | — | 2026-11-24 |

**当前平均：24 / 24；最低：24；已制作步总洞数：0；3/3 已制作步易读满分。** 第 1、2、3 步完成；下一章回答请求怎样选定、绑定并释放一个副本。

## 冷读与整改记录

- 初版独立冷读为 **7/12、16/24、9 洞**。可见教学材料的洞包括：复制进程的原因和对象、`@r0/@r1`、右图 GPU 0 的使用者、`code2wav` 的位置变化、进程数，以及新增份没有单独高亮。该次评审材料没有给深入讲解，所以 #10、#12 也记为无法核验，不把它当成内容缺失。
- 第一次整改后主图明确「replica = 同一进程再复制一份」「本例每个 stage 独占一个进程」，删除 `@r0/@r1` 记号；蓝色标第 1 份，橙色标新增第 2 份。两边都列出另外五个 stage 的 CPU／GPU 位置，`code2wav` 第 1 份直接标 `GPU 0 → GPU 1`。caption 补请求可分给不同进程的动机，图尾留下请求如何选份的问题；复评材料加入双语深入讲解和固定源码行号。
- 第二次独立冷读升为 **12/12、22/24**，但仍有 **1 个必须洞**：只说请求能分开，没有说为什么不让一个进程依次处理。随后用官方拓扑文档的排队／高并发说明补足「多份可并行处理排队请求」，也写明低并发可能略慢；主图与 caption 同步给出排队场景，不声称这份 Qwen 配置必然提速。
- 最终独立复核为 **12/12、24/24、0 洞**，R1–R6 均为 2。R1：「请求排队时，两个语音程序各多一份，就能同时处理不同请求，不用都让一个程序慢慢处理；代价是程序从 7 个变 9 个，还要多用一张显卡。」#4、#9 是相对最弱两项，但也都为 2；五张最新截图均已重新打开检查。

## 跨章顺序整改（2026-11-24 15:00 轮）

- 主人指出旧版从第 1 章的 6 个进程直接跳到 9 个，顺序不对。本步改为先展示默认语音配置：`talker_ar` 和 `code2wav` 各占一个进程，共 7 个进程，GPU 编号 `0、1`；再各复制一份，共 9 个进程，GPU 编号 `0、1、2`。第 1 章结尾和两章双语深入讲解同步改写。
- 顺序专项首轮独立冷读：第 1 章第 4 步为 **12/12、24/24、0 洞**；本步为 **9/12、21/24、4 洞**。桌面和手机都已看清 `6 → 7 / GPU[0,1] → 9 / GPU[0,1,2]`，但 caption 把 CPU 进程也说成用 GPU，两种配置切换、旧进程换 GPU、排队机制和「拓扑」仍未讲清。
- 针对四个洞，caption 改为「进程总数 + GPU 编号」；章首解释「拓扑就是 stage、进程和 GPU 怎么摆」；图顶说明两种配置指定 GPU 位置、箭头表示换卡；两处旧进程标出 `GPU 0 → GPU 1`；图尾用「2 个请求同时来：1 份一个个做，2 份同时做」解释复制的作用。
- 第二次独立冷读升为 **10/12、24/24、0 洞**，四个内容洞全部关闭，桌面和手机顺序均通过；但 R2、R6 各为 1：`topology`、`replica` 等概念同时出现，新增和换卡又采用不同高亮规则，仍未过易读硬门。
- 随后把可见章名改为 `layout / 怎么摆`，图中只用白话 `copy = 同一个 stage 多一个进程`，不再出现 `topology` 和 `replica`；蓝色统一表示不变，橙色统一表示有变化，拆开、新增和换卡都标入同一规则。
- 最终第三次独立复读为 **12/12、24/24、0 洞**，R1–R6 均为 2。R1：「先把两个语音环节各放进一个进程，得到 7 个进程和 GPU 0、1；再各添一份，得到 9 个进程和 GPU 0、1、2。」所有可见变化都有橙色高亮，深入讲解不再需要替主图消洞；桌面与 390px 手机的完整跨章顺序均通过。

## 硬门与事实边界

- `build`、Omni 全章 `transcript`、全章及本步中英文 `mobile`（360/390/430 px）、`readability`、`deep-check`、`zh-check`、`git diff --check` 均通过；360 px 手机长截图已打开检查，可下滚读完整内容。
- 本轮最终中英桌面图、390 px 中文手机长截图和双语深入讲解图均已打开检查。截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-hourly-reader-20261124-1500/final/` 和 `checks/`。
- 数量由 `src/omni/numbers.ts` 的七项默认配置和两组 replica devices 推导，断言核对为 **7 个 stage、6 → 7 → 9 个进程、GPU 编号 {0,1} → {0,1,2}**。第 1 本 `transcript/01-inference.md` 无 diff。
- 事实来源为 `sglang-omni origin/main@48ee40b2563492de95efc952a0c7470db087d8a9`；深入讲解中的 7 个固定 GitHub 来源链接均验证 HTTP 200。只展开公开配置与文档，未启动模型或测量速度；请求分配来自默认 round-robin 规则，排队收益与低并发代价来自官方拓扑文档，不代表这份配置必然吞吐翻倍。

## 第 2 步：共用进程（2026-11-24 15:39 轮）

- 新增同一组 `talker_ar → code2wav` 的前后对照：两个 stage、两个 scheduler 和路线不变，橙色进程边界从两个变成一个，进程数从 2 变 1。左图标跨进程交接，右图只称「可用进程内路径」，不声称每次 payload 都走同一传输或分组必然提速。GPU 位置明确不画，避免把真实配置同时发生的换卡归因于分组。
- 制作截图发现左图箭头穿过 `process: code2wav`，已把箭头和交接标签移到右侧；最终中英桌面和 360/390 px 手机图无重叠。第 1 步图尾改问「两个 stage 共用进程会怎样」，与实际第 2 步衔接；其余第 1 步教学内容未改。
- 独立冷读第一轮误用了 R6 和原 #3–#11 的含义，未直接记分。按原清单重评为 **12/12、23/24、0 洞**；#12 的 1 分只因抽屉截图未滚到代入段。补拍 `P=2/P=1`、符号变化和 Next 后，最终复核为 **12/12、24/24、0 洞**，R1–R6 和原 #1–#12 均为 2。
- `build`、本章 `transcript`、两步 `readability`、两步中文手机硬门、全站手机布局回归、`deep-check`、`zh-check`、页面 HTTP 200、键盘双向翻页和 `git diff --check` 均通过。第 2 步六个固定 GitHub 来源链接均为 HTTP 200；事实版本为 `sglang-omni origin/main@92d72512197f9a0a4ef0583f8ea789cf50f316be`。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch02-s02-20261124-1539/final/` 和 `checks/`。未启动模型或做性能测量。

## 第 3 步：一个 stage 用上两张 GPU（2026-11-24 16:33 轮）

- 新增 `tp_size = 2`、`gpu = [0, 1]` 的同比例前后图：一个逻辑 `thinker` stage 和同一个请求不变，进程与 GPU 从 1 变 2。TP 和 `tp_size` 都用「一起做一个 stage 的活儿」解释；每个进程内再标「请求 A」，避免误解成不同请求的独立副本。数字由 `src/omni/numbers.ts` 推导，断言核对为 `S=1`、`T=P=|G|=2`、`G={0,1}`。
- 首轮独立冷读为 **10/12、22/24、3 个必须洞**：主图引入但没有解释「权重」，scheduler 的职责没有说清，logical process 与展开后的两个 OS 进程看似矛盾；R2、R3 和中文第 11 项各为 1。
- 主图和 caption 去掉权重，只在深入讲解解释「模型已经学好、计算时要用的数字」；同处补 scheduler 负责安排计算，并明确配置里的一个逻辑进程展开成 $T$ 个 OS 进程。中文把有歧义的「合算」改成「一起做 / 一起算」。补拍完整的 S/T/P/C/G 符号表和边界段。
- 最终独立复核为 **12/12、24/24、0 洞**，R1–R6 和原 #1–#12 均为 2。R1：「同一个活儿，原来一个进程用一张 GPU 做，现在两个进程用两张 GPU 一起做。」#2、#10 是相对最弱两项，但也都为 2。
- `build`、本章 `transcript`、`readability`、全站及本步中英 `mobile`（360/390/430 px）、`deep-check`、`zh-check`、数字断言、键盘双向翻页与末步边界、页面 HTTP 200 和 `git diff --check` 均通过；全站另有 576 个旧图小字审计视图，按脚本规则不挡提交，本步中英字号硬门均通过。第 3 步 13 个固定 GitHub 来源链接均为 HTTP 200。事实版本为 `sglang-omni origin/main@52aab78e85f15da0e85d1dbdee3bfe6ffc7cbc84`，其 SGLang 固定版本为 `v0.5.23@297e54fd105e974cdf401e5b4d20253a22c16f90`。
- 最终中英桌面、360/390 px 中文手机、390 px 英文手机，以及双语深入讲解的首段、完整符号表、代入段、边界段和 Next 截图均已打开检查。截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch02-s03-20261124-1633/final/` 和 `checks/`。未启动多 GPU 模型或测量显存、延迟。

## 21:00 跨章走读复核（2026-11-24）

- 独立冷读者从首页连续读完 Omni 第 1 章四步，再进入本章第 1 步；既定先修为第 1 本 Ch.17 Step 3、Ch.19 Step 3。本步 R1–R6 均为 2、易读 **12/12**、**0 洞**。上一章结尾的问题与本步「先拆开得到 7 个进程和 GPU 0、1，再复制得到 9 个进程和 GPU 0、1、2」直接相接。
- 本轮未重新提供源码与深入讲解，原 12 项不在限定复核中重打，保留此前完整材料评出的 **24/24**。没有内容洞需要修，教程未改，分数和洞数不变。
- 桌面和 390 px 手机路径均走通；手机实际点击上一章三次「下一步」和一次「下一章」进入本步。`build`、本章 `transcript`、本步 `readability` 与中文 `mobile`、`deep-check`、两章 `zh-check` 和路径断言均通过。截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-autonomous-20261124-2100/final/` 和 `checks/`。

## Omni-69 尾问接缝（2026-11-29）

- Step 3 caption 第二句改问「第 1 步的多个副本中，下个请求去哪份」；舞台脚注指向第 3 章第 1 步的 A、B、C。双语 MDX 与 deep 写出 A、C 去第 0 份，B 去第 1 份，并保存每个请求的绑定，与实际下一章 caption 一致。R1–R5 **10/10**、机制 R6 **2/2**、易读 **12/12**、原十二项 **24/24**、新内容洞 **0**；R1：「两个进程用两张 GPU 一起做一个 stage；有多个副本时，接下来要知道谁接新请求。」
- 独立 `explore` 冷读 **PASS**。build（73 页）、三步 readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 3 字号门和双次 transcript 全过；transcript **1,000 词**，SHA-256 `edb2375ea7ea54c2b34afb6ccac0547bde8e038ece19144e456b352dd65bcd6a`。`.bot/out/omni69-seam-audit/report.json` 为 **6 组合、30 相位、0 failures**，桌面／中文 390 px 最低 **14.806／11.76 CSS px**，重叠、出界、页面与 deep 横溢均为 0。
- 当前模型不支持图像输入，未声称视觉通过。Omni-69 只记作者修复完成，待协调固定复审，不自行核销。

## Omni-72 选择边界（2026-11-29）

- Step 1 的舞台改用已经解释的 `copy` 词汇，写明「只讲怎么摆 · 要几份：第 13 章第 7–10 步」。双语 MDX 与 deep 把副本路由、排队等待、容量与申报显存、单变量 A/B 分别接到 ready 的第 3、6、13、8 章，并明确本章不替读者选副本数、不声称 Qwen 副本已经提速。deep 不再把这句话误归给已替换的脚注。
- 作者复评 Step 1 为 R1–R5 **10/10**、机制 R6 **2/2（DOM）**、易读 **12/12**、原十个非视觉项 **20/20**、新内容洞 **0**；原 #4/#5 待视觉复审，当前记 **22/24**。R1：「两个语音环节先从 6 个进程拆成 7 个，再各添一份变成 9 个；这里只看它们怎么摆，要选几份和怎样测速度去看后面的章节。」独立 `explore` 首轮发现脚注术语和 deep 归属两处洞，修正后终审 **PASS**。
- build（73 页）、Step 1 readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 1 字号门和双次 transcript 全过；transcript **1,052 词**，SHA-256 `8a99dd6ae81bceab8679da58f1e9b97dd310f5ac9ea75a88cb6370ca56e3aea6`，无重叠或布局告警。定向矩阵为 **6 组合、36 相位 + 3 deep、0 failures**，桌面最低 **11.257 CSS px**，中文 390 px 最低 **11.760 CSS px**，SVG 出界、页面与 deep 横溢均为 0。当前模型不支持图像输入，英文 OCR 与 DOM／几何结果作为证据，未声称视觉通过。Omni-72 只记作者逐步修复，待整章完成与协调固定复审，不自行核销。
- Step 2 的舞台写明「只讲怎么摆 · 共用进程怎么测：第 8 章第 6–8 步」。双语 MDX 与 deep 另指向 Learning SGLang Ch. 18 Step 5 的同进程交接和 33% 结果，同时限定该结果属于纯文字全 stage 共用进程流水线，不是这两个语音 stage 的实测，也没有单独改变进程分组。没有这两个 stage 的进程内存或排队实测，因此不选获胜布局。
- 作者复评 Step 2 为 R1–R5 **10/10**、机制 R6 **2/2（DOM）**、易读 **12/12**、原十个非视觉项 **20/20**、新内容洞 **0**；原 #4/#5 待视觉复审，当前记 **22/24**。R1：「两个 stage 仍有各自的 scheduler，只是从两个进程放进一个；这里只看怎么摆，要判断哪个更快就一次只改分组再做 A/B。」独立 `explore` 冷读 **PASS**。
- build（73 页）、Step 2 readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 2 字号门和双次 transcript 全过；累计 transcript **1,124 词**，SHA-256 `17413f51db11c98e6b0bb5d3542a47bf6e34f72ecc7ac01a5f5de7cbb80ea366`，无重叠或布局告警。定向矩阵为 **6 组合、24 相位 + 3 deep、0 failures**，桌面最低 **11.257 CSS px**，中文 390 px 最低 **11.760 CSS px**，SVG 出界、页面与 deep 横溢均为 0。首次前步入口在 hydration 前按键导致采集超时，等待 hydration 后完整重跑通过，不记教程缺陷。
- Step 3 的舞台写明「只讲怎么摆 · TP 代价规则：ML Systems 第 4 章第 1 步」。双语 MDX 与 deep 用该章构造例解释选择标准：4 卡 $8+2=10$ ms，8 卡 $4+7=11$ ms，计算少 4 ms 却通信多 5 ms。数字显式标为图外教学值，不是 Qwen 实测；第 8 章给 A/B 方法，第 13 章第 4–5 步只给 TP1 单卡预算，不给 TP2 每进程显存账。同一请求与独立副本的区别仍由请求卡和 deep 保留，不选 TP 获胜配置。
- 作者复评 Step 3 为 R1–R5 **10/10**、机制 R6 **2/2（DOM）**、易读 **12/12**、原十个非视觉项 **20/20**、新内容洞 **0**；原 #4/#5 待视觉复审，当前记 **22/24**。R1：「两个进程用两张 GPU 一起算同一个请求；更多卡可能少算时间，也会多等通信，所以要只改 TP 再量一次，不能只看进程数选配置。」独立 `explore` 单步与整章终审均 **PASS**，剩余洞 0，认为可 queued 等协调复审。
- 最终 build（73 页）、全章 readability、deep-check、zh-check、英中三宽度 mobile、中文 Step 3 字号门和双次 transcript 全过；transcript **1,217 词**，SHA-256 `01e83201a93762acda210f4e8b116f66f0d366591b9053b8e96d00643f7f18a5`，无重叠或布局告警。整章矩阵为 **18 组合、90 相位 + 9 deep = 99 状态、0 failures**，英中桌面与中文 390 px 各 30 相位，桌面最低 **11.257 CSS px**，中文 390 px 最低 **11.760 CSS px**，SVG 出界、页面与 deep 横溢均为 0。当前模型不支持图像输入，英文 OCR 与 DOM／几何结果作为证据，未声称视觉通过。**Omni-72 三步作者修复完成，待协调固定复审，不自行核销。**

## Omni-72 复审三处补正（2026-11-29）

- Step 1 双语 MDX 与 deep 将泛指的「容量」收窄为 **codec 状态容量**，不再让读者把 `codec_state_slots = 64` 误读成部署请求容量。Step 3 将 `TP cost rule` 改为 `TP cost example`，明确引用的是构造计时例子；桌面脚注恢复「每个 GPU 都算同一个请求，不是各算不同请求」，手机用短句保留同一对比。
- build（73 页）、全章 readability、deep-check、zh-check、英中三宽度 mobile、中文逐步字号门和双次 transcript 全过；transcript **1,224 词**，SHA-256 `be434a8335c748a188e763cb3795e0299e00dcfab681cc68ad714b7e6f69339f`。Step 1／3 定向复跑合计 **66 相位 + 6 deep、0 failures**；独立 `explore` 对三处补正终审 **PASS**。分数不变，Omni-72 继续 queued，不自行核销。
- 审计清理改为隔离启动时捕获的唯一 Chrome profile，正常 `browser.close()` 后再按该 profile 兜底终止并删除；最终单步复跑只清理 `cdp-jQxJvU`，不再扫入并行检查创建的 profile。先前确认的残留 `cdp-S9ybWn` 已停止并删除。

## 新第 7 步：TP 副本的 GPU 分组（2026-12-07）

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 7 | 12 | 四个 GPU 编号分成 `[0,1]` 和 `[2,3]` 两组；同组写成 `[0,0]` 会被拒绝。 | 24 | 0 | — | 2026-12-07 |

- 本步插在 TP 计算与请求投递之间，原第 7 步顺延为第 8 步。`replica_devices = [0,1,2,3]` 按列表顺序分成两个 TP 组；另一份公开输入 `[0,0,2,3]` 在 `r0` 内重复 GPU 0，配置校验在展开前拒绝。四个 worker 进程是 `2 replicas × tp_size 2` 的推导值，不声称公开 fixture 启动了进程。
- 独立 general reviewer 首轮 **NO-GO（11/12、18/24）**，指出旧接缝、TP/OS 未定义、蓝色图例早于对象、中文相邻编号的歧义和 worker 数量出处缺环。次轮 **NO-GO（11/12、23/24）**，只剩 Step 6 提前使用 TP。最终 **GO（12/12、24/24、内容洞／最终显示洞 0/0）**。冷读范围为 `sequential: all previous ready chapters + current transcript`；这是作者复核材料，不是协调 verdict，Omni-73 不自行关闭。
- 最终 build 104 页；transcript 连续两次均为 8 步、0 flags，SHA-256 均为 `6bb257ebb278bfd45401e55ae2b7a54742e6d9f25a7c67a8a6095019820476f0`；readability 8 步 0 机械问题，deep-check、zh-check、英文章级与中文 Step 7 的三宽度 mobile 全过。矩阵 **14 entries、30 舞台＋8 drawer 状态、24 次机制转变、0 failures**，最低可见 SVG **10.760416666666666 CSS px**；中文 390 px 的 caption 与 controls 留在首屏预算内。动画 census **M=1、S=0、F=0、X=0**。
- 证据 `.bot/out/omni73-tp-replica-devices-audit/report.json` 与同目录 PNG。当前模型不能读取 PNG，未目检，不声称视觉通过；未执行 reduced-motion 浏览器案例，终态链由组件分支与最终相位 DOM 复核。未运行上游公开 Python 测试、真实模型、GPU、CI、辅助技术、实际儿童冷读或主人最终验收。

## 新第 8 步：不同单进程副本共用一张 GPU（2026-12-07）

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 8 | 12 | 两个 0 分进两组，每组一个，所以两份都能用 GPU 0；第 7 步把两个 0 放进同一个双进程组，就会被拒绝。 | 24 | 0 | — | 2026-12-07 |

- 本步插在 TP 分组与请求投递之间，原第 8 步顺延为第 9 步。公开 fixture 的 `[0,0]` 按 `tp_size = 1` 分成 `r0:[0]`、`r1:[0]`，两组各自无重复，展开后的 `s@r0`、`s@r1` 都用 GPU 0。末相对照第 7 步同一个 TP2 组内的 `[0,0]`，不把跨组共享误套到组内。范围只覆盖设备分组与副本展开，不声称通过完整 placement、显存、MPS、权重共享或启动检查。
- general 只读 reviewer 按 `sequential: all previous ready chapters + current transcript` 终审 **GO、remaining must-fix 0**，R1–R6 **12/12**、原十二项 **24/24**、内容洞／证据内显示洞 **0/0**。该结论只是作者复核材料，不是协调 verdict，Omni-73 不自行关闭；既有步不重打分。
- 最终 build 105 页；transcript 连续两次均为 9 步、0 flags，SHA-256 均为 `8723d2416ab8d39c6cab3a360b3fb490c5dbc7efdfbd720c6be8245b54b7c504`；readability 9 步 0 机械问题，deep-check、zh-check、英文章级与中文第 8 步的三宽度 mobile 全过，范围 `git diff --check` 通过。未跑全站回归。
- 定向矩阵 `.bot/out/omni73-shared-device-replicas-audit.mjs` 为 **14 entries、30 舞台＋8 deep 状态、24 次机制转变、failures=[]、`negativeControlDetected=true`**，最低可见 SVG 字号 **10.760416666666666 CSS px**。中文 390 px 终相 `captionY=644.453125`、`controlsBottom=842.625<844`、`documentHeight=894`。动画 census **M=1、S=0、F=0、X=0**。
- 证据 `.bot/out/omni73-shared-device-replicas-audit/report.json` 与同目录 PNG。当前模型不能读取 PNG，主线程和 reviewer 均未目检，不声称视觉通过；评分覆盖 pinned 来源、文字、DOM、逐相几何与机械门。未运行上游公开 Python 测试、真实 SGLang-Omni、模型、GPU、完整 placement、显存、MPS、权重共享、CI、辅助技术、reduced-motion 浏览器案例、实际儿童冷读或主人最终验收。

## Omni-152：先定义 rank 与权重切分，再求和（2026-12-15）

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 4 | 12 | 两个帮手各留四个学习数字中的两个，一个算出 17，另一个算出 53；把两份相加，两个帮手都得到 70。 | 24 | 0 | — | 2026-12-15 |

- Step 1 的 `tp_size` 说明先定义 TP rank 为分担同一 stage 工作的一个进程；Step 3 的双语 `Next` 先解释 SUM all-reduce。Step 4 台上先给同一 stage 的 `4 weights → 2 + 2 on 2 GPUs`，再在计算前形成 rank 0／1 两张卡。六相依次是输入与切分、一个进程算出 70、两个空 rank 卡、rank 0＝17、rank 1＝53、`17 + 53 = 70`。左右两边保留同一组输入、乘积与结果，rank 是进程，不是另一个 stage；本例不推广成所有多 stage 部署都要 TP 或同卡。
- 独立 reviewer 初审为 **NO-GO（10/12、23/24）**，指出 Step 4 同时首次使用 TP rank 与 SUM all-reduce，以及 `constructed layer` 没有解释。补前置定义、把脚注改成 `constructed example／构造例` 后，同一 reviewer 终审 **scoped GO：12/12、24/24、0 内容洞、0 个 DOM／几何显示洞，must-fix 0**。这是作者材料，不是协调 verdict；Omni-152 保持开放，下一合格 P1 为 Omni-153。真实儿童冷读和 PNG 目检未运行。
- build **137 页**；transcript 连跑均 **9 steps、0 flags**，SHA-256 同为 `2c5f2bf42afac7957bee1ee6a428fdcbeb61ec99ab792eb4312efdca8cdfd3b0`；Step 4 readability **0 mechanical problems**；deep-check **ok（9 steps）**；zh-check **all clear**；本章英文及 Step 4 中文 360／390／430 px mobile 均 **no layout breaks**。
- 定向矩阵 `.bot/out/omni152-rank-motivation-audit/report.json` 为 **14 entries、36 stage states＋8 deep states、30 mechanism transitions、failures=[]、`negativeControlDetected=true`**。覆盖英中桌面、中文 390 px、direct／previous、全部六相和双语 1440／360／390／430 px 抽屉；最低可见 SVG 字 **10.760294117647058 CSS px**。负控篡改 rank 0 的局部结果会被探针检出。

## 2026-12-15 协调固定复审 `e8399cdb` · Omni-152 Step 4

**Omni-152 原范围关闭；Step 4 与 Step 1→3→4 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 新增 **Omni-165（P2）**，不扩其他步、后续 Omni-153 提交或全章。

| 步 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 4 | 12 | 同一层的四个权重分给两个 rank，各算 17 和 53，相加后两边都得到 70。 | 23 | 0 / 1 |

- 前置定义、权重切分、rank 身份、部分积和 `17 + 53 = 70` 的 SUM all-reduce 闭合；中文矩阵与桌面通过。英文 360／390／430 px 的 direct／previous 在 phase 2 都把长句 `now: two TP ranks form; each gets two weights on its own GPU` 裁出右侧，扩展矩阵 **24 entries、96 stage＋8 deep states、80 transitions、6 failures**，六条同属此根因；最低可见字 **10.760294117647058 CSS px**，负控可检出。
- 固定 build **137 页**；transcript 双跑同 SHA；readability／deep／zh／目标英中三宽 mobile 通过。代表实图 `state/coord-1216-0031-review/k1/full-matrix/s4-en-390-direct-p2.png` 与中文、桌面代表图已目检，英文手机裁切属实，不是 stale harness。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。后续提交只算未审材料，不继承本 verdict。证据 `state/coord-1216-0031-review/fixed-review.md`、`k1/full-matrix/report.json`。

## 2026-12-17 · Omni-74 reduced-motion 徽标（lane k1）

- 九步的正常机制动画和 `loops／循环` 徽标保留；reduced-motion 直接到末相时隐藏不再循环的徽标。教程文字和 transcript 未变。
- general reviewer 给第 1–6 章 **scoped GO**。本组审计 **170 entries**，本章占 **18 entries**，`failures=[]`；build、transcript、readability、deep-check、zh-check 和英文 mobile 全过。
- 原评分不变。PNG 目检、真实儿童冷读和全站回归未运行；Omni-74 全书范围保持开放。
