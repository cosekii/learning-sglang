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
