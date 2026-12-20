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
