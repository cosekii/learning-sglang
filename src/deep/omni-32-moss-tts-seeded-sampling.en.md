## Step 1 · Two requests have 66 sampling positions

> **In one line:** At `g=5`, A keeps text position 165 and audio positions 166 through 197 whether it runs alone or beside B.

### On the stage

- The caption sets the ownership problem: adding B must not make A use B's draw. MOSS-TTS has 32 audio-choice tables plus one text choice. A **sampling position** is one draw's input number at generation counter `g`; a **key** contains all inputs to that draw.
- Run 1 places A at physical row 0 and leaves row 1 empty. Its 33 positions are `1 text + 32 audio = 33`. Run 2 places B at row 0 and A at row 1, producing `2 × 33 = 66` positions.
- The equality record keeps A's range unchanged in both runs: text 165 and audio 166 through 197. The footnote defines **all-active** as every choice being allowed to draw and gives B its own key. The stage does not derive a position from the physical batch row.

### Formula

$$C=1+32=33,\qquad N_{\mathrm{batch}}=2C=66$$

$$p_{\mathrm{text}}(g)=gC=5\times33=165$$

$$p_{\mathrm{audio}}(g,k)=gC+k+1=165+k+1,\qquad k=0,\ldots,31$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $C$ | Text plus audio choices per request | 33 | MOSS-TTS's 32 audio-choice tables and one text choice |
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

- **Public `seed`** is request input, not a request identifier. **`sampling_seed`** is the internal integer attached to A's later draws. The request builder stores them in different fields. B keeps its own seed 22 and does not enter A's derivation.
- The stage calls BLAKE2b a fixed hash recipe and the digest its output bytes. The derivation joins the model namespace and public value into the ten-byte string `"moss-tts:7"`. BLAKE2b writes an eight-byte digest. The reader interprets it least-significant byte first and keeps the low 31 bits. The input, digest and result change from placeholders to their computed values in order. Both run cards receive `1246815780`; phone cards abbreviate `sampling_seed` as `s`.
- The boundary row separates an omitted seed from invalid input. Zero is valid and does not mean omission.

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

### Source background · not drawn

`tts_params.seed` takes precedence; otherwise `params.seed` supplies the public integer. Validation runs before request construction. An omitted seed draws a fresh value from `os.urandom(4)` and applies the same mask, so there is no fixed internal seed to display. `seed=-1`, `7.0`, or `true` raises `ValueError`. MOSS-TTS calls `derive_sampling_seed("moss-tts", public_seed)`, not the helper that masks a public seed directly. A public zero is valid because the validator rejects only negative integers. Distinct large public integers can collide after hashing and masking; uniqueness is not part of the guarantee.

### Next

Step 3 moves A from physical row 0 to row 1. The derived seed, generation step and positions must remain attached to A rather than its storage slot.

Sources: `sglang_omni/sampling/seed.py:15-34`; `sglang_omni/models/moss_tts/request_builders.py:58-70,120-121,429-439,480-484,886-916`; `tests/unit_test/moss_tts/test_pipeline.py:2125-2134`. Pinned to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 3 · The physical batch row is not the sampling key

> **In one line:** A moves from row 0 to row 1 beside B while its derived seed, generation step and logical positions stay fixed.

### On the stage

- A **physical batch row** is the tensor slot holding a request for one call. It is storage, not the logical sampling position from Step 1. The two panels are independent constructed runs, not a request moving inside one live batch.
- Run 1 stores A at row 0. Run 2 stores B at row 0 and A at row 1. B has internal seed 22 and its own state, outside A's key.
- One persistent A record changes `physical_row` from 0 to 1. A keeps `sampling_seed=1246815780`, `g=5` and positions 165 through 197. Phone cards abbreviate `sampling_seed` as `s` and positions as `p`; `g` remains `g`. The final checklist compares each value on both sides. The only changed field is `A.physical_row`.

### Formula

$$\mathrm{row}_A:0\longrightarrow1$$

$$K_A=(s_A,g,c,t),\qquad \mathrm{row}_A\notin K_A$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $\mathrm{row}_A$ | A's physical tensor slot | 0 alone, 1 beside B | Constructed run layouts |
| $s_A$ | A's internal request seed | 1246815780 | Step 2 |
| $g$ | A's logical generation step | 5 | Step 1 |
| $c$ | Channel within that generation step | Text or audio codebook | Step 1 |
| $t$ | Original vocabulary token ID | Next step, not drawn here | Compact candidate fixture |
| $K_A$ | Preview of A's sampling key | No physical-row field | Runner's seed and position rules |

### The numbers on the stage

| A field | Run 1 | Run 2 | Changed? |
|---|---:|---:|---|
| Physical row | 0 | 1 | Yes |
| Internal seed | 1246815780 | 1246815780 | No |
| Generation step | 5 | 5 | No |
| Text and audio positions | 165–197 | 165–197 | No |
| B's internal seed | Absent | 22, outside A's key | Not an A input |

### Source background · not drawn

The runner gathers `sampling_seed` and `generation_steps` from each request object. Its position formulas use those request values, not the request's list index. The public sampler test changes the other row's seed and confirms that the observed row keeps its token. That is sampler-level neighbor independence, not a whole-model end-to-end test. Step 4 introduces the two candidate scores and evaluates A's compact choice with original IDs 12 and 13.

### Next

Step 4 opens the key preview. A's seed and position 165 join original token IDs 12 and 13 in the seeded Gumbel calculation, producing a numeric winner in both runs.

Sources: `sglang_omni/models/moss_tts/request_builders.py:62-70`; `sglang_omni/models/moss_tts/model_runner.py:638-677,753-805`; `tests/unit_test/moss_tts/test_pipeline.py:2091-2122`. Pinned to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 4 · The seeded choice selects token 13 in both runs

> **In one line:** A's seed, position 165 and original candidate IDs produce the same numeric Gumbel-max choice before and after B's seed changes.

### On the stage

- An **original token ID** is the candidate's vocabulary ID. The compact input stores IDs 12 and 13 in local columns 0 and 1, but the hash uses 12 and 13 rather than those column numbers. Phone cards shorten local column to `col`. Both constructed post-filter scores are zero, and `G` is the nudge added to a score.
- The stage calls MurmurHash32 a fixed mixer. Its output is `h`; `u` scales `h` into the range 0 through 1, and `ln` is the log rule that shapes the nudge. Each lane computes `h`, then `u=h/4294967295`, then `G=-ln(-ln u)`. The source calls `G` seeded Gumbel noise and clamps the inner logarithm at its uint32 endpoints before applying the outer logarithm.
- ID 12 has adjusted score `0 + 0.051295944996`; ID 13 has `0 + 0.086752752713`. The larger value belongs to local column 1, which maps back to original token ID 13.
- Run 1 selects token 13. Run 2 initially gives B internal seed 22, then changes it to 999. A's seed, position, candidate IDs, scores, hashes and result stay unchanged.

### Formula

$$h_t=\operatorname{MurmurHash32}(s_A,p,t),\qquad u_t=\frac{h_t}{4294967295}$$

$$\ell_t=\operatorname{clamp}(\ln u_t,\,\ell_{\min},\ell_{\max})$$

$$\ell_{\min}=-1.7976931348623157\mathrm{e}308$$

$$\ell_{\max}=-2.3283064365386963\mathrm{e}{-10}$$

$$G_t=-\ln(-\ell_t),\qquad z_t=\mathrm{score}_t+G_t$$

$$j=\operatorname{argmax}(z_{12},z_{13})=1,\qquad \mathrm{token}=[12,13][j]=13$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $s_A$ | A's internal request seed | 1246815780 | Step 2 |
| $p$ | Text sampling position | 165 | Step 1, $5\times33$ |
| $t$ | Original candidate token ID | 12 or 13 | Public compact-candidate fixture |
| $h_t$ | uint32 Murmur hash | See the candidate table | $(s_A,p,t)$ |
| $u_t$ | Hash scaled into the unit interval | See the candidate table | $h_t/4294967295$ |
| $\ell_t$ | Clamped $\ln u_t$ | Endpoint-limited | Source clamp rule |
| $\ell_{\min}$ | Lower clamp | Formula above | Source clamp |
| $\ell_{\max}$ | Upper clamp | Formula above | Source clamp |
| $G_t$ | Seeded Gumbel noise | See the candidate table | $-\ln(-\ell_t)$ |
| $z_t$ | Adjusted score | See the candidate table | Constructed score 0 plus $G_t$ |
| $j$ | Winning local column | 1 | $\operatorname{argmax}$ |

### The numbers on the stage

| Candidate | $h_t$ | $u_t$ | $G_t=z_t$ | Result |
|---|---:|---:|---:|---|
| ID 12, local column 0 | 1661044230 | 0.386741997298 | 0.051295944996 | Smaller |
| ID 13, local column 1 | 1716934050 | 0.399754860066 | 0.086752752713 | Larger, selected |
| A alone | Same key | Same values | Same adjusted scores | Token 13 |
| A beside B, seed 22 → 999 | A's key unchanged | A's values unchanged | A's adjusted scores unchanged | Token 13 |

### Source background · not drawn

The text defaults are temperature 1.5, `top_p=1` and `top_k=50`. With two candidates, those filters remove neither. The stage starts from the resulting constructed scores `[0,0]`; it does not claim these are production logits or production control-token IDs. The kernel mixes the seed's low and high 32-bit words, position and original token ID before `fmix32`. A local standard-library implementation of those public operations produced every numeric value shown above; no GPU kernel ran.

The CUDA compact helper hashes original vocabulary IDs and maps the selected local column back to them. The public parity test compares compact candidates against a full-vocabulary row. A separate endpoint test covers `UINT32_MAX`, whose logarithm receives the upper cap shown here. Temperature at most zero or a fully masked probability row instead uses greedy `argmax`; those branches are outside this stochastic example.

This fixture always has two candidates, so no empty-set winner is defined here. In the tutorial's `numbers.ts` reduction, `candidate.adjusted > best.adjusted` keeps the earlier candidate on a tie. If both adjusted scores were equal, ID 12 would win that tutorial reduction. This is the local example's stable ordering, not a claim about CUDA, device or version tie-breaking.

### Next

Step 5 puts A's seed and generation step into a captured bucket-2 graph. A alone needs one zero pad row, while A beside B needs none. Replay and raw-row slicing preserve the selected token without turning the result into an end-to-end audio guarantee.

Sources: `sglang_omni/models/moss_tts/model_runner.py:855-965`; `sglang_omni/models/moss_tts/sampling_kernels.py:31-80,151-166`; `sglang_omni/models/moss_tts/sampler.py:207-220`; `sglang_omni/models/moss_tts/payload_types.py:25-36`; `tests/unit_test/moss_tts/test_pipeline.py:1992-2033`; `tests/unit_test/moss_tts/test_sampling_kernels.py:51-92`. Pinned to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.

## Step 5 · Bucket-2 replay preserves the choice, not an audio guarantee

> **In one line:** Replay pads A alone once, pads A beside B zero times, and returns token 13 in both sliced outputs.

### On the stage

- **Raw rows** are real request rows before graph padding. A **bucket** is the batch size the graph remembers. A **pad row** is a zero-filled unused slot, not a request. The constructed all-active state makes every text and audio choice eligible, so A's sampled text reaches the output row.
- The buffers and results change from placeholders to computed values. Run 1 copies seeds `[1246815780,0]` and generation steps `[5,0]` into static buffers, so `2−1=1` row is zero padding. Run 2 copies `[999,1246815780]` and `[5,5]`, so `2−2=0` rows are padding. Phone cards write these buffers as `s` and `g`. B's changed seed stays in B's slot.
- Each run copies current inputs, zeroes unused rows, calls `graph.replay()`, and slices only raw request rows. The captured sampler derives A's text position again as `5×33=165`. Run 1 returns `rows[:1]` with A's token 13. Run 2 returns `rows[:2]` with B then A, and A still has token 13. The sliced rows return to the MOSS-TTS runner; later Delay handling and waveform production are explicitly not drawn.
- The closing boundary separates two claims. The seeded choice repeats when its key and scores match. Whole-audio equality also needs identical prepared inputs and model scores; batch shape, device or kernels can change those values. There is no next-chapter question.

### Formula

$$\mathrm{pad}_{\mathrm{alone}}=2-1=1,\qquad \mathrm{pad}_{\mathrm{beside}}=2-2=0$$

$$\mathrm{seeds}_{\mathrm{alone}}=[1246815780,0],\qquad \mathrm{seeds}_{\mathrm{beside}}=[999,1246815780]$$

$$g_{\mathrm{alone}}=[5,0],\qquad g_{\mathrm{beside}}=[5,5]$$

$$p_A=5\times33=165,\qquad \mathrm{rows}_{\mathrm{alone}}=\mathrm{rows}[:1],\qquad \mathrm{rows}_{\mathrm{beside}}=\mathrm{rows}[:2]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $\mathrm{pad}$ | Zero-filled unused graph rows | 1 alone, 0 beside | Bucket 2 minus raw batch size |
| $\mathrm{seeds}$ | Static internal-seed buffer | Shown in physical order | Step 2 and Step 4 |
| $g$ | Static generation-step buffer | `[5,0]` or `[5,5]` | Constructed request state |
| $p_A$ | A's text position recomputed during replay | 165 | Step 1's rule |
| $\mathrm{rows}$ | Captured output before raw-row slicing | Bucket 2 rows | Graph output shape |

### The numbers on the stage

| Run | Static inputs | Replay and slice | A's result |
|---|---|---|---:|
| A alone | Seeds `[1246815780,0]`, steps `[5,0]`, one zero pad row | `rows[:1]` | Token 13 |
| B then A | Seeds `[999,1246815780]`, steps `[5,5]`, zero pad rows | `rows[:2]` | Token 13 |
| Scope | Same key and same post-filter scores | Same seeded operation | Same choice |
| E2E boundary | Prepared inputs or model scores may change | Later choices and waveform may change | No universal equality |

### Source background · not drawn

The complete static packet contains `control_logits`, `audio_logits`, `delay_state`, `seeds`, `generation_steps` and `audio_sample_output`. `delay_state` stores audio length, delay countdown and the audio-active flag. Only seed and step buffers receive expanded treatment on this slide because they carry the chapter's mechanism. The captured sampler recomputes positions from `generation_steps`; the runner does not upload a precomputed position vector.

Graph eligibility requires an available bucket, an all-audio batch and the checkpoint-default sampling parameters. Other profiles take the eager path. The public CUDA replay test compares fixed-shape eager output with replay at raw batch sizes 2, 1, 2 and checks zeroed padding. This chapter reads that test but does not run it. The CPU fallback uses a different mixed seed and `torch.multinomial`, and its own docstring says it is not bit-exact with the GPU sampler. Public replay parity does not establish identical forward logits, waveforms, hardware-independent output or latency.

Sources: `sglang_omni/models/moss_tts/sampling_cuda_graph.py:193-224,293-381`; `sglang_omni/models/moss_tts/model_runner.py:415-440,461-543,980-1006`; `sglang_omni/models/moss_tts/sampler.py:33-74,182-250`; `sglang_omni/models/moss_tts/sglang_model.py:718-721`; `tests/unit_test/moss_tts/test_sampling_cuda_graph.py:409-475`; `docs/cookbook/moss_tts.md:243-256`. Pinned to `sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00`.
