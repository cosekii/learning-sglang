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

## Step 2 · Tie two names to one parameter

> **In one line:** Embedding and `lm_head` share one Parameter, so their 501 MiB matrix enters the distinct-parameter payload once, giving 2,357.12890625 MiB.

### On the stage

- Persistent lines recall that a `state_dict` contains named tables, define a Parameter as weights updated during training, and define tying as sharing one Parameter. Blue labels the two module paths. Orange labels the shared stored matrix and the deduplicated payload. Desktop uses neutral arrows to show the module references, not another storage object. Phones use the link text `2 names → 1 Parameter` instead of drawing arrows.
- The left panel carries over the module paths `model.embed_tokens.weight` and `lm_head.weight` from Step 1. Each name accounts for 501 MiB, so the two-name contribution is 1,002 MiB. The pinned `config.json`, the model's saved settings, then supplies `tie_word_embeddings = true`.
- `tie_weights()` is the helper that shares the table. It makes both module attributes reference one Parameter with 262,668,288 values and a 501 MiB bf16 payload. The next phase draws both module paths referencing that same object. The name remains on `lm_head`; weight tying does not remove the module or its vector-to-vocabulary-scores role.
- The account panel keeps the two questions separate. `state_dict()` still lists 147 names, while the distinct-parameter payload removes one repeated matrix. Both modules and their uses remain. The panel does not claim that default `state_dict()` values are the registered Parameter object.
- The payload panel subtracts one shared matrix and converts the remaining values to bytes and MiB. Two bars start at the same origin and use the same scale. The orange bar is one 501 MiB vocabulary matrix shorter than the blue 147-name bar. The final action marks the official BF16 count comparison as planned next.

### Formula and symbols

$$D=N-vh,\qquad B_D=2D,\qquad M_D=\frac{B_D}{1{,}048{,}576}=M-501$$

| Symbol | What it means | From where |
|---|---|---|
| $N$ | Values across all 147 names, 1,498,482,688 | Step 1 |
| $v$ | Vocabulary rows, 128,256 | Step 1's model architecture |
| $h$ | Hidden features, 2,048 | Step 1's model architecture |
| $D$ | Values in distinct Parameter objects | The shared-matrix subtraction |
| $B_D$ | Bytes in those distinct values at two bytes per bf16 value | The payload panel |
| $M_D$ | Distinct-parameter payload in MiB | $B_D\div1{,}048{,}576$ |
| $M$ | The 147-name sum, 2,858.12890625 MiB | Step 1 |

### The numbers on the stage

- Shared matrix: $vh=128{,}256\times2{,}048=262{,}668{,}288$ values, or 501 MiB in bf16.
- Distinct values: $D=1{,}498{,}482{,}688-262{,}668{,}288=1{,}235{,}814{,}400$.
- Distinct bytes: $B_D=1{,}235{,}814{,}400\times2=2{,}471{,}628{,}800\ \text{B}$.
- Distinct MiB: $M_D=2{,}471{,}628{,}800\div1{,}048{,}576=2{,}357.12890625\ \text{MiB}$.
- Difference from Step 1: $2{,}858.12890625-2{,}357.12890625=501\ \text{MiB}$.

### Implementation boundary

`configuration_llama.py:145-162,200-206` accepts `tie_word_embeddings`; Llama's class default is false, so this model's explicit true matters. The official Hugging Face tree API at revision `9213176726f574b556790deb65791e0c5aa438b6` identifies `config.json` as blob `3e3aaf51a035cb5092d9f6827a0dc074657ba88c`. The public ModelScope config has the same Git blob ID and sets `"tie_word_embeddings": true`.

`modeling_llama.py:1105-1127` constructs the input model and `lm_head`. Its getters map input embeddings to `model.embed_tokens` and output embeddings to `lm_head`. The source article loads through `AutoModelForCausalLM.from_pretrained(...)`. In `modeling_utils.py`, the default `_fast_init=True` appears at line 3247 and selects the `no_init_weights` context at line 3869, so the initialization-time tying branch is not the article's path. Lines 4033–4034 explicitly call `model.tie_weights()` after loading. `tie_weights()` checks the config at lines 1867–1877. With TorchScript off, lines 1984–1989 execute `output_embeddings.weight = input_embeddings.weight`. The two module attributes therefore reference the same Parameter object.

PyTorch 2.5's `state_dict()` retains a key for each registered module parameter. Its default values are detached tensors produced with `keep_vars=False`. The two entries share the Parameter's storage, but each value is a separate tensor object rather than the registered Parameter itself. The stage's arrows therefore connect module paths to the Parameter, not default dictionary values to a Python object identity claim.

The 2,357.12890625 MiB result is a deduplicated bf16 parameter payload. It does not measure the checkpoint file, temporary loading copies, allocator reserves, activations, KV cache, CUDA context or process VRAM. This step derives object identity from the pinned assignment; it runs no model.

### Next

Step 3 compares the derived 1,235,814,400 values with the official BF16 parameter count at the pinned model revision. It keeps the distinction between parameter payload and measured process VRAM.

## Step 3 · Check the official BF16 count

> **In one line:** The official model metadata reports 1,235,814,400 BF16 values, exactly matching the deduplicated account from Step 2.

### On the stage

- A persistent line defines metadata as facts reported with the model file. Orange marks distinct BF16 values in both accounts. The left card carries over Step 2's subtraction: 1,498,482,688 values across 147 names minus the 262,668,288-value shared matrix leaves 1,235,814,400 values, or 2,357.12890625 MiB. It also recalls that this is 501 MiB less than the 147-name sum. Phones keep the same inputs, result and magnitude comparison in a shorter layout.
- The right card reads the same saved model version. Desktop names `meta-llama/Llama-3.2-1B-Instruct`; phones shorten the saved-version identifier. Both views label the official BF16 value count, then show an all-values total of 1,235,814,400. The two counts are equal, so every value in this metadata total is BF16. The raw `safetensors` field names stay in the source note below.
- The comparison subtracts our distinct count from the official BF16 count and gets zero. Both views say that this is an aggregate value-count check only. It does not compare tensor names, shapes or numeric contents. The final chapter account preserves the causal chain: the 147-name sum, removal of one shared 501 MiB matrix, and equality between the distinct count and official BF16 count. Phones retain the same numerical subtraction and final equality in two lines.

### Formula and symbols

$$D=N-vh,\qquad \Delta=O_{\mathrm{BF16}}-D$$

| Symbol | What it means | From where |
|---|---|---|
| $N$ | Values across all 147 names, 1,498,482,688 | Step 1 |
| $v$ | Vocabulary rows, 128,256 | Step 1's model architecture |
| $h$ | Hidden features, 2,048 | Step 1's model architecture |
| $D$ | Deduplicated parameter values, 1,235,814,400 | Step 2's shared-matrix subtraction |
| $O_{\mathrm{BF16}}$ | BF16 values in the official model metadata | The official-metadata card |
| $\Delta$ | Official BF16 values minus our distinct values | The comparison panel |

### The numbers on the stage

- Our account: $D=1{,}498{,}482{,}688-128{,}256\times2{,}048=1{,}235{,}814{,}400$.
- Official metadata: $O_{\mathrm{BF16}}=1{,}235{,}814{,}400$, and the all-values total is also 1,235,814,400.
- Difference: $\Delta=1{,}235{,}814{,}400-1{,}235{,}814{,}400=0$.
- Byte account carried from Step 2: $1{,}235{,}814{,}400\times2\div1{,}048{,}576=2{,}357.12890625\ \text{MiB}$.

### Implementation boundary

The official Hugging Face model-metadata endpoint for saved version `9213176726f574b556790deb65791e0c5aa438b6` reports the raw fields `safetensors.parameters.BF16 = 1235814400` and `safetensors.total = 1235814400`. Here `safetensors` is the model's parameter-file format: `parameters.BF16` counts BF16 values, while `total` counts values across all listed numeric formats. This separate repository record cross-checks the architecture-and-tying derivation. It is not a second model run or an independent runtime measurement.

The zero difference supports the aggregate parameter-value count. It does not compare tensor names, shapes or numeric contents. It also does not measure the checkpoint file, temporary loading copies, allocator reserves, activations, KV cache, CUDA context or process VRAM, meaning the GPU memory a running model process occupies. No model or checkpoint ran for this step.

### Next

This closes the chapter's three-step account: sum the names, remove the repeated shared matrix, then check the distinct count against official metadata. Runtime memory remains a separate measurement question.
