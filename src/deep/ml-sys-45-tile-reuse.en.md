## Step 1 · Load one tile, use every value twice

> **In one line:** The same 16 FLOPs can reread 16 input values or load 8 distinct values once, cutting the constructed input account from 32 bytes to 16 bytes.

### On the stage

- The step defines a tile as one small matrix block, so it does not require the unavailable Ch.43 draft. Here C's `2 × 2` output tile is the result block. A is `[[1,2],[3,4]]`, B is `[[5,6],[7,8]]`, and the right panel keeps the A and B inputs that feed C. One byte is a storage unit, and each input value uses 2 bytes. The stage writes `bytes` in full, so the unit does not share matrix B's name.
- The two panels use the same A, B and output order. A solid blue outline marks the current output and the A-row and B-column values it reads. In the reuse panel, a dashed blue outline marks values loaded earlier and retained for reuse; their fill stays neutral until they become current.
- The left `READ AGAIN` panel charges four input reads to every output: two A values and two B values for two multiplies. Its counter therefore moves through 4, 8, 12 and 16 values as C00, C01, C10 and C11 appear.
- The right `LOAD ONCE · A+B FOR C` panel keeps every distinct A or B value already loaded. C00 loads 4 values. C01 reuses A row 0 and adds only B column 1, so the total becomes 6. C10 reuses B column 0 and adds A row 1, bringing the total to 8. C11 needs no new value.
- The current calculation appears in both desktop panels and in a shared phone card. It starts from a zero accumulator: for example, `C00 = 0 + 1×5 + 2×7 = 19`. The two multiplication signs and two plus signs make 4 FLOPs for this output. The four outputs are 19, 22, 43 and 50.
- Both byte bars use the same 32-byte scale. The left ends at 32 bytes, and the right ends at half that length, 16 bytes. The final card shows `4 outputs × 4 FLOPs = 16 FLOPs` and `16 bytes = 0.5 × 32 bytes`; only the input-read account changes.

### Formula and symbols

$$C_{ij}=\sum_{k=0}^{1}A_{ik}B_{kj}$$

$$F=2M_tN_tK,\qquad V_{\mathrm{again}}=2M_tN_tK,\qquad V_{\mathrm{tile}}=(M_t+N_t)K$$

$$B_{\mathrm{again}}=bV_{\mathrm{again}},\qquad B_{\mathrm{tile}}=bV_{\mathrm{tile}}$$

| Symbol | What it means | From where |
|---|---|---|
| $C_{ij}$ | Output at row $i$, column $j$ | The four C cells on the stage |
| $A_{ik}$ | A value at row $i$, inner index $k$ | The constructed A matrix |
| $B_{kj}$ | B value at inner index $k$, column $j$ | The constructed B matrix |
| $M_t,N_t$ | Output-tile rows and columns; both are 2 | The `2 × 2` output tile |
| $K$ | Inner length; 2 | Two products per output |
| $F$ | FLOP count, with one multiply or one add counted as one FLOP | Derived · not drawn: `2 × 2 × 2 × 2 = 16`; the stage also shows `4 outputs × 4 FLOPs = 16` |
| $V_{\mathrm{again}}$ | Values read when each product rereads both inputs | The left counter |
| $V_{\mathrm{tile}}$ | Distinct values loaded into the reusable tile | The right counter |
| $b$ | Bytes per input value; 2 bytes in this constructed account | The opening action; phones show it in the load-once panel |
| $B_{\mathrm{again}},B_{\mathrm{tile}}$ | Input bytes under the two accounting rules | The two byte bars |

The formula counts two FLOPs for each multiply-accumulate: one multiply and one add into the accumulator. It does not claim that every processor issues the same instruction sequence.

### The numbers on the stage

- C00: $0+1\times5+2\times7=19$. Read-again total 4; load 4 new values for a total of 4.
- C01: $0+1\times6+2\times8=22$. Read-again total 8; load 2 new values for a total of 6.
- C10: $0+3\times5+4\times7=43$. Read-again total 12; load 2 new values for a total of 8.
- C11: $0+3\times6+4\times8=50$. Read-again total 16; load 0 new values, leaving the total at 8.

- Derived · not drawn: $F=2\times2\times2\times2=16$ FLOPs. The stage separately shows $4$ outputs $\times4$ FLOPs $=16$ FLOPs.
- Read again: $V_{\mathrm{again}}=16$ values, so $B_{\mathrm{again}}=16\times2=32$ bytes.
- Load once: $V_{\mathrm{tile}}=(2+2)\times2=8$ values, so $B_{\mathrm{tile}}=8\times2=16$ bytes.
- Every A value feeds two outputs in its row, and every B value feeds two outputs in its column. Each loaded input value is used twice.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:464-483` derives input reads and multiply-accumulate counts for an `M_t × N_t` output tile at the pinned commit. Zero-to-sglang Part I Chapter 3 §3.3.3 names shared-memory tile reuse as a way to reduce reads from the next memory level. This step uses a new constructed example and does not copy the source's diagrams.

The two accounts describe logical input reads. They do not measure global-memory transactions, SMEM transactions, cache hits, elapsed time or energy. The `READ AGAIN` panel is a counterfactual used to expose reuse, not a claim about a particular kernel. No model or GPU ran.

### Next

Step 2 replaces the `2 × 2` values with `M_t`, `N_t` and `K`, then derives arithmetic intensity: FLOPs divided by input bytes.

## Step 2 · Divide the work by the input bytes

> **In one line:** Arithmetic intensity counts FLOPs for each input byte; this reused tile does 16 FLOPs over 16 bytes, so its intensity is 1 FLOP/byte.

### On the stage

- Arithmetic intensity $I$ is the only new term. The opening defines it as FLOPs divided by input bytes. This is a ratio between the two accounts from Step 1, not a time or speed measurement.
- The same `2 × 2` output tile supplies the inputs. $M_t$ and $N_t$ are its row and column counts, and $K$ is the inner length: all three are 2. C has $M_tN_t=4$ outputs, while loading A and B once brings $(M_t+N_t)K=8$ distinct input values. Each value still uses $b=2$ bytes.
- The work card derives $F=2M_tN_tK=16$ FLOPs. The factor 2 counts one multiply and one add for each product, as in Step 1. The input card derives $D=b(M_t+N_t)K=16$ bytes. $D$ names input bytes, so it cannot be confused with matrix B.
- The ratio card first divides the two general expressions. The next phase shows $K\div K=1$, leaving $I=2M_tN_t/[b(M_t+N_t)]$. The inner length changes work and input by the same factor, so it does not change this ratio.
- The final substitution gives $I=2\cdot2\cdot2/[2(2+2)]=1$ FLOP/byte. Two matching cards compare the accounts: rereading gives $16\div32=0.5$ FLOP/byte, while loading once gives $16\div16=1$ FLOP/byte. Phones keep the same dimensions, formulas, cancellation and results in a stacked layout.
- A blue outline marks the current calculation. The closing question asks which $M_t\times N_t$ shape raises the shape-dependent ratio, setting up the next step.

### Formula and symbols

$$I=\frac{F}{D},\qquad F=2M_tN_tK,\qquad D=b(M_t+N_t)K$$

$$I=\frac{2M_tN_tK}{b(M_t+N_t)K}=\frac{2M_tN_t}{b(M_t+N_t)}$$

| Symbol | What it means | From where |
|---|---|---|
| $I$ | Arithmetic intensity, in FLOP/byte | The definition at the top of the stage |
| $F$ | Work in FLOPs; one multiply or one add counts as one FLOP | The work card and Step 1 |
| $D$ | Input bytes when each distinct A and B value is loaded once | The input card; $D$ is not matrix B |
| $M_t,N_t$ | Output-tile rows and columns | C's `2 × 2` shape |
| $K$ | Inner length, meaning the number of products per output | The dimension card; 2 here |
| $b$ | Bytes per input value | Step 1's constructed 2-byte account |

### The numbers on the stage

- Work: $F=2\times2\times2\times2=16$ FLOPs.
- Input: $D=2(2+2)\times2=16$ bytes.
- Divide: $I=16\div16=1$ FLOP/byte.
- Cancel $K$: $I=2M_tN_t/[b(M_t+N_t)]=2\cdot2\cdot2/[2(2+2)]=1$ FLOP/byte.
- Read again: $I_{\mathrm{again}}=16\div32=0.5$ FLOP/byte. Load once: $I_{\mathrm{tile}}=16\div16=1$ FLOP/byte.

Derived · not drawn: holding $M_t=N_t=b=2$ but changing $K$ from 2 to 4 gives $F=32$ FLOPs and $D=32$ bytes. Both double, so $I=32\div32=1$ FLOP/byte stays unchanged. This is an arithmetic check of the cancellation, not another measured tile.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:464-487` derives the tile's multiply-accumulate count, input-element count and cancellation of $K$. Its per-element multiply-accumulate ratio becomes this step's FLOP/byte ratio by counting two FLOPs per multiply-accumulate and $b$ bytes per value. Zero-to-sglang Part I Chapter 3 §3.3.3 supplies the shared-memory reuse context; §4.2.3 places tiling inside matrix multiplication.

The value is a constructed logical account. It does not assign the reads to a particular memory level, measure bandwidth, predict elapsed time or prove that a larger ratio makes a kernel faster. No model or GPU ran.

### Next

Step 3 changes $M_t$ and $N_t$ in $2M_tN_t/[b(M_t+N_t)]$, compares tile shapes and shows why a square tile maximizes the product for a fixed sum.

## Step 3 · Compare shapes at one input budget

> **In one line:** Holding $M_t+N_t=8$, $K=2$ and 2 bytes per value keeps input at 32 bytes; the square `4 × 4` tile does the most work, 64 FLOPs, so its intensity is 2 FLOP/byte.

### On the stage

- Step 2 used a `2 × 2` tile and 16 input bytes. These four tiles are larger, so their input is now 32 bytes. The sum 8 gives four whole-number shapes: `1 × 7`, `2 × 6`, `3 × 5` and `4 × 4`. Every candidate uses $K=2$ and $b=2$ bytes per input value, so all four hold one 32-byte input fixed: $D=b(M_t+N_t)K=2\times8\times2=32$ bytes.
- The four cards show `1 × 7`, `2 × 6`, `3 × 5` and `4 × 4`. Each small cell is one output, so the grid area shows $M_tN_t$ directly. The counts are 7, 12, 15 and 16 outputs.
- A candidate's work is $F=2M_tN_tK$. Its intensity divides that work by the shared 32-byte input. The cards reveal one shape at a time and retain their results. A blue outline and filled grid mark only the shape being examined; the final blue shape is the square.
- The closing card substitutes $N_t=8-M_t$, expands the product to $8M_t-M_t^2$, and rewrites it as $16-(M_t-4)^2$. The stage defines `²` as multiplying a value by itself, `≤` as "at most," and `≥` as "at least." A squared term is never negative, so the subtraction is smallest at $M_t=4$, which also makes $N_t=4$. The square's desktop card keeps the full `64 FLOPs ÷ 32 bytes = 2 FLOP/byte` account visible. On phones, the shared budget card supplies `D = 32 bytes` and the square card shows `64 FLOPs` and `I = 2 FLOP/byte`; these are the same division, `64 ÷ 32 = 2`.

### Formula and symbols

$$I=\frac{2M_tN_t}{b(M_t+N_t)},\qquad D=b(M_t+N_t)K$$

$$N_t=8-M_t\quad\Rightarrow\quad M_tN_t=8M_t-M_t^2=16-(M_t-4)^2\le16$$

| Symbol | What it means | From where |
|---|---|---|
| $M_t,N_t$ | Output-tile rows and columns, with their sum fixed at 8 | The four candidate shapes |
| $K$ | Inner length; 2 for every candidate | Step 2's dimension card |
| $b$ | Bytes per input value; 2 | Step 1's constructed account |
| $D$ | Input bytes when every distinct A and B value loads once | The shared budget card |
| $F$ | Work: two FLOPs for each of the $M_tN_tK$ products | Step 2's work formula |
| $I$ | Arithmetic intensity in FLOP/byte | Step 2's definition |

The inequality uses $(M_t-4)^2\ge0$. Equality holds only at $M_t=4$. Since $N_t=8-M_t$, that is the `4 × 4` square.

### The numbers on the stage

| Shape $M_t\times N_t$ | Output cells $M_tN_t$ | Work $F=2M_tN_tK$ | Input $D$ | Intensity $I=F/D$ |
|---|---:|---:|---:|---:|
| `1 × 7` | 7 | 28 FLOPs | 32 bytes | 0.875 FLOP/byte |
| `2 × 6` | 12 | 48 FLOPs | 32 bytes | 1.5 FLOP/byte |
| `3 × 5` | 15 | 60 FLOPs | 32 bytes | 1.875 FLOP/byte |
| `4 × 4` | 16 | 64 FLOPs | 32 bytes | 2 FLOP/byte |

For every row, $D=2\times8\times2=32$ bytes. The product grows from 7 to 16 while the denominator stays fixed. The square therefore has the highest intensity in this candidate set and in every positive pair with the same sum.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:464-483` derives the shape ratio and states that a fixed $M_t+N_t$ makes the product largest for a square. The four shapes and their values are a new constructed example. The completing-the-square identity is direct arithmetic from that fixed sum.

These counts do not measure shared-memory capacity, cache hits, bandwidth or elapsed time. They do not prove that `4 × 4` is a good hardware tile size. Cross-tile L2 reuse and hardware tile-size constraints are not expanded in this step. No model or GPU ran.

### Next

This three-step draft ends by asking what happens when two tiles need the same A values. Cross-tile L2 reuse is a stated boundary, not a promised existing step. The planned Ch.46 moves to TMA transfers; no ready successor covers the L2 question yet.
