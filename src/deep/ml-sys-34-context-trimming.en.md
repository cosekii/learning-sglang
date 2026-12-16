## Step 1 · Token calculations after a trim

**One sentence.** After one constructed trim, the next 32 rounds process 360,000 tokens, averaging 11,250 per round.

### On the stage

- The first lines define the terms before any cost formula. Each token has key and value vectors, together called KV. The cache saves K/V pairs from earlier computation. Prefill computes K/V for tokens without a valid cached pair.
- The constructed timeline starts with 24,000 tokens for a system prompt and tool guide, appends `3,000 × 120` tokens to fill the 384,000-token window, then drops 96,000 old tokens. A window is the prompt's token capacity.
- The trim leaves 288,000 tokens: 24,000 stay in place and 264,000 move. Re-prefill means computing KV again, not rereading a saved copy.
- The left panel covers the previous 32 append-only rounds before this trim, while the prompt still has room. The right panel covers the next 32 rounds after this trim. This is not an impossible 32-round continuation beyond an already full window.
- Both panels use the same bar length per token. Blue is 96,000 newly produced tokens. Orange is 264,000 retained tokens whose positions move.

### Formula and symbols

$$S=0.75W-P,\qquad T=Nn+S,\qquad \bar{T}=T/N,\qquad Q=\bar{T}/n$$

| Symbol | Meaning | Source |
|---|---|---|
| $W$ | Prompt window | 384,000 tokens in this constructed example |
| $P$ | Unmoved system-prompt and tool-guide prefix | 24,000 tokens in this constructed example |
| $N$ | Rounds in one cycle | 32 in this constructed example |
| $n$ | New tokens produced per round | 3,000 |
| $S$ | Retained tokens that move and need new KV | $0.75W-P=264{,}000$ |
| $T$ | Total tokens sent through prefill in the next cycle | $Nn+S$ |
| $\bar{T}$ | Average prefill tokens per round | $T/N$ |
| $Q$ | Average cost relative to the earlier append-only rounds | $\bar{T}/n$ |

### The numbers on the stage

$$S=384{,}000\times0.75-24{,}000=264{,}000$$
$$T=32\times3{,}000+264{,}000=360{,}000$$
$$\bar{T}=360{,}000/32=11{,}250,\qquad Q=11{,}250/3{,}000=3.75$$

The previous append-only cycle sends $32\times3{,}000=96{,}000$ tokens through prefill, or 3,000 per round. The comparison counts tokens only. It does not predict seconds or official harness behavior.

### Next

Step 2 shows why an ordinary append-only round needs prefill for only its 3,000 new tokens.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dots3-note/readme-en.md:129-139`. The exact prefix, percentages and cycle are constructed for this chapter.

## Step 2 · Append a tail, reuse the old KV

**One sentence.** Before trimming, each round keeps the old prompt KV and prefills only its 3,000-token suffix.

### On the stage

- The first lines repeat the definitions: KV means each token's key and value vectors, the cache saves K/V pairs, and prefill computes K/V for tokens without a valid cached pair.
- The constructed window holds 384,000 tokens. The initial 24,000 tokens are a system prompt and tool guide. Prefix reuse reads the old KV rather than computing it again.
- The blue bars are cached prompt KV and the narrow orange bars are the new 3,000-token tails. Every bar uses the same length per token.
- Round 1 starts from the nonzero prefix. Round 120 reaches the window, with 381,000 tokens already cached before the new tail.
- Both rounds prefill only 3,000 tokens, not the whole prompt.

### Formula and symbols

$$L_r=P+ra,\qquad W_r=a$$

| Symbol | Meaning | Source |
|---|---|---|
| $P$ | Initial prompt prefix already cached | 24,000 tokens in this constructed example |
| $a$ | New tokens appended per round | 3,000 |
| $r$ | Number of appended rounds | 1 and 120 on the stage |
| $L_r$ | Total prompt length after round $r$ | $P+ra$ |
| $W_r$ | New prefill work in round $r$ | The suffix without a valid cached pair, $a$ |

### The numbers on the stage

For the nonzero-prefix check, $P>0$ and $r=1$ give $L_1=24{,}000+3{,}000=27{,}000$, not merely the 3,000-token suffix. Nevertheless, $W_1=3{,}000$ because the 24,000-token prefix already has a valid cached pair for every token.

At round 120, $L_{120}=24{,}000+120\times3{,}000=384{,}000$. Before that round's suffix, the cache holds $L_{119}=381{,}000$ tokens. One more round would request $387{,}000$, beyond the window.

### Next

Step 3 drops old reasoning, keeps 75% of the full window and opens room for the next 32 rounds.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dots3-note/readme-en.md:135-139`; Learning SGLang Ch. 8 Steps 1–5 for prefix reuse. The initial prefix and round counts are constructed.

## Step 3 · Keep 75%, open 32 rounds

**One sentence.** The constructed trim drops 96,000 old tokens, retains 288,000 and leaves exactly 32 rounds of room.

### On the stage

- The window is the maximum number of tokens one prompt can hold. BEFORE and AFTER use the same length per token.
- BEFORE splits the full window into 24,000 unmoved tokens at p0, 96,000 `CUT_OLD` tokens at p24,000, and 264,000 `PREVIOUS_NEW` tokens at p120,000. These are the three regions `[24,000 | 96,000 | 264,000]`.
- The same orange `PREVIOUS_NEW` region moves from p120,000 in BEFORE to p24,000 in AFTER. A faint copy marks its old position for comparison. The 24,000 prefix tokens stay in place, and the 96,000 removed positions become `FREE` space at p288,000. `NEXT_NEW` names the future tokens that can use this space.
- The arithmetic derives both the retained count and the cycle length: 96,000 free tokens divided by 3,000 new tokens per round is 32 rounds.
- The 75% rule is a constructed exact example. It is not the official NL2repo rule, which retains recent messages and complete tool-call pairs rather than this fixed percentage.

### Formula and symbols

$$R=rW,\qquad F=W-R,\qquad N=F/a$$

| Symbol | Meaning | Source |
|---|---|---|
| $W$ | Prompt window | 384,000 tokens |
| $r$ | Retained fraction in this constructed trim | 0.75 |
| $R$ | Retained tokens | $rW=288{,}000$ |
| $F$ | Free slots after the trim | $W-R=96{,}000$ |
| $a$ | New tokens per round | 3,000 from Step 2 |
| $N$ | Rounds until the free space fills | $F/a=32$ |

### The numbers on the stage

$$R=384{,}000\times0.75=288{,}000$$
$$F=384{,}000-288{,}000=96{,}000$$
$$N=96{,}000/3{,}000=32$$

The dropped 96,000 tokens and the free 96,000 slots are the same capacity shown in two states, not two different memory budgets. The position labels give each region's starting point: `CUT_OLD` begins at p24,000, `PREVIOUS_NEW` at p120,000, the shifted suffix at p24,000 after the cut, and `FREE` at p288,000.

### Next

Step 4 follows concrete tokens around the removed middle block and shows which retained tokens change positions.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dots3-note/readme-en.md:131-139`. The official NL2repo configuration is described at lines 131–133; the exact 75% trim here is constructed.

## Step 4 · The tokens stay; their positions move

**One sentence.** Removing two middle tokens preserves every other token ID but moves the later tokens two places left.

### On the stage

- Position is a token's zero-based numbered place in the prompt. Each card contains a token ID; the `pN` label below the card gives its position. Card content and position are separate fields.
- `SYS` and `A` form the unmoved prefix. `old 1` and `old 2` are `CUT_OLD`. `tool` and `answer` form the shifted suffix.
- The top row keeps the original positions 0 through 5. In the bottom row, `old 1` and `old 2` disappear. The `tool` card moves from p4 to p2 in one phase. The `answer` card moves from p5 to p3 in the next phase. Their IDs do not change.
- Blue cards did not move, orange cards moved and grey cards were removed. The two dashed positions p4 and p5 are `FREE` for `NEXT_NEW`, matching Step 3's freed region.

### Formula and symbols

$$p'_i=p_i-c\ \text{for tokens after the cut},\qquad p'_i=p_i\ \text{for tokens before it}$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | One retained token after the cut | `tool` or `answer` |
| $p_i$ | Its original zero-based position | Top row |
| $c$ | Number of removed positions before it | Two in the small map |
| $p'_i$ | Its new position after the cards move left | Bottom row |

### The numbers on the stage

For `tool`, $p'_{\text{tool}}=4-2=2$. For `answer`, $p'_{\text{answer}}=5-2=3$. `SYS` and `A` stay at positions 0 and 1 because no removed token precedes them.

In the large constructed trim, the same rule moves the retained suffix by 96,000 positions. The six-card map uses a cut of two only so the movement is visible.

### Next

Step 5 checks why KV written for the old position cannot be reused unchanged for the same token at its new position.

Source: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dots3-note/readme-en.md:137-139`. The six token cards are constructed.

## Step 5 · A new position needs a new key

**One sentence.** A constructed 2D example shows why the cached p4 key gives the wrong score after `tool` moves to p2.

### On the stage

- RoPE turns query and key vectors by an angle chosen by token position. V carries content and is not rotated. The constructed example sets the pre-RoPE key projection to $k_{tool}=(1,0)$, with $\theta(p)=p\times45^\circ$.
- A separate query $q_0=(1,0)$ stays at p0. Its RoPE angle is 0°, so its rotated value is still $(1,0)$. This fixed query makes the two score checks comparable; it is not `tool`'s query rotating with the same position.
- The same key element first shows the cached p4 value, then moves to the p2 panel and changes value. The old p4 values remain visible for comparison. At p4, $K_{tool}(p4)=(-1,0)$ is stored with $V_{tool}$, and $q_0\cdot K(p4)=1\times(-1)+0\times0=-1$.
- At p2, the key becomes $K_{tool}(p2)=(0,1)$, and $q_0\cdot K(p2)=1\times0+0\times1=0$. Lowercase $k_{tool}$ is the projection before RoPE; uppercase $K_{tool}(p)$ is the rotated key stored in the cache.
- `SYS` at p0 and `A` at p1 did not move, so their cached keys remain valid. Reusing `tool`'s old pair would use the p4 key for a p2 request and change the score.

### Formula and symbols

$$\theta(p)=45^\circ p,\qquad K(p)=\begin{pmatrix}\cos\theta(p)&-\sin\theta(p)\\\sin\theta(p)&\cos\theta(p)\end{pmatrix}k,\qquad s(p)=q_0\cdot K(p)$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | Position of `tool`'s key | p4 before the cut and p2 after it |
| $k$ | Key projection for `tool` before RoPE | Constructed $(1,0)$ |
| $q_0$ | Separate query fixed at p0 | Constructed $(1,0)$; RoPE at p0 leaves it unchanged |
| $\theta(p)$ | Rotation angle for the key | Constructed $45^\circ$ per position |
| $K(p)$ | Rotated key cached for position $p$ | Rotation applied to $k$ |
| $s(p)$ | Dot-product score with the fixed query | $q_0\cdot K(p)$ |

### The numbers on the stage

At p4, $\theta(4)=180^\circ$, so $K(4)=(-1,0)$ and $s(4)=1\times(-1)+0\times0=-1$. At p2, $\theta(2)=90^\circ$, so $K(2)=(0,1)$ and $s(2)=1\times0+0\times1=0$.

RoPE changes K, not V. The whole cached K/V pair still cannot move unchanged to p2 because its K belongs to p4. Prefill computes a fresh pair at the new position. These vector values are a teaching construction, not model measurements.

### Next

Step 6 applies this rule to the large example and separates a pair's storage address from its token position.

Sources: `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/layers/rotary_embedding.py:206-254`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dots3-note/readme-en.md:137-139`.

## Step 6 · Reuse 24,000, recompute 264,000

**One sentence.** The final account reuses 24,000 unmoved prefix tokens, recomputes 264,000 shifted tokens and averages 11,250 prefill tokens per round.

### On the stage

- The retained bar splits 288,000 tokens into 24,000 unmoved prefix tokens and 264,000 shifted tokens. Blue means cache reuse; orange means prefill work.
- The next-cycle bar is explicitly `NEXT 32 ROUNDS · AFTER THIS TRIM`. It contains the same 264,000 shifted tokens plus 96,000 new tokens from the next 32 rounds. Both bars use the same length per token.
- The final calculations give 360,000 prefill tokens in the next cycle, 11,250 per round and 3.75 times the earlier append-only rounds.
- Storage address means where the bytes sit. Token position is the p used by RoPE. A p2 request that reads cache slot 17 containing `K_tool(p4) + V_tool` has a position mismatch.
- Moving that pair to constructed slot 99 does not change the key's p4 rotation. It is still wrong for p2. Only the shifted suffix needs new KV among retained tokens.

### Formula and symbols

$$R=U+S,\qquad T=S+Na,\qquad \bar{T}=T/N,\qquad Q=\bar{T}/a$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Retained tokens after the trim | 288,000 from Step 3 |
| $U$ | Unmoved prefix whose KV stays valid | 24,000 |
| $S$ | Shifted suffix that needs new KV | 264,000 |
| $N$ | Rounds in the next cycle | 32 |
| $a$ | New tokens per round | 3,000 |
| $T$ | Total prefill work in that cycle | $S+Na=360{,}000$ |
| $\bar{T}$ | Average prefill tokens per round | $T/N=11{,}250$ |
| $Q$ | Average cost relative to the earlier append-only rounds | $\bar{T}/a=3.75$ |

### The numbers on the stage

$$R=24{,}000+264{,}000=288{,}000$$
$$T=264{,}000+32\times3{,}000=360{,}000$$
$$\bar{T}=360{,}000/32=11{,}250,\qquad Q=11{,}250/3{,}000=3.75$$

The source article discusses re-prefilling the whole retained context. This constructed example deliberately reuses the unmoved 24,000-token prefix, so it computes only the shifted suffix and does not reproduce the article's approximate 12,200-token or 4.1× figures. Slots 17 and 99 are constructed storage addresses used only to show that relocation does not change RoPE position.

### Chapter close

Append-only rounds reuse old KV. A middle trim preserves token IDs but changes positions, so the shifted suffix needs new KV. A storage address is not a token position, so moving KV to another slot cannot repair that mismatch. Other KV storage layouts, looking-forward compaction and latency prediction are **not expanded in this deep dive**.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dots3-note/readme-en.md:137-141`; `sgl-project/sglang@21b0582d4bb0cc082854410533dbc7489b3c8b18`, `python/sglang/srt/layers/rotary_embedding.py:206-254`.
