## Step 1 · Try before the segment closes

> **In one line:** Hy-SimulMT can attempt a translation after 25,600 samples instead of waiting for all 51,200.

### On the stage

- The example contains 3.2 seconds of English speech and produces Chinese text. A **partial request** is an attempt made before the input segment closes.
- `WITHOUT PARTIALS` is a teaching counterfactual, not a second shipped mode. Its request becomes eligible only after the full 51,200 samples arrive.
- `WITH PARTIALS` uses the same audio-time scale. The first request becomes eligible after 25,600 samples and the second after 51,200. The blue fill is received audio; request cards are not decode-time measurements.
- Phase 1 fills the final-only input. Phase 2 fills the first half of the partial input and reveals its first request. Phase 3 fills the second half and reveals the second request. The final question asks what one early request contains.

### Formula

$$S_1=16{,}000\ \mathrm{samples/s}\times1.6\ \mathrm{s}=25{,}600\ \mathrm{samples}$$

$$S_2=2S_1=51{,}200\ \mathrm{samples}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $S_1$ | Samples at the first partial boundary | 25,600 | `decode_interval_ms=1600`, 16 kHz |
| $S_2$ | Samples in the complete constructed segment | 51,200 | Two 1.6-second turns |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| First partial boundary | $16{,}000\times1.6$ samples | 25,600 samples |
| Whole segment | $2\times25{,}600$ samples | 51,200 samples |
| Whole-segment duration | $2\times1.6$ seconds | 3.2 seconds |

### Source background · not drawn

The shared worker skips silent refreshes. It schedules the next refresh from the buffer end being processed, so a slow decode can coalesce later refreshes. The stage fixes one non-silent example in which each listed decode finishes before the next client event. It does not show decode durations or claim that production always starts at these exact wall-clock times.

### Next

Step 2 packs the first 25,600 samples into the audio positions used by one model request.

Sources: `sglang_omni/models/hy_simulmt/config.py:17-25`; `sglang_omni/serve/realtime/transcription_session.py:202-204,534-547,638-720`; `sglang_omni/models/hy_simulmt/streaming.py:34-70`.

## Step 2 · Pack 1.6 seconds into 11 positions

> **In one line:** One turn becomes 160 mel frames, 21 encoder frames, and finally 11 audio positions.

### On the stage

- A **mel frame** is one 10 ms slice of sound features. An **encoder frame** is a condensed feature after the audio encoder reads a mel block. An **audio position** is one prompt slot reserved for sound.
- Phase 1 derives 160 mel frames from the samples. Phase 2 splits them into 100 and 60 and applies the two convolution results, 13 and 8. Phase 3 keeps the resulting 21 encoder frames.
- Phases 4 and 5 pair adjacent encoder frames. Ten pairs use 20 real frames. The last pair contains one real frame and one orange padded frame, producing 11 positions. Blue marks sound representations; orange marks only added padding.
- The closing question asks what remains if this attempt returns no text. The next step answers with a history record rather than inventing visible output.

### Formula

$$M=\frac{S_1}{160}=\frac{25{,}600}{160}=160$$

$$E(m)=\left\lfloor\frac{m}{100}\right\rfloor\times13+\left\lfloor\frac{m\bmod100+7}{8}\right\rfloor$$

$$A(m)=\left\lfloor\frac{E(m)+1}{2}\right\rfloor$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $M$ | Mel frames in the first turn | 160 | 160-sample hop |
| $m$ | Input mel frames to the shape formula | 160 | This turn |
| $E(m)$ | Encoder frames after independent convolution blocks | 21 | `audio_token_count` |
| $A(m)$ | Audio positions after pairing | 11 | `FrameStackAdapter` |

### The numbers on the stage

| Operation | Substitution | Result |
|---|---|---:|
| Hop duration | $160\div16{,}000$ seconds | 10 ms |
| Mel frames | $25{,}600\div160$ | 160 |
| Encoder frames | $1\times13+\lfloor(60+7)\div8\rfloor$ | $13+8=21$ |
| Audio positions | $\lfloor(21+1)\div2\rfloor$ | 11 |
| Pair anatomy | $10$ full pairs $+1$ padded pair | 11 pairs |

### Formula boundary · not an audio turn

Setting $m=0$ gives $E(0)=0$ and $A(0)=0$. That checks the empty formula boundary; it does not make an empty audio item valid. `TranslationTurn.end_sample` must be positive, and the request builder requires increasing audio boundaries.

### Next

Step 3 gives this first attempt an empty result and shows which record still enters Hy-SimulMT's history.

Sources: `sglang_omni/models/hy_simulmt/request_builders.py:29-54,125-177`; `sglang_omni/models/hy_simulmt/sglang_model.py:22-44,62-69,89-91`; `sglang_omni/models/hy_simulmt/streaming.py:14-25`; `tests/unit_test/hy_simulmt/test_translation.py:85-126`.

## Step 3 · Empty text still makes history

> **In one line:** A successful empty result still appends `{end_sample: 25600, text: ""}` to the segment's history.

### On the stage

- **History** is a list of per-turn records. Each record stores where its audio ends and what text that attempt returned. It belongs to this active segment.
- Partial 1 has `is_final=false` and includes `hy_simulmt_history=[]`. An empty list is still a present field, so the request uses the simultaneous-translation instruction. Phase 1 sets `pending_end_sample` to the WAV's 25,600 frames.
- Phase 2 returns `generated_text=""` and an empty hypothesis. Phase 3 appends `{end_sample: 25600, text: ""}` to the same history array. The record is blue because it retains an audio boundary and its result for the next request.
- The stage does not add a client event. Step 6 explains why unchanged empty text produces no partial event.

### Formula

$$H_1=H_0\mathbin{++}[(e_1,t_1)]=[\,]\mathbin{++}[(25{,}600,"")]$$

$$|H_0|=0\qquad |H_1|=1$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $H_0,H_1$ | History before and after partial 1 | Empty, then one record | `HySimulMTStreamingState.history` |
| $e_1$ | First turn's audio end, counted from the segment start | 25,600 samples | WAV frame count |
| $t_1$ | First turn's generated text | Empty string | Constructed empty result |
| $\mathbin{++}$ | Append after a successful partial | One new record | `update_hypothesis` |

### The numbers on the stage

| Field | Before | After partial 1 |
|---|---|---|
| `pending_end_sample` | 0 | 25,600 |
| `history.length` | 0 | 1 |
| `generated_text` | Waiting | `""` |
| Returned visible text | `""` | `""` |

### Source background · not drawn

The public empty-turn regression supplies the same record to the next request and verifies two audio items and one end marker. The empty first result in this chapter is a constructed branch chosen to expose that rule. The public state test uses `你好` for a different partial; Step 4 uses that string only after this first record has been established.

### Next

Step 4 resubmits the complete 3.2-second segment. It uses this empty record to split the audio into two prompt turns and adds the previous turn's end marker.

Sources: `sglang_omni/models/hy_simulmt/streaming.py:14-25,34-90`; `sglang_omni/models/hy_simulmt/request_builders.py:110-128`; `tests/unit_test/hy_simulmt/test_translation.py:129-148,214-255`.

## Step 4 · Resubmit two turns

> **In one line:** Partial 2 resends all 51,200 samples, splits them at the empty turn's boundary, and uses 22 audio positions.

### On the stage

- **Cumulative resubmission** means every partial contains the active segment from sample zero through the current end. Request 2 therefore carries samples 0–51,200, not only the newest half.
- The history record from Step 3 supplies the split at 25,600. The previous turn covers 0–25,600; the current turn covers 25,600–51,200. Each independently applies Step 2's `160 mel → 21 encoder → 11 positions` conversion.
- The previous turn writes `text=""` followed by `<｜hy_EOT｜>`. **EOT** is the end marker for that completed model turn, not the end of the audio segment. The current turn has no EOT yet.
- Blue cells are the 11 audio positions in each turn. The total is `21 + 21 = 42` encoder frames and `11 + 11 = 22` positions. The second result `你好` is orange. The last phase appends its history record, bringing the ledger to two.

### Formula

$$E_{\mathrm{partial\ 2}}=E(160)+E(160)=21+21=42$$

$$P_2=A(160)+A(160)=11+11=22$$

$$H_2=H_1\mathbin{++}[(51{,}200,\text{你好})]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $E_{\mathrm{partial\ 2}}$ | Encoder frames across two independent audio items | 42 | Step 2 applied twice |
| $P_2$ | Audio positions in partial 2 | 22 | Per-item pairing and odd-tail padding |
| $H_2$ | History after partial 2 succeeds | Two records | `update_hypothesis` |
| $\text{你好}$ | Constructed second result | Public fixture string | `test_translation.py:228-241` |

### The numbers on the stage

| Object | Audio range | Conversion | End marker |
|---|---|---|---|
| Previous turn | 0–25,600 samples | $160\to21\to11$ | Empty text + `<｜hy_EOT｜>` |
| Current turn | 25,600–51,200 samples | $160\to21\to11$ | Not yet written |
| Partial 2 total | 0–51,200 samples | $42$ encoder frames, $22$ positions | One EOT in the prompt |

### Source background · not drawn

The builder checks that historical boundaries increase and do not exceed the complete waveform. It creates one multimodal item per turn and writes the simultaneous instruction because `hy_simulmt_history` is present. Repeated audio establishes the request's contents, not whether an engine cache avoids repeated computation.

### Next

Step 5 commits this same segment. The final request omits the history field and reads the 3.2 seconds as one audio item.

Sources: `sglang_omni/models/hy_simulmt/request_builders.py:110-177`; `sglang_omni/models/hy_simulmt/sglang_model.py:22-44,89-91`; `sglang_omni/models/hy_simulmt/streaming.py:63-90`; `tests/unit_test/hy_simulmt/test_translation.py:129-148,214-255`.
