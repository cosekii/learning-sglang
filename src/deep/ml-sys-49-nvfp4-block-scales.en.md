## Step 1 · Sixteen K values share one scale

> **In one line:** Four concrete inputs evaluate `k // 16` and join four different NVFP4 scale blocks.

### On the stage

- One output cell has 64 paired inputs, written `K=64`. Before multiplication, each input needs the multiplier for its own block. NVFP4 stores values with fewer bits and shares one scale factor across every 16 values. A scale factor is a shared multiplier; a scale block is one group whose values use that multiplier.
- The input card changes the actual value and its arithmetic. It shows `k=0`, then 17, 33 and 63. Each phase computes `k // 16`, keeps the whole-number quotient as `sfk`, and reports the remainder. The `//` label says that it drops the remainder.
- Four group cards hold the K ranges `0…15`, `16…31`, `32…47` and `48…63`. Each accepted input appears inside its computed group. The accepted lists change from empty to `0`, `17`, `33` and `63` respectively. Blue marks only the group receiving the current input.
- `SF_K = 64 ÷ 16 = 4` is the total number of scale blocks, not a reveal counter. It stays 4 in every phase. The final and reduced-motion frames retain all four input calculations, the four accepted inputs, the ranges and the total. The current-group swatch disappears when no group is current. The phone keeps the same values and arithmetic in shorter rows.
- The closing question asks what one block's scale multiplies. SFA and SFB are not introduced yet.

### Formula and symbols

$$\mathrm{sfk}=k//K_{blk}$$

$$SF_K=K/K_{blk}$$

| Symbol | What it means | From where |
|---|---|---|
| $k$ | One input position along K, the paired-input direction for this output cell | The changing input card |
| $K$ | Total number of paired inputs in this constructed example; 64 | The title and total formula |
| $K_{blk}$ | Number of K values sharing one scale; 16 for NVFP4 | The NVFP4 definition above the cards |
| $\mathrm{sfk}$ | Scale-block index, starting from 0 | The quotient on the input card |
| $SF_K$ | Total number of scale blocks; always 4 here | `64 ÷ 16 = 4` below the groups |
| // | Whole-number division with the remainder dropped | The gloss on the input card |

The formula applies to one scalar input at a time. A range is not an operand of `//`; each $k$ inside a range is evaluated separately.

### The numbers on the stage

| Input $k$ | Exact evaluation | Remainder | Accepted group |
|---:|---|---:|---|
| 0 | `0 // 16 = 0` | 0 | `sfk=0` |
| 17 | `17 // 16 = 1` | 1 | `sfk=1` |
| 33 | `33 // 16 = 2` | 1 | `sfk=2` |
| 63 | `63 // 16 = 3` | 15 | `sfk=3` |

The total count is:

$$SF_K=64\div16=4$$

The four ranges contain `4 × 16 = 64` positions with no gap or overlap. The probes demonstrate the rule at both block interiors and the final boundary; they are not four extra K positions beyond the 64.

### Source and scope

The 16-value NVFP4 block size and `sfk = k // K_blk` come from [Modern GPU Programming for ML Systems, “Broadcasting Scale Factors Across Warps in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`, and `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `kernels/data_layout.md:228-246`. K=64 and the four probe inputs form a constructed exact-arithmetic example.

**Not expanded in this deep dive:** MXFP8, E4M3/E2M1 bit encodings, SFA/SFB selection, numeric scale values, `scale_vec` selectors, instruction execution and performance. No instruction, kernel, model or GPU ran.

### Next

Step 2 uses block 0. It introduces SFA and SFB, then applies those separate multipliers before multiplying the 16 A/B pairs.

## Step 2 · Scale A and B before multiplying

> **In one line:** Block 0 applies SFA=1 and SFB=0.5 to its 16 input pairs, producing 16 rather than the unscaled 32.

### On the stage

- The title compares the same 16 pairs: unscaled 32 against block-scaled 16. SFA multiplies the A input and SFB multiplies the B input. `A_real = A_low × SFA` and `B_real = B_low × SFB` appear above the two panels.
- The actual panel starts with sixteen `A_low=2` and sixteen `B_low=1`. `SFA[m,0]=1` changes each A to `A_real=2×1=2`. `SFB[n,0]=0.5` then changes each B to `B_real=1×0.5=0.5`. Here m is this output cell's A row and n is its B column; 0 is `sfk` from Step 1.
- The actual contribution appears after those two changes: `16 × 2 × 0.5 = 16`. The counterfactual panel uses the same raw inputs but sets both scales to 1, giving `16 × 2 × 1 = 32`. It is an arithmetic comparison, not a second format or a hardware result.
- Blue marks the current record. The final and reduced-motion frames retain both panels, the separate scale operations and both products. The phone keeps the same A, B, scale and contribution records in two narrow panels. The closing question asks what all four blocks add to D.

### Formula and symbols

$$A_{real}[m,k]=A_{low}[m,k]\times SFA[m,k//16]$$

$$B_{real}[k,n]=B_{low}[k,n]\times SFB[n,k//16]$$

$$P_0=\sum_{j=0}^{15}A_{real}[m,j]B_{real}[j,n]$$

| Symbol | What it means | From where |
|---|---|---|
| $m,n$ | The followed output cell's A row and B column | The actual panel |
| $j$ | Position inside block 0, from 0 to 15 | The 16 input pairs |
| $A_{low},B_{low}$ | Stored low-precision inputs before scaling; 2 and 1 here | The raw-input rows |
| $SFA[m,0],SFB[n,0]$ | A-side and B-side multipliers for block 0; 1 and 0.5 | The two scale rows |
| $A_{real},B_{real}$ | Values after applying those multipliers; 2 and 0.5 | The actual panel |
| $P_0$ | Block 0's contribution to the output cell; 16 | The actual contribution card |

### The numbers on the stage

| Input or operation | Counterfactual: every scale = 1 | Actual block-scaled record |
|---|---|---|
| A values | 16 copies of 2 | 16 copies of 2 |
| A multiplier | `SFA=1` | `SFA=1` |
| A after scaling | `2×1=2` | `2×1=2` |
| B values | 16 copies of 1 | 16 copies of 1 |
| B multiplier | `SFB=1` | `SFB=0.5` |
| B after scaling | `1×1=1` | `1×0.5=0.5` |
| Contribution | `16×2×1=32` | `16×2×0.5=16` |

Only the B multiplier changes between the two accounts. This is why the actual result is half of the counterfactual result.

### Source and scope

The separate A-side and B-side scaling equations come from [Modern GPU Programming for ML Systems, “Broadcasting Scale Factors Across Warps in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`, and `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `kernels/data_layout.md:238-246`. The values and the scale-1 counterfactual form a constructed exact-arithmetic example, not a reported hardware result.

**Not expanded in this deep dive:** bit patterns, rounding after scaling, accumulation precision, the other three K blocks, `scale_vec`, instruction scheduling and performance. No instruction, kernel, model or GPU ran.

### Next

Step 3 applies the same rule to all four blocks. Their scaled contributions sum to 96, and C=4 makes the final D=100.

## Step 3 · Accumulate four block contributions

> **In one line:** Four blocks contribute 16, 32, 32 and 16, so C=4 grows to D=100.

### On the stage

- The output cell starts with `C=4`, the value already present before these four K blocks. `P_sfk` names one block's contribution. The first phase adds no block, so the running total is 4.
- Each block card keeps its `sfk`, K range and 16 pairs. A waiting card lists its raw `A_low`, `B_low`, `SFA` and `SFB`. When its turn arrives, the card computes `A_real = A_low × SFA` and `B_real = B_low × SFB`, then shows its exact contribution `P_sfk = 16 × A_real × B_real`.
- The running total changes after each block: `4 → 20 → 52 → 84 → 100`. It is a teaching intermediate for this arithmetic, not a claim about a separate hardware register or a required execution order.
- Blue marks only the current start or block card. The final and reduced-motion frames retain all four completed cards, the running-total chain `4→20→52→84→100`, `D = C + P0 + P1 + P2 + P3`, the sum `16+32+32+16=96`, and `D=4+96=100`. The phone keeps the same records and arithmetic in shorter rows.

### Formula and symbols

$$P_s=\sum_{j=16s}^{16s+15}A_{real}[m,j]B_{real}[j,n]$$

$$D=C+\sum_{s=0}^{3}P_s$$

| Symbol | What it means | From where |
|---|---|---|
| $s$ | Scale-block index, the same `sfk` from Step 1; 0, 1, 2 or 3 | Each block card |
| $j$ | Global K position inside block $s$, from $16s$ through $16s+15$ | The K range on each card |
| $m,n$ | The followed output cell's A row and B column | Step 2's output-cell definition |
| $A_{real},B_{real}$ | Inputs after applying that block's SFA and SFB | The changing formulas on each card |
| $P_s$ | The 16-pair contribution from block $s$ | `P_sfk` on each completed card |
| $C$ | Value already in the output cell before these blocks; 4 | The start card |
| $D$ | Final value in the same output cell after all four contributions; 100 | The final sum card |

The displayed `0 → 1 → 2 → 3` order makes the accumulation readable. Exact real arithmetic does not require this order, and this step makes no claim about hardware scheduling.

### The numbers on the stage

| Block | A scaling | B scaling | 16-pair contribution | Running total |
|---|---|---|---|---:|
| start | — | — | — | 4 |
| `sfk=0` | `2×1=2` | `1×0.5=0.5` | `16×2×0.5=16` | `4+16=20` |
| `sfk=1` | `1×0.5=0.5` | `2×2=4` | `16×0.5×4=32` | `20+32=52` |
| `sfk=2` | `1×2=2` | `1×1=1` | `16×2×1=32` | `52+32=84` |
| `sfk=3` | `2×0.5=1` | `2×0.5=1` | `16×1×1=16` | `84+16=100` |

The four contributions sum to `16+32+32+16=96`. Adding the initial value gives `D=C+96=4+96=100`.

### Source and scope

The equation `D = C + A_real × B_real` comes from [Modern GPU Programming for ML Systems, “Broadcasting Scale Factors Across Warps in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`, and `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `kernels/data_layout.md:238-246`. The input values, C=4 and the running-total sequence form a constructed exact-arithmetic example.

**Not expanded in this deep dive:** rounding, accumulation precision, physical accumulation order, TMEM placement, instruction scheduling and performance. No instruction, kernel, model or GPU ran.

### Next

Step 4 starts a new storage example. It packs the source's `M=128`, `SF_K=4` SFA into one 32-lane base tile and checks both byte totals.

## Step 4 · Pack 128 SFA rows into 32 lanes

> **In one line:** A 128×4 SFA and the `.32x128b` base tile both hold 512 B, with four row groups folded across four TCol cells per lane.

### On the stage

- This is a new storage example, separate from the D=100 arithmetic. `M=128` counts A rows. Every row has the `SF_K=4` scale blocks from Step 1, and each scale factor occupies one byte. `SFA[m,sfk]` therefore names the multiplier for A row m and scale block sfk.
- The logical-SFA card computes `128 rows × 4 scales × 1 B = 512 B`. The base-tile card then appears. A base tile is the block arranged for `tcgen05.cp`; `.32x128b` gives 32 lanes and 128 bits, or 16 B, per lane. Its total is also `32 × 16 B = 512 B`.
- A lane is one of those 32 row slots, reusing the coordinate readers met in Ch. 44 Step 1. A TCol is a 4 B column cell inside a lane. The stage uses the plain phrase row group for 32 consecutive A rows. Its packing rule is `lane = m % 32`, `row group = m // 32`, and `TCol = row group`; the source names the first two results `local_lane` and `Mgroup`. `%` keeps the remainder and `//` drops it, as Step 1 already showed for `//`.
- Four phases follow representative rows `m=0,32,64,96`. Each has lane 0, while its row group is respectively 0, 1, 2 and 3. Its four-byte row `SFA[m,0:4]` fills TCol 0, 1, 2 or 3 on that lane. The left cards retain the complete ranges `m=0…31`, `32…63`, `64…95` and `96…127`; each range supplies 32 rows across lanes 0…31, not 32 rows all assigned to lane 0. The phone says `32 rows → lanes 0…31` beside each representative `SFA[m,0:4]` assignment.
- Blue marks only the current byte account or row group. The final and reduced-motion frames retain all four ranges, all four TCol assignments and the closing `128 rows = 32 lanes × 4 row groups` and `32 lanes × 4 TCol × 4 B = 512 B`. The phone keeps the same records with shorter labels.

### Formula and symbols

$$B_{logical}=M\times SF_K\times1\,\mathrm{B}=128\times4=512\,\mathrm{B}$$

$$B_{tile}=32\times\frac{128\,\mathrm{bits}}{8}=32\times16\,\mathrm{B}=512\,\mathrm{B}$$

$$\mathrm{local\_lane}=m\bmod32,\qquad Mgroup=\left\lfloor\frac{m}{32}\right\rfloor,\qquad TCol=Mgroup$$

$$m=32\times Mgroup+\mathrm{local\_lane}$$

| Symbol | What it means | From where |
|---|---|---|
| $M$ | Number of A rows in this new SFA storage example; 128 | The logical-SFA card |
| $SF_K$ | Scale blocks per row; 4 | Step 1's `64 ÷ 16 = 4` and this step's header |
| $B_{logical}$ | Bytes in the complete logical SFA; 512 B | The left byte account |
| $B_{tile}$ | Bytes in one `.32x128b` base tile; 512 B | The right byte account |
| $m$ | One logical A-row index, from 0 through 127 | Each changing representative row |
| $\mathrm{local\_lane}$ | Source name for the stage's lane: a row slot inside the 32-lane tile, from 0 through 31 | The source formula and the stage's `m % 32` |
| $Mgroup$ | Source name for the stage's row group: 32 consecutive A rows, from 0 through 3 | The source formula and the stage's `m // 32` |
| $TCol$ | Four-byte column cell selected by Mgroup | The destination cards |

### The numbers on the stage

| Representative row | `m // 32` | `m % 32` | Destination for that row's four scale bytes |
|---:|---:|---:|---|
| `m=0` | row group 0 | lane 0 | TCol 0 |
| `m=32` | row group 1 | lane 0 | TCol 1 |
| `m=64` | row group 2 | lane 0 | TCol 2 |
| `m=96` | row group 3 | lane 0 | TCol 3 |

Each row group contains 32 rows, so each group carries `32 × 4 B = 128 B`. Four groups cover `4 × 32 = 128` rows without a gap or overlap. Within each lane, four TCol cells hold `4 × 4 B = 16 B`; across 32 lanes, that is `32 × 16 B = 512 B`.

### Source and scope

The M=128 and SF_K=4 example, both 512-byte accounts, `.32x128b` base shape, and `local_lane = m % 32`, `Mgroup = m // 32`, `TCol = Mgroup` packing rule come from [Modern GPU Programming for ML Systems, “Broadcasting Scale Factors Across Warps in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`, and `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `kernels/data_layout.md:248-276`. The source's full instruction is `tcgen05.cp.32x128b.warpx4`; this slide uses only its `.32x128b` base shape. The representative rows are source examples, evaluated here as exact layout arithmetic.

**Not expanded in this deep dive:** `byte = sfk`, `byte_offset`, SFB, `.warpx4` replication, four physical TMEM addresses, instruction execution and performance. No instruction, kernel, model or GPU ran.

### Next

Step 5 keeps the same base tile. It follows `SFA[64,2]` into TCol 2, byte 2 and byte offset 10 inside local lane 0.

## Step 5 · Locate SFA[64,2] at byte offset 10

> **In one line:** `SFA[64,2]` selects local lane 0, TCol 2 and byte 2, so its offset inside that lane is `2×4+2=10 B`.

### On the stage

- This step keeps Step 4's storage example and zooms into local lane 0. `SFA[64,2]` means the scale factor for A row `m=64` and scale block `sfk=2`. The first phase names that logical byte before locating it.
- The next phase evaluates `64 % 32 = 0` and `64 // 32 = 2`. These give `local_lane=0` and `Mgroup=TCol=2`, so TCol 2 is the destination four-byte cell. The desktop card shows the source names `local_lane` and `Mgroup`; the phone card shortens them to `lane` and `TCol` without changing the values.
- The byte rule is `byte = sfk`. Phase 2 labels the four positions in every TCol as bytes 0, 1, 2 and 3, then selects byte 2 in TCol 2. An offset is a byte position inside one local lane. It is not a separate copy or a whole-TMEM linear address.
- Phase 3 evaluates `byte_offset = TCol×4 + byte = 2×4+2 = 10 B`. The multiplication skips two complete four-byte TCol cells; adding byte 2 then selects the third byte inside TCol 2. The target cell retains `byte 2 · 10 B`.
- Phase 4 compares `SFA[0,2]`, `SFA[32,2]`, `SFA[64,2]` and `SFA[96,2]`. They all have `sfk=2` and local lane 0, but their TCol values are 0, 1, 2 and 3. Their offsets are therefore 2, 6, 10 and 14 B. These are four different cells, not four copies.
- Blue marks only the current source, coordinate, byte, formula or comparison. The final and reduced-motion frames retain all four TCol grids, the byte labels, the four sfk=2 offsets, and the complete target chain `SFA[64,2] → lane 0 → TCol 2 → byte 2 → 10 B`. The current swatch disappears. No copies have appeared yet. The closing question asks how this byte reaches four TMEM partitions.

### Formula and symbols

$$\mathrm{local\_lane}=m\bmod32,\qquad Mgroup=\left\lfloor\frac{m}{32}\right\rfloor,\qquad TCol=Mgroup$$

$$\mathrm{byte}=\mathrm{sfk},\qquad \mathrm{byte\_offset}=TCol\times4+\mathrm{byte}$$

| Symbol | What it means | From where |
|---|---|---|
| $m$ | Logical A-row index; 64 for the followed byte, and 0, 32, 64 or 96 in the comparison | The source and comparison records |
| $\mathrm{sfk}$ | Scale-block index from Step 1; 2 in every compared row | `SFA[m,2]` |
| $\mathrm{local\_lane}$ | Row slot inside the 32-lane base tile; 0 for all four compared rows | `m % 32` |
| $Mgroup$ | Source name for the row group; 2 for the target | `m // 32` |
| $TCol$ | Four-byte column cell selected by Mgroup; 2 for the target | Step 4's packing rule |
| $\mathrm{byte}$ | Byte position inside one TCol cell, equal to sfk; 2 here | The phase-2 byte labels |
| $\mathrm{byte\_offset}$ | Byte position inside one local lane after skipping complete TCol cells; 10 B for the target | The phase-3 formula |
| $4$ | Bytes in one TCol cell, from Step 4 | The `4 B cell` labels |

### The numbers on the stage

For the target:

$$64\bmod32=0,\qquad \left\lfloor\frac{64}{32}\right\rfloor=2$$

$$\mathrm{byte\_offset}=2\times4+2=10\,\mathrm{B}$$

| Logical scale byte | `m % 32` | `m // 32 = TCol` | `byte = sfk` | `byte_offset = TCol×4 + byte` |
|---|---:|---:|---:|---:|
| `SFA[0,2]` | 0 | 0 | 2 | `0×4+2 = 2 B` |
| `SFA[32,2]` | 0 | 1 | 2 | `1×4+2 = 6 B` |
| `SFA[64,2]` | 0 | 2 | 2 | `2×4+2 = 10 B` |
| `SFA[96,2]` | 0 | 3 | 2 | `3×4+2 = 14 B` |

The four source bytes do not share a TMEM cell. Their different TCol values make their offsets different even though sfk and local_lane are unchanged.

### Source and scope

The rule `byte = sfk`, `byte_offset = TCol·4 + byte`, the target `SFA[64,2]`, and the comparison with rows 0, 32, 64 and 96 come from [Modern GPU Programming for ML Systems, “Broadcasting Scale Factors Across Warps in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`, and `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `kernels/data_layout.md:276-292`. The arithmetic is evaluated exactly on the stage.

**Not expanded in this deep dive:** `.warpx4`, the four TMEM partitions, the `R[4 : 32@TLane]` replication term, SFB, instruction execution and performance. No instruction, kernel, model or GPU ran.

### Next

Step 6 keeps the same logical byte and follows `.warpx4`. It computes the byte's four physical `(TLane,TCol,byte)` addresses and contrasts them with Step 5's four different source cells.

## Step 6 · Replicate one byte across four TMEM partitions

> **In one line:** `.warpx4` copies `SFA[64,2]` into four 32-lane partitions, changing TLane to 0, 32, 64 and 96 while TCol and byte stay 2.

### On the stage

- Step 5's source card keeps one logical byte: `SFA[64,2]` at `local_lane=0`, `TCol=2`, `byte=2` and `byte_offset=10 B`. TMEM uses lane and column coordinates, introduced in Ch. 44 Step 1. The offset is a position inside a local lane, not a whole-TMEM linear address.
- The header names the consumer throughout: a block-scaled MMA reads TMEM through four partitions. A partition is one 32-lane region, as Ch. 48 Step 4 showed, and each region must provide the complete scale tile. Phase 1 highlights the `.warpx4` rule, which multicasts the packed base tile into all four regions. Multicast means copying the same input to every destination.
- Four phases then write the same record into partitions `p=0,1,2,3`. Their TLane ranges are `0…31`, `32…63`, `64…95` and `96…127`. Each completed row evaluates `TLane = local_lane + 32·p` and shows the resulting `(TLane,TCol,byte)` address. The addresses are `(0,2,2)`, `(32,2,2)`, `(64,2,2)` and `(96,2,2)`. TCol, byte and the local 10 B offset do not change.
- The progress card counts completed physical copies from 0/4 to 4/4 while the logical source card stays singular. Blue marks only the current source, replication rule or destination. Waiting rows contain no address; each address appears when its own copy is written.
- The final and reduced-motion frames retain the source, all four addresses, `TLane = local_lane + 32·p`, `R[4:32@TLane]`, and `1 logical byte → 4 physical copies`. Ch. 44 Step 3 introduced this R notation for recording physical copies. The closing comparison says that Step 5's four cells held different source bytes with different TCol values, whereas Step 6 holds copies of one source byte at different TLane values. Every partition can now read that same scale at TCol 2, byte 2. The phone keeps the same records and coordinates in shorter rows.

### Formula and symbols

$$\mathrm{TLane}=\mathrm{local\_lane}+32p$$

$$\mathrm{R}[4:32@\mathrm{TLane}],\qquad r\in\{0,1,2,3\}$$

The four replica indices produce TLane offsets `0, 32, 64, 96`. The R term records physical locations; it does not add logical scale factors.

| Symbol | What it means | From where |
|---|---|---|
| $\mathrm{local\_lane}$ | The byte's row slot inside the packed base tile; 0 | Step 5's source card |
| $p$ | Partition index; 0, 1, 2 or 3 | Each destination row |
| $\mathrm{TLane}$ | Physical TMEM lane coordinate after replication | `local_lane + 32·p` on each completed row |
| $TCol$ | Four-byte column cell; stays 2 | Step 5 and every destination row |
| $\mathrm{byte}$ | Byte position inside that TCol cell; stays 2 | Step 5 and every destination row |
| $\mathrm{byte\_offset}$ | Byte position inside each local lane; stays 10 B | Step 5's `2×4+2=10 B` |
| $r$ | Independent replica index used by the R notation | Ch. 44 Step 3 and the final R record |
| $\mathrm{R}[4:32@\mathrm{TLane}]$ | Four physical copies separated by 32 TLane rows | The final replication account |

### The numbers on the stage

| Partition $p$ | Partition's TLane range | Evaluate $\mathrm{TLane}=0+32p$ | Physical `(TLane,TCol,byte)` | Local offset |
|---:|---|---|---|---:|
| 0 | `0…31` | `0+32×0=0` | `(0,2,2)` | 10 B |
| 1 | `32…63` | `0+32×1=32` | `(32,2,2)` | 10 B |
| 2 | `64…95` | `0+32×2=64` | `(64,2,2)` | 10 B |
| 3 | `96…127` | `0+32×3=96` | `(96,2,2)` | 10 B |

The four partitions cover `4 × 32 = 128` TLane rows. They hold four physical copies of one logical scale byte, not four new scale factors and not Step 5's four different rows `m=0,32,64,96`.

### Source and scope

The four-partition consumer rule, `.warpx4` multicast, `TLane = local_lane + 32·p`, the four addresses and `R[4:32@TLane]` come from [Modern GPU Programming for ML Systems, “Broadcasting Scale Factors Across Warps in TMEM” and “Representing Multiple Physical Locations with Replication”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`, and `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `kernels/data_layout.md:289-322`. The stage evaluates that layout rule exactly; it does not report an instruction result.

**Not expanded in this deep dive:** SFB packing, `scale_vec` selectors, the instruction's completion protocol, physical copy timing and performance. No instruction, kernel, model or GPU ran.

### Next

This closes the planned six-step chain: K blocks, separate A/B scaling, D=100, base-tile packing, offset 10 and four physical copies. The chapter remains a draft with no ready successor and leaves no deferred question on the stage.
