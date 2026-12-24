## Step 1 · Require one source, not an output size

> **In one line:** This editing route accepts one source and no requested output dimensions, leaving the processed source to determine the output grid.

### On the stage

- Case A carries the public computational fixture's generated `source.png`, sized 1600×200, and its instruction `make it green`. The route is explicitly `/v1/images/edits`; this is not a rule for every image request. Case A reuses public inputs, while its route acceptance is derived from pinned code rather than an HTTP fixture run.
- The source's long-to-short side ratio is derived on stage as $1600\div200=8:1$. A separate line names the rule that selects a candidate grid before any resize or crop: candidate grids have a long-to-short ratio of at most 4:1. Phones shorten this to `grid long:short ≤ 4:1` or `网格长短边比 ≤ 4:1`, preserving the measured quantity. The output grid remains unknown; this slide does not claim that it is 8:1 or 4:1.
- The same request record changes from `source count = unchecked` to `exactly one source ✓`, then from unknown dimension fields to `size, width, height = absent ✓`, and finally to `accepted · output grid = source-derived ?`. On phones, the last line shortens to `accepted · size absent ✓ · grid = ?`. Blue marks only the current change.
- Two separate constructed counterexamples preserve A's other fields. B adds `size=1024×1024` and appears first; C then adds a second source. Each persistent card says `HTTP 400 = rejected · no model run`, so the explanation remains visible in the final phase.

### Formula

$$A=\frac{\text{long source side}}{\text{short source side}}=\frac{1600}{200}=8,\qquad A>L=4$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $A$ | Source long-to-short side ratio | 8:1 | Public generated `source.png` |
| $L$ | Maximum long-to-short ratio among candidate grids | 4:1 | Edit preprocessing rule |
| 1600, 200 | Source width and height in pixels | $1600/200=8$ | Public computational fixture |

### The numbers on the stage

| Case | Input change | Result before the model |
|---|---|---|
| A · public inputs, derived route result | One 1600×200 source; no `size`, `width` or `height` | Accepted; output grid pending |
| B · constructed dimension rejection | A plus `size=1024×1024` | HTTP 400; no model run |
| C · constructed source-count rejection | A plus a second source | HTTP 400; no model run |

Candidate selection happens before proportional resize and center crop. This step deliberately does not name the selected candidate or the final dimensions.

### Scope · not drawn

The route accepts exactly one `image`/`image[]` upload or one `url`/`url[]` reference. The stage uses `image = source.png`, the upload spelling. The public computational fixture starts after transport with an `OmniRequest` and manually supplied encoder and thinker outputs; the separate public HTTP fixture stops at a recording coordinator. Neither fixture executes the whole multipart-to-model-to-response chain. Response count, streaming, base64, other editing controls, token usage and PNG bytes belong to later steps and are not introduced here.

### Next

The next implementation unit selects the candidate grid before proportional resize and center crop, then derives the source patch grid. This draft currently implements only Step 1, so it does not expose a working Step 2 link.

Route validation and HTTP 400 paths: `sglang_omni/serve/openai_api.py:430-550,616-654`. Candidate-grid aspect limit: `sglang_omni/models/llada2_uni/components/preprocessor.py:211-288`. Public source and instruction, read not run: `tests/unit_test/llada2_uni/test_image_decoder.py:612-760`. Public transport fixtures, read not run: `tests/unit_test/serve/test_image_generation_api.py:45-208,271-289`. Route contract: `docs/cookbook/llada2_uni.md:113-218`. All pin to `sglang-omni@57ee4bc02f7374133b087ce653362c378c68421e`.
