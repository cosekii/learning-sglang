## Step 1 · Two K slices, one result cell

> **In one line:** The first K slice overwrites one TMEM output cell with 32, and the second adds 192 to produce 224.

### On the stage

- The opening states the cost of stopping the arithmetic early: after slice 1, the cell contains 32, not 224, so 192 is still missing. The chapter follows one output cell inside a `128 × 16` result tile. A tile is a block of results.
- The TMEM card holds that one cell. TMEM is on-chip storage for the running result. The cell begins with the constructed old value 999 so the first write's behaviour is visible.
- A K slice contains 16 input pairs for this output cell. Slice 1 is labelled `k=0…15`. Every A value is 1 and every B value is 2. Multiply each pair and add the 16 products to get `16 × 1 × 2 = 32`. At `accum=0`, the cell changes from 999 to 32. The old value does not enter the sum.
- Slice 2 is labelled `k=16…31`. Every A value is 3 and every B value is 4, so its partial product is `16 × 3 × 4 = 192`. At `accum=1`, the same cell changes from 32 to `32 + 192 = 224`.
- The arithmetic account reveals records with their producers. It starts with `D⁽⁰⁾ = 999`. The first update adds `P₁ = 32` and `accum=0 → D⁽¹⁾ = 32`. Slice 2 adds `P₂ = 192`. Accumulation then adds `accum=1` and `D⁽²⁾ = 32 + 192 = 224`. The closing card distinguishes the arithmetic after slice 1 from the second contribution not yet added. This slide does not claim that an unsynchronized hardware read is safe.
- The phone keeps the same K ranges, inputs, TMEM definition, tile definition, value and account. Both views include a blue `current` swatch. The phases highlight slice 1, the overwritten cell, slice 2, the accumulated cell, then the closing account. Reduced motion shows the completed account immediately.

### Formula and symbols

For one output cell and K slice $r$,

$$P^{(r)}=\sum_{j=0}^{15}A^{(r)}_jB^{(r)}_j$$

$$D^{(r)}=\begin{cases}P^{(r)},&\mathrm{accum}=0\\D^{(r-1)}+P^{(r)},&\mathrm{accum}=1\end{cases}$$

| Symbol | What it means | From where |
|---|---|---|
| $r$ | Slice number: 1 or 2 in this example | The two K-slice cards |
| $A^{(r)}_j$ | A value at position $j$ in slice $r$ | The A values on each slice card |
| $B^{(r)}_j$ | B value at the same position in slice $r$ | The B values on each slice card |
| $P^{(r)}$ | Partial product from one 16-wide K slice | The arithmetic on each slice card |
| $D^{(r)}$ | The followed TMEM cell's value after slice $r$ | The changing value on the TMEM card |
| accum | Whether the instruction reads the old D value | `accum=0` and `accum=1` on the stage |

The cards locate slice 1 at `k=0…15` and slice 2 at `k=16…31`. PTX calls the accumulator predicate `enable-input-d`: false gives `D=A×B`, and true gives `D=A×B+D`. The stage uses the source figure's shorter name, `accum`.

### The numbers on the stage

The first slice has sixteen pairs of $1$ and $2$:

$$P^{(1)}=16\times1\times2=32$$

With `accum=0`, $D^{(1)}=32$. The constructed old value $D^{(0)}=999$ is discarded, so the result is not $999+32=1,031$.

The second slice has sixteen pairs of $3$ and $4$:

$$P^{(2)}=16\times3\times4=192$$

With `accum=1`,

$$D^{(2)}=D^{(1)}+P^{(2)}=32+192=224$$

The completed arithmetic update after slice 1 is 32. The second contribution not yet added is $224-32=192$.

### Source and scope

The `128 × 16` tile, 16-wide K iterations, same-region update and `accum` behaviour come from [Modern GPU Programming for ML Systems, “Blackwell Tensor Core: tcgen05.mma”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. The predicate name `enable-input-d` comes from [NVIDIA PTX ISA 8.7, CUDA 12.8.0](https://docs.nvidia.com/cuda/archive/12.8.0/parallel-thread-execution/index.html#tensorcore-5th-generation-instructions-tcgen05-mma). The values 999, 32, 192 and 224 form a constructed teaching example. K=16 is this example's slice width, not a universal instruction width.

**Not expanded in this deep dive:** descriptor fields, CTA-pair layouts, scale factors, `scale-input-d`, synchronization, instruction timing and performance. This slide is an arithmetic account, not permission for a consumer to read TMEM early. No instruction, kernel, model or GPU ran.

### Next

Step 2 keeps the completed value 224 and asks who issues the tile operation. It separates issuing an asynchronous MMA from the completion checks that let the `tcgen05.ld` consumer read the result.

## Step 2 · One issuer, then safe consumption

> **In one line:** WGMMA's 128-thread warpgroup executes together. One elected thread issues `tcgen05.mma`, then completion checks make 224 safe for output to read.

### On the stage

- Ch. 47 Step 4 establishes the **WGMMA warpgroup**: four consecutive warps of 32 threads, or 128 threads executing WGMMA together. **ISSUE** changes who submits the instruction, not the operation's tile scope. One elected thread issues `tcgen05.mma`, and hardware runs the whole tile. The other threads do not submit a duplicate MMA. **Single-thread** describes issue granularity, not scalar computation or the CTA resources used. The operation is asynchronous: it starts now and finishes later. The phone keeps the same `WGMMA 4×32=128 → 1` contrast.
- **COMMIT** keeps the same thread. `tcgen05.commit` makes one mbarrier track the asynchronous operations that thread already issued. The mbarrier is a completion tracker. A commit is not a completed MMA, so D is still not ready.
- **MMA COMPLETE** changes only after the hardware finishes. The completed arithmetic from Step 1 is now `D=224` in TMEM, and the hardware signals completion through the mbarrier.
- **CONSUMER GATE** completes the wait for that mbarrier, then executes `tcgen05.fence::after_thread_sync`. The wait blocks consumption until the signal. The fence orders the completion notification before the subsequent TMEM access. Only then may `tcgen05.ld` start.
- **REGISTER LOAD** starts `tcgen05.ld`, which copies 224 from TMEM toward registers. This load is asynchronous too. `tcgen05.wait::ld` must complete before the destination registers are usable, matching Ch. 47 Step 5.
- **OUTPUT** reveals `D=224` in registers only after the load wait. Output may then read it. The six cards remain visible in the final and reduced-motion frames, preserving `issue → commit → signal → wait + fence → load + wait → output`. The caption and issue card also retain the WGMMA-to-single-issue contrast in those frames. The phone keeps the same order and states in shorter rows.

### Formula and symbols

$$T_{\mathrm{WGMMA}}=4\times32=128$$

$$\operatorname{issue}_{1}\rightarrow\operatorname{commit}\rightarrow\operatorname{signal}\rightarrow(\operatorname{wait},\operatorname{fence})\rightarrow\operatorname{ld}+\operatorname{wait::ld}\rightarrow\operatorname{output}$$

| Symbol | What it means | From where |
|---|---|---|
| $T_{\mathrm{WGMMA}}$ | Threads executing WGMMA together in one warpgroup | Ch. 47 Step 4 and this step's `4×32=128` label |
| $\operatorname{issue}_{1}$ | One elected thread issuing the whole tile; the subscript marks issue granularity | The ISSUE card's `1 elected` label |
| $\operatorname{commit}$ | `tcgen05.commit`, which associates prior asynchronous work with an mbarrier | The same thread on the second card |
| $\operatorname{signal}$ | Hardware completion reported through that mbarrier | The `D=224` completion card |
| $\operatorname{wait}$ | The consumer's wait for the corresponding mbarrier | The consumer-gate card |
| $\operatorname{fence}$ | `tcgen05.fence::after_thread_sync`, which orders completion before TMEM access | The consumer-gate card |
| $\operatorname{ld}+\operatorname{wait::ld}$ | `tcgen05.ld` and the wait for its destination registers | The register-load card |

### The numbers on the stage

The WGMMA account is $T_{\mathrm{WGMMA}}=4\times32=128$ threads executing together. The `tcgen05.mma` account has one elected issuer, while hardware still runs the whole tile. The slide also uses one mbarrier and keeps the completed arithmetic value 224 from Step 1 rather than calculating it again.

| Point in the sequence | D's state | What the consumer may do |
|---|---|---|
| Issue and commit | not ready | wait for the MMA |
| Hardware complete and mbarrier signal | 224 in TMEM | finish the mbarrier wait and fence |
| `tcgen05.ld` running | 224 moving from TMEM to registers | wait for the load |
| `tcgen05.wait::ld` complete | 224 in registers | output may read |

These are ordering states, not elapsed times or instruction counts beyond the one issuer, one mbarrier and one register-load wait shown on the cards.

### Source and scope

The WGMMA scope comes from [Modern GPU Programming for ML Systems, “WGMMA: Four Warps Cooperate on One MMA”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#wgmma-four-warps-cooperate-on-one-mma), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. It specifies four consecutive warps, or 128 threads, executing `wgmma.mma_async` together.

Single-thread issue and the completion protocol come from [the same book's “How `tcgen05.mma` Executes” and “The Accumulator in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md#how-tcgen05mma-executes), at the same commit. The source states that one elected thread issues the tile and hardware runs the full tile-level MMA. The same thread can use `tcgen05.commit` to make an mbarrier track prior operations, hardware signals completion, the consumer waits and executes `tcgen05.fence::after_thread_sync`, and `tcgen05.wait::ld` precedes use of the destination registers. [NVIDIA PTX ISA 8.7's warpgroup rule](https://docs.nvidia.com/cuda/archive/12.8.0/parallel-thread-execution/index.html#warpgroup) and [issue-granularity table](https://docs.nvidia.com/cuda/archive/12.8.0/parallel-thread-execution/index.html#issue-granularity), CUDA 12.8.0, distinguish collective WGMMA execution from one-thread `tcgen05.mma` and `tcgen05.commit` issue.

**Not expanded in this deep dive:** the exact mbarrier wait instruction, `cta_group` layouts, descriptor fields, scale factors, timing and performance. The constructed sequence does not prove that an unsynchronized read is safe. No instruction, kernel, model or GPU ran.

### Next

Step 3 keeps the same TMEM accumulator and asks how `cta_group` changes its map. Four dense-A layouts place the same logical cell at computed CTA, TLane and TCol coordinates.

## Step 3 · One cell through four CTA-group maps

> **In one line:** `cta_group` selects one CTA or an even/odd pair, and the selected layout maps `C[50,11]` to a computed CTA, TLane and TCol.

### On the stage

- The header says `C/D = same accumulator`: the source's layout figures call the result C, while Step 2 called the same object D. It follows one constructed logical cell, `C[50,11]`, and keeps Step 1's `N=16`. A CTA is one thread group. `cta_group::1` uses the current CTA. `cta_group::2` uses an even CTA and its odd peer. TLane is a TMEM row and TCol is a TMEM column, matching Ch. 44 Step 1.
- **cta_group::1, M=128** is the direct map. The current CTA owns the cell, `TLane=m`, and `TCol=n`. The orange marker sits at lane 50 on the shared 0–127 ruler.
- **cta_group::1, M=64** uses the ordinary, non-`.ws` Layout F. The action splits the 64 rows into four groups of 16 and places their lane regions 32 lanes apart. The card shows `50 ÷ 16 = 3 remainder 2`, then computes `3 × 32 + 0 + 2 = 98`; TCol stays 11. The formula below gives the general lane-alignment rule.
- **cta_group::2, M=256** splits the rows contiguously across the pair. The even CTA stores rows 0–127 and the odd CTA stores rows 128–255. Each uses all 128 local lanes. The main cell stays at even TLane 50, TCol 11. A second, pair-only check maps `C[130,11]` to odd TLane 2, TCol 11. This second cell is not part of the four-way same-input comparison. The phone title retains `split at 128` in the final frame.
- **cta_group::2, M=128, dense A** uses Layout B. Dense A means that every A value is stored explicitly. The card follows the even, upper-half branch: `50 < 64` selects the even CTA, the row inside that CTA is 50, and `11 ≥ 8` selects the upper half of N. It computes `TLane = 64 + 50 = 114` and `TCol = 11 − 8 = 3`. The formula below states the odd-row and lower-half branches.
- The four horizontal rulers use the same linear 0–127 lane scale. Blue marks the row being explained; orange marks the followed C cells. Each phase reveals one mapping record. The final and reduced-motion frames retain all four records, both pair examples and the closing question about block-scaled multipliers. The phone keeps the same inputs, arithmetic, CTA owners and marker positions in shorter rows. Its M=64 title names the current CTA, and its M=128 card says `row 50` beside the even owner.

### Formula and symbols

For `cta_group::1, M=128`:

$$\mathrm{CTA}=\mathrm{current},\qquad \mathrm{TLane}=m,\qquad \mathrm{TCol}=n$$

For ordinary `cta_group::1, M=64`, with lane alignment $a$:

$$g=\left\lfloor\frac{m}{16}\right\rfloor,\qquad r=m\bmod16$$

$$\mathrm{TLane}=32g+a+r,\qquad \mathrm{TCol}=n$$

For `cta_group::2, M=256`:

$$\mathrm{CTA}=\begin{cases}\mathrm{even},&m<128\\\mathrm{odd},&m\geq128\end{cases},\qquad \mathrm{TLane}=m\bmod128,\qquad \mathrm{TCol}=n$$

For dense-A `cta_group::2, M=128`, with $m_{local}=m\bmod64$ and this example's $N=16$:

$$\mathrm{CTA}=\begin{cases}\mathrm{even},&m<64\\\mathrm{odd},&m\geq64\end{cases}$$

$$\mathrm{TLane}=\begin{cases}m_{local},&n<8\\64+m_{local},&n\geq8\end{cases},\qquad \mathrm{TCol}=n\bmod8$$

| Symbol | What it means | From where |
|---|---|---|
| $m,n$ | Logical row and column of the followed C cell | The `C[50,11]` and `C[130,11]` records |
| $N$ | Logical column count, 16 in this example | Step 1's `128 × 16` tile |
| $g$ | Which 16-row group contains row $m$ | The M=64 card's `50 ÷ 16 = 3 remainder 2`, and the formula above |
| $r$ | Row within that 16-row group | The same division's remainder 2 |
| $a$ | Lane alignment: the offset inside each 32-lane region | The desktop M=64 card's lane start 0; both views add 0 in the lane formula |
| $m_{local}$ | Row number inside the owning CTA | The formula above; the M=128 pair card says `row in CTA = 50`, shortened to `row 50` on the phone |
| TLane, TCol | TMEM row and column inside the owning CTA | Ch. 44 Step 1 and the coordinate labels on every card |

### The numbers on the stage

All four main substitutions use $m=50$, $n=11$ and $N=16$.

| Layout | Substitution | CTA, TLane, TCol |
|---|---|---|
| `::1, M=128` | $m=50$, $n=11$ | current, 50, 11 |
| `::1, M=64`, $a=0$ | $g=50//16=3$, $r=50\bmod16=2$, $3\times32+0+2=98$ | current, 98, 11 |
| `::2, M=256` | $50<128$, $50\bmod128=50$ | even, 50, 11 |
| `::2, M=128`, dense A | $50<64$, $11\geq8$, $64+50=114$, $11\bmod8=3$ | even, 114, 3 |

The extra M=256 check uses $m=130$: $130\geq128$ selects the odd CTA, and $130\bmod128=2$. Its result is odd, 2, 11.

For the M=64 lane ruler, $98$ is inside the fourth 32-lane region, lanes 96–127, at local row $98-96=2$. For the M=128 pair map, logical column 11 belongs to the upper half $8…15$, so its local column is $11-8=3$ and its lane is $64+50=114$.

**Derived · not drawn:** a second independent M=64 tile can use $a=16$. The same formula places its four groups at lanes 16–31, 48–63, 80–95 and 112–127, complementary to the $a=0$ tile. This optional second tile is not part of the C[50,11] comparison.

### Source and scope

The four mappings come from [Modern GPU Programming for ML Systems, “How `cta_group` Sets the Operation Scope”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md#how-cta_group-sets-the-operation-scope), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`: direct M=128, Layout F for ordinary M=64, contiguous M=256 across the pair, and Layout B for dense-A M=128. The source's worked example also checks `C[10,3] → even TLane 10` and `C[10,11] → even TLane 74`; this slide uses C[50,11] so all four layouts can share one valid input. [The pinned Layout B figure](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/img/mma_cg2_m128.svg) labels the low and high N bands as lanes 0–63 and 64–127 with the same horizontal TCol span. That is why each half reuses the local columns and `TCol=n mod (N/2)`.

**Not expanded in this deep dive:** structured-sparse Layout C, weight-stationary `.ws`, descriptor fields, A/B distribution across SMEM, scale-factor placement, `scale-input-d`, compatible `tcgen05.ld` shapes, synchronization and performance. The coordinates are constructed from the pinned formulas. No instruction, kernel, model or GPU ran.

### Next

Step 4 keeps the CTA pair and follows block-scaled SFA and SFB into TMEM. SFA follows the A rows split across the pair; both CTAs keep the full SFB.

## Step 4 · Row scales split; column scales stay whole

> **In one line:** SFA follows the A rows split across the CTA pair, while both CTAs keep every SFB column and repeat both scale layouts in four TMEM lane regions.

### On the stage

- The header defines SFA as A-row multipliers, SFB as B-column multipliers and `sfk` as a K-block index. A scale factor is shared by the K elements in its block, as Ch. 47 Step 6 showed. This step asks where those records live in a `cta_group::2, M=256, N=16` example.
- The two output-need cards reuse Step 3's cells. `C[50,11]` belongs to the even CTA and needs `SFA[50,sfk] + SFB[11,sfk]`. `C[130,11]` belongs to the odd CTA and needs `SFA[130,sfk] + SFB[11,sfk]`. On the phone, each need card keeps C and its own SFA while the phase-0 action names their shared `SFB[11,sfk]`. The MMA computing each cell needs these inputs; finished output processing does not consume them.
- The SMEM cards appear after TMA, a bulk copy from GMEM into each local SMEM. The even side holds A rows 0–127, and the odd side holds A rows 128–255. Each local SMEM holds 8 of B's 16 columns in this common implementation, while the cooperative pair MMA consumes the complete B tile. A and B can go directly from SMEM to the MMA.
- SFA follows the M split. The even CTA copies SFA rows 0–127 into its local TMEM; the odd CTA copies SFA rows 128–255 into its local TMEM. These are different row ranges, not two full SFA copies.
- SFB takes the opposite placement. Multicast means sending the same full SFB, columns 0–15, to both SMEM allocations. `tcgen05.cp` then copies that full record into each local TMEM, so both sides can consume B column 11 even though each local SMEM holds only half of B.
- `tcgen05.cp.32x128b.warpx4` supplies the second level of replication. In each CTA, both the local SFA and the full SFB appear in all four named 32-lane TMEM regions: 0–31, 32–63, 64–95 and 96–127. Repeating a CTA's local SFA half in four regions does not give the other CTA's rows to this CTA.
- The pair-MMA card changes only after the scale copies are complete and ordered. It reads A and the complete B tile from SMEM, reads SFA and SFB from TMEM, and writes C. The exact copy-completion instruction is deliberately not named. The final card retains both full memory routes and both placement rules. Step 2's completion and register-load waits still govern when output may read C. Reduced motion and the phone retain the same records, ranges, partition names and final chain.

### Formula and symbols

For every scale-block index `sfk`, the MMA computing logical output `C[m,n]` needs

$$\operatorname{needs}(C[m,n])=\{SFA[m,sfk],SFB[n,sfk]\},\qquad sfk=0,\ldots,SFK-1$$

For this `M=256` pair, SFA placement is

$$SFA_{\mathrm{even}}=SFA[0:128,:],\qquad SFA_{\mathrm{odd}}=SFA[128:256,:]$$

For `N=16`, both CTAs receive the complete SFB:

$$SFB_{\mathrm{even}}=SFB_{\mathrm{odd}}=SFB[0:16,:]$$

Let $P=\{0\text{–}31,32\text{–}63,64\text{–}95,96\text{–}127\}$. Within each CTA, `.warpx4` copies that CTA's local SFA and full SFB layouts to every $p\in P$.

| Symbol | What it means | From where |
|---|---|---|
| $m,n$ | Logical row and column of the output cell | Step 3's `C[50,11]` and `C[130,11]` cards |
| $sfk$ | Index of one K block's scale factor | The header's `sfk = K-block index` |
| $SFK$ | Number of scale blocks along K; no value is assigned in this example | The formula above, not Step 1's two K slices |
| SFA | Multipliers indexed by A row and $sfk$ | The SFA records on both CTA panels |
| SFB | Multipliers indexed by B column and $sfk$ | The SFB records on both CTA panels |
| $P$ | The four 32-lane TMEM regions used by `.warpx4` | The four partition labels under each scale record |

### The numbers on the stage

The two reused output cells give these concrete lookups:

| Output | Owning CTA | SFA lookup | SFB lookup |
|---|---|---|---|
| `C[50,11]` | even, because $0\leq50<128$ | `SFA[50,sfk]`, inside rows 0–127 | `SFB[11,sfk]`, inside full columns 0–15 |
| `C[130,11]` | odd, because $128\leq130<256$ | `SFA[130,sfk]`, inside rows 128–255 | `SFB[11,sfk]`, inside full columns 0–15 |

Each local SMEM holds $16/2=8$ B columns, but the pair MMA consumes all 16. Both CTAs therefore need all 16 SFB column entries rather than only their local 8. Each CTA has $128/32=4$ lane regions, so its local SFA range and the full SFB range each appear four times in its own TMEM. These counts describe placement, not arithmetic values or measured performance.

### Source and scope

The routes and placement rules come from [Modern GPU Programming for ML Systems, “Block-Scaled MMA” and “Handing Data Between `tcgen05` Instructions”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_tensor_cores/index.md#block-scaled-mma), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. The source specifies SFA sharding by M, full-N SFB multicast into both SMEM allocations, `tcgen05.cp.cta_group::2` into local TMEM, and `.32x128b.warpx4` replication into all four 32-lane partitions. Ch. 47 Step 6 introduced the scale-factor meaning and the extra SMEM → `tcgen05.cp` → TMEM route; this step applies that route to the CTA pair.

**Not expanded in this deep dive:** `scale_vec` byte selection, TMEM word packing, MXFP8/NVFP4 formats, a concrete copy-completion instruction, compatible `tcgen05.ld` shapes and performance. No numeric SFK is inferred from Step 1's two K slices. These are constructed placement records, not a hardware measurement. No instruction, kernel, model or GPU ran.

### Next

This closes the chapter's planned mechanism chain: K-slice accumulation, single-thread issue and completion, CTA/TLane/TCol mapping, and block-scaled input placement. Step 2's waits remain the rule for later output consumption. Closing this draft does not mark the chapter ready or claim a hardware run.
