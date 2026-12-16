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
