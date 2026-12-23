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

## Step 3 · Confidence and quotas fill the grid

> **In one line:** The threshold and quotas commit all six cells in three rounds, with three in the first round.

### On the stage

- The same six cells now carry both their predicted label and a constructed confidence. `?·c0` means the code is predicted but the cell is still masked; `c0` means the code has been committed. **Confidence** is the winning code's probability after the candidate scores become probabilities.
- A round commits every remaining cell with confidence strictly greater than 0.95, plus enough top-ranked remaining cells to meet that round's quota. Exactly 0.95 would not pass the threshold.
- The schedule allows four rounds. Since $\operatorname{divmod}(6,4)=(1,2)$, the quotas are 2, 2, 1 and 1. These are minimum selections, not exact counts when the threshold selects more cells.
- In round 1, confidences 0.99, 0.97 and 0.96 all pass the threshold, so three cells commit instead of only the quota's two. In round 2, the top two remaining cells have 0.40 and 0.30, so the quota commits both below the threshold. Round 3 commits the last cell at 0.20.
- With no masked cells left, the loop stops after three rounds rather than using the fourth. The final frame retains every committed cell and all three log rows: R1 `p0,p1,p2=3`, R2 `p3,p4=2` and R3 `p5=1`, followed by `3<4 rounds`.

### Formula

$$b=\left\lfloor\frac{B}{S}\right\rfloor,\quad r=B\bmod S,\quad q_k=b+\mathbf{1}[k<r],\quad k=0,\ldots,S-1$$
$$K_k=\operatorname{TopQ}(R_k,q_k)\cup\{i\in R_k:c_i>\tau\}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $B$ | Cells in the constructed block | 6 | Step 2 grid |
| $S$ | Maximum scheduled rounds | 4 | Constructed `dllm_steps` |
| $b$ | Base quota shared by every round | 1 | $\lfloor6\div4\rfloor$ |
| $r$ | Rounds that receive one extra selection | 2 | $6\bmod4$ |
| $k$ | Zero-based round index | 0, 1, 2, 3 | Implementation `range(steps)` |
| $q_k$ | Minimum cells selected in round $k$ | 2, 2, 1, 1 | $\operatorname{divmod}(6,4)$ |
| $R_k$ | Cells still masked at the start of round $k$ | Shrinks from six to zero | Current grid |
| $c_i$ | Confidence of cell $i$ | 0.99, 0.97, 0.96, 0.40, 0.30, 0.20 | Constructed values |
| $\tau$ | Strict confidence threshold | 0.95 | Implementation default |
| $\operatorname{TopQ}$ | The $q_k$ highest-confidence cells still in $R_k$ | Top 2, 2, 1, 1 before the threshold union | `confidence.topk(q_k)` |
| $K_k$ | Cells committed in round $k$ | 3, then 2, then 1 | Top-q union threshold |

### The numbers on the stage

| Round | Rule applied | Committed cells | Remaining |
|---|---|---|---:|
| 1 | Top 2, union all confidences $>0.95$ | p0, p1, p2 | 3 |
| 2 | Top 2 remaining: 0.40 and 0.30 | p3, p4 | 1 |
| 3 | Last one: 0.20 | p5 | 0; stop before round 4 |

If $R_k=\varnothing$, there is no top-q selection and the loop has already stopped. If two remaining cells tie at 0.99 with $q_k=1$, the pinned code adds no secondary index sort; this tutorial does not claim which tied index `torch.topk` will return. The six displayed confidences are distinct, so their membership order is unambiguous. The implementation can also finish before `dllm_steps`; that parameter is not a total model-forward count.

### Next

Step 4 compares a conditional and a no-text score row, then applies one shared commit decision to both CFG branches.

Quota, threshold and early stop: `sglang_omni/models/llada2_uni/low_confidence_cfg.py:26,66-83,112-146`. All pin to `sglang-omni@20474df472baf517a77ded5119b028265617a262`.
