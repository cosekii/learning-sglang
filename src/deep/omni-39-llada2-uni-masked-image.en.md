## Step 1 · One request needs 1,024 image tokens

> **In one line:** The default image size produces a 32×32 token grid, and three active jobs turn those tokens into an image.

### On the stage

- The persistent request record starts as `POST /v1/images/generations` with `size = 1024 × 1024` and unknown grid and token fields. This chapter follows normal text-to-image generation, so the caller supplies text but no source image.
- One grid cell covers 32×32 pixels. The division gives $1024\div32=32$ in each direction, and the same request record changes its grid field from `? × ?` to `32 × 32`. A **masked cell** is a blank cell waiting for a code. An **image token** is that cell's code.
- The token card derives $32\times32=1,024$ image tokens, and the request record changes `max_new_tokens` from `?` to `1,024`. This is the generation budget set by the preprocessor, not a claim that the model must make 1,024 separate forward passes.
- The diagram selects the **image-producing branch** of the route. The blue token-budget pill moves from `preprocessing` to `thinker` and then `image_decode`. It disappears at `image_encoder`, which is marked `SKIP` because there is no source image. The sibling `decode` branch produces text and is not drawn; this slide does not claim that only three stages run in the full graph.
- The final frame keeps the transformed request record, grid, token count, masked-cell definition and selected branch, then asks whether 1,024 tokens require 1,024 forward passes.

### Formula

$$h=\frac{H}{32},\qquad w=\frac{W}{32},\qquad N=h\,w$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $H,W$ | Requested image height and width | 1,024 pixels each | Default request |
| $h,w$ | Semantic-grid rows and columns | 32 each | $H\div32$ and $W\div32$ |
| $N$ | Generated image-token budget | 1,024 | $h\times w$ |

### The numbers on the stage

| Computation | Result |
|---|---|
| $1024\div32$ | 32 rows |
| $1024\div32$ | 32 columns |
| $32\times32$ | 1,024 image tokens |

### Route and budget background · not drawn

The preprocessor writes `grid_h` and `grid_w`, appends the image header and replaces `max_new_tokens` with $N$. Its normal route also checks that the conditional prompt and these $N$ tokens fit the configured 8,192-token context. The general 2,048-token default does not cap this normal image request. This step draws the grid calculation, not that separate context check.

### Next

The chapter replaces the large grid with a constructed six-cell grid and counts how many positions one forward scores.

Route: `sglang_omni/models/llada2_uni/config.py:244-287`; `sglang_omni/models/llada2_uni/request_builders.py:418-425`. Grid, request validation and token budget: `sglang_omni/models/llada2_uni/components/preprocessor.py:98-143,445-446,488-535,669-677`. Public request guide: `docs/cookbook/llada2_uni.md`. All pin to `sglang-omni@20474df472baf517a77ded5119b028265617a262`.

## Step 2 · One forward gives every cell a code

> **In one line:** One forward produces a predicted code for every masked cell at the same time.

### On the stage

- This is a constructed 2×3 grid with positions `p0` through `p5`. Every cell begins as `?`, the masked state introduced in Step 1. The labels `c0` through `c5` are constructed code labels, not output-ID arithmetic.
- The forward card represents one model forward. At the scoring phase, all six persistent cells change from `?` to their code labels together. Each position receives its own candidate scores and a predicted code; the model does not finish one cell before scoring the next.
- The Step 1 reminder applies the same operation to the default request's 1,024 positions. The blue highlight marks the current action, while scored cells keep their blue fill.
- The final frame retains the six changed cells, the single-forward card and the Step 1 connection, then asks which predictions may be written into the grid.

### Formula

$$L=F(M_0,\ldots,M_5),\qquad P_i=\operatorname{argmax}(L_i)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $F$ | One thinker forward that produces logits | One call | Step 2 mechanism |
| $M_i$ | Masked state at position $i$ | `?` at positions p0–p5 | Constructed input |
| $L_i$ | Candidate-score row at position $i$ | Six rows, one per cell | Forward output |
| $P_i$ | Highest-scoring code selected by `argmax` | Code labels `c0`–`c5` | Constructed predictions |

### The numbers on the stage

| Input | One forward produces |
|---|---|
| Six masked cells at p0–p5 | Six predictions, labelled `c0`–`c5`, in the same scoring phase |
| Step 1's default grid | The same parallel operation over 1,024 positions |

### Scope · not drawn

The implementation predicts output vocabulary IDs. This step uses simple code labels and deliberately leaves the image-token offset and output-ID conversion to Step 5. The next step decides which predicted cells are written; a prediction alone does not commit every cell.

### Next

The chapter's next step attaches confidence values to these predictions and applies a quota and threshold.

Parallel position logits and `argmax` predictions: `sglang_omni/models/llada2_uni/low_confidence_cfg.py:51-59,78-87,112-125`. `argmax` means choosing the highest-scoring vocabulary ID at each position. All pin to `sglang-omni@20474df472baf517a77ded5119b028265617a262`.
