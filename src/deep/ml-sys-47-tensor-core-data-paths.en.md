## Step 1 · One equation, three data paths

> **In one line:** Ampere, Hopper and Blackwell compute the same `D0 = 2 × 3 + 4 = 10`, but their instructions read and write those values through different storage.

### On the stage

- The opening motivation gives the consequence: one value in the wrong place is read as another matrix element, so the result is wrong. The phone title carries the same `wrong slot → another element → wrong result` chain.
- The opening card keeps the logical operation fixed: `D = A × B + C`. A and B are input number blocks. Their product makes new result values. C is the old running result, and D is the updated running result. A constructed scalar record fixes `A0 = 2`, `B0 = 3` and `C0 = 4`, so every generation computes the same `D0 = 2 × 3 + 4 = 10`. The map changes storage locations, not the equation or its values.
- The three panels are an enumeration map for the chapter. **Ampere** is an earlier GPU generation. `mma.sync` reads A0, B0 and C0 from registers, then writes D0 to registers. **Hopper** is H100’s GPU generation. `wgmma.mma_async` reads B0 from SMEM, permits A0 in registers or SMEM, reads C0 from registers and writes D0 to registers. **Blackwell** is a newer GPU generation. Its common path reads A0 and B0 from SMEM and C0 from TMEM. `tcgen05.mma` writes D0 to TMEM, then `tcgen05.ld` moves that same D0 into registers for output processing.
- The storage labels use the chapter’s earlier meanings. Registers are small storage owned by each lane. SMEM is shared on-chip storage, the destination used by Ch. 46. TMEM uses lane and column coordinates, introduced in Ch. 44 Step 1. The Blackwell footnote limits the map to the common path: some modes read A from TMEM instead.
- The animation carries the same records along each route. A0, B0 and C0 first appear beside their source labels, then move into the instruction row. The calculated D0 appears in the generation’s accumulator location. On Blackwell, one more phase changes D0’s location from TMEM to registers and shows `tcgen05.ld`. The phone keeps the same records, state changes and storage definitions in shorter rows. Its final and reduced-motion frames also keep `D0=10→registers` visible; Blackwell shows `D0=10→TMEM` before the load. Reduced motion shows the complete map immediately.
- The closing Ampere example identifies the `16 × 8` result tile as 128 values. It defines 32 lanes as 32 workers, then divides `128 ÷ 32 = 4` result values per lane. The question asks which lane owns each result value; the exact coordinate rule belongs to Step 2.

### Formula and symbols

$$D=AB+C$$

$$D_0=A_0B_0+C_0=2\times3+4=10$$

$$V=16\times8=128,\qquad L=32,\qquad q=\frac{V}{L}=\frac{128}{32}=4$$

| Symbol | What it means | From where |
|---|---|---|
| $A,B$ | The two matrices multiplied together | The fixed logical operation on the stage |
| $A_0,B_0$ | One constructed pair of input values: 2 and 3 | The numeric record on every generation’s path |
| $C$ | The old running result added to the product | The stage’s `old running result` label |
| $C_0$ | The constructed incoming value, 4 | The numeric record on every generation’s path |
| $D$ | The updated running result | $AB+C$ on the stage |
| $D_0$ | The constructed output, $2\times3+4=10$ | The calculation and result record on every panel |
| $V$ | Number of C/D values in the Ampere `m16n8k16` example | $16\times8$ on the stage |
| $L$ | Number of lanes sharing those values | One Ampere warp: 32 lanes |
| $q$ | C/D values held by each lane | $V/L=4$ on the stage |

### The numbers on the stage

Every path uses the same inputs $A_0=2$, $B_0=3$ and $C_0=4$.

| GPU generation | A0 = 2 | B0 = 3 | C0 = 4 | D0 = 10 |
|---|---|---|---|---|
| Ampere | registers | registers | registers | registers |
| Hopper | registers or SMEM | SMEM | registers | registers |
| Blackwell, common path | SMEM | SMEM | TMEM | TMEM, then registers for output processing |

For each row, $D_0=A_0B_0+C_0=2\times3+4=10$. The arithmetic stays fixed while the storage path changes.

The Ampere preview divides 128 result values among 32 lanes. Every lane holds four values: $128\div32=4$. This count describes distribution, not elapsed time or throughput.

### Source and scope

The data paths come from [Modern GPU Programming for ML Systems, “The Evolution of Tensor Core Data Layouts”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. Its comparison table supplies the register, SMEM and TMEM locations. Its Blackwell section supplies the `tcgen05.ld` result path. Its Ampere section supplies the `16 × 8` C/D shape, 32 lanes and four values per lane. The running-result wording explains the source’s **accumulator** term: C is the incoming accumulator and D is the updated accumulator. The scalar values 2, 3, 4 and 10 are a constructed teaching record, not a reported instruction result.

**Not expanded in this deep dive:** exact PTX operands, A/B fragment mappings, `ldmatrix`, matrix descriptors, asynchronous completion, scale factors and performance. Those mechanisms need their own slides. No instruction, kernel, model or GPU ran.

### Next

Step 2 stays on Ampere’s `16 × 8` result tile. It derives the four C/D coordinates owned by lane 5: `(1,2)`, `(1,3)`, `(9,2)` and `(9,3)`, then connects them to the 32-lane fragment map.

## Step 2 · Lane 5’s four C/D values

> **In one line:** Lane 5’s group selects rows 1 and 9, and its position within that group selects columns 2 and 3, producing four C/D coordinates.

### On the stage

- The `16 × 8` grid contains one cell for each of the 128 C/D values. The number inside a cell is the ID of the lane that owns that value. C and D use the same owner map. Row numbers run down the left edge and column numbers run across the top. The phone shows the same cells as two 8-row grids, rows 0–7 and rows 8–15, without changing any owner or coordinate.
- The first rule puts every four consecutive lanes into one group. On the stage, `g = lane // 4`, where `//` gives the whole-group count without the remainder. Substituting lane 5 gives `5 // 4 = 1`. Group 1 owns rows 1 and `1 + 8 = 9`; the blue row selection marks those two rows.
- The second rule finds the lane’s position inside its four-lane group. On the stage, `t = lane % 4`, where `%` gives the remainder after complete groups. Substituting lane 5 gives `5 % 4 = 1`. Position 1 owns the adjacent columns `2 × 1 = 2` and `2 × 1 + 1 = 3`; the blue column selection marks those two columns.
- The general coordinate rule remains visible with the grid; on phones it sits below the two 8-row grids. The rows are `g` and `g + 8`, while the columns are `2t` and `2t + 1`. Each coordinate is written as `(row, column)`. At the intersection of the selected rows and columns, the same four cells change to blue and the answer appears: lane 5 owns `(1,2)`, `(1,3)`, `(9,2)` and `(9,3)` for both C and D.
- The animation keeps the grid and both general rules in place while it substitutes the group, substitutes the position, then reveals their intersection. The final frame retains the rules, selected cells and coordinates. Reduced motion displays this complete mapping immediately.
- The closing line stays on lane 5 and asks for its eight A values and four B values. Their coordinate rules are not shown on this slide.

### Formula and symbols

$$g=l\mathbin{//}4,\qquad t=l\bmod4$$

$$\operatorname{rows}(l)=\{g,g+8\},\qquad \operatorname{columns}(l)=\{2t,2t+1\}$$

$$F(l)=\{(g,2t),(g,2t+1),(g+8,2t),(g+8,2t+1)\}$$

| Symbol | What it means | From where |
|---|---|---|
| $l$ | The lane ID whose four C/D values we want | The example uses lane 5 |
| $g$ | The lane’s four-lane group | $g=l\mathbin{//}4$ on the stage |
| $t$ | The lane’s position inside that group | $t=l\bmod4$ on the stage |
| $//$ | Whole groups, discarding the remainder | The stage’s `whole groups` gloss |
| $\bmod$ | The remainder after complete groups | The stage’s `remainder` gloss |
| $8$ | The row offset between a group’s two rows | Half of the tile’s 16 rows |
| $F(l)$ | The four `(row,column)` coordinates owned by lane $l$ | The coordinate card on the stage |

### The numbers on the stage

For $l=5$:

$$g=5\mathbin{//}4=1,\qquad t=5\bmod4=1$$

$$\operatorname{rows}(5)=\{1,1+8\}=\{1,9\}$$

$$\operatorname{columns}(5)=\{2\times1,2\times1+1\}=\{2,3\}$$

$$F(5)=\{(1,2),(1,3),(9,2),(9,3)\}$$

The grid provides a second way to check the result: each of those four cells contains owner ID 5. Across the whole grid, each lane ID appears four times, so $32\times4=128$ values are accounted for exactly once.

### Source and scope

The mapping comes from [Modern GPU Programming for ML Systems, “A Concrete Fragment Mapping”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#a-concrete-fragment-mapping), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. It specifies `mma.sync.aligned.m16n8k16`, eight four-lane groups, rows $g$ and $g+8$, and columns $2t$ and $2t+1$. The worked lane-5 coordinates are the same four coordinates shown on this slide.

**Not expanded in this deep dive:** the A and B fragment mappings, packed 32-bit registers, `ldmatrix`, matrix descriptors, asynchronous completion and performance. The closing question names the A and B value counts, but this slide does not derive their coordinates. No instruction, kernel, model or GPU ran.

### Next

Step 3 keeps lane 5 and derives its eight A coordinates and four B coordinates, then shows how `ldmatrix` places shared-memory values into the required register fragments.

## Step 3 · Lane 5’s A/B fragments and ldmatrix

> **In one line:** Lane 5 holds eight A values and four B values, while `ldmatrix` makes supplying a row address and receiving values two separate roles.

### On the stage

- The opening labels scope the example to `mma.sync.m16n8k16`, row-major A, column-major B and `fp16` or `bf16` inputs. Each input value is 16 bits, so two values fit in one 32-bit register. The phone shows the instruction and precision in short form; both A and B cards name their layout.
- The A card uses `(m,k)` coordinates: `m` is a row and `k` is an input index. The same `g = 1` and `t = 1` from Step 2 select rows `g` and `g + 8`, then adjacent pairs beginning at `2t` and `2t + 8`. Each pair contains its start and start + 1. Four register rows appear in order: `r0 = (1,2) (1,3)`, `r1 = (9,2) (9,3)`, `r2 = (1,10) (1,11)`, and `r3 = (9,10) (9,11)`. That is eight A values.
- The B card uses `(k,n)` coordinates: `k` is the same input index and `n` is an output column. Here `g = 1` selects the single N column, while the two K pairs begin at `2t = 2` and `2t + 8 = 10`. The two register rows are `r0 = (2,1) (3,1)` and `r1 = (10,1) (11,1)`. That is four B values. The B coordinates appear after the A coordinates.
- The `ldmatrix.x1` panel explicitly says `SMEM → registers`: it moves one `8 × 8` shared-memory tile into register fragments, not the complete A or B operand. Lanes 0–7 supply the address where each of the eight rows starts. Lane 5 therefore supplies the starting address of row 5.
- The receiving rule is separate: `row = lane // 4` and `columns = 2t, 2t + 1`, with `t = lane % 4`. Lane 5 receives row 1, columns 2 and 3. Supplying row 5's address does not mean lane 5 receives row 5's values.
- The general address and receiving rules are visible from the start. The phases reveal A's coordinates, then B's coordinates, then lane 5's concrete address result, then its concrete receiving result. Blue marks the current record; the phone changes the current role's actual text fill. The final frame retains every coordinate and both `ldmatrix` rules. Reduced motion shows that same final frame immediately.

### Formula and symbols

For A, with $g=1$ and $t=1$:

$$r_0=(g,2t+\{0,1\}),\quad r_1=(g+8,2t+\{0,1\}),\quad r_2=(g,2t+8+\{0,1\}),\quad r_3=(g+8,2t+8+\{0,1\})$$

For B:

$$r_0=(2t+\{0,1\},g),\qquad r_1=(2t+8+\{0,1\},g)$$

For one `ldmatrix.x1` tile and lane $l$:

$$\operatorname{address\ row}(l)=l\quad(l\in[0,7]),\qquad \operatorname{receive\ row}(l)=l\mathbin{//}4,\qquad \operatorname{receive\ columns}(l)=\{2(l\bmod4),2(l\bmod4)+1\}$$

| Symbol | What it means | From where |
|---|---|---|
| $m,n$ | A row and an output column | The coordinate labels on the cards |
| $k$ | An input index shared by A and B | The coordinate labels on the cards |
| $g,t$ | Lane 5's four-lane group and position in that group | Step 2: $5\mathbin{//}4=1$ and $5\bmod4=1$ |
| $r_0\ldots r_3$ | Register rows shown on the fragment cards | The pinned A/B fragment mapping |
| K pair | Two adjacent input indices: start and start + 1 | The `+0,1` label on the stage |
| `.x1` | One `8 × 8` matrix loaded by `ldmatrix` | The `ldmatrix.x1` panel |

### The numbers on the stage

The A coordinate list is `(1,2) (1,3) (9,2) (9,3) (1,10) (1,11) (9,10) (9,11)`. The B coordinate list is `(2,1) (3,1) (10,1) (11,1)`. The pinned mapping packs each adjacent pair into one 32-bit register. The desktop cards state this packing rule; the smaller phone cards keep the same register and coordinate values without the extra sentence.

For `ldmatrix.x1`, lane 5 is one of lanes 0–7, so it supplies row 5's base address. Its receiving calculation is $5\mathbin{//}4=1$ and $5\bmod4=1$, so it receives row 1, columns $2\times1=2$ and $2\times1+1=3$.

### Source and scope

The A/B mappings and the address-versus-receive rule come from [Modern GPU Programming for ML Systems, “A Concrete Fragment Mapping” and “ldmatrix: Building a Fragment from Shared Memory”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#a-concrete-fragment-mapping), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. The source scopes this mapping to `mma.sync.aligned.m16n8k16`, row-major A, column-major B and `fp16` or `bf16` inputs. It gives the same eight A coordinates, four B coordinates and the `row = lane // 4`, `columns = 2t, 2t + 1` distribution. Ordinary loads and register operations could construct the same fragments; this slide does not claim `ldmatrix` is the only route.

**Not expanded in this deep dive:** `.x2` and `.x4` walkthroughs, `.trans`, `stmatrix`, Hopper descriptors, Blackwell completion, scale factors and performance. The `x1` example does not load the complete A or B operand. No instruction, kernel, model or GPU ran.

### Next

Step 4 moves to Hopper. A 64-bit matrix descriptor tells `wgmma.mma_async` how to find B in shared memory, while the accumulator remains in registers.

## Step 4 · Hopper’s descriptor finds B; the result stays in registers

> **In one line:** A 64-bit descriptor tells WGMMA where B lives and how its tile is arranged. A 128-thread warpgroup executes together and distributes D across registers.

### On the stage

- The opening problem is concrete: `B0=3` is in shared memory, so `wgmma.mma_async` needs both its address and its layout. B does not move into a register fragment for this instruction.
- The **matrix descriptor** is a 64-bit addressing recipe held in a register. The card lists `start = 0x0000`, `ldo = 1`, `sdo = 64`, `base offset = 0` and `swizzle = 128 B`. The start, leading-dimension and stride-dimension address fields use 16-byte units. The descriptor is not the matrix data. TMA and WGMMA have separate descriptors, but this WGMMA descriptor must repeat the 128 B physical arrangement written by TMA in Ch. 46 Step 5.
- The constructed tile is K-major: K indices run across each row and M indices run down the rows. One group is one eight-row swizzle block. Each row has 128 bytes, so one group occupies `8 × 128 B = 1,024 B`. The fixed K-major `ldo` encoding is 1; it describes movement within a group. The next eight-row group starts at `0x0400`: the stage highlights that group and evaluates `sdo × 16 B = 64 × 16 B = 1,024 B`.
- The descriptor card also keeps Ch. 46 Step 5's general rule and a second concrete coordinate. For logical chunk 3 in row 1, `slot = 3 XOR (1 mod 8) = 2`. The constructed values are logical chunk 3 = `B0=3` and logical chunk 2 = 5. Physical slot 3 in that row therefore holds logical chunk 2 = 5, not logical chunk 3.
- Two panels compare the same WGMMA request, A0=2 and C0=4. The **wrong no-swizzle** descriptor reads slot 3, obtains logical chunk 2 = 5 and produces `Dwrong = 2 × 5 + 4 = 14 ≠ 10`. The **matching 128 B** descriptor reads slot 2, recovers logical chunk 3 = `B0=3` and produces `D0 = 2 × 3 + 4 = 10`. This is a constructed counterexample, not a hardware fault or measured instruction result.
- The instruction path keeps `A0=2` and `C0=4` in registers. B0 stays in shared memory and WGMMA uses the matching descriptor to find it. This is the source's **RS** form: A comes from registers and B comes from shared memory. The source also permits **SS**, where A comes from shared memory too; that alternative is not drawn.
- The matching panel also names the execution scope. A **warpgroup** is four consecutive warps of 32 threads, so `4 × 32 = 128` threads execute WGMMA together. C and D stay distributed across those threads' register fragments. The phone keeps `warpgroup 4×32=128` and the same arithmetic.
- The final record is `D0 = 2 × 3 + 4 = 10 → registers → output`. The descriptor never becomes the accumulator. The animation reveals the descriptor, next group, wrong-mode read, matching read, warpgroup scope and correct result in six phases. Both comparison panels and the warpgroup arithmetic remain in the final and reduced-motion frames.

### Formula and symbols

$$T=4\times32=128$$

$$G=R\times b=8\times128\ \mathrm{B}=1{,}024\ \mathrm{B}$$

$$a_1=a_0+\mathrm{sdo}\times u=\mathrm{0x0000}+64\times16\ \mathrm{B}=\mathrm{0x0400}$$

$$s=c\oplus(r\bmod8)=3\oplus(1\bmod8)=2$$

$$D_{\mathrm{wrong}}=A_0\times5+C_0=2\times5+4=14\neq10$$

| Symbol | What it means | From where |
|---|---|---|
| $T$ | Threads executing WGMMA together in one warpgroup | $4\times32=128$ on the matching panel |
| $R$ | Rows in one group | Eight, from the pinned K-major example |
| $b$ | Bytes in each row | 128, from the eight-row swizzle group |
| $G$ | Bytes in one eight-row group | $R\times b=1{,}024\ \mathrm{B}$ |
| $a_0$ | Constructed matrix start address | `0x0000` |
| $a_1$ | Start of the next eight-row group | $a_0+G=\mathrm{0x0400}$ |
| $\mathrm{sdo}$ | Encoded stride to the next group | $G/u=1{,}024/16=64$ |
| $u$ | Address-encoding unit | 16 bytes |
| `ldo` | Movement within a group, encoded as the leading-dimension offset | Fixed to 1 for this swizzled K-major layout |
| `base offset` | Start within the repeating swizzle pattern | Zero because this constructed start is pattern-aligned |
| `swizzle` | Physical permutation of storage slots within each eight-row group | 128 bytes, matching Ch. 46 Step 5 |
| $c,r$ | Logical chunk number and row number | The constructed request uses $c=3$ and $r=1$ |
| $s$ | Physical slot selected by the matching 128 B rule | $s=c\oplus(r\bmod8)=2$ on the stage |
| $\oplus$ | Bitwise XOR, the same operation used in Ch. 46 Step 5 | The stage writes it as `XOR` |
| $D_{\mathrm{wrong}}$ | Result after the no-swizzle counterexample reads logical chunk 2 = 5 | $2\times5+4=14$ in the wrong-mode panel |

### The numbers on the stage

The descriptor uses 64 bits, but that is its own storage size, not the tile size. Its three address fields use 16-byte units. The example chooses a zero start and zero base offset.

The matching panel evaluates $T=4\times32=128$ threads. They execute WGMMA together, and D0 remains distributed across their registers.

$$G=8\times128\ \mathrm{B}=1{,}024\ \mathrm{B},\qquad \mathrm{sdo}=G/16=64$$

$$\mathrm{next}=0x0000+64\times16\ \mathrm{B}=0x0000+1{,}024\ \mathrm{B}=0x0400$$

For the swizzle comparison, $c=3$ and $r=1$. The matching mode selects $s=3\oplus1=2$, which holds logical chunk 3 = 3. The no-swizzle mode selects slot 3. Because the physical tile used $s=c\oplus r$, that slot holds logical chunk $3\oplus1=2$, whose constructed value is 5. Thus the two outputs are $D_0=2\times3+4=10$ and $D_{\mathrm{wrong}}=2\times5+4=14$.

The same scalar account from Step 1 supplies the arithmetic: $A_0=2$, $B_0=3$, $C_0=4$, so $D_0=10$. A and C use registers, WGMMA finds B in shared memory through the descriptor, and D stays in registers.

### Source and scope

The descriptor rules come from [Modern GPU Programming for ML Systems, “How a Matrix Descriptor Locates a Tile” and “Accumulators Remain in Registers”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#how-a-matrix-descriptor-locates-a-tile), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. The source supplies the 64-bit descriptor, field meanings, 16-byte address units, fixed K-major `ldo=1`, eight-row `sdo` traversal and register accumulator. Its [“WGMMA: Four Warps Cooperate on One MMA”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#wgmma-four-warps-cooperate-on-one-mma) section fixes four consecutive warps, or 128 threads, executing `wgmma.mma_async` together. It also requires the WGMMA descriptor's swizzle mode to match the physical tile written by TMA. Ch. 46 Step 5 already derived this chapter's 128-byte swizzle example. The addresses and the scalar values here are constructed, not measured.

**Not expanded in this deep dive:** descriptor bit packing, the SS alternative's A-descriptor path, other major or swizzle modes, the exact asynchronous completion mechanism covered next, scale factors and performance. No descriptor was encoded and no instruction, kernel, model or GPU ran.

### Next

Step 5 keeps the same D0 record and follows Blackwell's two waits: MMA completion before `tcgen05.ld`, then `tcgen05.wait::ld` before output reads the destination registers.

## Step 5 · Blackwell’s two waits before output

> **In one line:** Blackwell finishes the MMA before loading D0 from TMEM, then finishes the register-load wait before output reads D0.

### On the stage

- The opening defines **MMA** as matrix multiply-add and **async** as starting now and finishing later. Ch. 46 Step 4 introduced the same asynchronous ordering. The count on the stage is `2 waits = 1 for MMA + 1 for the register load`. A wait means the consumer cannot read the result yet.
- The **MMA** card keeps `A0=2` and `B0=3` in SMEM and `C0=4` in TMEM. TMEM is storage addressed by lane and column, as introduced in Ch. 44 Step 1. In the running phase, `tcgen05.mma` has started but has not finished. No D0 value is available to load.
- The **TMEM RESULT** card changes only after MMA completion. It now holds `D0=10`, with the same `2 × 3 + 4 = 10` account used since Step 1. This completion permits `tcgen05.ld` to start; it does not say that the destination registers are ready.
- The **REGISTER LOAD** card starts `tcgen05.ld`, which copies the same D0 from TMEM toward registers. This load is asynchronous too. While it is running, the destination registers are not usable.
- The **OUTPUT** card names `tcgen05.wait::ld` and glosses it as waiting for the load. Only its completion phase reveals `D0=10` in registers and lets output processing read that value. The earlier cards remain visible, so the final frame retains `MMA → TMEM → load → output` rather than only a done label.
- The phone keeps the same four cards, values, states and ordering in shorter rows. Its bottom count remains `2 waits = 1 MMA + 1 load`. Reduced motion shows the complete chain immediately. Blue marks the current state in both layouts.
- The closing question asks where A and B's block multipliers live. Step 6 answers it with their extra copy into TMEM.

### Formula and symbols

$$W=W_{\mathrm{MMA}}+W_{\mathrm{load}}=1+1=2$$

$$D_0=A_0B_0+C_0=2\times3+4=10$$

| Symbol | What it means | From where |
|---|---|---|
| $W$ | Number of completion waits before output may use D0 | The `2 waits` account on the stage |
| $W_{\mathrm{MMA}}$ | The wait for `tcgen05.mma` to complete before `tcgen05.ld` | The MMA and TMEM cards |
| $W_{\mathrm{load}}$ | The `tcgen05.wait::ld` wait before output reads registers | The register-load and output cards |
| $A_0,B_0$ | The constructed input values 2 and 3 in SMEM | The same record as Step 1 |
| $C_0$ | The constructed incoming result 4 in TMEM | The same record as Step 1 |
| $D_0$ | The updated result 10, first ready in TMEM and later loaded into registers | The arithmetic on the TMEM card |

### The numbers on the stage

The two waits are counts of ordering gates, not durations:

$$W=1+1=2.$$

The scalar arithmetic does not change while the value moves:

| Stage after its wait | D0 value | Where D0 is | Who may consume it next |
|---|---:|---|---|
| MMA running | not ready | no completed D0 yet | the load must wait |
| MMA complete | 10 | TMEM | `tcgen05.ld` may start |
| Load running | 10 | TMEM, with a register load in flight | output must wait |
| Load wait complete | 10 | destination registers | output processing may read |

No elapsed time, latency or throughput is reported. The figure does not assign a number of cycles to either wait.

### Source and scope

The ordering comes from [Modern GPU Programming for ML Systems, “Accumulators in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#accumulators-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. The source says `tcgen05.mma` executes asynchronously, the kernel waits for MMA completion before `tcgen05.ld`, the load is asynchronous as well, and `tcgen05.wait::ld` precedes use of the destination registers. The 2, 3, 4 and 10 record is constructed for this chapter.

**Not expanded in this deep dive:** the exact instruction that signals MMA completion, TMEM lane and column mappings, descriptor construction, scale-factor packing and performance. The planned block-multiplier question is not presented as a ready slide. No instruction, kernel, model or GPU ran.

### Next

Step 6 follows SFA and SFB from global memory to SMEM, then through `tcgen05.cp` into TMEM. It also compares the three data paths and closes this chapter's mechanism chain.

## Step 6 · Scale factors take one extra hop into TMEM

> **In one line:** A and B can enter Blackwell's MMA from SMEM, but their block multipliers need `tcgen05.cp` to reach TMEM.

### On the stage

- A **scale factor** is one multiplier shared by every K element in its block. SFA scales rows of A, and SFB scales columns of B. The constructed account takes one scalar from each block: `SFA0 = 0.5` changes `A0 = 2` into 1, and `SFB0 = 2` changes `B0 = 3` into 6.
- All four input records begin in **GMEM**, global memory. **TMA**, a bulk copy into SMEM, moves A, B, SFA and SFB into SMEM and stops there. A and B can enter `tcgen05.mma` directly from SMEM.
- SFA and SFB need one more copy. `tcgen05.cp` copies those scale factors from SMEM into TMEM. The scale record changes position from GMEM to SMEM and then TMEM while A and B remain on the direct SMEM path.
- The MMA reads A and B from SMEM and both scale factors from TMEM. C0 was already in TMEM from Step 5. The result card computes `1 × 6 + 4 = 10` and places D0 in TMEM. Step 5's two waits still govern when output may read that result through registers.
- The animation shows the scale-factor meaning, the GMEM inputs, the TMA copy, the extra `tcgen05.cp` copy, the MMA result and the three-generation comparison in six phases. The final frame keeps the records and the complete route. Reduced motion shows that frame immediately.
- The closing comparison uses the same three generations as Step 1. Ampere keeps A, B, C and D in registers. Hopper reads B through an SMEM descriptor and keeps D in registers. Blackwell reads A and B through SMEM descriptors and keeps both D and the scale factors in TMEM. The phone preserves the same route and values with shorter labels.

### Formula and symbols

$$a_0=s_aA_0=0.5\times2=1$$

$$b_0=s_bB_0=2\times3=6$$

$$D_0=a_0b_0+C_0=1\times6+4=10$$

| Symbol | What it means | From where |
|---|---|---|
| $s_a$ | The constructed SFA multiplier for A's K block | `SFA0 = 0.5` on the stage |
| $s_b$ | The constructed SFB multiplier for B's K block | `SFB0 = 2` on the stage |
| $A_0,B_0$ | The unscaled input scalars 2 and 3 | The same record as Step 1 |
| $a_0,b_0$ | The scaled input scalars 1 and 6 | $s_aA_0$ and $s_bB_0$ on the stage |
| $C_0$ | The incoming scalar result 4 in TMEM | Step 5's TMEM record |
| $D_0$ | The updated scalar result 10 in TMEM | $a_0b_0+C_0$ on the stage |
| K block | A group of K elements that shares one scale factor | The definition card on the stage |

### The numbers on the stage

The two multipliers apply before the multiply-add:

$$D_0=(0.5\times2)\times(2\times3)+4=1\times6+4=10.$$

This is one scalar contribution taken from each K block, not a complete matrix dot product. The constructed multipliers keep the output at 10 so the reader can compare this record with Steps 1–5. They do not imply that scaling leaves other inputs unchanged.

| Generation | A and B inputs | D during computation | Scale factors in this comparison |
|---|---|---|---|
| Ampere | registers | registers | not part of this Blackwell path |
| Hopper | A from registers or SMEM; B from SMEM with a descriptor | registers | not part of this Blackwell path |
| Blackwell | SMEM with descriptors | TMEM | TMEM after `tcgen05.cp` |

### Source and scope

The route and generation comparison come from [Modern GPU Programming for ML Systems, “Scale Factors for Block-Scaled MMA” and “Comparing the Three Data Paths”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md#scale-factors-for-block-scaled-mma), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. The source defines SFA and SFB, puts A and B on the GMEM → TMA → SMEM → MMA route, and adds GMEM → TMA → SMEM → `tcgen05.cp` → TMEM → MMA for their scale factors. The 0.5 and 2 multipliers are constructed for this chapter.

**Not expanded in this deep dive:** `scale_vec` byte repetition, `SFA_ID` and `SFB_ID`, `.warpx4` replication, TMEM word packing, complete matrix arithmetic and performance. The stage does not claim that TMA writes TMEM directly. No instruction, kernel, model or GPU ran.

### Next

The planned Ch. 48 draft asks how successive K slices update one TMEM result. This draft has no forward navigation link yet.
