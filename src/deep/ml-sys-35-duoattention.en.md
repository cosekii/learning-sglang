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

This is the current last step. A later Step 3 will explain why the first tokens are called attention sinks and how they combine with a recent window; that step is not yet in the chapter.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/light-duoattention/light-duoattention.md:27,35`. The source defines retrieval heads as full-context readers and streaming heads as readers of sink and recent tokens. The eight positions and the 2 + 3 split are a constructed teaching example.
