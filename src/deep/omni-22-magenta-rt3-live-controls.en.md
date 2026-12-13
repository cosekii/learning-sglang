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

The planned Step 2 keeps the same update and asks which old stream state remains unchanged when the new role, style tokens and seed reach the model. That following step is not yet ready.

Sources on `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`: `docs/cookbook/magenta_rt3.md:33-35`; `sglang_omni/models/magenta_rt3/realtime.py:57-69,159-190`; `sglang_omni/models/magenta_rt3/session_hooks.py:121-135,173-190,255-263`; `sglang_omni/models/magenta_rt3/engine.py:115-149`; `tests/unit_test/magenta_rt3/test_session_hooks.py:213-242`.
