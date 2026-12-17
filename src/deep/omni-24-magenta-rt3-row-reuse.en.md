## Step 1 · Close frees the row, not its cells

> **In one line:** A's six calls fill five K/V window slots; `finally` removes A's host record and frees row 4, while the old K/V slots remain stored.

### On the stage

- A **row** is one request's reusable workspace. This constructed engine has one request row and four reserved rows, so there are five state rows. A occupies row 4. Reserved rows pad fixed computation groups; they are not extra request outputs.
- A's six calls split into one primer, the first warm-up call, and five model frames. A's **host record** is the engine's note that A uses row 4. The visible counters end at `received=6` and `generated=5`.
- **K/V** means the numbers that attention rereads. At labels the K/V computed from A's frame t. The constructed window has `4 past + 1 current = 5` slots, filled by A0 through A4. The real model has `50 past + 1 current = 51` slots.
- The animation runs `finally → close_row(4)`. The host card keeps a dashed outline while its text changes to `host record removed`. Row 4's own label changes from `A · row 4` to `row 4 · free`, and its fill becomes neutral. The **free list** holds rows another request can take. The host record was removed; the stage does not call this a reset.
- The five physical K/V window slots remain stored. The orange swatch and cells identify A as their producer. These five cells are positions in each represented window cache, not a claim that the model has only five caches. No stage text says those old values are readable by B.
- `A.raw` is A's request-owned output tensor with six frames. It is separate from the engine row. After the row closes, `A.raw[1:]` drops the primer and leaves five frames before alignment. The closing question asks what happens when B takes row 4.

### Formula · this constructed example

$$R=M+P=1+4=5$$

$$C_A=P_A+G_A=1+5=6$$

$$G_A=C_A-P_A=6-1=5$$

$$W=H+1=4+1=5$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $M$ | Maximum simultaneous request rows | 1 | Constructed example |
| $P$ | Reserved rows for fixed groups | 4 | `STEP_ROWS` |
| $R$ | Allocated state rows | 5 | $M+P$ |
| $P_A$ | A's primer calls | 1 | Visible warm-up card |
| $C_A$ | A's engine calls | 6 | $P_A+G_A$ |
| $G_A$ | A's model frames after the primer | 5 | $C_A-P_A$ |
| $H$ | Past attention frames in the tiny window | 4 | Constructed from the public tiny configuration |
| $W$ | Tiny K/V window slots | 5 | $H+1$ |

### The numbers on the stage

| Quantity | Substitution | Result |
|---|---|---:|
| State rows | $1+4$ | 5 |
| A's row index | last of rows 0–4 | 4 |
| Engine calls | $1\ \mathrm{primer}+5\ \mathrm{model\ frames}$ | 6 |
| Model frames | $6-1\ \mathrm{primer}$ | 5 |
| Tiny K/V slots | $4+1$ | 5 |
| A's sliced output | $6-1$ | 5 frames before alignment |

### Worked numbers behind the stage

A's source-level input has $N_A=5$ music frames and $F=1$ flush, so $C_A=N_A+F=5+1=6$. Those two input kinds are not drawn on this slide. The stage starts from their resulting visible decomposition: one primer and five model frames.

### Public evidence and scope

`generate_batch` allocates request-owned output tensors, runs the shared loop, and closes every opened row in `finally`. Only after that cleanup does it apply `output[1:]` and each request's alignment (`offline.py:172-217`). `close_row` removes the host record and releases the codec slot (`engine.py:109-111`; `components/spectrostream_graph.py:141-142`). It does not call `model.reset_streams()`. The visible `received` and `generated` counters map to `frames_received` and `frames_generated` (`engine.py:46-53,180-231`). Row allocation and LIFO release give A row 4 (`config.py:28-35`; `engine.py:39-40,66-85`; `components/spectrostream_graph.py:72-85,129-142`).

**Source background · not drawn:** A's codec buffers, `output_codes`, and `last_logits` also remain stored after close. Acquisition, not close, resets the codec and selected model-input fields (`engine.py:96-107`; `components/spectrostream_graph.py:130-139`; `components/depthformer.py:46-77,295-350,377-384,574-594`). Step 2 draws that distinction.

The public tiny test configuration uses four past frames, giving five window slots; the real configuration uses 50 past frames, giving 51 (`tests/unit_test/magenta_rt3/conftest.py:12-25`; `architecture.py:63-64`). The A trace is a constructed illustration, not the public `test_a_reopened_stream_repeats_exactly` trajectory.

**Not expanded in this deep dive:** B's acquisition reset and both attention masks. Steps 2–5 follow those mechanisms on the same row. No Python test, server, model or GPU was run.

### Next

Step 2 lets B acquire row 4. It separates the fields that acquisition resets or overwrites from the A values that remain physically stored.

Sources on `sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa`: `sglang_omni/models/magenta_rt3/config.py:28-35`; `sglang_omni/models/magenta_rt3/offline.py:85-155,172-217`; `sglang_omni/models/magenta_rt3/engine.py:39-40,46-53,66-111,159-231`; `sglang_omni/models/magenta_rt3/components/spectrostream_graph.py:72-85,129-142`; `sglang_omni/models/magenta_rt3/components/depthformer.py:46-77,295-350,377-384,574-594`; `sglang_omni/models/magenta_rt3/architecture.py:63-64`; `tests/unit_test/magenta_rt3/conftest.py:12-25`.
