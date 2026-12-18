## Step 1 · TMEM needs two coordinates

> **In one line:** A linear memory address is one integer, but a TMEM position needs a lane coordinate and a column coordinate.

### On the stage

- The opening recalls Chapter 43's single linear slot and introduces TMEM as storage with lane and column axes. Blue marks the ordinary linear `@m` example; orange marks TMEM's named coordinates. Rows and columns start at zero.
- The left panel shows the source's ordinary `8 × 16` row-major layout. The right panel is only an `8 × 8` schematic of two axes, not a scale drawing or a claim that TMEM has 64 cells. The first TMEM phase gives the actual extents separately: 128 lane rows and up to 512 columns, with 32 bits per column.
- The accumulator card defines an accumulator as storage for matrix results. This one uses 128 lanes and 256 columns, written `128 × 256`. These actual dimensions do not come from the schematic grid.
- The worked selection is the constructed coordinate `(row 2, column 3)`. In the ordinary layout it produces `2×16 + 3 = 35@m`, and the selected linear cell receives a blue outline and the label 35 on desktop.
- The same coordinate in TMEM produces `2@TLane + 3@TCol`. The selected schematic cell receives an orange outline. The formula panel places `linear: (2,3) → 35@m` and `TMEM: (2,3) → 2@TLane + 3@TCol · not 35` together. The second result is a pair of axis coordinates, not arithmetic that evaluates to 35.
- The closing card returns to global cell 43 and asks why it needs a lane ID and a fragment slot. It does not assert their values yet; Step 2 will derive them. This keeps the preview a question rather than an unexplained result. Phones split the preview onto two lines.

### Formula and symbols

$$S[(8,16):(16@m,1@m)],\qquad f_m(2,3)=2\cdot16+3=35@m$$

$$S[(128,256):(1@TLane,1@TCol)],\qquad f_T(2,3)=2@TLane+3@TCol$$

| Symbol | What it means | From where |
|---|---|---|
| $@m$ | One linear-memory address axis | The pinned ordinary-layout example |
| $f_m(2,3)$ | Linear position for the constructed row-2, column-3 selection | The left formula |
| $@TLane$ | TMEM's lane axis | The pinned TMEM layout |
| $@TCol$ | TMEM's column axis | The pinned TMEM layout |
| $f_T(2,3)$ | The two named coordinates for that same logical selection | The right formula |

The plus sign in `2@TLane + 3@TCol` combines two contributions to the physical location. It does not turn them into one integer. The source writes `f_D(x)=row@TLane+col@TCol`; this step uses `f_T` to keep that TMEM mapping distinct from the ordinary `f_m` mapping.

### The numbers on the stage

- Actual TMEM extents: 128 lane rows and up to 512 columns, with 32 bits per column.
- Accumulator: 128 lanes × 256 columns.
- Ordinary layout: `2 × 16 + 3 = 35`, so the selected address is `35@m`.
- TMEM: the selected pair is `(TLane 2, TCol 3)`, not integer 35.
- The `8 × 8` grid is schematic only. It does not replace or rescale the actual extents.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:166-192` and `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:173-205` define the TMEM axes, actual extents, accumulator example and ordinary `8 × 16` comparison at the pinned commits. The selected `(2,3)` coordinate is constructed for this side-by-side calculation. TMEM hardware instructions, CTA scheduling and performance are not expanded in this deep dive. No model or GPU ran.

### Next

Step 2 returns to global cell 43 and derives its lane ID 21 and fragment slot 1 from its row and column.

## Step 2 · Cell 43 has an owner and a local slot

> **In one line:** A register fragment spreads an 8 × 8 tile across 32 lanes, so cell 43 needs both lane ID 21 and local slot 1.

### On the stage

- This is a new storage example, separate from Step 1’s TMEM. A register fragment is one 8 × 8 tile spread across a warp. A warp is 32 workers, called lanes, working together. These warp lane IDs are not TMEM’s lane-row coordinates. Blue marks the logical tile, whose 64 cell IDs run row by row from 0 to 63. Desktop labels every cell. Phones keep the same cells and data but label only selected cell 43 inside the grids; the warp header names selected lane 21 so both slot rectangles stay unobstructed.
- Orange marks the physical lane and slot coordinates. The warp panel has 32 lane cards, each split into two empty slot boxes. The count is `32 lanes × 2 slots = 64 values`; a slot is a value’s place inside one lane, not another global memory address.
- The first calculation recovers the logical coordinate: `43 = 5×8+3`, hence row 5, column 3. Cell 43 receives the blue selected outline.
- Each row has `8÷2=4` column pairs. Pairs also count from zero: columns 0 and 1 are pair 0, so columns 2 and 3 are pair 1. The lane calculation is `5×4+1=21`, so lane 21 receives the orange owner outline. On phones the pair and lane calculations use separate lines, and the warp header names lane 21.
- Within pair 1, column 3 has local position `3−2×1=1`. Positions count from zero. Slot 1 in lane 21 receives the stronger orange outline, and the result reads `43 → 21@laneid + 1@reg`.
- Phase 5 gives those coordinates a consumer. An m8n8 operand consumer looks up logical cell 43 by selecting owner lane 21 and then its local slot 1, yielding that cell's operand value. This is a layout lookup only; no instruction executes.
- The phase-6 closing question asks how one value can have four physical copies. It previews replication without changing this step’s one-to-one mapping.

### Formula and symbols

$$S[(8,4,2):(4@laneid,1@laneid,1@reg)]$$

$$(c_0,c_1,c_2)=(5,\lfloor3/2\rfloor,3\bmod2)=(5,1,1)$$

$$f_D(43)=(c_0\cdot4+c_1)@laneid+c_2@reg=21@laneid+1@reg$$

| Symbol | What it means | From where |
|---|---|---|
| $c_0$ | Logical row, 5 | `43 = 5×8+3` on the stage |
| $c_1$ | Column-pair index, 1 | Columns 2 and 3 form pair 1 |
| $4$ | Lane-ID stride contributed by each logical row | `8 columns ÷ 2 columns per pair = 4 pairs per row` |
| $c_2$ | Fragment slot within that lane, 1 | `3 mod 2`, also written `3−2×1` on the stage |
| $@laneid$ | Axis naming the owning lane within the warp | The pinned register-fragment layout |
| $@reg$ | Axis naming the slot local to that lane | The pinned register-fragment layout |
| $f_D(43)$ | The two physical coordinates of logical cell 43 | Substitution into the layout function |

The source writes integer division as `col//2` and remainder as `col%2`. The stage uses the equivalent subtraction `3−2×1` so it needs no new operator. The plus sign in the layout notation combines coordinates; it does not add lane IDs and slots into one integer.

### The numbers on the stage

- Logical tile: `8 × 8 = 64` values.
- Physical storage: `32 lanes × 2 slots = 64` values.
- Logical selection: `43 = 5×8+3`, hence `(row 5, column 3)`.
- Each row has `8 columns ÷ 2 columns per pair = 4 pairs`. Pairs count from zero: columns 0 and 1 are pair 0, and columns 2 and 3 are pair 1.
- Owner: `lane ID = 5×4+1 = 21`.
- Local position: `slot = 3−2×1 = 1`, counting from zero.
- Final position: `43 → 21@laneid + 1@reg`.
- Consumer lookup: logical cell 43 → owner lane 21 → local slot 1 → that cell's operand value. The stage does not execute an instruction.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:194-224` and `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:207-245` define the m8n8-style fragment, 32 lanes, two slots per lane, the layout function and this cell-43 example at the pinned commits. `@reg` is lane-local. The m8n8 operand consumer demonstrates who uses these coordinates: owner lane first, local slot second, then the operand value. The stage performs only that layout lookup; it does not execute a Tensor Core instruction. A particular instruction may pack several low-precision values into one 32-bit hardware register; that packing and performance are not expanded in this deep dive. No model or GPU ran.

### Next

Step 3 distinguishes replication, which records several physical copies, from offset, which shifts one position without creating a copy.

## Step 3 · R adds places, O moves one place

> **In one line:** In the GPU-mesh comparison, replication puts one logical value in two physical locations; offset moves its single location without making another copy.

### On the stage

- A 2 × 2 GPU mesh is four GPUs identified by `(@gpuid_x,@gpuid_y)`. The base gives each logical value one position. Blue marks that original position; orange marks a position added by replication or selected by the offset.
- The opening answers Step 2’s four-copy question directly: `R[4:32@TLane]` gives replica indices `r=0,1,2,3`, TLane offsets `0,32,64,96`, and four physical copies. This general R rule is separate from the two-copy GPU-mesh comparison below.
- The shared input is `(y=1,row=2,col=3)`. The base layout maps it to `gpuid_y=1` and local `m=2×8+3=19`, on device `(0,1)`. The same input feeds the R and O panels independently; they are alternative outcomes, not two events in one sequence.
- The R panel shows `R[2:1@gpuid_x]`. Replica index `r=0` keeps device `(0,1)`, and `r=1` adds device `(1,1)`. The final count is one logical value and two physical copies, both at local offset 19.
- The O panel independently applies `O[1@gpuid_x]`. It shifts the original value from `(0,1)` to `(1,1)`. The old device is empty, one physical copy remains, and its local offset is still 19.
- The final lines retain the R4 offsets `0,32,64,96` and the comparison: R means more physical places; O means one moved place and no new copy. Phones keep the same records and place the R4 replica IDs and offsets below the two panels.

### Formula and symbols

$$base=S[(2,4,8):(1@gpuid_y,8@m,1@m)]$$

$$m=2\cdot8+3=19$$

$$R[2:1@gpuid_x]:\quad D_R=\{(0,1),(1,1)\},\qquad |D_R|=2$$

$$O[1@gpuid_x]:\quad D_O=\{(1,1)\},\qquad |D_O|=1$$

| Symbol | What it means | From where |
|---|---|---|
| $m$ | Local linear offset inside a device | `row×8+col` in the base layout |
| $@gpuid_x$ | Device axis shifted by this example’s R and O terms | The pinned GPU-mesh example |
| $@gpuid_y$ | Device axis used by the base layout | The pinned base layout |
| $r$ | Independent replica index, `0…n−1`; R4 uses `0,1,2,3`, and mesh R2 uses `0,1` | The pinned definition of `R[n:s@axis]` |
| $D_R$ | Set of devices holding the value after replication | The R panel |
| $D_O$ | Set holding the value after the fixed offset | The O panel |
| $\lvert D_R\rvert$ | Number of physical copies after replication, 2 | Two device cards in the R panel |
| $\lvert D_O\rvert$ | Number of physical copies after offset, 1 | One occupied device card in the O panel |

In `R[4:32@TLane]`, 4 gives replica indices `r=0,1,2,3`, and 32 is the stride between their TLane positions, yielding `0,32,64,96`. In `R[2:1@gpuid_x]`, 2 is the number of replica indices and 1 is the per-index stride along `@gpuid_x`. Thus `r=0` and `r=1` produce x positions 0 and 1. In `O[1@gpuid_x]`, 1 is one fixed translation along that axis. R adds physical locations without adding logical data; O changes the location without adding a copy.

### The numbers on the stage

- General replication example: `R[4:32@TLane]`, replica indices `0,1,2,3`, TLane offsets `0,32,64,96`, four physical copies.
- Mesh: `2 × 2 = 4` devices, each named by `(x,y)`.
- Shared input: `(y,row,col)=(1,2,3)`, so `gpuid_y=1` and `m=2×8+3=19`.
- Base: device `(0,1)`, local offset 19.
- Replication: devices `(0,1)` and `(1,1)`, two physical copies, both at local offset 19.
- Offset: device `(1,1)` only, one physical copy at local offset 19; `(0,1)` is empty.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:310-361` and `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:355-420` define the R notation and this exact GPU-mesh comparison at the pinned commits. This step uses that source example directly. The scale-factor values and broadcast instruction behind the R4 example are not expanded; only its replica indices and offsets are shown. Real multi-GPU execution, communication cost and performance are not expanded in this deep dive. No model or GPU ran.

### Next

This closes the data-layout part. Use R when one logical value has several physical copies; use O when one position shifts without a new copy. No later chapter is promised here.
