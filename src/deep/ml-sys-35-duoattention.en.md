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

This is the current last step. A later Step 4 will show how chunked prefill fills the retained set and prunes the streaming head's KV; that step is not yet in the chapter.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/light-duoattention/light-duoattention.md:11,27,57-67`. The source describes attention sinks as early tokens that keep receiving attention, and a streaming cache that keeps sinks plus recent tokens. The 7→8 transition is a constructed continuation of Step 2.
