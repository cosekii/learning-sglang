# 第 13 章评分卡 · Live first, final later

## 2026-12-18 协调质量复核 · Voxt-266

- **Voxt-266（P1，开放）**：Step 1 让同一份 WAV／会议记录经历读取和产出，不能用两张预写结果卡替代机制。
- 只登记 `voxt-1217-1603 C10` 经协调复核后的机制缺口，不继承报告严重度、读者分数、动画 census、呈现结论或 EVAL 提议；真实儿童冷读和真实 Voxt／模型／GPU／session 验证未运行。证据 `state/coord-1218-0050-review/quality-intake.md`。

## 2026-12-15 协调固定复审 `364ec45f`（含 `721310df`）· Voxt-139／208 Step 2 与相邻接缝

**Step 2 与 Step 1→2→3 接缝 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。Voxt-139 的 Steps 2–4 范围至此闭合，Voxt-139 与 Voxt-208 均关闭；不扩 Steps 5–7 或全章。**

- 手机 PCM 帧行已移出定稿副标题；phase 0 焦点框完整含住五块 PCM 帧和「PCM 帧不断到达（第 3 章）」，不再碰到工作行。phase 4 的「安静 0.3 秒」焦点框也与工作行文字分离。直播行、定稿行和工作行的机制关系保持不变。
- 固定 build **137 页**；scoped readability、deep、zh、英中 mobile 通过，transcript 双跑同 SHA-256 `43c9ad0c21acdd092cd20c75deec2013fd6a8346bab43548e2a87c3b25ee657a`。独立 containment 审计 **6 视口 × 7 相 = 42 states、failures=[]**，中文 390 px phases 0／4 中间相复跑 **2 states、0 failures**；中文与英文 390 px 终相及中文 phases 0／4 实图均已目检。
- 结合固定 `fbf924da` 已通过的 Steps 3／4 与 Step 3→4 接缝，Voxt-139 不再保留开放子项。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实 Voxt／模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1811-review/fixed-review.md`，代表图 `state/coord-1215-1811-review/s2-zh-390-final.png`、`s2-zh-390-p0.png`。

## 2026-12-15 lane d · Voxt-139 Step 2 复审跟进 · phase 0 焦点框跟上新行

**复审指出第一步没改的那半：手机 Step 2 的 phase 0 焦点框还是旧坐标 `{x:75,y:40,w:150,h:38}`，可见边框 71–229 × 36–82（CSS 复核 71–229／36–82），横向在第 3 块中间截断、第 4–5 块和标签落在框外，纵向还压过副标题与工作行框。** 新扫描原来只查静态终相与「填色形状 vs 字形」，`fill="none"` 的 `.motion-focus` 被排除，终相截图也看不到 phase 0，所以漏了。

- **改法**：只改手机 `motionFrames` 的 Step 2 两项。phase 0 从 `{75,40,150,38}` 改为 `{24,56,260,9}`，可见框 20–288 × 52–69.5 viewBox；含标签 30–170 与五块 180–278，上离副标题底 49.55 有 0.95、下离工作行框顶 72 有 1.5。phase 4（「安静 0.3 秒」标签）从 `{80,118,140,20}` 改为 `{80,122,140,9}`：原框描边顶部压住工作行文字底约 1，改后离 3.5，且不碰已存框顶。
- **新断言**：`.bot/out/voxt139-s2-containment.mjs` 增加焦点框两项。① 对全部相、全部视口：焦点描边框与任何可见文字只能「整个含住」或「完全不相交」，半截相交即失败。② 手机 phase 0：焦点框必须含住五块 PCM 帧与 `PCM 帧不断到达（第 3 章）`，且底边不得触及工作行框。等待改为相位落定后 420 ms 再读，避免 240 ms CSS 过渡被当成静止态。
- **先证伪再修**：在旧坐标上跑新断言，中文 390 phase 0 报 `focus cuts text "PCM 帧不断到达（第 3 章）"`、`focus misses PCM frame 3/4/5`、`focus misses the PCM label`、`focus bottom 98.2 reaches the working box at 84.7`（`report-before.json`）；改后全量 **6 视口 × 7 相 = 42 states，failures=0**。
- **回归**：`voxt139-matrix` 18 cases＋48 states 仍 0 问题；`ONLY=13 transcript` 7 步 0 flags；`mobile` 360／390／430 无断裂；`readability` 7 步 0 机械问题；`zh-check` all clear；`deep-check` ok；build **137 页**。
- **不记分**：R1–R6、真实儿童冷读、真实 Voxt／模型／GPU 未跑，PNG 未由本模型目检。评审改写的证据 PNG 已还原，未进本次提交。

## 2026-12-15 lane d · Voxt-139 Step 2 / Voxt-208 修复 · PCM 帧行移出副标题

**只修复审的 1 个最终显示洞：手机版 Step 2 那排蓝色 PCM 帧块压在副标题「定稿 = 把目前听到的一行存起来」上。** 帧行原来居中线 y=42–54，副标题基线 y=47；复测中文 390 px 时每块与副标题交叉 **ox 15.06、oy 8.38 CSS px**（五块全中），桌面版无此问题。改法只动手机分支：帧行移到 y=54–66 靠右（x=180 起，间距 21），「PCM 帧不断到达（第 3 章）」改为 x=30 左对齐、基线 y=64，与帧行同一视觉行；工作行框（y=72）以下全部不动。桌面分支一像素未改。

- 新增形状对字形的扫描 `.bot/out/voxt139-s2-containment.mjs`：填色的 rect／circle／path／polygon 与可见 `<text>` 包围盒相交、且文字不整个落在该形状内即算失败（11-15 那套旧审计只比 text-text 与 text-line，所以这个洞才漏过）。中文 360／390／430、中英 390 手机、中英 1440 桌面 × Step 2 全部 7 相，共 **42 states，clips=[]、failures=0**；最低可见字号 11 CSS px。
- 回归：`voxt139-matrix` 18 cases＋48 phase/layout states 仍 `problems: []`；`ONLY=13 transcript` 7 步 0 flags；`ONLY=13 mobile` 360／390／430 无断裂；`readability` 7 步 0 机械问题；`zh-check` all clear；`deep-check` ok；build **137 页**。
- **不记分**：R1–R6、真实儿童冷读、真实 Voxt／模型／GPU 未跑，PNG 未由本模型目检（无图像输入）。Voxt-139 与 Voxt-208 等协调复审定关闭；本次只改 Step 2 的几何，不扩 Steps 3–7。

## 2026-12-15 协调固定复审 `fbf924da` · Voxt-139 Steps 2–4 与相邻接缝

**Steps 3／4 与 Step 3→4 接缝 scoped GO：各易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。Step 2 与 Step 1→2→3 接缝 scoped NO-GO：易读 12/12、原十二项 23/24、0 内容洞、1 最终显示洞。Voxt-139 保持开放；Step 2 的 PCM／字幕重叠新增 Voxt-208（P2）。不扩全章，也不把作者自报分数当成协调 verdict。**

- Step 3 保持麦克风重读失败时继续系统音轨、只替换已完成部分；Step 4 同输入对照例 A 的「两段→一个请求／一次等待」与例 B 的「两块→两个请求／两次等待」，例 B 标签和计数在桌面与手机终相均可见。
- 固定 build **137 页**；目标 readability／deep／zh／中文 mobile 通过。协调机制与布局审计 **18 cases＋48 phase/layout states，failures=[]**。transcript 最终双跑同 SHA-256 `358e8da4902f5200b4ec0525f4ea00515ce9c0b809dba86f7a30d982ddf54127`。
- 中文 390×844 Step 2 的蓝色 PCM 块覆盖「定稿 = 把目前听到的一行存起来」，代表图 `state/coord-1215-1600-review/screenshots/voxt13-s2-zh-390-overlap.png`；Step 4 同宽终相见 `voxt13-s4-zh-390-final.png`。独立 reviewer 因 API key 未授权未运行；真实儿童冷读和真实模型／GPU／部署／辅助技术验证未运行。证据 `state/coord-1215-1600-review/fixed-review.md`。

## 2026-12-15 lane d · Voxt-139 rev4 · Steps 1–4 scoped

**Voxt-139 保持开放，不宣布整章完成。** 本轮给 Step 4 加上「两段语音 → 两个请求／两次等待 → 一个请求／一次等待」的同输入动画，保留 60 秒上限、远端 40 秒切分和半开样本区间，并重跑两态矩阵、逐相碰撞、transcript 和冷读。易读分与 R6 仍未评：DOM 两态只证明机制变化，不证明 R6 的节奏；真实儿童冷读与人眼视觉复核未运行。按 EVAL 不记 12/12、24/24 或分项分。

| 步 | 易读（本轮） | R1 候选复述 | 原十二项 | 内容洞 | 最终显示洞 | 未覆盖 |
|---|---|---|---|---|---|---|
| 1 | 未评（unrun） | 会议先边说边出草稿，结束后再读录音写终稿。 | 未评 | 未核 | 0（DOM 几何） | R1–R6、真实视觉与儿童冷读 |
| 2 | 未评（unrun） | 直播行先变长，停顿后存起来，工作行重新空出来。 | 未评 | 未核 | 0（DOM 几何） | R1–R6、真实视觉与儿童冷读 |
| 3 | 未评（unrun） | 麦克风重读失败也继续读系统音轨，只替换认完的那份。 | 未评 | 未核 | 0（DOM 几何） | R1–R6、真实视觉与儿童冷读 |
| 4 | 未评（unrun） | 例 A：两段挨得近的语音并成一个请求，等两次变一次；例 B 的 40 秒切分是两块、两个请求、等两次。 | 未评 | 1（四问读漏例 B；定向读答对） | 0（DOM 几何、逐相） | R1–R6 分数、R6 节奏、真实视觉与儿童冷读 |
| 5 | 本轮未评 | — | — | — | — | 不在 Voxt-139 范围 |
| 6 | 本轮未评 | — | — | — | — | 不在 Voxt-139 范围 |
| 7 | 本轮未评 | — | — | — | — | 不在 Voxt-139 范围 |

### 证据

- `.bot/out/voxt139-matrix/report.json`：18 个 case（en／zh 桌面、zh 390 × 直开／前步 × Steps 2/3/4）各采 phase 0 与 final，另有 48 个逐相手机与桌面 state（Step 4 phase 0–5 × en／zh × 1440／360／390／430），逐相断言可见的 `0–8 s`／`8.5–16 s`、`8.5 − 8 = 0.5 s = 500 ms ≤ 850 ms`、`EXAMPLE B`、例 B 的 1 请求或 2 请求、以及例 A 的输入和 2/2→1/1，`failures=0`。Step 4 的并前为 **2 requests／2 waits／2 speech runs**，并后为 **1 request／1 wait／2 speech runs**；Step 2 stored `"" → 00:21–00:25 · …`，Step 3 `mic-error false→true`、`system-store live→final ✓ swapped`。文字重叠与 line-through-text 均为 0。
- `.bot/out/voxt139-round4/coldread-input.json`：从**最终** transcript 的 Steps 1–4 生成（`newcomer: current chapter Steps 1–4 transcript only`），不含已删除的 `fixed latency`。
  - 第一次文本读（qwen3:4b，`coldread.fail1.json`）把 wait 说成「等这一段语音说完」——按内容洞处理，已在舞台、ARIA、双语 deep、MDX 写明「等的是请求自己的结果，不是等更多语音」。
  - 修好后的四问读（`coldread.json`）讲对了例 A 的并请求和 wait，但**漏答例 B 的 2 块／2 请求／2 等**；这是一次读者失败，不丢。
  - 定向读（`coldread-focused.json`）把同一份 transcript 只问例 B：qwen3:4b 与 qwen3:30b 都答 **2 块、2 个请求、等 2 次**，并引用舞台上 `B: 2 requests · 2 waits` 和 `2 chunks = 2 requests / 2 waits`。内容已上台，但四问读仍漏，R1–R6 不评。
  - 图像读（qwen2.5vl:7b）把两个 speech 框说成合并、误报颜色和 16 秒时长；**不采纳为视觉 verdict**，只保留原答。
- `.bot/out/voxt139-round3/`：其 `coldread-input.json` 仍含已删除的 `fixed latency`，**本轮作废**，不用于最终判定。
- 硬门（`BOOK=voxt`，dev 4329）：build **137 页**；`ONLY=13 transcript` **7 steps、0 flags**；`ONLY=13 mobile` 英中全章 360／390／430 **no layout breaks**（新 `svg-shape` 0）；`ONLY=13 STEP=4` 英中四组全过；`ONLY=13 readability` **7 步 0 问题**（只查句长／术语，不等于易读分）；`deep-check 13` ok；`ONLY=13 zh-check` all clear。
- 当前模型无图像输入，PNG 未由本模型目检。R6 节奏、真实儿童冷读和真实 Voxt／模型／GPU 未跑；分数不记。
