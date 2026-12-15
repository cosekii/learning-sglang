## Step 1 · A later window works against a playback deadline

**One sentence.** Qwen3-Omni's stateless later window reads 25 old frames and 10 new frames, discards the old outputs, and emits only the new 800 ms chunk.

### On the stage

- A `vocoder` turns codec frames into sound. Chapter 9 Step 7 established this hand-off, and Learning SGLang Ch. 20 Steps 1–3 established that each frame represents 80 ms.
- The constructed example starts after chunks 1–3 have emitted 30 frames. The first phase draws one continuous strip of codec frames 6–40 before using the words `window` or `stateless`. The next phase labels frames 6–30 as 25 old frames and frames 31–40 as 10 new frames. These frame numbers belong to this example, not to a protocol field.
- Only then does `window = one decode pass` appear. This window reads all 35 frames: 25 old plus 10 new. `Stateless = no saved decoder work between windows` appears after the concrete strip, followed by `frames 6–30 go in again`. The old cells change fill as the vocoder changes from waiting to `35 in`.
- The next phase separates the two output destinations. The 25 old outputs are discarded, so their sound is not emitted a second time. Only the 10 new outputs form chunk 4, representing `10 × 80 = 800 ms` of new sound.
- The playback line shows chunk 3 playing while chunk 4 is prepared. The dark fill crosses chunk 3 in the last three phases. The red line at 800 ms is chunk 4's deadline: chunk 4 must be ready when chunk 3 ends. This is a constructed timing requirement, not a measurement showing that chunk 4 arrived on time.
- The three map entries preview the chapter: combine ready windows, retain earlier decoder work, and replay recorded kernels for an exact shape. Phones keep the same frame strip, definitions, discarded old outputs and playback deadline in a compact layout.
- Blue marks new frames and their sound. Grey marks old input. The dark playback fill marks sound already played, and red marks the deadline. The map uses neutral outlines because this step has not removed the repeated work.

### Formula and symbols

$$I=c+n,\qquad D=nf$$

| Symbol | Meaning | Source |
|---|---|---|
| $c$ | Earlier frames read again | Qwen3-Omni default left context, 25 |
| $n$ | New frames decoded and emitted | Default stream chunk, 10 |
| $I$ | Total frames read by this stateless later window | Calculated here |
| $f$ | Playback duration represented by one codec frame | Learning SGLang Ch. 20 Steps 1–3, 80 ms |
| $D$ | Chunk 4's deadline after chunk 3 starts playing | Calculated here |

### The numbers on the stage

$$c=30-6+1=25,\qquad n=40-31+1=10$$

$$I=25+10=35\ \text{frames},\qquad D=10\times80=800\ \text{ms}$$

The output contains only the 10 new frames. Neither 35 nor 800 ms measures this window's compute time, and this step does not claim that the output met the deadline.

### Next

The first map entry changes how independent requests share a model call. The next step combines three ready first windows without merging their outputs.

Source shorthand: Qwen paths are relative to `sglang_omni/models/qwen3_omni/`; other paths are relative to `sglang_omni/`.

Sources: `components/code2wav_scheduler.py:79-109,999-1011`; Learning SGLang Ch. 20 Steps 1–3.

## Step 2 · Batch matching windows

**One sentence.** Three requests with matching stateless first windows enter one three-row model call, and each row still produces its own request's sound.

### On the stage

- The definitions appear before any call. A first window is a request's first pass; a later window comes after that pass. A slot stores saved decoder work. The three decode kinds are `window` for stateless decoding, `first` for a first window with a slot, and `next` for a later window with a slot.
- A group must match frame count, first/later position and slot usage. A first window never shares a group with a later window, even when both are stateless and have the same frame count.
- `B` counts requests decoded together. `T` counts frames in each request's window. This example uses three stateless first windows, so every request has 10 new frames and no slot. A, B and C are independent requests, not three pieces of one request.
- The left panel forms three `[B=1,T=10]` calls. On the right, the same shared box fills from `[B=0,T=10]` to `[B=3,T=10]` as A, B and C join one at a time. Phones play the separate and shared panels one at a time, then keep two compact records with the call counts, shapes and three outputs.
- After all three rows join, the shared call runs once. Its `model calls` and `sound chunks` counters change from 0 to 1 and 3. Each row returns its own request's sound; batching does not mix the rows or copy one request's sound to another.
- The comparison counts three model calls before and one after. It does not assign milliseconds or claim that every group has three requests. The next step explains saved decoder work.

### Implementation boundary · not drawn on this step

A slot-backed first window writes initial decoder state. A slot-backed later window reads and advances that saved state. Step 3 animates those actions; this step only defines the slot and the three kinds.

The scheduler can replay at most eight rows and chooses a published graph batch size that the group fills. It does not pad different frame lengths into one replay. Step 6 covers graph replay; none of these replay limits appears on this step's stage.

### Formula and symbols

$$C_{\mathrm{separate}}=n,\qquad C_{\mathrm{batch}}=1$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | Ready matching requests | Constructed example, 3 |
| $C_{\mathrm{separate}}$ | Model calls without cross-request batching | Left panel, 3 |
| $C_{\mathrm{batch}}$ | Model calls for the shared three-row group | Right panel, 1 |

### The numbers on the stage

$$C_{\mathrm{separate}}=3,\qquad C_{\mathrm{batch}}=1$$

The group still returns three sound chunks.

### Next

Batching shares a call across requests. The next mechanism reduces repeated frames inside one request by keeping its decoder work between windows.

Sources: `scheduling/streaming_vocoder.py:819-842`; `components/code2wav_scheduler.py:999-1079`; <code>tests/unit_test/<wbr>qwen3_omni/<wbr>test_code2wav_batching.py:111-191</code>.

## Step 3 · Keep decoder work between windows

**One sentence.** A codec-state slot retains one stream's decoder state, so its later window decodes only 10 new frames instead of reading 25 old frames again.

### On the stage

- A `codec-state slot` is storage for one request's saved decoder work.
- The left panel repeats Step 1: 25 old frames and 10 new frames enter the vocoder. On the right, one slot changes from `empty slot` to `saved work` when the first window writes it. The later window then changes the same slot to `later window reads` and gives the vocoder only 10 new frames.
- The right vocoder changes from `waiting` to `10 in` and `10 out`; its output counter changes from 0 to 10. Both panels emit the same number of new frames. Orange is saved work, grey is old input decoded again, and blue is new input and output.
- Phones play the slot-backed panel first, then the 35-frame baseline, then compact `WITHOUT` and `WITH` records: 35 inputs against 10, with 10 new outputs on both sides.

### Formula and symbols

$$I_{\mathrm{stateless}}=c+n,\qquad I_{\mathrm{slot}}=n$$

| Symbol | Meaning | Source |
|---|---|---|
| $c$ | Old frames decoded again without a slot | Step 1, 25 |
| $n$ | New frames in the later window | Step 1, 10 |
| $I_{\mathrm{stateless}}$ | Input frames without retained state | Calculated here, 35 |
| $I_{\mathrm{slot}}$ | Input frames with retained state | Calculated here, 10 |

### The numbers on the stage

$$I_{\mathrm{stateless}}=25+10=35,\qquad I_{\mathrm{slot}}=10$$

The slot avoids 25 input frames in this later window. This is a frame-count comparison, not a 3.5× latency claim. The slot also consumes memory, and writing the first state adds work.

### Implementation boundaries · not drawn

The slot holds earlier attention K/V, meaning the keys and values from Learning SGLang Ch. 2, plus small convolution buffers that join one window to the next. Their ring and overlap layouts are deliberately not covered. A stream claims its slot when its first codes arrive, and only later windows can reuse that first state. Slots are finite: if none is free, that request keeps the stateless left-context path for its lifetime. A stream ending before its first full window also decodes without slot state.

### Next

The next step follows abort cleanup for the same request. It separates the codec-state slot from the copy buffer and gives chunk reads and the copy their own completion events.

Sources: `components/codec_state_pool.py:13-24,63-130`; <code>components/<wbr>code2wav_scheduler.py:197-205,296-327,867-928,999-1011,1185-1227,1230-1246,1283-1300</code>; `components/code2wav.py:380-402,419-462`.

## Step 4 · Abort returns each resource at its own completion event

**One sentence.** Abort returns the codec-state slot under the ordered GPU queue, releases chunks after the last GPU read, and makes the copy buffer reusable after its copy.

### On the stage

- This is a separate constructed abort after request A's last window is queued. A `codec-state slot` holds decoder state. The stage's `copy buffer` is pinned memory for a GPU → CPU copy. Orange marks resources not yet released; red marks unsafe immediate reuse.
- `state_lock` is the decode order lock. The next decode follows the old decode on one ordered GPU queue, so abort can return the state slot immediately. This returns only the slot to the codec pool; it does not free the input chunks.
- The copy buffer changes from `copy running` to `copy → retired`. Its final `query = true` is the **copy-completion** event, and `pinned_free` means the buffer can be allocated again after that event, not that its bytes are empty or its memory has been released.
- The `read-done flag` appears after the last queued read. Its change from false to true is the **chunk-read completion** event. Only then do the held chunks change from `[A]` to `[]` and release their tensors.
- The cards use eight constructed phases: copy-buffer retirement, codec-slot return, read-flag recording, chunk retirement, read completion, chunk release, then copy completion. Cleanup checks may observe chunk and copy completion in another order. The red card rejects immediate chunk reuse because a queued window can still read those chunks.

### Formula and symbols

$$R_{\mathrm{chunks}}=(q_{\mathrm{read}}=\mathrm{true}),\qquad F_{\mathrm{copy}}=(q_{\mathrm{copy}}=\mathrm{true})$$

| Symbol | Meaning | Source |
|---|---|---|
| $q_{\mathrm{read}}$ | Whether the last queued chunk read has completed | The read-done flag on stage |
| $R_{\mathrm{chunks}}$ | Whether cleanup may drop the held chunks and release their tensors | This step |
| $q_{\mathrm{copy}}$ | Whether the pending copy has completed | The copy-done check on stage |
| $F_{\mathrm{copy}}$ | Whether the copy buffer may enter `pinned_free` for another allocation | This step |

### The numbers on the stage

| Constructed event | $q_{\mathrm{read}}$ | $q_{\mathrm{copy}}$ | Visible result |
|---|---|---|---|
| After retirement starts | false | false | Codec slot returns; chunks and copy buffer stay held |
| Last queued read completes | true | false | Chunks release; copy buffer stays retired |
| Copy completes | true | true | Copy buffer enters `pinned_free` |

The middle row is one constructed order, not a guarantee that read completion arrives first. The codec-state slot does not use either query: its next owner's decode follows the old decode on the same ordered GPU queue.

### Implementation boundaries · not drawn

The source calls the ordered GPU queue a stream, the copy buffer a `D2H slot`, its retired list `pinned_retired`, and the held chunks `retired_chunks`. It sets `state.pending = None` when the D2H copy retires. `event.query()` is the read-done flag, and `slot.query()` is the copy-done check. `reap_retired` performs the cleanup checks. Setting `state.chunks = []` detaches the request's list, but `retired_chunks` still owns the tensors. Once the D2H slot enters `pinned_free`, `acquire_slot()` can allocate it again.

### Next

The next step puts public first-window and later-window timings on one scale, including the first window's extra state-writing cost.

Sources: `components/codec_state_pool.py:120-130`; <code>components/<wbr>code2wav_scheduler.py:296-327,867-928,1185-1227</code>; <code>tests/unit_test/<wbr>qwen3_omni/<wbr>test_code2wav_overlap.py:1272-1378</code>.

## Step 5 · Measure the first and later windows

**One sentence.** In PR #2909's eight-row H200 test, retained state cut later-window time by 60.5% and raised first-window time by 9.2%; its separate c64 corpus reports 2.8% higher QPS and 2.9% lower mean first-audio time.

### On the stage

- Every timing uses Qwen3-Omni colocated BF16 on one H200 and one Code2Wav CUDA graph replay. Chapter 9 Step 5 introduced this record/replay mechanism using the audio encoder's different layer stack. Each call decodes eight request rows.
- Each of the four configurations has 20 timed runs: stateless first, slot-backed first, stateless later and slot-backed later. Sort the 20 timings for each configuration. Its displayed value is `median = (sorted run 10 + sorted run 11) ÷ 2`. Lower GPU time is better.
- Both sides use that Code2Wav graph replay, so this comparison isolates stateless windows against slot-backed windows. It does not measure graphs against eager execution.
- The first window has 10 input frames on both paths. The slot-backed path also writes K/V, convolution histories and overlaps, so its time rises from 3,656.3 to 3,992.0 µs.
- The later window falls from 35 input frames to 10. Its time falls from 10,777.5 to 4,255.3 µs. All four bars use the same microsecond scale. Phones play the first and later windows in one card, then keep two compact records with both input changes, all four values and both percentages.
- Blue means stateless and orange means slot-backed. The percentages describe these window GPU timings, not whole-request latency or a universal speedup.
- A final panel switches to a separate whole-request result: SeedTTS EN voice cloning over the full 1,088-request corpus, c64 meaning 64 requests at once, and the mean of four rounds. It defines whole-request QPS as finished requests per second and shows it rising from 15.687 to 16.130, or 2.8%, while mean first-audio time falls from 2,476.2 to 2,405.1 ms, or 2.9%. First audio means the first sound returned. The source gives no conversion from window GPU time to these whole-request results. Phones retain compact first-window, later-window and c64 records in the final phase.

### Formula and symbols

$$\Delta_{\mathrm{first}}=\left(\frac{t_{\mathrm{first,slot}}}{t_{\mathrm{first,main}}}-1\right)100,\qquad R_{\mathrm{later}}=\left(1-\frac{t_{\mathrm{later,slot}}}{t_{\mathrm{later,main}}}\right)100$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_{\mathrm{first,main}}$ | Stateless first-window time | PR #2909, 3,656.3 µs |
| $t_{\mathrm{first,slot}}$ | Slot-backed first-window time | PR #2909, 3,992.0 µs |
| $t_{\mathrm{later,main}}$ | Stateless later-window time | PR #2909, 10,777.5 µs |
| $t_{\mathrm{later,slot}}$ | Slot-backed later-window time | PR #2909, 4,255.3 µs |
| $\Delta_{\mathrm{first}}$ | First-window time increase | Calculated here |
| $R_{\mathrm{later}}$ | Later-window time reduction | Calculated here |

### The numbers on the stage

$$\Delta_{\mathrm{first}}=\left(\frac{3992.0}{3656.3}-1\right)100\approx9.2\%$$

$$R_{\mathrm{later}}=\left(1-\frac{4255.3}{10777.5}\right)100\approx60.5\%$$

The c64 panel gives `(16.130 ÷ 15.687 − 1) × 100 ≈ 2.8%` for whole-request QPS and `(2,405.1 ÷ 2,476.2 − 1) × 100 ≈ −2.9%` for mean first-audio time. These are different workloads and units from the window timings. PR #2909 does not decompose the 60.5% window reduction into the 2.8% c64 QPS change.

### Next

Retained state changes how many frames a window reads. The next mechanism records a window's kernel launches and replays them only for an exact graph key.

Sources: [public PR #2909, mechanism and results](https://github.com/sgl-project/sglang-omni/pull/2909); `components/code2wav_scheduler.py:999-1011`.

## Step 6 · Record, replay, then match an exact graph key

**One sentence.** Record launches once, replay the recording for an exact `(B,T,kind)` match, and run eagerly when the catalogue has no matching key.

### On the stage

- Learning SGLang Ch. 11 Steps 6–7 showed `CUDA graph`: record kernel launches, then replay them. Before any key appears, the paths are `CPU → GPU` for one eager vocoder kernel, `CPU → GRAPH` to record that launch without executing it, then `CPU → GRAPH → GPU` for `graph.replay()` to run the recorded kernel.
- `B` is the number of request rows, `T` is the frame count, and `kind` is the window path. `window` means stateless, `first` means a slot-backed first window, and `next` means a slot-backed later window.
- After that chain, the example catalogue contains one key, `(3,10,first)`. Both incoming cards start at `WAIT` with `B · T · kind unchecked`. Call A then changes to `B, T and kind all match` and `REPLAY`. Call B changes to `B: 3 ≠ 2 · key miss` and `EAGER`.
- The one-kernel chain and one-key catalogue are constructed to make recording and matching visible. A real graph records the window's launch sequence, and the real runner holds many keys. A different incoming key can use another captured graph; it runs eagerly only if no published graph has that key.
- Orange marks the captured graph and replayed execution, while blue marks eager execution. The graph changes kernel submission, not the model's mathematical function.

### Formula and symbols

$$K=(B,T,k)$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Request rows in the call | `GraphKey.batch_size` |
| $T$ | Frames in each row | `GraphKey.frames` |
| $k$ | `window`, `first` or `next` path | `GraphKey.decode` |
| $K$ | Exact identity required for replay | `code2wav_cuda_graph.py` |

### The numbers on the stage

$$K_A=(3,10,\mathrm{first}),\qquad K_B=(2,10,\mathrm{first})$$

The opening constructed chain is `1 launch → 1 recorded entry → 1 replay`. Then $K_A$ equals the catalogue key, but $K_B$ differs in its first field. Replay copies codes and slot indices into static buffers and reuses static output. Capture checks exact equality against eager output before publishing a graph.

A missing or ineligible key uses eager execution. A runtime replay failure is different: it disables the graphs and re-raises the error instead of silently replaying that call eagerly.

### Next

Exact keys make replay possible, but do not measure its value. The next step uses one historical H200 comparison to measure end-to-end throughput with and without Code2Wav graphs.

Sources: Learning SGLang Ch. 11 Steps 6–7; `components/code2wav_cuda_graph.py:85-117,264-282,673-723,804-888`; `components/code2wav_scheduler.py:112-143,1307-1345`.

## Step 7 · Measure graph replay at c16

**One sentence.** PR #1101's historical H200 c16 comparison reports mean throughput of 0.575 requests/s without graphs and 0.635 requests/s with graphs, a 10.4% ratio between the displayed means.

### On the stage

- `c16` means 16 client requests running concurrently, and `c8` means 8. `QPS` means completed requests per second. The two bars use one axis from 0 to 0.7 requests/s.
- The eager control completes 0.575 requests/s; graph replay completes 0.635 requests/s. Blue is the eager control and orange is graph replay.
- The audio-work card defines Talker as the upstream model that produces audio codes. This vocoder turns those codes into sound. Both sides cap Talker output at 800 tokens per request.
- A pair means one eager test plus one graph test. The H200 BF16 protocol used a fresh server per side, temperature 0 and seed 777. Each side measured 128 requests after 16 warmups, with two alternating A/B pairs.
- All measured requests and warmups succeeded. In each pair, total audio work differs by at most 0.076%, so neither side gets ahead by producing less sound.
- This is a historical result on ancestor `b4159d2a`, not a new measurement of the pinned current source or a promise for another model, GPU or concurrency.
- The final phase replaces the protocol card with a measurement-boundary card while leaving the QPS bars and formula visible. It defines TTFA as the wait for the first sound and p50 as the median. Both setups report paired changes in TTFA p50: H200 c16 averages two paired changes to −6.27%, while H100 c8 averages three to +0.02%. The GPUs, concurrency levels and pair counts differ, but the underlying statistic is TTFA p50 in both. The same card says the percentages have no reported raw times and chunk stalls are not reported. It retains compact Talker, 800-token cap, pair and 0.076% total-audio-work records. The PR names the matched quantity `total audio work` but does not provide a per-pair duration or byte calculation, so the stage keeps that source label instead of inventing one.

### Formula and symbols

$$G_{\mathrm{mean}}=\left(\frac{q_{\mathrm{graph}}}{q_{\mathrm{eager}}}-1\right)100$$

| Symbol | Meaning | Source |
|---|---|---|
| $q_{\mathrm{eager}}$ | Mean throughput without Code2Wav graphs | PR #1101, 0.575 requests/s |
| $q_{\mathrm{graph}}$ | Mean throughput with Code2Wav graphs | PR #1101, 0.635 requests/s |
| $G_{\mathrm{mean}}$ | Ratio between the two displayed mean QPS values | Calculated here |

### The numbers on the stage

$$G_{\mathrm{mean}}=\left(\frac{0.635}{0.575}-1\right)100\approx10.4\%$$

PR #1101 separately reports a paired delta of 10.55%. That metric averages the two per-pair percent changes; it is not the ratio of the two displayed means. The stage labels its 10.4% calculation to keep those quantities distinct. The 800-token cap and 0.076% audio-work bound are protocol inputs, not inputs to $G_{\mathrm{mean}}$.

Measurement boundary · not drawn: PR #1101 excluded one uncapped c16 attempt before aggregation because its Talker output work differed by 57.5%. That attempt is not part of the displayed means.

The first-audio percentages are reported changes, not values derived from the displayed QPS means. Neither public table reports chunk stalls, so the stage does not infer that chunks meet the playback deadline.

### Next

The Qwen examples now cover all three mechanisms. The next step compares them with MiniCPM-o and Fish S2 Pro so similarly named optimizations do not blur different implementations.

Sources: [public PR #1101 and its H200 protocol](https://github.com/sgl-project/sglang-omni/pull/1101#issuecomment-5040716545).

## Step 8 · Compare the model paths

**One sentence.** Qwen3-Omni and MiniCPM-o retain execution state to skip recomputation, while Fish S2 Pro's streaming path decodes old codes again and crossfades the retained sound tail.

### On the stage

- The MiniCPM-o comparison defines `full duplex = listens while speaking` and says that the model decides when to listen or speak, with Learning SGLang Ch. 21 Step 1 as the back-reference. On phones, the definition sits above the cards and the MiniCPM-o card carries the decision sentence; the Qwen scope note remains in the first footnote.
- Each card starts at `B=0`, an empty retained field and `WAIT`. Two eligible items then join its batch, changing it to `2 joined · B=2`. The next phase changes that same row to `1 call · 2 outputs`. These are two Qwen ready windows, two MiniCPM-o session chunks and two completed Fish requests respectively. Fish labels these batch phases `offline` from phase 0 and its retained-input phases `stream` from phase 3, so the card compares two paths rather than moving one request through both.
- Qwen and MiniCPM-o label the retained field `EXECUTION STATE`. It changes from `empty` to `write → saved` and `read → next`, with `skips recomputation` as its purpose. Fish instead labels the field `RETAINED INPUTS`: the decoder decodes the old code frames again, and `crossfade` fades the old sound tail out as new sound fades in. These retained inputs smooth the join; they do not skip that decoder work. Phones abbreviate the two labels as `STATE` and `INPUTS`; each compact row keeps the same batch, retained value, purpose and graph record.
- Each GRAPH field starts at `WAIT`. Qwen's exact Code2Wav shape and MiniCPM-o's connected chunk-making loop change to `REPLAY`. Fish changes to `EAGER` because its production factory does not connect the test-only vocoder graph. Fish's `offline: completed requests` batch belongs to its non-streaming path; the final recap separately states that streaming decodes one request at a time.
- Blue boxes execute calls or graphs. Orange boxes hold something for the next window. The last phase replaces the animated states with the three implementation tuples below and separates the two purposes: execution state skips recomputation; retained inputs smooth window joins.

### Formula and symbols

$$V_m=(b_m,k_m,g_m)$$

| Symbol | Meaning | Source |
|---|---|---|
| $m$ | Model being compared | The three cards |
| $b_m$ | Work that can share one batch on a named path | Each path's scheduler |
| $k_m$ | What a named path keeps for the next window, and why | Each path's runtime |
| $g_m$ | Graph boundary connected to production | Each path's factory and runner |
| $V_m$ | Batching, retention and graph choices across the model's named paths | Read from the card |

### The numbers on the stage

This step adds no benchmark timings. The cards give these three tuples:

$$\begin{aligned}V_{\mathrm{Qwen}}=(&\text{ready windows},\\&\text{codec slots},\\&\text{exact Code2Wav shapes})\end{aligned}$$

$$\begin{aligned}V_{\mathrm{MiniCPM}}=(&\text{session chunks},\\&\text{saved work},\\&\text{chunk loop})\end{aligned}$$

$$\begin{aligned}V_{\mathrm{Fish}}=(&\text{offline completed requests},\\&\text{old code frames + sound tail},\\&\text{no connected graph})\end{aligned}$$

The Fish tuple compares separate paths: its batch component belongs to offline, non-streaming requests, while its retained-input component belongs to streaming. It is not a chronological request sequence.

For Qwen and MiniCPM-o, $k_m$ is execution state whose consumer skips recomputation. For Fish streaming, $k_m$ is retained input: the decoder decodes old code frames again, and `crossfade` fades the old sound tail out as new sound fades in. These inputs smooth the seam; they do not skip the decoder's work.

### Not expanded in this deep dive

Fish's non-streaming path pads rows to the longest code sequence and trims each output. Its default batch cap is 8 with a 2 ms collection wait. Those defaults do not apply to its per-request streaming chunks. The stage forms two completed requests but does not redraw padding, trimming or these defaults.

Fish blends the retained sound tail into the next window with `crossfade`. The stage names `re-decode + crossfade` and explains the fade direction, but does not draw the sample-by-sample blend. MiniCPM-o names its cached components Flow and HiFT; their internal layouts and the rest of the synthesis path are not covered. MiniCPM-o's offline scheduler is also outside this full-duplex comparison.

### Next

Fish's vocoder receives ten codebook rows for each audio frame. The last step follows that input to the question the next chapter answers: which generation loops produce the rows?

Sources: <code>models/minicpm_o/components/<wbr>tts_runtime.py:47-76,92-121,240-260</code>; <code>models/minicpm_o/components/<wbr>token2wav/<wbr>flow.py:408-448,737-800</code>; <code>models/fishaudio_s2_pro/<wbr>streaming_vocoder.py:43-66</code>; `scheduling/audio_vocoder.py:80-114,116-224`; `scheduling/audio_stream.py:187-239,242-333`; <code>models/fishaudio_s2_pro/<wbr>stages.py:522-552</code>.

## Step 9 · Close the playback question, then follow Fish's inputs

**One sentence.** The chapter's public timings do not report chunk stalls, and Fish S2 Pro's vocoder consumes ten codebook entries whose producers the next chapter traces.

### On the stage

- The playback line from Step 1 returns with chunk 1 filled and chunk 2 marked `on time?`. The red line is still the 800 ms deadline. The window GPU times from Step 5 and whole-request QPS from Step 7 cannot show whether each next chunk was ready at this line. Those public results do not report chunk stalls, so the stage says `not reported` instead of inferring smooth playback.
- A `codebook` is a table of sound-building choices. For one audio frame, each of Fish's ten codebooks contributes one selected entry to the vocoder input.
- On desktop, all ten rows start at `waiting`. Rows 1–5 then change to `e1 ready · ?` through `e5 ready · ?`; rows 6–10 follow. Phones show the same records as two rows of five compact cells, changing from `··` to `eᵢ?`. Each `eᵢ` is one selected entry, and the orange `?` keeps its producer unknown because this chapter has not shown the generation loops.
- The counter changes from 0 ready to 5 ready and then 10 inputs. After all ten arrive, the vocoder changes from `waiting` to `10 in`, then `1 frame out`. On desktop, the output counter changes from 0 audio frames to 1, not 10. Phones combine that transition in the vocoder strip, which ends at `1 audio frame`.
- This is a constructed one-frame view. The Fish part does not assign a playback duration or claim that every codebook contains the same number of possible entries. Its 800 ms playback line reuses Step 1's Qwen example, not a Fish timing measurement.

### Formula and symbols

$$E=k\times1$$

| Symbol | Meaning | Source |
|---|---|---|
| $k$ | Codebooks consumed per audio frame | Fish S2 Pro `num_codebooks`, 10 |
| $1$ | One selected entry per codebook for this frame | Code tensor layout |
| $E$ | Codebook entries sent to the vocoder for this frame | Calculated here, 10 |

### The numbers on the stage

$$E=10\times1=10\ \text{entries}$$

The playback recap keeps Step 1's $10\times80=800$ ms chunk duration and red deadline. It adds no new timing result: chunk stalls are not reported in the cited public measurements.

`S2ProVocoderScheduler` sends codebook rows 1–10 to the vocoder. The generation loops and the additional row before them belong to Chapter 11. Their call counts and cache layout are deliberately not covered here, so this step stops at the ten visible vocoder inputs.

### Next

Chapter 11, `11-fish-s2-pro`, opens the Dual-AR generation path behind the ten question marks and follows the resulting codes into the streaming vocoder.

Sources: <code>models/fishaudio_s2_pro/<wbr>streaming_vocoder.py:102-106</code>; <code>models/fishaudio_s2_pro/<wbr>payload_types.py:35-50</code>; Step 1's playback line; public PRs #2909 and #1101 for the measurement boundary.
