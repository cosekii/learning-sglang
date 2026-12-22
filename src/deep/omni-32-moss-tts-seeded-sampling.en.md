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

## Step 2 · Public seed 7 becomes internal seed 1246815780

> **In one line:** Both runs derive A's internal seed from `"moss-tts:7"`; B never enters that derivation.

### On the stage

- **Public `seed`** is request input. **`sampling_seed`** is the internal integer attached to A's later draws. The request builder stores them in different fields.
- The derivation joins the model namespace and public value into `"moss-tts:7"`, hashes eight bytes with BLAKE2b, reads the digest least-significant byte first, and keeps the low 31 bits. Both run cards receive `1246815780`; B has no arrow into the input.
- The boundary row separates an omitted seed from invalid input. Omission draws a fresh value from `os.urandom(4)`, so there is no fixed internal seed to display. A negative, non-integer, or boolean seed raises `ValueError`. Zero is valid and does not mean omission.

### Formula

$$D=\operatorname{BLAKE2b}(\text{"moss-tts:7"},\mathrm{digest\_size}=8)=\texttt{24 e6 50 ca 31 f1 33 15}$$

$$I=\operatorname{int.from\_bytes}(D,\text{"little"})=\texttt{0x1533f131ca50e624}$$

$$s_A=I\mathbin{\&}\texttt{0x7fffffff}=\texttt{0x4a50e624}=1246815780$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $D$ | Eight-byte BLAKE2b digest | `24 e6 50 ca 31 f1 33 15` | `"moss-tts:7"` |
| $I$ | Digest interpreted as a little-endian integer | `0x1533f131ca50e624` | Byte-order rule |
| $s_A$ | A's internal `sampling_seed` | 1246815780 | Low-31-bit mask |
| `0x7fffffff` | $2^{31}-1$, the positive-int32 mask | 2147483647 | `SAMPLING_SEED_MASK` |

### The numbers on the stage

| Input or operation | Rule | Result |
|---|---|---:|
| Namespace plus public seed | `"moss-tts" + ":" + "7"` | `"moss-tts:7"` |
| Digest length | Eight bytes | 64 bits |
| Integer interpretation | Least-significant byte first | `0x1533f131ca50e624` |
| Mask | Keep the low 31 bits | `0x4a50e624` |
| Internal seed | Hexadecimal to decimal | 1246815780 |
| Omitted seed | Four fresh OS-random bytes, then the same mask | Fresh value, not shown |
| `seed=-1`, `7.0`, or `true` | Validation | `ValueError` |

### Source background · not drawn

`tts_params.seed` takes precedence; otherwise `params.seed` supplies the public integer. Validation runs before request construction. MOSS-TTS calls `derive_sampling_seed("moss-tts", public_seed)`, not the helper that masks a public seed directly. A public zero is valid because the validator rejects only negative integers. Distinct large public integers can collide after hashing and masking; uniqueness is not part of the guarantee.

### Next

Step 3 moves A from physical row 0 to row 1. The derived seed, generation step, positions and constructed scores must remain attached to A rather than its storage slot.

Sources: `sglang_omni/sampling/seed.py:15-34`; `sglang_omni/models/moss_tts/request_builders.py:58-70,120-121,429-439,480-484,886-916`; `tests/unit_test/moss_tts/test_pipeline.py:2125-2134`. Pinned to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 3 · The physical batch row is not the sampling key

> **In one line:** A moves from row 0 to row 1 beside B while its derived seed, logical positions and constructed score row stay fixed.

### On the stage

- A **physical batch row** is the tensor slot holding a request for one call. It is storage, not the logical sampling position from Step 1. The two panels are independent constructed runs, not a request moving inside one live batch.
- Run 1 stores A at row 0. Run 2 stores B at row 0 and A at row 1. B has internal seed 22 and its own state, outside A's key.
- A keeps `sampling_seed=1246815780`, `g=5`, positions 165 through 197 and constructed scores `[0,0]`. The final checklist compares each value on both sides. The only changed field is `A.physical_row: 0→1`.
- The score row is an explicit fixed input. This comparison does not assert that a real batched forward pass must produce identical logits.

### Formula

$$\mathrm{row}_A:0\longrightarrow1$$

$$K_A=(s_A,g,c,t),\qquad \mathrm{row}_A\notin K_A$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $\mathrm{row}_A$ | A's physical tensor slot | 0 alone, 1 beside B | Constructed run layouts |
| $s_A$ | A's internal request seed | 1246815780 | Step 2 |
| $g$ | A's logical generation step | 5 | Step 1 |
| $c$ | Channel within that generation step | Text or audio codebook | Step 1 |
| $t$ | Original vocabulary token ID | 12 or 13 next step | Compact candidate fixture |
| $K_A$ | Preview of A's sampling key | No physical-row field | Runner's seed and position rules |

### The numbers on the stage

| A field | Run 1 | Run 2 | Changed? |
|---|---:|---:|---|
| Physical row | 0 | 1 | Yes |
| Internal seed | 1246815780 | 1246815780 | No |
| Generation step | 5 | 5 | No |
| Text and audio positions | 165–197 | 165–197 | No |
| Constructed scores | `[0,0]` | `[0,0]` | No |
| B's internal seed | Absent | 22, outside A's key | Not an A input |

### Source background · not drawn

The runner gathers `sampling_seed` and `generation_steps` from each request object. Its position formulas use those request values, not the request's list index. The public sampler test changes the other row's seed and confirms that the observed row keeps its token. That is sampler-level neighbor independence, not a whole-model end-to-end test. Step 4 evaluates A's compact candidate choice explicitly.

### Next

Step 4 opens the key preview. A's seed and position 165 join original token IDs 12 and 13 in the seeded Gumbel calculation, producing a numeric winner in both runs.

Sources: `sglang_omni/models/moss_tts/request_builders.py:62-70`; `sglang_omni/models/moss_tts/model_runner.py:638-677,753-805`; `tests/unit_test/moss_tts/test_pipeline.py:2091-2122`. Pinned to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.
