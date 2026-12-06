## Step 1 · The re-prefill bill after a trim

**One sentence.** In this constructed 32-round cycle, trimming raises prefill work from 96,000 to 360,000 tokens, an average of 11,250 per round.

### On the stage

- A trim drops old context when the window fills. Re-prefill means computing KV again, not rereading a saved copy.
- Both panels cover the same 32 rounds and use the same bar length per token. Blue is 96,000 newly produced tokens. Orange is 264,000 retained tokens whose positions move.
- Without a trim, prefill handles only the blue segment. With one trim, it handles blue plus orange.
- The calculation below the orange bar keeps 75% of the 384,000-token window, then subtracts the unmoved 24,000-token prefix. The remaining 264,000 tokens move and need new KV.

### Formula and symbols

$$T=Nn+R,\qquad \bar{T}=T/N,\qquad Q=\bar{T}/n$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Rounds in one cycle | 32 in this constructed example |
| $n$ | New tokens produced per round | 3,000 |
| $R$ | Retained tokens that move and need new KV | 264,000 |
| $T$ | Total tokens sent through prefill in the cycle | $Nn+R$ |
| $\bar{T}$ | Average prefill tokens per round | $T/N$ |
| $Q$ | Average cost relative to the no-trim path | $\bar{T}/n$ |

### The numbers on the stage

$$R=384{,}000\times0.75-24{,}000=264{,}000$$
$$T=32\times3{,}000+264{,}000=360{,}000$$
$$\bar{T}=360{,}000/32=11{,}250,\qquad Q=11{,}250/3{,}000=3.75$$

The no-trim path sends $32\times3{,}000=96{,}000$ tokens through prefill, or 3,000 per round. The comparison counts tokens only. It does not predict seconds or official harness behavior.

### Next

Step 2 shows why an ordinary append-only round needs prefill for only its 3,000 new tokens.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dots3-note/readme-en.md:129-139`. The exact prefix, percentages and cycle are constructed for this chapter.
