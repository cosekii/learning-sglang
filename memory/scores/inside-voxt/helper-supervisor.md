# 第 30 章评分卡 · The helper process behind the app

## 2026-12-16 作者修旧（待协调固定复审）· Voxt-222

**Voxt-222 修复范围：** Step 4（故意停止）的等待与 kill 分支改为可达的 8 相位，并用两次独立运行（同一布局、同一 0–3 秒尺）演完两个结局：A 运行里 helper 在 1.2 秒自己退出（构造值），没到 3 秒上限，从不调用 `kill()`；B 运行里 3 秒时还在，调用 `kill()` 并等 `<-p.exited` 后退出、不重启；终相（含 reduced motion）保留 `kill() → wait for exit → exited · no restart`。舞台同时保留 Stop 先把 `intentional` 置真、状态直接设成 `stopped`（在 `helper.shutdown` 之前），再发最多等 1 秒的 `helper.shutdown`、关输入、最多等 3 秒的顺序；`restartAt` 字段名改为白话 `next restart: none`；手机改为 W=340、H=330 的紧凑布局，LoopProgress 放到右上；caption 统一为 `wait up to 3 s`／「最多等 3 秒」；双语 deep／MDX／ARIA／transcript 同步。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | —（本轮未改） | — | — | — |
| 2 | —（本轮未改） | — | — | — |
| 3 | —（本轮未改） | — | — | — |
| 4 | 自检 12 | 按下停止，应用先把它标成「故意的」、状态直接写成停止；再发 shutdown、关输入，最多等 3 秒——自己退出就不杀，3 秒还在才杀掉，而且不会自动重启。 | 自检 24 | 0 / 0 |
| 5 | —（本轮未改） | — | — | — |

- 作者按 transcript 与 DOM 自检（非独立冷读）：同一段 0–3 秒尺上，A 的时钟停在 1.2 秒并写 `exited on its own · no kill()`，B 的时钟走到 3.0 秒、写 `still there at 3 s → kill()`，终相保留 `kill() → wait for exit` 与 `→ exited · no restart`（手机、桌面、reduced motion 相同）；固定 0/0.6/1.2/3.0 秒的时钟与状态在八相中逐步形成，1.2 秒和 0.6 秒在脚注与 deep 标明是构造值，1 秒 shutdown 与 3 秒等待是真实值。状态记录在 Stop 时已写 stopped、进程在 A/B 退出前仍写 `process: running`，两条线在台上分开。PNG 未由人眼或本模型查看，真实儿童冷读与真实 Voxt 未运行；Voxt-222 待协调固定复审。
- 定向审计 `.bot/out/voxt222-audit.mjs` → `.bot/out/voxt222-audit/report.json`、`phase-values.json` **1397 checks、0 failures**：4 个全 8 相追踪（en／zh desktop 1440×900、zh 390、en 360）＋8 个 direct 两相（0→7，覆盖 en／zh × 360／390／430 与两语桌面）＋4 个普通动画前步入口两相（en／zh desktop、zh 390、en 360）＋4 个 reduced-motion direct 终相＋2 个 reduced-motion 前步入口终相。每相检查 counter `04 / 05`、caption 含 `wait up to 3 s`／「最多等 3 秒」、无文字重叠或出界、桌面／手机可见 SVG 字 ≥10 CSS px（最低桌面 **10.517**、手机 360 **10.444**），逐相断言 running→stopped、四行停止顺序逐行出现、A/B 时钟与结局、pending call 失败在进程退出后出现；终相要求 `kill()`、`wait`、`exited`、`no restart` 四者都可见。手机三宽 controls 底边最大 **840.22 ≤844**（en 430；en 360 828.66、zh 390 792.41），caption 顶边在首屏内、页面无横向滚动。4 个 deep drawer（英中桌面、中文 390、英文 360）打开、焦点进入、`.deep-body` 与 document 横溢 0、表格不越界，含 `1.2 s`、`0.6 s`、`p.kill()`、`p.exited`、不重启与 `supervise_proc.go:240-243`／`supervise.go:207-212`；Escape 关闭后焦点回 Deep dive 按钮。20 张代表相位 PNG（en／zh desktop 与 zh 390、en 360 的 p0／p4／p5／p6／p7）在相位激活时截取，同一采集断言截前截后 `data-animation-phase` 等于目标相位并把 `phase/phaseAfter/sha256` 与逐相对象值（state、intentional、clocks、statuses、四行顺序、kill/wait/exited/noRestart）写入报告；`tesseract` OCR 复核 en-desktop p0 为 `state: running`／`clock: 0.0 s`、p4 为 `0.6 s`／`waiting for exit`、p5 为 `1.2 s`／`exited on its own`／`still running`、p6 为 `3.0 s`／`still there at 3 s`、p7 为 `kill() → wait for exit`／`→ exited · no restart`。
- 硬门（dev 4364，`BOOK=voxt ONLY=30`）：`npm run build` **139 页**；transcript **5 steps** 0 flag（md5 `5ef8bd72cf1e199fefd44e27dfc37fcd`）；readability 5 步 0 mechanical problem；`BOOK=voxt deep-check 30` ok（5 steps）；`zh-check` all clear；英中本章三宽 mobile、中文 Step 4 与英文 Step 4 三宽 mobile 均 no layout breaks；`git diff --check` 干净。事实来源：pin `sglang-omni origin/main@4c9e486a1d`；`Voxt/internal/helper/supervise.go:183-215`（Stop；`select` 在 `:207-212`）、`supervise_proc.go:232-254`（`exited`；`calls` 失败在 `:240-243`，`s.proc != p` 提前返回在 `:246-249`）、`helper.go:61-66`（状态枚举）。

## 2026-12-17 协调固定复审 · Voxt-222（09:00 轮）

- **Step 4 与 Step 3→4→5 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞，Voxt-222 关闭。** 固定 clean detached `66c80a9d58`，不扩其他步、后续提交或全章。
- Stop 先写 intentional/stopped，再发 shutdown、关输入；A 在 1.2 秒自行退出、不调用 kill，B 到 3 秒仍存活才 kill 并等待 exited，终态不自动重启。八相顺序、构造时钟与 pending-call 失败次序一致。审计 **18 stage entries、130 stage states、8 deep entries、failures=[]**，最低可见字 **10.517476851851852／10.44375 CSS px**；代表图 `state/coord-1217-0900-review/voxt222/s4-zh-390-direct-p7.png`。
- build **139 页**；Step 4 readability **0 mechanical problems**；deep-check **5 steps**；transcript 双跑同 SHA-256 `e7a21afbb19453e362b3679f36fe1cbab4e5388d001a6f4727fbbb370b47a8d7`。协调证据 `state/coord-1217-0900-review/fixed-review.md`。
