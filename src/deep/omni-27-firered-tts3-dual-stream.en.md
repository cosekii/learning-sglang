## Step 1 · One patch holds 160 ms

> **In one line:** Four latent frames make one 160 ms patch, and ten Euler updates turn its noise into a new patch.

### On the stage

- This **new constructed example** follows `text → FireRedTTS3 Speaker → patches → sound`. A **latent frame** is 40 ms of sound features. Four frames form one **patch**, a `4 × 64` grid of continuous values.
- The arithmetic card derives `1 ÷ 25 s = 40 ms`, `4 × 40 = 160 ms`, and `0.160 × 24,000 = 3,840 samples`. The 64 values in each frame come from the checkpoint configuration.
- An **Euler update** is one small change from noise toward a patch. The first phase presents the noise and history grid. Phases 1–10 fill one update box at a time and change only the last four frames; earlier latents stay as history. The final phase reveals the new patch.
- The bottom card fixes this chapter's two-patch example: `2 × 160 = 320 ms` and `2 × 3,840 = 7,680 samples`. The `no duplicate` label states the requirement that Steps 5 and 6 test. Blue marks sound features and patches on desktop and phone.
- The closing question points to the next schedule: two text feeds and one patch feed. The stage does not claim that ten updates take 160 ms; those are separate operation-count and media-duration quantities.

### Formula

$$T_f=\frac{1}{25}\ \mathrm{s}=40\ \mathrm{ms}$$

$$T_p=4T_f=160\ \mathrm{ms}$$

$$N_p=24{,}000T_p=3{,}840\ \mathrm{samples}$$

$$N_2=2N_p=7{,}680\ \mathrm{samples}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $T_f$ | Duration of one latent frame | 40 ms | 25 latent frames per second |
| $T_p$ | Duration of one four-frame patch | 160 ms | `patch_size=4` |
| $N_p$ | 24 kHz samples corresponding to one patch | 3,840 | `audio_sample_rate=24000` |
| $N_2$ | Samples in the chapter's two-patch example | 7,680 | Two patches |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| Latent frame | $1\div25$ seconds | 40 ms |
| Patch | $4\times40$ ms, with $4\times64$ values | 160 ms, 256 values |
| Updates per new patch | Ten filled boxes | 10 Euler updates |
| One patch at 24 kHz | $0.160\times24{,}000$ samples | 3,840 samples |
| Chapter example | $2\times160$ ms; $2\times3,840$ samples | 320 ms; 7,680 samples |

### Source background · not drawn

FireRedTTS3 uses continuous latents rather than an RVQ audio codebook. Its RedAE decoder turns latent frames into 24 kHz sound. This chapter begins at the patch schedule and does not expand the RedAE architecture, flow compilation, or solver performance.

### Next

Step 2 places text tokens, padding and control tokens on the exact `(2,1)` feed schedule that produces these patches.

Sources: `docs/cookbook/firered_tts3.md:1-14`; `sglang_omni/models/firered_tts3/hf_config.py:53-87`; `sglang_omni/models/firered_tts3/flow_batch.py:35-82`; `sglang_omni/models/firered_tts3/flow_execution.py:99-153`.

## Step 2 · Two text feeds, then one patch feed

> **In one line:** The tested `(2,1)` schedule feeds two text items and one patch-producing C per group, making two patches in seven feeds.

### On the stage

- `(2,1)` means two text feeds followed by one patch feed in each group. **C** is control token 0: it keeps an in-vocabulary token on the SGLang engine rail and is not a sampled audio token. **P** is text padding 151671.
- The cards reveal the exact public sequence from `post_prefill` through decode 6. Blue cards are text feeds; orange C cards are patch-producing feeds. `p` is the number of generated patches after each feed, not a position or a timestamp.
- The completed groups are `G1 = [101,102,C] → patch 1` and `G2 = [103,P,C] → patch 2`. The last P belongs to the next group. The same seven cards and counts remain on phones in two rows.
- The budget card appears after the schedule: three engine feeds per patch, at most 600 patches, plus 20 slack tokens gives 1,820. This is an engine-step budget, not 1,820 audio tokens or output tokens.
- The closing question moves inside one C feed. The next step shows the ten updates introduced in Step 1.

### Formula

$$B=\left\lceil\frac{T+A}{A}\times M\right\rceil+20$$

$$B=\left\lceil\frac{2+1}{1}\times600\right\rceil+20=1{,}820$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $T$ | Text feeds in one group | 2 | Speaker `(2,1)` example |
| $A$ | Patch feeds in one group | 1 | Speaker `(2,1)` example |
| $M$ | Maximum patches | 600 | Speaker request default |
| $B$ | Engine decode-step budget | 1,820 | `engine_token_budget` |

### The numbers on the stage

| Engine transition | Feed | Patches afterward |
|---|---:|---:|
| `post_prefill` | 101 | 0 |
| decode 1 | 102 | 0 |
| decode 2 | C, token 0 | 1 |
| decode 3 | 103 | 1 |
| decode 4 | P, token 151671 | 1 |
| decode 5 | C, token 0 | 2 |
| decode 6 | P, token 151671 | 2 |
| Budget | $(2+1)\div1\times600+20$ | 1,820 |

### Source background · not drawn

The implementation reads `text_latent_interleave_ratio` from the checkpoint. Other tests exercise `(2,3)` and `(3,3)`. The stage fixes the documented Speaker `(2,1)` case and does not claim every checkpoint uses it.

### Next

Step 3 opens one C feed and follows its noise, conditioning and two guidance rows through ten Euler updates.

Sources: `sglang_omni/models/firered_tts3/preprocessing.py:117-125`; `sglang_omni/models/firered_tts3/model_runner.py:421-473`; `sglang_omni/models/firered_tts3/request_builders.py:35-41`; `sglang_omni/models/firered_tts3/payload_types.py:24-28,225-249`; `tests/unit_test/firered_tts3/test_text_ar_state_machine.py:352-380`; `tests/unit_test/firered_tts3/test_request_builders.py:303-317`.
