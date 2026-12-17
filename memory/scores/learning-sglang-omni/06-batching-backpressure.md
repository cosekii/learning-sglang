# 第 6 章评分卡 · Queues, batches and backpressure

日期：2026-11-25。评分办法：`EVAL.md` 易读性 R1–R6 与原 12 项，每项 0 / 1 / 2。
材料：最终中英桌面、390 px 中英手机、双语深入讲解截图共 48 张，以及逐步 transcript。冷读者只读 Omni 前五章和本章前面的步。截图：`/private/var/folders/f0/y3512xfn3vn334b7kcc6_hzw0000gn/T/opencode/ls-omni-ch06-20261125-1410/final/`。

| 步 | 易读分 /12 | R1 小学生复述 | 分数 /24 | 冷读者洞数 | 最差的两条 | 日期 |
|---|---:|---|---:|---:|---|---|
| 1 | 12 | A、B 已经能算；若为凑批等 5 ms，它们就晚 5 ms 开始，C 还是赶不上。 | 24 | 0 | — | 2026-11-25 |
| 2 | 12 | A 没算完就留在原来的行；A 算完后，C 才能用空出的行。 | 24 | 0 | — | 2026-11-25 |
| 3 | 12 | A、B、C 已排好就一次编码；D 来晚了只能等下一次。 | 24 | 0 | — | 2026-11-25 |
| 4 | 12 | A、B 已用 21000 帧，再加 C 会超过 24000，所以请求位置没满也不能收 C。 | 24 | 0 | — | 2026-11-25 |
| 5 | 12 | 左边把完整请求合起来算；右边先存各人的小段，再让就绪请求合做一步。 | 24 | 0 | — | 2026-11-25 |
| 6 | 12 | 旧实验里 B8 每秒完成 5.652 条，比 B1 多约 38%；别的环境不能直接照抄。 | 24 | 0 | — | 2026-11-25 |
| 7 | 12 | A、B 占满两个位置后，router 拒绝 C 给 429，coordinator 拒绝 C 给 503。 | 24 | 0 | — | 2026-11-25 |
| 8 | 12 | 下游取一次，router 就向上游取一次；一次最多给一帧，中间不另排队。 | 24 | 0 | — | 2026-11-25 |

**当前平均：24.00 / 24；最低：24；已制作步总洞数：0；8/8 步易读满分。** 本章依次讲清零等待对照、AR 补位、encoder 收集、mel 成本、两类合批、历史 H200 对照、准入拒绝和直接响应背压。

## 冷读与整改记录

- 每步均按桌面、手机和深入讲解截图及 transcript 换视角冷读。第 7 步明确两个独立例子：router 在 worker dispatch 前返回 429，coordinator 在 pipeline submit 前返回 503；许可持有到响应结束、错误或取消。第 8 步明确 `Q=0` 只属于 `DirectResponseBody`，不排除 socket、HTTP 运行时或 worker 缓冲。
- 章末英文 `mobile` 初次发现 8 步在 360／390／430 px 三种宽度下都有 SVG 文字出界，共 24 项检查失败。终稿只缩短英文手机标签，保留中文和桌面文案；中英两种全章 `mobile` 复跑均无出界、横向滚动或 caption 截断。最终中文与英文 390 px 手机逐张冷读均为 **12/12、24/24、0 内容洞、0 显示洞**。
- 独立冷读 subagent 因 `Invalid or unauthorized API key` 不可用，最终冷读由主线程按 EVAL 的换视角方法完成。最终深入讲解截图分别启动浏览器生成，避免抽屉状态在连续截图时交替开关；中英首尾及偶数步抽查看确认抽屉展开。
- 最终检查：`build`、本章 `transcript`、全章 `readability`、`deep-check 06`、`zh-check`、中英全章 `mobile` 及 `git diff --check` 均通过。只运行目标章检查，没有运行全站回归。

## 2026-11-27 · Omni-52 定点修复（待协调复审）

- Step 4 两面板统一使用 27,000 帧比例尺、相对面板原点 16 和同一 24,000 帧 limit 公式。桌面 `barW=280` 时 A、B、C 分别宽 155.5556、62.2222、62.2222，limit offset 为 248.8889；手机 `barW=238` 时分别为 132.2222、52.8889、52.8889，limit offset 为 211.5556。双语 MDX、deep 和生成 transcript 已同步。
- 作者与独立 `explore` 非视觉复评：R1–R5 **10/10**，新内容洞 **0**，冷读 **PASS**。小学生复述：「A、B 没超过声音帧上限；再加 C 就越线，所以 C 等下一批。」R6 属于独立的 Omni-10，不在本比例尺单元重复申报；原 #4/#5、整章总分和销项仍待协调。
- `build`（60 页）、Step 4 `readability`、`deep-check 06`、`zh-check`、英中全章与中文 Step 4 三宽度 `mobile`、`git diff --check` 全过。transcript 两次生成一致，2,281 词，SHA-256 `f55b4c0582521ce522f37603450fe58483054f2c05b30e8c5ff06268e2324eba`。
- `.bot/out/omni06-step4-scale-audit.mjs` 实测 **11 个状态**，覆盖英中桌面、英中 360／390／430 px、direct／前步入口；每个状态的 `width/value`、原点、limit、两个 limit 标签、重叠、出界和页面横溢断言均过，最低 **10.760 CSS px**。当前模型不能读 PNG，未声称视觉通过。

## 2026-11-27 · Omni-10 八步机制动画与 Omni-63（待协调复审）

- direction 指定的 Omni-52 已在本轮开始前的 `66016e7` 完成并推送，本轮未返工该比例尺。按 owner rule 接着处理本书开放 P0 Omni-10，并随 Step 2 补出 Omni-63 要求的灰色 finished 对象。教程提交依次为 `ff6bf9a`、`98a4d31`、`4fe08fb`、`caa7d7f`、`b1f0078`、`e452358`、`b6a303b`、`5fa7ca3`，均待协调固定复审，不自行销项。

| 步 | R1–R5 /10 | 机制 DOM /2 | 原十个非视觉项 /20 | 新内容洞 | R1 小学生复述 |
|---|---:|---:|---:|---:|---|
| 1 | 10 | 2 | 20 | 0 | A、B 已经能算；若专为凑批等 5 ms，它们就晚 5 ms 开始，C 还是赶不上。 |
| 2 | 10 | 2 | 20 | 0 | A 结束后空出一行，C 从等待队列补进这一行，再和 B 一起前进。 |
| 3 | 10 | 2 | 20 | 0 | A、B、C 已排好就一起进入一次编码，D 来晚了只能等下一次。 |
| 4 | 10 | 2 | 20 | 0 | A、B 没超过声音帧上限；试加 C 就越线，所以 C 回到等待队列。 |
| 5 | 10 | 2 | 20 | 0 | 左边先收完整请求再合算，右边先存各人的小段再合做一步。 |
| 6 | 10 | 2 | 20 | 0 | 旧实验里 B8 每秒完成更多请求，但这个结果不能搬到别的环境当保证。 |
| 7 | 10 | 2 | 20 | 0 | A、B 占满两个位置后，router 拒绝 C 给 429，coordinator 拒绝 C 给 503。 |
| 8 | 10 | 2 | 20 | 0 | 下游取一次，router 就向上游取一次；第 2 帧交给 client 后，上游只剩 1 帧。 |

- 独立 `explore` 冷读首轮发现 Step 2 phase 1 同时写「空出一行」和「没有空行」；已改成「已有空行、等待补位」，并在六组合 **24 状态、18/18 转变**复验后由同一 reviewer 判 **PASS**。其余源码、算术、双语 deep、transcript 与比例尺检查无剩余阻塞。以上是作者与独立非视觉复评，不是协调 verdict；原 #4/#5 和整章总分不自行改写。
- 全矩阵覆盖八步 × 英中桌面＋中文 390 px × direct／前步入口，共 **48 组合、222 状态、174/174 个机制转变**。最低 **10.806 CSS px**，重叠、SVG 出界、页面横溢和几何失败均为 0。Step 4 每相都验算同一原点、`width/value` 和 24,000 limit，Omni-52 的比例尺未变。
- 最终 `build`（60 页）、八步 `readability`、`deep-check 06`、`zh-check`、英中全章与中文改动步三宽度 `mobile`、`git diff --check` 全过。transcript 连续生成哈希一致：**2,437 词**，SHA-256 `8f4f6e9b97a9f0a1a34e3722bc7a06572b7134c468e31ac46e4c31f87cfeb94d`。
- 双语 deep 在 1440／390 px 共 **32 个展开视图**均对齐当前动画，页面和抽屉横溢、KaTeX、raw-math 失败为 0。桌面抽屉缩舞台最低 **8.006 CSS px**，仍属共享 ML-21；手机焦点仍属共享 ML-22，本单元未改也不声称这两项通过。
- 代表截图：`.bot/out/omni10-matrix-final/s4-zh390-direct/s4-p2.png`、`.bot/out/omni10-step2-recheck/s2-endesktop-direct/s2-p1.png`。当前模型不能读 PNG，视觉、原 #4/#5 和主人最终验收仍待。

## 2026-12-16 协调固定复审 `21828acb` · Omni-153 Step 1

**Step 1 与上一章 Step 7→Step 1→Step 2 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞；Omni-153 关闭。** 只评固定版及相邻接缝，不扩其他步、后续提交或全章。

- R1：上一章 retained transfer 是 KV 等待，不是就绪工作；另起两个就绪 Llama 请求，A、B 共用一次 16 GB 权重读取，而不是各读一次合计 32 GB。
- 章首地图把 SimpleScheduler、OmniScheduler、reference voice、code2wav 和 DirectResponseBody 指到后续步；16 GB／4.8 ms 明确来自 Learning SGLang Ch.5 Step 2，不是 Omni 实测，KV lease 排除在例子外。
- 固定 build **137 页**；目标 readability／deep／zh／英中 mobile 通过；本章 transcript 双跑同 SHA `bab6570c04cd5c9e016951bc8a1d22e68a483f66bb7500a61fd4409eec84af47`。中文 390 px 与英文桌面代表终相已目检。
- 独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1216-0143-review/fixed-review.md`。

## 2026-12-17 · Omni-74 徽标范围（lane k1）

- Step 7 只渐亮历史测量结果，Step 10 只移动回顾焦点；两步不再显示 `loops／循环`。其余正常动画步保留，十步在 reduced-motion 下都隐藏徽标。底层演示未改。
- general reviewer 给本组 **scoped GO**。本组审计 **170 entries**，本章占 **20 entries**，`failures=[]`；build 139 页、transcript、readability、deep-check、zh-check、英中目标 mobile 全过。
- 这是徽标归属修复，不把上述静态结果或焦点回顾重新记为机制动画满分；原评分不变。PNG 目检、真实儿童冷读和全站回归未运行。Omni-74 全书范围保持开放。
