## Step 1 · Two tokens make four routes

> **In one line:** Each token chooses two experts, so two tokens produce four routes whose original order is not grouped by expert.

### On the stage

- This is a new constructed example with `T=2` tokens and top-k `S=2`. The input `topk_ids=[[0,1],[1,0]]` stores the expert choices. A route is one expert choice. A choice is the first or second pick for a token; the cards label those picks `choice 0` and `choice 1`.
- Token 0 supplies `r0: token 0, choice 0 → E0` and `r1: token 0, choice 1 → E1`. Token 1 supplies `r2: token 1, choice 0 → E1` and `r3: token 1, choice 1 → E0`. Each phase reads one saved route; the token does not write a new route during the animation.
- The original expert order is `E0,E1,E1,E0`, so it is not grouped by expert. The final count is two routes for each expert. These counts reserve the rows used by the next step.
- The closing lines show the exact handoff: `counts [2,2] → expert_offsets [0,2,4]`, using `0+2=2` and `2+2=4`. E0 gets rows 0–1 and E1 gets rows 2–3. The map marks later steps as planned. Blue marks one newly revealed route or count at a time, including the handoff marker. Reduced motion shows the same final records without the reveal animation.

### Formula and symbols

$$R=T\times S,\qquad i=t\times S+s,\qquad c_e=\sum_{i=0}^{R-1}\mathbf{1}[\texttt{topk\_ids}[i]=e]$$

| Symbol | What it means | From where |
|---|---|---|
| $T$ | Input token count | Constructed value 2 |
| $S$ | Expert choices per token, called top-k | Constructed value 2 |
| $R$ | Total route capacity | $T\times S=4$ |
| $i$ | Flattened route index | The route cards `r0` through `r3` |
| $t,s$ | Token index and choice index | Each route card |
| $e$ | Local expert ID | `E0` or `E1` on the stage |
| $c_e$ | Routes selecting expert $e$ | Counting the four cards |
| `topk_ids` | Saved expert choice for each `(token, choice)` pair | The input line on the stage |
| $\mathbf{1}[\cdot]$ | 1 when the condition is true, otherwise 0 | The counting rule above |

### The numbers on the stage

| Flat route | Derivation | Token and choice | Expert |
|---|---|---|---|
| `r0` | $i=0=0\times2+0$ | token 0, choice 0 | E0 |
| `r1` | $i=1=0\times2+1$ | token 0, choice 1 | E1 |
| `r2` | $i=2=1\times2+0$ | token 1, choice 0 | E1 |
| `r3` | $i=3=1\times2+1$ | token 1, choice 1 | E0 |

Thus $R=2\times2=4$, $c_0=2$ for routes `r0,r3`, and $c_1=2$ for routes `r1,r2`. The handoff then computes `0+2=2` and `2+2=4`, producing `expert_offsets=[0,2,4]`. These are counts and row indices, not FLOPs, bytes, latency or a measured speedup.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:109-132` derives token count, top-k and hidden dimensions from the input tensors.
- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:17-47` counts routes per expert and writes the two problem-size records used later.
- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:48-66` computes the offsets shown in the handoff. `cutlass_prepare_moe_input.cuh:71-101` uses `i / topk` to recover the token, shown here as integer division.

**Not expanded in this deep dive:** route maps, problem sizes, strides, GEMM execution, post-reorder, DeepEP, tile scheduling, accuracy and performance. The chapter fixes the standard CUDA path only. No model, checkpoint, kernel or GPU ran.

### Next

Step 2 uses the same counts and shows `expert_offsets=[0,2,4]` becoming two packed row intervals: E0 owns `[0,2)` and E1 owns `[2,4)`.

## Step 2 · Prefix counts become packed row intervals

> **In one line:** Start at zero and add each expert's route count to obtain that expert's first row and the row just after its last.

### On the stage

- Step 1 leaves `counts=[2,2]` and four packed-row slots. The new record is `expert_offsets`, a list of cumulative route counts. It describes row positions, not token values.
- The three offset cards appear one at a time. `offset[0]=0` marks the start of the packed buffer. `offset[1]=0+2=2` closes E0's interval, so E0 owns rows `[0,2)`, namely rows 0 and 1. `offset[2]=2+2=4` closes E1's interval, so E1 owns rows `[2,4)`, namely rows 2 and 3.
- The bracket notation includes the start and excludes the end. Thus `[0,2)` contains two rows, not three. A separate final phase retains `expert_offsets=[0,2,4]` with a blue summary marker. Blue marks one offset at a time before that summary. Reduced motion retains all three cards and the same final line.

### Formula and symbols

$$o_0=0,\qquad o_{e+1}=o_e+c_e,\qquad \texttt{rows}_e=[o_e,o_{e+1})$$

| Symbol | What it means | From where |
|---|---|---|
| $o_e$ | First packed row for expert $e$ | `expert_offsets[e]` on the stage |
| $c_e$ | Routes assigned to expert $e$ | Step 1's counts, both 2 |
| $\texttt{rows}_e$ | Half-open row interval owned by expert $e$ | The two interval cards |
| $[a,b)$ | Includes $a$, excludes $b$ | The plain-language rule on the stage |

### The numbers on the stage

| Card | Substitution | Resulting interval |
|---|---|---|
| `offset[0]` | Initial value $o_0=0$ | Packed rows start at 0 |
| `offset[1]` | $o_1=0+2=2$ | E0 owns `[0,2)`: rows 0 and 1 |
| `offset[2]` | $o_2=2+2=4$ | E1 owns `[2,4)`: rows 2 and 3 |

The last offset is the total live-route count, $2+2=4$. The two GEMM calls later receive only the starts, `expert_offsets[:-1]=[0,2]`; that consumer is named here but executed in Step 5.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:48-66` initializes offset zero, adds each expert's count and stores the inclusive prefix sums.
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:201-248` passes `expert_offsets[:-1]` to both GEMMs and `expert_offsets[-1:]` to intermediate quantization.

**Derived · not drawn:** an expert with $c_e=0$ receives an empty interval $[o_e,o_e)$ with no rows. The prefix loop supports it; this two-expert example has no empty expert.

**Not expanded in this deep dive:** route-map acquisition order, problem sizes, strides, pointer arithmetic, post-reorder, DeepEP, tile scheduling and performance. No model, checkpoint, kernel or GPU ran.

### Next

Step 3 uses these intervals and one constructed valid cursor-acquisition trace to form `c_map=[0,2,3,1]`. It does not promise that the atomic cursor always produces that within-expert order.

## Step 3 · Each route claims a packed row

> **In one line:** Each expert assigns consecutive rows to its routes, and `c_map` remembers the row assigned to each original route.

### On the stage

- Step 2 reserves rows 0–1 for E0 and rows 2–3 for E1. The new record is `c_map`: `c_map[route]` gives that route's packed row. A route's expert comes from Step 1.
- Each expert has a next free row. The source calls this counter a `cursor`. The constructed trace lets `r0` and `r3` claim E0's rows first, then lets `r1` and `r2` claim E1's rows. This order is valid, but the implementation does not guarantee it.
- Each revealed card keeps the route, its original token, its packed row and the expert's next free row. For example, `r3` takes row 1, so E0's next free row changes from 1 to 2 and E0 is full. Blue marks one new route card at a time.
- The final summary has a blue square and reads `c_map=[0,2,3,1]` in original route order `r0,r1,r2,r3`. The packed row order is `r0,r3,r1,r2`. The `gateup_input` layout is FP8 `[4,256]`: two tokens make `2×2=4` rows, and the constructed row width is 256. The stage derives the layout, not computed FP8 values. Reduced motion retains the same records.

### Formula and symbols

For one route in the constructed serial trace:

$$d_i=\texttt{cursor}_{e_i},\qquad \texttt{c\_map}[i]=d_i,\qquad \texttt{cursor}_{e_i}\leftarrow d_i+1$$

The implementation claims the old value and advances the counter with one `atomicAdd`. The formula separates those two effects so the row assignment is visible.

| Symbol | What it means | From where |
|---|---|---|
| $i$ | Original route index | Step 1's `r0` through `r3` |
| $e_i$ | Expert selected by route $i$ | Step 1's saved `topk_ids` |
| $d_i$ | Packed row assigned to route $i$ | The revealed route card |
| $\texttt{cursor}_{e_i}$ | Next free row for expert $e_i$ | Starts at Step 2's `expert_offsets[e_i]` |
| `c_map` | Original-route-to-packed-row map | The final summary |

### The numbers on the stage

| Reveal | Expert and old cursor | Map write | Next free row | Original token |
|---|---|---|---|---|
| `r0` | E0, 0 | `c_map[0]=0` | 1 | token 0 |
| `r3` | E0, 1 | `c_map[3]=1` | 2, interval full | token 1 |
| `r1` | E1, 2 | `c_map[1]=2` | 3 | token 0 |
| `r2` | E1, 3 | `c_map[2]=3` | 4, interval full | token 1 |

Reading the writes in original route order gives `c_map=[0,2,3,1]`. Every assigned row stays inside its expert's interval, and no two routes receive the same row. The packed buffer therefore has four rows in the order `r0,r3,r1,r2`.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `complete_route_maps` in `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:71-102` starts one block-local cursor per expert at `expert_offsets[expert]`. `atomicAdd` returns the destination and advances the cursor. `output_permutation[i]=destination` is the record drawn as `c_map`. `input_permutation[destination]=i/topk` preserves the token identity shown on each card.
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:149-184` allocates `c_map`, names it `src2dst`, allocates the FP8 `gateup_input` with shape `[m*topk,k]`, and calls the pre-reorder.
- `python/sglang/kernels/ops/moe/ep_moe_kernels.py:294-362` reads `src2dst` and writes each valid token row at its destination.

**Derived · not drawn:** the reverse destination-to-token record is called `a_map`. Invalid expert IDs and unused-capacity tail entries are outside this all-valid, full-capacity example. The two independent expert blocks can acquire their rows in another valid within-expert order.

**Not expanded in this deep dive:** `a_map` as a separate stage record, problem sizes, GEMM execution, post-reorder, DeepEP, tile scheduling, quantization arithmetic and performance. No model, checkpoint, kernel or GPU ran.

### Next

Step 4 uses the same two routes per expert to build one three-number problem-size record for each of the two GEMMs.

## Step 4 · Two records describe two GEMMs

> **In one line:** Each expert's route count and the two layer widths form one three-number record for each matrix multiplication.

### On the stage

- Step 1 supplies `counts=[2,2]`. The stage assigns `H=256` values to each gate/up input row and `I=128` values to each down input row. Each expert gets one row containing three whole numbers.
- Ch. 51 Step 6 already used both GEMMs. The recall line says that a GEMM multiplies inputs by weights, then adds the products. The new `problem_sizes` record stores `[outputs per route, routes, products added per output]`.
- The gate/up GEMM makes two I-wide halves called gate and up. Its rule is `[2I,routes,H]`, and the stage computes `I gate + I up = 2×128 = 256`. Both expert rows become `[256,2,256]`: two routes, 256 output values per route, and 256 products added per output.
- The down GEMM returns H-wide outputs. Its rule `[H,routes,I]` produces two `[256,2,128]` rows, so each output now adds 128 products. The final blue square marks this completed second record. On desktop and phones, the closing action asks to locate the data next.
- The phases change one record at a time: shared inputs, the first rule, the first values, the second rule, then the second values. Reduced motion retains both completed records without the reveals.

### Formula and symbols

$$P^{(1)}_e=[2n,c_e,k]=[2I,c_e,H],\qquad P^{(2)}_e=[k,c_e,n]=[H,c_e,I]$$

| Symbol | What it means | From where |
|---|---|---|
| $P^{(1)}_e$ | Gate/up problem-size row for expert $e$ | `problem_sizes1[e]` on the stage |
| $P^{(2)}_e$ | Down problem-size row for expert $e$ | `problem_sizes2[e]` on the stage |
| $e$ | Local expert index | E0 and E1 from Step 1 |
| $c_e$ | Routes assigned to expert $e$ | Step 1's count, 2 for both experts |
| $n$ | Intermediate width, called $I$ on the stage | Constructed value 128 |
| $k$ | Hidden width, called $H$ on the stage | Constructed value 256 |
| $I$ | Intermediate width | The input line on the stage |
| $H$ | Hidden width | The input line on the stage |

### The numbers on the stage

| Record | Substitution | E0 row | E1 row |
|---|---|---|---|
| Gate/up | $[2I,c_e,H]=[2\times128,2,256]$ | `[256,2,256]` | `[256,2,256]` |
| Down | $[H,c_e,I]=[256,2,128]$ | `[256,2,128]` | `[256,2,128]` |

Thus `problem_sizes1=[[256,2,256],[256,2,256]]` and `problem_sizes2=[[256,2,128],[256,2,128]]`. Both have two rows and three columns. These are matrix dimensions, not computed matrix values.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:109-132` derives `k` from the packed first weight and `n` from the packed second weight. In this constructed example, `k=H=256` and `n=I=128`.
- `count_expert_routes` in `python/sglang/kernels/jit/csrc/moe/cutlass_prepare_moe_input.cuh:17-47` writes the count, output width and reduction width for both records. With transposed problem sizes, the count column is 1 and the output column is 0.
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:149-166` calls the preparation routine with `transpose_problem_sizes=True`. `cutlass_w4a8_moe.py:201-248` later passes `problem_sizes1` to the gate/up GEMM and `problem_sizes2` to the down GEMM.

**Derived · not drawn:** both records have dtype `int32` and shape `[E,3]=[2,3]`. The pinned call uses `transpose_problem_sizes=True`, placing the route count in column 1 and the output width in column 0. The stage shows the resulting numbers, not the dtype or flag.

**Not expanded in this deep dive:** strides, matrix start addresses, GEMM arithmetic, post-reorder, DeepEP, CUTLASS tile scheduling, numerical accuracy and performance. The stage derives metadata only. No model, checkpoint, kernel or GPU ran.

### Next

Step 5 keeps these matrix dimensions and adds the stride records and expert offsets that locate each expert's input, weight and output data.

## Step 5 · Layout spacing and matrix starts

> **In one line:** Stride records describe how to walk each matrix, while row offsets and expert IDs choose the first input, weight and output slots.

### On the stage

- Step 4 supplies `H=256`, `I=128` and `expert_offsets[:-1]=[0,2]`. The stage defines a stride as the slots moved for the next index, and a start as the expert's first slot. The footnote limits these to CUTLASS records rather than byte strides or `PyTorch.stride()`. The labels explain `int64` as 64-bit whole numbers and `[2,3]` as two expert rows with three cells each. Every cell in one record has the same fill value.
- The four reveals pair records that alias the same tensor. `a_strides1 = b_strides1` and `a_strides2 = b_strides2` cover inputs and packed weights. `c_strides1 = s_strides13` and `c_strides2 = s_strides2` cover outputs and scales. The labels also define `A1`, `B1` and `C1` as the first slots of the gate/up input, weight and output, `s` as scale, and `e` as the expert ID. Desktop shows the full pairs and roles; phones split the same pairs across two lines.
- The fills come from the matrix widths. Both first-GEMM records use 256, the second input and weight record uses 128, and the second output and scale record uses 256. Blue marks one pair at a time.
- The last reveal computes starts for the gate/up GEMM. A start is an element offset from a tensor's first slot, not a byte address. Dropping the final total 4 from the offsets leaves `start=0` for E0 and `start=2` for E1. E0 therefore keeps `A1`, `B1` and `C1` at their first slots. The `a1` and `out1` lines say that the next row is 256 slots later, so E1's start after two rows is 512 slots later.
- The packed-weight line derives `H×(2I)÷2=H×I` before substituting E1's `1×256×256÷2=32,768`. The stage counts packed int8 slots, with two 4-bit weights in each slot. The input starts at `A1+512`, the packed weight starts at `B1+32,768`, and the output starts at `C1+512`. The input counts FP8 values and the output counts BF16 values. Reduced motion retains these same records and substitutions.

### Formula and symbols

For either two-dimensional grouped GEMM in the pinned standard-CUDA path:

$$o_e=\texttt{expert\_offsets}[e],\qquad a_e=A+o_eK,\qquad b_e=B+\frac{eKN}{2},\qquad out_e=C+o_eN$$

| Symbol | What it means | From where |
|---|---|---|
| $e$ | Local expert ID | E0 or E1 from Step 1 |
| $o_e$ | First packed row for expert $e$, called `start` on the stage | `expert_offsets[:-1]=[0,2]` |
| $K$ | Reduction width | $H=256$ for gate/up, $I=128$ for down |
| $N$ | Output width | $2I=256$ for gate/up, $H=256$ for down |
| $A,B,C$ | First slots of the input, packed weight and output tensors | `a_base_as_int`, `b_base_as_int` and `out_base_as_int` in the source |
| $a_e,b_e,out_e$ | Expert $e$'s first input, packed weight and output slots | `a_offsets`, `b_offsets` and `out_offsets` in the source |
| $\frac{eKN}{2}$ | Packed int8 slots before expert $e$'s weight | Two 4-bit weights share one int8 slot |

For gate/up, $K=H$ and $N=2I$, so the weight rule simplifies to $b_e=B+eHI$. The stage's `b1` line shows this simplification. Its `a1` and `out1` lines apply the other two rules to E1's two-row offset, using 256 slots per row. The plus signs move by elements of each tensor's own type. They do not add a byte count or produce a numeric hardware address.

### The numbers on the stage

| Stride pair | Fill derivation | Cells in each of the two expert rows |
|---|---|---|
| `a_strides1 = b_strides1` | $H=256$ | `[256,256,256]` |
| `c_strides1 = s_strides13` | $2I=2\times128=256$ | `[256,256,256]` |
| `a_strides2 = b_strides2` | $I=128$ | `[128,128,128]` |
| `c_strides2 = s_strides2` | $H=256$ | `[256,256,256]` |

For E0, `start=0` and `e=0`, so all three offsets are zero. For E1 in the gate/up GEMM:

| Matrix start | Substitution | Element offset |
|---|---|---:|
| Input | `A1 + 2×256 = A1+512` | 512 FP8 values |
| Packed weight | `B1 + 1×256×256÷2 = B1+32,768` | 32,768 int8 slots |
| Output | `C1 + 2×(2×128) = C1+512` | 512 BF16 values |

The weight substitution uses $H\times(2I)\div2=256\times256\div2=256\times128=32,768$. These calculations locate slots. They do not run either multiplication.

**Derived · not drawn:** the same source rules give E1's down-GEMM starts. With $K=I=128$ and $N=H=256$, its input starts at `A2+2×128=A2+256`, its packed weight starts at `B2+1×128×256÷2=B2+16,384`, and its output starts at `C2+2×256=C2+512`. The stage leaves this second substitution here so one worked example remains visible at a time.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/quantization/w4afp8.py:213-243` creates the four `int64 [E,3]` records with `torch.full` and assigns the four aliases shown on the stage.
- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:201-248` allocates `c1` and `c2`, then passes `expert_offsets[:-1]`, the problem sizes and the stride records to both grouped GEMMs.
- `python/sglang/kernels/aot/csrc/moe/cutlass_moe/w4a8/w4a8_get_group_starts.cuh:27-34` computes the input, packed weight and output starts from the expert row offset, expert ID, $K$ and $N$.

**Not expanded in this deep dive:** scale-pointer starts, the three-dimensional start path, GEMM arithmetic, post-reorder, DeepEP, CUTLASS tile scheduling, numerical accuracy and performance. The stage derives metadata only. No model, checkpoint, kernel or GPU ran.

### Next

Step 6 keeps the packed-row identities through both GEMMs, then uses `c_map=[0,2,3,1]` and the saved top-k weights to combine four result rows into two token outputs.

## Step 6 · Weighted rows return to their tokens

> **In one line:** Post-reorder follows `c_map` back from each packed result row, multiplies by the saved routing weight, and sums the rows for each original token.

### On the stage

- Step 5 located the matrices. This step uses Step 3's `c_map=[0,2,3,1]` in the reverse direction. For a token's saved choice, `c_map` finds the packed row produced for that choice. `topk_weights=[[0.25,0.75],[0.5,0.5]]` supplies one weight per choice, and `routed_scaling_factor=1` scales the finished sum. Post-reorder is this lookup, weighted FP32 sum and return to the original token order.
- Applying Ch. 51 Step 6's shape chain to this chapter's four routes ends at BF16 `c2 [4,256]`. The four `c2` cards are constructed teaching values, not measured GEMM results. Each card shows only the first of its 256 values: rows 0–3 contain `8,4,0,2`. The other 255 values are unspecified. Desktop labels each value as constructed; the phone header and footnote carry the same boundary.
- One phase reveals one `c2` row. The cards preserve the route and original token: row 0 is `r0→t0`, row 1 is `r3→t1`, row 2 is `r1→t0`, and row 3 is `r2→t1`. Blue marks only the new card. Phones keep the same identities and values in shorter labels.
- Token 0 then reads rows 0 and 2 with weights 0.25 and 0.75, producing first value 2. Token 1 reads rows 3 and 1 with weights 0.5 and 0.5, producing first value 3. Each token gets one output card in original token order. Desktop also spells out the route, row and weight inputs above each equation; phones retain those inputs in the top `c_map` and weight lines and in the four cards.
- The implementation converts each BF16 input value and routing weight to FP32, accumulates in FP32, multiplies the sum by `routed_scaling_factor`, and casts to the output dtype. Here that dtype is BF16. The final record is BF16 `[2,256]` with first values `[2,3]`. `StandardCombineInput` wraps it, and `StandardDispatcher.combine` returns its hidden states to the model's forward path.
- The final phase keeps all four inputs, both equations, the consumer and the completed six-step map. Reduced motion shows the same final records without the reveals. This is the chapter's final step, so it closes the path instead of asking a question for another chapter.

### Formula and symbols

For output element $j$ of token $t$:

$$r=tS+s,\qquad d_{t,s}=\texttt{c\_map}[r]$$
$$z_{t,j}=\sum_{s=0}^{S-1}w_{t,s}\,\operatorname{FP32}(\texttt{c2}[d_{t,s},j])$$
$$\texttt{output}[t,j]=\operatorname{BF16}(\lambda z_{t,j})$$

| Symbol | What it means | From where |
|---|---|---|
| $t,s$ | Original token index and its choice index | Step 1's route records |
| $S$ | Choices per token | Constructed value 2 |
| $r$ | Flat original route index | $tS+s$ |
| $d_{t,s}$ | Packed row for choice $s$ of token $t$ | Step 3's `c_map` |
| $\texttt{c2}[d,j]$ | Element $j$ of packed BF16 result row $d$ | The constructed `c2` cards |
| $w_{t,s}$ | Routing weight for this choice | `topk_weights` on the stage |
| $z_{t,j}$ | FP32 weighted sum before the final scale and cast | `sum_vec` in the source |
| $\lambda$ | `routed_scaling_factor` | Constructed value 1 on the stage |
| $j$ | Position within one 256-value row | The stage evaluates $j=0$, the first value |
| $\texttt{output}[t,j]$ | BF16 hidden-state element in original token order | `output` and then `StandardCombineInput` |

### The numbers on the stage

| Token | Route lookup and weight | First-value substitution | Output first value |
|---|---|---|---:|
| 0 | `r0→c2[0]`, weight 0.25; `r1→c2[2]`, weight 0.75 | $1\times(0.25\times8+0.75\times0)=2$ | 2 |
| 1 | `r2→c2[3]`, weight 0.5; `r3→c2[1]`, weight 0.5 | $1\times(0.5\times2+0.5\times4)=3$ | 3 |

The two calculations produce only `output[0][0]=2` and `output[1][0]=3`. The shape derivation supplies two complete BF16 rows of 256 values each, but this constructed example does not assign their remaining values. `StandardDispatcher.combine` returns the resulting `[2,256]` hidden-state tensor to the model.

### Source and scope

All implementation references use `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445`:

- `python/sglang/srt/layers/moe/cutlass_w4a8_moe.py:250-265` allocates `output` with `empty_like(a)` and passes `c2`, `src2dst`, the saved IDs and weights, and `routed_scaling_factor` to `post_reorder_for_cutlass_moe`.
- `python/sglang/kernels/ops/moe/ep_moe_kernels.py:1344-1389` reads `src2dst` separately for each original token, converts inputs and weights to FP32, accumulates `sum_vec`, applies the routed scale, and stores the output dtype. `ep_moe_kernels.py:1392-1417` launches that post-reorder kernel.
- `python/sglang/srt/layers/quantization/w4afp8.py:302-338` wraps the result in `StandardCombineInput`; `routed_scaling_factor or 1.0` supplies this example's factor of 1.
- `python/sglang/srt/layers/moe/token_dispatcher/standard.py:81-89,304-316` defines `StandardCombineInput` and unwraps it in `combine`. `python/sglang/srt/layers/moe/fused_moe_triton/layer.py:1832-1846,1893-1906` supplies the consumer chain back to the model's forward path.

**Derived · not drawn:** the kernel skips negative and non-local expert IDs. All four IDs in this constructed example are valid local choices, so every route contributes. Empty token sets, padding and dropped routes are outside this example.

**Not expanded in this deep dive:** numeric GEMM execution, the other 255 output values, invalid-route examples, DeepEP, CUTLASS tile scheduling, accuracy and performance. The four first values were chosen for arithmetic, not produced by a model, checkpoint, kernel or GPU.

### Next

This closes the chapter. To check the metadata path, follow one choice through its count, packed interval and `c_map` row, then verify the two GEMM records and the weighted return to that choice's original token. No later tutorial step is linked.
