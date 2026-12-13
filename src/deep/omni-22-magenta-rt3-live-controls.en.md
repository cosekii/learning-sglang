## Step 1 · The drums update waits for A3

> **In one line:** An update before seq=4 keeps that call's A3 answer unchanged, then reaches the model for seq=5's A4 answer.

### On the stage

- This is a new public control-update example, separate from Chapter 21's end-of-input continuation. Chapter 21 made seq=5 an empty end; this public control example gives seq=5 a new input A5.
- A control update is a new role setting, not an audio frame. `role: drums` asks for drum accompaniment. The exact nested field is `sglang.sampling.magenta_rt3.role`, not top-level `sglang.sampling.role` and not an `instructions` text prompt. The stage shows only role; the other changed settings stay in the source background below.
- The update starts at frame 4: `4 × 1,920 = 7,680`. Each answer starts at the previous frame's start. Output means the model values used to make sound.
- Seq=4 receives A4 but answers A3. Its answer starts at `5,760`, so `7,680 ≤ 5,760` is false. The update waits, and output without the update equals output with it.
- Seq=5 receives A5 but answers A4. Its answer starts at `7,680`, so the check is true. The update reaches the model, and the outputs differ. The closing question asks which old stream state stays unchanged.

### Formula

$$S=1{,}920\ \mathrm{samples/frame}$$

$$u=4S=4\times1{,}920=7{,}680$$

$$a_n=nS-S=(n-1)S$$

$$\text{apply when }u\leq a_n$$

| Symbol | Meaning | Value on stage |
|---|---|---:|
| $S$ | Samples per input frame | 1,920 |
| $u$ | Update start on stage; called `apply_from_sample` in the source | 7,680 |
| $n$ | Sequence number | 4, then 5 |
| $a_n$ | Answer start on stage; called `answered_sample` in the source | $a_4=5,760$, $a_5=7,680$ |

### The numbers on the stage

| Seq | Input → answer | $a_n$ | Compare $u$ with $a_n$ | Result |
|---|---|---:|---|---|
| seq=4 | A4 → A3 | $4\times1{,}920-1{,}920=5{,}760$ | $7{,}680\leq5{,}760$ is false | Wait; outputs equal |
| seq=5 | A5 → A4 | $5\times1{,}920-1{,}920=7{,}680$ | $7{,}680\leq7{,}680$ is true | Apply; outputs differ |

The public test also checks seq=1–3. Its `steady` session is the stage's `without update`, and its `changed` session is `with update`. It asserts equal output codes for seq=1–4 and different output codes for seq=5. The update therefore does not rewrite the answer already due at seq=4; it changes the next answer at seq=5.

### Source background · one bundle, not a role-only experiment

The public test updates `seed = 1234`, `magenta_rt3.role = drums` and `magenta_rt3.style_tokens = [3] × 12` together. Style tokens are style codes, and the seed selects the sampling choice. Those two fields stay off the stage so the slide can focus on one control-update timing rule. The source calls the output values `output_codes`. Different seq=5 codes prove that the bundle changes model output. They do not prove that role alone caused the difference. The stage does not make that role-only claim.

`IngestHooks.control` stores the resolved bundle by `apply_from_sample`. During append, `answered_sample` is the unit's input start minus one frame. Pending controls apply only when their position is at or before that answered frame. `MagentaRT3Hooks.append_batch` passes newly applied controls to `engine.configure`, which writes role, style tokens and sampling settings into the stream's model state (`session_hooks.py:121-135,173-190,255-263`; `engine.py:115-149`). The realtime adapter computes the position from accepted input samples, rounded down to a unit boundary (`realtime.py:159-190`). No Python test, server, model or GPU was run.

### Next

Step 2 keeps the same update and follows `previous_tokens`, `frame_index` and the A3 sound already sent. It shows which old stream state remains unchanged when the new role, style tokens and seed reach the model.

Sources on `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`: `docs/cookbook/magenta_rt3.md:33-35`; `sglang_omni/models/magenta_rt3/realtime.py:57-69,159-190`; `sglang_omni/models/magenta_rt3/session_hooks.py:121-135,173-190,255-263`; `sglang_omni/models/magenta_rt3/engine.py:115-149`; `tests/unit_test/magenta_rt3/test_session_hooks.py:213-242`.

## Step 2 · New controls, preserved history

> **In one line:** Configure replaces the control values without resetting the stream's A3 tokens or next-frame position, so seq=5 uses both the new controls and that history to answer A4.

### On the stage

- History means earlier model work that the next answer reads. This slide follows two history fields. `previous_tokens = A3` is shorthand for the model tokens produced while answering input A3; tokens are numerical model values, not the PCM sound. `frame_index = 4` is the next frame number, counted from zero.
- The same A3 answer also has an audio representation. The separate `A3 SOUND` card is the sound already sent to the app. It is not the `previous_tokens` record, and the control update does not rewrite that sent audio. Here `sent` means emitted to the output path, not played through the client's speakers. `MagentaRT3Hooks.append_batch` converts the frame to PCM16, calls `append.context.emit(TimedChunk(AUDIO, …))` and advances `emitted_samples`; `MagentaRT3OutputConverter` turns a non-empty payload into an `AudioDelta` (`session_hooks.py:282-330`; `realtime.py:87-108`; `docs/cookbook/magenta_rt3.md:37`).
- Before configure, role and style are `—`, meaning no role or style was chosen; the source calls these values masked. The default seed is 42. Configure writes the public update: role `drums`, 12 style values that are all 3, and seed `1,234`. The source writes that style record as `[3] × 12`. On the stage, style means numbers that guide the music, and seed is the starting number for the model's random choices.
- The history panel keeps the seq=4 state visible: `previous_tokens = A3` and `frame_index = 4`. Configure keeps both. Seq=5 then reads input A5, the new controls and this A3 history to produce A4. A separate line records the state after seq=5: A4 tokens and `frame_index = 5`. Preserved history does not mean frozen history: configure preserves it before A4, then the A4 step advances it.

### Formula

$$f_n=n-1,\qquad f_5=5-1=4$$

$$H_4=(p_4,f_4)=(\mathrm{A3},4)$$

$$C_0=(\text{role }-,\ \text{style }-,\ \text{seed }42)$$

$$C_1=(\text{role drums},\ \text{style }[3]\times12,\ \text{seed }1{,}234)$$

$$\mathrm{A4}=\operatorname{step}(\mathrm{A5},C_1,H_4),\qquad H_5=(\mathrm{A4},5)$$

| Symbol | Meaning | Value on stage |
|---|---|---:|
| $n$ | Input call's sequence number | 5 |
| $f_n$ | Zero-based frame position used to answer call $n$ | $f_5=4$ |
| $p_4$ | `previous_tokens` before the A4 step | A3 tokens |
| $H_4$ | The two followed history fields before A4 | $(\mathrm{A3},4)$ |
| $C_0,C_1$ | Controls before and after configure | $(-,-,42)$ and $(\mathrm{drums},[3]\times12,1{,}234)$ |

### The numbers on the stage

| Moment | Controls | `previous_tokens` | `frame_index` | A3 sound |
|---|---|---|---:|---|
| Before configure | role `—`, style `—`, seed `42` | A3 | 4 | Already sent |
| After configure, before A4 | role `drums`, 12 style values all equal to 3 (source `[3] × 12`), seed `1,234` | A3, unchanged | 4, unchanged | Still sent |
| After the A4 step | The new controls remain | A4 | 5 | Still sent |

The frame position comes from Chapter 21's one-frame lag: seq=5 answers input frame 4. The public control test checks equal output codes through seq=4 and different codes at seq=5. This slide follows the state around that transition; it does not claim that the public test prints these two history fields.

### How the source preserves and advances history

`MagentaRT3StreamEngine.configure` passes role, style tokens, guidance and sampling values into `configure_streams`, then updates the row's control record. `configure_streams` replaces the style and conditioning embeddings and sampling fields. It does not call `reset_streams`, so it does not reset `previous_tokens` or `frame_index` (`engine.py:114-149`; `depthformer.py:378-441`).

During the frame step, the model reads `frame_index` and embeds `previous_tokens`. After sampling the new output, it writes the new tokens into `previous_tokens` and increments `frame_index` by one (`depthformer.py:444-455,515-518,539-594`). That is why the stage shows A3 and 4 before A4, then A4 and 5 afterwards.

**Not expanded in this deep dive:** the attention caches, audio codes, forced codes, output codes, logits, style embeddings and conditioning embeddings are outside this slide. Configure also leaves the other stream rows untouched. This step follows only `previous_tokens`, `frame_index` and the already-sent A3 audio; it does not claim that every state tensor stays unchanged after A4 runs. No Python test, server, model or GPU was run.

### Next

Step 3 uses the same stream and shows how the default style, audio and role guidance scales become tokens 12, 6 and 23 before seq=6 answers A5. It closes the live-music part by joining those new controls to the history preserved in this step.

Sources on `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`: `docs/cookbook/magenta_rt3.md:35-37,108-123`; `sglang_omni/models/magenta_rt3/engine.py:114-149`; `sglang_omni/models/magenta_rt3/session_hooks.py:282-330`; `sglang_omni/models/magenta_rt3/realtime.py:87-108`; `sglang_omni/models/magenta_rt3/components/depthformer.py:378-441,444-455,515-518,539-594`; `tests/unit_test/magenta_rt3/test_session_hooks.py:213-242`.

## Step 3 · Guidance scales become model-input tokens

> **In one line:** The public default strengths 1.4, 0.6 and 3.6 become guidance tokens 12, 6 and 23, which join style, role, input audio and A4 history for seq=6's A5 answer.

### On the stage

- This is a source-derived continuation of the same stream. Seq=6 receives input A6 but answers A5, following the encoder lag shown in Ch. 21 Step 2. A4 is the preserved history from Step 2. The public test does not assert A5's output codes.
- A strength value, called a guidance scale in the source, says how strongly one input conditions the answer. It is not loudness or a probability. A guidance token is the whole-number label for one strength level. It is not a style value or an audio code.
- The three public defaults did not change in Step 2's update bundle: style 1.4, input audio 0.6 and drums role 3.6. The cards reveal their token conversions one at a time: 12, 6 and 23.
- Style still has 12 values, all 3. Role is still drums, and the new input is A6. The stage joins those inputs and the three guidance tokens with A4 history. Its closing rule is limited to this mechanism: new controls shape future answers; already-sent sound and each stream's own history stay with that stream.

### Formula

$$t_s=\operatorname{round}\left(\frac{1.4-(-1)}{0.2}\right)=12$$

$$t_a=\operatorname{round}\left(\frac{0.6-0}{0.1}\right)=6$$

$$t_r=\operatorname{round}\left(\frac{3.6-(-1)}{0.2}\right)=23$$

| Symbol | Meaning | Value on stage |
|---|---|---:|
| $t_s$ | Style guidance token | 12 |
| $t_a$ | Input-audio guidance token | 6 |
| $t_r$ | Drums-role guidance token | 23 |
| level start | First value in a strength-level sequence | style $-1$, audio $0$, role $-1$ |
| level step | Distance between neighbouring strength levels | style $0.2$, audio $0.1$, role $0.2$ |

The source writes the inverse relation as `scale = minimum_scale + scale_step × token` (`architecture.py:43-50`). The stage subtracts the level start and divides by the level step to get the token. These defaults land exactly on strength levels, so rounding changes nothing.

### The numbers on the stage

| Input | Strength value | Level start and step | Substitution | Guidance token |
|---|---:|---|---|---:|
| Style: 12 values, all 3 | 1.4 | start $-1$, size $0.2$ | $(1.4+1)\div0.2$ | 12 |
| Input audio A6 | 0.6 | start $0$, size $0.1$ | $(0.6-0)\div0.1$ | 6 |
| Drums role | 3.6 | start $-1$, size $0.2$ | $(3.6+1)\div0.2$ | 23 |

The number 12 appears in two different places: there are 12 style values, and the style guidance token is also 12. These are not the same object. The first is the count of style values; the second is a whole-number strength label. The other two guidance tokens are 6 and 23.

### How the controls reach the frame

`MagentaRT3StreamEngine.configure` forwards the scales in style, audio and role order (`engine.py:126-136`). `configure_streams` rounds the scales into guidance tokens and sums the role and guidance embeddings into `conditioning_embedding_sum`. It computes `style_embedding` separately from the style tokens (`depthformer.py:407-441`). During the frame step, the regular branch combines the input-audio embeddings with that conditioning sum, then combines with the style branch (`depthformer.py:463-474`). The temporal path still reads `previous_tokens`, which is A4 here (`depthformer.py:515-518`).

**Not expanded in this deep dive:** no alternative scale values were run, and no A/B audio or output-code comparison is claimed. The stage proves the scale-to-token conversion from source, not that a larger number must produce a particular audible change. Clamping matters only outside these exact defaults and is not used in the substitutions. No Python test, server, model or GPU was run.

### Next

This step closes the live-music part. It answers the chapter's control question: the update applies to a future answer, the three scales become model-input tokens, and sent sound and per-stream history are not rewritten by configure. Chapter 23 starts a separate offline-file part with output alignment; it does not continue this session.

Sources on `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`: `docs/cookbook/magenta_rt3.md:108-123`; `sglang_omni/models/magenta_rt3/architecture.py:43-50,87-95,108-110`; `sglang_omni/models/magenta_rt3/engine.py:114-149`; `sglang_omni/models/magenta_rt3/components/depthformer.py:407-441,463-474,515-518`.
