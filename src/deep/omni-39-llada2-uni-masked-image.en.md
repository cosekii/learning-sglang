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
