# 第 30 章评分卡 · The helper process behind the app

## 2026-12-16 作者修旧（待协调固定复审）· Voxt-222

**Voxt-222 修复范围：** Step 4（故意停止）的等待与 kill 分支改为可达的 8 相位，并用两次独立运行（同一布局、同一 0–3 秒尺）演完两个结局：A 运行里 helper 在 1.2 秒自己退出（构造值），没到 3 秒上限，从不调用 `kill()`；B 运行里 3 秒时还在，调用 `kill()` 并等 `<-p.exited` 后退出、不重启。舞台同时保留 Stop 先把 `intentional` 置真、状态直接设成 `stopped`（在 `helper.shutdown` 之前），再发最多等 1 秒的 `helper.shutdown`、关输入、最多等 3 秒的顺序；`restartAt` 字段名改为白话 `next restart: none`；手机改为 W=340、H=330 的紧凑布局，LoopProgress 放到右上；双语 deep／MDX／ARIA／transcript 同步。

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 1 | —（本轮未改） | — | — | — |
| 2 | —（本轮未改） | — | — | — |
| 3 | —（本轮未改） | — | — | — |
| 4 | 自检 12 | 按下停止，应用先把它标成「故意的」、状态直接写成停止；再发 shutdown、关输入，最多等 3 秒——自己退出就不杀，3 秒还在才杀掉，而且不会自动重启。 | 自检 24 | 0 / 0 |
| 5 | —（本轮未改） | — | — | — |

- 作者按 transcript 与 DOM 自检（非独立冷读）：同一段 0–3 秒尺上，A 的时钟停在 1.2 秒并写 `exited on its own · no kill()`，B 的时钟走到 3.0 秒、写 `still there at 3 s → kill()`，下一相 `wait for exit → exited · no restart`；固定 0/0.6/1.2/3.0 秒的时钟与状态在八相中逐步形成，1.2 秒和 0.6 秒在脚注与 deep 标明是构造值，1 秒 shutdown 与 3 秒等待是真实值。状态记录在 Stop 时已写 stopped、进程在 A/B 退出前仍写 `process: running`，两条线在台上分开。PNG 未由人眼或本模型查看，真实儿童冷读与真实 Voxt 未运行；Voxt-222 待协调固定复审。
- 定向审计 `.bot/out/voxt222-audit.mjs` → `.bot/out/voxt222-audit/report.json` **1018 checks、0 failures**：4 个全 8 相追踪（en／zh desktop 1440×900、zh 390、en 360）＋8 个 direct 两相（0→7，覆盖 en／zh × 360／390／430 与两语桌面）＋4 个前步入口 reduced-motion 终相（en／zh desktop、zh 390、en 360）。每相检查 counter `04 / 05`、无文字重叠或出界、桌面／手机可见 SVG 字 ≥10 CSS px（最低桌面 **10.517**、手机 360 **10.444**），逐相断言 running→stopped、四行停止顺序逐行出现、A/B 时钟与结局、pending call 失败在进程退出后出现；手机三宽 controls 底边最大 **840.22 ≤844**（en 430；en 360 828.66、zh 390 792.41），caption 顶边在首屏内、页面无横向滚动。4 个 deep drawer（英中桌面、中文 390、英文 360）打开、焦点进入、`.deep-body` 与 document 横溢 0、表格不越界，含 `1.2 s`、`0.6 s`、`p.kill()`、`p.exited`、不重启与 `supervise_proc.go:240-243`／`supervise.go:207-212`；Escape 关闭后焦点回 Deep dive 按钮。20 张代表相位 PNG（en／zh desktop 与 zh 390、en 360 的 p0／p4／p5／p6／p7），未目检。
- 硬门（dev 4364，`BOOK=voxt ONLY=30`）：`npm run build` **139 页**；transcript **5 steps** 0 flag（md5 `3eff014515f56c36d68ee2e7cb06dccd`）；readability 5 步 0 mechanical problem；`BOOK=voxt deep-check 30` ok（5 steps）；`zh-check` all clear；英中本章三宽 mobile、中文 Step 4 与英文 Step 4 三宽 mobile 均 no layout breaks；`git diff --check` 干净。事实来源：pin `sglang-omni origin/main@4c9e486a1d`；`Voxt/internal/helper/supervise.go:183-215`（Stop；`select` 在 `:207-212`）、`supervise_proc.go:232-254`（`exited`；`calls` 失败在 `:240-243`，`s.proc != p` 提前返回在 `:246-249`）、`helper.go:61-66`（状态枚举）。
