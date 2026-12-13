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
