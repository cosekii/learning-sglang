## Step 1 · Duration sets the output-token budget

> **In one line:** With no explicit request cap, the stock default reserves 3,600 output tokens for this 360-second recording and 512 for six seconds.

### On the stage

- A **budget** is the maximum number of output tokens the model may write. An output token can carry a word piece, a timestamp, a speaker label or another generated marker. The budget is not a target and does not measure audio duration.
- The constructed request contains 360 seconds of audio and omits `max_new_tokens`. The route map names the five objects later steps open: audio, continuous vectors, prefill, decode and the response.
- The orange card evaluates the stock duration-scaled default: `max(512,360×10)=3600`. The green comparison uses the same rule for six seconds: `max(512,6×10)=512`. Thus the long recording's cap is about seven times the short one's, because dense meetings need more words and markup.
- Blue marks the request route; orange marks the active budget calculation; green marks the comparison. Phones keep the same route, formulas and comparison in narrower cards.

### Formula

$$B=\max(\min(D,512),\lceil s\times10\rceil)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $B$ | Default output-token budget | 3,600 for the recording | `request_builder` |
| $D$ | Model's configured default cap | At least 512 in this stock rule | Model configuration |
| $s$ | Input audio duration in seconds | 360, compared with 6 | Constructed recordings |
| $10$ | Default output-token headroom per audio second | 10 tokens/s | `DEFAULT_MAX_NEW_TOKENS_PER_AUDIO_SECOND` |
| $512$ | Minimum positive-duration default | 512 tokens | `DEFAULT_MIN_MAX_NEW_TOKENS` |

### The numbers on the stage

| Case | Substitution | Default budget |
|---|---|---:|
| Constructed recording | $\max(512,\lceil360\times10\rceil)$ | 3,600 tokens |
| Six-second comparison | $\max(512,\lceil6\times10\rceil)$ | 512 tokens |
| Ratio | $3600\div512\approx7.03$ | About $7\times$ |

### Worked numbers behind the stage

The public tests establish a zero-duration fallback of $\min(D,128)$, the positive-duration boundary between 51.2 seconds and 52 seconds, and precedence rules outside this slide. An explicit request `max_new_tokens` wins. An operator-pinned fixed stage value disables duration scaling for requests that omit the field. The scheduler separately clamps the result to remaining model context; that context calculation is not drawn here.

### Next

Step 2 opens the audio side of the route. Twelve 30-second windows become 4,500 continuous embeddings for the decoder prompt.

Sources: `sglang_omni/models/moss_transcribe_diarize/request_builders.py:53-74,585-632`; `sglang_omni/models/moss_transcribe_diarize/engine_builder.py:370-383`; `tests/unit_test/moss_transcribe_diarize/test_request_builders.py:452-521,550-590`; `docs/cookbook/moss_transcribe_diarize.md:247-268`. Pinned to `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`.

## Step 2 · Twelve windows become 4,500 continuous vectors

> **In one line:** Each 30-second window contributes 375 continuous decoder embeddings, so twelve windows contribute 4,500.

### On the stage

- A **continuous vector** is a row of 1,024 floating-point values the decoder reads. It is not an integer token ID and not a quantized codec code.
- The recording has `360×16000=5,760,000` samples. The window strip divides it into twelve 30-second pieces, each containing 480,000 samples. A **window** is one such piece, not a model output chunk.
- One window's feature-position calculation is `floor((480000−1)÷1280)+1=375`, with `1280=160×2×4`. The total card then evaluates `12×375=4500` and names the result `E_audio[4500,1024]`.
- The last panel keeps two representations separate. Integer IDs reserve audio positions with `P=audio_item.pad_value`. The multimodal embedding routine replaces that reserved span with continuous audio vectors alongside text vectors; the floats never become integer IDs.

### Formula

$$h=160\times2\times4=1280$$

$$n_w=\left\lfloor\frac{N_w-1}{h}\right\rfloor+1,\qquad N_a=Wn_w$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $h$ | Samples per output audio position | 1,280 | Hop, convolution stride and 4× merge |
| $N_w$ | Samples in one full window | 480,000 | $30\times16000$ |
| $n_w$ | Continuous vectors from one full window | 375 | Feature-length calculation |
| $W$ | Full windows in this recording | 12 | $360\div30$ |
| $N_a$ | Total continuous audio vectors | 4,500 | $12\times375$ |

### The numbers on the stage

| Object | Shape or value | Consumer |
|---|---|---|
| Input samples | 5,760,000 = 12 × 480,000 | Twelve audio windows |
| One window | $(480000−1)//1280+1=375$ positions | Audio embedding sequence |
| Whole recording | $E\_audio[4500,1024]$ | Multimodal decoder prompt |
| Integer prompt IDs | `[10,151669,P,…,P,151670,11]` (miniature) | Reserves audio offsets, not float storage |

### Worked numbers behind the stage

The production shape chain is `input_features[12,80,3000]` → Whisper encoder `[12,1500,1024]` → concatenated valid frames `[18000,1024]` → four-frame merge `[4500,4096]` → adaptor `[4500,1024]`. The adaptor is `Linear→SiLU→Linear→LayerNorm`; `VQAdaptor` does not perform vector quantization. A public miniature uses 1,600 samples to produce two feature positions and ID offsets `[(2,3)]`. A full 480,000-sample window gives 375 positions, while 480,001 samples create a second window with one position.

### Next

Step 3 sends the 4,500-position prompt through two prefill chunks, then decodes two markup rows into timestamped speaker segments.

Sources: `sglang_omni/models/moss_transcribe_diarize/request_builders.py:342-423,476-571`; `sglang_omni/models/moss_transcribe_diarize/sglang_model.py:46-57,215-221,244-390`; `tests/unit_test/moss_transcribe_diarize/test_request_builders.py:220-250,391-427`; `docs/cookbook/moss_transcribe_diarize.md:28-34`. Pinned to `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`.

## Step 3 · Prefill chunks precede two parsed segments

> **In one line:** Two prefill chunks read 4,500 positions, then decode produces two markup rows that `verbose_json` parses without losing speakers or times.

### On the stage

- The prompt contains 4,500 audio positions. The prefill record changes from waiting to two completed chunks, 4,096 and 404, whose sum is 4,500. **Prefill** reads the existing prompt; **decode** writes later tokens one step at a time.
- The first decode row is `[0.00][S01] Hello there.[1.20]`. The second is `[1.30][S02] How are you.[3.00]`. They remain visible together before parsing begins.
- A **segment** has a start time, speaker-prefixed text and an end time. `verbose_json` produces `id=0,start=0.0,end=1.2,text="[S01]Hello there."` and `id=1,start=1.3,end=3.0,text="[S02]How are you."`.
- The speaker prefix stays in `text`. The response does not claim a separate `speaker` field, stable speaker numbering across requests or identification of a real person.

### Formula

$$4096+404=4500$$

$$[start][Sxy]\ text\ [end]\quad\longrightarrow\quad\{id,start,end,text\}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $start,end$ | Segment timestamps in seconds | 0.0–1.2 and 1.3–3.0 | Public parser fixture |
| $Sxy$ | Generated speaker prefix | S01 and S02 | Public parser fixture |
| $id$ | Zero-based response segment index | 0 and 1 | `verbose_json` adapter |
| $text$ | Speaker-prefixed transcript text | Two exact rows above | `verbose_json` adapter |

### The numbers on the stage

| Input | Operation | Output |
|---|---|---|
| 4,500 prompt positions | Prefill chunks | 4,096 + 404 |
| `[0.00][S01] Hello there.[1.20]` | Parse segment 0 | `start=0.0,end=1.2,text="[S01]Hello there."` |
| `[1.30][S02] How are you.[3.00]` | Parse segment 1 | `start=1.3,end=3.0,text="[S02]How are you."` |

### Source background · not drawn

The model runner gives audio embeddings to the LLM only at prefill. The result adapter decodes output IDs with special tokens preserved, then removes only `<|im_start|>`, `<|im_end|>` and `<|endoftext|>` before parsing. The two rows on the stage reuse the public parser fixture verbatim; they are not a real generation golden for the 360-second constructed recording. The public parser test passes `audio_duration_s=3.0` for this opening exchange. A plain transcript with no markers becomes one `[S01]` segment spanning the supplied duration; whitespace-only text produces no segments.

### Next

Step 4 follows the same text through the streaming buffer. Prefill suppression, the first emission, a 50 ms interval and trailing UTF-8 completeness decide when a client delta appears.

Sources: `sglang_omni/models/moss_transcribe_diarize/request_builders.py:625-697`; `sglang_omni/models/moss_transcribe_diarize/engine_builder.py:55-59`; `tests/unit_test/moss_transcribe_diarize/test_transcription_adapter.py:18-103`; `docs/cookbook/moss_transcribe_diarize.md:28-34`. Pinned to `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`.

## Step 4 · The pending buffer gates client deltas

> **In one line:** The first emittable text goes out, while later text waits for prefill completion, the emit interval and complete trailing UTF-8.

### On the stage

- **Pending** is decoded text waiting to become one client delta. **UTF-8** is the byte encoding used to make characters; a trailing incomplete sequence waits instead of becoming a standalone replacement character.
- The constructed recording has 4,500 positions, above the 4,096 prefill chunk size. The first card changes from `chunked prefill holds stream output` to `prefill done → pending buffer opens`; no delta is claimed during prefill.
- In the public interval test, A changes `pending=[]` into an immediate `A` emission. B changes the same record to `pending=[B]` with no delta. After 20 ms, C empties the pending record and emits `BC`.
- In the public UTF-8 test, byte `80` emits nothing. Bytes `6f 6b` then produce `�ok`: the replacement character is now interior rather than trailing, so the buffer flushes. Blue marks waiting; green marks an emitted delta.

### Formula

$$\Delta t=t_{now}-t_{last\_emit}$$

$$\Delta t=20\text{ ms}\geq10\text{ ms}\quad\Rightarrow\quad \text{emit pending }BC$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $\Delta t$ | Time since the previous emission | 20 ms in the test | Public interval fixture |
| $t_{now}$ | Current token's arrival time | After the 20 ms wait | Public interval fixture |
| $t_{last\_emit}$ | Previous successful emission time | Token A's emission | Pending stream record |
| $10$ | Test interval in milliseconds | 10 ms | `interval_s=0.01` |
| $50$ | Production default interval in milliseconds | 50 ms | Factory configuration |

### The numbers on the stage

| Input | Pending record | Client result |
|---|---|---|
| Token A | Empty before, empty after | Emit `A` immediately |
| Token B | `B` waits | No delta |
| Wait 20 ms, then token C | `B+C` becomes empty | Emit `BC` |
| Byte `80` | Trailing sequence incomplete | No delta |
| Bytes `6f 6b` | Pending bytes consumed | Emit `�ok` |

### Source background · not drawn

The stream builder stores token IDs in `_moss_stream_pending_ids` and the last emission timestamp in `_moss_stream_last_emit_t`. Missing requests, missing payloads, steps with no token and special tokens that decode to nothing produce no delta. EOS itself also produces no text delta. The factory sets `allow_terminal_flush=False` and `emit_trailing_replacement_on_terminal=False`, but the scoped tests do not cover EOS with a nonempty rate-limited buffer. This chapter therefore makes no claim about terminal flushing or loss; the final-response path is outside this step.

### Next

Step 5 adds two hotwords to the instruction. It changes the model's input text, not the streaming buffer or a restricted decoding vocabulary.

Sources: `docs/cookbook/moss_transcribe_diarize.md:83-95`; `sglang_omni/models/moss_transcribe_diarize/request_builders.py:702-734`; `tests/unit_test/moss_transcribe_diarize/test_stream_output_builder.py:68-155`; `tests/unit_test/moss_transcribe_diarize/test_pipeline.py:91`. Pinned to `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`.

## Step 5 · Hotwords modify the instruction

> **In one line:** Two keyterms append to the instruction sent to the chat template; they do not become a restricted decoding vocabulary.

### On the stage

- A **hotword** is a name or term added to the model's instruction. The original instruction is the public fixture `Transcribe the audio.`.
- The two input strings are `RadixArk` and `赵晨阳`. The instruction card then retains the original sentence and adds the exact suffix ` Hotwords: RadixArk, 赵晨阳`.
- The model reads the resulting instruction `Transcribe the audio. Hotwords: RadixArk, 赵晨阳`. The documented response field is `applied_keyterms=2`. Neither that count nor the prompt fixture proves a corrected transcript or better recognition.

### Formula

$$I=P+\text{" Hotwords: "}+\operatorname{join}(K,\text{", "})$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $I$ | Instruction sent to the chat template | Full string above | `prompt_from_payload` |
| $P$ | Original prompt | `Transcribe the audio.` | Public request-builder fixture |
| $K$ | Ordered keyterm strings | `RadixArk`, `赵晨阳` | Public request-builder fixture |
| $\lvert K\rvert$ | Applied term count | 2 | Documented `applied_keyterms` |

### The numbers on the stage

| Input | Operation | Output |
|---|---|---|
| `Transcribe the audio.` | Original instruction | Unchanged prefix |
| `RadixArk`, `赵晨阳` | Join with `, ` | `RadixArk, 赵晨阳` |
| Prefix plus suffix | Append once | `Transcribe the audio. Hotwords: RadixArk, 赵晨阳` |
| Two applied terms | Response count | `applied_keyterms=2` |

### Source background · not drawn

The suffix label depends on the instruction's language: an instruction containing a Han character receives `热词提示：`; otherwise it receives ` Hotwords: `. A custom `prompt` replaces the built-in transcribe-and-diarize instruction before hotwords append. A prompt already containing `<|audio_pad|>` rejects keyterm extension with `ValueError`. The documented API accepts at most 20 terms of at most 30 characters each, reports malformed JSON or excess terms as HTTP 400, and rejects mixing `keyterms` with repeated `keyterms[]` forms. Those HTTP parsing branches are not exercised by the scoped fixture.

### Next

Step 6 reconnects the recording and 4,500 embeddings with a separate decoded-markup fixture. The caller reads two final segments and `applied_keyterms=2`.

Sources: `sglang_omni/models/moss_transcribe_diarize/request_builders.py:45-47,253-295`; `tests/unit_test/moss_transcribe_diarize/test_request_builders.py:665-695`; `docs/cookbook/moss_transcribe_diarize.md:267-268`. Pinned to `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`.

## Step 6 · The caller reads segments and applied hotwords

> **In one line:** The final `verbose_json` response gives the caller two speaker-labelled segments and `applied_keyterms=2`.

### On the stage

- The top route recaps only the 360-second constructed request: 4,500 continuous vectors enter prefill in chunks of 4,096 and 404 positions. It does not connect that recording to the three-second response below.
- A separate three-second public parser fixture supplies the two decoded markup rows. Each orange response record changes from `waiting` to a parsed tuple with `id`, `start`, `end` and speaker-prefixed `text`. The final `verbose_json` payload is distinct from Step 4's streamed text deltas.
- After both records parse, the caller appears with `applied_keyterms=2` and two segments. It reads `payload.get("segments", [])`, then displays `[0.00–1.20] [S01]Hello there.` and `[1.30–3.00] [S02]How are you.`.
- The next-step card opens a new 60-second comparison with a duration candidate of 600. It asks which value wins when a request and the server set different caps; this slide does not teach that budget rule.

### Formula

$$S_i=(i,start_i,end_i,text_i),\qquad i\in\{0,1\}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $S_i$ | Response segment at index $i$ | Two records above | `parse_segments` |
| $start_i,end_i$ | Segment timestamps in seconds | 0.0–1.2 and 1.3–3.0 | Public parser fixture |
| $text_i$ | Speaker-prefixed transcript text | `[S01]Hello there.` and `[S02]How are you.` | Public parser fixture |

### The numbers on the stage

| Object | Operation | Caller-visible result |
|---|---|---|
| Markup row 0 | Parse `$S_0$` | `id=0,start=0.0,end=1.2,text="[S01]Hello there."` |
| Markup row 1 | Parse `$S_1$` | `id=1,start=1.3,end=3.0,text="[S02]How are you."` |
| Two response segments | Read and print each segment | Two lines with times, speakers and words |
| Two hotwords from Step 5 | Read the response count | `applied_keyterms=2` |

### Source background · not drawn

The public response fixture supplies `audio_duration_s=3.0`, so its full response also carries `duration=3.0`, `language=None` and the original transcript `text`. Those fields are not drawn. The documented hotword example reads `applied_keyterms` before reading the segments; the field belongs to the HTTP response, not to an individual segment. The adapter clamps timestamps beyond the audio duration plus a five-second tolerance. Plain text without markup receives one fallback segment, while whitespace-only text produces none. These fallback branches are outside this slide's two-row example.

### Next

Step 7 compares request 64, server-fixed 32 and duration-derived 600 for the same 60-second input. A constructed remaining-context value of 50 then demonstrates the scheduler's later clamp.

Sources: `sglang_omni/serve/transcription_adapters/moss_transcribe_diarize.py:53-150`; `tests/unit_test/moss_transcribe_diarize/test_transcription_adapter.py:18-103`; `docs/cookbook/moss_transcribe_diarize.md:247-268`. Pinned to `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`.

## Step 7 · Select a cap, then clamp it

> **In one line:** Request 64 beats server-fixed 32 and duration-derived 600, after which remaining context 50 clamps the final budget to 50.

### On the stage

- All three cards use a new 60-second comparison, separate from the earlier 360-second recording. The duration-derived candidate is `max(512,60×10)=600`. A **server-fixed cap** is an operator setting. **Remaining context** is the space still available for generated output; this slide constructs a value of 50 to show the later clamp.
- Card A has no request value and a server-fixed 32, so it selects 32. Card B has request 64 and server-fixed 32, so it selects 64. Card C has neither value, so it selects the duration-derived 600.
- The clamp then reaches A, B and C in that order, evaluating `min(selected,50)` on one card at a time. The final values are 32 for A, 50 for B and 50 for C. The blue `selected=…` label stays visible beside the orange clamped result.
- The closing line gives the order: request value, server-fixed value, duration formula, then context clamp.

### Formula

$$D_{60}=\max(512,\lceil60\times10\rceil)=600$$

$$F=\min(B,C)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $D_{60}$ | Duration-derived candidate for 60 seconds | 600 tokens | Stock duration rule |
| $B$ | Selected budget before the context clamp | 32, 64 or 600 | `request_builder` |
| $C$ | Remaining context available for output | 50 tokens | Constructed clamp example |
| $F$ | Final budget after the context clamp | 32, 50 or 50 | Scheduler clamp rule |

### The numbers on the stage

| Case | Request | Server fixed | Duration candidate | Selected $B$ | Final $F=\min(B,50)$ |
|---|---:|---:|---:|---:|---:|
| A | — | 32 | 600 | 32 | $\min(32,50)=32$ |
| B | 64 | 32 | 600 | 64 | $\min(64,50)=50$ |
| C | — | — | 600 | 600 | $\min(600,50)=50$ |

### Source background · not drawn

The public tests independently establish the 60-second duration value 600, explicit request value 64 and operator-fixed value 32. The shared remaining-context value 50 is a constructed teaching input, not a public test result. An explicit request value must be at least one. Zero-duration audio uses a separate 128-token fallback, which is outside this comparison.

### Next

This closes the `mossListen` part. Given a request field, an operator setting and remaining context, the reader can select the applicable cap and then compute the final clamp.

Sources: `sglang_omni/models/moss_transcribe_diarize/request_builders.py:585-632`; `tests/unit_test/moss_transcribe_diarize/test_request_builders.py:459-499`; `docs/cookbook/moss_transcribe_diarize.md:247-268`. Pinned to `sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe`.
