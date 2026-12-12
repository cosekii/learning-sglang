## Step 1 · 64× tokens, 4,096× score pairs

**One sentence.** Growing one full-attention prompt from 2k to 128k multiplies its score-pair count by 4,096.

### On the stage

- Each panel represents one attention head. Blue axes measure tokens; orange area represents query-key score pairs. One query-key comparison is one score pair.
- Both orange grids use the same SVG units per 1k tokens. Their sides therefore have a 64:1 ratio and their areas have a 4,096:1 ratio. The 2k square keeps a visible outline rather than an artificial minimum width.
- The animation first shows token length, then adds the second token axis and an empty grid, then fills the grid and reveals the exact totals. The closing question appears last. Animation duration does not represent computation time.

### Formula and symbols

$$P(n)=n\times n=n^2$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | Tokens in one prompt | 2k or 128k in the source example |
| $k$ | Token-count convention used for the exact values | $1{,}024$ tokens |
| $P(n)$ | Query-key score pairs in the full grid | Full $n\times n$ model, not a causal-mask triangle |

### The numbers on the stage

$$n_{short}=2\times1{,}024=2{,}048,\qquad n_{long}=128\times1{,}024=131{,}072$$
$$P(2{,}048)=2{,}048^2=4{,}194{,}304$$
$$P(131{,}072)=131{,}072^2=17{,}179{,}869{,}184$$
$$\frac{131{,}072}{2{,}048}=64,\qquad \frac{P(131{,}072)}{P(2{,}048)}=\frac{17{,}179{,}869{,}184}{4{,}194{,}304}=64^2=4{,}096$$

The comparison counts score pairs only. It makes no claim about whole-model FLOPs, elapsed time, memory use, or savings.

### Next

Step 2 uses one constructed eight-token prompt to compare what a retrieval head and a streaming head read.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/light-duoattention/light-duoattention.md:7`. Retrieval heads, streaming heads, sink tokens, recent windows, KV pruning and chunked prefill are outside this opening step.

## Step 2 · One head reads 8 positions, the other reads 5

**One sentence.** Given the same query and eight-token prompt, a retrieval head reads every position while a streaming head reads the first two and latest three.

### On the stage

- Both panels show key positions 0 through 7 for the same query at token 7. A cell is a key position, not a token ID produced by a tokenizer.
- The retrieval-head panel defines that head as one that reads the whole prompt. The streaming-head panel defines that head as one that reads only first and recent tokens.
- Blue cells are positions the head reads; grey cells are positions it skips. The two panels use the same eight positions and cell widths.
- The animation first fills all eight retrieval cells, then fills streaming cells 0, 1, 5, 6 and 7 while leaving 2, 3 and 4 grey. The counts appear next, followed by the question about the first two tokens.

### Formula and symbols

$$C_{\mathrm{retrieval}}=n$$
$$C_{\mathrm{stream}}=f+r$$
$$C_{\mathrm{skip}}=n-C_{\mathrm{stream}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | Key positions in this toy prompt | 8 constructed positions, 0 through 7 |
| $f$ | First positions the streaming head reads | 2 in this constructed example |
| $r$ | Recent positions the streaming head reads | 3 in this constructed example |
| $C_{\mathrm{retrieval}}$ | Positions read by the retrieval head | All $n$ positions |
| $C_{\mathrm{stream}}$ | Positions read by the streaming head | First $f$ plus recent $r$ |
| $C_{\mathrm{skip}}$ | Positions skipped by the streaming head | The remaining middle positions |

### The numbers on the stage

$$C_{\mathrm{retrieval}}=8$$
$$C_{\mathrm{stream}}=2+3=5$$
$$C_{\mathrm{skip}}=8-5=3$$

The retrieval head reads positions 0 through 7. The streaming head reads 0, 1, 5, 6 and 7, and skips 2, 3 and 4. These are context counts only, not measured time, memory, speed or accuracy.

### Not expanded in this deep dive

The source uses training to assign real heads. This step uses a constructed assignment and does not explain that training. Attention sinks, recent-window updates, KV pruning and chunked prefill belong to later steps.

### Next

Step 3 keeps sinks 0 and 1 while token 8 slides the recent window from 5, 6, 7 to 6, 7, 8.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/light-duoattention/light-duoattention.md:27,35`. The source defines retrieval heads as full-context readers and streaming heads as readers of sink and recent tokens. The eight positions and the 2 + 3 split are a constructed teaching example.

## Step 3 · Sinks stay while the recent window slides

**One sentence.** The streaming head keeps early sinks 0 and 1, then replaces its oldest recent position 5 with incoming token 8.

### On the stage

- Both panels follow the same streaming head from Step 2. They are before and after states, not a one-to-one ratio of retrieval heads to streaming heads.
- Blue cells are sinks, orange cells are recent positions, and grey cells are not kept. The dashed orange 8 is incoming before the window updates.
- The before panel keeps sinks 0 and 1 plus recent positions 5, 6 and 7. In phase 1, the after panel holds the same kept set and shows incoming 8. In phase 2, the recent set changes to 6, 7 and 8, while 5 turns grey and the sinks stay blue.
- Phase 3 shows `2 sink + 3 recent = 5 kept` on the before panel and `5 leaves · still 5 kept` on the after panel, with a summary of the same update below. Phase 4 asks how chunked prefill fills these five slots. The source says retrieval heads are only a small fraction of all heads, but gives no exact fraction in this passage.

### Formula and symbols

$$K_q=S\cup R_q$$
$$R_q=\{q-r+1,\ldots,q\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $q$ | Current query position | 7 before and 8 after, in this constructed continuation |
| $S$ | Attention-sink positions that remain readable | $\{0,1\}$ from Step 2 |
| $r$ | Recent-window size | 3 positions from Step 2 |
| $R_q$ | The latest $r$ positions at query $q$ | Sliding window on the stage |
| $K_q$ | Positions retained for the streaming head at query $q$ | $S\cup R_q$ |

### The numbers on the stage

$$R_7=\{5,6,7\}$$
$$R_8=\{6,7,8\}$$
$$K_7=\{0,1,5,6,7\}$$
$$K_8=\{0,1,6,7,8\}$$
$$|K_7|=|K_8|=2+3=5$$

Token 5 leaves the recent window when token 8 arrives. The two sinks and the three-slot window keep the retained count at five. These are constructed context positions, not measured attention scores or a performance result.

### Not expanded in this deep dive

The source does not give an exact retrieval-head fraction here. This step does not explain sink-score measurements, trained head assignments, short prompts where sinks and recent positions can overlap, KV-cache layouts, or the chunked-prefill implementation.

### Next

Step 4 splits the same nine positions into three query chunks, applies the causal streaming mask, and prunes the cache after each whole chunk.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/light-duoattention/light-duoattention.md:11,27,57-67`. The source describes attention sinks as early tokens that keep receiving attention, and a streaming cache that keeps sinks plus recent tokens. The 7→8 transition is a constructed continuation of Step 2.

## Step 4 · Compute three chunks, then prune each cache

**One sentence.** One streaming head processes three query chunks in order, masks ten past pairs, and keeps five logical KV positions after the last chunk.

### On the stage

- This is one streaming head, not the whole model. The constructed prompt has positions 0 through 8 and three chunks of three queries. `position_ids` gives each query its absolute position, so a new chunk does not restart the recent window at local row 0.
- The grid has queries down the rows and keys across the columns. A query never reads a future key. Blue cells are allowed by both full causal attention and this streaming mask; grey cells are past pairs allowed only by full causal attention. Outlined cells wait for their chunk, and hatched cells are future pairs. Desktop shows all nine query rows. Phone shows q5 through q8, where all ten masked pairs occur, while the cards retain every chunk's counts.
- Each chunk card identifies its query positions, allowed pairs against full causal pairs, and the logical cache during or after that chunk. Desktop spells out `position_ids`; phone gives the same positions as ranges. Orange cells are cached positions at the named time.
- Pruning happens after the whole chunk, not between its queries. Position 2 remains available to q3 and q4 even though q5 masks it. Positions 4 and 5 remain available to q6 and q7.
- The first after-chunk cache has three positions because sinks and recent positions overlap. The next two caches each have five. Desktop's final grid gives `45 causal = 35 allowed + 10 masked`. Phone writes `q0–4:15+q5–8:20=35 · 45−35=10`, so the total includes the earlier rows as well as the four visible rows. The closing line keeps the chain `one prompt → 3 chunk masks → 3 after-chunk cache sets`.

### Formula and symbols

$$A_q=\{k\mid k\le q\ \text{and}\ (k\in S\ \text{or}\ q-r+1\le k\le q)\}$$
$$C_j=S\cup R_{q_j},\qquad R_q=\{q-r+1,\ldots,q\}$$
$$F=\sum_{q=0}^{8}(q+1),\qquad A=\sum_{q=0}^{8}|A_q|,\qquad M=F-A$$

| Symbol | Meaning | Source |
|---|---|---|
| $q$ | Absolute query position | `position_ids` on the chunk cards |
| $k$ | Candidate key position | Grid columns, 0 through 8 |
| $S$ | Sink positions | $\{0,1\}$ from Step 2 |
| $r$ | Recent-window size, including the current query | 3 from Step 2 |
| $A_q$ | Keys allowed for query $q$ by the causal streaming mask | `light-duoattention.md:71-77,91-105` |
| $R_q$ | Latest $r$ positions at query $q$ | Step 3's sliding window |
| $q_j$ | Last query in chunk $j$ | 2, 5 and 8 in this example |
| $C_j$ | Logical cache after all queries in chunk $j$ | $S\cup R_{q_j}$; the union avoids double-counting overlap |
| $F$ | Full-causal pair count | Every $k\le q$ cell |
| $A$ | Allowed pair count | Blue cells |
| $M$ | Masked past-pair count | Grey cells, $F-A$ |

### The numbers on the stage

| Chunk | `position_ids` | Allowed / full causal | Cache during the chunk | Cache after the chunk | Pruned after the chunk |
|---|---|---:|---|---|---|
| A | 0, 1, 2 | 6 / 6 | 0, 1, 2 | 0, 1, 2 | none |
| B | 3, 4, 5 | 14 / 15 | 0, 1, 2, 3, 4, 5 | 0, 1, 3, 4, 5 | 2 |
| C | 6, 7, 8 | 15 / 24 | 0, 1, 3, 4, 5, 6, 7, 8 | 0, 1, 6, 7, 8 | 3, 4, 5 |

The complete per-query substitution is:

| Query $q$ | Allowed keys $A_q$ | Allowed | Masked past keys |
|---|---|---:|---|
| 0 | 0 | 1 | none |
| 1 | 0, 1 | 2 | none |
| 2 | 0, 1, 2 | 3 | none |
| 3 | 0, 1, 2, 3 | 4 | none |
| 4 | 0, 1, 2, 3, 4 | 5 | none |
| 5 | 0, 1, 3, 4, 5 | 5 | 2 |
| 6 | 0, 1, 4, 5, 6 | 5 | 2, 3 |
| 7 | 0, 1, 5, 6, 7 | 5 | 2, 3, 4 |
| 8 | 0, 1, 6, 7, 8 | 5 | 2, 3, 4, 5 |

$$F=1+2+\cdots+9=\frac{9\times10}{2}=45$$
$$A=6+14+15=35,\qquad M=45-35=10$$

The hatched future region has $9+8+\cdots+1=36$ cells, so the complete $9\times9$ grid checks as $45+36=81$. The ten masked pairs are not ten removed tokens, and the four pruned positions are not four masked pairs.

For the `position_ids` example, local row 0 in chunk C is absolute q6. Its recent set is $\{4,5,6\}$, not $\{0,1,2\}$. Sink membership is tested on the key position, while the query position drives causality and the recent boundary.

### Not expanded in this deep dive

These are logical positions under the stated mask with after-chunk pruning. They are not physical cache addresses, exact kernel tile reads, FLOPs, elapsed time, bytes, or a whole-model memory total. Retrieval heads still use full attention. This step does not cover trained head assignments, weight reordering, kernel workspace, or a performance claim. Learning SGLang Ch. 6 Step 6 covers the scheduler's chunk boundaries; this step covers the streaming mask and cache sets inside one head.

### Next

This is the current last step. The chapter closes by distinguishing query chunks, masked pairs, and after-chunk cache sets. Q, K, V and output-projection reordering remain outside this chapter; no later step is presented as already written.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/light-duoattention/light-duoattention.md:37,71-77,91-105,120-122`. The source gives chunked prefill, the causal sink-or-recent mask, and absolute `position_ids`. The nine positions, three chunks, exact pair counts and after-chunk cache sets are a constructed teaching example.
