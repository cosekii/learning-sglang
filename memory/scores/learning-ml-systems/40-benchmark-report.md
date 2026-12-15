# 第 40 章评分卡 · 作者材料

## 2026-12-15 · ML-186 Step 5：报告只引用第 14 章的记录格式

**scoped 范围为 Ch.40 Step 5 与它指向 Ch.14 Step 7 的接缝，不扩成其他步或全章 verdict。ML-186 保持开放，等待协调复审；本章继续 `ready:false`。**

| 步 | 易读分 /12 | R1 小学生复述 | 原十二项 /24 | 内容洞 / 最终显示洞 |
|---|---:|---|---:|---:|
| 5 | 12 | 4 个请求、64 个输入 token、24 个输出 token 和 88 个总 token 都除以 2 秒，就能知道每秒完成多少工作。 | 24 | 0 / 0 |

- **finding 修复**：舞台、双语 deep、MDX、规划表和生成 transcript 不再说 A–D 的四种速率已经交给第 14 章第 7 步，只说这份报告使用那里讲过的记录格式。A–D、4/4 成功、排除 warmup、2.000 s、4/64/24/88 和 2/32/12/44 的构造账保持不变，没有新增真实运行或性能声明。
- **独立 reviewer**：首轮 NO-GO，指出英文桌面 17 行文字只有 9.5584375 CSS px；只把 Step 5 桌面的 `.mono`、`.boxtitle`、`.footnote` 从 12px 提到 13px 后，同一 reviewer 终审 **GO，12/12、24/24、0＋0 洞**。这是作者材料，不是协调 verdict；真实儿童冷读未运行。
- **动画与显示矩阵**：英文桌面 direct／previous、中文桌面 direct／previous、中文 390px direct／previous 都走完 0–5 相，共 **36 个普通状态＋2 个 reduced＋4 个抽屉状态**。每步速率依次完成，记录格式卡最后出现；38 个舞台状态的 counter、ARIA、构造账、文字重叠、SVG 出界和字号均通过，抽屉焦点与 Escape 返回也通过。英文桌面最低字号升至 **10.354973958333334 CSS px**，最终显示洞 **0**。证据 `.bot/out/ml186-review/verdict.json`、`dom-audit.json`、`dom-summary.json`。
- **硬门**：build **137 页**；transcript 连跑均 **5 steps、0 flags**，SHA-256 同为 `e298b8530826b6254ef37d1b0a78086da3284ca5f893996e1a3d4b56277d6364`；五步 readability 均 **0 mechanical problems**；deep-check **ok（5 steps）**；zh-check **all clear**；本章英文及 Step 5 中文 360／390／430 px mobile 均 **no layout breaks**；`git diff --check` 通过，第 1 本受保护路径零 diff。
- **边界**：代表图 `.bot/out/ml186-final/ch40-en-desktop-final.png`。当前模型与 reviewer 均不能读取 PNG，未目检或声称视觉通过；真实服务器、tokenizer、性能测量、辅助技术和全站回归未运行。Steps 1–4 英文桌面仍有本次范围外的 9.5584375 CSS px 观察，未借本单元扩修或核销。

## 2026-12-15 协调固定复审 `cbedf273` · ML-186 Step 5

**ML-186 关闭。Ch.40 Step 5 与它指向 Ch.14 Step 7 记录格式的接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 不扩其他步或全章；ML-209 独立保留，后续提交不继承本 verdict。

- 协调主线程确认舞台、deep 与 transcript 只称这份构造报告使用 Ch.14 Step 7 的 `record schema`，不再声称 A–D 已进入该章既有记录；4／64／24／88 与 2.000 s 的构造账及四种速率保持一致，没有真实性能测量声明。
- 固定 build **137 页**；readability、deep-check、zh-check、英中目标 mobile 通过；transcript 双跑同 SHA-256 `e298b8530826b6254ef37d1b0a78086da3284ca5f893996e1a3d4b56277d6364`。
- 协调审计 **12 stage entries、62 stage states、8 deep entries、failures=[]**；英文桌面最低可见字 **10.354973958333334 CSS px**。
- 主线程实读中文手机与英文桌面 Step 5 代表图，未见文字碰撞、出界或纵向阅读断裂。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。
