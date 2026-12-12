## Step 1 · Sum all 147 state_dict names

> **In one line:** The 147-name Llama `state_dict` contains 1,498,482,688 values, or 2,858.12890625 MiB at two bytes per bf16 value.

### On the stage

- Two persistent glossary lines define `state_dict` as named number tables and recall norm as a scale vector and MLP as token-vector math with middle width 8,192. They remain in the terminal and reduced-motion states. A blue swatch and blue outlines mark entries already included in the account. The first entry is `model.embed_tokens.weight`, the token-ID lookup table. Its shape is `[128,256 × 2,048]`, giving 262,668,288 values and 501 MiB in bf16. Desktop shows that shape beside the name; phones place it in the row's second line.
- The next entry groups `model.layers.0–15`. These are 16 repeated model blocks, called decoder layers in the source, with nine stored tensors per layer. They contribute 144 names. The layer card derives 6,291,456 QKV values from `(2,048 + 512 + 512) × 2,048`, then adds O, MLP and two norms. O is the attention-output projection. The persistent glossary defines MLP's role and middle width. The 16 layers contain 973,144,064 values and 1,856.125 MiB.
- `model.norm.weight` adds the final 2,048 scale values. `lm_head.weight` turns a vector into vocabulary scores and has the same vocabulary-by-hidden shape as embedding. Phones abbreviate the layout but retain every shape, value count and MiB result.
- The final panel counts `1 + (16 × 9) + 1 + 1 = 147` entries, sums their values and converts them to bytes and MiB. Desktop also displays the four-addend value sum; phones keep all four addends in the ledger rows. The closing comparison uses the 12 MiB QKV account: `2,858.12890625 ÷ 12 ≈ 238.18×`. Desktop puts the division in the neutral closing panel. Phones put it in the ledger header and keep the full question, `Do all 147 names own separate storage?`, in the final action line. The dashed neutral panel is distinct from the blue counted-entry treatment.

### Formula and symbols

$$N_\ell=N_{QKV}+h^2+3hi+2h$$

$$N=2vh+16N_\ell+h,\qquad B=2N,\qquad M=\frac{B}{1{,}048{,}576}$$

| Symbol | What it means | From where |
|---|---|---|
| $v$ | Vocabulary rows, 128,256 | The printed model architecture |
| $h$ | Hidden features, 2,048 | The same architecture |
| $i$ | MLP intermediate features, 8,192 | The same architecture |
| $N_{QKV}$ | Q, K and V values in one layer, 6,291,456 | Ch. 41 Step 1 |
| $N_\ell$ | All stored values in one decoder layer | The layer card |
| $N$ | Values across all 147 names | The entry-sum panel |
| $B$ | Bytes across those entries, at two bytes per bf16 value | The bf16 account |
| $M$ | The entry sum in MiB | $B\div1{,}048{,}576$ |

### The numbers on the stage

- One layer: $N_\ell=6{,}291{,}456+2{,}048^2+3\times2{,}048\times8{,}192+2\times2{,}048=60{,}821{,}504$ values.
- Sixteen layers: $16\times60{,}821{,}504=973{,}144{,}064$ values, using 1,856.125 MiB.
- Embedding and `lm_head`: each uses $128{,}256\times2{,}048=262{,}668{,}288$ values and 501 MiB.
- Total values: $N=262{,}668{,}288+973{,}144{,}064+2{,}048+262{,}668{,}288=1{,}498{,}482{,}688$.
- Total bytes: $B=1{,}498{,}482{,}688\times2=2{,}996{,}965{,}376\ \text{B}$.
- MiB: $M=2{,}996{,}965{,}376\div1{,}048{,}576=2{,}858.12890625\ \text{MiB}$.
- QKV comparison: $2{,}858.12890625\div12=238.1774\ldots$, displayed as 238.18×.

### Implementation boundary

The source prints the architecture at `sglang/how-model-is-loaded/readme.md:21-47`, explains `state_dict` at lines 99–108, and sums `param.numel() × param.element_size()` at lines 113–123. Its printed 2858.13 uses a `1024 × 1024` divisor, so this chapter labels the result MiB rather than MB.

The loop sums each name. It does not test whether two names reference the same allocation, and it does not measure CUDA context, activations, KV cache, allocator reserves or temporary loading copies. Therefore 2,858.12890625 MiB is not presented as unique storage or total process VRAM. The chapter runs no model.

### Next

Step 2 checks the storage identity of `model.embed_tokens.weight` and `lm_head.weight`. It separates the 147-name sum from the distinct-parameter payload.
