## Step 1 · One equation, three data paths

> **In one line:** Ampere, Hopper and Blackwell compute the same `D = A × B + C`, but their instructions read A, B and C from different places and keep D in different places.

### On the stage

- The opening motivation gives the consequence: one value in the wrong place is read as another matrix element, so the result is wrong. The phone title carries the same `wrong slot → another element → wrong result` chain.
- The opening card keeps the logical operation fixed: `D = A × B + C`. A and B are input number blocks. Their product makes new result values. C is the old running result, and D is the updated running result. The map changes storage locations, not this equation or its values.
- The three panels are an enumeration map for the chapter. **Ampere** is an earlier GPU generation. Its panel says `read A, B, C: registers` and `write D: registers`, making both directions explicit. **Hopper** is H100’s GPU generation. Its panel reads A from registers or SMEM, reads B from SMEM, and reads C from and writes D to registers. **Blackwell** is a newer GPU generation. Its common path reads A and B from SMEM, reads C from and writes D to TMEM, then moves D into registers for output processing.
- The storage labels use the chapter’s earlier meanings. Registers are small storage owned by each lane. SMEM is shared on-chip storage, the destination used by Ch. 46. TMEM uses lane and column coordinates, introduced in Ch. 44 Step 1. The Blackwell footnote limits the map to the common path: some modes read A from TMEM instead.
- Each animation phase adds one generation’s record. Blue marks only the new record, then moves to the closing calculation. The phone keeps the same three records and storage definitions in shorter rows. Reduced motion shows the complete map immediately.
- The closing Ampere example identifies the `16 × 8` result tile as 128 values. It defines 32 lanes as 32 workers, then divides `128 ÷ 32 = 4` result values per lane. The question asks which lane owns each result value; the exact coordinate rule belongs to Step 2.

### Formula and symbols

$$D=AB+C$$

$$V=16\times8=128,\qquad L=32,\qquad q=\frac{V}{L}=\frac{128}{32}=4$$

| Symbol | What it means | From where |
|---|---|---|
| $A,B$ | The two matrices multiplied together | The fixed logical operation on the stage |
| $C$ | The old running result added to the product | The stage’s `old running result` label |
| $D$ | The updated running result | $AB+C$ on the stage |
| $V$ | Number of C/D values in the Ampere `m16n8k16` example | $16\times8$ on the stage |
| $L$ | Number of lanes sharing those values | One Ampere warp: 32 lanes |
| $q$ | C/D values held by each lane | $V/L=4$ on the stage |

### The numbers on the stage

| GPU generation | A input | B input | C input | D result |
|---|---|---|---|---|
| Ampere | registers | registers | registers | registers |
| Hopper | registers or SMEM | SMEM | registers | registers |
| Blackwell, common path | SMEM | SMEM | TMEM | TMEM, then registers for output processing |

The Ampere preview divides 128 result values among 32 lanes. Every lane holds four values: $128\div32=4$. This count describes distribution, not elapsed time or throughput.

### Source and scope

The data paths come from [Modern GPU Programming for ML Systems, “The Evolution of Tensor Core Data Layouts”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_layout_generations/index.md), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`. Its comparison table supplies the register, SMEM and TMEM locations. Its Ampere section supplies the `16 × 8` C/D shape, 32 lanes and four values per lane. The running-result wording explains the source’s **accumulator** term: C is the incoming accumulator and D is the updated accumulator.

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
