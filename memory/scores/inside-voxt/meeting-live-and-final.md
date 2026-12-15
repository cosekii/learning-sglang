# 第 13 章评分卡 · Live first, final later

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
