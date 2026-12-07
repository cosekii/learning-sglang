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

This is the current last step. A later Step 2 will compare what different attention heads read; that step is not yet in the chapter.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/light-duoattention/light-duoattention.md:7`. Retrieval heads, streaming heads, sink tokens, recent windows, KV pruning and chunked prefill are outside this opening step.
