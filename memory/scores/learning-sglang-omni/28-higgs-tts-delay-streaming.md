# Omni Ch.28 · Higgs TTS: delay, restore and stream

## 2026-12-19 Author review · Step 8 draft

Scope: Step 8 and the Step 7→8 seam. The draft trims reread samples, checks all 33 constructed samples against full decoding, and derives the real non-final 20/71/75-frame schedule. The chapter remains `ready:false`.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 8 | The decoder rereads an old frame for context, but trimming lets the player hear each sample once. | 12 | 24 | 0 | 0 | 2026-12-19 |

- The pstack reviewer was unavailable because its configured model does not exist. The independent general reviewer first returned NO-GO for three gaps: the new fake decoder was unnamed, Chinese text lost the non-final scope, and the two default panels bypassed their shared records. After those fixes, it asked only for a transcript refresh. The same reviewer then returned **scoped GO for Step 8 and the Step 7→8 seam at 12/12 readability and 24/24 original criteria, with zero content or final-display holes**.
- The same 18 codes continue from Step 7 with an explicitly different public fake decoder. Teaching rows 3, 5, 7 and final row 8 emit 5, 10, 10 and 8 samples. Their concatenation equals all 33 full-decode values, including the three-value tail. Both viewports derive the default records from `HIGGS_DEFAULT_EVENTS`: rows 27, 102 and 177 produce raw totals 20, 95 and 170, cursors 20, 91 and 166, and 20, 71 and 75 new frames.
- DOM audit `.bot/out/ch28-audit-s8-r5/report-s8.json`: 13 stage entries, 79 states including two reduced-motion states, eight deep entries, M1/S0/F0/X0 and `failures=[]`. The Step 7 seam audit `.bot/out/ch28-audit-s8-r5-seam-s7/report-s7.json` has 13 entries, 68 states, eight deep entries and `failures=[]`. Minimum desktop and phone fonts are 11.000006 and 11.000004 CSS px; maximum phone controls bottom is 842 px. The negative control expects 99 rather than eight final samples and produces exactly one intentional phase-4 failure.
- Gates: final build 144 pages with `ready:false` restored; English chapter and Chinese Step 8 mobile at 360/390/430 px; transcript twice at SHA-256 `b36a4a4f0549e895dd784b01865b8cf00746ed8a656c8396d02649b0060f7f02`, eight steps and no flags; deep-check eight steps; zh-check clear; Step 8 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s8-r5/`. This model and the reviewer cannot read PNG input, so neither claims visual inspection. A real child cold read, the pinned PyTorch tests, real model, vocoder, GPU, assistive-technology checks and full-site regression were not run.

## 2026-12-20 协调固定复审：`353ea188e5`，Step 8 与 Step 7→8 接缝

- 固定 `353ea188e5779bcfed729c08c8e5c1eb3946b3a4`，只审 **Step 8 与 Step 7→8 接缝**；不扩其他步、后续提交或全章，Ch.28 保持 `ready:false`。
- **Step 8 与接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** 本轮新增／关闭 finding **0／0**。
- 固定 build **144 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；Ch.28 transcript 两次同 SHA-256 `b36a4a4f0549e895dd784b01865b8cf00746ed8a656c8396d02649b0060f7f02`。
- 协调审计 **13 stage entries、79 stage states（含 2 reduced）、8 deep entries，failures=[]**；census **M1／S0／F0／X0**。direct／previous 入口、中文 390 px、中间相／终相、reduced-motion 与 drawer 代表图已目检；负控按预期失败。
- 构造 decoder 的四段 trimmed stream `5／10／10／8` 与 full decode 的 33 个样本一致。真实默认行推导 raw totals `20／95／170`、cursors `20／91／166`、new-frame counts `20／71／75`；`20 + 71 + 75 = 166` 不含最后 flush，最后 flush 单独画出。构造记录不冒充真实 Higgs／vocoder／GPU 运行。
- 独立 source／cold 子复核因 API key 未授权未运行；真实儿童冷读、真实模型／音频解码／realtime session／GPU 验证未运行。证据 `state/coord-1220-0244-review/`、`state/coord-1220-0350-review/`。

## 2026-12-20 协调固定复审：`0e131a39f3`，Step 7 与 Step 6→7 接缝

- 固定 `0e131a39f3bf2201506aae217129c9ce4c677150`，只审 **Step 7 与 Step 6→7 接缝**；不扩其他步、后续提交或全章，Ch.28 保持 `ready:false`。
- **Step 7 与接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** 本轮新增／关闭 finding **0／0**。
- 固定 build **144 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；Ch.28 transcript 两次同 SHA-256 `8bd34d83387ee0a30b40d82bb57b4225474b1b9f48c189dcacd203c7dadbf5fc`。
- 协调审计 **13 stage entries、68 stage states（含 2 reduced）、8 deep entries，failures=[]**；census **M1／S0／F0／X0**。direct／previous 入口、中文 390 px、phase 9、reduced-motion 与 drawer 代表图已目检。
- 固定公开实现 `ac1482826a850bc39a533b0cb5192420559729fc`：`vocoder_scheduler.py:196-277` 的 `raw_total = delayed_count - num_codebooks + 1`、首次 decode 门限和窗口 trim；`tests/unit_test/higgs_tts/test_pipeline.py:283-297,305-329` 的 fake `[0,1,2,3]`；`vocoder_scheduler.py:114` 的真实默认 `initial_codec_chunk_frames=20`。Step 8 的 overlap trim 与默认调度不变。构造网格不冒充真实 Higgs／vocoder／GPU 运行。
- 独立 source／cold 子复核因 API key 未授权未运行；真实儿童冷读和真实模型／GPU 验证未运行。证据 `state/coord-1220-0103-review/`。

## 2026-12-20 协调固定复审：`d27bf69da7`，Step 6 与 Step 5→6 接缝

- 固定 `d27bf69da7cc449e9627cc07c6dcae8633ba50af`，只审 **Step 6 与 Step 5→6 接缝**；不扩更晚 origin 提交、被取代的 Ch.27 提交、其他步或全章，Ch.28 保持 `ready:false`。
- **Step 6 与接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** 本轮新增／关闭 finding **0／0**。
- 固定 build **144 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；Ch.28 transcript 两次同 SHA-256 `ce5e7957e270a0e96b0746677ddf24f44cf8020084355a67d04556195a620133`。
- 权威审计 **13 stage entries、123 stage states（含 2 reduced）、8 deep entries，failures=[]**；census **M1／S0／F0／X0**，SHA-256 `9f6c12ebc9fc17cace1fc6e11fb2b70e0da64e77431a3cf0e5f3d85e996932a9`。direct／previous 入口、中文 390 px 与 phase 10 代表图已目检。
- 固定公开源码 `ac1482826a850bc39a533b0cb5192420559729fc`：`codec_delay.py:12-38` 的 `rows=L-(N-1)` 与 `out[:,c]=delayed[c:c+rows,c]`、`vocoder_scheduler.py:411-430,475-495` 的变换与 mask，以及公开 reversal／短窗／非连续输入／非法形状测试支持本步机制。构造网格不冒充真实 Higgs／vocoder／GPU 运行。
- Ch.27 的 `counter says null` 只归为本轮 transcript harness 不稳定：两次稳定运行各完成 6 步且同 SHA `098715495ad31f633df12c756cbe4a832e1011d4ad5a5fd39924e71df567e135`；失败日志没有写入 transcript，旧 `.sha` 不当作新成功证据。不据此形成 Ch.27 产品 verdict 或 finding。
- 独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读、真实模型／GPU／kernel／vocoder／session、辅助技术和全站回归未运行。证据 `state/coord-1219-2330-review/fixed-review.md`、`omni28-step6-audit-r2/report-s6.json`。

## 2026-12-19 协调固定复审：`33513306c1`，Step 5 与 Step 4→5 接缝

- 固定 `33513306c1f5c187e4fa95e5fa7f46b0527dad18`，只审 **Step 5 与 Step 4→5 接缝**；不扩更晚 `d7a3978505`、其他步或全章，Ch.28 保持 `ready:false`。
- **Step 5 与接缝各：易读 12/12；原十二项 24/24；0 内容洞、0 最终显示洞；scoped GO。** 本轮新增／关闭 finding **0／0**。
- 固定 build **144 页**，目标 readability、deep-check、zh-check 与英中三宽 mobile 全过；transcript 两次同 SHA-256 `b35fb3ce32db798b6223e31478b821a7ed222b26afaf67292b80ff95d65f5d56`。
- 权威审计 **13 stage entries、57 stage states（含 2 reduced）、8 deep entries，failures=[]**；census **M1／S0／F0／X0**；最低桌面／手机字 **11.000006／11.000004 CSS px**，手机 controls 最大底边 **842 < 844 CSS px**。direct／previous 入口覆盖接缝，中文 390 px 代表图已目检。
- 主线程核对 r7 在 EOC 前 append `[E,E,18]`；构造记录不冒充真实 Higgs／vocoder／GPU 运行。独立 cold/source 子复核因 API key 未授权未运行；真实儿童冷读、辅助技术和全站回归未运行。证据 `state/coord-1219-2200-review/fixed-review.md`、`k1-audit/report-s5.json`。

## 2026-12-19 Author review · Step 7 draft

Scope: Step 7 and the Step 6→7 seam. The draft emits the first stream chunk after three delayed rows. Overlap trimming, the 33-sample equality check and the real default schedule remain for Step 8. The chapter remains `ready:false`.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 7 | Three rows each give one code to make t0. The decoder turns t0 into four samples before the other five rows exist. | 12 | 24 | 0 | 0 | 2026-12-19 |

- The pstack reviewer was unavailable because its configured model does not exist. The independent general reviewer returned **scoped GO** for Step 7 and the Step 6→7 seam at 12/12 readability and 24/24 original criteria, with zero content or final-display holes. It verified the first-decode arithmetic, the public fake decoder, the absence of future values, the mechanism state changes and cross-viewport record identity.
- The teaching stream sets `initial_codec_chunk_frames=1`, so `max(N,1+N−1)=3` delayed rows trigger the first decode. Rows `[1,B,B]`, `[4,2,B]` and `[7,5,3]` restore t0 as `[1,2,3]`. The constructed decoder emits `[0,1,2,3]` while `generation_done=false`; a dashed card keeps r3 through r7 as five ungenerated rows without showing their future values.
- DOM audit `.bot/out/ch28-audit-s7-r3/report-s7.json`: 13 stage entries, 68 states including two reduced-motion states, eight deep entries, M1/S0/F0/X0 and `failures=[]`. Minimum desktop and phone fonts are 11.000006 and 11.000004 CSS px. Maximum phone controls bottom is 842 px, and every phone state has a first-screen mechanism object. The negative control expects `[0,1,2,99]` instead of the emitted `[0,1,2,3]` and is caught.
- Gates: final build 144 pages with `ready:false` restored; English chapter and Chinese Step 7 mobile at 360/390/430 px; transcript twice at SHA-256 `8bd34d83387ee0a30b40d82bb57b4225474b1b9f48c189dcacd203c7dadbf5fc`, seven steps and no flags; deep-check seven steps; zh-check clear; Step 7 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s7-r3/`. This model and the reviewer cannot read PNG input, so no visual inspection is claimed. A real child cold read, real model, vocoder, GPU, assistive-technology checks and full-site regression were not run. Step 8 still covers overlap trimming, the 33 constructed samples and the real default 20/71/75-frame flushes.

## 2026-12-19 Author review · Step 6 draft

Scope: Step 6 and the Step 5→6 seam. The draft applies reverse-delay to the eight delayed rows and restores Step 1's six time rows. Streaming remains for later steps. The chapter remains `ready:false`.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 6 | Read six codes down each of three columns; their staggered positions put all 18 codes back into the original six rows. | 12 | 24 | 0 | 0 | 2026-12-19 |

- The independent general reviewer first returned NO-GO: the per-codebook slices were vertical columns, not diagonals. The caption, stage, roster, numbers comment, both deep dives and the Step 5→6 seam now call them staggered columns. Diagonal describes only the three source cells gathered into one restored time row. The same reviewer then returned **scoped GO** at 12/12 readability and 24/24 original criteria with zero content or final-display holes. The pstack reviewer was unavailable because its configured model does not exist.
- R6 fills one restored column from each vertical slice: cb0 uses delayed r0…r5, cb1 uses r1…r6 and cb2 uses r2…r7. The restored-cell count changes from 0 to 6, 12 and 18. Six later phases gather `delayed[t+c,c]` into each time row and check it against Step 1, reaching 6/6 rows. Reduced motion retains both grids, all 18 codes, the transform and the decoder handoff.
- DOM audit `.bot/out/ch28-audit-s6-r6/report-s6.json`: 13 stage entries, 123 states including two reduced-motion states, eight deep entries, M1/S0/F0/X0 and `failures=[]`. It checks the selected cell IDs and coordinates: 33 column states have one x position, and 66 time-row states have three x positions. Minimum desktop and phone fonts are 11.0000006 and 11.0000036 CSS px. Maximum phone controls bottom is 842 px; every phone state has a first-screen mechanism object. The negative control changes the visible cb0 result from 16 to 99 and is caught.
- Gates: final build 144 pages with `ready:false` restored; English chapter and Chinese Step 6 mobile at 360/390/430 px; transcript twice at SHA-256 `ce5e7957e270a0e96b0746677ddf24f44cf8020084355a67d04556195a620133`, six steps and no flags; deep-check six steps; zh-check clear; Step 6 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s6-r6/`. This model and the reviewer cannot read PNG input, so no visual inspection is claimed. A real child cold read, real model, vocoder, GPU, assistive-technology checks and full-site regression were not run. Step 7 covers streaming; the 33 constructed samples and default 20/71/75-frame flushes remain for later steps.

## 2026-12-19 Author review · Step 5 draft

Scope: Step 5 and the Step 4→5 seam. The draft adds post-delay EOC wind-down. Reverse-delay and streaming remain for later steps. The chapter remains `ready:false`.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 5 | Cb0 says stop first, but cb2 still has to write 18, so one more row enters the output before the EOC report. | 12 | 24 | 0 | 0 | 2026-12-19 |

- The independent general reviewer returned NO-GO twice. The fixes replaced unexplained implementation terms with plain stage language, hid future cards, retained the phone append and done states, and translated the Chinese causal chain. The same reviewer then returned **scoped GO** at 12/12 readability and 24/24 original criteria with zero content or final-display holes. The pstack reviewer was unavailable because its configured model does not exist.
- R6 sets `eoc_countdown=N−2=1` and returns `[E,17,15]` with done false. R7 returns `[E,E,18]`, reaches done true, and is appended. The last input stays `[E,17,15]`; the sampler forces the countdown, not the constructed tail codes. The stage uses plain rows-left, last-input and finish-reason labels while the deep dive maps them to the source fields.
- DOM audit `.bot/out/ch28-audit-s5/report-s5.json`: 13 stage entries, 57 states including two reduced-motion states, eight deep entries, M1/S0/F0/X0 and `failures=[]`. Minimum desktop and phone fonts are 11.000006 and 11.000004 CSS px. At 360/390/430 px, maximum caption tops are 640.421875/656.84375/668.1875 against SVG bottoms 627.4375/643.859375/655.203125; controls bottoms are 814.234375/830.65625/842, and every state has first-screen mechanism object `0-0`. The negative control changes the expected r6 countdown to two and is caught.
- Gates: final build 144 pages with `ready:false` restored; English chapter and Chinese Step 5 mobile at 360/390/430 px; transcript twice at SHA-256 `b35fb3ce32db798b6223e31478b821a7ed222b26afaf67292b80ff95d65f5d56`, five steps and no flags; deep-check five steps; zh-check clear; Step 5 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s5/`. This model cannot read PNG input, so no visual inspection is claimed. A real child cold read, real model, vocoder, GPU, assistive-technology checks and full-site regression were not run.

## 2026-12-19 Author review · Step 4 draft

Scope: Step 4 and the Step 3→4 seam. The draft covers delay, the shared code table and greedy sampling inside the initial delay window. EOC wind-down remains for Step 5. The chapter remains `ready:false`.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 4 | Scan each codebook's scores and keep the biggest, 4, 2 and 3; cb2 is still waiting, so its 3 becomes B and the next row is 4, 2, B. | 12 | 24 | 0 | 0 | 2026-12-19 |

- Independent general reviewer returned **scoped GO** after an initial NO-GO. The fixes put `delay_count=1` on stage, qualified EOC as post-delay, mapped `temperature=0 → greedy`, replaced jargon and column wording, and added the candidate scan, current-best updates, tie and nonempty-set rules. Steps 1–3 have no scoped regressions.
- Fourteen phases scan candidates left to right. The best sequences are `1→1→4`, `5→5→2` and `6→6→3`. Greedy produces `[4,2,3]`; the existing delay mask changes only cb2 to B, producing `[4,2,B]` for the next fused input.
- DOM audit `.bot/out/ch28-audit-s4/report.json`: 18 stage entries, 226 states including two reduced-motion states, eight deep entries, M1/S0/F0/X0 and `failures=[]`. It covers direct and previous entries, English and Chinese desktop and 360/390/430 px phones, all phases, ARIA, drawer focus and geometry. Minimum desktop and phone fonts are 13.424125 and 11.836319 CSS px; maximum phone controls bottom is 842 px.
- Gates: final build 143 pages with `ready:false` restored; English chapter and Chinese Step 4 mobile at 360/390/430 px; transcript twice at SHA-256 `8ebaff9bccb2112e198676daebdd29097383bbd7ef3d49d0b4e83a63d72ac039`, four steps and no flags; deep-check four steps; zh-check clear; Step 4 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s4/`. Neither this model nor the reviewer can read PNG input, so neither claims visual inspection. A real child cold read, real model, vocoder, GPU, assistive-technology checks and full-site regression were not run.

## 2026-12-19 Author review · Step 3 draft

Scope: Step 3 and the Step 2→3 seam. The draft chapter title and prose cover delay and the shared code table only. The chapter remains `ready:false`.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 3 | Three codes pick three vectors that add into one model input; the backbone makes a hidden vector for the next-code head. | 12 | 24 | 0 | 0 | 2026-12-19 |

- Independent reviewer verdict: **scoped GO**, all three steps at 12/12 readability and 24/24 original criteria, zero content holes. Earlier findings narrowed draft claims and added the backbone's producer between the sum and head.
- Fused IDs `[1,2050,3076]` come from `[1,B,B]` plus `[0,1026,2052]`. Constructed vectors add to `[111,222]`; the backbone produces constructed hidden vector `[7,8]`; the tied modality head returns `[1,3,1026]`.
- DOM audit `.bot/out/ch28-audit-s3/report.json`: 20 entries, direct and previous entries, early and final states, reduced motion, deep drawers, geometry and ARIA checks, `failures=[]`. The phone layout was compressed after the added producer exceeded the English 430 px vertical budget.
- Gates: build 143 pages; English and Chinese mobile at 360/390/430 px; transcript twice at SHA-256 `6e6b99619ccaa64bc902f29fa933c456a00a56771a55c9e24c40a98540ea917a`, three steps and no flags; deep-check three steps; zh-check clear; Step 3 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s3/`. Neither this model nor the reviewer can read PNG input. A real child cold read, real model, vocoder, GPU, assistive-technology checks and full-site regression were not run.

## 2026-12-19 Author review · Step 2 draft

Scope: Step 2 and the Step 1→2 seam. The chapter remains `ready:false`; later steps are not included in this commit.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 2 | Codebook 1 starts one row late and codebook 2 starts two rows late, so six frames become eight staggered rows. | 12 | 24 | 0 | 0 | 2026-12-19 |

- Independent reviewer verdict: **scoped GO**, 12/12 readability and 24/24 original criteria, zero content holes. The review closed sample-rate units and zero-based versus one-based row-number findings.
- The delayed grid contains `6 + 3 − 1 = 8` rows and `18 real + 3 B + 3 E = 24` cells. Every real code stays on its diagonal.
- DOM audit `.bot/out/ch28-audit-s2/report.json`: 20 entries, direct and previous entries, early and final states, reduced motion, deep drawers, geometry and ARIA checks, `failures=[]`.
- Gates: build 143 pages; English and Chinese mobile at 360/390/430 px; transcript twice at SHA-256 `1946567c0a560b32fdc1845587c7c1dd7cb3987816718602ba6593e67e2706a9`, two steps and no flags; deep-check two steps; zh-check clear; Step 2 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s2/`. Neither this model nor the reviewer can read PNG input. A real child cold read, real model, vocoder, GPU, assistive-technology checks and full-site regression were not run.

## 2026-12-19 Author review · Step 1 draft

Scope: Step 1 as a self-contained draft and its media-unit foundation. The chapter remains `ready:false`; later steps are not included in this commit.

| Step | R1 child paraphrase | Readability /12 | Original /24 | Content holes | Final-display holes | Date |
|---|---|---:|---:|---:|---:|---|
| 1 | Higgs writes 200 sound codes each second in eight tables; the small grid fills six time rows with 18 codes. | 12 | 24 | 0 | 0 | 2026-12-19 |

- Independent reviewer verdict: **scoped GO**, 12/12 readability and 24/24 original criteria, zero content holes. Earlier NO-GO rounds fixed the codebook definition, unexplained vocabulary, Chinese wording, and draft-local scope.
- The stage derives `8 × 25 = 200 codes / second`, `1 ÷ 25 = 40 ms`, and `24,000 ÷ 25 = 960 samples / frame`. The public test's `6 × 3` matrix is explicitly a teaching example, not the real model's eight-codebook shape.
- DOM audit `.bot/out/ch28-audit-s1/report.json`: 16 entries, early and final mechanism states, direct desktop and phone entries, reduced motion, deep drawers, geometry and ARIA checks, `failures=[]`. The negative control changed the expected final code count and was caught in all nine final states.
- Gates: build 143 pages; English and Chinese mobile at 360/390/430 px; transcript twice at SHA-256 `5ba4edf34cd1a15188625d1bf2fe214a3bca38a56866f3fcbadc1f4c92797bd4`, one step and no flags; deep-check one step; zh-check clear; Step 1 readability zero mechanical problems; `git diff --check` passes.
- Screenshots are under `.bot/out/ch28-audit-s1/`. This model and the reviewer cannot read PNG input, so neither claims visual inspection. A real child cold read, real Higgs model, vocoder, GPU, assistive-technology checks, and full-site regression were not run.
