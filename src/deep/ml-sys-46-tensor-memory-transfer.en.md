## Step 1 · One number block becomes 128 row segments

> **In one line:** Ch. 45’s C0 needs A0 from memory; this new 128 × 64 example shows the same addressing problem: 16 KiB in 128 row segments, 8,192 B apart.

### On the stage

- The title and caption continue Ch. 45’s A0→C0 question: the matrix calculation `C0 = A0 × B0` needs its A0 tile. This chapter starts that answer with a **new larger constructed A0**, explicitly marked on the stage. It is not Ch. 45’s `4 × 2` A0. The stage first names the consumer and the reason the tile must move, then isolates the shared problem of locating the tile’s row segments before any computation can use them.
- A tile is a small number block. This one has 128 rows, numbered 0 through 127, and selects the first 64 numbers from each full row. Each number uses 2 bytes. Global memory is the chip’s large storage. The stage stores one full row and then the next, so unselected columns occupy the addresses between selected row segments.
- The source supplies `K = 4,096` and fp16’s 2-byte elements, but not full A’s row count. This example explicitly constructs full A as `128 × 4,096`. `start` is the first number’s address. Every `start + …` label measures an offset from that address.
- Row 0 contributes one 128-byte segment at `start + 0 B`. Row 1 starts at `start + 8,192 B`. The start distance is the next row’s start minus this row’s start. Both desktop and phone show `4,096 × 2 B = 8,192 B`. They also show `8,192 − 128 = 8,064 B` for the unselected columns between selected segments.
- Rows 2 through 127 repeat the same rule. The stage keeps rows 0, 1, 2 and 127 visible and uses the ellipsis for rows 3 through 126, another 124 segments. Together these are 128 segments. A segment is a consecutive address interval in this logical account, not a claimed hardware transaction. One blue key appears on desktop and phone; blue marks exactly one part being calculated now. The final blue object is the span calculation.
- **Tile bytes** count selected numbers only: 16,384 B, or 16 KiB. **First→last + gaps** measures the address range from the first selected byte through the last, including unselected columns. These are different quantities; the second is not payload and not a byte-transfer measurement.
- Desktop writes the complete span calculation: `127 × 8,192 + 128 = 1,040,512 B ≈ 0.992 MiB`. Phones show the same inputs and comparison as `first→last+gaps = 127×8,192+128 ≈ 0.992 MiB`, using the approximate MiB result rather than repeating the exact byte result. A footnote defines 1 KiB as 1,024 B and 1 MiB as 1,048,576 B.
- The closing question asks what saved rule can find every row’s starting address. This step shows the addressing problem; it does not yet introduce the descriptor or copy instruction.

### Formula and symbols

$$\operatorname{addr}(c,r)=\operatorname{start}+c\times2+r\times8{,}192$$

$$0\le r<128,\qquad0\le c<64$$

$$D_{\mathrm{row}}=64\times2=128\ \text{B},\qquad S=4{,}096\times2=8{,}192\ \text{B}$$

$$P=128\times128=16{,}384\ \text{B}=16\ \text{KiB}$$

$$L=127\times8{,}192+128=1{,}040{,}512\ \text{B}\approx0.992\ \text{MiB}$$

| Symbol | What it means | From where |
|---|---|---|
| $c,r$ | Column and row inside the selected tile | The first 64 columns and rows 0–127 |
| $\operatorname{start}$ | Address of A’s first number | The stage’s `start = first number’s address` label |
| $\operatorname{addr}(c,r)$ | Global-memory address of one selected number | Row-by-row storage and 2 bytes per number |
| $D_{\mathrm{row}}$ | Bytes in one selected row segment | 64 numbers × 2 B |
| $S$ | Next row start minus this row start | Full A’s 4,096 numbers per row × 2 B |
| $P$ | Tile bytes, excluding unselected columns | 128 segments × 128 B |
| $L$ | Address range from the first selected byte through the last, gaps included | Last row offset 127S plus the final 128 B |

The later descriptor vocabulary maps `base` to the stage’s `start`, `stride` to its start distance, and `payload` to its tile bytes. Those technical names belong to the next step; this slide keeps the arithmetic in plain labels.

### The numbers on the stage

| Selected row | Start calculation | Offset from start | Segment length |
|---|---:|---:|---:|
| 0 | $0\times8{,}192$ | 0 B | 128 B |
| 1 | $1\times8{,}192$ | 8,192 B | 128 B |
| 2 | $2\times8{,}192$ | 16,384 B | 128 B |
| 127 | $127\times8{,}192$ | 1,040,384 B | 128 B |

The unselected gap between adjacent selected segments is $8{,}192-128=8{,}064$ B. The last segment ends at offset $1{,}040{,}384+128=1{,}040{,}512$ B. Tile bytes are $128\times64\times2=16{,}384$ selected bytes. Desktop displays the exact span result and its MiB approximation. Phones display the same span inputs and approximate MiB result without repeating the exact byte result.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:489-501` at commit `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` gives the row-major `128 × 64` fp16 tile, `K = 4,096`, 128 segments of 128 bytes, and an 8,192-byte row stride. Its “across 1 MB” wording describes an approximate address range, not 1 MiB of tile bytes. The full `128 × 4,096` matrix and all displayed offsets are this chapter’s explicit construction.

The planned descriptor discussion pins [NVIDIA PTX ISA 9.5, CUDA 13.5 archive, tensor tiled-mode bounding box](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-tiled-mode-bounding-box). This step does not claim that a TMA instruction ran. It does not cover descriptor fields, swizzle, asynchronous completion, cache lines, DRAM traffic, bandwidth or elapsed time. No model, kernel or GPU ran.

### Next

Step 2 introduces the descriptor as a saved addressing rule with base, global shape, stride and tile shape. A separate box-start coordinate selects the same first-64-columns tile. The saved rule reproduces these row starts; no copy is issued, and this chapter remains a draft with no ready successor.

## Step 2 · A descriptor saves the address rule

> **In one line:** Host code creates an opaque tensor map from the descriptor fields; separate coordinates select two different tiles without issuing a copy.

### On the stage

- A **descriptor** is a saved addressing rule. The stage's four-field view is a teaching simplification, not the literal layout of the encoded object. The next blue record names the creator: the **host program**, meaning code running on the CPU, calls `cuTensorMapEncodeTiled`. That call creates `tensorMap`, an opaque 128-byte object. **Opaque** means the host program cannot inspect its encoded fields. The host passes `tensorMap` to the later PTX instruction, which consumes it. Descriptor is the teaching view; tensorMap is the encoded object.
- **B** is the first byte address of `A[0,0]`, symbolic and 16-byte aligned. `globalDim = {4,096, 128}` is the full shape in descriptor order: columns, then rows, measured in elements. It is not the display-order shape `128 × 4,096`.
- `globalStrides = {8,192 B}` is the full-row jump, derived from `4,096 × 2 B`. It is not the `8,064 B` unselected gap after a selected 128-byte row segment.
- `boxDim = {64, 128}` is the tile shape in the same column-then-row order. **Tile start** is a separate input, `tensorCoords = {0, 0}`, not a saved global-stride entry. The right panel keeps Step 1's full A and all four sample row segments. The address rule reproduces every original row start.
- The final blue card keeps the same tensorMap but supplies a second coordinate, `tensorCoords = {64, 0}`. It selects columns 64–127 instead of 0–63. Row 0 now starts at `B + 64 × 2 B = B + 128 B`; later rows still add multiples of the same 8,192 B stride. This is another application of the same descriptor, not a new mechanism. The desktop and phone both retain this second coordinate in the final and reduced states.
- Blue marks one object at a time: the repeated pattern, host creation, origin and shape, stride, tile shape and first coordinate, address rule, then second coordinate. The closing action compares that second coordinate rather than issuing a copy. The lifecycle is constructed; no descriptor was actually encoded and no `cp.async.bulk.tensor` or GPU ran.

### Formula and symbols

$$e=2\ \text{B},\qquad S=4{,}096e=8{,}192\ \text{B}$$

$$G=(4{,}096,128),\qquad Q=(64,128),\qquad q_0=(0,0),\qquad q_1=(64,0)$$

$$\operatorname{addr}(c,r)=B+ce+rS$$

$$\operatorname{rowStart}(r)=\operatorname{addr}(0,r)=B+rS$$

$$\operatorname{boxStart}(q_1)=B+64e=B+128\ \text{B}$$

| Symbol | What it means | From where |
|---|---|---|
| $B$ | Base byte address of `A[0,0]`; symbolic and 16-byte aligned | `first address` on the stage |
| $e$ | Bytes per fp16 value | Step 1: 2 B |
| $S$ | Byte stride between adjacent full-row starts | $4{,}096e$ on the stage |
| $G$ | `globalDim`, the full shape in descriptor order | Stage: 4,096 columns, then 128 rows |
| $Q$ | `boxDim`, the tile shape in descriptor order | Stage: 64 columns, then 128 rows |
| $q_0$ | First `tensorCoords`, selecting columns 0–63 | Stage: $(0,0)$ |
| $q_1$ | Second `tensorCoords` under the same tensorMap, selecting columns 64–127 | Final stage card: $(64,0)$ |
| $\operatorname{boxStart}(q_1)$ | Byte address where the second tile's row 0 starts | $B+64e$ |
| $c,r$ | Zero-based column and row in full A, not box-local coordinates | `globalDim`; the second box starts at $c=64$ |
| $\operatorname{addr}(c,r)$ | Byte address of one selected value; `address(c,r)` on the stage | This example's non-interleaved, unit-traversal layout |
| $\operatorname{rowStart}(r)$ | Byte address where selected row $r$ begins; `row start(r)` on the stage | Set $c=0$ in the address rule |

This is the reduction for this 2D, non-interleaved, unit-traversal example. It is not a universal formula for interleaving, non-unit traversal strides or other modes.

### The numbers on the stage

| Selected start | Substitution in $B+rS$ | Offset from $B$ |
|---|---|---:|
| Row 0, column 0 | $B+0\times8{,}192$ | 0 B |
| Row 1, column 0 | $B+1\times8{,}192$ | 8,192 B |
| Row 2, column 0 | $B+2\times8{,}192$ | 16,384 B |
| Row 127, column 0 | $B+127\times8{,}192$ | 1,040,384 B |

The first selected box covers columns 0–63 inside the global 0–4,095 and rows 0–127 inside the global 0–127. It is fully in bounds. Each selected row contains $64\times2=128$ B, matching Step 1.

The second box covers columns 64–127, also fully in bounds. Its row-0 start is $B+64\times2=B+128$ B. Its row-1 start is $B+128+8{,}192=B+8{,}320$ B. Only the coordinate changed; globalDim, globalStrides and boxDim stayed fixed.

### Implementation mapping and limits

The CUDA Driver API calls the encoder inputs `globalAddress`, `globalDim`, `globalStrides` and `boxDim`. `tensorCoords` is separate: it belongs to the later PTX copy instruction, not to `cuTensorMapEncodeTiled`. The constructed values satisfy these documented conditions:

| Field or condition | This example |
|---|---|
| Rank | 2, within the supported 1–5 dimensions |
| `globalAddress` | Symbolic $B$, required to be 16-byte aligned |
| `globalDim` | 4,096 and 128 elements; both nonzero and at most $2^{31}$ |
| `globalStrides` | One entry, 8,192 B; a multiple of 16 B and below $2^{40}$ B |
| `boxDim` | 64 and 128 elements; both within 1–256 |
| Inner box width | $64\times2=128$ B, a multiple of 16 B |

`elementStrides = {1,1}` means no elements are skipped while traversing the box. This **Derived · not drawn** implementation detail is distinct from the 8,192 B global row stride. Interleaving, out-of-bounds fill and other traversal modes are outside this step.

### Source and scope

[NVIDIA PTX ISA 9.5 §5.5.1](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-dimension-size-format) defines tensor dimensions and element sizes. [§5.5.3.1](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-tiled-mode-bounding-box) defines the bounding box and its starting coordinates. [§5.5.8](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-tensormap) defines the 128-byte opaque tensor map. [CUDA Driver API 13.5 `cuTensorMapEncodeTiled`](https://docs.nvidia.com/cuda/archive/13.5.0/cuda-driver-api/cuda_driver_api/group__CUDA__TENSOR__MEMORY.html#group__cuda__tensor__memory_1gaa7c7d2aaac9e49294304e755e6f341d7) gives the field order, units and limits used above. `Awesome-ML-SYS-Tutorial/kernels/data_layout.md:501` motivates the saved descriptor; its later copy and swizzle discussion is not covered here.

**Not expanded in this deep dive:** the tensor map's binary layout, swizzle selection, shared-memory layout, `cp.async.bulk.tensor`, asynchronous completion, cache lines, DRAM transactions, bandwidth and elapsed time. The host-creation sequence is a constructed lifecycle; no descriptor was encoded and no copy, model, kernel or GPU ran.

### Next

Step 3 introduces the consumer: `cp.async.bulk.tensor` applies the saved descriptor at `tensorCoords = {0, 0}` and gathers all 128 separated row segments into one 16 KiB tile in small on-chip storage.

## Step 3 · One instruction gathers the whole tile

> **In one line:** `cp.async.bulk.tensor` applies Step 2's descriptor at `(0,0)`, moving all 128 separated row segments into one 16 KiB tile in small on-chip storage.

### On the stage

- **TMA** is the tile copier: hardware that copies a whole tile by following a saved rule. The stage reuses Step 2's name, **descriptor**, rather than adding a second name for it. The separate tile start remains `(0,0)`. The slide says only **one copy instruction**. The implementation name `cp.async.bulk.tensor` stays in the off-stage source note so TMA is the slide's only new technical name.
- The first blue object is the saved rule. The instruction then becomes blue and issues **one copy for the whole tile**. It does not issue one instruction per row or per value. **One instruction is not one memory access.** A memory access is one hardware read or write. One program instruction can cause many such accesses; the stage does not show or count them.
- The same tile packet starts in global memory, moves through the TMA panel, and finishes in small on-chip storage. Global memory is the chip's large storage from Step 1. Small on-chip storage is the destination for later tile calculations. The packet's movement shows direction and location, not a measured hardware timeline.
- After the gather, the destination holds 128 rows of 128 B, or 16,384 B = 16 KiB. It keeps the same row and column labels. This logical view does not claim a particular physical storage order or an unswizzled layout. It also does not copy the unselected columns inside the 0.992 MiB source address span.
- The closing line keeps the instruction/access distinction beside the result: separated rows form one 16 KiB tile. This slide does not introduce asynchronous completion, a done signal or permission to read.

### Formula and symbols

$$Q=(64,128),\qquad q=(0,0),\qquad C=1$$

$$P=128\times(64\times2)=16{,}384\ \text{B}=16\ \text{KiB}$$

| Symbol | What it means | From where |
|---|---|---|
| $Q$ | The tile shape: 64 columns and 128 rows | Step 2's `boxDim`, reused by this instruction |
| $q$ | The tile's starting column and row | The stage's tile start `(0,0)` |
| $C$ | Number of copy instructions issued | The stage's `1 copy · whole tile` |
| $P$ | Selected payload bytes, excluding unselected source columns | 128 rows × 128 B on the stage |

The source address span, `127 × 8,192 + 128 = 1,040,512 B`, is not $P$. The copy selects the same 16 KiB tile rather than every unselected column inside that span.

### The numbers on the stage

| Animation phase | Copy object | Small on-chip storage |
|---|---|---|
| Saved rule | Packet in global memory; saved rule beside the instruction | Waiting for the copy; do not read |
| Instruction issued | One whole-tile copy at `(0,0)`; packet still in global memory | Not gathered |
| Packet moving | Packet leaves global memory and reaches TMA | Not gathered |
| Gathered | Packet is in small on-chip storage | 128 × 128 B = 16,384 B = 16 KiB |

Every phase keeps the same four global rows and offsets: 0, 8,192, 16,384 and 1,040,384 B. The animation changes the copy's state and location, not the source matrix or tile coordinates.

### Source and scope

[NVIDIA PTX ISA 9.5 `cp.async.bulk.tensor`](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#data-movement-and-conversion-instructions-cp-async-bulk-tensor) defines the tensor-map and coordinate operands and the bounding-box copy. `Awesome-ML-SYS-Tutorial/kernels/data_layout.md:501,503-509` at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` describes one coordinate-driven tile copy and the global → gather/swizzle → SMEM chain. NVIDIA names the destination shared memory; the stage uses the plain description **small on-chip storage**.

**Not expanded in this deep dive:** exact PTX qualifiers and operands, asynchronous completion, mbarrier operations, read visibility, descriptor encoding, physical swizzle, out-of-bounds fill, cache hints, multicast, cluster destinations, actual memory-transfer counts, bandwidth and elapsed time. The animation is a constructed semantic trace. No instruction, kernel, model or GPU ran.

### Next

Step 4 explains asynchronous completion. TMA copies A0 while the program prepares independent B0. An mbarrier arrival counter reports all 16,384 B, and C0 waits for that counter before reading A0.

## Step 4 · When the later calculation may read

> **In one line:** TMA copies A0 while the program prepares independent B0; an mbarrier arrival counter reports all 16,384 B before C0 reads A0.

### On the stage

- **Asynchronous** means the copy starts now and finishes later. In this constructed schedule, TMA copies A0 while the requesting program prepares B0. That independent work does not read A0 and does not wait beside the copy instruction.
- The next phase marks B0 ready and gathers the same 128 rows of A0 into the same 16 KiB tile. The later calculation still sees **do not read A0**. Gathering the bytes into the destination is not, by itself, permission to consume them.
- **mbarrier** is the copy's arrival counter. It reports done only after all 16,384 B arrive. The count matches the whole tile, and the later calculation is still waiting in this phase.
- In the final phase, the mbarrier wait finishes and `C0 = A0 × B0` may read A0. Desktop retains `started → gathered → all bytes arrived → read` and the two-row schedule. Phones retain the same TMA and program rows in compact form. These rows show order, not measured durations.

### Formula and symbols

$$P=128\times(64\times2)=16{,}384\ \text{B}=16\ \text{KiB}$$

$$\operatorname{completeCount}=P=16{,}384\ \text{B}$$

$$\operatorname{readAfterWait}=\operatorname{wait}(\operatorname{completeCount}=P),\qquad C0=A0\times B0$$

| Symbol | What it means | From where |
|---|---|---|
| $P$ | Selected bytes in the whole A0 tile | Step 3's 128 rows × 128 B |
| $\operatorname{completeCount}$ | Copied bytes reported by the mbarrier arrival counter | The stage's 16,384 B |
| $\operatorname{readAfterWait}$ | The later calculation's read, allowed after its mbarrier wait finishes | Final phase: waited, then C0 may read A0 |
| $A0$ | Input tile that TMA copies and the matrix calculation reads | Ch. 46 Step 1 and this step's TMA row |
| $B0$ | Independent input that the program prepares while TMA copies A0 | This step's constructed program row |
| $C0$ | Matrix calculation that consumes A0 and B0 after the wait | Ch. 45 Step 4 and this step's final reader |

The formula does not measure elapsed time. Preparing B0 can overlap the A0 copy because that work does not read A0. Reading A0 for C0 stays behind the mbarrier wait.

### The numbers on the stage

| Animation phase | TMA row | Program row | Small on-chip storage | Matrix calculation |
|---|---|---|---|---|
| Started asynchronously | Copy A0 | Prepare independent B0 | Not gathered; do not read | Do not read A0 |
| Gathered | Copy continues | B0 ready | 128 × 128 B = 16,384 B = 16 KiB | Still waits |
| mbarrier done | A0 copy complete | Wait for mbarrier | 16 KiB | All 16,384 B arrived; still waits |
| Final | Copy-complete state remains | mbarrier wait finished | 16 KiB, same labels | C0 = A0 × B0 may read A0 |

The 16,384 B completion count comes from the same tile payload as Step 3. B0 is a constructed independent input, not a measured kernel operand. No partial-byte counter, transfer duration or hardware progress percentage is invented.

### Implementation mapping · not drawn

The exact global-to-shared::cta form for this 2D tile is:

```ptx
cp.async.bulk.tensor.2d.shared::cta.global.mbarrier::complete_tx::bytes.tile
  [smemTile], [tensorMap, {0, 0}], [mbar];
```

`smemTile` is the shared-memory destination. `tensorMap` and `{0,0}` describe the global source; there is no separate `[srcMem]` operand. The stage's **mbarrier arrival counter** is the instruction's completion mechanism, not an extra user-visible message object.

Before issuing the copy, the program initializes the mbarrier and arranges an expect-tx transaction count for 16,384 B. Completion performs `complete_tx` with that many copied bytes. The later calculation uses `mbarrier.test_wait` or `mbarrier.try_wait` before reading the destination. Initialization, expect-tx and the wait instructions are **not drawn**. The stage's `waited` label represents their observable result, not a claim that completion needs no synchronization.

The instruction requires `sm_90` or newer. This example uses `.shared::cta.global`; the reverse direction and other CTA-group forms have different operands and completion rules. Reading the destination before completion is undefined behavior, which the stage shortens to **do not read**.

### Source and scope

[NVIDIA PTX ISA 9.5 `cp.async.bulk.tensor`](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#data-movement-and-conversion-instructions-cp-async-bulk-tensor) gives the asynchronous instruction, operands and mbarrier completion. The [asynchronous-copy rules](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#data-movement-and-conversion-instructions-asynchronous-copy) prohibit reading the destination before completion. The [mbarrier completion rules](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#data-movement-and-conversion-instructions-asynchronous-copy-completion-mechanisms-mbarrier) define expect-tx, complete-tx and the explicit wait.

**Not expanded in this deep dive:** the physical swizzle mapping, out-of-bounds fill, cache hints, multicast, cluster destinations, bulk-group completion for other directions, actual memory-transfer counts, bandwidth and elapsed time. The animation is a constructed semantic trace. No instruction, kernel, model or GPU ran.

### Next

Step 5 opens the physical layout inside that readable tile. The descriptor's 128 B swizzle mode permutes 16 B chunks within each row while preserving their logical labels; Step 4's done wait still comes before every read.

## Step 5 · One logical chunk, eight physical slots

> **In one line:** The 128 B swizzle mode moves 16 B chunks to different physical slots without changing their logical labels, spreading one logical chunk across all eight bank groups in an eight-row pattern.

### On the stage

- The new storage-layout term is **swizzle**: moving chunks to different slots in small on-chip storage while their names and values stay unchanged. A slot is a 16 B storage position and corresponds to a four-bank group: `16 B = 4 banks × 4 B`. Global memory does not change. The stage defines XOR and `row mod 8` locally instead of assuming Ch. 43's draft example: different bits give 1, equal bits give 0, and `row mod 8` is the remainder after division by 8.
- The top panel names the descriptor's saved mode, **128 B swizzle**. One selected row still contains `64 × 2 B = 128 B`, now divided into eight chunks of 16 B. Their labels run from chunk 0 through chunk 7. This is a storage-position view of the same readable tile, not another copy and not a later reordering after Step 4.
- The left panel is an explicitly labelled **comparison without swizzle**. Eight constructed readers R0–R7 request logical chunk 3 from rows 0–7 at the same time. Every request reaches slot 3 and the same four-bank group, so this constructed case forms a one-after-another queue. No cycle count or measured timing is claimed.
- The right panel starts with the same input order, then applies the mode. Before the chunk-3 substitutions, it keeps the general rule `slot = logical chunk XOR (row mod 8)` in the final and reduced states. The final slot sequence is `3, 2, 1, 0, 7, 6, 5, 4`: all eight slots and bank groups appear once. Desktop shows the binary substitutions for rows 1, 4 and 7; phones keep the same records in compact form. Both viewports evaluate the boundary row: `127 mod 8 = 7`, so `3 XOR 7 = 4`.
- One eight-row group holds `8 × 128 B = 1,024 B`. Both desktop and phone show `128 ÷ 8 = 16` groups and `16 × 1,024 B = 16,384 B = 16 KiB`; phones abbreviate the second result as 16 KiB without repeating the exact byte count. The values and logical labels have not changed.
- The closing recap keeps `tensorMap → TMA → shared memory → mbarrier wait → C0`. The hand-off names Ch. 47 Step 4's new constructed B tile and separate WGMMA descriptor, including on the phone action. TMA and WGMMA use separate descriptors for separate instructions, but both must describe the same 128 B physical arrangement. Only that mapping rule carries over; this chapter's A0 tile and C0 do not move into Ch. 47. Step 4's wait still comes before the read. The stage does not show the WGMMA instruction or a mismatch yet.
- `dstMem` is the shared-memory destination address. A footnote fixes this constructed destination as **1,024-byte aligned**, so NVIDIA's base offset is 0. This condition is required for the displayed XOR sequence. The final phase moves the blue highlight from the right panel to the newly revealed group and payload account.

### Formula and symbols

`dstMem` is the shared-memory destination address. This constructed destination is 1,024-byte aligned, so the documented base offset is 0 and the formula needs no additional base term.

$$p(r)=r\bmod8,\qquad s(c,r)=c\mathbin{\mathrm{XOR}}p(r)$$

$$0\le c<8,\qquad0\le r<128$$

$$A=8\times128=1{,}024\ \text{B},\qquad N=128\div8=16$$

$$P=N\times A=16\times1{,}024=16{,}384\ \text{B}=16\ \text{KiB}$$

| Symbol | What it means | From where |
|---|---|---|
| $r$ | Logical row in the 128-row tile | Step 1's row labels |
| $c$ | Logical 16 B chunk number within one row | The stage's chunks 0–7 |
| $p(r)$ | Row number inside the repeating eight-row group | This step's local `row mod 8` remainder definition |
| $s(c,r)$ | Storage slot holding logical chunk $c$ on row $r$ | The stage's `slot = logical chunk XOR (row mod 8)` |
| $A$ | Bytes in one eight-row swizzle group | 8 rows × 128 B on the stage |
| $N$ | Number of groups in the full tile | 128 rows ÷ 8 rows per group on the stage |
| $P$ | Full tile payload after permutation | Step 3's unchanged 16,384 B |

XOR compares corresponding bits: different bits produce 1, and equal bits produce 0. `row mod 8` is the remainder after integer division by 8; the boundary uses `127 = 15 × 8 + 7`. XOR permutes positions without changing values or logical chunk labels.

### The numbers on the stage

The stage follows logical chunk 3, so $c=3$ and $s(3,r)=3\mathbin{\mathrm{XOR}}r$ inside the first eight-row group.

| Row $r$ | Substitution | Physical slot $s(3,r)$ |
|---:|---:|---:|
| 0 | $3\mathbin{\mathrm{XOR}}0$ | 3 |
| 1 | $3\mathbin{\mathrm{XOR}}1$ | 2 |
| 2 | $3\mathbin{\mathrm{XOR}}2$ | 1 |
| 3 | $3\mathbin{\mathrm{XOR}}3$ | 0 |
| 4 | $3\mathbin{\mathrm{XOR}}4$ | 7 |
| 5 | $3\mathbin{\mathrm{XOR}}5$ | 6 |
| 6 | $3\mathbin{\mathrm{XOR}}6$ | 5 |
| 7 | $3\mathbin{\mathrm{XOR}}7$ | 4 |

The result is a permutation of slots 0–7, not eight copies of one value. Rows 8–127 repeat the same eight-row group. The boundary row gives $127\bmod8=7$ and $s(3,127)=3\mathbin{\mathrm{XOR}}7=4$. The payload account is $16\times(8\times128)=16{,}384$ B, matching Steps 1, 3 and 4.

### Implementation mapping · derived, not drawn

The CUDA field is `swizzle = CU_TENSOR_MAP_SWIZZLE_128B`. This example's inner box width is `64 × 2 B = 128 B`, which meets the documented requirement that the inner dimension not exceed the 128 B swizzle size. The stage also fixes `dstMem` to a 1,024-byte-aligned address, giving base offset 0 for the exact mapping above.

With the source discussion's 4-byte bank granularity, one 16 B chunk covers four banks. **Derived · not drawn:** slot $s$ corresponds to banks $4s$ through $4s+3$. Thus the eight slots represent eight disjoint four-bank groups. The stage names the groups but does not print these bank numbers or claim a cycle count.

Every operation must use the swizzle mode that matches the physical tile it reads. Ch. 47 Step 4 starts a new constructed B tile with the same 128 B arrangement. Its WGMMA matrix descriptor is separate from TMA's descriptor and must match that new tile's arrangement, not move this chapter's A0 tile into the example.

### Source and scope

[NVIDIA PTX ISA 9.5 §5.5.7, Swizzling Modes](https://docs.nvidia.com/cuda/archive/13.5.0/parallel-thread-execution/index.html#tensor-swizzling-modes) defines the shared-memory swizzle layouts. [CUDA Driver API 13.5 `cuTensorMapEncodeTiled`](https://docs.nvidia.com/cuda/archive/13.5.0/cuda-driver-api/cuda_driver_api/group__CUDA__TENSOR__MEMORY.html#group__cuda__tensor__memory_1gaa7c7d2aaac9e49294304e755e6f341d7) defines `CU_TENSOR_MAP_SWIZZLE_128B` and the inner-width constraint. `Awesome-ML-SYS-Tutorial/kernels/data_layout.md:503-513` at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` gives the gather-plus-swizzle chain, the eight-row 128 B pattern and the XOR mapping.

**Not expanded in this deep dive:** other swizzle modes, bank-conflict cycle counts, physical transactions, descriptor encoding, register load instructions, bandwidth and elapsed time. The animation is a constructed address-mapping trace. No instruction, kernel, model or GPU ran.

### Next

Ch. 47 Step 4 starts a **new constructed B-tile and scalar example**. It carries over only the 128 B mapping rule. Its scalar `A0=2`, `B0=3` and `C0=4` belong to `D0=A0×B0+C0`; they are not this chapter's A0 tile, independent B0 input or C0 consumer. A separate WGMMA descriptor repeats the 128 B rule and finds the new B0=3. A constructed no-swizzle mismatch then reads a different logical chunk and changes the arithmetic result. This chapter remains a draft with no ready navigation successor.
