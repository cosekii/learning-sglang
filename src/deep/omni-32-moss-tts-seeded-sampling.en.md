## Step 1 · Two requests have 66 sampling positions

> **In one line:** At `g=5`, A keeps text position 165 and audio positions 166 through 197 whether it runs alone or beside B.

### On the stage

- A **codebook** is one audio-choice table. A **channel** is the text choice or one of the 32 audio choices. A **sampling position** is the integer key coordinate for one channel's draw at the current generation step `g`.
- Run 1 places A at physical row 0 and leaves row 1 empty. Its 33 positions are `1 text + 32 audio = 33`. Run 2 places B at row 0 and A at row 1, producing `2 × 33 = 66` positions.
- The equality record keeps A's range unchanged in both runs: text 165 and audio 166 through 197. B has its own request state and key. The stage does not derive a position from the physical batch row.
- The footnote distinguishes MOSS-TTS's 33 channels from MOSS-TTS-Local's 13 channels in Ch. 29 Step 1. The constructed all-active state makes every choice eligible; it is not a claim about every Delay state.

### Formula

$$C=1+32=33,\qquad N_{\mathrm{batch}}=2C=66$$

$$p_{\mathrm{text}}(g)=gC=5\times33=165$$

$$p_{\mathrm{audio}}(g,k)=gC+k+1=165+k+1,\qquad k=0,\ldots,31$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $C$ | Text plus audio channels per request | 33 | MOSS-TTS's 32 codebooks and one text channel |
| $N_{\mathrm{batch}}$ | Positions for A and B together | 66 | Two constructed all-active requests |
| $g$ | Current `generation_steps` value | 5 | Constructed sampler state |
| $k$ | Zero-based audio codebook index | 0 through 31 | MOSS-TTS's 32 codebooks |
| $p$ | Sampling position supplied to the draw | 165 through 197 for A | Position rule from the runner |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| A alone | $1\times33$ | 33 positions |
| A beside B | $2\times33$ | 66 positions |
| A text | $5\times33$ | 165 |
| A first audio position | $165+0+1$ | 166 |
| A last audio position | $165+31+1$ | 197 |
| A's complete range | $197-165+1$ | 33 positions |

### Source background · not drawn

The eager runner uses each request's own `generation_steps`, not its list index, to compute these positions. It samples only eligible mask entries. The fixed-shape graph computes all 32 audio positions and then applies the Delay mask to the output cells. The chapter chooses an all-active state so it can count all 33 choices without teaching that mask. Local's frame-local transformer and its 12 codebooks are outside this chapter.

### Next

A position names a coordinate, but it does not name the request that owns the draw. Step 2 derives A's internal request seed from public `seed=7`.

Sources: `sglang_omni/models/moss_tts/model_runner.py:638-677,753-805`; `sglang_omni/models/moss_tts/sampler.py:182-250`; `sglang_omni/models/moss_tts/sglang_model.py:196-227`; Ch. 29 Step 1. Pinned to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.
