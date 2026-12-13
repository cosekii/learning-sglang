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
- The copy account then states `same storage · 0 copied`. Desktop adds that no second buffer exists: the transposed view reads the same slots. The final action recaps the completed transpose without promising another step.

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

This step closes with the zero-copy transpose account. The tile account is not included in this step.
