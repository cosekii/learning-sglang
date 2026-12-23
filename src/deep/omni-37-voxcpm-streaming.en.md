## Step 1 · The smaller patch limit wins

> **In one line:** The request and the text-relative rule each give a limit, and generation uses the smaller one.

### On the stage

- The opening comparison shows what the text-relative cap rejects: at $T=682$, a request for 5,000 patches is capped to 4,102, so 898 patches are not generated in this example. This is a patch-count comparison only.
- An **acoustic patch** is the bundle of numbers one model step writes; the sound decoder later turns those numbers into sound. It is not a text token, one PCM sample or a fixed number of milliseconds.
- $T$ counts tokenizer tokens in the **target text only**. The request has a `max_new_tokens` limit, defaulting to 4,096 patches. The text-relative limit is $6T+10$.
- Each card uses one public example and changes in three states: first $T$ and the request, then the computed $6T+10$ bound, then the selected cap. A blue border and its labelled swatch appear only while that row is being evaluated; both leave after the last cap. The default request stays at 4,096 for both $T=681$ and $T=682$; an explicit 5,000 allows the 4,102 relative bound at $T=682$.
- The final frame retains all four complete rows and the same `min` rule, then asks which model versions decode these patches into sound.

### Formula

$$C=\min(R,6T+10)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $T$ | Tokenizer tokens in the target text | 681 or 682 | Direct public example input |
| $R$ | Requested `max_new_tokens` | Default 4,096, explicit 5,000 or 512 | Public request fixture |
| $6T+10$ | Text-relative patch bound | 4,096 or 4,102 | `MAX_AUDIO_TEXT_RATIO` and `MAX_AUDIO_TEXT_SLACK` |
| $C$ | Effective acoustic-patch cap | 4,096, 4,096, 4,102, 512 | Smaller of the two limits |

### The numbers on the stage

| $T$ | Request $R$ | Relative bound $6T+10$ | Selected cap $C$ |
|---:|---:|---:|---:|
| 681 | Default 4,096 | $6\times681+10=4,096$ | 4,096 |
| 682 | Default 4,096 | $6\times682+10=4,102$ | 4,096 |
| 682 | 5,000 | $6\times682+10=4,102$ | 4,102 |
| 682 | 512 | $6\times682+10=4,102$ | 512 |

### Source background · not drawn

The implementation names the sound decoder **AudioVAE**. The public test constructs `CreateSpeechRequest(input="Hello", max_new_tokens=requested_patches)`, then passes 681 or 682 directly to `cap_generation_length`. Those integers are not lengths produced by tokenizing `"Hello"`. A separate example rejects `target_token_count=0`; this chapter does not expand that validation branch.

### Next

Step 2 compares the three documented model versions and shows their shared `preprocessing → tts_engine` route to sound.

Budget and target-token sources: `sglang_omni/models/voxcpm_common/engine_io.py:45-46,403-412,505-513`; `tests/unit_test/voxcpm/test_pipeline.py:374-390`; `docs/cookbook/voxcpm.md:63-70`. Patch shape and generation sources: `sglang_omni/models/voxcpm_common/core.py:1201-1205,1471-1505,1581-1618`. The AudioVAE name appears in `sglang_omni/models/voxcpm_common/audio_vae.py:682,792`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.
