# 第 1 章评分卡 · From config to a runtime graph

日期：2026-11-23。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：各步最终中英桌面截图、360 px 中文手机截图、深入讲解截图和逐步 transcript；目录见下方各步记录。冷读者先读第 1 本 Ch.17 Step 3 与 Ch.19 Step 3，再读本书前面步骤。2026-11-29 的复评另读 27 个入口组合、207 个相位状态；当前模型不能读取 PNG，视觉验收仍留给协调与主人。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | 五个 stage 的预算逐份填进同一百格，合计 94%，还剩 6%。 | 24 | 0 | — | 2026-11-29 |
| 2 | 12 | 七个 stage 逐个装进进程，最后两个合住，所以 5＋1＝6。 | 24 | 0 | — | 2026-11-29 |
| 3 | 12 | 六个进程逐个归组，四个用同一张 GPU，另外两个只用 CPU。 | 24 | 0 | — | 2026-11-29 |
| 4 | 12 | 主图八条交接逐条形成，再加下方三条；十条跨进程，一条留在共用进程。 | 24 | 0 | — | 2026-11-29 |
| 5 | 12 | 错名第一关就被拒；写对的 0.78 依次过三关，才进入工厂调用。 | 24 | 0 | — | 2026-11-29 |

**作者复评：5/5 步易读满分，原十二项自评均为 24/24，总洞数 0。** 协调固定 `f9af60e` 只给 Step 5 GO，Omni-05 与整章仍为 NO-GO；本轮返工不自行销项，也不把作者分写成协调 verdict。

## 冷读与整改记录

- 初版为 **9/12、18/24、6 类洞**：小数到百分比的换算、stage 与格子的对应、6% 和预算的含义、配置文件与 YAML、同卡方式、标题中的运行图。随后补上 `0.02 = 2%` 等换算、`gpu_memory_fraction = 显存占比`、配置文件的白话说明、100 格图例和「未分配不代表实际空闲」。
- 第二版核心结论无误解，但冷读仍给 **9/12、21/24**：R2=0、R3=1。核对先修后，在图上明确「复习 · 第 1 本 Ch.19 Step 3」；stage 名、config 和五份份额都属于已学内容。完整先修冷读升为 **12/12、23/24**，剩 1 个图示洞。
- 唯一剩余洞是「按左边名单从上到下」暗示读者能辨认五份格子的边界，但 94 格同为蓝色。删除这句误导说明，格子只表示五项合计；复核为 **12/12、24/24、0 洞**，R1–R6 均为 2。

## 第 2 步冷读与检查（18:11 轮）

- 独立冷读一次通过：易读 **12 / 12**、原分 **24 / 24**、**0 洞**，R1–R6 均为 2。R1：「七个 stage 在六个进程里跑，因为 talker_ar 和 code2wav 共用一个，另外五个各用一个，所以 5＋1＝6。」
- 图把七个 stage 映射到六个 stage 进程，蓝框标出 `talker_ar` 与 `code2wav` 共用进程；四个进程使用 GPU 0，两个进程只用 CPU。静态展开配置，不含 server/router 父进程，不是 H100 实测。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch01-s02/`。最终图为 `omni-ch01-s02-zh.png`、`omni-ch01-s02-en.png`、`omni-ch01-s02-phone-zh.png`，深入讲解图也已打开检查。
- `build`、Omni 全章 `transcript`、全章 `mobile`、第 2 步中文手机字号硬门、`readability`、`deep-check`、`zh-check` 均通过；360 px 手机可下滚读完整内容。第 1 本 `transcript/01-inference.md` SHA-256 仍为 `724a97db913e51c5bfd73a872d2b0700d2b9f679ed66d3be69889df348ea627f`。

## 第 3 步冷读与检查（19:21 轮）

- 初稿独立冷读为易读 **11 / 12**、原分 **23 / 24**、**1 洞**：R3=1、#2=1；「按设备分组」没有直接说明设备在这里指 GPU 或 CPU。图顶随后改为「设备 = GPU 或 CPU」，手机用同一句短解释，双语深入讲解同步补上定义。
- 最终独立冷读为易读 **12 / 12**、原分 **24 / 24**、**0 洞**，R1–R6 均为 2。R1：「六个干活的小组里，四个一起用同一张 GPU 卡，另外两个只用 CPU，合起来还是六个。」初稿的术语洞已关闭。
- 图把第 2 步的六个进程分成两组：四个蓝框进程共用一块 GPU 0，两个灰框进程只用 CPU；`talker_ar` 框中的两个 stage 仍只算一个进程。数量由 `src/omni/numbers.ts` 的进程组推导，浏览器实际数到六个进程框，算式为 `4 + 2 = 6`。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch01-s03/`。最终图为 `omni-ch01-s03-zh.png`、`omni-ch01-s03-en.png`、`omni-ch01-s03-phone-zh.png`、`omni-ch01-s03-deep-zh.png`、`omni-ch01-s03-deep-en.png`，均已打开检查；360 px 手机可下滚读完整内容。
- `build`、Omni 全章 `transcript`、全章 `mobile`、第 3 步中文手机字号硬门、`readability`、`deep-check`、`zh-check` 均通过。第 1 本 `transcript/01-inference.md` SHA-256 仍为 `724a97db913e51c5bfd73a872d2b0700d2b9f679ed66d3be69889df348ea627f`；事实来源为 `sglang-omni origin/main@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566`。

## 第 4 步冷读与检查（22:11 轮）

- 独立冷读一次通过：易读 **12 / 12**、**0 洞**，R1–R6 均为 2；主 session 按原 12 项复核为 **24 / 24**。R1：「七个环节分在六个运行程序里，一共交接 11 次数据，10 次跨过程序，1 次在同一程序里。」
- 本例同时输入图像和音频、输出文本和声音。主图 8 次交接，下方另列 3 次，共 11 次；灰色跨进程交接为 `7 + 3 = 10` 次，橙色 `talker_ar → code2wav` 留在共用进程内。箭头只表示数据流向。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch01-s04/final/`。中英桌面图、360 px 中文手机图和深入讲解图均已打开检查；手机箭头没有穿字，caption 完整。
- 浏览器实测 **8 条主图交接、6 个进程框、7 个 stage 框，其中 1 条进程内交接**。第 1 本 `transcript/01-inference.md` SHA-256 仍为 `724a97db913e51c5bfd73a872d2b0700d2b9f679ed66d3be69889df348ea627f`。
- 第 4 步事实来源为 `sglang-omni origin/main@5b00b2968cfa19cbd04b7305d18f5bb8cc557de2`；只核对公开配置和请求构造代码，未运行模型，也不把箭头当成全局执行顺序。

## 第 4 步跨章顺序整改（2026-11-24 15:00 轮）

- 结尾问题改为「先把 `talker_ar` 和 `code2wav` 拆开，再各复制一份，会怎样？」双语深入讲解明确 `6 → 7 / GPU[0,1] → 9 / GPU[0,1,2]`，与第 2 章第 1 步一致。
- 顺序专项独立冷读为 **12/12、24/24、0 洞**，R1–R6 均为 2。R1：「七个工作环节用六个进程，交接 11 次；下一步先拆开两个语音环节，再各复制一份。」桌面与 390px 手机都保留 7 个 stage、6 个进程和共用进程框，没有把这里的 6 与下一章默认配置的 7 混为一谈。
- 截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-hourly-reader-20261124-1500/final/` 和 `checks/`。两章 `build`、`transcript`、`readability`、`deep-check`、`zh-check`、全章及中文本步 `mobile`（360/390/430 px）均通过；最终中英桌面、390px 长截图和深入讲解图已打开检查。

## 21:00 连续走读复核（2026-11-24）

- 从首页进入 Omni，在桌面和 390 px 手机上连走本章四步，再进入第 2 章第 1 步。独立冷读者带上既定的第 1 本 Ch.17 Step 3、Ch.19 Step 3 先修，确认本章四步 R1–R6 均为 2、易读均 **12/12**、共 **0 洞**；第 4 步 caption 已用「共交接 11 次」和「箭头 = 交接数据」讲清新增路线层。
- 本轮限定复核连续图、caption、transcript 和跨章衔接，未重新提供源码与深入讲解，因此不改表中基于完整材料的原 **24/24**。没有内容洞需要修，教程未改，分数和洞数不变。
- `build`、本章 `transcript`、四步 `readability`、四步中文 `mobile`、`deep-check`、两章 `zh-check`、桌面与手机路径断言均通过。截图与日志：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-autonomous-20261124-2100/final/` 和 `checks/`。

## 硬门与事实边界

- `build`、Omni `transcript`、中文和英文本步 `mobile`（360/390/430 px）、`readability`、`deep-check`、`zh-check` 全部通过；transcript 无裁切、重叠或布局规则标记。
- 浏览器直接数到 **100 个格子，其中 94 个已分、6 个未分**。首页、第 1 本第 1 章和 Omni 新步均返回 HTTP 200；首页截图确认列出四本书。
- 第 1 本英文教程和 URL 未改，`transcript/01-inference.md` 前后 SHA-256 均为 `724a97db913e51c5bfd73a872d2b0700d2b9f679ed66d3be69889df348ea627f`。
- 第 1–3 步来源为 `sglang-omni origin/main@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566`，第 4 步来源为 `sglang-omni origin/main@5b00b2968cfa19cbd04b7305d18f5bb8cc557de2`；精确出处见各步深入讲解。未启动 H100 或模型实测；94% / 6% 只是配置声明预算的静态核算。

## Omni-05 五步对象变化返工（2026-11-29）

- Step 1 的同一百格从全白开始，随五行配置依次变为 2、4、82、92、94 个蓝格；Step 2 逐个形成六个进程框，`talker_ar` 先入住，`code2wav` 随后加入同一框；Step 3 把六张进程卡逐个放进 GPU／CPU 组；Step 4 的请求路线逐条形成 0→8 条主图箭头，再列下方三条；Step 5 先划掉错名，再让同一个 `0.78` 依次经过第 1、2、3 关并进入工厂调用。双语 deep 同步说明相位顺序，Step 4 明确形成顺序不是运行顺序。
- 教程提交为 `34c88e2`、`d32e843`、`b804dba`、`7af157a`、`3c5ef07`。五步 caption 未改，Step 4 增加路线计数，Step 5 增加移动的 `0.78`；transcript 为 **868 词**，SHA-256 `43849edfce2e7fae140ff7ec166e9dcc6595487c9be53f95e163630d28a97a43`。
- `.bot/out/omni05-held-reveal-audit/report.json` 覆盖五步 × 英桌面／中桌面／中文 390 px × direct／前步入口（Step 1 只 direct），共 **27 个入口组合、207 个相位状态、54 张 PNG**。每一步的对象数量或字段逐相符合预期；Step 5 的 `gate = null,null,1,2,3`、错名删除线和工厂值顺序全过。最终文字重叠、SVG 出界、页面横溢均为 **0**，桌面最低 **14.806 CSS px**，中文 390 px 最低 **11.76 CSS px**。
- `build`（73 页）、五步 `readability`、`deep-check 01`、`zh-check`、英中三宽度 `mobile` 与中文逐步字号门均通过，transcript 无布局告警。独立 reviewer 因配置模型不存在未启动，未计证据；主线程按源码、transcript、双语 deep 与相位 DOM 冷读，R1–R5 各 **10/10**、机制 R6 自评 **2/2**、新内容洞 **0**。当前模型不能读 PNG，未声称视觉通过；Omni-05 的关闭与整章 verdict 仍待协调固定复审。

## 新 Step 16：就绪名单跨批次检查（2026-12-07，lane k1）

- **范围**：本步来自 Omni-73 的一个未覆盖来源分支，选择公开测试的 `weight_share="on"`、`reported_failure=false`。第 1 批把 leader 加入 `ready_groups`，第 2 批在 leader 退出后继续检查同一条记录，随后报错、取消 follower 的等待，注册和 `started = true` 都不执行。原 Steps 16–34 顺延为 17–35。
- **冷读与返工**：pstack-reviewer 因模型配置不存在未运行，general reviewer 首轮 **NO-GO**，指出 Step 15 的旧指向、手机缺分支与证据边界、Step 17 错接 ID、取消与未执行共用灰色，以及中文 ARIA 生硬。逐项修复并补三宽度手机相位证据后，终审 **GO、remaining must-fix 0**。作者参考值为 R1–R6 **12/12**、原十二项 **24/24**、内容洞／证据内显示洞 **0/0**；这不是协调 verdict，Omni-73 保持开放。
- **R1 复述**：「第一个进程就绪后仍留在检查名单里。第二个进程还在启动时它退出，检查就报错并停止等待，请求进不来。」动画 census **M=1、S=0、F=0、X=0**。
- **硬门**：`npm run build -- --config .bot/out/astro-k2.mjs` **107 页**；transcript 连续两次 SHA-256 均为 `c2f622a33d1cbbfeb865ecf1e7de8e3fcd8078372608ccde51d375e25385ee7c`，**35 步、0 flags**；Step 16 readability **0 机械问题**；`deep-check 01`、`zh-check`、英文章级与中文 Step 16 的 360／390／430 px mobile、`git diff --check` 全过。
- **矩阵**：五个 fresh-browser 舞台报告覆盖英中桌面与中文 360／390／430 px × direct／前步入口，合计 **10 entries、60 舞台状态、50 次机制转变**；两个 deep 报告合计 **8 drawer 状态**。全部 `failures=[]`，最低可见 SVG 字号 **10.760 CSS px**，三宽度手机 controls 均在首屏内。取消等待用虚线灰框和 `cancelled wait` 标签，未执行用实心灰框。报告位于 `.bot/out/omni73-shared-ready-{en-desktop,zh-desktop,zh-360,zh-390,zh-430,deep-en,deep-zh}/report.json`。
- **证据边界**：公开测试只读未跑；测试断言最终 `RuntimeError`，两批分配、中间名单状态和等待取消来自 `sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566`。写作模型和 reviewer 均未读 PNG，不声称人类视觉通过；未运行真实模型、GPU、完整 startup、辅助技术、实际儿童冷读或主人最终视觉验收。

## 新 Step 20：退役失败后仍发退出信号（2026-12-07，lane k1）

- **范围**：本步补上 Step 19 双语 deep 已注明但未上演的 `retire_mps_clients()` 失败边界。构造普通 `RuntimeError("retire failed")`，同一个 `pipeline` 子进程依次经过退役失败、记录日志并返回、仍调用 `terminate()`；不声称 CUDA 上下文已销毁，也不把 `asyncio.CancelledError` 归入这个 `except Exception` 分支。原 Steps 20–35 顺延为 21–36。只覆盖 1 个来源缺口，Omni-73 不自行关闭。
- **独立冷读**：pstack-reviewer 因配置模型不存在未运行；general reviewer 对 Step 19→20→21 接缝给出 scoped **GO**，内容洞和证据内最终显示洞均为 0。作者参考值为 R1–R6 **12/12**、原十二项 **24/24**；这不是协调 verdict，也没有图像输入支持。R1：「清理工具遇到错误，记下来后停止清理；runner 仍让同一个子进程退出。」动画 census **M=1、S=0、F=0、X=0**。
- **硬门**：`npm run build -- --config .bot/out/astro-k2.mjs` **109 页**；transcript 连续两次 SHA-256 均为 `2e15bb755347e4649e70f7225aab589a5fc9da2b7b321791e3f6260377a2cb85`，**36 步、0 flags**；Step 20 readability **0 机械问题**；`deep-check 01`、zh-check、英文章级与中文 Step 20 的 360／390／430 px mobile、`git diff --check` 全过。
- **矩阵**：`.bot/out/omni73-retire-failure-audit/report.json` 覆盖 **18 entries、50 舞台状态＋8 deep 状态、40 次机制转变**，全部 `failures=[]`，最低可见 SVG 字号 **10.760 CSS px**，负控可检出。英中桌面与中文 360／390／430 px 均覆盖 direct／前步入口，drawer 覆盖英中 × 1440／360／390／430 px；三宽度手机 controls 均在 844 px 首屏内。
- **证据边界**：分支来自 `sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566` 的 `mp_runner.py:1120-1155,1157-1178`，没有对应的特定公开测试。代表图位于 `.bot/out/omni73-retire-failure-audit/`，主线程和 general reviewer 均无 PNG 图像输入，不声称人类视觉通过；未运行真实模型、GPU、真实 MPS daemon、上游 Python 测试、辅助技术、实际儿童冷读或主人最终视觉验收。

## 新 Step 24：第二次 stop 在入口直接返回（2026-12-07，lane k1）

- **范围**：本步补上 Step 23 双语 deep 已注明但未上演的再次调用分支。第一次 stop 已完成清理并留下 `started = false`；第二次 `stop()` 在 `if not self.started: return` 处直接返回，本次调用的 teardown 和资源关闭均为 0 次，清理后的状态不变。原 Steps 24–36 顺延为 25–37。只覆盖 1 个来源缺口，Omni-73 不自行关闭。
- **独立冷读**：general reviewer 首轮 **NO-GO**，指出三处旧步号和把取消 stop 的清理误写成 successful stop。修正 Step 25／28 回指及 successful cleanup 措辞后，复审 **GO、剩余 must-fix 0、内容洞／证据内显示洞 0/0**。作者参考值为 R1–R6 **12/12**、原十二项 **24/24**；这不是协调 verdict，也没有图像输入支持。R1：「第一次停止已经把资源收好了，再停止一次时，程序发现已经收过，就直接返回，不再收第二遍。」动画 census **M=1、S=0、F=0、X=0**。
- **硬门**：`npm run build -- --config .bot/out/astro-k1.mjs` **109 页**；transcript 连续两次 SHA-256 均为 `373ea9b46db4041f8ecba28e00e5d06ff6456577b30a53b4faa357dede33aaba`，**37 步、0 flags**；Step 24 readability **0 机械问题**；`deep-check 01`、zh-check、英文章级与中文 Step 24 的 360／390／430 px mobile、`git diff --check` 全过。
- **矩阵**：`.bot/out/omni73-repeat-stop-audit/report.json` 覆盖 **16 entries、24 舞台状态＋8 deep 状态、16 次机制转变**，全部 `failures=[]`，`negativeControlDetected=true`，最低可见 SVG 字号 **10.760 CSS px**。英中桌面与中文 390 px 均覆盖 direct／前步入口，中文 360／430 px 另覆盖 direct；drawer 覆盖英中 × 1440／360／390／430 px。中文三宽度 controls 最大底边 **827.609 px**，低于 844 px。
- **证据边界**：实现来自 `sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566` 的 `mp_runner.py:1045-1065`，首次 teardown 的结束状态见同文件 `1067-1116`；没有对应的特定公开测试。代表图位于 `.bot/out/omni73-repeat-stop-audit/`，主线程和 general reviewer 均无 PNG 图像输入，不声称人类视觉通过；未运行真实模型、GPU、真实 MPS daemon、上游 Python 测试、辅助技术、实际儿童冷读或主人最终视觉验收。

## Omni-151 全章地图与请求主线（2026-12-15，lane k1）

- **范围与结构**：全章从 37 步调整为 40 步。四区地图为配置 1–8、进程 9–27、请求路线 28–33、字段检查 34–40；进程区另分 FORM 9–11、FAIL 12–17、SHARE + STOP 18–27。原 Step 5 拆成四个单问题步：输入顺序、specificity、同 rank 冲突、路径深度。既有机制例和字号保留。
- **请求身份**：R 的配置在 Steps 1–2 进入 Steps 9–11 的进程与成功启动，再到 Step 28 的完整路线。Steps 29–31 用 R-A／R-B、R-C、R-D 标记独立变化例，phase 0 的完整 R 不提前写成 R-A；Steps 32–33 明说不是 R。双语 deep、MDX 与台上回指同步到 40 步，Step 31 比较修正为 Steps 29／30。
- **末相与手机**：Step 32 末相保留四个输入→等待名单案例，含基准 `preprocessing + audio_encoder`。手机地图紧凑并 sticky 到顶部；滚动到 caption 时当前区仍可见。loop 徽标移出标题和四卡总结，resolver 中文标题随语言切换，SVG accessible name 改为当前 caption。
- **独立冷审**：general reviewer 初审与复审均为 NO-GO，逐项返工后终审 **GO**：易读 **12/12**、原十二项 **24/24**、内容洞 **0**、最终显示洞 **0**。R1：「检查后的设置启动六个程序，请求 R 只走输入和开关保留的路线，做出文本和语音。」这是作者材料，不转成协调 verdict；真实儿童冷读未运行。
- **定向矩阵**：`.bot/out/omni151-map-audit.json` 为 **210 entries、failures=[]**，含 200 个 direct states、6 个前步入口和 4 个 caption-scroll states，覆盖英中桌面、中文 360／390／430 px、40 步地图、R 身份、resolver 结果和四案例末相。最低 guide 字 **10 CSS px**，实测 SVG 字 **10.760216346153847 CSS px**。初审的手机文字碰撞、R 回指和基线身份问题已分别修复并复验。
- **硬门**：build **137 页**；transcript 连跑均 **40 steps、0 flags**，SHA-256 同为 `6b365d27f78107ee8a59368145b30762a16e57bac4c0f846ae9075f6c7f0926a`；40 步 readability **0 mechanical problems**；deep-check **ok（40 steps）**；zh-check **all clear**；本章英文、中文 360／390／430 px mobile 及 Step 1 双语字号门均通过；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **证据边界**：代表图位于 `.bot/out/omni151-shots/`，当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过。真人目检、真实儿童冷读、真实模型／GPU／MPS daemon／上游 Python 测试、辅助技术和全站回归未运行。Omni-151 保持开放，下一合格 P1 为 Omni-152。

## 2026-12-15 协调固定复审 `be9c9b0d` · Omni-151 全章地图

**Omni-151 原范围关闭；新地图、请求主线及相邻接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。** 中文手机 Steps 1／9／28／34 首屏阅读断裂由 **Omni-164（P2）** 跟踪；不扩其他章、后续提交或整章其他 finding。

- 固定 build **137 页**，目标硬门通过；transcript 双跑均 **40 steps**，SHA-256 同为 `6b365d27f78107ee8a59368145b30762a16e57bac4c0f846ae9075f6c7f0926a`。第二次的 unsettled top-level await 警告未改变产物，按同 SHA 接受。
- 协调主线程冷读确认四区主线和 R 请求身份闭合；旧 aria／caption 失败是 stale harness 断言。修正后审计 **30 entries、15 个真实中文手机首屏失败**，代表 Step 1 中文 390 px 的 caption top **858.765625**、controls bottom **1056.9375**。后续 `e8399cdb` 仅属 Omni-152 未审材料。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。

## Omni-168 章末 source notes 阅读上下文（2026-12-16，lane k1）

- **范围**：只修共享 source notes 打开后挤占舞台的问题，不改各章机制、正文或 Deep dive 的内容。打开的非模态 `<details>` 离开 flex 布局，在固定面板内滚动并保留 sticky summary；手机使用底部面板。Deep dive 仍是模态 `<dialog>`。
- **基线与终态**：`report-before.json` 为 **216 checks、49 failures**；英文桌面打开后 document **900→3709 px**、canvas **604.7→26 px**。修复后 `report-after.json` 为 **246 checks、0 failures**，覆盖英中 × 桌面／360／390／430 px、click／Enter／Space／Escape、内部滚动、sticky summary、两种面板的独立行为，以及其他三本书的样式隔离。
- **焦点复审**：独立 reviewer 初审 **NO-GO**，发现延迟的 Deep dive `close` 事件会抢走 source summary 的焦点。补充 24 组连续 Escape 反例后，`report-race-before.json` 为 **246 checks、23 failures**；关闭时先在对话框内恢复 launcher，延迟事件不再覆盖之后选择的焦点。终审 **GO：易读 12/12、原十二项 24/24、内容洞 0、显示洞 0、交互洞 0**。reviewer 另跑 **64 live checks**，全过。
- **R1 复述**：「说明在自己的盒子里滚动，课程图不会被挤没；深入讲解另开一扇窗，Esc 关掉正在用的那一层。」这是 reviewer 的儿童视角转写，不是实际儿童冷读。
- **硬门**：build **137 页**；transcript 连跑同 SHA-256 `6b365d27f78107ee8a59368145b30762a16e57bac4c0f846ae9075f6c7f0926a`、40 steps、0 flags；readability 40 steps、0 mechanical problems；deep-check 40 steps；zh-check all clear；最终英中本章 mobile 均 no layout breaks；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/omni168-source-notes/after-en-desktop-source.png` 与 `after-zh-390-source.png`。当前模型与 reviewer 均无 PNG 图像输入，未目检或声称视觉通过。真实儿童冷读、真实辅助技术和全站回归未运行。Omni-168 保持开放，等协调固定复审；下一合格 P1 为 Omni-169。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Steps 6／7／8／33 只渐亮静态比较或结果，不再显示 `loops／循环`；其余正常动画步保留徽标，全部 40 步在 reduced-motion 下隐藏徽标。底层演示、caption 和 deep 未改。
- general reviewer 给本组 **scoped GO**，无 must-fix。本组审计 **170 entries**，覆盖第 1–6 章每步 normal＋reduced，`failures=[]`；本章占 **80 entries**。build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把上述静态步重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放，待后续章和协调复审。

## 2026-12-17 · Omni-164 中文手机首屏（lane k1）

- **范围**：只改 Steps 1／9／28／34 的中文手机布局，保留桌面机制、caption、数字和双语 deep。四步共用 304-unit 手机高度；预算改成配置与百格并列，进程改成两列卡片，请求路线压缩为五行，字段三关改成一行。Step 34 另按独立冷审在第三关补 `factory = builds a stage／搭 stage 的函数`。
- **基线与终态**：`.bot/out/omni164-before/report.json` 为 **42 entries、82 个首屏失败**；`.bot/out/omni164-after-all/report.json` 为同矩阵 **42 entries、failures=[]**，覆盖 direct／previous 与 normal／reduced-motion。三宽度 caption top 最大 **645.28125 px**，controls bottom 最大 **843.453125 < 844 px**；`outside=[]`、`overlaps=[]`、页面横溢与 caption 裁切均为 0，最低可见 SVG 字 **10.760 CSS px**。Step 34 的 phase 1／4／5 另各通过 6／6／12 个定向入口。
- **独立冷审**：general reviewer 初审给 Step 34 **11/12、23/24、1 内容洞**，因为 `factory` 到 Step 35 才解释。补上本步白话后，同一 reviewer 终审四步均 **scoped GO：易读 12/12、原十二项 24/24、内容洞 0、最终显示洞 0**，must-fix 0。真实儿童冷读未运行。
- **硬门**：build **139 页**；transcript 连跑同 SHA-256 `1d0d81ce43f50dce70f3d9ebc523fe8f97cb7fce0c7a094f1022b627f7280642`、40 steps、0 flags；四步 readability 均 0 mechanical problems；`BOOK=omni node scripts/deep-check.mjs 01` 为 ok（40 steps）；zh-check all clear；本章英文及四个中文目标步的三宽 mobile 均 no layout breaks；`git diff --check` 通过。
- **证据边界**：代表图 `.bot/out/omni164-after-s34-gloss/s34-zh-390-direct-normal.png`。当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行。Omni-164 保持开放，等协调固定复审；下一轮先重读 direction／review。

| 步 | R1 小学生复述 | 易读分 /12 | 原十二项 /24 | 内容洞 | 最终显示洞 |
|---|---|---:|---:|---:|---:|
| 1 | 一块显卡的 100 格预算里，五个 stage 共分 94 格，还剩 6 格。 | 12 | 24 | 0 | 0 |
| 9 | 七个 stage 住在六个进程里，因为 talker_ar 和 code2wav 合住一个。 | 12 | 24 | 0 | 0 |
| 28 | 请求传 11 次数据，主图 8 次、下方 3 次，只有 talker_ar 到 code2wav 没换进程。 | 12 | 24 | 0 | 0 |
| 34 | next 由模型持有，照抄也被第一关拒绝，所以 0 个补丁；另一个可写字段能生成 1 个。 | 12 | 24 | 0 | 0 |

## 2026-12-20 · Omni-205 作者返工：Step 35 独立失败与通过 fixture

**作者材料，finding 保持开放，不转成协调 verdict。** pstack-reviewer 的配置模型不存在；general reviewer 终审 **scoped GO：Ch.1 Step 35 与 Step 34→35→36 接缝为 12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 35（含 Step 34→35→36 接缝） | 12 | A 的字段名写错了，所以第一关就停下；B 是另一个合法例子，0.78 通过三关后进入工厂。 | 24 | 0 / 0 | GO · 作者材料 |

- A 只含 `stages.thinker.gpu_memory_fractions: 0.78`，预期 `ConfigPathError`，后两关不运行。B 是独立 fixture，只含 `stages.thinker.gpu_memory_fraction: 0.78`，预期通过三关并得到 `total_gpu_memory_fraction = 0.78`。末相和 reduced-motion 同时保留两组输入与结果；A 不会继续进入 B。两个 fixture 都按 `sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566` 构造，不是公开测试断言。
- Step 34 的可写对照在 Step 35 成为独立运行的 B；Step 35 的 caption、双语 `Next` 和 MDX 都接着问 Step 36 的 placement 持有规则。双语 deep、MDX 与生成 transcript 使用同一对象身份。
- `.bot/out/omni205-step35-audit/report.json` 为 **22 entries、62 stage states（含 2 reduced）＋8 deep states、48 次机制转变、failures=[]**，M1／S0／F0／X0，`negativeControlDetected=true`。覆盖英中桌面、英文 390 px、中文 360／390／430 px、direct／previous 和双语三宽抽屉。最低可见字 **10.760 CSS px**，手机 controls 最大底边 **843.453125 < 844 px**，桌面 controls 底边 **848.40625 < 900 px**。
- 最终 build **145 页**；transcript 双跑同 SHA-256 `e4d7f4cb180fcd75f9d901eab02c70c90e8748c6f8ee888962d46724943a02fd`、40 steps、0 flags；Step 35 readability **0**；deep-check、zh-check、英文章节与中文 Step 35 三宽 mobile 全过；`git diff --check` 通过。
- 首轮定向审计发现英文标题出界、loop 徽标碰标题和 430 px controls 底边 **864.40625 > 844**。缩短标题、压缩手机图到 304 units 后，同矩阵零失败。代表图 `.bot/out/omni205-step35-audit/s35-zh-390-direct-p4.png` 与 `s35-en-1440-direct-p4.png` 已生成；作者和 general reviewer 均不能读取 PNG，未目检或声称视觉通过。真实儿童冷读、公开 Python 测试、真实模型／GPU、辅助技术和全站回归未运行。下一单元取 Omni-206。

## 2026-12-20 15:10 · Omni-205 协调固定复审

**固定 `081d548922fef5fc6f222a0c083defa86e599eaa`：Ch.1 Step 35 与 Step 34→35→36 接缝各 12/12、24/24、0 内容洞、0 最终显示洞，scoped GO，关闭 Omni-205。** 不扩其他步、后续提交或全章。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 35（含 Step 34→35→36 接缝） | 12 | A 的字段名写错了，所以第一关就停下；B 是另一个合法例子，0.78 通过三关后进入工厂。 | 24 | 0 / 0 | GO · 协调固定 |

- **独立来源探针**：在 `sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566` 的公开实现上分别执行 A／B。A 的 `stages.thinker.gpu_memory_fractions: 0.78` 抛 `ConfigPathError`，`gate_2_ran=false`、`gate_3_ran=false`；B 的 `stages.thinker.gpu_memory_fraction: 0.78` 独立通过路径检查、float 解析与工厂注入，stage／GPU 0 总额均为 `0.78`。没有让 A 继续进入 B，也没有混用两者的输入、结果或断言身份。
- **独立门与审计**：固定 build **145 页**；目标 readability、40 步 deep-check、zh-check、英中目标 mobile 与 `diff --check` 全过。transcript 三次产物 SHA-256 均为 `e4d7f4cb180fcd75f9d901eab02c70c90e8748c6f8ee888962d46724943a02fd`；第二次 transient `exit 13` 未改变产物，第三次同固定代码 exit 0。定向审计 **22 entries、62 stage states（含 2 reduced）＋8 deep states、48 次机制转变、failures=[]**，最低可见字 **10.760176809210527 CSS px**，负控可检出。
- **复核边界**：主评审逐项读取组件、双语 MDX／deep、transcript 与接缝，并目检英中桌面／手机、previous、reduced-motion 和抽屉代表图，没有另发现 scoped 溢出。独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、公开 Python 测试、真实模型／GPU、辅助技术和全站回归未运行。证据 `state/coord-1220-1510-review/fixed-review.md`。

## 2026-12-20 16:20 · Omni-206 协调固定复审

**固定 `6963f0cf0180893340c6ebe6d574c9f83ae8f036`：Steps 6–8 与 Steps 5→6→7→8→9 接缝各 12/12、23/24、0 内容洞、1 最终显示洞，scoped NO-GO。** 三步及四条接缝的独立内容／来源复核均为 **12/12、24/24、0 内容洞**，关闭 **Omni-206 已审机制范围**；两组手机几何缺陷另记 **Omni-218（P2）**。不扩其他步、后续提交或全章，Ch.1 保持 `ready:false`。

| 步（含相邻接缝） | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 6（含 5→6、6→7） | 12 | 同一条字段写两次时，后写的 0.6 覆盖先写的 0.3。 | 23 | 0 / 1 | NO-GO · 手机 previous |
| 7（含 7→8） | 12 | 同一优先级给同一路径两个不同值，机器无法替你选，所以在建模型前报错。 | 23 | 0 / 1 | NO-GO · zh430 controls |
| 8（含 8→9） | 12 | 先应用父路径，再应用子路径；两条环境变量最后都保留。 | 23 | 0 / 1 | NO-GO · zh430 controls |

- **独立来源探针**：`sglang-omni@34961b7df8fbd050d8e1e1bc9d82fbd165eb8566` 的公开 `test_config_patch.py` **10/10** 通过；三个 scoped fixture 探针分别确认 Step 6 的 `0.6` 覆盖 `0.3` 且无冲突、Step 7 同 rank 不同值在 `model_dump` 前抛 `DuplicatePatchError`、Step 8 父路径先于子路径且最终 `OMP_NUM_THREADS=8`、`EXTRA_FLAG=1`。这些是静态配置 fixture，不是实际模型运行。
- **独立门与审计**：固定 build **145 页**；目标 readability、40 步 deep-check、zh-check、英中目标 mobile 与 `diff --check` 全过；transcript 三次产物 SHA-256 均为 `bccd20f9185165f2532c1d1da42d61c0f5d01cef090cacd1f79adcee56f224c7`。v4 审计 **72 entries、132 stage＋18 seam＋24 deep states、72 次机制转变、40 条顶层失败**，负控可检出。
- **失败裁决**：**18 条真实几何失败**归两组：Step 6 previous 在 en390／zh360／zh390／zh430 的 controls 底边为 **1362.71875／1301.09375／1362.71875／1466.71875 > 844**；Steps 7／8 与 Step 8→9 的 zh430 controls 底边重复为 **864.40625 > 844**。其余 **14 条 `ordered() + apply`** 是场景改读 `slide.outcome` 后的过期断言，**4 条 `same`／4 条 `depth`** 是中文已解释同 rank／路径深度后的过期英文 needle，不算产品缺陷。
- **复核边界**：独立冷读与来源复核对 Steps 6–8 和四条接缝均给内容 GO；主评审目检英中桌面／手机、previous、reduced-motion、抽屉与接缝代表图。另一次独立 pstack-reviewer 因 API key 未授权未运行；真实儿童冷读、真实模型／GPU、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1220-1620-review/fixed-review.md`、`omni206-audit/report.json`。

## 2026-12-20 · Omni-214 作者返工：Step 29 独立输入条件与完整主路径

**作者材料，finding 保持开放，不转成协调 verdict。** 原 adjudication 不在本树，按台账的「两个可去条件与幸存主路径」定位到 Ch.1 Step 29 及 Step 28→29→30 接缝。general reviewer 首轮指出 R-B 仍像连续裁剪、手机缺少变暗解释和第五条幸存边；次轮指出手机丢掉 GPU 0。修复后，同一 reviewer 终审 **scoped GO：12/12、24/24、0 内容洞、0 最终显示洞**，must-fix 0。真实儿童冷读未运行。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| 29（含 Step 28→29→30 接缝） | 12 | R-A 没有图像，11 次交接变 8 次；R-B 另从完整路线开始，去掉图像和音频后变 5 次，stage 和进程都没少。 | 24 | 0 / 0 | GO · 作者材料 |

- Step 29 扩为五相：R 全路线、R-A 去图像、R-B 从 R 恢复全路线、R-B 同时去两种输入、双卡回顾。末相与 reduced-motion 同时保留 `11 − 3 = 8` 和 `11 − 3 − 3 = 5`，并画出全部五条幸存箭头，包括 `preprocessing → talker_ar`。手机上变暗 encoder 保留 `GPU 0 · unused here`／`GPU 0 · 本例不用`。
- `.bot/out/omni214-step29-audit/report.json` 为 **24 entries、62 stage（含 2 reduced）＋8 deep states、48 次机制转变、failures=[]**，M1／S0／F0／X0，负控可检出。最低可见字 **10.760 CSS px**，手机 controls 最大底边 **843.453125 < 844**。
- 最终 build **145 页**；transcript 双跑同 SHA-256 `98d136a7d723ba1c3174de6c1d2bfa01e97729271009911a3bf09a6a490e7fd8`、40 steps、0 flags；Step 29 readability **0**；deep-check **ok（40 steps）**；zh-check **all clear**；英文章节与中文 Step 29 三宽 mobile 均通过；`git diff --check` 通过。
- 代表图 `.bot/out/omni214-step29-audit/s29-zh-390-direct-p4.png` 已生成；当前模型和 reviewer 均不能读取 PNG，未目检或声称视觉通过。真实模型／GPU、公开 Python 测试、辅助技术和全站回归未运行。下一 P1 为 **Omni-215**，Omni-218／219 保持 P2 次序。

## 协调固定复审 · 2026-12-21 02:30 · Omni-214 已审范围关闭

- 固定作者 **`16e35efa68482c8383658f0671a80581ff09f9de`**；只审 **Ch.1 Step 29 与 Step 28→29 接缝**，各 **12/12、24/24、0 内容洞、0 最终显示洞，scoped GO**，**Omni-214 已审范围关闭**。Step 29→30 因独立 Step 30 中文 390 px 手机纵向阅读断裂保持 scoped NO-GO，新增 **Omni-220（P2）**。不扩其他步、后续提交或全章，Ch.1 的 `ready:true` 不变；后续 `4d6ba106fb` 只留未审材料。
- R-A 只去掉图像，`11 − 3 = 8`；R-B 从完整路线重新开始，再去掉图像和音频，`11 − 3 − 3 = 5`。stage 与进程数量不变，末相和 reduced-motion 都保留五条幸存边。Step 30 另测 `_active=false` 但保留 `input_features`，不是 Step 29 的裁剪路径。
- 固定 build **145 页**，目标 readability、40 步 deep-check、zh-check、英文章节 mobile、中文 Step 29 三宽 mobile 与范围 `git diff --check` 全过。transcript 双跑均为 **40 steps**，SHA-256 同为 `98d136a7d723ba1c3174de6c1d2bfa01e97729271009911a3bf09a6a490e7fd8`。
- Step 29 审计 **13 stage entries、57 stage states（含 2 reduced）＋8 deep states**；Step 29→30 接缝 **3 entries、6 states**。Step 29 的 13 条剩余几何报告均分诊为 harness artifact：五条英文 360 px `loops` 负坐标边界不可能，八条 430 px 接触仅 **1.28765869140625 CSS px** 且实图无可见字形碰撞，不记产品缺陷。Step 30 中文 390 px 的 controls 底边 **1103.984375 > 844** 为真实缺陷，归 Omni-220。
- 本轮两项固定复审合计新增／关闭 finding **1／2**；本项关闭 Omni-214 已审范围并新增 Omni-220。独立 reviewer 因 `Invalid or unauthorized API key` 未运行；真实儿童冷读、真实模型／GPU／session、辅助技术和全站回归未运行，最新回归仍只有 `exit 127` 基础设施失败。证据 `state/coord-1221-0230-review/fixed-review.md`。

| 范围 | 易读 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 | 结论 |
|---|---:|---|---:|---:|---|
| Step 29 与 Step 28→29 接缝 | 12 | 两个请求各自独立：一个不用图像，剩 8 次交接；另一个从完整路线重新开始，不用图像和音频，剩 5 次。 | 24 | 0 / 0 | GO · 协调固定 |
| Step 29→30 接缝 | 12 | 下一步保留输入但关掉现役状态，不是继续裁剪。 | 24 | 0 / 1 | NO-GO · Omni-220 |
