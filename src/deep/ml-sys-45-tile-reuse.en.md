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
