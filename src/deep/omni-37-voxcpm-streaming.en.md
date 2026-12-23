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

## Step 2 · Three versions, one two-stage layout

> **In one line:** Two pipeline configs produce the same two-stage layout for three model paths, and each engine creates and decodes the patches.

### On the stage

- The three cards name VoxCPM 1.0, 1.5 and 2.0 with their model paths. A **model path** points to saved model files. The next reveal adds the **config**, the record that chooses the stage layout. Versions 1.0 and 1.5 both use `VoxCPMPipelineConfig`; version 2.0 uses `VoxCPM2PipelineConfig`.
- All three configs then point to the same two-box layout: `preprocessing → tts_engine`. This is a shared route shape, not one set of running stage instances shared by the models. The desktop footnote says that each model builds its own stage list. The plain labels under the stage names say that preprocessing prepares request state, while the engine generates and decodes.
- The request state contains the target text, `request = 5,000`, and an optional voice recording. No acoustic patch crosses this edge. The requested value is still 5,000 here, not the capped value.
- Inside `tts_engine`, the direct public example input $T=682$ and Step 1's cap of 4,102 appear above the patch producer. Desktop shows `model steps → patches` with two patch icons `p1` and `p2`; phones use the inline row `steps → p1 · p2 · …`. In both layouts, `p1` and `p2` stand for the first two generated bundles, not text tokens or PCM samples. 4,102 is a maximum, not a promise that generation produces exactly that many patches.
- The last mechanism reveal keeps both decoder rows **inside** `tts_engine`: versions 1.0 and 1.5 use `AudioVAE`, and version 2.0 uses `AudioVAEV2`. The stage title becomes `tts_engine → sound`. Neither decoder is a third pipeline stage.
- The final frame retains the three identities, two configs, the two-stage layout, request state, patches and decoder outputs, then asks how a voice recording changes this layout.

### Formula

$$C=\min(R,6T+10)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $T$ | Target-text token count in the public example | 682 | Direct input carried from Step 1 |
| $R$ | Requested `max_new_tokens` in the request state | 5,000 | Step 1's public example |
| $C$ | Maximum acoustic patches after the engine applies the cap | 4,102 | Smaller of $R$ and $6T+10$ |

### The numbers on the stage

| Input | Evaluation | Result |
|---|---|---|
| $T=682$, $R=5,000$ | $6T+10=6\times682+10=4,102$ | $C=\min(5,000,4,102)=4,102$ |

The direct $T$ input and request are visible on this slide. The relative-bound arithmetic comes from Step 1 and is repeated here only to check the displayed cap.

### Route boundary

Each config class calls `default_stages(variant)`. Each call returns a new stage list containing `preprocessing` with `next="tts_engine"` and a terminal `tts_engine`; the models do not share running stage instances. The implementation names the request field `max_new_tokens` and the voice recording `ref_audio`. Preprocessing stores a `VoxCPMState`. The engine reconstructs that state, builds the prompt and applies the cap before generation. This chapter does not expand output sample rates, reference-conditioning modes, decoder history or streaming decode schedules here.

### Next

Step 3 follows reference audio and `ref_text` into VoxCPM2's reference-only and continuation modes.

Model-path identities: `examples/configs/voxcpm1.yaml:1-2`; `examples/configs/voxcpm.yaml:1-2`; `examples/configs/voxcpm2.yaml:1-2`. Config choices: `sglang_omni/models/voxcpm/config.py:14-25`; `sglang_omni/models/voxcpm2/config.py:14-24`. Shared layout: `sglang_omni/models/voxcpm_common/pipeline.py:16-33`; `tests/unit_test/voxcpm/test_pipeline.py:84-109`. State and engine request path: `sglang_omni/models/voxcpm_common/stages.py:16-51`; `sglang_omni/models/voxcpm_common/engine_io.py:403-412,431-554`. Decoder selection: `sglang_omni/models/voxcpm_common/engine_builder.py:232-257`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.
