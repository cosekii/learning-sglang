## Step 1 · Uneven answers add three padding cells

**One sentence.** Three responses contain 9 real tokens, so a rectangular batch with four columns needs 12 cells and adds 3 padding cells.

### On the stage

- Rows A, B and C contain 2, 3 and 4 real response tokens. Blue cells keep their row identities, such as A0 and A1.
- The horizontal axis is response position. The rows move into shared columns, and the bracket marks $T=\max(2,3,4)=4$.
- Grey dashed cells are padding: cells added to make every row length $T$. A receives two and B receives one; C needs none.
- The count is for one input tensor, not the reward and value tensors together. The final balance is $9+3=12$ cells.

### Formula and symbols

$$B=n,\qquad T=\max(L_0,\ldots,L_{n-1})$$
$$N_{\mathrm{real}}=\sum_{i=0}^{n-1}L_i,\qquad N_{\mathrm{batch}}=B T,\qquad N_{\mathrm{pad}}=N_{\mathrm{batch}}-N_{\mathrm{real}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | Number of response lists | Constructed: 3 |
| $L_i$ | Real length of response $i$ | Constructed: 2, 3, 4 |
| $B$ | Batch rows | Number of lists |
| $T$ | Shared rectangular length | Longest response |
| $N_{\mathrm{real}}$ | Real cells per input tensor | Sum of lengths |
| $N_{\mathrm{pad}}$ | Added cells per input tensor | Rectangle minus real cells |

### The numbers on the stage

$$B=3,\qquad T=\max(2,3,4)=4$$
$$N_{\mathrm{real}}=2+3+4=9$$
$$N_{\mathrm{batch}}=3\times4=12,\qquad N_{\mathrm{pad}}=12-9=3$$

The constructed batch is nonempty and every length is positive. The pinned wrapper does not define a useful empty-batch default for `max(response_lengths)`, so this chapter does not invent one.

### Next

The next step fills the three empty cells in both input tensors and shows where the wrapper makes one batched GAE call.

Source: `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:321-355`. The historical reason for replacing per-response scans with a padded batch is also described in `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:28-43`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.
