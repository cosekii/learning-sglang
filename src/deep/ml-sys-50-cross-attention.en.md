## Step 1 · Self-attention cannot read the encoder

> **In one line:** Two decoder K/V pairs contain no encoder positions, so a second attention reader reads the three encoder states.

### On the stage

- This is a constructed translation example. `I`, `like` and `cats` label three source positions. The encoder has already turned them into three output states, written `E0`, `E1` and `E2`. An encoder is the part that reads the source sequence; a decoder is the part that writes the target sequence.
- The decoder prefix contains `<start>` and `我`. Its self-attention has exactly two K/V pairs, one per prefix position. Self-attention means that Q, K and V all come from the same sequence, as Learning SGLang Ch. 2 established. Here that sequence is the decoder prefix, so the encoder's three states are absent. The overlap counter is `shared encoder positions = 0`.
- The second-reader card then appears between the two panels. This second attention reader lets the decoder read all three encoder states. The final map distinguishes the two read sets: self-attention reads two decoder positions, while the second reader reads three encoder states. It does not derive encoder K/V pairs yet.
- Blue marks only the record being explained. The final and reduced-motion frames retain the three encoder states, two decoder K/V pairs, zero shared positions and the second reader's path. The phone keeps the same records in stacked panels.

### Formula and symbols

$$D=\{d_{start},d_{\text{我}}\},\qquad E=\{e_{I},e_{like},e_{cats}\}$$

$$|D|=2,\qquad |E|=3,\qquad D\cap E=\varnothing$$

| Symbol | What it means | From where |
|---|---|---|
| $D$ | Position identities in the decoder prefix | The `<start>` and `我` cards |
| $d_{start},d_{\text{我}}$ | The two decoder-position identities | The decoder prefix |
| $E$ | Position identities in the encoder input | The `I`, `like` and `cats` cards |
| $e_{I},e_{like},e_{cats}$ | The three encoder-position identities | The source sequence |
| $D\cap E$ | Position identities shared by the two sets; empty here | The overlap counter |
| $|\cdot|$ | Number of elements in a set | The counts 2 and 3 |

Both sets contain position identities, not vectors or K/V pairs. Their empty intersection is a teaching account of which positions enter this self-attention set. It does not measure vector equality or model quality.

### The numbers on the stage

| Record | Count | Consumer |
|---|---:|---|
| Encoder output states | 3 | The second attention reader |
| Decoder prefix K/V pairs | 2 | Decoder self-attention |
| Encoder positions shared with that self-attention set | 0 | Nobody until the second reader is added |
| Encoder states read by the second reader | 3 / 3 | The decoder's later computation |

These counts explain why another read path is needed. They are not timings or measurements from a trained translator.

### Source and scope

The separate encoder–decoder attention sub-layer comes from [Attention Is All You Need, §3.1 and §3.2.3](https://arxiv.org/html/1706.03762v5#S3.SS1). The basic Q/K/V outline also appears in `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `transformers/attention/cross_attention_en.md:26-42`. The words, counts and K/V records form a constructed example.

**Not expanded in this deep dive:** projection matrices, multiple heads, encoder–decoder models other than the original Transformer pattern, translation quality, complexity and measured performance. No tokenizer, model or GPU ran.

### Next

Step 2 names that reader cross-attention. It gives the current decoder state one query and derives three key/value pairs from the encoder states, with the exact vectors used by the rest of this constructed example.

## Step 2 · Q and K/V come from different sequences

> **In one line:** Cross-attention takes one Q from the current decoder state and three K/V pairs from the encoder states.

### On the stage

- The second reader from Step 1 is cross-attention. It reads another sequence: the decoder supplies the query, while the encoder supplies the keys and values.
- The left card starts with the current decoder state and produces `Q = [√2, 0]`. This is one query, not one query per encoder position.
- The three encoder cards then fill in order. `E0` supplies `K0 = [-1, 0]` and `V0 = [0, 2]`; `E1` supplies `K1 = [1, 0]` and `V1 = [2, 0]`; `E2` supplies `K2 = [0, 1]` and `V2 = [-2, 0]`.
- Blue marks only the source currently being read. The final and reduced-motion frames keep Q and all three K/V pairs, together with the source map. The phone title marks the example as constructed and uses one head; the phone keeps the same records in four stacked cards.

### Formula and symbols

$$q=W_Qd,\qquad k_j=W_Ke_j,\qquad v_j=W_Ve_j,\qquad j\in\{0,1,2\}$$

| Symbol | What it means | From where |
|---|---|---|
| $d$ | Current decoder state | The left card |
| $e_j$ | Encoder state at source position $j$ | Step 1's `E0`, `E1` and `E2` |
| $W_Q,W_K,W_V$ | Projection matrices that produce Q, K and V | The original Transformer attention layer |
| $q$ | The one query used by this constructed example | The decoder card |
| $k_j,v_j$ | Key and value for source position $j$ | The three encoder cards |
| $j$ | Source-position index | `I = 0`, `like = 1`, `cats = 2` |

The stage shows the vectors after projection. It does not show or train the projection matrices.

### The numbers on the stage

| Record | Vector | Producer | Consumer in Step 3 |
|---|---|---|---|
| Q | $[\sqrt2,0]$ | Current decoder state | Three query–key dot products |
| K0, V0 | $[-1,0]$, $[0,2]$ | `E0`, the `I` state | First score and first value contribution |
| K1, V1 | $[1,0]$, $[2,0]$ | `E1`, the `like` state | Second score and second value contribution |
| K2, V2 | $[0,1]$, $[-2,0]$ | `E2`, the `cats` state | Third score and third value contribution |

These are constructed one-head vectors. They are not tokenizer output or measurements from T5.

### Source and scope

[Attention Is All You Need, §3.2.3](https://arxiv.org/html/1706.03762v5#S3.SS2.SSS3) assigns queries to the previous decoder layer and memory keys and values to the encoder output. `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `transformers/attention/cross_attention_en.md:26-42`, states the same Q/K/V source split.

**Not expanded in this deep dive:** projection-matrix training, multiple heads, relative position bias, model quality and measured performance. No model or GPU ran.

### Next

Step 3 keeps this Q and these three keys. It computes three scaled scores and turns them into three softmax weights.

## Step 3 · Scaled scores become softmax weights

> **In one line:** Divide each query–key dot product by √2, then use softmax to make three weights that sum to 1.

### On the stage

- The top card keeps `Q = [√2, 0]` from Step 2. Each key also contains two numbers, so `d_k = 2` and every dot product is divided by `√2`.
- The three source rows compute in order: `score0 = -1`, `score1 = 1` and `score2 = 0`. Each row shows the complete substitution into `Q · Kj ÷ √2`; it does not hide the dot product behind a result card.
- Each source heading then ties its score to its softmax numerator: `e^-1 = 0.3679`, `e^1 = 2.7183` and `e^0 = 1.0000`. These substitutions stay beside the K vectors through the final and reduced-motion frames.
- The denominator card shows `0.3679 + 2.7183 + 1.0000 = 4.0862`. The three rows divide their own numerator by this denominator, producing `w0 = 0.0900`, `w1 = 0.6652` and `w2 = 0.2447`.
- Blue marks only the current calculation. The final and reduced-motion frames keep all three score and weight formulas. They also identify `like` as having the largest score and a weight of about two-thirds. The phone keeps the same records in a compact stack.
- The unrounded weights sum to 1. The four-decimal weights shown on the stage sum to `0.9999`; the final frame states both sums instead of calling the rounded display exact.

### Formula and symbols

$$s_j=\frac{q\cdot k_j}{\sqrt{d_k}},\qquad d_k=2$$

$$Z=\sum_{m=0}^{2}e^{s_m},\qquad w_j=\frac{e^{s_j}}{Z}$$

| Symbol | What it means | From where |
|---|---|---|
| $q$ | The decoder query $[\sqrt2,0]$ | Step 2 |
| $k_j$ | Encoder key at source position $j$ | Step 2 |
| $j$ | Source-position index: 0, 1 or 2 | `I`, `like`, `cats` |
| $d_k$ | Number of entries in each key; 2 here | The two-entry key vectors |
| $s_j$ | Scaled score for source position $j$ | This step's query–key calculation |
| $e^{s_j}$ | Positive softmax numerator for position $j$ | The source row's `e^score = value` substitution |
| $Z$ | Sum of all three softmax numerators | The denominator card |
| $m$ | Index used to add all three numerators | Source positions 0, 1 and 2 |
| $w_j$ | Fraction of total weight assigned to position $j$ | This step's division by $Z$ |

Learning SGLang Ch. 2 Step 4 introduced a dot product as entry-by-entry multiplication followed by addition. Ch. 2 Step 5 introduced softmax as a way to make positive weights that sum to 1. This step applies both to the three encoder keys.

The division compensates for longer key vectors producing larger dot products. Without it, one large score can push almost all the weight onto one source. Here `d_k = 2`, so each dot product is divided by `√2` before softmax.

### The numbers on the stage

| Source | Scaled-score substitution | Softmax numerator | Weight |
|---|---|---:|---:|
| `I`, $j=0$ | $s_0=(\sqrt2\times(-1)+0\times0)/\sqrt2=-1$ | $e^{-1}\approx0.3679$ | $w_0\approx0.3679/4.0862=0.0900$ |
| `like`, $j=1$ | $s_1=(\sqrt2\times1+0\times0)/\sqrt2=1$ | $e^1\approx2.7183$ | $w_1\approx2.7183/4.0862=0.6652$ |
| `cats`, $j=2$ | $s_2=(\sqrt2\times0+0\times1)/\sqrt2=0$ | $e^0=1.0000$ | $w_2\approx1.0000/4.0862=0.2447$ |

The exact denominator is $e^{-1}+e^1+e^0\approx4.0861612696$, displayed as `4.0862`. The component calculates the weights before rounding them for display. Independently rounding the three weights gives $0.0900+0.6652+0.2447=0.9999$, while their unrounded sum is exactly 1. The largest weight, `0.6652`, is close to $2/3$.

### Source and scope

[Attention Is All You Need, §3.2.1](https://arxiv.org/html/1706.03762v5#S3.SS2.SSS1) defines scaled dot-product attention as $\operatorname{softmax}(QK^T/\sqrt{d_k})V$. `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `transformers/attention/cross_attention_en.md:26-42`, gives the same formula. This step covers only the scores and weights; Step 4 multiplies them by V.

**Not expanded in this deep dive:** multiple heads, projection training, numerically stable softmax implementations, translation quality and measured performance. The vectors are constructed; no model or GPU ran.

### Next

Step 4 keeps these three weights and the three values from Step 2. It multiplies each value by its weight and adds the contributions.

## Step 4 · Weighted values become one decoder input

> **In one line:** Multiply each encoder value by its softmax weight, then add the three contributions for the decoder.

### On the stage

- Each source row keeps its value from Step 2 and its weight from Step 3. The weights now have eight decimal places so the displayed multiplications can be checked. The component still calculates with the unrounded weights.
- The rows compute in order: `C0 ≈ [0, 0.1801]`, `C1 ≈ [1.3305, 0]` and `C2 ≈ [-0.4895, 0]`. Each row shows the complete weight × value substitution.
- The output card adds matching vector entries. Its first entry is `0 + 1.3305 + (-0.4895) = 0.8410`; its second is `0.1801 + 0 + 0 = 0.1801`.
- The resulting `out = [0.8410, 0.1801]` goes to the decoder's later computation. This is one cross-attention output vector, not a selected word or a translation-quality claim.
- Blue marks only the current input or calculation. The final and reduced-motion frames retain all three values, weights, contributions, output formulas and the decoder consumer. The phone keeps the same records in three compact rows.

### Formula and symbols

$$c_j=w_jv_j,\qquad out=\sum_{j=0}^{2}c_j$$

| Symbol | What it means | From where |
|---|---|---|
| $j$ | Source-position index: 0, 1 or 2 | `I`, `like`, `cats` |
| $w_j$ | Softmax weight for source position $j$ | Step 3 |
| $v_j$ | Two-entry encoder value for source position $j$ | Step 2 |
| $c_j$ | Two-entry contribution $w_jv_j$ | This step's source rows |
| $out$ | Cross-attention output passed to the decoder's later computation | The sum of the three $c_j$ vectors |

In this constructed example, each $w_j$ is a scalar and each $v_j$ is a two-entry vector. Each $c_j$ has the same shape as $v_j$, and $out$ has that same two-entry shape.

### The numbers on the stage

| Source | Contribution substitution | Contribution shown |
|---|---|---:|
| `I`, $j=0$ | $c_0=0.09003057\times[0,2]$ | $[0,0.1801]$ |
| `like`, $j=1$ | $c_1=0.66524096\times[2,0]$ | $[1.3305,0]$ |
| `cats`, $j=2$ | $c_2=0.24472847\times[-2,0]$ | $[-0.4895,0]$ |

Adding the displayed contributions entry by entry gives:

$$out[0]=0+1.3305+(-0.4895)=0.8410$$

$$out[1]=0.1801+0+0=0.1801$$

The eight-decimal weights are displays of the same Step 3 weights, not a second set of weights.

### Derived · not drawn

The unrounded component calculation gives $out\approx[0.8410249694,0.1800611463]$, displayed on the stage as `[0.8410, 0.1801]`.

### Source and scope

[Attention Is All You Need, §3.2](https://arxiv.org/html/1706.03762v5#S3.SS2) defines attention output as a weighted sum of values, and §3.2.1 writes the complete $\operatorname{softmax}(QK^T/\sqrt{d_k})V$ formula. `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `transformers/attention/cross_attention_en.md:26-42`, gives the same formula and describes combining encoder values for the decoder.

**Not expanded in this deep dive:** the decoder's output projection, residual connection, later layers, multiple heads, token selection, translation quality and measured performance. The vectors are constructed; no model or GPU ran.

### Next

Step 5 starts another decoder query while the encoder states stay fixed. It compares reusing the cross-attention K/V pairs with appending a new decoder self-attention K/V pair.

## Step 5 · Cross K/V are reused while self K/V grow

> **In one line:** With `use_cache=True` and an unchanged encoder, the next query reuses cross-attention K/V while decoder self-attention appends one pair.

### On the stage

- T5 is an encoder–decoder model. The panels start with two decoder self-attention K/V pairs and three encoder cross-attention K/V pairs. `use_cache=True` saves them for the next decoder call.
- This T5 layer runs self-attention first. It appends one pair for the constructed token `喜欢`, so the self-attention count becomes `2 → 3`.
- Cross-attention then receives `Q′ = [0, √2]`. The encoder has not changed, and its length matches the saved length. Cross-attention reads the saved pairs: `3 → 3`, with `0` new encoder K/V computations.
- Step 3 used the original Transformer's `√d_k` divisor. T5 does not divide its query–key dot products by `√2`, so the raw scores are `0, 0, √2`. Softmax turns them into `0.1636, 0.1636, 0.6728`. The same K/V records stayed fixed; the new query changed the weights.
- Blue marks only the current cache event. The final and reduced-motion frames retain the self-first append, both queries, all three encoder pairs, the matching-length guard, zero new computations, the raw scores, new weights and both final counts. The phone keeps the same records in two compact panels.

### Formula and symbols

$$K'^{cross}=K^{cross},\qquad V'^{cross}=V^{cross}$$

$$K'^{self}=\operatorname{concat}(K^{self},k_{new}),\qquad V'^{self}=\operatorname{concat}(V^{self},v_{new})$$

$$q'=[0,\sqrt2],\qquad s'=(0,0,\sqrt2),\qquad w'\approx(0.1636,0.1636,0.6728)$$

| Symbol | What it means | From where |
|---|---|---|
| $K^{cross},V^{cross}$ | Three encoder key/value pairs saved by cross-attention | Step 2 |
| $K'^{cross},V'^{cross}$ | The same three pairs read by the next query | This step's reuse card |
| $K^{self},V^{self}$ | Two decoder self-attention key/value pairs for `<start>` and `我` | Step 1 |
| $k_{new},v_{new}$ | One self-attention key/value pair for `喜欢` | This step's append card |
| $K'^{self},V'^{self}$ | Three decoder pairs after concatenation | This step's `2 → 3` count |
| $\operatorname{concat}$ | Append the new pair after the saved pairs | T5's `torch.cat` path |
| $q'$ | The next decoder query | This step's query card |
| $s'$ | Three raw, unscaled scores from $q'$ and the same keys | This step's score card |
| $w'$ | Three softmax weights from $s'$ | This step's weight card |

The cross-attention equality is conditional on an unchanged encoder and a matching encoder length. T5 recomputes cross-attention K/V when the supplied encoder length differs; that branch is not this example.

### The numbers on the stage

| Record | Before the next query | After the next query | Consumer |
|---|---:|---:|---|
| Cross-attention K/V pairs | 3 | 3 | The next decoder query |
| New encoder K/V computations in this reuse path | — | 0 | Nobody; the saved pairs are read instead |
| Decoder self-attention K/V pairs | 2 | 3 | Later decoder self-attention |
| Second-query raw scores | — | `0, 0, √2` | Softmax |
| Second-query weights | — | `0.1636, 0.1636, 0.6728` | The second query's value mix |

The unrounded second weights sum to 1. These are constructed one-head values, not measurements from T5.

### Source and scope

The pinned `huggingface/transformers@53fad641cfdb5105e2470bcf3ef17ea8e25cc300` implementation supports this exact path in `src/transformers/models/t5/modeling_t5.py`:

- Lines 485–509 concatenate past and new K/V for self-attention, but reuse `past_key_value` for cross-attention when its length matches the encoder states.
- Lines 513–526 multiply the query by the keys without a `√d_k` divisor; lines 553–556 apply softmax to those raw scores. This is why Step 5 does not reuse Step 3's `0, 0, 1` scores.
- Line 568 returns present K/V when `self.is_decoder and use_cache` is true.
- Lines 673–683 split the saved tuple into self-attention and cross-attention parts; line 741 joins the present parts again.

**Not expanded in this deep dive:** multiple decoder layers, multiple heads, changed encoder inputs, prefix tuning, cache eviction, complexity, translation quality and measured performance. No model or GPU ran.

### Next

This answers the chapter's cache question and closes its five-step chain. The current roster has no next chapter for a closing question, so Ch.50 stays `ready:false` rather than inventing a handoff.
