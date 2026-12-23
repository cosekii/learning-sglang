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

This is the current last implemented step. The six cells are ready, but no later step is linked yet.

Header parsing and state creation: `sglang_omni/models/llada2_uni/interleaved.py:109-152,241-336`. Limits: `sglang_omni/models/llada2_uni/interleaved.py:24-42,287-296`. Public tokenizer and fixture, read not run: `tests/unit_test/llada2_uni/test_interleaved.py:22-48,77-114`. All pin to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.
