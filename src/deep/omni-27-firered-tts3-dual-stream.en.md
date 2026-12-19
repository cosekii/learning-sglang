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
