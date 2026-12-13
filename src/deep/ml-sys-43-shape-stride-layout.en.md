## Step 1 · Find twelve values with shape and strides

> **In one line:** A `3 × 4` matrix uses strides `(4, 1)` to map every logical cell to one of twelve storage slots.

### On the stage

- Blue marks the matrix view and orange marks the slot view. The first action states that both views hold the same twelve values. They are two presentations of those values, not two different models. The matrix has three rows and four columns, with row index `i` and column index `j` counted from zero. Its values are 2, 4, …, 24. At first, the matching slots contain question marks: the matrix alone does not say where each value sits.
- The slot view then fills positions 0–11 with the same values. Slot labels remain below the values. The slot panel receives a thicker outline when this record changes. On phones, the matrix, slots and formula panels stack vertically without changing any value or index.
- `shape = (3, 4)` appears beneath the matrix: three rows, four columns, twelve cells. The top line defines shape as the ordered pair `(row count, column count)`. This recalls the shapes used in Ch. 41 and Ch. 42 rather than introducing a new dimension vocabulary.
- `strides = (4, 1)` appears next, with the slot panel highlighted. The top line defines a stride as how many slots to move when an index increases by one. The row stride is four and the column stride is one. The action states the same rule in words; desktop also notes that each matrix row occupies four consecutive values.
- The general address rule arrives in its own phase: `slot(i, j) = i × 4 + j × 1`. The action defines `slot(i, j)` as the position at row `i`, column `j`. Phones simplify the general line to `slot(i,j)=4i+j`.
- The worked example arrives next. It selects by row and column in the matrix and by computed address in storage, giving both selected objects thicker outlines. The calculation is `slot(2, 1) = 2 × 4 + 1 × 1 = 9`, and slot 9 contains 20. Desktop writes `row 2, column 1 → slot 9 → value 20`. Phones split the result into `slot(2, 1) = 9`, `2×4 + 1×1 = 9`, and `row 2, col 1 → 20`. These are simplified presentations of the same formulas, not different records.
- The final phase recaps the rule without introducing another object or promising an unwritten step. It retains both views, shape, strides, the general formula and the worked example.

### Formula and symbols

$$S[(3,4):(4,1)],\qquad \operatorname{slot}(i,j)=i s_0+j s_1=4i+j$$

| Symbol | What it means | From where |
|---|---|---|
| $S[(3,4):(4,1)]$ | Shape–stride notation for this layout | The pinned source example |
| $i$ | Zero-based row index | The matrix view |
| $j$ | Zero-based column index | The matrix view |
| $s_0$ | Row stride: four element slots | `strides = (4, 1)` |
| $s_1$ | Column stride: one element slot | `strides = (4, 1)` |
| $\operatorname{slot}(i,j)$ | Element position at row $i$, column $j$ | The formula panel |

The strides are element counts, not byte counts. `slot` is an offset inside this line of storage, not an absolute memory address.

### The numbers on the stage

- Shape: $3\times4=12$ cells.
- Row 0 starts at slot 0, row 1 at slot $1\times4=4$, and row 2 at slot $2\times4=8$.
- Selected cell: $\operatorname{slot}(2,1)=2\times4+1\times1=9$.
- Slot 9 contains value 20, so row 2, column 1 maps to slot 9 and value 20.
- Applying the same rule to all twelve coordinates produces slots 0 through 11 without a gap.

The source sequence is 0 through 11. The stage uses the constructed even values 2 through 24 in the same order so that no value equals its slot number. This makes the coordinate calculation necessary; the values remain a constructed example, not model output.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:31-55` defines the model and this `3 × 4` layout at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`. The corresponding original is `chapter_data_layout/index.md:28-59` at `mlc-ai/modern-gpu-programming-for-mlsys@3a24144defa6da03d4ab8a1dfcf513b18007d15f`. NumPy's byte-based strides, other layouts and performance measurements are not expanded in this deep dive. No model or GPU ran.

[zero-to-sglang Part I Chapter 3](https://zero-to-sglang.datawhale.cc/eng/part1/Chapter3_Introduction_to_GPU.html) explains the memory hierarchy and tiling path around this example. Its §4.2.3 does not derive shape–stride addressing; this step supplies that calculation. The [MLC data-layout chapter](https://mlc.ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.html) is the original mechanism reference.

### Next

Step 2 transposes the logical matrix and checks whether it can read the same storage with new strides.

## Step 2 · Transpose without copying

> **In one line:** The transposed view swaps shape and strides to `(4, 3)` and `(1, 4)`, so it reads the same twelve storage slots without copying any values.

### On the stage

- The original blue matrix retains Step 1's 3 × 4 arrangement and values 2 through 24. The orange transposed view appears beside it with four rows and three columns. On phones, compact panels sit side by side and keep every value in the same position as the desktop record.
- `transpose` is defined as rows becoming columns; a view is another way to read the same storage. `shape = (4, 3)` and `strides = (1, 4)` appear after the transposed grid. The stride pair has swapped, but the storage slots have not moved.
- The worked example selects transposed row 1, column 2. The formula is `slot(1, 2) = 1 × 1 + 2 × 4 = 9`. The same storage slot still contains 20, matching original row 2, column 1. Both the transposed cell and the storage slot receive thicker outlines.
- The copy account then states `same storage · 0 copied`. Desktop adds that no second buffer exists: the transposed view reads the same slots. The final action keeps those slots visible and asks what changes when each `2 × 4` tile stays together.

### Formula and symbols

$$S[(4,3):(1,4)],\qquad \operatorname{slot}(i,j)=i+4j$$

| Symbol | What it means | From where |
|---|---|---|
| $S[(4,3):(1,4)]$ | Shape–stride notation for the transposed view | `permute(1, 0)` in the pinned source |
| $i$ | Zero-based row index in the transposed view | The transposed grid |
| $j$ | Zero-based column index in the transposed view | The transposed grid |
| $\operatorname{slot}(i,j)$ | Element position at transposed row $i$, column $j$ | The worked formula |

This is the same `slot` notation as Step 1, evaluated with the new strides. It is an element position, not a byte address.

### The numbers on the stage

- Transposed shape: $4\times3=12$ cells.
- New strides: row $+1$ moves 1 slot; column $+1$ moves 4 slots.
- Worked cell: $\operatorname{slot}(1,2)=1+2\times4=9$.
- Original coordinate identity: transposed $(1,2)$ corresponds to original $(2,1)$, so both reach slot 9 and value 20.
- Values copied into a second buffer: 0.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:55-65` and `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:59-75` define `permute(1, 0)` as `t.T`, give shape `(4, 3)` and strides `(1, 4)`, and compare the storage pointers. The source's `data_ptr` equality means both views use the same underlying storage. The stage says “same storage” instead of adding another code term. NumPy's byte strides and other reshape cases are not expanded. No model or GPU ran.

### Next

Step 3 keeps `2 × 4` tiles together in storage and maps logical 11 to physical 7.

## Step 3 · Store one tile at a time

> **In one line:** Splitting an `8 × 8` matrix into `2 × 4` tiles changes the storage order, so logical 11 moves to physical 7.

### On the stage

- Step 3 starts a new constructed example, leaving Step 2's `3 × 4` matrix and values 2–24. The blue logical grid numbers cells from 0 through 63. Its heading defines `x = row × 8 + column`. A tile is one `2 × 4` rectangular block: two rows and four columns. The matrix contains eight such tiles.
- The first tile receives a blue outline. It contains logical 0, 1, 2, 3 on its first row and 8, 9, 10, 11 on its second row. The logical grid does not move.
- The orange physical grid then appears. Each of its eight rows holds one whole tile. Its first row contains logical 0, 1, 2, 3, 8, 9, 10, 11, so those eight values are consecutive in storage. The desktop heading says that the left labels are each tile's first slot: 0, 8, …, 56. Phones keep the same logical labels and physical order but omit those repeated row-base labels.
- The formula panel derives `shape = (4, 2, 2, 4)` from four tile rows, two rows per tile, two tile columns and four columns per tile. It derives `strides = (16, 4, 8, 1)` from two tiles per tile row times eight values, one four-value inside row, one eight-value tile and one adjacent value. These coordinates replace the single row and column pair; they do not add another matrix.
- The worked phase outlines logical 11 and physical slot 7. The stage splits row 1 into tile row 0 and inside row 1, then column 3 into tile column 0 and inside column 3. In the shape's coordinate order, that is `(0, 1, 0, 3)`. The calculation is `0×16 + 1×4 + 0×8 + 3×1 = 7`. Slot 7 therefore holds logical 11. The stage calls these element slots, not bytes. Phones show the same row and column splits on separate lines.
- The final action asks how XOR can spread one column's reads in a new row-major example. Outlines retain logical column 3 and its eight physical positions as the bridge into that question. Seven cells in each grid have dashed outlines; the worked cell keeps a solid outline. The grids, shape, strides and worked mapping remain visible for at least eight seconds before the loop restarts.

### Formula and symbols

$$x=8i+j,\qquad (c_0,c_1,c_2,c_3)=(i//2,\ i\bmod2,\ j//4,\ j\bmod4)$$

$$
\begin{aligned}
f_D(x)&=c_0\cdot16+c_1\cdot4\\
&\quad+c_2\cdot8+c_3\cdot1 .
\end{aligned}
$$

In the source notation, `//` divides and drops the remainder, while `%` gives the remainder. The stage uses direct row and column splits instead of these operators.

| Symbol | What it means | From where |
|---|---|---|
| $i,j$ | Zero-based row and column in the logical matrix | The logical grid |
| $x$ | Logical cell number, $8i+j$ | The logical-grid heading |
| $c_0$ | Which tile row | `shape = (4, 2, 2, 4)` |
| $c_1$ | Row inside that tile | The coordinate list |
| $c_2$ | Which tile column | The coordinate list |
| $c_3$ | Column inside that tile | The coordinate list |
| $f_D(x)$ | Physical element position for logical $x$ | The worked formula |

The stride 16 is two tiles per tile row times eight values per tile. The stride 4 skips one four-value row inside a tile. The stride 8 moves to the next tile, and the stride 1 moves to the adjacent value inside a tile row.

### The numbers on the stage

- Matrix: $8\times8=64$ logical cells.
- Tile: $2\times4=8$ values; tile grid: $4\times2=8$ tiles.
- First tile: logical 0–3 and 8–11, stored at physical 0–7.
- Logical 11 is row 1, column 3, so its coordinates are $(1//2,1\%2,3//4,3\%4)=(0,1,0,3)$.
- Its physical slot is $0\times16+1\times4+0\times8+3\times1=7$.
- Logical 3 sits at physical 3, while logical 11 sits at physical 7. They are one logical row apart but four physical positions apart.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:67-164` and `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:76-157` define this `8 × 8` example at the same pinned commits used above. Tiles go left to right and then down, and values go across each row inside a tile; the source calls both choices row-major order. The stage uses the source's logical labels 0–63; these labels are cell numbers, not measured tensor values. Hardware-specific tile sizing, copies to shared memory and performance are not expanded in this deep dive. No model or GPU ran.

### Next

Step 4 follows one logical column through two storage layouts and compares the banks that serve its eight reads.

## Step 4 · Spread one column across eight banks

> **In one line:** XOR swizzling permutes each row so one logical column reaches eight different banks, changing the source example's eight cycles into one.

### On the stage

- This is another new constructed example: an `8 × 8` row-major matrix with eight toy banks. Whole rows are consecutive, and Step 3's tiles are explicitly absent. Cell labels are logical column numbers, not the global cell numbers used in Step 3. A bank is a storage channel, and a cycle is one bank's serving turn. Rows and columns start at 0. The first phase selects logical column 3 in every row, giving eight read requests `(r0,c3)` through `(r7,c3)`. Blue marks this read set.
- The plain row-major grid then appears. Red outlines select its eight cells with logical label 3. Every selected cell has physical column and bank 3, so all eight reads use the same bank. The next phase adds the conflict account: these are eight different addresses in one bank. One bank serves one different address per cycle, so the pinned teaching example takes eight cycles. Red continues to mark the plain same-bank reads.
- The XOR grid appears beside the plain grid with the same logical `8 × 8` shape. Its rule is `mapped column = logical column XOR row`, and its bank is the mapped column. A bit is one binary digit. A worked card teaches bitwise exclusive OR: different bits produce 1 and equal bits produce 0. The final comparison also writes `3=011`, `1=001` and `2=010`, so `011 XOR 001 = 010 = 2` needs no prior binary knowledge. In row 1, logical column 3 therefore maps to column 2; desktop also derives storage slot `1×8 + 2 = 10` in this intermediate card. The row's stored logical labels are `1, 0, 3, 2, 5, 4, 7, 6`. Phones show the same bit calculation and omit the repeated storage-slot line.
- The next phase outlines the eight XOR cells whose logical label is 3. Orange marks these swizzled reads. Their banks in row order are `3, 2, 1, 0, 7, 6, 5, 4`, so every bank appears once. The logical requests have not changed; their physical positions have.
- The parallel account then appears opposite the plain account: eight different banks serve the eight reads together in one cycle. It retains the binary worked result `r1: 011 XOR 001 = 010 = 2`, so the final state keeps the calculation as well as the outcome. Both layouts and both cycle counts remain visible at the same grid scale. The stage attributes these counts to the pinned teaching example, not to a hardware run. The selected bank sequence is also printed beneath the two accounts so phones retain the complete record.
- The closing card previews the next chapter separately from the swizzle calculation. It names global cell 43 at row 5, column 3, distinguishing that cell number from the logical column labels in this step. Its location has lane ID 21 and fragment slot 1, prompting the question of why two coordinates are needed. This preview does not add another bank rule or claim that Chapter 44 is ready.

### Formula and symbols

$$\text{plain bank}=c,\qquad m=c\mathbin{\mathrm{XOR}}r,\qquad a=8r+m,\qquad \text{XOR bank}=m$$

| Symbol | What it means | From where |
|---|---|---|
| $r$ | Zero-based row, 0 through 7 | The two grids |
| $c$ | Logical column, 3 for the selected reads | The initial read set |
| $m$ | Mapped physical column after XOR | The XOR-grid heading |
| $a$ | Linear element position in the new row-major example | `physical_addr = row·8 + mapped_col` in the pinned source |
| $\mathbin{\mathrm{XOR}}$ | Bitwise exclusive OR | The phase-3 action |

For example, $3\mathbin{\mathrm{XOR}}1=2$: binary `011` and `001` differ only in the middle bit, giving `010`. XOR permutes positions within each row; it does not change a logical label or add a second matrix.

### The numbers on the stage

- Plain addresses for the selected cells are $a=8r+3$. Rows 0–7 therefore produce eight different addresses, all with bank 3 and the source example's eight cycles.
- Row 1 stores logical labels $1,0,3,2,5,4,7,6$. Its logical column 3 occupies mapped column 2 and physical position $1\times8+2=10$.
- The selected banks in row order are $3,2,1,0,7,6,5,4$. This is a permutation of all eight banks, so the eight reads take one cycle in the same source example.
- The closing preview is a different coordinate system: cell 43 has row 5 and column 3, hence lane ID $5\times4+\lfloor3/2\rfloor=21$ and fragment slot $3\bmod2=1$.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:365-390` and `mlc-ai/modern-gpu-programming-for-mlsys/chapter_data_layout/index.md:430-511` define this eight-bank example, its XOR rule, the row-1 labels and the eight-versus-one cycle counts at the same pinned commits used above. The closing preview comes from `index.md:207-229` and the corresponding Awesome lines 194–207.

Real NVIDIA shared memory has 32 banks in the cited implementation discussion; this step deliberately uses the source's reduced eight-bank model. A conflict requires different addresses in one processing batch; reading the same address can instead use broadcast. Access width, wavefronts, swizzle atoms and hardware descriptors are not expanded in this deep dive. Other element widths, alignments and access patterns can produce different results. No model or GPU ran.

### Next

Chapter 44 leaves linear bank addresses and gives cell 43 two named physical coordinates: a lane ID and a fragment slot.
