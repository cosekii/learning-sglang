## Step 1 · Sixteen K values share one scale

> **In one line:** Four concrete inputs evaluate `k // 16` and join four different NVFP4 scale blocks.

### On the stage

- One output cell has 64 paired inputs, written `K=64`. Before multiplication, each input needs the multiplier for its own block. NVFP4 stores values with fewer bits and shares one scale factor across every 16 values. A scale factor is a shared multiplier; a scale block is one group whose values use that multiplier.
- The input card changes the actual value and its arithmetic. It shows `k=0`, then 17, 33 and 63. Each phase computes `k // 16`, keeps the whole-number quotient as `sfk`, and reports the remainder. The `//` label says that it drops the remainder.
- Four group cards hold the K ranges `0…15`, `16…31`, `32…47` and `48…63`. Each accepted input appears inside its computed group. The accepted lists change from empty to `0`, `17`, `33` and `63` respectively. Blue marks only the group receiving the current input.
- `SF_K = 64 ÷ 16 = 4` is the total number of scale blocks, not a reveal counter. It stays 4 in every phase. The final and reduced-motion frames retain all four input calculations, the four accepted inputs, the ranges and the total. The current-group swatch disappears when no group is current. The phone keeps the same values and arithmetic in shorter rows.
- The closing question asks what one block's scale multiplies. SFA and SFB are not introduced yet.

### Formula and symbols

$$\mathrm{sfk}=k//K_{blk}$$

$$SF_K=K/K_{blk}$$

| Symbol | What it means | From where |
|---|---|---|
| $k$ | One input position along K, the paired-input direction for this output cell | The changing input card |
| $K$ | Total number of paired inputs in this constructed example; 64 | The title and total formula |
| $K_{blk}$ | Number of K values sharing one scale; 16 for NVFP4 | The NVFP4 definition above the cards |
| $\mathrm{sfk}$ | Scale-block index, starting from 0 | The quotient on the input card |
| $SF_K$ | Total number of scale blocks; always 4 here | `64 ÷ 16 = 4` below the groups |
| // | Whole-number division with the remainder dropped | The gloss on the input card |

The formula applies to one scalar input at a time. A range is not an operand of `//`; each $k$ inside a range is evaluated separately.

### The numbers on the stage

| Input $k$ | Exact evaluation | Remainder | Accepted group |
|---:|---|---:|---|
| 0 | `0 // 16 = 0` | 0 | `sfk=0` |
| 17 | `17 // 16 = 1` | 1 | `sfk=1` |
| 33 | `33 // 16 = 2` | 1 | `sfk=2` |
| 63 | `63 // 16 = 3` | 15 | `sfk=3` |

The total count is:

$$SF_K=64\div16=4$$

The four ranges contain `4 × 16 = 64` positions with no gap or overlap. The probes demonstrate the rule at both block interiors and the final boundary; they are not four extra K positions beyond the 64.

### Source and scope

The 16-value NVFP4 block size and `sfk = k // K_blk` come from [Modern GPU Programming for ML Systems, “Broadcasting Scale Factors Across Warps in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`, and `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `kernels/data_layout.md:228-246`. K=64 and the four probe inputs form a constructed exact-arithmetic example.

**Not expanded in this deep dive:** MXFP8, E4M3/E2M1 bit encodings, SFA/SFB selection, numeric scale values, `scale_vec` selectors, instruction execution and performance. No instruction, kernel, model or GPU ran.

### Next

Step 2 uses block 0. It introduces SFA and SFB, then applies those separate multipliers before multiplying the 16 A/B pairs.
