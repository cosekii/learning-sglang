## Step 1 · One semantic codebook plus nine residual codebooks

> **In one line:** Slow AR samples raw, the engine derives `c0`, and Fast AR fills nine residual codes before the DAC vocoder makes sound.

### On the stage

- The request route is `preprocessing → tts_engine → vocoder`. The serving question is how the two AR loops reuse KV and deliver sound.
- AR chooses the next item from earlier items. A frame is a short slice of sound. A code is a row number in a learned sound table.
- The pipeline is `text + reference voice → Slow raw → Fast residual → DAC vocoder → sound`.
- The semantic codebook supplies `c0`, the main content. Nine learned residual codebooks supply `c1–c9`, which add detail.
- Phase 1 makes Slow AR's one sampling choice for this frame. Sampling means choosing, not measuring an audio sample.
- Phase 2 resets Fast AR's saved inner work and runs Fast call 0. It adds no code.
- Phase 3 derives `sem_id = c0` from Slow's raw choice. Phase 4 runs Fast calls 1–9 and keeps the full `Slow raw → call 0 → engine c0 → Fast c1–c9` chain visible.
- Blue entries are chosen codes. Faded entries still wait. The bottom card counts the work for 22 generated frames.
- On phones, the same definitions, pipeline, codes and count formulas use a compact layout. One horizontal code row replaces the two loop cards and the vertical code list.

### Formula

$$
N_{\text{frame}} = N_{\text{Slow}} + N_{\text{Fast}}
$$

| Symbol | What it is | Value | Where it comes from |
|---|---|---:|---|
| $N_{\text{frame}}$ | Codebook entries in one frame | 10 | Ch. 10 Step 9 and this step |
| $N_{\text{Slow}}$ | Entries derived from Slow AR's raw sample: `c0` | 1 semantic codebook | This step |
| $N_{\text{Fast}}$ | Entries chosen by Fast AR: `c1–c9` | 9 residual codebooks | This step |

### The numbers on the stage

$$
1 + 9 = 10\ \text{codes in this frame}
$$

The four encoder strides are `2`, `4`, `8`, and `8`. They downsample the audio by `2 × 4 × 8 × 8 = 512`. The quantizer's two strides are `2` and `2`, adding a factor of `2 × 2 = 4`. One codec frame therefore represents `512 × 4 = 2,048` audio samples. Each audio sample is one sound value on the waveform.

The card constructs 22 accepted nonterminal frames. At 2,048 audio samples per frame, they contain `22 × 2,048 = 45,056` audio samples. At 44,100 audio samples per second, that is about `45,056 ÷ 44,100 = 1.022 s` of sound. Each frame has one Slow sampling choice and ten Fast calls: call 0 plus calls 1–9. This example therefore involves 22 Slow choices and `22 × 10 = 220 Fast calls`.

These are operation counts derived from pinned source and constructed accepted frames. They exclude terminal work. No model ran, and no latency was measured.

### Next

The next step creates the same ten-row representation from a reference voice before generation starts.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; `speech/` = `fish/fish_speech/`; other paths start at `sglang_omni/`.

Sources: `fish/config.py:24-67`; `fish/sglang_model.py:418-510`; `fish/payload_types.py:35-50`; `speech/configs/modded_dac_vq.yaml:3,5,22-29,50`; `speech/models/dac/modded_dac.py:885,913`; `scheduling/audio_vocoder.py:218-223`.

## Step 2 · Reference audio becomes ten rows

> **In one line:** The reference DAC turns a voice example into the same ten-row code representation that the vocoder DAC later decodes.

### On the stage

- A reference is a recording of the voice the request should imitate. A waveform shows sound values over time; one audio sample is one sound value.
- This constructed clip has one second at 16,000 audio samples per second.
- Resampling changes it to 44,100 audio samples without changing its one-second duration.
- The reference DAC encodes the recording into a `[10,22]` code matrix for Slow's prompt. The vocoder DAC performs the reverse direction later: generated codes become sound.
- The 22 reference frames and Step 1's 22 generated frames are separate constructed examples. Their equal counts are not a shared-request requirement.
- Padding fills the final partial frame. It changes the tensor length, not the recording's duration.
- Blue cells are codebook entries. Grey boxes still describe audio samples.
- On phones, the same sample rates, reference matrix, padding arithmetic and DAC roles appear in one compact flow.

### Formula

$$
F_{\text{ref}} = \left\lceil \frac{R \times T}{S} \right\rceil,\qquad
P = F_{\text{ref}}S - RT
$$

The ceiling brackets mean “round up”: a partial final codec frame still becomes one padded frame.

| Symbol | What it is | Value | Where it comes from |
|---|---|---:|---|
| $F_{\text{ref}}$ | Reference codec frames | 22 | This formula |
| $R$ | Codec sample rate | 44,100 Hz | Shipped DAC configuration |
| $T$ | Constructed reference duration | 1 s | This teaching example |
| $S$ | Samples per codec frame | 2,048 | DAC hop and quantizer factors |
| $P$ | Samples padded into the last frame | 956 | This formula |

### The numbers on the stage

$$
\left\lceil 44{,}100 \div 2{,}048 \right\rceil = 22\ \text{frames}
$$

$$
22 \times 2{,}048 = 45{,}056
$$

$$
45{,}056 - 44{,}100 = 956\ \text{padding samples}
$$

The matrix shape is `[codebook rows, frames] = [10,22]`. The 16 kHz input is constructed; the resampling rate and frame geometry come from the shipped codec.

### Cache boundary

`ReferenceEncodeService` can reuse matching reference codes across requests. It stores CPU tensors and returns copies. This artifact cache does not store Slow AR or Fast AR KV.

### Next

Step 3 puts these codes beside the target text in the Slow AR prompt.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; other paths start at `sglang_omni/`.

Sources: `fish/stages.py:249-376,425-490`; `scheduling/reference_encoder.py:344-413`; `fish/fish_speech/models/dac/modded_dac.py:885-913,964-988`.

## Step 3 · Slow AR reads the voice prompt and samples raw

> **In one line:** Slow AR reads ordinary text and the reference codes, then samples raw `semantic_token` for the first generated frame.

### On the stage

- Slow AR is the outer loop: it moves through audio frames one at a time.
- Target text becomes ordinary tokens. The 22 reference frames occupy 22 marked positions.
- At each reference position, code 0 supplies the semantic token. One highlighted column shows that all ten codec rows share that same position.
- The stage writes the merge at position $j$: one text embedding plus ten codec embeddings, scaled by $\sqrt{11}$. This makes $1+10=11$ embeddings feed one Slow input, not eleven separate time positions.
- The orange output is Slow AR's newly sampled raw `semantic_token` for the first generated frame. Step 4 derives `c0` from that raw token.
- On phones, the same position, eleven-embedding count and $\sqrt{11}$ formula remain visible above the raw output card.

### Formula

An embedding is the list of numbers the model reads for one token or code. At a marked reference position, the Slow input is

$$
x_j = \frac{e_{\text{text}}(c_{0,j}) + \sum_{r=0}^{9} e_r(c_{r,j})}{\sqrt{11}}
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $x_j$ | Slow AR input at reference frame $j$ | This step |
| $c_{r,j}$ | Codebook row $r$ at reference frame $j$ | Step 2's `[10,22]` matrix |
| $e_{\text{text}}(c_{0,j})$ | Text-token embedding for the semantic token made from code 0 | `tokenizer.py` |
| $e_r(c_{r,j})$ | Codec embedding for row $r$ | `audio_decoder.py` |
| $\sqrt{11}$ | Scale for one text embedding plus ten codec embeddings | `audio_decoder.py:597-612` |

### The numbers on the stage

The reference has $j=1\ldots22$ positions. Each position combines $1+10=11$ embeddings. Ordinary target-text positions do not use this codec sum.

The prompt places the reference transcript and semantic positions in the system block, the target text in the user block and `<|voice|>` in the assistant block. This step simplifies that structure into its two visible inputs.

### Next

Slow AR's raw choice starts one frame. Step 4 runs Fast call 0 to reset inner KV and receive Slow's hidden state, derives `c0`, then runs Fast calls 1–9.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; other paths start at `sglang_omni/`.

Sources: `fish/tokenizer.py:53-73,94-162`; `fish/model_runner.py:288-356`; `fish/fish_speech/models/text2semantic/audio_decoder.py:597-612`.

## Step 4 · Fast AR fills the inner nine residual rows

> **In one line:** Fast AR receives Slow's hidden state, makes nine residual choices, and sends ten code rows to the DAC vocoder.

### On the stage

- Fast AR is the inner loop: it stays inside one audio frame.
- Slow AR first samples the constructed raw `semantic_token = 151,680`.
- A hidden state is the list of numbers Slow computed for this frame. Fast call 0 resets the inner KV and receives that hidden state through `project_in`. It chooses no vocoder code.
- The engine then calculates `sem_id = c0 = 151,680 − 151,678 = 2`. The subtraction uses this checkpoint's semantic-token base; it is not a universal constant.
- The engine stores the raw row for the next Slow input, derived `c0`, and Fast's nine residual rows. The DAC vocoder drops raw and reads only the ten code rows `c0 + c1–c9`.
- Fast calls 1–9 each choose one code from the nine learned residual codebooks.
- Orange marks Slow's raw token. Blue marks the ten rows sent to the DAC vocoder, which turns them into sound.
- On phones, the same raw value, checkpoint-specific subtraction, eleven stored rows and ten-row vocoder chain remain visible.

### Formula

For a nonterminal frame,

$$
raw = B + c_0,\qquad c_0 = raw - B
$$

$$
N_{\text{Fast}} = 1 + 9 = 10
$$

$$
N_{\text{engine}} = 1 + 1 + 9 = 11
$$

$$
N_{\text{DAC}} = 1 + 9 = 10
$$

| Symbol | What it is | Source |
|---|---|---|
| $raw$ | Slow AR's raw `semantic_token` in the semantic vocabulary | Source list below |
| $B$ | Added semantic-vocabulary base, 151,678 in this checkpoint | Source list below |
| $c_0$ | `sem_id`, the semantic DAC code derived from $raw$ | This formula |
| $N_{\text{Fast}}$ | Fast calls for this frame, including call 0 | Fast loop |
| $N_{\text{engine}}$ | Stored rows: one raw token plus ten DAC codes | Source list below |
| $N_{\text{DAC}}$ | Rows sent to the vocoder after dropping $raw$ | Source list below |

### The numbers on the stage

$$
151{,}680 - 151{,}678 = 2 = sem\_id = c_0
$$

The raw value is constructed. The 151,678 base belongs to this checkpoint. One Slow choice creates one derived code 0. Nine Fast choices create codes 1–9. The initial Fast call supplies context but no additional row, so there are ten Fast calls and eleven stored rows. Both the raw `semantic_token` and derived `sem_id` rows are saved.

### Next

Step 5 follows these codes into the next Slow frame and compares what the two loops retain.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; other paths start at `sglang_omni/`.

Sources: `fish/sglang_model.py:294-300,418-510`; `fish/payload_types.py:35-50`; `fish/streaming_vocoder.py:88-106`; `fish/fish_speech/tokenizer.py:19-37`; `fish/request_builders.py:133-137`.

## Step 5 · The two loops keep different state

> **In one line:** After Slow samples, Fast AR clears its inner KV before residual calls, while Slow AR keeps earlier frames.

### On the stage

- Phase 1 returns the previous frame's raw token and all ten DAC codes to the next Slow input and its forward computation. Forward means computing this frame. KV means attention's saved keys and values from Learning SGLang Ch. 3.
- Phase 2 follows one order: Slow samples raw, Fast call 0 resets inner KV and receives Slow's hidden state, the engine derives `c0`, then Fast calls 1–9 run. Fresh inner KV covers positions 0–9 inside this frame only.
- Phase 3 keeps Slow KV across the prompt and earlier accepted frames in this request.
- Phase 4 shows a separate CPU artifact cache. `ReferenceEncodeService` stores encoded reference codes as CPU tensors and returns copies; this is not attention KV.
- Phase 5 defines radix prefix KV as saved attention work shared by matching prompts, and `extra_key` as the fingerprint of all ten reference rows. It constructs references A and B with the same `c0 = 2` but different `c1–c9`. Their different fingerprints lead to no shared prefix. C and D instead share all ten rows and the same prefix, so their cached prefix KV can be reused.
- Phase 6 evicts that shared prefix. Phase 7 recomputes it and leaves the full `CACHED → EVICTED → RECOMPUTED` path visible. A matching key does not promise a cache hit.
- Phones keep the same phase order and state transitions. They show `c0`, the first two residual values and the last residual value with an ellipsis; the desktop and the arithmetic below list all ten rows.

### Formula and the numbers on the stage

$$
x_{f+1}=\frac{e_{\text{text}}(raw_f)+\sum_{r=0}^{9}e_r(c_{r,f})}{\sqrt{11}}
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $x_{f+1}$ | Input embedding for the next Slow position | This feedback construction |
| $f$ | Completed frame index | This step |
| $raw_f$ | Previous frame's saved raw `semantic_token` | Step 4 |
| $c_{r,f}$ | Previous frame's DAC code in row $r$, with `sem_id` in row 0 | Step 4 |
| $e_{\text{text}}$ | Raw semantic-token embedding | Tokenizer and model runner |
| $e_r$ | Codec embedding for row $r$ | `audio_decoder.py` |
| $\sqrt{11}$ | Scale for one text plus ten codec embeddings | Source list below |

One completed frame returns $1+9=10$ DAC codes. The next Slow position combines those ten codec embeddings with the raw semantic token embedding, using the same $1/\sqrt{11}$ rule as Step 3.

The constructed references are A = `[2, 11, 22, 33, 44, 55, 66, 77, 88, 99]` and B = `[2, 12, 23, 34, 45, 56, 67, 78, 89, 100]`. Their first row is `c0`; the remaining rows are `c1–c9`. Only `c0` becomes a prompt token, but `ref_vq_fingerprint` hashes every row's shape and bytes into `extra_key`. Hashing `c0` alone would wrongly treat A and B as the same prefix.

The full order is next Slow input and forward computation → Slow raw sample → Fast call 0 (reset inner KV and receive Slow's hidden state) → engine-derived `c0` → Fast calls 1–9. The fresh Fast KV does not read the previous frame's Fast positions.

### Four reuse domains

| Saved thing | Lifetime and consumer | Owner |
|---|---|---|
| Fast attention KV | Positions 0–9 inside one frame; residual calls read it, then the next Slow sample resets it | Fast AR |
| Slow attention KV | This request's prompt and earlier accepted frames; the next Slow position reads it | SGLang |
| Cross-request radix prefix KV | The same `extra_key` and prefix may share while cached; eviction causes recomputation | SGLang |
| Reference-code artifacts | `ReferenceEncodeKey` selects matching encoded references; callers receive CPU copies | Reference service |

### Background, not drawn

Requests with the same ten reference rows and the same cached prefix can reuse that prefix even when their target suffixes differ. `model_runner.py:324-344` applies `req.prefix_len`. The stage's C/D example holds the target suffix fixed instead of drawing this comparison.

### Next

Step 6 follows the same loop to its three exits: EOS, length exhaustion and abort.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; `decoder/` = `fish/fish_speech/models/text2semantic/`; other paths start at `sglang_omni/`.

Sources: `fish/model_runner.py:62-100,148-191,324-344`; `fish/sglang_model.py:365-382,484-488`; `fish/request_builders.py:65-78,160-168`; `scheduling/reference_encoder.py:344-413`; `decoder/audio_decoder.py:597-612`; `decoder/audio_decoder.py:394-411`; `decoder/audio_decoder.py:505-526`; `decoder/audio_decoder.py:547-595`.

## Step 6 · Three ways to stop

> **In one line:** EOS and length can return accepted frames, while abort suppresses output that is still pending.

### On the stage

- The budget card defines `M` as the generation-token cap, `P` as the prompt-token count, and 4,096 as the total context capacity in tokens. The `−1` keeps one token spare. It gives `request default = 1,024`, `implementation max = 2,048`, and `context room = max(4,096−1−P,1)`, then substitutes the constructed `P = 1,000` to get `M = 1,024`. The cap is not an accepted-frame count.
- These are three independent runs of the same input R, with distinct request ids. R_EOS, R_LENGTH and R_ABORT are mutually exclusive branches, not sequential events in one request.
- In R_EOS, Slow returns `<|im_end|>`. The unified decode still performs Fast's codebook loop before the collector sees that terminal token. The collector drops this terminal frame and appends only earlier nonterminal frames.
- Every branch shows the shared `Slow → Fast → collector` spine. R_LENGTH stops at M and keeps earlier accepted frames with `finish_reason="length"`.
- R_ABORT records the id and clears stream state in `abort_state`, then `cleanup_aborted_request` returns after its optional callback. This local path has no ACK or `task.cancel`. Pending output is withheld, while already delivered chunks cannot be recalled.
- The final card defines accepted: frames the collector appends to the result. Slow and Fast can compute a terminal frame that never becomes accepted output.
- It also constructs a coincidence: abort is already recorded when EOS and the cap are also present. The abort filter skips pending handling and emission. The chapter does not claim a final-status priority for EOS versus length.
- Phones show one current branch and then a final recap of all three, keeping the same budget, cleanup endpoint and coincidence matrix within the phone reading budget.

### Stop side-effect matrix

| Constructed triggers | First applicable mechanism | Side effects |
|---|---|---|
| Abort already recorded, with EOS and cap also present | Abort filter before pending handling and emission | Pending work is skipped; `abort_state` clears state, then cleanup returns. No final-status priority is claimed |
| EOS and cap, without abort | Collector's EOS check for work that reaches it | Fast already ran; the terminal frame is not appended, earlier accepted frames remain, and final status is not asserted here |
| Cap only | Scheduler's generation budget | Generation stops at M; earlier accepted frames have `finish_reason="length"` |

### Formula

$$
M = \min(M_{\text{request}},2048,\max(4096-1-P,1))
$$

| Symbol | What it is | Value in the example | Where it comes from |
|---|---|---:|---|
| $M$ | Effective generation budget | 1,024 tokens | This formula |
| $M_{\text{request}}$ | Request's maximum | 1,024, the default | `payload_types.py:39` |
| $P$ | Prompt token count | 1,000, constructed | This teaching example |
| $4096-1-P$ | Context room after reserving one token | 3,095 | Engine budget rule |

### The numbers on the stage

$$
4096 - 1 - 1000 = 3095
$$

$$
M = \min(1024,2048,3095) = 1024\ \text{tokens}
$$

The 1,000-token prompt is constructed. The three limits and the default request cap come from source. The cap bounds generation work; it does not promise 1,024 accepted audio frames. Accepted means the collector appended a nonterminal frame to the result.

An immediate EOS produces zero accepted frames. Result adaptation raises “generated no audio codec tokens” rather than returning empty audio. Abort does not recall chunks already delivered.

### Boundary calculations · not drawn

These are constructed formula checks, not additional requests on the stage. With `P=0`, the room is `max(4,096−1−0,1)=4,095`, so `M=min(1,024,2,048,4,095)=1,024`. With `P=4,095`, the raw room is zero and `max(0,1)=1`, so `M=1`. With `P=5,000`, the raw room is `−905`, and the same floor gives `M=1`.

### Next

Step 7 follows accepted frames into the streaming vocoder's overlapping windows.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; other paths start at `sglang_omni/`.

Sources: `fish/model_runner.py:48-76`; `fish/sglang_model.py:418-510`; `fish/request_builders.py:148-167,192-202,233-248`; `fish/engine_builder.py:87-100`; `fish/payload_types.py:35-50`; `scheduling/streaming_simple_scheduler.py:161-183,200-207,290-299`; `tests/unit_test/fishaudio_s2_pro/test_tts.py:486-531,616-673`.

## Step 7 · Streaming windows overlap

> **In one line:** The streaming vocoder re-reads old frames and holds a short sound tail to join each new window.

### On the stage

- A new constructed request, independent of Step 6's three branches, has 90 accepted frames. W0 reads 40 new frames, W1 reads 20 old plus 45 new, and W2 reads 20 old plus five new.
- W0 delivers `(40F−512)` new samples and holds 512 for the next window.
- W1 removes the reread overlap before delivery. Crossfade fades the old pending 512-sample tail out as a refreshed 512 samples from the overlap fade in. It delivers `512 crossfade + (45F−512) new = 45F` and holds a fresh 512-sample tail. The other reread sound is discarded.
- W2 performs the same crossfade, delivers `512 crossfade + 5F new`, and releases the tail instead of holding another.
- A 512-sample tail is crossfade input held by a nonfinal window. It is not a fixed playback delay.
- Both layouts define $F$ as the 2,048 audio samples in one codec frame and identify the 20 old frames as reread context before the delivery equations. Phones show the current window, then recap all three with their delivery formulas and tail transitions.

### Formula and the numbers on the stage

| Window | Decode input | Actual delivery | Tail and crossfade |
|---|---|---|---|
| W0 | 40 new | $(40F-512)$ new | No old tail; hold 512 |
| W1 | $20+45=65$ | $512$ crossfade $+(45F-512)$ new $=45F$ | Old tail + refreshed 512; hold new 512 |
| W2 | $20+5=25$ | $512$ crossfade $+5F$ new | Old tail + refreshed 512; release |

$$
40 + 65 + 25 = 130\ \text{input frames}
$$

$$
20 + 20 = 40\ \text{old frames decoded again}
$$

$$
(40F-512)+45F+(5F+512)=90F
$$

| Symbol | What it is | Value in this example | Where it comes from |
|---|---|---:|---|
| $F$ | Audio samples represented by one codec frame | 2,048 | Step 2's shipped DAC geometry |
| $N_{\text{in}}$ | Frames read by one window | 40, 65, 25 | Constructed 90-frame stream and shipped window rules |
| $N_{\text{new}}$ | New frames arriving in that window | 40, 45, 5 | Constructed arrivals under the 45-new maximum |
| $N_{\text{out}}$ | Samples emitted by that window | $40F-512$, $45F$, $5F+512$ | Emission and crossfade rules |
| $512$ | Sound-tail samples held for the next window | 512 | Shipped streaming-window default |

The 40 extra input frames are repeated work, not extra output. `decode_stream_window` removes the overlap from `delta_audio`. `apply_stream_crossfade` blends the pending tail with the refreshed final 512 samples of that overlap, then discards the other reread sound. Each held 512-sample tail represents 512 ÷ 44,100 ≈ 11.6 ms of sound used for crossfade, not a fixed playback delay.

Smaller later windows can deliver each new piece earlier, but they reread the 20-frame context more often. This is a mechanism trade-off, not a measured Fish latency result.

### Next

Step 8 compares these per-request streaming windows with the non-streaming batch path for completed requests.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; other paths start at `sglang_omni/`.

Sources: `scheduling/audio_stream.py:65-148,151-239,242-333`; `scheduling/audio_vocoder.py:116-182`; `fish/request_builders.py:276-298`.

## Step 8 · Batch completed requests, then trim

> **In one line:** The non-streaming vocoder pads completed requests into one call and restores each output length afterward.

### On the stage

- Requests A and B have already finished the same Dual-AR loops from Steps 3–5.
- The recap follows one frame through `raw + c0 + c1–c9`. Slow supplies raw, the engine derives c0, and Fast calls 1–9 supply the residual rows. Call 0 supplies context but no code, giving ten Fast calls and eleven stored rows. Slow KV stays across frames, Fast KV resets after each Slow sample, and dropping raw leaves ten rows for the vocoder.
- A has 90 frames and B has 40. The engine result includes eleven rows; the vocoder reads ten after dropping the raw Slow token.
- Blue bars are real code frames. Grey bars are 50 padding frames added to B.
- Before the padded shape appears, the stage writes `11 stored rows − raw = 10 vocoder rows` and `[batch, code rows, frames]`. Thus `[2,10,90]` means two requests, ten vocoder code rows and 90 padded frames.
- One `[2,10,90]` vocoder call returns two outputs. Trimming removes B's padding, so each request receives its own waveform.
- The factory collects at most eight completed requests and waits up to 2 ms for additional requests. Streaming windows remain per request.
- The closing card previews the streaming message order: `W0 audio → W1 audio → W2 audio → result`. It asks which messages leave and in what order.
- On phones, A and B, raw removal, the three axes, padding, trimming, the same-frame recap and the streaming-window handoff use the same values in compact lines.

### Formula and the numbers on the stage

$$
[2,10,90] = [\text{batch},\text{vocoder code rows},\text{frames}]
$$

$$
T_{\text{batch}} = \max(T_A,T_B) = \max(90,40) = 90
$$

$$
T_{\text{pad},B}=90-40=50\ \text{frames}
$$

$$
A:\ 90 \times 2{,}048 = 184{,}320\ \text{samples}
$$

$$
B:\ 40 \times 2{,}048 = 81{,}920\ \text{samples}
$$

$$
184{,}320 \div 44{,}100 \approx 4.18\ \text{s}
$$

$$
81{,}920 \div 44{,}100 \approx 1.86\ \text{s}
$$

| Symbol | What it is | Where it comes from |
|---|---|---|
| $T_A,T_B$ | Completed frame counts for A and B | Constructed teaching requests |
| $T_{\text{batch}}$ | Shared padded time length | Longest request in this batch |
| $T_{\text{pad},B}$ | Padding removed from B after the call | $T_{\text{batch}}-T_B$ |

The two frame counts are constructed. The batch limit and collection wait are shipped defaults. This arithmetic describes shapes, not latency.

### Next

Step 9 returns to Step 7's streaming request R and follows its three audio chunks into the outbox before the final result.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; other paths start at `sglang_omni/`.

Sources: `scheduling/audio_vocoder.py:194-224`; `scheduling/streaming_simple_scheduler.py:311-390,434-480`; `fish/stages.py:522-552`.

## Step 9 · Audio chunks leave before the final result

> **In one line:** A streaming request emits each window's audio first, then emits modality and sample rate, with usage and finish reason when present.

### On the stage

- This step returns to Step 7's constructed request R. It has 90 accepted frames in the same W0, W1 and W2 windows. R is one request, not three.
- The outbox is the queue for messages leaving the scheduler. A result is a final note about the request. Modality is the output kind, which is audio here. Usage means token and time counters. A question mark marks an optional field: it appears only when present.
- `type="stream"` marks one outgoing audio piece. W0 emits `40F−512` samples, W1 emits `45F` samples, and W2 emits `5F+512` samples. These are the delivery formulas from Step 7.
- The outbox preserves this order: W0 audio, W1 audio, W2 audio, then `type="result"`. The final result always carries `modality` and `sample_rate`. It adds `usage` and `finish_reason` only when those values are present.
- Phase 0 has no outgoing message. Phases 1–3 add one audio message each. Phase 4 adds the final result and keeps the complete order visible.
- The closing card introduces `D = delivered` and `H = heard`. It asks where audio can still wait before the player hears it.
- On phones, one current message card changes while a final recap preserves all three audio messages and the final result.

### Formula and the numbers on the stage

$$
M_1 = \operatorname{stream}(40F-512)
$$

$$
M_2 = \operatorname{stream}(45F)
$$

$$
M_3 = \operatorname{stream}(5F+512)
$$

$$
M_1 \prec M_2 \prec M_3 \prec R_{\text{final}}
$$

Here $\prec$ means “appears earlier in the outbox.” $F$ is 2,048 audio samples from Step 2. $M_1$, $M_2$ and $M_3$ are the three audio messages. $R_{\text{final}}$ is the final result for this same request R.

The stage shows $3+1=4$ outgoing messages: three audio chunks followed by one final result. The result is not a fourth audio chunk. Its mandatory fields are `modality` and `sample_rate`; `usage` and `finish_reason` are optional and are not asserted for constructed R.

`on_stream_done` flushes the remaining audio before appending the final result. If no audio ever streamed, a separate fallback vocodes the completed payload instead; that fallback is not this example.

### Next

Step 10 starts the same new constructed 2.5-second reply used by Chapter 12 Step 1. It compares delivered and heard positions to separate audio still queued by the server from audio already delivered to the client.

Source shorthand: `fish/` = `sglang_omni/models/fishaudio_s2_pro/`; other paths start at `sglang_omni/`.

Sources: `scheduling/audio_vocoder.py:80-182`; `scheduling/streaming_simple_scheduler.py:618-695`; `scheduling/pipeline_state.py:403-429`; `fish/streaming_vocoder.py:71-86`.

## Step 10 · Delivered is not heard

> **In one line:** One constructed reply has 500 ms still in the server queue and another 800 ms delivered but unplayed in the client.

### On the stage

- This is the same new constructed 2.5-second reply used by Chapter 12 Step 1. It is independent of R's 4.18 seconds.
- `G = 2.5 s` is generated audio, `D = 2.0 s` is audio delivered to the client connection, and `H = 1.2 s` is audio the player reports as heard.
- All three bars use one time scale. Blue bars mark generated, delivered and heard audio. Orange marks `G − D = 500 ms` still in the server queue. Red marks `D − H = 800 ms` delivered but not played in the client.
- Phase 0 shows G, phase 1 adds D, and phase 2 adds H. Phase 3 adds both gaps and their formulas. Phase 4 asks what the server can still drop and what already left its queues. A neutral focus outline marks the current mechanism; it does not reuse the red client-unplayed meaning.
- On phones, the same three positions, one scale, colored gaps and formulas stay in a compact timeline. The label says this reply is new and independent of Step 9's R.

### Formula

$$
Q = G - D,\qquad U = D - H
$$

| Symbol | Meaning | Value | Where it comes from |
|---|---|---:|---|
| $Q$ | Generated audio still in the server queue | 500 ms | This formula |
| $G$ | Audio the model generated | 2,500 ms | Constructed example |
| $D$ | Audio handed to the client connection | 2,000 ms | Constructed example |
| $U$ | Delivered audio not yet played | 800 ms | This formula |
| $H$ | Audio the client reports as played | 1,200 ms | Constructed example |

### The numbers on the stage

$$
2{,}500 - 2{,}000 = 500\ \text{ms}
$$

$$
2{,}000 - 1{,}200 = 800\ \text{ms}
$$

The orange 500 ms remains inside the server queue. The red 800 ms has already left that queue and waits in the client. Delivery records the handoff to the client connection; it does not prove acoustic playback.

### Next

Chapter 12 Step 1 uses this same constructed reply and these exact positions. It begins the interruption decision: which queued work can the server drop, and which delivered audio cannot be recalled?

Sources: `sglang_omni/pipeline/session_delivery.py:65-75,106-148`; `sglang_omni/pipeline/session_graph.py:212-232`.
