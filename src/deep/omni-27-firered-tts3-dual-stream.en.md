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

## Step 3 · Ten guided updates make one patch

> **In one line:** Each C feed blends two DiT velocities over ten Euler updates, changing only the new four-frame tail.

### On the stage

- **DiT** is the patch calculator. **Velocity** says how much an update moves the values. The inputs are the `4 × 64 = 256` noise values, retained latent history and backbone conditioning, shown as text hints, from this C feed.
- **Guidance** blends two rows. Row 1 uses the conditioning; row 2 uses the same noise and history with conditioning multiplied by zero. Blue marks those conditioned inputs.
- The blend uses Speaker `inference_cfg=1.2`, so `v = 2.2v_c − 1.2v_u`. The explicitly constructed example sets `v_c=3` and `v_u=1`, producing `v=5.4`. These are arithmetic inputs, not measured model activations.
- Phases 3–12 fill the same ten-update track introduced in Step 1. Orange marks the blended update and resulting patch. Only the last four frames change; the earlier latent history remains in place. The final chain retains inputs, two rows, blend, updates and the new `4 × 64` patch.
- Phones keep the same two rows, constructed blend and update counts in smaller cards. The closing question asks which consumers use the completed patch.

### Formula

$$v=(1+g)v_c-gv_u$$

$$v=2.2v_c-1.2v_u=2.2\times3-1.2\times1=5.4$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $g$ | Classifier-free guidance strength | 1.2 | Speaker `inference_cfg` |
| $v_c$ | Conditional velocity | 3 | Constructed arithmetic input |
| $v_u$ | Zero-conditioned velocity | 1 | Constructed arithmetic input |
| $v$ | Blended velocity used by the Euler update | 5.4 | `euler_flow_loop` formula |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| Noise grid | $4\times64$ values | 256 values |
| Guidance rows | One conditioned + one zero-conditioned | 2 DiT rows |
| Conditional weight | $1+1.2$ | 2.2 |
| Constructed blend | $2.2\times3-1.2\times1$ | 5.4 |
| Updates per C patch feed | Ten filled boxes | 10 updates |

### Source background · not drawn

The source builds eleven cosine time knots for ten updates and uses `dt` to apply the blended velocity. This slide isolates the blend and does not assign a teaching `dt` or reproduce a model trajectory. Public tests compare eager and graphed flow output shapes and values; no model was run for this chapter.

### Next

Step 4 sends the finished patch to the vocoder and folds the same patch back into the next backbone input.

Sources: `docs/cookbook/firered_tts3.md:1-14,214-223`; `sglang_omni/models/firered_tts3/flow_batch.py:35-82`; `sglang_omni/models/firered_tts3/flow_execution.py:99-153`; `tests/unit_test/firered_tts3/test_flow_graph.py:24-54,106-128`.

## Step 4 · One patch, two consumers

> **In one line:** The vocoder receives each patch immediately, and PatchEncoder folds that same patch into the next backbone input.

### On the stage

- The **vocoder** turns latent patches into sound. **PatchEncoder** folds one patch into one input for the backbone, the text model whose hints conditioned Step 3.
- The blue `4 × 64` patch forks in phase 1. Phase 2 emits one patch to the vocoder; phase 3 shows its 3,840-sample media equivalent from Step 1. This is one dual-stream message, not a chunk-size ramp.
- Phases 4 and 5 run the eight-layer PatchEncoder and queue one 2,048-wide feedback embedding. The arithmetic is `4 × 64 = 256` input values into one output vector. It does not mean 256 values become one number.
- Phase 6 shows the next C feed consuming the queued embedding instead of the control token's ordinary token embedding. Orange marks the vocoder and feedback outputs. The same patch now has both a sound consumer and a next-input consumer.
- Phones preserve both consumers, the one-patch stream count, the queue count and the next-C substitution. The closing question asks when this loop should stop.

### Formula

$$V=4\times64=256\ \mathrm{input\ values}$$

$$E=\operatorname{PatchEncoder}(V)\in\mathbb{R}^{2048}$$

$$N_p=0.160\times24{,}000=3{,}840\ \mathrm{samples}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $V$ | Values in one generated patch | 256 | `4 × 64` from Step 1 |
| $E$ | Folded feedback embedding for the next C feed | 2,048 values | Backbone hidden size |
| $N_p$ | Media samples corresponding to the patch | 3,840 | Step 1's 24 kHz conversion |

### The numbers on the stage

| Object | Before | After |
|---|---|---|
| `streamed_patches` | 0 | 1 patch sent to the vocoder |
| PatchEncoder input | $4\times64$ latent values | 256 values |
| PatchEncoder output | No queued embedding | One 2,048-value embedding |
| `pending_feedback_queue` | 0 | 1 embedding for the next C feed |
| Media equivalent | One 160 ms patch | 3,840 samples |

### Source background · not drawn

The public streaming test creates three patches and observes chunk sizes `[1,1,1]`, then no fourth message. Non-dual-stream requests use a separate 1/2/4-patch ramp. This chapter stays with dual stream and does not mix that ramp into its schedule.

### Next

Step 5 lets the stopping patch finish first, then uses the following patch feed to decide whether the loop ends.

Sources: `sglang_omni/models/firered_tts3/modules.py:229-278`; `sglang_omni/models/firered_tts3/flow_batch.py:140-155`; `sglang_omni/models/firered_tts3/embeddings.py:220-269`; `sglang_omni/models/firered_tts3/request_builders.py:227-275`; `tests/unit_test/firered_tts3/test_request_builders.py:348-369`.

## Step 5 · The next patch feed owns stop

> **In one line:** The stopping patch is retained before the following patch feed evaluates the score and minimum count.

### On the stage

- The **stop head** produces a score that can end the loop. **min_patches** is the number of patches required before stopping is allowed. This test uses threshold 0.0 and minimum two; the score 0.0 is a constructed input that makes the first comparison explicit.
- The schedule retains Step 2's seven feeds. Decode 5 produces the second patch. Decode 6 is the following patch feed: it evaluates the score and count after that patch exists. Orange highlights the stopping patch and then the stop decision; blue remains the text feeds.
- The two checks are `0.0 ≥ 0.0` and `2 ≥ 2`. Both pass, so decode 6 finishes with `FINISH_MATCHED_TOKEN` and two patches. No third patch is generated. Phones keep the same checks and finish count in two lines.
- The separate defaults card is not the test configuration. It shows threshold 0.5 and minimum six, so `6 × 160 = 960 ms`; the Speaker maximum is `600 × 160 ms = 96 s`.
- The closing question pauses before this decision feed and asks how re-prefill can resume without duplicating the stopping patch.

### Formula

$$\mathrm{stop}\iff s\ge\theta\ \land\ p\ge m$$

$$0.0\ge0.0\ \land\ 2\ge2\implies\mathrm{stop}$$

$$T_{\min}=6\times160=960\ \mathrm{ms}\qquad T_{\max}=600\times160\ \mathrm{ms}=96\ \mathrm{s}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $s$ | Stop-head score | 0.0 | Constructed score |
| $\theta$ | Threshold for this test | 0.0 | Public stop-order test |
| $p$ | Patches already generated | 2 | Decode 5 in the test |
| $m$ | Minimum patches for this test | 2 | Public stop-order test |
| $T_{\min},T_{\max}$ | Default minimum and Speaker maximum media spans | 960 ms, 96 s | Public defaults |

### The numbers on the stage

| Event | Patch count | Stop state |
|---|---:|---|
| Decode 1–4 | 0, 1, 1, 1 | Not finished |
| Decode 5 | 2 | Stopping patch exists; not finished yet |
| Decode 6 | 2 | `0.0 ≥ 0.0` and `2 ≥ 2`, so finish |
| Additional patch after the decision | 0 | No third patch |

### Source background · not drawn

The stop head uses a sigmoid probability. Threshold 0.0 makes the public test's score check pass for any finite probability; the stage's 0.0 is only a concrete substitution. A separate synchronous non-dual-stream optimization can skip the stop head below the minimum; it does not change the minimum or threshold and is outside this dual-stream slide.

### Next

Step 6 retracts the request around this feed, replays the retained inputs, and checks that resume and a pending stop generate no extra patch.

Sources: `docs/cookbook/firered_tts3.md:214-223`; `sglang_omni/models/firered_tts3/model_runner.py:432-473,495-532`; `tests/unit_test/firered_tts3/test_text_ar_state_machine.py:245-289,383-400`.
