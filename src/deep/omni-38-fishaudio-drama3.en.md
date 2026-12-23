## Step 1 · Less weight memory, three stages

> **In one line:** Int4 reduces the documented engine weights by 16.2 GB, and a request then crosses three stages to become sound.

### On the stage

- Two bars use the same 40 GB scale. The FP8 checkpoint's engine weights occupy 37.0 GB; the int4 checkpoint's occupy 20.8 GB. **Engine weights** are the saved numbers the engine reads to compute. The int4 saving appears as $37.0-20.8=16.2$ GB and $16.2\div37.0\approx43.8\%$.
- The saving is a weight-size comparison, not a promise that either checkpoint fits a chosen card. KV cache, preprocessing and the vocoder also need memory. The int4 checkpoint keeps several components in bf16, so 4 bits does not describe every weight.
- The route starts at `/v1/audio/speech`. A **stage** is one named unit in the serving pipeline. The three reveals add `preprocessing`, `tts_engine` and `vocoder` in order. Their labels say what each produces: prepared inputs, new audio frames, then sound. The default config initially places all three on GPU 0.
- The last reveal keeps the two bars, the saving and the complete route, then asks which speaker tag the server accepts.

### Formula

$$S=W_{\mathrm{FP8}}-W_{\mathrm{int4}},\qquad p=\frac{S}{W_{\mathrm{FP8}}}\times100\%$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $W_{\mathrm{FP8}}$ | Engine-weight size in the default checkpoint | 37.0 GB | Public model table |
| $W_{\mathrm{int4}}$ | Engine-weight size in the int4 checkpoint | 20.8 GB | Public model table |
| $S$ | Weight-size reduction | 16.2 GB | Subtraction |
| $p$ | Reduction as a share of the FP8 size | About 43.8% | Division |

### The numbers on the stage

| Computation | Result |
|---|---|
| $S=37.0-20.8$ | $16.2$ GB |
| $p=16.2\div37.0\times100\%$ | $43.8\%$ rounded to one decimal |

### Precision and fit boundary

The default uses FP8 MoE experts and bf16 elsewhere. Int4 quantizes the routed experts and listed attention projections; the shared expert, router, other listed projections, output head and codebook-MTP audio decoder remain in bf16. GPTQ-Marlin requires compute capability 8.0 or newer. This step does not calculate total GPU memory or choose a deployment.

### Next

Step 2 checks speaker tags before reference encoding and distinguishes the cookbook's tag list from the pinned server's accepted set.

Weight sizes and stage route: `docs/cookbook/fishaudio_drama3.md:35-45,69-92`; `docs/cookbook/fishaudio_drama3/reference.md:54-56`; `sglang_omni/models/fishaudio_drama3/config.py:139-204`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 2 · Only speaker 0 passes

> **In one line:** The pinned server accepts speaker 0 and rejects speaker 1 before it encodes a reference.

### On the stage

- The top card separates two sources. The cookbook lists sixteen tag spellings, from `<|speaker:0|>` through `<|speaker:15|>`. The pinned speech preprocessor accepts only speaker 0. This is a version boundary, not sixteen working speakers in this server.
- Request A uses the public accepted input `<|speaker:0|> Hello`. It reaches the prompt builder and can continue toward `tts_engine`. An untagged `Hello` also receives speaker 0, although that alternative is not drawn.
- Request B changes only the tag to `<|speaker:1|> Hello`. The preprocessor collects this nonzero ID and raises a bad-request error before constructing `ReferencePart` or calling reference audio encoding. The serving layer maps the request error to **HTTP 400**, which means the caller's request is rejected.
- The two cards appear in sequence so the accepted path and rejected path never share one successful run. The final frame retains both outcomes and asks how much room a reference clip occupies.

### Formula

$$A(s)=\begin{cases}\text{continue to prompt construction}, & s=0,\\\text{HTTP 400 before reference encoding}, & s\neq0.\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $s$ | Speaker ID parsed from the input or a reference transcript | 0 for A, 1 for B | Public request examples |
| $A(s)$ | Preprocessing outcome | Accept A, reject B | Pinned `Drama3SpeechPreprocessor` |

### The numbers on the stage

| Request | Tag | Reference encoding | Result |
|---|---|---|---|
| A | 0 | May proceed after validation | Prompt construction continues |
| B | 1 | Does not start | HTTP 400; no prompt rows |

### Source background · not drawn

Malformed spellings, including a leading zero or an ID above 15, fail the prompt builder's separate tag validation. The public multi-reference prompt builder can preserve nonzero tags, but the speech preprocessor rejects them first. This chapter follows the public `/v1/audio/speech` path, not a direct call to the lower-level builder.

### Next

Step 3 turns reference seconds into approximate prompt rows and compares the per-reference and whole-prompt limits.

Cookbook tag list: `docs/cookbook/fishaudio_drama3.md:9`. Gate and call order: `sglang_omni/models/fishaudio_drama3/speech_request.py:213-267`. Public accepted and rejected examples: `tests/unit_test/fishaudio_drama3/test_speech_request.py:145-156,338-372`. Lower-level tag validation: `sglang_omni/models/fishaudio_drama3/prompt.py:26-80,97-103`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 3 · Reference seconds become prompt rows

> **In one line:** Reference audio adds about 21.5 rows per second, and each clip and the whole prompt have separate limits.

### On the stage

- A **reference clip** is an example voice given to the model. A **codec frame** groups 2,048 audio samples. At 44,100 samples per second, the documented rate is about 21.5 codec frames, and therefore about 21.5 audio rows, per second.
- The constructed clip lasts two seconds. Its approximate audio contribution is $2\times21.5\approx43$ rows. Those rows join the prompt-template, input-text and reference-transcript rows. The approximation does not promise an exact encoded frame count.
- The whole prompt has a separate cap of 8,192 rows. After setting aside the approximate 43 audio rows, 8,149 rows remain for all other prompt content. The generation budget belongs to Step 5, not this 8,192-row prompt cap.
- A second constructed clip lasts 61 seconds. The per-reference default limit is 60 seconds, so this clip fails before encoding with HTTP 400. The 60-second rule applies separately to every reference; it is not a total across clips.
- The final frame retains the rate, the two-second calculation, the whole-prompt cap and the rejection, then asks what one audio row contains.

### Formula

$$R\approx21.5T,\qquad P_{\mathrm{text}}+P_{\mathrm{template}}+P_{\mathrm{transcript}}+R\leq8192,\qquad T\leq60$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $T$ | Duration of one reference clip | 2 s accepted example, 61 s rejected example | Constructed inputs |
| $R$ | Approximate audio rows contributed by that clip | About 43 for 2 s | Documented rate |
| $P_{\mathrm{text}},P_{\mathrm{template}},P_{\mathrm{transcript}}$ | Input, template and transcript rows | Not individually drawn | Prompt builder structure |
| $8192$ | Whole-prompt row cap | 8,192 | `DEFAULT_MAX_PROMPT_ROWS` |
| $60$ | Per-reference duration cap | 60 s | `max_reference_audio_seconds` |

### The numbers on the stage

| Computation | Result |
|---|---|
| $44,100\div2,048$ | About 21.5 frames per second |
| $2\times21.5$ | About 43 audio rows |
| $8,192-43$ | 8,149 other prompt rows |
| $61>60$ | Reject before encoding with HTTP 400 |

### Source background · not drawn

The reference guide gives the exact codec setup as 44.1 kHz audio divided into frames of 2,048 samples. Public tests check that one extra prompt row is rejected and that a 1.2-second clip fails a test-specific one-second limit. This chapter does not run those tests or measure the two-second clip.

### Next

Step 4 uses a tiny two-codebook example to show the fields inside text and audio rows.

Rate and limits: `docs/cookbook/fishaudio_drama3/reference.md:15-46`; `sglang_omni/models/fishaudio_drama3/config.py:20-28,54-57,72-75`. Prompt-cap check: `sglang_omni/models/fishaudio_drama3/speech_request.py:258-274`; `tests/unit_test/fishaudio_drama3/test_speech_request.py:452-477,617-638`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 4 · Text and audio share one row width

> **In one line:** Text rows use zero in the codebook columns, while audio rows carry all codebooks and a semantic main token.

### On the stage

- This is a constructed example with two codebooks. A **codebook** is a numbered list of sound codes. Every row has one `main` column plus `c0` and `c1`, so its width is three.
- The text-token IDs are 7 and 8. They produce rows T1 `[7,0,0]` and T2 `[8,0,0]`. The zeroes only pad the two codebook columns; they are not two sound codes supplied by the caller.
- The reference code grid has two frames: c0 contains 11 and 12, and c1 contains 21 and 22. The constructed `semantic_begin` is 100. For an audio frame, `main = semantic_begin + c0`. A1 is therefore `[100+11,11,12]=[111,11,21]`, and A2 is `[100+12,12,22]=[112,12,22]`.
- The reveals add both text rows, then each audio row. The final frame retains all four rows and sends the four-by-three block to `tts_engine`. These IDs are toy values chosen for arithmetic, not output from the real tokenizer or model.

### Formula

$$w=1+K,\qquad \mathrm{main}_{\mathrm{audio}}=B+c_0$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $K$ | Number of codebooks | 2 | Constructed input |
| $w$ | Columns per prompt row | 3 | $1+K$ |
| $B$ | Constructed `semantic_begin` offset | 100 | Constructed input |
| $c_0,c_1$ | Codes in the two codebooks | `[11,12]`, `[21,22]` | Constructed reference grid |
| $\mathrm{main}_{\mathrm{audio}}$ | Main token in an audio row | 111 or 112 | $B+c_0$ |

### The numbers on the stage

| Row | Derivation | Final row |
|---|---|---|
| T1 | Text ID 7, then two zero pads | `[7,0,0]` |
| T2 | Text ID 8, then two zero pads | `[8,0,0]` |
| A1 | `[100+11,11,12]` | `[111,11,21]` |
| A2 | `[100+12,12,22]` | `[112,12,22]` |

### Source background · not drawn

The implementation tokenizes each literal separately, creates zero-filled text rows and transposes `[semantic_begin + c0, all codebooks]` into audio rows. The public test uses ten codebooks and checks CPU int64 output with the same layout. This slide deliberately uses two codebooks so every value fits on one stage.

### Next

Step 5 applies both the remaining-context rule and the 2,048-frame generation cap before new frames join these prompt rows.

Layout transformation: `sglang_omni/models/fishaudio_drama3/prompt.py:151-177`. Public layout test: `tests/unit_test/fishaudio_drama3/test_prompt.py:223-243`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 5 · Two limits for new audio frames

> **In one line:** The engine fits new frames inside the remaining context and its 2,048-frame cap, while an explicit request may ask for less.

### On the stage

- A **new audio frame** is one new row after the prompt. The context length is 16,384 rows, and the default generation cap is 2,048 new frames. These limits differ from Step 3's 8,192-row prompt cap.
- Row A leaves the request unset with 100 prompt rows. The remaining context is $16,384-100=16,284$, so the engine chooses $\min(2,048,16,284)=2,048$.
- Row B uses the same prompt but explicitly requests 50 frames. Fifty fits both limits, so the smaller explicit request wins.
- Row C requests 3,000 frames. The remaining 16,284 rows are enough, but 3,000 exceeds the 2,048 generation cap, so the engine rejects the request with HTTP 400.
- Row D uses 16,000 prompt rows and leaves the request unset. Only 384 context rows remain, so the engine chooses $\min(2,048,384)=384$.
- Each card changes from its inputs to its remaining context and result. The final frame retains all four evaluations and asks when completed early frames may reach the vocoder.

### Formula

$$L=C-P,\qquad N=\begin{cases}\min(2048,L), & R=\mathrm{None},\\R, & R\leq\min(2048,L),\\\text{HTTP 400}, & \text{otherwise}.\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $C$ | Total context length | 16,384 rows | `DEFAULT_CONTEXT_LENGTH` |
| $P$ | Prompt rows already used | 100 or 16,000 | Constructed inputs |
| $L$ | Remaining context rows | 16,284 or 384 | $C-P$ |
| $R$ | Requested `max_new_tokens` | Unset, 50 or 3,000 | Constructed inputs |
| $N$ | Allowed new frames or rejection | 2,048, 50, 384, HTTP 400 | Both limits |

### The numbers on the stage

| Row | Remaining context | Request check | Result |
|---|---:|---|---|
| A | $16,384-100=16,284$ | Unset: $\min(2,048,16,284)$ | 2,048 |
| B | $16,384-100=16,284$ | $50\leq2,048$ and $50\leq16,284$ | 50 |
| C | $16,384-100=16,284$ | $3,000>2,048$ | HTTP 400 |
| D | $16,384-16,000=384$ | Unset: $\min(2,048,384)$ | 384 |

### Source background · not drawn

The implementation also rejects a request with fewer than two prompt rows, a prompt above `max_prompt_rows`, no remaining context, a nonpositive request or invalid sampling fields. Those branches are not part of this comparison. Public tests use a smaller context and cap to check admission; this slide constructs its own values and runs no generation.

### Next

Step 6 follows those allowed frames into four individual deliveries, then the default 10, 12, 32 and 64-frame streaming windows.

Defaults: `sglang_omni/models/fishaudio_drama3/config.py:20-25,72-75`. Remaining-context and explicit-request validation: `sglang_omni/models/fishaudio_drama3/request_builders.py:118-221`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 6 · First frames separately, later complete windows

> **In one line:** The streamer delivers frames 1–4 separately, then holds partial windows until 10, 12, 32 or 64 new frames are complete.

### On the stage

- This is a **constructed stream-count example**, not generated model output. A stream delivery carries new audio frames to the vocoder's input. It does not say when the vocoder decodes those frames or returns sound.
- The public defaults are a first stride of 4, follow-up strides of 10, 12 and 32, then 64 for every later window. `Drama3FrameStreamer` has a special branch for the first four sampled frames: counts 1, 2, 3 and 4 each produce a one-frame delivery. The four blue `frame → vocoder` records appear one at a time.
- Above four frames, the complete-window helper takes over. At 10 generated frames, only the first 4 have streamed, so 6 wait. At 14, frames 5–14 form the next 10-frame delivery. At 22, only 14 have streamed, so 8 wait. At 26, frames 15–26 form a 12-frame delivery.
- The last two rows complete frames 27–58 as 32 frames and frames 59–122 as 64 frames. The final phase keeps all five rows and the earlier 6- and 8-frame waits, then closes the chapter. Blue marks the record that changes in each phase; reduced motion keeps the complete final state, including both waits.

### Formula

$$C(G)=\max\{e\in\{0,4,14,26,58,122,186,\ldots\}:e\leq G\}$$
$$E(G)=\begin{cases}0, & G=0,\\G, & 1\leq G\leq4,\\C(G), & G>4.\end{cases}$$
$$D=\max(0,E(G)-S),\qquad W=G-E(G)$$

**Boundary · not drawn:** with zero sampled frames, $S=0$, so $E(0)=D=W=0$ and the streamer sends no message.

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $G$ | Sampled frames available to the streamer | 1, 2, 3, 4, 10, 14, 22, 26, 58, 122 | Constructed counts |
| $C(G)$ | Largest complete-window end not beyond $G$; zero keeps the set nonempty | 4 at $G=10$; 14 at $G=22$ | `frames_in_complete_windows` |
| $E(G)$ | Frame end eligible for stream delivery | $G$ through 4; complete ends afterward | `Drama3FrameStreamer` |
| $S$ | Frames already streamed before this event | 0, 1, 2, 3, 4, 14, 26 or 58 as the rows advance | `streamed_frame_count` |
| $D$ | New frames delivered by this event | Four separate 1s, then 0, 10, 0, 12, 32, 64 | $E(G)-S$, with no output at zero |
| $W$ | Generated frames still waiting | 6 at $G=10$; 8 at $G=22$ | $G-E(G)$ |

### The numbers on the stage

| $G$ | $E(G)$ | $W$ | New delivery |
|---:|---:|---:|---|
| 1 | 1 | 0 | Frame 1 |
| 2 | 2 | 0 | Frame 2 |
| 3 | 3 | 0 | Frame 3 |
| 4 | 4 | 0 | Frame 4 |
| 10 | 4 | 6 | None |
| 14 | 14 | 0 | Frames 5–14, 10 frames |
| 22 | 14 | 8 | None |
| 26 | 26 | 0 | Frames 15–26, 12 frames |
| 58 | 58 | 0 | Frames 27–58, 32 frames |
| 122 | 122 | 0 | Frames 59–122, 64 frames |

After 122, the same helper adds 64-frame windows: 186, 250, and so on. At 185 it still permits only 122; at 186 it permits 186.

### Implementation boundary · not drawn

These rules run only for a request with `stream=true`. A non-streaming request waits for its final payload. An **EOS row** is the model's end-of-speech marker; when it is the latest row, this streamer emits no further message. Those branches, final payload delivery, vocoder decode batching, overlap, crossfade and final flushing are not expanded here. The stage follows messages to the vocoder, not decoded audio timing.

The public integration test walks 200 frames through the streamer and vocoder, then checks complete decoded ends and streamed counts. It was read but not run; the constructed states above come directly from the pinned branches and helper.

### Next

This is the last planned step of the Drama 3 chapter and part. `src/omni/chapters.ts` has no following chapter. The closing line preserves the first-four exception and the later complete-window rule without adding a new question.

Defaults: `sglang_omni/models/fishaudio_drama3/config.py:26-28,99-105`. First-four branch and delivery: `sglang_omni/models/fishaudio_drama3/request_builders.py:281-341`. Complete ends: `sglang_omni/models/fishaudio_drama3/stream_windows.py:99-115`. Public integration test, read not run: `tests/unit_test/fishaudio_drama3/test_vocoder.py:1384-1432`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.
