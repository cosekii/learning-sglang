## Step 1 · One number block becomes 128 row segments

> **In one line:** Ch. 45’s C0 needs A0 from memory; this new 128 × 64 example shows the same addressing problem: 16 KiB in 128 row segments, 8,192 B apart.

### On the stage

- The caption continues Ch. 45’s A0→C0 question by saying that a larger tile shows the same addressing problem. This chapter starts that answer with a **new constructed example**, explicitly marked on the stage. The larger tile is not Ch. 45’s `4 × 2` A0. It isolates the shared problem of locating a tile’s row segments before any computation can use them.
- A tile is a small number block. This one has 128 rows, numbered 0 through 127, and selects the first 64 numbers from each full row. Each number uses 2 bytes. Global memory is the calculating chip’s large storage. The stage stores one full row and then the next, so unselected columns occupy the addresses between selected row segments.
- The source supplies `K = 4,096` and fp16’s 2-byte elements, but not full A’s row count. This example explicitly constructs full A as `128 × 4,096`. `start` is the first number’s address. Every `start + …` label measures an offset from that address.
- Row 0 contributes one 128-byte segment at `start + 0 B`. Row 1 starts at `start + 8,192 B`. The start distance is the next row’s start minus this row’s start. Both desktop and phone show `4,096 × 2 B = 8,192 B`. They also show `8,192 − 128 = 8,064 B` for the unselected columns between selected segments.
- Rows 2 through 127 repeat the same rule. The stage keeps rows 0, 1, 2 and 127 visible and uses the ellipsis for rows 3 through 126, another 124 segments. Together these are 128 segments. A segment is a consecutive address interval in this logical account, not a claimed hardware transaction. One blue key appears on desktop and phone; blue marks exactly one part being calculated now. The final blue object is the span calculation.
- **Tile bytes** count selected numbers only: 16,384 B, or 16 KiB. **First→last + gaps** measures the address range from the first selected byte through the last, including unselected columns. These are different quantities; the second is not payload and not a byte-transfer measurement.
- Desktop writes the complete span calculation: `127 × 8,192 + 128 = 1,040,512 B ≈ 0.992 MiB`. Phones show the same inputs and comparison as `first→last+gaps = 127×8,192+128 ≈ 0.992 MiB`, using the approximate MiB result rather than repeating the exact byte result. A footnote defines 1 KiB as 1,024 B and 1 MiB as 1,048,576 B.
- The closing question asks what saved rule can find every row’s starting address. This step shows the addressing problem; it does not yet introduce the descriptor or copy instruction.

### Formula and symbols

$$\operatorname{addr}(r,c)=\operatorname{start}+r\times8{,}192+c\times2$$

$$0\le r<128,\qquad0\le c<64$$

$$D_{\mathrm{row}}=64\times2=128\ \text{B},\qquad S=4{,}096\times2=8{,}192\ \text{B}$$

$$P=128\times128=16{,}384\ \text{B}=16\ \text{KiB}$$

$$L=127\times8{,}192+128=1{,}040{,}512\ \text{B}\approx0.992\ \text{MiB}$$

| Symbol | What it means | From where |
|---|---|---|
| $r,c$ | Row and column inside the selected tile | Rows 0–127 and the first 64 columns |
| $\operatorname{start}$ | Address of A’s first number | The stage’s `start = first number’s address` label |
| $\operatorname{addr}(r,c)$ | Global-memory address of one selected number | Row-by-row storage and 2 bytes per number |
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

The planned Step 2 introduces a descriptor: a saved rule containing base, global shape, stride and tile shape. It will use these same row starts to show how that rule finds the tile and continue Ch. 45’s A0→C0 transfer question. That step does not exist yet, and this chapter remains a draft with no ready successor.
