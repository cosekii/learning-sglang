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

## Step 4 · Two score rows share one decision

> **In one line:** Thinker CFG combines conditional and no-text scores, then copies the guided predictions and commit mask to both branches.

### On the stage

- This is a new constructed example. **CFG** is the operation that uses a with-text row and a no-text row to guide one choice. The second row uses `<uncondition>` with the same image header. Phone and desktop both label the example as new and name Step 3's R1 as the source of the three commits.
- At position p0, the constructed conditional score is $C=3$ and the no-text score is $U=1$. With scale $s=4$ and no rescaling, the guided candidate score is $G=1+4(3-1)=9$. Other candidates are not drawn, so this arithmetic does not claim to redo the full `argmax`.
- Both grids reuse Step 3's first commit set: p0, p1 and p2. Only those three positions turn blue and change from `?·c` to `c` in both branches. The implementation takes `active_ids` and `row_mask` from the conditional branch. It then computes `predicted_ids`, `confidence` and `keep` from the **guided** row, and copies those guided predictions and that keep mask to every second branch. Confidence does not come directly from the conditional row.
- The final frame retains both input rows, the guided arithmetic and the identical three-cell commits. Blue means committed cells only; the guided score is not a fourth blue object. The default scale 1 boundary is also visible: it creates no second row.

### Formula

The displayed candidate uses scalar scores:

$$G=U+s(C-U)$$

The implementation applies the same operation to complete vocabulary rows $\vec C$ and $\vec U$:

$$\vec{\mathcal G}=\vec U+s(\vec C-\vec U),\qquad \vec{\mathcal R}=\vec{\mathcal G}\frac{\operatorname{std}(\vec C)}{\operatorname{std}(\vec{\mathcal G})+10^{-6}},\qquad \vec{\mathcal G}_{\mathrm{out}}=r\vec{\mathcal R}+(1-r)\vec{\mathcal G}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $C,U$ | Conditional and no-text candidate scores at p0 | 3 and 1 | Constructed inputs |
| $\vec C,\vec U$ | Complete conditional and no-text vocabulary rows | Not drawn | Model forward |
| $s$ | Thinker text-guidance scale | 4 | Cookbook example |
| $G$ | Displayed candidate's guided score | 9 | $U+s(C-U)$ |
| $\vec{\mathcal G}$ | Complete guided vocabulary row | Not drawn | $\vec U+s(\vec C-\vec U)$ |
| $r$ | Optional rescale mix | 0 in this example | Constructed setting |
| $\vec{\mathcal R}$ | Complete row after standard-deviation rescaling | Not evaluated | `cfg_rescale` formula |
| $\vec{\mathcal G}_{\mathrm{out}}$ | Final guided row after the optional rescale mix | Equals $\vec{\mathcal G}$ when $r=0$ | Rescale mix |
| $G_{\mathrm{out}}$ | Final score at the displayed candidate | 9 when $r=0$ | The candidate in $\vec{\mathcal G}_{\mathrm{out}}$ |

The standard deviations are across complete vocabulary rows, not across the displayed scalar candidate. With $r=0$, $\vec{\mathcal G}_{\mathrm{out}}=\vec{\mathcal G}$ and the displayed candidate remains $G_{\mathrm{out}}=G=9$.

### The numbers on the stage

| Computation | Result |
|---|---|
| $C-U=3-1$ | 2 |
| $U+s(C-U)=1+4\times2$ | 9 |
| $r=0$ | Keep the guided row without evaluating $\vec{\mathcal R}$ |
| Shared commits | p0, p1 and p2 in both grids |

### Source background · not drawn

The preprocessor creates the second row only when `cfg_scale>1`. It left-pads that row with mask tokens to the conditional length and rejects a longer second row. Both branches share one batched forward. This CFG belongs to the thinker, not the image decoder; Step 6 keeps that second decoder's behavior separate.

### Next

Step 5 removes the image-vocabulary offset from the output IDs and restores the semantic grid.

CFG construction and defaults: `sglang_omni/models/llada2_uni/components/preprocessor.py:52,73-95,504-522,712-728`. Guidance and synchronized commits: `sglang_omni/models/llada2_uni/low_confidence_cfg.py:60-76,84-108,113-145,162-239`. All pin to `sglang-omni@20474df472baf517a77ded5119b028265617a262`.

## Step 5 · Output IDs become an upsampled ID grid

> **In one line:** Subtracting the image offset restores two VQ codes, and nearest-neighbour 2× upsampling repeats their IDs into a larger grid.

### On the stage

- This is a new example built from the public stub decoder test. A **public stub** is a small test replacement, not the real model. Its codes are `[1,2]`; the displayed output IDs 157,185 and 157,186 are constructed by adding the image offset. They are not measured model outputs.
- Each persistent record subtracts `image_token_offset = 157184`: $157185-157184=1$ and $157186-157184=2$. The same two records then move into a 1×2 code grid. The implementation requires exactly $h\times w$ codes; this example has $1\times2=2$.
- Nearest-neighbour upsampling doubles both spatial dimensions. Each code becomes a 2×2 block with the same value. The 1×2 grid therefore becomes a 2×4 **upsampled ID grid**, flattened in row-major order as `[1,1,2,2,1,1,2,2]`. These eight integers are still IDs; the public test records them as `observed.ids`. Desktop also prints the flattened list; phones show the same eight IDs in grid order without a separate flattened-list line.
- The default request follows the same spatial layout: its 32×32 code grid becomes a 64×64 upsampled ID grid with $64\times64=4096$ ID positions. This step stays with that one spatial-grid transformation. Step 6 separately introduces SigVQ's ID-to-feature mapping. Step 7 follows the sampler, and Step 8 covers the output-size multiplier. The fixed 2× nearest upsample is separate from that multiplier.
- The final frame retains the original IDs, both subtractions, the restored code grid, all eight upsampled values and the default ID-position count.

### Formula

$$c_i=o_i-O,\qquad U_{2r,2c}=U_{2r+1,2c}=U_{2r,2c+1}=U_{2r+1,2c+1}=V_{r,c}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $O$ | Image-vocabulary offset | 157,184 | `image_token_offset` |
| $o_i$ | Constructed output ID | 157,185 or 157,186 | $O+1$ or $O+2$ |
| $c_i$ | Restored VQ code | 1 or 2 | Public stub fixture |
| $V$ | 1×2 code grid | `[[1,2]]` | Public stub fixture |
| $U$ | 2×4 nearest-upsampled ID grid | `[[1,1,2,2],[1,1,2,2]]` | Public stub assertion |
| $r,c$ | Row and column indices in the original grid | $r=0$, $c=0$ or 1 | Grid coordinates |

The decoder accepts integer VQ codes from 0 through 16,383 and requires exactly $h\times w$ of them. Values below the offset never reach this grid; values above the VQ range are rejected by the decoder.

### The numbers on the stage

| Computation | Result |
|---|---|
| $157185-157184$ | 1 |
| $157186-157184$ | 2 |
| $1\times2$ IDs | Exact fit; no missing or extra code |
| 1×2 grid, 2× in each direction | 2×4 grid, eight values |
| Default $32\times32$ grid, 2× in each direction | $64\times64=4096$ ID positions |

### Next

Step 6 introduces SigVQ's ID-to-feature mapping. Step 7 follows the separate sampler that updates continuous latents.

Offset removal and exact count: `sglang_omni/models/llada2_uni/merge.py:23-58`. VQ range, reshape and nearest upsampling: `sglang_omni/models/llada2_uni/components/image_decoder.py:206-220,250-255,306-336`. Public stub pipeline: `tests/unit_test/llada2_uni/test_image_decoder.py:428-478`. All pin to `sglang-omni@20474df472baf517a77ded5119b028265617a262`.

## Step 6 · SigVQ turns IDs into feature rows

> **In one line:** The public stub repeats each ID for a test, while real SigVQ uses an embedding and a projector to make one feature row per ID.

### On the stage

- Step 5's eight IDs keep their 2×4 order: `[1,1,2,2,1,1,2,2]`. A **feature row** is a list of numbers for one position. **Public stub** means a small test replacement, not the real model. The stage also states that no model ran.
- In the stub phase, each persistent ID record changes into a repeated test row. ID 1 becomes `[1…1]`, and ID 2 becomes `[2…2]`. The stub repeats the ID itself 16 times. These repeated values are fixture data, not real model features.
- In the real-SigVQ phase, the same mapping appears as `ID → E(ID) → P(E(ID)) → f`. **E** is the embedding that finds the ID's vector. **P** is the projector that transforms that vector. The output $f$ has 4,096 numbers per ID and does not repeat the ID. The stage says that real values need model weights and are not drawn.
- The consumer phase sends all eight feature rows to `positive_caption_features`, the decoder model's feature input. This is the visible handoff from the ID mapping to the decoder.
- The final frame retains the stub rows, the real mapping, the 4,096-value row length and the decoder consumer. It asks how those features guide the decoder sampler rather than explaining that separate mechanism here.

### Formula

$$f_i=P(E(u_i)),\qquad f_i\in\mathbb{R}^{4096}$$

The public test replacement uses a different, explicit fixture:

$$f_i^{\mathrm{stub}}=[\underbrace{u_i,\ldots,u_i}_{16\text{ values}}]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $u_i$ | One upsampled ID | 1 or 2 | Step 5's public stub IDs |
| $E$ | Embedding that finds an ID's vector | Named in the real mapping | `prior_token_embedding` |
| $P$ | Projector that transforms the vector | Named in the real mapping | `prior_projector` |
| $f_i$ | Real feature row for that ID | 4,096 values; numeric contents not drawn | `SigVQ(inner_dim=4096)` |
| $f_i^{\mathrm{stub}}$ | Test replacement row | The ID repeated 16 times | Public stub function |

### The numbers on the stage

| Input or output | Count and meaning |
|---|---|
| `[1,1,2,2,1,1,2,2]` | Eight input IDs in the same 2×4 order as Step 5 |
| `1→[1…1]`, `2→[2…2]` | Stub rows with 16 repeated values per ID |
| $f_i\in\mathbb{R}^{4096}$ | Real SigVQ produces 4,096 numbers per ID, not repeated IDs |
| Eight feature rows | The rows handed to `positive_caption_features` |

### Not expanded in this deep dive

The stage does not invent real feature values or run the model. The decoder sampler belongs to Step 7, and VAE decoding belongs to Step 8. Decoder-turbo and the decoder's own CFG calculation stay outside this step.

### Next

Step 7 follows the separate sampler that consumes these feature rows and updates continuous latents.

SigVQ embedding and projection: `sglang_omni/models/llada2_uni/components/sigvq.py:33-44`. Feature construction and decoder input: `sglang_omni/models/llada2_uni/components/image_decoder.py:206-220,323-367`. Public stub fixture: `tests/unit_test/llada2_uni/test_image_decoder.py:428-478`. All pin to `sglang-omni@20474df472baf517a77ded5119b028265617a262`.

## Step 7 · The sampler updates working numbers

> **In one line:** The normal sampler uses feature-guided predictions to update its working numbers once between each pair of time points.

### On the stage

- This is a constructed example. Each $z$ is one number standing for all the working values; the implementation calls those values the **latents**. The **sampler** is the loop that repeatedly updates $z$. The stage says that no model ran.
- The original times $r$ are $0$, $1/2$ and $1$. The displayed mapping $t=r/(r+6-6r)$ turns them into mapped times $0$, $1/7$ and $1$. Thus the two intervals have different lengths: $1/7$ and $6/7$.
- The model card keeps Step 6's eight feature rows visible. For each call, those rows, the current $z$ and the current $t$ enter the decoder model. Its output $v$ is the predicted change per time unit. The constructed model returns $v=7$ in both calls; this is not a measured model output.
- The persistent fields change in order. First $v_0$ changes from `?` to 7, then $z_1$ becomes $0+(1/7)\times7=1$. Next $v_1$ becomes 7, then $z_2$ becomes $1+(6/7)\times7=7$. The final point is point 2 with original time 1, $t_2=1$ and $z_2=7$.
- The default card computes $50-1=49$ updates. Each pair of neighbouring time points produces one Euler update: the displayed subtraction-and-multiply rule is that Euler update. The final frame retains both model calls, both calculations, the final point and this default count, then asks what turns $z_2$ into pixels.

### Formula

$$t=\frac{r}{r+6-6r},\qquad z_{k+1}=z_k+(t_{k+1}-t_k)v_k$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $r$ | Original time before the displayed mapping | 0, $1/2$, 1 | Constructed three-point grid |
| $t$ | Mapped time used by the sampler and model | 0, $1/7$, 1 | $r/(r+6-6r)$ |
| $k$ | Zero-based update index | 0, then 1 | The two neighbouring pairs |
| $z_k$ | Working values before update $k$ | $z_0=0$, $z_1=1$, $z_2=7$ | Initial constructed value, then the previous update |
| $v_k$ | Predicted change per time unit | 7 in both calls | Constructed decoder-model output |
| $t_{k+1}-t_k$ | Length of the current interval | $1/7$, then $6/7$ | Neighbouring mapped times |

### The numbers on the stage

| Point or update | Substitution | Result |
|---|---|---:|
| Point 0 | Original $r=0$ maps to $0/(0+6-0)$ | $t_0=0$, $z_0=0$ |
| Point 1 | Original $r=1/2$ maps to $(1/2)/(1/2+6-3)$ | $t_1=1/7$ |
| Model call 1 | Features, $z_0=0$ and $t_0=0$ enter the constructed model | $v_0=7$ |
| Update 1 | $z_1=0+(1/7-0)\times7$ | 1 |
| Model call 2 | Features, $z_1=1$ and $t_1=1/7$ enter the constructed model | $v_1=7$ |
| Update 2 | $z_2=1+(1-1/7)\times7=1+(6/7)\times7$ | 7 |
| Default | 50 points have $50-1$ neighbouring gaps | 49 updates |

Normal decoding requires at least two time points. Two points produce one gap and one model call; one point is rejected. The public sampler-count test checks the two-point case.

### Source background · not drawn

The implementation starts `initial_latents` from random noise and uses the feature rows as `positive_caption_features`. It also creates zero-filled negative features. Normal mode uses decoder CFG scale 1 and a norm cap before returning the velocity. The two coefficients `6` in the time map are fixed by the pinned implementation; this deep dive does not cover their design rationale. Those full-tensor operations, the random values and the 16-channel shape are outside this scalar picture. The displayed $v=7$ and $z$ values are constructed arithmetic, not model or sampler output.

### Not expanded in this deep dive

Decoder-turbo uses a different sampler and fresh noise at each iteration. Its formula, the normal decoder's full CFG calculation and the solver's tolerance settings stay outside this step. Step 8 covers VAE decoding.

### Next

Step 8 scales and shifts the final sampler output, then follows the VAE as it produces pixels and the requested image size.

Normal time mapping and Euler sampling: `sglang_omni/models/llada2_uni/components/transport.py:25-54`. Feature-guided velocity model and sampler handoff: `sglang_omni/models/llada2_uni/components/image_decoder.py:35-111,323-367`. Default 50 points: `sglang_omni/models/llada2_uni/components/image_decoder.py:113-158`; `docs/cookbook/llada2_uni.md`. Public call-count and validation tests: `tests/unit_test/llada2_uni/test_image_decoder.py:399-428`. All pin to `sglang-omni@20474df472baf517a77ded5119b028265617a262`.

## Step 8 · The VAE returns an image

> **In one line:** The VAE decodes the scaled and shifted sampler output, then the pipeline turns its channels into image bytes.

### On the stage

- Step 7's constructed $z_2=7$ stays on screen. A **VAE** is the picture decoder that turns these working numbers into image channels. A **pixel** is one coloured dot. The stage uses the public stub VAE, not a real model run. The caption defines the **caller** as the code that asks for the image.
- The public stub sets scaling factor $s=2$ and shift factor $b=3$. The first card calculates the VAE input $\ell=7/2+3=6.5$. This substitution continues Step 7's constructed scalar example; the public test does not assert this particular scalar.
- The decode card adds a second constructed VAE input, 99, as probe B beside probe A's 6.5. Both probes produce the same three colour values $a=[-2,0,2]$. This pair demonstrates the public stub's constant-output rule. A real VAE's output depends on its input and weights.
- **Clamping** replaces values outside an interval with the nearest boundary. The next card applies $q=\operatorname{clamp}((a+1)/2,0,1)$ and displays the boundary mappings $-0.5\to0$ and $1.5\to1$. The final triple is $[0,0.5,1]$. The middle value stays 0.5.
- The pixel card names pixel $(0,0)$ of the toy image. A pixel is one coloured dot, and each colour byte is a whole number from 0 to 255. The displayed middle channel gives $0.5\times255=127.5$, which becomes byte 127. The final triple is $(0,127,255)$, with an actual-colour swatch on desktop. This value and the 32×16 toy image size match the public test assertion.
- The size card uses $W=w\times16\times m$ and $H=h\times16\times m$. The literal 16 is the base number of pixels per semantic-grid cell along each axis. With the default $m=2$, $16\times2=32$ matches Step 1's 32-pixel cell edge. The toy dimensions appear first: $h=1,w=2,m=1$ gives 32×16 pixels. The default dimensions appear next: $h=w=32,m=2$ gives 1024×1024 pixels. The closing line gives the caller the image.

### Formula

$$\ell=\frac{z_2}{s}+b,\qquad q_i=\operatorname{clamp}\left(\frac{a_i+1}{2},0,1\right),\qquad c_i=\left\lfloor255q_i\right\rfloor$$
$$W=w\times16\times m,\qquad H=h\times16\times m$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $z_2$ | Final constructed sampler value | 7 | Step 7 |
| $s,b$ | VAE scaling and shift factors | 2 and 3 | Public stub configuration |
| $\ell$ | Scaled and shifted VAE input | 6.5 | $7/2+3$ |
| $a_i$ | Raw channel $i$ from the stub VAE | $-2,0,2$ | Public stub `vae_decode` |
| $q_i$ | Normalized channel after clamping | $0,0.5,1$ | $(a_i+1)/2$ |
| $c_i$ | 8-bit colour byte | $0,127,255$ | $\lfloor255q_i\rfloor$, matching the public assertion |
| $h,w$ | Semantic grid height and width | Toy 1 and 2; default 32 and 32 | Step 5 and the decoder |
| 16 | Base pixels per semantic-grid cell along each axis | $16\times2=32$ matches Step 1's default cell edge | Decoder dimension rule |
| $m$ | Output resolution multiplier | Toy 1; default 2 | Public stub and decoder default |
| $W,H$ | Image width and height in pixels | Toy 32 and 16; default 1,024 and 1,024 | Dimension rule |

### The numbers on the stage

| Operation | Substitution | Result |
|---|---|---:|
| Scale and shift | $\ell=7/2+3$ | 6.5 |
| Stub independence | Probe A has 6.5; constructed probe B has 99 | Both give $[-2,0,2]$ |
| Normalize and clamp red | $\operatorname{clamp}((-2+1)/2,0,1)=\operatorname{clamp}(-0.5,0,1)$ | 0 |
| Normalize and clamp green | $\operatorname{clamp}((0+1)/2,0,1)$ | 0.5 |
| Normalize and clamp blue | $\operatorname{clamp}((2+1)/2,0,1)=\operatorname{clamp}(1.5,0,1)$ | 1 |
| Convert to bytes | $\lfloor255\times(0,0.5,1)\rfloor$ | $(0,127,255)$ |
| Toy width | $W=2\times16\times1$ | 32 px |
| Toy height | $H=1\times16\times1$ | 16 px |
| Default width and height | $W=H=32\times16\times2$ | 1,024 px each |

**Derived · not drawn:** the complete triple before clamping is $[-0.5,0.5,1.5]$. The stage displays only the two outer mappings and the final triple.

The clamp has a boundary rule too: a normalized value below 0 becomes 0, and one above 1 becomes 1. The displayed $-0.5$ and $1.5$ exercise both boundaries. The public test asserts $(0,127,255)$. For its middle channel, $0.5\times255=127.5$ is truncated to 127, not rounded to 128.

### Implementation boundary · not drawn

The public test uses seeded noise and a model that returns ones, so its full-tensor VAE input differs from this scalar $z_2$ chain. The stage reuses the stub's scale, shift and constant raw channels to show the later operations. The public assertions cover the toy image size and pixel triple, not this constructed 6.5 substitution.

The real VAE loads weights and decodes the full VAE input tensor. This step does not cover those weights, the VAE architecture, PNG encoding or serial offload. It does not run the public Python test, a model or a GPU.

### Next

Ch. 40 uses this single-image decoder as one stage in the interleaved variant. Its first step answers the stage's new question: before that work starts, the adapter compares a $3F+2$ admission estimate with dispatch capacity. Later steps follow two completed frames without repeating this chapter's mask filling or decoder sampling.

VAE scaling, shifting, channel conversion and return: `sglang_omni/models/llada2_uni/components/image_decoder.py:321-322,360-377`. Public stub values and image assertions, read not run: `tests/unit_test/llada2_uni/test_image_decoder.py:428-478`. Both pin to `sglang-omni@20474df472baf517a77ded5119b028265617a262`.
