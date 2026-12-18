# Omni Ch.25 · PersonaPlex: one 80 ms frame at a time

## 2026-12-18 作者逐步复审

Draft chapter remains `ready:false`. Each row covers the named step and its adjacent handoff after the independent general reviewer's scoped GO.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Weakest criteria | Date |
|---|---|---:|---:|---:|---:|---|---|
| 1 | A new piece of sound arrives every 80 ms, so the next piece of the reply must be ready in time. | 12 | 24 | 0 | 0 | none after review | 2026-12-18 |
| 2 | The first unit does two LM passes and packages two reply frames; the next does one and packages one. | 12 | 24 | 0 | 0 | none after review | 2026-12-18 |
| 3 | A0 takes its first code from the prompt’s last row and the other seven from the row predicted before C0. | 12 | 24 | 0 | 0 | none after review | 2026-12-18 |
| 4 | Two reply frames become 160 ms of sound, and one frame becomes 80 ms. | 12 | 24 | 0 | 0 | none after review | 2026-12-18 |
| 5 | Empty input adds no audio and closes the response at 240 ms. | 12 | 24 | 0 | 0 | none after review | 2026-12-18 |

Step 1 evidence: `.bot/out/omni25-independent-review/step1-rereview/step1-matrix.json` — English and Chinese desktop plus 360/390/430 px phones, phases 0 and 6, zero content or display holes. The separate deadline ruler is not the response built in this chapter; preprocessing hands C0 to Mimi, the caller-input record remains on phones, and the orange swatch matches its label. `.bot/out/omni25-independent-review/unit-review/step1-transition-matrix.json` adds 480 samples at 50 ms intervals with zero text, card-border or SVG collisions.

## 2026-12-18 协调固定复审 `c609b6400a` · Steps 1–5

**固定 Steps 1–5、相邻步接缝及 Ch.24 Step 7→Ch.25 Step 1 接缝各 scoped GO：易读 12/12、原十二项 24/24、0 内容洞、0 最终显示洞。** 新增 finding 0；不扩成整章 verdict，Ch.25 继续保持 `ready:false`。后续 Step 1 修订 `950e68b6d8` 与 k2 的 ML 材料 `32e0feae3d` 仍未审，本段不采用其作者检查，也不覆盖上方作者复审。

- 临时将本章标 ready 后 build **140 页**成功，随后恢复临时改动；两次 transcript 完全相同，SHA-256 `5e1dea0feed99672b73bd51524249613603f2c9e47695caefeac386c964c8939`。英中三宽 mobile、逐步中文 mobile、readability、deep-check 与 zh-check 全过。
- 最终舞台矩阵 **27 entries**、deep drawer **40 combinations** 均无执行错误或 scoped 布局失败；串行语言复核 `mismatches=[]`，代表早相与末相实图已目检。公开实现 pin `2778b7e9af` 的媒体常量、forward、延迟合并、PCM16、时间戳、输出转换、empty EOS 与 cancel/truncate 边界均已核对。
- 独立 reviewer 子代理因 API key 未授权未运行；真实儿童冷读、真实 PersonaPlex／模型／GPU／realtime session／部署／辅助技术验证未运行。证据 `state/coord-1218-0751-review/fixed-review.md`、`probe/`。
Step 2 evidence: `.bot/out/omni25-independent-review/step2-review/matrix.json` — 32 combinations, 128 normal-animation phase states and 16 reduced-motion final states, failures=[]. Phase 6 packages A2 and changes the reply-frame count to three in the same phase. Phone cards preserve every caller input, P/R identities reach Step 3, and the deep formulas use J for forwards and Q for packaged frames.

Step 3 evidence: `.bot/out/omni25-independent-review/step3-review/matrix.json` — 32 combinations, 96 normal-animation phase states and 16 reduced-motion final states, failures=[]. The stage teaches only P + R0 → A0; the 17-entry anatomy remains in background, P/R identities and public merge values stay visible, and Step 3's Next stops at PCM16.

Step 4 evidence: `.bot/out/omni25-independent-review/step4-review/matrix.json` — 32 combinations, 112 normal-animation phase states and 16 reduced-motion final states, failures=[]. Desktop and phone show frames × 1,920, samples × 2 B and the complete `2 + 1 = 3 frames` total. TimedChunk keeps its 2:1 media intervals; retained decoder state stays in source background.

Step 5 evidence: `.bot/out/omni25-independent-review/unit-review/matrix.json` and `analysis.json` — 144 combinations, 488 normal-animation phase states and 72 reduced-motion final states, content/display/transition holes=0. Six phases separate input, no LM pass, empty EOS, response/counters and recap. The final recap covers first 2 frames, later 1 frame, `A0 = P cb0 + R0 cb1…cb7`, and no new audio at 240 ms.
