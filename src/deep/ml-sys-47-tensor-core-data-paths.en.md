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
