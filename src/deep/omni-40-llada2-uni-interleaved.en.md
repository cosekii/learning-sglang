## Step 1 · Estimate the admission cost

> **In one line:** Before starting a request, the server compares a $3F+2$ dispatch estimate with its capacity.

### On the stage

- The input card varies `max_frames`, written $F$, under the same dispatch cap of 32. A **frame** is one requested picture. A **dispatch** is one job sent to a stage. **PREPARE** sets up the request, **THINK** writes text or image IDs, and **DECODE** is the Ch. 39 picture decoder that turns those IDs into a PNG.
- The formula card expands the estimate into one prepare, a text THINK, image THINK and PNG DECODE for each declared frame, and one closing text THINK. The three terms reduce to $3F+2$. On phones, the two THINK labels shorten to `text` and `image`, and the closing text THINK shortens to `close`.
- Three independent records start with `estimate = ? · decision = pending`. The public fixture changes to 11 and starts prepare. The default configuration changes to 32 and passes. The public rejection changes to 35 and is rejected. Only the record changing in the current phase is blue.
- The closing line and footnote bound the claim: this is an upfront admission estimate, not a worst-case dispatch bound. A partial image result keeps the image phase active and can require another THINK dispatch.

### Formula

$$E(F)=1+3F+1=3F+2$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $F$ | Declared maximum picture count | 3, 10 and 11 | `max_frames` in three independent cases |
| $E(F)$ | Upfront admission estimate in dispatches | 11, 32 and 35 | `LLaDA2UniUMMAdapter.phases_needed` |
| 1 | One prepare and one closing text THINK | Two jobs outside the per-frame group | Adapter estimate rule |
| 3 | Text THINK, image THINK and PNG DECODE per frame | Three jobs per declared frame | Adapter estimate rule |

### The numbers on the stage

| Independent case | Substitution | Comparison and result |
|---|---|---|
| Public three-frame fixture | $E(3)=3\times3+2=11$ | $11\leq32$; start prepare |
| Default ten-frame configuration | $E(10)=3\times10+2=32$ | $32\leq32$; pass |
| Public eleven-frame rejection | $E(11)=3\times11+2=35$ | $35>32$; reject before prepare |

The public test uses `max_frames=11` to check the error containing `needs 35 phases`. The fixture with `max_frames=3` can close after two frames. The initial estimate still uses its declared cap of three.

### Scope · not drawn

The estimate does not guarantee completion within 32 dispatches. `advance_image` accepts a partial grid and requests the remainder, so several image THINK jobs can serve one frame. The controller decrements `remaining_dispatches` when it actually dispatches work. No elapsed time is measured.

### Next

The accepted fixture starts with a text THINK. Step 2 separates text 71 from the exact header that opens the first 2×3 image grid.

Estimate and admission: `sglang_omni/models/llada2_uni/umm.py:72-75,98-120`. Partial image results: `sglang_omni/models/llada2_uni/interleaved.py:339-376`. Actual dispatch accounting: `sglang_omni/pipeline/umm.py:565-579,650-659`. Defaults and cap: `sglang_omni/models/llada2_uni/interleaved.py:24-32`; `sglang_omni/models/llada2_uni/config.py:174-194`. Public fixtures, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:109-111,145-151,154-203,227-228`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 2 · Parse the exact image header

> **In one line:** Text 71 precedes a strict four-token header whose dimensions open six empty image cells.

### On the stage

- The public first THINK returns `[71,10,22,23,12]`. The **image header** is the last four IDs: **SOI** (`<|image|>`, start of image), reserved height, reserved width and **BOI** (`<boi>`, begin image). Text 71 sits outside that header and is emitted first.
- One persistent header record changes from raw IDs to `suffix = SOI/H/W/BOI ✓`, then to height and width, parsed text with `remaining = 6`, and finally both budget checks and `phase = image`. The suffix check requires BOI at the end and exactly `SOI/H/W/BOI` from the last SOI. The public tokenizer maps 10 to SOI, 22 to `<|reserved_token_2|>` and 23 to `<|reserved_token_3|>`, so $H=2$ and $W=3$. ID 12 is BOI.
- Six persistent empty cells appear from $2\times3$. The state becomes `phase = image` with `remaining = 6`. The budget line checks both the independent grid ceiling and the image-generation budget, including one later EOI position.

### Formula

$$N=H\times W,\qquad N\leq G,\qquad N+1\leq B$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $H,W$ | Image-grid height and width | 2 and 3 | Reserved IDs 22 and 23 in the public fixture |
| $N$ | Required image-token cells | 6 | $2\times3$ |
| $G$ | Independent grid-size ceiling | 4,096 | `max_image_tokens` default |
| $B$ | Image-phase generation budget | 1,500 | `image_max_new_tokens` default |
| 1 | Position reserved for the state-appended end-of-image marker | One beyond the six generated IDs | `interleaved.py:339-379` |

### The numbers on the stage

| Check | Substitution | Result |
|---|---|---|
| Grid cells | $N=2\times3$ | 6 empty cells |
| Grid ceiling | $6\leq4,096$ | Pass |
| Generation budget | $6+1\leq1,500$ | Pass; seven positions fit |

The default image-generation budget is stricter than the independent 4,096-token grid ceiling: at most 1,499 grid cells fit once EOI is included. That derived limit is not drawn.

### Implementation boundary · not drawn

A text result without terminal BOI closes the answer instead of opening an image. Malformed headers are rejected rather than repaired. The stage does not introduce those alternate branches or the separate partial-image fixture.

### Next

Step 3 fills those six cells from one public image result, then shows the state appending the end-of-image marker after the grid is complete.

Header parsing and state creation: `sglang_omni/models/llada2_uni/interleaved.py:109-152,241-336`. Limits: `sglang_omni/models/llada2_uni/interleaved.py:24-42,287-296`. Public tokenizer and fixture, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:22-48,77-114`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 3 · Complete the grid, then append EOI

> **In one line:** Six generated IDs fill the grid before the state appends a separate end-of-image marker.

### On the stage

- The image-result record changes from `pending` to the public six-ID result. This UMM fixture supplies all six IDs in one result: 157184, 157185, 157186, 157187, 157188 and 157189. The separate 2+4 state-machine fixture is not mixed into this picture.
- Six persistent grid cells change from `?` to those IDs together. `remaining` then changes from 6 to 0. The grid count, not a sampled stop token, ends the image phase.
- The EOI record changes from `not appended` to `state appends EOI = <|/image|> = 11`. **EOI** is the end-of-image marker. The state appends it to the prompt after the grid completes; the model did not emit it as part of this image result.
- Finally `emit_frame` changes from false to true. The UMM adapter reads that flag and queues the completed frame for PNG `DECODE`. This is not emission to the caller. Only the record changing in the current phase is blue.

### Formula

$$r_0=6,\qquad r_1=r_0-6=0$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $r_0$ | Remaining image cells before the result | 6 | Step 2's $2\times3$ header |
| 6 | IDs delivered by this public image result | 157184 through 157189 | UMM fixture |
| $r_1$ | Remaining cells after all six arrive | 0 | $6-6$ |
| EOI | State-appended end-of-image marker | ID 11 in the public tokenizer | `advance_image` |

### The numbers on the stage

| Record | Before | After |
|---|---|---|
| Image result | `pending` | Six IDs, 157184 through 157189 |
| Grid | Six `?` cells | Six filled cells |
| Remaining | 6 | $6-6=0$ |
| Prompt suffix | Header and six generated IDs | Header, six generated IDs, then state-appended EOI 11 |
| `emit_frame` | false | true; the UMM adapter queues this frame for PNG `DECODE`, not for the caller |

EOI does not occupy one of the six generated grid cells. It enters the retained prompt afterward. Step 2's `6+1` budget accounts for that additional position.

### Implementation boundary · not drawn

Another public state-machine test returns two IDs and then four. This step deliberately uses the UMM fixture's single six-ID result instead. Image-offset removal, SigVQ, sampling and VAE decoding stay in Ch. 39.

### Next

This is the current last implemented step. The completed frame is ready, but no later step is linked yet.

Image accumulation, grid completion and EOI append: `sglang_omni/models/llada2_uni/interleaved.py:339-405`. Flag consumer: `sglang_omni/models/llada2_uni/umm.py:132-134,157-164`. Public six-ID UMM fixture, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:154-203`. Separate partial-result fixture used only to verify the scope boundary: `tests/unit_test/llada2_uni/test_interleaved.py:77-115`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.
