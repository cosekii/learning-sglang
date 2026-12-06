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

## Step 2 · Append a tail, reuse the old KV

**One sentence.** Before trimming, each round keeps the old prompt KV and prefills only its 3,000-token suffix.

### On the stage

- Prefix reuse reads the old KV rather than computing it again. Prefill computes KV for tokens that have no cache.
- The blue bars are cached prompt KV and the narrow orange bars are the new 3,000-token tails. Every bar uses the same length per token.
- Round 1 starts from a nonzero 24,000-token prefix. Round 120 reaches the 384,000-token window, with 381,000 tokens already cached before the new tail.
- Both rounds prefill only 3,000 tokens, not the whole prompt.

### Formula and symbols

$$L_n=P+na,\qquad W_n=a$$

| Symbol | Meaning | Source |
|---|---|---|
| $P$ | Initial prompt prefix already cached | 24,000 tokens in this constructed example |
| $a$ | New tokens appended per round | 3,000 |
| $n$ | Number of appended rounds | 1 and 120 on the stage |
| $L_n$ | Total prompt length after round $n$ | $P+na$ |
| $W_n$ | New prefill work in round $n$ | The uncached suffix, $a$ |

### The numbers on the stage

For the nonzero-prefix check, $P>0$ and $n=1$ give $L_1=24{,}000+3{,}000=27{,}000$, not merely the 3,000-token suffix. Nevertheless, $W_1=3{,}000$ because the 24,000-token prefix is already cached.

At round 120, $L_{120}=24{,}000+120\times3{,}000=384{,}000$. Before that round's suffix, the cache holds $L_{119}=381{,}000$ tokens. One more round would request $387{,}000$, beyond the window.

### Next

Step 3 drops old reasoning, keeps 75% of the full window and opens room for the next 32 rounds.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dots3-note/readme-en.md:135-139`; Chapter 8 Steps 1–5 for prefix reuse. The initial prefix and round counts are constructed.
