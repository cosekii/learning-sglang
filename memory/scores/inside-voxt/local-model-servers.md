# 第 31 章评分卡 · The local model servers（本机模型服务器）

## 2026-12-18 协调质量复核 · Voxt-265

- **Voxt-265（P1，开放）**：Step 2 同图上演 draft 启动失败及同次无 draft retry，而不是只在出处点名。
- 只登记 `voxt-1217-1603 C09` 经协调复核后的机制缺口，不继承报告严重度、读者分数、动画 census、呈现结论或 EVAL 提议；真实儿童冷读和真实 Voxt／模型／GPU／session 验证未运行。证据 `state/coord-1218-0050-review/quality-intake.md`。

日期：2026-12-07（第二轮机制修正后）。评分办法：`.bot/EVAL.md` 第 0 节 R1–R6 与第 2 节原 12 项，每项 0 / 1 / 2。

> **状态：`ready: false`（草稿，等视觉复审）。** 本模型 `Read` PNG 返回「不支持图像输入」，#4／#5 与视觉 R6 仍 **unrun**；本轮不声称看图通过，也不改视觉分。下面 build／transcript／mobile 的数字是在临时 `ready: true` 树上跑的，最终树只把 roster 标志改回 `false`。桌面可见 SVG 文字最低 **10.517 CSS px** 来自复审实测，不是本模型目检。

材料：`src/components/voxt/LocalModelServers.svelte`、双语 `src/deep/voxt-local-model-servers.{en,zh}.md`、`src/pages/voxt/ch/local-model-servers.mdx`、`transcript/voxt/local-model-servers.md`、审计 `.bot/out/local-model-servers-audit.mjs` 与 `.bot/out/local-model-servers-audit/report.json`。

## 易读 R1–R6

| 步 | R1 小学生复述 | R1–R5（文本） | R6（DOM） | #4／#5 | 文本洞 | 日期 |
|---|---|---|---|---|---|---|
| 1 | 语音模型不在应用身体里，是另一个程序；冷启动最多 180 秒，崩的是那个程序。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 2 | 没有热好的服务器时，应用找到程序、启动它，等第一行 JSON；ready 就起来，失败或 180 秒没等到就杀掉。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 3 | 每次用服务器都算一次租用；同时只跑一个语音模型，换模型要等旧的停，或者等满 180 秒。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |
| 4 | 没人用满 10 分钟就停；另一个服务器每个心跳重置 15 秒计时，15 秒没心跳就杀掉。 | 10/10 | 2/2 | unrun | 0 | 2026-12-07 |

## 原 12 项（0 / 1 / 2）

| 步 | #1 | #2 | #3 | #4 | #5 | #6 | #7 | #8 | #9 | #10 | #11 | #12 | 已判十项 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 2 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 3 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |
| 4 | 2 | 2 | 2 | unrun | unrun | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 20/20 |

- **#1 = 2**：第 1 步先给代价：冷启动最多 180 秒，崩溃只影响服务器。
- **#2 = 2**：`runtime`、`server`、`ready`、`lease`、`drain` 都在第一次出现的步里用一句话说清；第 2 步把例子限定为「没有热好的服务器、没有 draft」。
- **#3 = 2**：180 秒、5 秒、10 分钟、15 秒、250 毫秒、5／3 秒都有来源行。
- **#6 = 2**：第 3 步把 A 的 2→1→0 次租用画在同一对象上；第 4 步把两次运行分开画：`RUN A` 没人用 10 分钟，`RUN B` 另一个服务器沉默 15 秒。
- **#7 = 2**：第 1 步问模型在哪里跑，第 2 步启动，第 3 步租用与换模型，第 4 步结束；末步收回到第 4／10／11／30 章。
- **#8 = 2**：caption 和台上文字只讲机制与数字。
- **#9 = 2**：deep 明说 warm、draft 重试、`Close` 漏掉排空服务器都不在图上。
- **#10 = 2**：`Locate`、`spawn`、`waitReady`、`acquire`、`retire`、`waitDrained`、`armIdle`、`transcribe`、`stop`、`Close` 都有 `文件:行号`；`Warm` 用 `runtime.go:337-342`，`waitDrained` 用 `server.go:361-377`，`Close` 用 `runtime.go:232-246`。
- **#11 = 2**：中文自写，术语保留英文。
- **#12 = 2**：deep 每步有「图上是什么／代入图上的数／代码里／接下来」；`On the stage` 与舞台逐句对过。
- **#4／#5 unrun**：需有图像能力的复审看四步 early／final。

## 机制与抽屉证据（EVAL §6）

- `.bot/out/local-model-servers-audit.mjs`：英桌面／中桌面／中文 390 × 四步 × direct／previous（第 1 步只有直开）= **21 组**，每组采齐全部相（4／5／5／5），逐相断言：
  - Step 2：`RUN A` 只在相 3 起出现且 `data-terminal=ready`，`RUN B` 只在相 4 起出现且 `data-terminal=failed`，同一面板不同时出现两种结局。
  - Step 3：`data-leases` 为 2→2→1→0→0→0，`use 1` 在相 2 清掉、`use 2` 在相 3 清掉，活动租用数等于 `leases`；`switch`、`drain`、`B ready` 按相出现。
  - Step 4：`idle` 填充 0→0.5→1；`stall` 心跳真正按相渲染（`data-tick` 元素数 = 可见元素数 = 1→2→3，computed display/visibility/opacity 都检查），计时条在相 0–2 保持 0（每次心跳归零），相 3 到 0.4（6 秒），相 4 到 1（15 秒）并出现 `stall-kill`；台上标了 `heartbeats: real 250 ms, slowed`、`10 min compressed into this bar` 和 `time jump 6 s → 15 s`。
  - 每相还检查文字不出 SVG 边界、可见文字两两不重叠；`failures=[]`。
- **抽屉矩阵**：四步 × 八种视口（英中 × 1440/430/390/360）= **32 个 drawer 状态**，`aria-expanded=true`、面板存在、焦点进入面板、`.deep-body` 与页面横溢均 0、桌面 caption ≤3 行、Escape 关闭并把焦点还给 Deep dive 按钮；`failures=[]`。
- **负控**：错误租用样式、错误租用数、同一面板混 ready／failed、提前出现 failed、心跳全部一次出现、计时不归零、没有 kill、只有一个 run——八项都按预期报错。
- 桌面可见 SVG 文字最低 **10.517 CSS px**（复审实测）；手机中文四步的 `≥10 CSS px` 门本轮重跑通过。

## 硬门（临时 `ready: true` 树）

- `npx astro build --config .bot/out/astro-d25.mjs` **103 页**。
- `BOOK=voxt ONLY=31 node scripts/transcript.mjs <base>` 4 步 0 flag；两次 SHA-256 均 `41349a3fc11dfcef82c06b1a42dd0b04f8a72404ec6e5b06db8a1c2a5d813ae1`。
- `deep-check 31` ok；`zh-check ONLY=31` ok／all clear；`readability ONLY=31` 0 mechanical problem；`mobile ONLY=31` 与 `STEP=1..4 LANG=zh` 在 360／390／430 px 均 no layout breaks。
- 最终树 `ready:false`：`ONLY=31` 的 roster 选择器会按设计跳过本章；上面的数字只在临时 `ready:true` 树成立。

## 来源与边界

- 公开基线 `sglang-omni origin/main@4c9e486a1d`：`Voxt/internal/omni/runtime.go:21-34,69-70,76-98,101-102,164-230,232-246,337-342`；`server.go:74-121,155-162,225-292,361-377`；`process.go:57-176,191-215`；`final.go:117-120,140-180`。
- 构造：进程号、0.4 秒 ready 回答、时钟时刻、A／B 两个模型。真实：180 秒启动、5 秒 BeforeLoad、10 分钟空闲、250 毫秒心跳、15 秒卡住、5／3 秒停止阶梯、排空 180 秒期限、`Close` 的 `rt.draining` 例外。
- 未跑真实 Voxt、模型、音频；未跑全站回归、辅助技术或主人最终验收。视觉项仍待有图像能力的复审。
