## Step 1 · Uneven answers add three padding cells

**One sentence.** Three responses contain 9 real tokens, so a rectangular batch with four columns needs 12 cells and adds 3 padding cells.

### On the stage

- Rows A, B and C contain 2, 3 and 4 real response tokens. Blue cells keep their row identities, such as A0 and A1.
- The horizontal axis is response position. The rows move into shared columns, and the bracket marks $T=\max(2,3,4)=4$.
- Grey dashed cells are padding: cells added to make every row length $T$. A receives two and B receives one; C needs none.
- The count is for one input tensor, not the reward and value tensors together. The final balance is $9+3=12$ cells.

### Formula and symbols

$$B=n,\qquad T=\max(L_0,\ldots,L_{n-1})$$
$$N_{\mathrm{real}}=\sum_{i=0}^{n-1}L_i,\qquad N_{\mathrm{batch}}=B T,\qquad N_{\mathrm{pad}}=N_{\mathrm{batch}}-N_{\mathrm{real}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | Number of response lists | Constructed: 3 |
| $L_i$ | Real length of response $i$ | Constructed: 2, 3, 4 |
| $B$ | Batch rows | Number of lists |
| $T$ | Shared rectangular length | Longest response |
| $N_{\mathrm{real}}$ | Real cells per input tensor | Sum of lengths |
| $N_{\mathrm{pad}}$ | Added cells per input tensor | Rectangle minus real cells |

### The numbers on the stage

$$B=3,\qquad T=\max(2,3,4)=4$$
$$N_{\mathrm{real}}=2+3+4=9$$
$$N_{\mathrm{batch}}=3\times4=12,\qquad N_{\mathrm{pad}}=12-9=3$$

The constructed batch is nonempty and every length is positive. The pinned wrapper does not define a useful empty-batch default for `max(response_lengths)`, so this chapter does not invent one.

### Next

The next step fills the three empty cells in both input tensors and shows where the wrapper makes one batched GAE call.

Source: `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:321-355`. The historical reason for replacing per-response scans with a padded batch is also described in `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:28-43`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 2 · Copy left, zero-fill, then call GAE once

**One sentence.** The wrapper copies each response to the left of a zero-filled tensor, preserves real zero inputs, and makes one batched GAE call.

### On the stage

- `full_rewards` and `full_values` are separate $3\times4$ tensors. The assignment `row[i, :L] = input[i]` copies each response to the left.
- A appears first in both tensors, then B and C. Blue cells and blue zeros are real inputs. In particular, reward A0 is a real zero.
- The three grey dashed cells in each tensor then display zero. Their color distinguishes them from real zero rewards.
- Both tensors feed one <code>get_<wbr>advantages_<wbr>and_<wbr>returns_<wbr>batch</code> box. The box makes one batched GAE call with `chunked=True` and does not pass `chunk_size`.
- This is the CP1 branch. Each response stays whole, so no context-parallel gather is needed.

### Formula and symbols

$$R'_{i,:L_i}=R_i,\qquad V'_{i,:L_i}=V_i$$
$$R'_{i,t}=V'_{i,t}=0\quad\text{for }L_i\le t<T$$

| Symbol | Meaning | Source |
|---|---|---|
| $R_i,V_i$ | Reward and value lists for response $i$ | Constructed inputs |
| $R',V'$ | Rectangular `full_rewards` and `full_values` | Zero allocation plus left-aligned copies |
| $L_i$ | Number of real cells to copy | Step 1: 2, 3, 4 |
| $T$ | Width of both tensors | Step 1: 4 |

### The numbers on the stage

| Row | `full_rewards` | `full_values` |
|---|---|---|
| A | $[0,4,0,0]$ | $[1,2,0,0]$ |
| B | $[0,1,6,0]$ | $[1,2,3,0]$ |
| C | $[0,1,2,8]$ | $[1,2,3,4]$ |

The first zero in every reward row is blue because it belongs to the real input. Only the last two cells of A and the last cell of B are grey padding. After the copy loop, the wrapper calls `vanilla_gae` or `chunked_gae` once, not once per response.

### Next

The next step follows the backward dependency view through the grey zeros and checks all nine real advantages against separate per-response scans.

Source: `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:346-370`.

## Step 3 · Right pads produce zero advantages

**One sentence.** The backward scan reaches the right-padding first, so zero reward and value cells produce zero advantages and cannot change the real results.

### On the stage

- The top formulas define the one-step difference $\delta_t=r_t+\gamma V_{t+1}-V_t$ and the advantage recurrence $A_t=\delta_t+0.5A_{t+1}$. Here $\gamma=1$ and $\lambda=0.5$, so the decay is 0.5.
- Row A's input strip keeps its rewards $[0,4,0,0]$ and values $[1,2,0,0]$ visible. The larger grid starts with padded $\delta$ values.
- Orange marks the column being scanned. The scan visits columns 3, 2, 1 and 0 from right to left. Each scanned cell keeps its $\delta$ and gains its $A$.
- Grey cells are response padding. A's A3 and A2 are zero before the scan reaches its real suffix. Blue cells are real inputs and outputs.
- The row-A proof computes A3, A2, A1 and A0 in that order. It also evaluates `return = advantage + value` as $[2+1,2+2]=[3,4]$.
- The final card reports that all nine real advantages match independent per-response scans in `numbers.ts`. This is a constructed arithmetic check, not an upstream test run.
- The picture is a dependency view. `vanilla_gae` makes this order literal; the default chunked path computes the same recurrence through Chunk-Scan instead of running this Python loop.

### Formula and symbols

$$\delta_t=r_t+\gamma V_{t+1}-V_t,\qquad V_T=0$$
$$A_t=\delta_t+wA_{t+1},\qquad A_T=0,\qquad w=\gamma\lambda=0.5$$
$$\mathrm{return}_t=A_t+V_t$$

| Symbol | Meaning | Source |
|---|---|---|
| $r_t,V_t$ | Reward and value at position $t$ | Step 2's constructed tensors |
| $\gamma$ | Discount for the next value | Constructed: 1 |
| $\lambda$ | GAE mixing parameter | Constructed: 0.5 |
| $\delta_t$ | One-step difference | Formula above |
| $A_t$ | Advantage at position $t$ | Backward recurrence |
| $w$ | Decay applied to the next advantage | $1\times0.5=0.5$ |

### The numbers on the stage

For row A, the two right pads give $A_3=A_2=0$. The real suffix then gives:

$$A_1=2+0.5\times0=2,\qquad A_0=1+0.5\times2=2$$
$$\mathrm{returns}_A=[2+1,2+2]=[3,4]$$

| Row | Real advantages | Real returns |
|---|---|---|
| A | $[2,2]$ | $[3,4]$ |
| B | $[2.75,3.5,3]$ | $[3.75,5.5,6]$ |
| C | $[3.25,4.5,5,4]$ | $[4.25,6.5,8,8]$ |

For any trailing pad, zero reward plus zero next value minus zero value gives zero $\delta$. Starting from the zero terminal advantage, every trailing pad therefore leaves the carried advantage at zero. The first real last token sees the same terminal boundary as an unpadded scan.

### Next

The next step removes the grey output cells and returns two ragged lists with lengths 2, 3 and 4.

Source: `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:402-423` (`vanilla_gae`). The wrapper's default chunked branch is at lines 357–370; the equivalent Chunk-Scan recurrence is at lines 467–476.

## Step 4 · Slice each output back to its length

**One sentence.** Under CP1, the wrapper keeps only the first $L_i$ cells of each output row, returning 9 advantages and 9 returns in ragged lists.

### On the stage

- `full_advantages` and `full_returns` are the two $3\times4$ outputs. Their rows use the same response lengths as the inputs.
- Blue cells are retained. Grey cells are the three response-pad outputs per tensor, and they fade when their row is sliced.
- A moves into a two-value list in phase 1, B into a three-value list in phase 2, and C into a four-value list in phase 3. The phase slices the same row in both output tensors.
- `advantages_list[i] = full_advantages[i, :L]` and the equivalent returns expression attach each list to the wrapper's slice operation.
- The final count is $2+3+4=9$ for each output. The two ragged lists contain 18 real output values in total.
- Only CP1 is shown. CP>1 gathering and rank-specific slicing are outside this chapter's scope.

### Formula and symbols

$$A^{(i)}=A'_{i,:L_i},\qquad R^{(i)}=R'_{i,:L_i}$$
$$\mathrm{return}_t=A_t+V_t$$

| Symbol | Meaning | Source |
|---|---|---|
| $A'_{i,:L_i}$ | First $L_i$ advantages in padded row $i$ | Step 3's full output |
| $A^{(i)}$ | Ragged advantage list for response $i$ | CP1 slice |
| $R'_{i,:L_i}$ | First $L_i$ returns in padded row $i$ | `advantages + values` |
| $R^{(i)}$ | Ragged return list for response $i$ | CP1 slice |
| $L_i$ | Output cells to keep | Input response length: 2, 3, 4 |

### The numbers on the stage

| Row | `advantages_list` | `returns_list` |
|---|---|---|
| A | $[2,2]$ | $[3,4]$ |
| B | $[2.75,3.5,3]$ | $[3.75,5.5,6]$ |
| C | $[3.25,4.5,5,4]$ | $[4.25,6.5,8,8]$ |

$$N_A=N_R=2+3+4=9$$

A discards two grey cells from each full output, B discards one, and C discards none. The retained values do not change during slicing.

### Next

The wrapper does not expose `chunk_size`. The next step uses a separate direct `chunked_gae(..., chunk_size=3)` teaching call on the same rectangular inputs to reveal the callee's second kind of padding.

Source: `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:393-399` (CP1 output slices). The CP>1 branches at lines 375–391 are not expanded.

## Step 5 · C = 3 pads after reversal

**One sentence.** A direct `chunked_gae(..., chunk_size=3)` call reverses the four delta positions and adds two chunk-pad cells, producing two three-cell chunks per response row.

### On the stage

- The top band names the direct teaching call. It runs on Step 2's rectangular tensors; the wrapper itself does not pass `chunk_size=3`.
- `reversed time` means reading each row from right to left. The normal-time delta rows fade, and the same values appear in reversed order below.
- Blue cells are real deltas. Grey dashed response pads move to the left during the flip. A's normal row $[1,2,0,0]$ becomes $[0,0,2,1]$.
- Dark crossed cells are chunk pads, a different kind of zero. Two join each reversed row on the right, giving six cells per row.
- An orange separator splits positions 0–2 into chunk 0 and positions 3–5 into chunk 1. A row-chunk is one chunk from one response row, so $3\times2=6$ row-chunks exist.
- The final card distinguishes Step 1's three response pads across the batch from the $3\times2=6$ new chunk pads here.

### Formula and symbols

$$p=(C-(T\bmod C))\bmod C,\qquad T_{\mathrm{pad}}=T+p,\qquad n_{\mathrm{chunks}}=T_{\mathrm{pad}}/C$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Delta positions after wrapper padding | Step 2: 4 |
| $C$ | `chunk_size` in the direct teaching call | Constructed: 3 |
| $p$ | Zeros appended after reversal | Make $T$ divisible by $C$ |
| $T_{\mathrm{pad}}$ | Reversed row length after chunk padding | $T+p$ |
| $n_{\mathrm{chunks}}$ | Chunks per response row | $T_{\mathrm{pad}}/C$ |

The modulo form also covers exact multiples. If $T=6$ and $C=3$, then $p=0$, so no extra cell appears.

### The numbers on the stage

$$p=3-(4\bmod3)=2\quad\text{per row}$$
$$T_{\mathrm{pad}}=4+2=6,\qquad n_{\mathrm{chunks}}=6/3=2$$
$$B\times n_{\mathrm{chunks}}=3\times2=6\ \text{row-chunks},\qquad B\times p=3\times2=6\ \text{chunk pads}$$

Row A changes from $[1,2,0,0]$ to $[0,0,2,1]$, then to $[0,0,2,1,0,0]$. Its first two zeros are response pads from Step 2; its last two zeros are new chunk pads.

### Next

The next step flattens the six row-chunks and computes their local scans with one visible matrix expression.

Source: `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:464-490` (delta construction, reversal and chunk padding). The direct call's $C=3$ is constructed for this chapter and is not a wrapper option.

## Step 6 · Six row-chunks share one matrix multiplication

**One sentence.** The direct $C=3$ call flattens six row-chunks into one $6\times3$ input and represents their six logical local scans with one matrix multiplication.

### On the stage

- The six input rows are A·c0, A·c1, B·c0, B·c1, C·c0 and C·c1. Each holds three reversed deltas from Step 5.
- Flattening removes the gaps between response groups and produces `deltas_flat` with shape $[6,3]$. This is a shape change, not six separate calls.
- The shared $3\times3$ matrix $M$ appears next. On and above its diagonal, $M_{i,j}=0.5^{j-i}$; below the diagonal it is zero.
- One output row appears per phase. Orange cells are local results used by the next step. Grey cells in each second chunk are computed by the matrix expression but not written into `S_rev`.
- `effectiveLengths=[3,1]` means chunk 0 uses all three local values and chunk 1 uses only its first. The stage labels the other two values as unused rather than pretending they enter the carry calculation.
- The final statement is `6 logical local scans · one @`. It describes `deltas_flat @ M`, not a timing result or a kernel-launch count.

### Formula and symbols

$$M_{i,j}=\begin{cases}w^{j-i},&j\ge i\\0,&j<i\end{cases},\qquad w=0.5$$
$$S_{\mathrm{local\_flat}}=\mathrm{deltas\_flat}\,@\,M$$

| Symbol | Meaning | Source |
|---|---|---|
| `deltas_flat` | Six reversed row-chunks | Shape $[6,3]$ from Step 5 |
| $M$ | Shared local-scan weights | $w=\gamma\lambda=0.5$ |
| $S_{\mathrm{local\_flat}}$ | Local result for every row-chunk | Shape $[6,3]$ |
| $i,j$ | Input and output positions within a chunk | Matrix axes: 0, 1, 2 |
| `effectiveLengths` | Values later written from each chunk | Pinned implementation: $[3,1]$ here |

### The numbers on the stage

| Row-chunk | Reversed delta input | Local output |
|---|---|---|
| A·c0 | $[0,0,2]$ | $[0,0,2]$ |
| A·c1 | $[1,0,0]$ | $[1,0.5,0.25]$ |
| B·c0 | $[0,3,2]$ | $[0,3,3.5]$ |
| B·c1 | $[1,0,0]$ | $[1,0.5,0.25]$ |
| C·c0 | $[4,3,2]$ | $[4,5,4.5]$ |
| C·c1 | $[1,0,0]$ | $[1,0.5,0.25]$ |

For C·c0, the first output is $4$, the second is $3+0.5\times4=5$, and the third is $2+0.5\times3+0.25\times4=4.5$. `numbers.ts` also checks every matrix row against an independent forward recurrence.

### Next

Local scans omit the previous chunk's state. The next step consumes one carry from chunk 0 into chunk 1 for each response and restores the nine real advantages.

Source: `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:493-534` (shared matrix, local scan and effective lengths).

## Step 7 · 3 carries complete all nine advantages

**One sentence.** Each response passes the last used value from chunk 0 into chunk 1, and the three corrected scans reproduce the nine real advantages.

### On the stage

- The view stays in reversed time. Step 5 supplied the delta order: chunk 0 has the three later positions, and chunk 1 starts with the earliest real delta. This slide keeps that order for the visible local-result boxes.
- The last used local value in chunk 0 becomes `s_prev`. Each response has one such value: A sends 2, B sends 3.5, and C sends 4.5.
- Chunk 1 uses just its first local value because `effectiveLengths=[3,1]`. The stage adds $0.5s_{\mathrm{prev}}$ to that value. Step 6 showed the other two local values and the two chunk pads; they stay unused here.
- One response changes per phase. The arrow identifies the state crossing that response's chunk boundary, and the blue card shows the final ragged advantage list after flipping back and keeping its first $L$ cells.
- The final card checks all nine values against Step 3. Three responses with two chunks each need $3(2-1)=3$ consumed carries.

### Formula and symbols

$$S_{c,t}=L_{c,t}+w^{t+1}s_{\mathrm{prev}},\qquad s_{\mathrm{prev}}=S_{c-1,C-1}$$

| Symbol | Meaning | Source |
|---|---|---|
| $L_{c,t}$ | Local result at position $t$ in chunk $c$ | Step 6's matrix output |
| $S_{c,t}$ | Result after adding the incoming state | Pinned `S_global` |
| $s_{\mathrm{prev}}$ | Last used result from the preceding chunk | Pinned recurrent state |
| $w$ | Decay between adjacent reversed positions | $\gamma\lambda=0.5$ |
| $C$ | Direct teaching chunk size | Constructed: 3 |

### The numbers on the stage

| Row | Carry from chunk 0 | Correction at chunk 1's first position | Final advantages after flip and slice |
|---|---|---|---|
| A | $2$ | $1+0.5\times2=2$ | $[2,2]$ |
| B | $3.5$ | $1+0.5\times3.5=2.75$ | $[2.75,3.5,3]$ |
| C | $4.5$ | $1+0.5\times4.5=3.25$ | $[3.25,4.5,5,4]$ |

`numbers.ts` checks every displayed row and compares the direct $C=3$ result with the backward scan.

### Derived · not drawn

For A, reversed chunk 0 writes $[0,0,2]$ and chunk 1 writes $[2]$. Removing chunk padding and flipping gives the intermediate row $[2,2,0,0]$. Keeping the first two cells gives the displayed $[2,2]$. These intermediate writes and the flipped row are derivations, not objects on this slide.

### Next

The next step holds the inputs and final results fixed, then compares this direct $C=3$ layout with the wrapper's default $C=128$ layout.

Source: <code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code>, `slime/utils/ppo_utils.py:540-570` (`S_global`, `s_prev`, padding removal and the final flip).

## Step 8 · Same 9 advantages, different chunk shapes

**One sentence.** Direct $C=3$ and the wrapper's default $C=128$ return the same nine advantages, which a new sketch then follows into actor loss, a gradient and a weight update.

### On the stage

- Both panels start with the same four delta positions per row. The direct teaching call uses $C=3$; the wrapper uses its default $C=128$.
- The direct panel appears first: each row pads from 4 to 6, splits into two chunks, and needs one carry. Across three rows, that is six chunk pads, six row-chunks and three carries.
- The default panel then fills in: each row pads from 4 to 128 and stays in one chunk. Across three rows, that is 372 chunk pads, three row-chunks and zero consumed carries.
- The final blue card reports nine matching advantages in both calls and names the shared inputs and recurrence. A new consumer sketch then follows one set of nine advantages into the same type of actor-loss input shown in Ch. 8 Step 4, then into a gradient and a weight update.
- The sketch does not insert these constructed advantages into Ch. 8's existing records or run a training step. Matching GAE outputs alone do not make complete training results equal. The tiny $T=4$ shape comparison does not measure which layout runs faster or recommend a chunk size.

### Formula and symbols

$$p=(C-(T\bmod C))\bmod C,\qquad T_{\mathrm{pad}}=T+p,\qquad n=T_{\mathrm{pad}}/C$$
$$N_{\mathrm{row\text{-}chunks}}=Bn,\qquad N_{\mathrm{carries}}=B(n-1),\qquad N_{\mathrm{chunk\ pads}}=Bp$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Input positions per row | Step 2: 4 |
| $C$ | Chunk size | Direct 3; pinned wrapper default 128 |
| $p$ | Chunk-pad cells per row | Make $T$ divisible by $C$ |
| $n$ | Chunks per row | $T_{\mathrm{pad}}/C$ |
| $B$ | Response rows | Constructed: 3 |

### The numbers on the stage

| Quantity | Direct $C=3$ | Wrapper default $C=128$ |
|---|---:|---:|
| $T_{\mathrm{pad}}$ | $4+2=6$ | $4+124=128$ |
| Chunk pads, all rows | $3\times2=6$ | $3\times124=372$ |
| Chunks per row | $2$ | $1$ |
| Row-chunks | $3\times2=6$ | $3\times1=3$ |
| Consumed carries | $3(2-1)=3$ | $3(1-1)=0$ |
| Matching real advantages | $9/9$ | $9/9$ |

With $C=128$, one chunk covers the whole padded row, so there is no inter-chunk boundary and no carry to consume. `numbers.ts` checks this default layout independently and compares both final advantage rows with the backward scan.

### Next

This closes the chapter. The direct $C=3$ call and the wrapper default illustrate shape changes; chapter 19 separately covers the source's reported GAE-only timings. The actor-loss interface, gradient and weight update are a consumer schematic based on Ch. 8 Steps 4–5, not a training run or a claim that equal GAE outputs produce equal complete training results.

Source: <code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code>, `slime/utils/ppo_utils.py:426` (default `chunk_size=128`) and lines 480–570 (padding, recurrence and output).
