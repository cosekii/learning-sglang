## Step 1 · Try before the segment closes

> **In one line:** Hy-SimulMT can attempt a translation after 25,600 samples instead of waiting for all 51,200.

### On the stage

- This **new constructed example** contains 3.2 seconds of English speech and produces Chinese text. The request route is `audio → Hy-SimulMT model → client text`; this chapter follows the model's partial and final requests.
- A **partial request** is an attempt made before the input segment closes. `WITH PARTIALS` is the shipped path and uses the same audio-time scale as the comparison. The first request becomes eligible after 25,600 samples and the second after 51,200.
- `FINAL-ONLY` is a teaching counterfactual, not a second shipped mode. Its request becomes eligible only after the full 51,200 samples arrive. The blue fill is received audio; request cards are not decode-time measurements.
- Phase 1 fills the first half of the shipped partial input and reveals its first request. Phase 2 fills the second half and reveals the second request. Phase 3 fills the final-only comparison. The final question asks what one early request contains.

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
- Phone cards follow the same phase order. Their smaller formula panel keeps `E(160)=13+8=21` and `A(160)=⌊(21+1)÷2⌋=11`; the hop-duration and `+7` substitutions remain on desktop and in the table below.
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
- Blue cells are the 11 audio positions in each turn. The total is `21 + 21 = 42` encoder frames and `11 + 11 = 22` positions. Hy-SimulMT produces the constructed second result `你好`, shown in orange. Phones split the producer and result across two lines. The last phase appends its history record, bringing the ledger to two.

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

## Step 5 · Final starts without history

> **In one line:** The final request omits partial history and packs the whole clip into 21 positions instead of 22.

### On the stage

- A **fresh final** is one ordinary whole-segment translation without partial history. `input_audio_buffer.commit` queues it over the same 0–51,200 samples.
- `PARTIAL 2` retains its two-turn prompt, simultaneous instruction, and 22 blue position cells. `FINAL` changes the history field to **omitted**, selects ordinary translation, and reads one whole audio item. An omitted field is not the same as the first partial's present empty list.
- Both panels contain 42 encoder frames and use the same cell width and origin. Partial 2 has `11 + 11 = 22` cells because two odd chains each need a padded tail. The final has `320 mel → 42 encoder → 21` because the even chain forms 21 full pairs without padding.
- Hy-SimulMT produces the final result `你好，世界。`, shown in orange. The two old history records remain intact but are not sent in the final and gain no third record. The closing question asks which text the client keeps.

### Formula

$$E(320)=3\times13+\left\lfloor\frac{20+7}{8}\right\rfloor=39+3=42$$

$$F=A(320)=\left\lfloor\frac{42+1}{2}\right\rfloor=21$$

$$P_2-F=22-21=1\qquad |H_{\mathrm{final}}|=|H_2|=2$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $F$ | Audio positions in the final whole item | 21 | `audio_token_count(320)` |
| $P_2$ | Audio positions in partial 2 | 22 | Step 4 |
| $H_{\mathrm{final}}$ | Old history retained after the final return | Two records | `pending_final` returns directly |

### The numbers on the stage

| Panel | Audio items | Encoder frames | Pairing | Positions |
|---|---|---:|---|---:|
| Partial 2 | Two 1.6-second turns | $21+21=42$ | $10$ full + $1$ padded pair per turn | $11+11=22$ |
| Final | One 3.2-second clip | $320$ mel $\to42$ | $21$ full pairs, no odd tail | $21$ |
| Difference | Same sound | $42-42=0$ | Two odd tails versus none | $22-21=1$ |

### Source background · not drawn

The formula's `39 + 3 = 42` split is derived here, not drawn. The stage shows only its `320 mel → 42 encoder` result. The final branch does not append its generated text to history. It also does not clear the two existing records; the stage keeps them visible as old partial state that was not sent. One fewer position describes this fixture's prompt shape. It does not establish less compute, lower latency, cache reuse, or better translation.

### Next

Step 6 follows the empty partial, the nonfinal `你好`, and the final `你好，世界。` to the client. It shows the final segment replacing the earlier display and supplying `transcription.completed`.

Sources: `sglang_omni/models/hy_simulmt/streaming.py:63-90`; `sglang_omni/models/hy_simulmt/request_builders.py:110-128`; `sglang_omni/models/hy_simulmt/sglang_model.py:22-44,89-91`; `sglang_omni/serve/realtime/transcription_session.py:608-636,734-807`; `tests/unit_test/hy_simulmt/test_translation.py:243-255`.

## Step 6 · One segment reaches the client

> **In one line:** The client replaces the nonfinal `你好` with the final `你好，世界。`, and `transcription.completed` uses that final text.

### On the stage

- Three recap cards preserve the chapter's identities: partial 1 returns empty and adds one history record, partial 2 uses 22 positions and returns `你好`, and the final uses 21 positions and returns `你好，世界。`.
- Partial 1 changes history before the session compares text. Its returned empty string equals `segment.last_text`, so the partial event is suppressed and the client display stays empty.
- Partial 2 emits `transcription.segment` with `segment_id=0`, `audio_end_ms=3200`, `is_final=false`, and `你好`. The stage defines this event as a text update. One persistent client text record changes to `你好`.
- `input_audio_buffer.committed` acknowledges that the audio segment closed; it arrives before the final translation. The final `transcription.segment` then carries `is_final=true` and `你好，世界。`, changes that same display, and appends one record to `committed_segments`, kept for completion.
- After the client sends `transcription.done`, the session waits for pending finals and emits `transcription.completed` with the committed final text. The recap retains cumulative audio plus turn history for partials and whole audio without history for the final.

### Formula

$$T_0=""\qquad T_1=\text{你好}\qquad T_2=\text{你好，世界。}$$

$$\mathrm{completed.text}=T_2\qquad |\mathrm{committed\_segments}|=1$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $T_0$ | Client text after the unchanged empty partial | Empty string | `text == segment.last_text` |
| $T_1$ | Client text after partial 2 | `你好` | Nonfinal `TranscriptionSegment` |
| $T_2$ | Client text after the final | `你好，世界。` | Final `TranscriptionSegment` |
| $\mathrm{completed.text}$ | Text supplied to the completion consumer | $T_2$ | One committed final segment |

### The numbers on the stage

| Order | Record or event | Client effect |
|---|---|---|
| 1 | Empty partial: history +1, text unchanged | No new `transcription.segment`; $T_0=""$ |
| 2 | `transcription.segment(is_final=false, audio_end_ms=3200)` | $T_1=$ `你好` |
| 3 | `input_audio_buffer.committed` | Audio closed; final still pending |
| 4 | `transcription.segment(is_final=true)` | $T_2=$ `你好，世界。` |
| 5 | `committed_segments` +1 | One final record |
| 6 | `transcription.done` → `transcription.completed` | Completion uses $T_2$ |

### Source background · not drawn

`queue_final` emits the commit receipt before the final segment. `handle_transcription_done` commits any remaining input, waits for final waiters, sorts committed segments by ID, and joins their text. This example has one segment, so the completed text is exactly the final segment's text. The stage shows event order, not realtime latency or model quality.

### Next

This closes the chapter. For partials, read cumulative audio with turn history. For the final, read the fresh whole-segment result. For completed output, consume the final committed segment.

Sources: `sglang_omni/models/hy_simulmt/streaming.py:72-90`; `sglang_omni/serve/realtime/transcription_session.py:608-636,734-807,843-879`; `sglang_omni/serve/realtime/events.py:97-110`.
