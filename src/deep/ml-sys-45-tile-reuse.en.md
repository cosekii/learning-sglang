## Step 1 · Load one tile, use every value twice

> **In one line:** The same 16 FLOPs can reread 16 input values or load 8 distinct values once, cutting the constructed input account from 32 bytes to 16 bytes.

### On the stage

- The step defines a tile as one small matrix block, so it does not require the unavailable Ch.43 draft. Here C's `2 × 2` output tile is the result block. A is `[[1,2],[3,4]]`, B is `[[5,6],[7,8]]`, and the right panel keeps the A and B inputs that feed C. One byte is a storage unit, and each input value uses 2 bytes. The stage writes `bytes` in full, so the unit does not share matrix B's name.
- The matrix headings write `A[i,k]`, `B[k,j]` and `C[i,j]`: `i` is the row, `j` the column and `k` the inner position. The two panels use the same A, B and output order. A solid blue outline marks the current output and the A-row and B-column values it reads. In the reuse panel, a dashed blue outline marks only non-current values loaded earlier and retained for reuse. Newly loaded current values and reused current values take the solid current style without a dashed outline. Each legend appears only when a matching object exists.
- The left `READ AGAIN` panel charges four input reads to every output: two A values and two B values for two multiplies. Its counter therefore moves through 4, 8, 12 and 16 values as C00, C01, C10 and C11 appear.
- The right `LOGICAL LOAD-ONCE · DISTINCT A+B` panel keeps every distinct A or B value already loaded. Phones shorten its heading to `LOGICAL A+B · ONCE` and label the counter `distinct`. C00 loads 4 values. C01 reuses `A00 = 1` and `A01 = 2` from C00 and adds only `B01 = 6` and `B11 = 8`, so the total becomes 6. C10 reuses B column 0 and adds A row 1, bringing the total to 8. C11 needs no new value.
- The current calculation appears in both desktop panels and in a shared phone card. It names each index and its concrete value: for example, `C01 = 0 + A00(1)×B01(6) + A01(2)×B11(8) = 22`. The two multiplication signs and two plus signs make 4 FLOPs for this output. The four outputs are 19, 22, 43 and 50.
- Both byte bars use the same 32-byte scale. Beside them, the stage writes `16 values × 2 bytes/value = 32 bytes` for reading again and `8 values × 2 bytes/value = 16 bytes` for loading once; phones write the same multiplication with `values × 2`. The left bar ends at 32 bytes, and the right ends at half that length, 16 bytes. The final account shows four outputs at 4 FLOPs each, 16 FLOPs in total. Desktop also writes `16 bytes = 0.5 × 32 bytes`; phones keep the same 16-byte and 32-byte accounts in their byte lines and caption. Only the input-read account changes.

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
| $b$ | Bytes per input value; 2 bytes in this constructed account | The opening action and both byte-account lines |
| $B_{\mathrm{again}},B_{\mathrm{tile}}$ | Input bytes under the two accounting rules | The two byte bars |

The formula counts two FLOPs for each multiply-accumulate: one multiply and one add into the accumulator. It does not claim that every processor issues the same instruction sequence.

### The numbers on the stage

- C00: $0+1\times5+2\times7=19$. Read-again total 4; load 4 new values for a total of 4.
- C01: $0+A_{00}(1)\times B_{01}(6)+A_{01}(2)\times B_{11}(8)=22$. It reuses `A00 = 1` and `A01 = 2` from C00. Read-again total 8; load 2 new values for a total of 6.
- C10: $0+3\times5+4\times7=43$. Read-again total 12; load 2 new values for a total of 8.
- C11: $0+3\times6+4\times8=50$. Read-again total 16; load 0 new values, leaving the total at 8.

- Derived · not drawn: $F=2\times2\times2\times2=16$ FLOPs. The stage separately shows $4$ outputs $\times4$ FLOPs $=16$ FLOPs.
- Read again: $V_{\mathrm{again}}=16$ values, so $B_{\mathrm{again}}=16\times2=32$ bytes.
- Load once: $V_{\mathrm{tile}}=(2+2)\times2=8$ values, so $B_{\mathrm{tile}}=8\times2=16$ bytes.
- Every A value feeds two outputs in its row, and every B value feeds two outputs in its column. Each loaded input value is used twice.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:464-483` derives input reads and multiply-accumulate counts for an `M_t × N_t` output tile at the pinned commit. Zero-to-sglang Part I Chapter 3 §3.3.3 names shared-memory tile reuse as a way to reduce reads from the next memory level. This step uses a new constructed example and does not copy the source's diagrams.

The source's shared-memory tile is a separate storage-path example. This stage counts distinct values without choosing a memory level or drawing transfers. The two accounts describe logical input reads. They do not measure global-memory transactions, SMEM transactions, cache hits, elapsed time or energy. The `READ AGAIN` panel is a counterfactual used to expose reuse, not a claim about a particular kernel. No model or GPU ran.

### Next

Step 2 replaces the `2 × 2` values with `M_t`, `N_t` and `K`, then derives arithmetic intensity: FLOPs divided by input bytes.

## Step 2 · Divide the work by the input bytes

> **In one line:** Arithmetic intensity counts FLOPs for each input byte; this reused tile does 16 FLOPs over 16 bytes, so its intensity is 1 FLOP/byte.

### On the stage

- Arithmetic intensity $I$ is the only new term. The opening defines it as FLOPs divided by input bytes. This is a ratio between the two accounts from Step 1, not a time or speed measurement.
- The same Step 1 tile supplies the inputs. Three grids draw the shape relation $A=M_t\times K$, $B=K\times N_t$ and $C=M_t\times N_t$. The shared $K$ is A's column count, B's row count and the number of products per C output. Here $M_t=N_t=K=2$, so each grid has four cells. C has four outputs, while loading A and B once brings $(M_t+N_t)K=8$ distinct input values. Each value still uses $b=2$ bytes.
- The work card derives $F=2M_tN_tK=16$ FLOPs. The factor 2 counts one multiply and one add for each product, as in Step 1. The input card derives $D=b(M_t+N_t)K=16$ bytes. $D$ names input bytes, so it cannot be confused with matrix B.
- The ratio card first divides the two general expressions. The next phase shows $K\div K=1$, leaving $I=2M_tN_t/[b(M_t+N_t)]$. A visible check holds $M_t$, $N_t$ and $b$ fixed while doubling $K$ from 2 to 4: work and input both double from 16 to 32, so their ratio stays 1. The inner length changes work and input by the same factor, so it does not change this ratio.
- The final substitution gives $I=2\cdot2\cdot2/[2(2+2)]=1$ FLOP/byte. Two matching cards compare the accounts: rereading gives $16\div32=0.5$ FLOP/byte, while loading once gives $16\div16=1$ FLOP/byte. Phones keep the same three grids, shared-$K$ roles, doubling check, formulas, cancellation and results in a stacked layout.
- A separate H100 peak-model line uses Ch. 4 Step 8's constants: $989\ \mathrm{TFLOP/s}\div3.35\ \mathrm{TB/s}\approx295$ FLOP/byte. Only when $D$ is explicitly assigned to HBM does the stage compare $I=1$ with that balance. It does not silently turn Step 1's generic input account into an HBM measurement.
- A blue outline marks the current calculation, and its legend appears once the first calculation card is highlighted. The closing question asks which $M_t\times N_t$ shape raises the shape-dependent ratio, setting up the next step.

### Formula and symbols

$$I=\frac{F}{D},\qquad F=2M_tN_tK,\qquad D=b(M_t+N_t)K$$

$$I=\frac{2M_tN_tK}{b(M_t+N_t)K}=\frac{2M_tN_t}{b(M_t+N_t)}$$

$$I^*_{\mathrm{H100}}=\frac{989\ \mathrm{TFLOP/s}}{3.35\ \mathrm{TB/s}}\approx295\ \mathrm{FLOP/byte}$$

| Symbol | What it means | From where |
|---|---|---|
| $I$ | Arithmetic intensity, in FLOP/byte | The definition at the top of the stage |
| $I^*_{\mathrm{H100}}$ | H100's balance between peak compute and peak HBM bandwidth, about 295 FLOP/byte | Ch. 4 Step 8's datasheet peaks; used only in the separate HBM model |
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
- Separate HBM peak model: $989\div3.35\approx295$ FLOP/byte. If $D$ is assigned to HBM, then $I=1\ll295$, far below the balance where peak math and peak HBM transfer take equal time.

- Doubling $K$: holding $M_t=N_t=b=2$ but changing $K$ from 2 to 4 gives $F=32$ FLOPs and $D=32$ bytes. Both double, so $I=32\div32=1$ FLOP/byte stays unchanged. This is an arithmetic check of the cancellation, not another measured tile.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:464-487` derives the tile's multiply-accumulate count, input-element count and cancellation of $K$. Its per-element multiply-accumulate ratio becomes this step's FLOP/byte ratio by counting two FLOPs per multiply-accumulate and $b$ bytes per value. Zero-to-sglang Part I Chapter 3 §3.3.3 supplies the shared-memory reuse context; §4.2.3 places tiling inside matrix multiplication. Ch. 4 Step 8 supplies the H100 SXM datasheet peaks used in the separate HBM balance.

The main value is a constructed logical account. It does not assign the reads to a particular memory level, measure bandwidth, predict elapsed time or prove that a larger ratio makes a kernel faster. The HBM comparison applies only under its explicit denominator assumption, and real kernels reach less than both peaks. No model or GPU ran.

### Next

Step 3 changes $M_t$ and $N_t$ in $2M_tN_t/[b(M_t+N_t)]$, compares tile shapes and shows why a square tile maximizes the product for a fixed sum.

## Step 3 · Compare shapes at one input budget

> **In one line:** Holding $M_t+N_t=8$, $K=2$ and 2 bytes per value keeps input at 32 bytes; the square `4 × 4` tile does the most work, 64 FLOPs, so its intensity is 2 FLOP/byte.

### On the stage

- A new comparison doubles Step 2's 16-byte input to 32 bytes. Before the candidates, the stage fixes $M_t+N_t=8$, $K=2$ and $b=2$ bytes per input value, so $D=b(M_t+N_t)K=2\times8\times2=32$ bytes keeps the total input budget fixed while $M_t$ and $N_t$ change the shapes of A, B and C.
- The enumeration rule lists $M_t,N_t=1,2,3,\ldots$ with $M_t\le N_t$; the stage defines `≤` as "at most." Swapping the two dimensions leaves both their sum and their product unchanged, so mirrored pairs need only one card. The four unique cards are therefore `1 × 7`, `2 × 6`, `3 × 5` and `4 × 4`. Each small cell is one output, so the grid area shows $M_tN_t$ directly. The counts are 7, 12, 15 and 16 outputs.
- A candidate's work is $F=2M_tN_tK$. Its intensity divides that work by the shared 32-byte input. The cards reveal one shape at a time and retain their results. A blue outline and filled grid mark only the shape being examined; the final blue shape is the square.
- Before any algebra, the closing card states the proof's purpose: fixed $D$ and $K$ make more outputs mean higher $I$, so the proof must rule out every positive $M_t,N_t$ pair with sum 8 that could give more than 16 outputs. The final card substitutes $N_t=8-M_t$, expands the product to $8M_t-M_t^2$, and rewrites it as $16-(M_t-4)^2$. The stage defines `²` as multiplying a value by itself, `≤` as "at most," and `≥` as "at least." A squared term is never negative, so the subtraction is smallest at $M_t=4$, which also makes $N_t=4$. The final caption retains the conclusion: the square has 16 outputs and the highest intensity, $64\div32=2$ FLOP/byte. Its desktop card keeps the full `64 FLOPs ÷ 32 bytes = 2 FLOP/byte` account visible. On phones, the shared budget card supplies `D = 32 bytes` and the square card shows `64 FLOPs` and `I = 2 FLOP/byte`; these are the same division.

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

Step 4 gives two output tiles the same A0 block and different B blocks. It compares an L2 hit with a separate miss case and counts the HBM reads in each.

## Step 4 · Reuse A0 through L2

> **In one line:** Two 4×4 tiles do 128 FLOPs over the same A0 and different B blocks; when A0 stays in L2, HBM supplies 48 bytes instead of 64, a 25% reduction.

### On the stage

- The persistent partition reads `A0(4×2) × [B0(2×4) | B1(2×4)] = [C0(4×4) | C1(4×4)]`. Phones split that identity over two lines. The full B is `2 × 8`, and the full C is `4 × 8`. C0 and C1 are different output tiles, not the same output. Each tile does 64 FLOPs, so they do 128 FLOPs together. Every input block has 8 values at 2 bytes per value, or 16 bytes. The tile cards use multiplication signs: C0 is A0 × B0, and C1 is A0 × B1.
- HBM is the memory L2 copies from. L2 is a shared cache, and a cache keeps copies for later reads. Blue marks A0, the input both tiles share. The header contrasts Step 2's $I$, whose denominator is all input bytes, with `I(HBM)`, whose denominator is HBM bytes only. Bytes supplied by L2 do not enter the HBM denominator.
- First C0 reads A0 and B0 from HBM, adding `16 + 16 = 32` bytes. In the constructed hit case, L2 retains A0. C1 then needs A0 and B1. The final L2 line retains the sequence `C0 read → kept → C1 hit`: C1 finds A0's copy in L2, while only B1 adds another 16 HBM bytes. HBM supplies 48 bytes and L2 supplies 16 bytes.
- The final comparison labels two separate cases A and B. `CASE A · MISS · NO A0 COPY` means C1 has no copy to use, so it reads A0 from HBM again: A0 twice plus B0 and B1 gives `2×16 + 2×16 = 64` bytes. `CASE B · HIT · C1 FINDS A0 IN L2` reads A0 from HBM once: A0 once plus B0 and B1 gives `16 + 2×16 = 48` bytes. They are alternative cache outcomes for the same arithmetic, not two sequential fates of one run. Phones keep the same A/B labels and the separate-outcomes title. The hit avoids 16 of 64 HBM bytes, or 25%.
- A separate H100 peak-model line compares even the hit's $I_{\mathrm{HBM,hit}}\approx2.67$ with Ch. 4 Step 8's $989\ \mathrm{TFLOP/s}\div3.35\ \mathrm{TB/s}\approx295$ FLOP/byte balance. Both HBM-only cases sit far below that balance. This comparison neither adds L2 bytes to the denominator nor claims a measured memory-bound kernel.
- The final phase places three numbered recap rules immediately above the handoff: load once and reuse within a tile; use $I=F\div D$, with the square having the highest $I$ at fixed $D$; and an L2 hit saving HBM bytes. Phones retain all three rules in compact form. These rules summarize Steps 1–4 rather than introducing another case.
- The closing question asks how A0 reaches the computation of C0. The current slide explains reuse after the first read; it does not explain the transfer machinery that delivered the tile.

### Formula and symbols

$$D_{A0}=4\times2\times b=16\ \text{bytes},\qquad D_{B0}=D_{B1}=2\times4\times b=16\ \text{bytes}$$

$$F=2\times(2M_tN_tK)=128\ \text{FLOPs}$$

$$D_{\mathrm{miss}}=2D_{A0}+D_{B0}+D_{B1}=64\ \text{bytes}$$

$$D_{\mathrm{hit}}=D_{A0}+D_{B0}+D_{B1}=48\ \text{bytes},\qquad H=D_{A0}=16\ \text{bytes}$$

$$s=\frac{D_{\mathrm{miss}}-D_{\mathrm{hit}}}{D_{\mathrm{miss}}}=\frac{16}{64}=25\%$$

$$I_{\mathrm{HBM,miss}}=\frac{F}{D_{\mathrm{miss}}}=\frac{128}{64}=2,\qquad I_{\mathrm{HBM,hit}}=\frac{F}{D_{\mathrm{hit}}}=\frac{128}{48}\approx2.67$$

$$I^*_{\mathrm{H100}}=\frac{989\ \mathrm{TFLOP/s}}{3.35\ \mathrm{TB/s}}\approx295\ \mathrm{FLOP/byte}$$

| Symbol | What it means | From where |
|---|---|---|
| $D_{A0}$ | Bytes in the A0 block shared by C0 and C1 | The input card: 4 rows × 2 values × 2 bytes |
| $D_{B0},D_{B1}$ | Bytes in the two different B blocks | The input card: 2 rows × 4 values × 2 bytes |
| $b$ | Bytes per input value; 2 | Step 1's constructed account |
| $M_t,N_t$ | Output-tile rows and columns; both are 4 | Step 3's square |
| $K$ | Inner length; 2 | Step 2's dimension card |
| $F$ | Work across both output tiles | The two 64-FLOP output cards |
| $D_{\mathrm{miss}},D_{\mathrm{hit}}$ | HBM bytes when A0 is read twice or once | The two final case cards |
| $H$ | Bytes supplied by L2 for C1's A0 read | The `from L2` counter; this is a byte count, not an event count |
| $s$ | Share of HBM reads avoided by the hit | The final savings line |
| $I_{\mathrm{HBM,miss}},I_{\mathrm{HBM,hit}}$ | Work divided by the selected case's HBM bytes, excluding bytes supplied by L2 | The `I(HBM)` definition and case cards; this differs from Step 2's all-input denominator and is not a timing measurement |
| $I^*_{\mathrm{H100}}$ | H100's balance between peak compute and peak HBM bandwidth, about 295 FLOP/byte | Ch. 4 Step 8's datasheet peaks; compared separately with both HBM-only cases |

### The numbers on the stage

| Case | A0 from HBM | B0 from HBM | B1 from HBM | L2 hit | Work | HBM intensity |
|---|---:|---:|---:|---:|---:|---:|
| Miss: no A0 copy | 32 bytes | 16 bytes | 16 bytes | 0 bytes | 128 FLOPs | $128\div64=2$ FLOP/HBM byte |
| Hit: C1 finds A0 in L2 | 16 bytes | 16 bytes | 16 bytes | 16 bytes | 128 FLOPs | $128\div48=2.666\ldots\approx2.67$ FLOP/HBM byte |

The HBM saving is $64-48=16$ bytes. Relative to the miss case's 64 bytes, that is $16\div64=0.25=25\%$. Both cases perform the same 128 FLOPs; only the read path changes.

The separate H100 balance is $989\div3.35\approx295$ FLOP/byte. The miss gives $2\ll295$ and the hit gives $2.67\ll295$. These are comparisons of HBM-only arithmetic intensity with datasheet peaks, not measured kernel timings.

### Source and scope

`Awesome-ML-SYS-Tutorial/kernels/data_layout.md:483-487` says that multiple CTAs in one row share the same A block through L2. A CTA is the work group assigned an output tile; this example uses two output tiles, C0 and C1. Zero-to-sglang Part I Chapter 3 §3.3.2 describes L2 as GPU-chip storage shared by all SMs, the GPU compute units that run work groups, and managed by hardware. Its §3.3.3 distinguishes that shared L2 from a block's shared memory. Step 1's load-once panel is a within-tile logical count with no memory level selected. This step models cross-tile A0 reuse through L2 and counts HBM bytes separately. Ch. 4 Step 8 supplies the H100 SXM datasheet peaks used in the separate HBM balance.

The `4 × 4` tiles and all byte counts are a new constructed example. The hit case assumes A0 remains in L2 until C1 reads it. The miss case is a separate counterfactual in which A0 is not retained. Hardware may evict data, so neither the hit nor the 25% reduction is a guarantee. These are logical byte accounts, not cache-hit, bandwidth or elapsed-time measurements. Real kernels reach less than both peaks. No model or GPU ran.

### Next

The planned Ch.46 asks how a TMA descriptor moves a strided tile such as A0 from global memory into a work group's shared memory. That chapter is not ready, and this chapter remains a draft; no ready successor is claimed.
