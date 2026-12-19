## Step 1 · One patch holds 160 ms

> **In one line:** Four latent frames make one 160 ms patch, and ten Euler updates turn its noise into a new patch.

### On the stage

- This **new constructed example** follows `text → FireRedTTS3 Speaker → patches → sound`. A **sound-feature frame** is 40 ms of sound features. Four frames form one **patch**, a `4 × 64` grid of continuous values.
- The arithmetic card derives `1 ÷ 25 s = 40 ms`, `4 × 40 = 160 ms`, and `0.160 × 24,000 = 3,840 samples`. The 64 values in each frame come from the checkpoint configuration.
- Each box is one change from noise toward a patch. The first phase presents the noise and old-patch grid. The next ten phases fill one box at a time and change only the last four frames; earlier latents stay untouched. The final phase reveals the new patch.
- The bottom card fixes this chapter's two-patch example: `2 × 160 = 320 ms` and `2 × 3,840 = 7,680 samples`. The same two-patch total anchors the schedule and stop example in Steps 2, 5 and 6. Blue marks sound features and patches on desktop and phone.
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

The source calls each small update an **Euler update**. FireRedTTS3 uses continuous latents rather than an RVQ audio codebook. Its RedAE decoder turns latent frames into 24 kHz sound. This chapter begins at the patch schedule and does not expand the RedAE architecture, flow compilation, or solver performance.

### Next

Step 2 places text tokens, padding and control tokens on the exact `(2,1)` feed schedule that produces these patches.

Sources: `docs/cookbook/firered_tts3.md:1-14`; `sglang_omni/models/firered_tts3/hf_config.py:53-87`; `sglang_omni/models/firered_tts3/flow_batch.py:35-82`; `sglang_omni/models/firered_tts3/flow_execution.py:99-153`.

## Step 2 · Two text feeds, then one patch feed

> **In one line:** The tested `(2,1)` schedule feeds two text items and one patch-producing C per group, making two patches in seven feeds.

### On the stage

- `(2,1)` means two text feeds followed by one patch feed in each group. **C** is control token 0: it marks patch work while keeping a valid token on the engine's input track and is not a sampled audio token. **P** is text padding 151671 that fills unused text slots.
- The first card is the first feed, followed by decode 1–6. Blue cards are text feeds; orange C cards are patch-producing feeds. `total` is the cumulative patch count after each feed, not a position or timestamp.
- The completed groups are `G1 = [101,102,C] → patch 1` and `G2 = [103,P,C] → patch 2`. The last P belongs to the next group. The same seven cards and counts remain on phones in two rows.
- The closing question moves inside one C feed. The next step shows how ten changes make a patch.

### The numbers on the stage

| Engine transition | Feed | Patches afterward |
|---|---:|---:|
| First feed, called `post_prefill` in the test | 101 | 0 |
| decode 1 | 102 | 0 |
| decode 2 | C, token 0 | 1 |
| decode 3 | 103 | 1 |
| decode 4 | P, token 151671 | 1 |
| decode 5 | C, token 0 | 2 |
| decode 6 | P, token 151671 | 2 |

### Source background · not drawn

The implementation reads `text_latent_interleave_ratio` from the checkpoint. Other tests exercise `(2,3)` and `(3,3)`. The stage fixes the documented Speaker `(2,1)` case and does not claim every checkpoint uses it. The separate engine-budget formula is `ceil((2 + 1) ÷ 1 × 600) + 20 = 1,820`: three feed steps per patch, at most 600 patches, plus 20 slack tokens. It budgets feed steps, not audio tokens or output tokens, and is deliberately kept off the stage.

### Next

Step 3 opens one C feed and follows its noise, text hints and two change rows through ten updates.

Sources: `sglang_omni/models/firered_tts3/preprocessing.py:117-125`; `sglang_omni/models/firered_tts3/model_runner.py:421-473`; `sglang_omni/models/firered_tts3/request_builders.py:35-41`; `sglang_omni/models/firered_tts3/payload_types.py:24-28,225-249`; `tests/unit_test/firered_tts3/test_text_ar_state_machine.py:352-380`; `tests/unit_test/firered_tts3/test_request_builders.py:303-317`.

## Step 3 · Ten changes make one patch

> **In one line:** Each C feed blends two change amounts over ten updates, changing only the new four-frame tail.

### On the stage

- The **patch calculator** is the model part that changes noise. A **change amount** says how far one update moves the values. The inputs are the `4 × 64 = 256` noise values, old patches and text hints from this C feed.
- The blend mixes two rows. Row 1 uses the text hints; row 2 uses the same noise and old patches with the hints multiplied by zero. Blue marks those conditioned inputs.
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

The source calls the patch calculator DiT, the change amount velocity, and this blend classifier-free guidance. It builds eleven cosine time knots for ten updates and uses `dt` to apply the blended velocity. This slide isolates the blend and does not assign a teaching `dt` or reproduce a model trajectory. Public tests compare eager and graphed flow output shapes and values; no model was run for this chapter.

### Next

Step 4 sends the finished patch to the vocoder and folds the same patch back into the next backbone input.

Sources: `docs/cookbook/firered_tts3.md:1-14,25,259-267`; `sglang_omni/models/firered_tts3/flow_batch.py:35-82`; `sglang_omni/models/firered_tts3/flow_execution.py:99-153`; `tests/unit_test/firered_tts3/test_flow_graph.py:24-54,106-128`.

## Step 4 · One patch, two consumers

> **In one line:** The vocoder receives each patch immediately, and PatchEncoder folds that same patch into the next backbone input.

### On the stage

- The **vocoder** turns latent patches into sound. **PatchEncoder** folds one patch into one input for the text model whose hints conditioned Step 3. A feedback **embedding** is one input vector for that text model. This slide sets `stream=true`, so the vocoder receives each patch immediately.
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
- The schedule retains Step 2's seven feeds. Decode 5 produces the second patch. Decode 6 is the following patch feed: it evaluates the score and count after that patch exists, then returns C rather than P. Orange highlights the stopping patch and then the stop decision; blue remains the text feeds.
- The two checks are `0.0 ≥ 0.0` and `2 ≥ 2`. Both pass, so decode 6 returns C and finishes with `FINISH · stop matched C` and two patches. No third patch is generated. Phones keep the same checks and finish count in two lines.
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

The implementation records the stop as `FINISH_MATCHED_TOKEN(CONTROL_TOKEN_ID)`. The stop head uses a sigmoid probability. Threshold 0.0 makes the public test's score check pass for any finite probability; the stage's 0.0 is only a concrete substitution. A separate synchronous non-dual-stream optimization can skip the stop head below the minimum; it does not change the minimum or threshold and is outside this dual-stream slide.

### Next

Step 6 retracts the request around this feed, replays the retained inputs, and checks that resume and a pending stop generate no extra patch.

Sources: `docs/cookbook/firered_tts3.md:259-267`; `sglang_omni/models/firered_tts3/model_runner.py:432-473,495-532`; `tests/unit_test/firered_tts3/test_text_ar_state_machine.py:245-289,383-400`.

## Step 6 · Replay the feeds, not the patches

> **In one line:** Re-prefill reconstructs retained feeds and state, then either resumes P or returns C for a pending stop without making another patch.

### On the stage

- **Re-prefill** replays retained feeds to rebuild request state. A **pause** stops the request and clears temporary workspace while keeping both generated patches and where the noise generator stopped.
- Both cases pause after the second patch and before decode 6, but they use different stop configurations. **Case A** uses Step 2's no-stop-predicted schedule. **Case B** uses Step 5's stop-predicted test. The left panel shows uninterrupted decode with six retained feeds `101 → 102 → C → 103 → P → C`, two patches, next feed P, and each patch sent to the vocoder once. The right panel uses the same positions and values.
- The `now:` card replays text 101, 102, 103 and P, then replays both C feeds with the retained patch embeddings. It generates zero patches and restores saved hints and noise state. This pause has no interrupted feedback to requeue.
- **Case A** has no stop predicted and resumes the ordinary next feed P, matching uninterrupted decode. **Case B** has stop predicted: replay returns C and runs zero patch updates; the later decode finishes without another patch. The right card shows C, never P, in this case.
- Blue marks retained records and orange marks next results. The recap keeps both outcomes: case A resumes P, case B stops on C, and patches stay at `2 → 2`. Each patch goes to the vocoder once, and a pending stop adds zero. This closes the FireRed part without inventing a next chapter.

### Formula

$$p_{\mathrm{after}}=p_{\mathrm{before}}+\Delta p=2+0=2$$

$$f_A=P\qquad f_B=C\qquad N_{\mathrm{flow\ runs\ after\ stop}}=0$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $p_{\mathrm{before}},p_{\mathrm{after}}$ | Retained patch count before and after replay | 2, 2 | `latent_patches` and replay tests |
| $\Delta p$ | New patches generated by replay or pending stop | 0 | Re-prefill does not regenerate retained patches |
| $f_A$ | Ordinary next feed in case A | P | Step 2's schedule |
| $f_B$ | Returned token in the pending-stop case | C | `stop_pending` and `CONTROL_TOKEN_ID` |
| $N_{\mathrm{flow\ runs\ after\ stop}}$ | Flow calls after `stop_pending` | 0 | Deferred-stop ownership |

### The numbers on the stage

| State | Patches | Next result | New patches |
|---|---:|---|---:|
| Before retraction | 2 | P in the ordinary path | — |
| Replay text and both retained C feeds | 2 | Rebuild in retained order | 0 |
| Case A: resume | 2 | P | 0 |
| Case B: `stop_pending`, then later decode | 2 | C, then finish owned by decode | 0 |

### Source background · not drawn

The source calls the pause a retraction and records a stop found during replay in `stop_pending`. Replay also restores the hidden rows (saved text-model hints) that supplied earlier patch conditioning and permits at most one interrupted feedback patch in general. This particular two-patch pause has no interrupted feedback to requeue. Tests compare every pause with uninterrupted decode and repeat retraction after a deferred stop. Some runner-level tests force an Instruct variant; they establish the replay mechanism, not public Instruct HTTP dual-stream support. This chapter's public request remains Speaker-only with `stream=true`.

### Part closure

Step 1 derived the 160 ms patch. Steps 2–4 followed its schedule, construction and two consumers. Steps 5–6 proved the stopping patch exists before the stop decision and replay does not create it again.

Sources: `sglang_omni/models/firered_tts3/model_runner.py:180-270,591-650`; `sglang_omni/models/firered_tts3/embeddings.py:136-201`; `sglang_omni/models/firered_tts3/prefill.py:129-182,185-255`; `tests/unit_test/firered_tts3/test_retraction_reprefill.py:174-280,343-391`.
