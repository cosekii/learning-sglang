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
