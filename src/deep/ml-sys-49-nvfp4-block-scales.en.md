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

## Step 2 · Scale A and B before multiplying

> **In one line:** Block 0 applies SFA=1 and SFB=0.5 to its 16 input pairs, producing 16 rather than the unscaled 32.

### On the stage

- The title compares the same 16 pairs: unscaled 32 against block-scaled 16. SFA multiplies the A input and SFB multiplies the B input. `A_real = A_low × SFA` and `B_real = B_low × SFB` appear above the two panels.
- The actual panel starts with sixteen `A_low=2` and sixteen `B_low=1`. `SFA[m,0]=1` changes each A to `A_real=2×1=2`. `SFB[n,0]=0.5` then changes each B to `B_real=1×0.5=0.5`. Here m is this output cell's A row and n is its B column; 0 is `sfk` from Step 1.
- The actual contribution appears after those two changes: `16 × 2 × 0.5 = 16`. The counterfactual panel uses the same raw inputs but sets both scales to 1, giving `16 × 2 × 1 = 32`. It is an arithmetic comparison, not a second format or a hardware result.
- Blue marks the current record. The final and reduced-motion frames retain both panels, the separate scale operations and both products. The phone keeps the same A, B, scale and contribution records in two narrow panels. The closing question asks what all four blocks add to D.

### Formula and symbols

$$A_{real}[m,k]=A_{low}[m,k]\times SFA[m,k//16]$$

$$B_{real}[k,n]=B_{low}[k,n]\times SFB[n,k//16]$$

$$P_0=\sum_{j=0}^{15}A_{real}[m,j]B_{real}[j,n]$$

| Symbol | What it means | From where |
|---|---|---|
| $m,n$ | The followed output cell's A row and B column | The actual panel |
| $j$ | Position inside block 0, from 0 to 15 | The 16 input pairs |
| $A_{low},B_{low}$ | Stored low-precision inputs before scaling; 2 and 1 here | The raw-input rows |
| $SFA[m,0],SFB[n,0]$ | A-side and B-side multipliers for block 0; 1 and 0.5 | The two scale rows |
| $A_{real},B_{real}$ | Values after applying those multipliers; 2 and 0.5 | The actual panel |
| $P_0$ | Block 0's contribution to the output cell; 16 | The actual contribution card |

### The numbers on the stage

| Input or operation | Counterfactual: every scale = 1 | Actual block-scaled record |
|---|---|---|
| A values | 16 copies of 2 | 16 copies of 2 |
| A multiplier | `SFA=1` | `SFA=1` |
| A after scaling | `2×1=2` | `2×1=2` |
| B values | 16 copies of 1 | 16 copies of 1 |
| B multiplier | `SFB=1` | `SFB=0.5` |
| B after scaling | `1×1=1` | `1×0.5=0.5` |
| Contribution | `16×2×1=32` | `16×2×0.5=16` |

Only the B multiplier changes between the two accounts. This is why the actual result is half of the counterfactual result.

### Source and scope

The separate A-side and B-side scaling equations come from [Modern GPU Programming for ML Systems, “Broadcasting Scale Factors Across Warps in TMEM”](https://github.com/mlc-ai/modern-gpu-programming-for-mlsys/blob/3a24144defa6da03d4ab8a1dfcf513b18007d15f/chapter_data_layout/index.md#broadcasting-scale-factors-across-warps-in-tmem), pinned at commit `3a24144defa6da03d4ab8a1dfcf513b18007d15f`, and `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `kernels/data_layout.md:238-246`. The values and the scale-1 counterfactual form a constructed exact-arithmetic example, not a reported hardware result.

**Not expanded in this deep dive:** bit patterns, rounding after scaling, accumulation precision, the other three K blocks, `scale_vec`, instruction scheduling and performance. No instruction, kernel, model or GPU ran.

### Next

Step 3 applies the same rule to all four blocks. Their scaled contributions sum to 96, and C=4 makes the final D=100.
