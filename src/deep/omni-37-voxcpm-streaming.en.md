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

## Step 3 · `ref_text` chooses the reference mode

> **In one line:** For VoxCPM2, `None` selects an isolated reference, while any string selects continuation.

### On the stage

- This is a constructed example with two separate requests. Both use recording R saying `A red door.` and target `It opens now.`. Request A sets `ref_text=None`; request B sets `ref_text="A red door.␣"`. The visible `␣` is the trailing space typed inside B's transcript.
- Preprocessing stores `reference-only (isolated)` for A and `continuation` for B. The rule beneath the cards is explicit: `None → isolated`; any string, including `""` or whitespace, selects continuation.
- Inside `tts_engine`, VAE encoding turns the same recording into **separate patches** for A and **context patches** for B. These names distinguish the two roles and alignments; they do not claim that both encodings contain identical latent values. Audio decoding and VAE encoding do not happen in preprocessing.
- A's prompt keeps the separate patches beside the target text `It opens now.`. B's prompt has `[ref_text + target] + [context patches]`, with the combined string `A red door.␣It opens now.`. The builder adds no separator. The visible space comes from B's `ref_text`, which is prepended verbatim.
- Each branch then gains its own first generated patch: `generated = [g1_A]` and `generated = [g1_B]`. These are constructed identities, not measured model outputs.
- The final frame retains both requests, modes, encoding roles, prompts and generated patches, then asks how `g1` feeds the next model pass. Desktop and phone both mark the example as constructed and not run, and state that dual mode and decoder history are not drawn.

### Formula

$$M(r)=\begin{cases}\text{isolated}, & r=\mathrm{None},\\\text{continuation}, & r\in\mathcal{S}.\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $r$ | The request's `ref_text` | `None` or `A red door.␣` | Constructed requests A and B |
| $\mathcal{S}$ | All string values, including empty and whitespace-only strings | `""`, spaces and non-empty text | Pinned `reference_text is not None` check |
| $M(r)$ | Stored VoxCPM2 reference mode | `isolated` or `continuation` | Preprocessing's mode-selection rule |

### The example on the stage

| Request | $r$ | $M(r)$ | Prompt shown |
|---|---|---|---|
| A | `None` | `isolated` | Separate patches + `It opens now.` |
| B | `A red door.␣` | `continuation` | `A red door.␣It opens now.` + context patches |

### Implementation boundary · not drawn

`build_voxcpm_state` selects the mode during preprocessing. Inside the engine, `encode_reference` decodes audio to mono samples, resamples them to the VAE input rate and calls `vae.encode`. Isolated mode right-pads its encoding; continuation left-pads it. The exact prompt uses reference markers, an audio-start marker and aligned feature rows, simplified here as separate and context patches. This step does not expand dual `ref_continuation`, initial decoder context or V2's `zero_context` streaming policy. VoxCPM 1.0 and 1.5 always select continuation when reference audio is present, so the isolated-mode rule belongs to VoxCPM2.

### Next

Step 4 opens a new constructed request C and follows its generated latent patch into the next model pass.

Mode selection: `sglang_omni/models/voxcpm_common/request_builders.py:21-86`; `tests/unit_test/voxcpm/test_pipeline.py:231-254,320-371`. Engine encoding and prompt construction: `sglang_omni/models/voxcpm_common/engine_io.py:192-295,298-384,443-554`; `tests/unit_test/voxcpm/test_runtime.py:597-702`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 4 · A generated latent feeds the next pass

> **In one line:** The next pass reuses one saved patch in two forms, without encoding that saved patch again.

### On the stage

- This is a **new constructed request C**, separate from A and B in Step 3. Every value comes from a public test, and the stage says that no model ran. The first patch `g1` has two rows and two columns, with 9 in every cell.
- The production rule and the test assignment appear as separate statements. The visible rule reads `F = encode(g) · feedback = saved numbers`: a patch produces reusable **feedback** $F$, the saved number row used by a later pass. Beside it, the independently assigned test value is `F = [1, 2, 3, 4]`. The all-9 `g1` and this $F$ are not shown as a measured encoder input/output pair.
- Request C's saved row then contains both records: `patch = g1` and `feedback F = [1, 2, 3, 4]`.
- Pass 2 gives that saved feedback to **model part 1**. Its input is exactly `[1, 2, 3, 4]`; the visible test note says that this part returns the input and does not re-encode it.
- The second panel is explicitly labelled **VoxCPM2 TEST**. Its part-2 input is `F + 3 × F = [4, 8, 12, 16]`. A persistent footnote says that production V2 fusion is learned rather than a fixed factor four.
- The saved patch has a second use. Desktop shows `saved patch g1 → next-patch input → g2`; on phones, both languages use the shorter path `g1 → next-patch input → g2`. In both layouts, `g2` is a new constructed identity, not a generated numeric result.
- The final frame retains the patch, independent feedback assignment, saved row, both model-part inputs and the next-patch path, then asks when the loop may stop.

### Formula

$$F=E(g),\qquad B=F,\qquad R_{\mathrm{test}}=F+3F=4F,\qquad C_2=g_1$$

The first equation is the production rule, not a claim that the displayed all-9 patch produces the displayed $F$. The test assignments are independent: $g_1$ is all 9 and $F:=[1,2,3,4]$.

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $g_1$ | First generated patch | $2\times2$, every cell 9 | Independent public-test assignment for constructed C |
| $E$ | Production feedback encoder | Rule only; no numeric result claimed | Production feedback rule |
| $F$ | Saved feedback row | Independently assigned $[1,2,3,4]$ | Public decode test |
| $B$ | Model-part-1 input in the test double | $[1,2,3,4]$ | Saved $F$, with no re-encoding |
| $R_{\mathrm{test}}$ | VoxCPM2 test part-2 input | $[4,8,12,16]$ | Test fusion weights $I$ and $3I$ |
| $C_2$ | Input that conditions the next patch | $g_1$ | Saved patch |

### The numbers on the stage

| Record | Evaluation | Result |
|---|---|---|
| Independent patch assignment | $2\times2$ cells, all set to 9 | $\begin{bmatrix}9&9\\9&9\end{bmatrix}$ |
| Independent feedback assignment | $F:=[1,2,3,4]$ | Not computed from the 9s |
| Model-part-1 input | $B=F$ | $[1,2,3,4]$ |
| VoxCPM2 test part-2 input | $F+3F=[1,2,3,4]+[3,6,9,12]$ | $[4,8,12,16]$ |
| Next-patch input | $C_2=g_1$ | The same all-9 patch |

### Implementation boundary · not drawn

The visible model part 1 is `base_lm`; part 2 is `residual_lm`. `run_diffusion` computes feedback with `feat_encoder` followed by `enc_to_lm_proj`, and `VoxCPMRequestStatePool.update` stores the latent and feedback at the request's row. During decode, `forward_backbone` reads `state_pool.feedback` and `state_pool.latents`; it does not call the feature encoder again. The saved latents also become the next diffusion condition in `generate_batch`.

The public test assigns its all-9 latent and feedback independently. Its base double returns the feedback, its encoder double rejects another encoding, and its V2 fusion weights are identity and three-times-identity. V1 uses addition for its residual input; the same test double would produce $2F=[2,4,6,8]$. Production V2 instead uses a learned `fusion_concat_proj`, so the test's factor four is not a model-wide constant. This step does not expand V1's fusion, decoder VAE history, stopping decisions or PCM delivery.

### Next

Step 5 leaves request C and opens public-test rows D, E0 and F, then constructed rows E2/E3 and counterfactual D′ to separate the model gate from the hard generation limit.

Feedback production and next-pass reuse: `sglang_omni/models/voxcpm_common/core.py:1368-1430,1471-1505,1545,1581-1612`. Saved-row reads and writes: `sglang_omni/models/voxcpm_common/state_pool.py:140-171`. Exact latent, feedback, identity base and V2 fusion test doubles: `tests/unit_test/voxcpm/test_model_core.py:163-215`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 5 · The model gate and the hard limit

> **In one line:** A model-requested stop needs enough patches, while the hard limit stops at its count regardless of the model's flag.

### On the stage

- This step leaves request C. **D, E0 and F** come from the public advance-step test. **E2 and E3** are marked constructed continuations of E, and **D′** is a labelled counterfactual. The stage says that no model ran. The index $i$ identifies the new patch, and `step_count = i + 1` includes that patch in the count.
- The **model gate** is `stop_flag = 1 and i > min_len`. A **stop flag** is the model's request to finish; `min_len` is the number that the patch index must pass before that request can stop generation. Equality does not pass. The **hard limit** is `step_count ≥ max_new_tokens`; it does not consult the stop flag.
- D has `stop_flag = 1`, `min_len = 0` and `max_new_tokens = 10`. At $i=1$, the model gate gives $1>0$ true, while the limit gives $2≥10$ false. The result is `STOP · id 2`.
- E0 keeps the stop flag on but has `min_len = 2`. At $i=0$, $0>2$ is false and $1≥10$ is false, so the result is `CONTINUE · id 101`.
- E2 is the equality boundary in the constructed continuation: $2>2$ is false and $3≥10$ is false, so E still continues. E3 then gives $3>2$ true and $4≥10$ false, so the model gate alone produces `STOP · id 2`.
- F turns the stop flag off and uses `max_new_tokens = 1`. Its model-gate cell says `flag=0 ✗`; the arithmetic $0>0$ is false too. The limit gives $1≥1$ true, so F stops with ID 2.
- Counterfactual D′ changes only D's `max_new_tokens` from 10 to 2. Now $1>0$ is true and $2≥2$ is also true. The result is `ONE STOP · id 2`, not two stop events.
- Both layouts show the consumer. Desktop reads `runner → schedule_batch.output_ids`; phones abbreviate this to `runner → output_ids`. ID 101 leaves generation running, while ID 2 is the configured stop token that finishes the request. Phones write the both-true result as `one 2` under the same mapping.
- The completed desktop table asks what the decoder remembers between patches. English phones shorten the question to `What does the decoder keep?`; Chinese phones keep the same full question as desktop. The padding-row branch is marked as not drawn.

### Formula

$$G=(f=1)\land(i>m),\qquad H=(i+1)\geq N,\qquad T=\begin{cases}2,&G\lor H,\\101,&\text{otherwise}.\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $i$ | Zero-based index of the new patch | 0, 1, 2 or 3 | Public rows and marked constructed rows |
| $f$ | Model's stop flag | 0 or 1 | Public test input; D′ changes only D's cap |
| $m$ | `min_len` | 0 or 2 | Public test configuration |
| $N$ | `max_new_tokens` | 1, 2 or 10 | Public test configuration and D′ counterfactual |
| $G$ | Model-gate result | True for D, E3 and D′ | $(f=1)\land(i>m)$ |
| $H$ | Hard-limit result | True for F and D′ | $(i+1)\geq N$ |
| $T$ | Next token ID | Stop 2 or continue 101 | Public test output; the same rule for constructed rows |

### The numbers on the stage

| Row | Model gate $G$ | Hard limit $H$ | Next token |
|---|---|---|---|
| D | $1>0$ true and flag 1 | $2≥10$ false | Stop 2 |
| E0 | $0>2$ false | $1≥10$ false | Continue 101 |
| E2 · constructed | $2>2$ false | $3≥10$ false | Continue 101 |
| E3 · constructed | $3>2$ true and flag 1 | $4≥10$ false | Stop 2 |
| F | Flag 0 blocks the gate | $1≥1$ true | Stop 2 |
| D′ · counterfactual | $1>0$ true and flag 1 | $2≥2$ true | One stop 2 |

### Implementation boundary · not drawn

The public test maps D to pool row 2 after one previous step, E0 to pool row 0 after zero previous steps, and F to pool row 1 after zero previous steps. It expects token IDs `[2,101,2,0]`, model-stop flags `[true,false,false,false]` and limit flags `[false,false,true,false]`. The fourth entry is the padding row, whose forced-stop branch this step omits.

The eager runner computes `can_stop` and `reached_limit` independently, then forms `(raw_stop & can_stop) | reached_limit`. The graphed state pool uses the same two expressions in `stop_decisions`. Both paths select the stop token when either condition holds. The runner assigns the selected IDs to `schedule_batch.output_ids`; `engine_io` configures the tokenizer's EOS ID, falling back to 2, in `SamplingParams.stop_token_ids`. ID 101 is not fed back as an ordinary embedding input. A raw stop flag alone is insufficient when `i ≤ min_len`. E2, E3 and D′ evaluate the pinned rule on constructed inputs; they are not additional public-test outputs. Public Python tests were read but not run.

### Next

Step 6 follows decoder history between patches and separates V1's bounded window from V2's zero-context policy.

Stop conditions and token selection: `sglang_omni/models/voxcpm_common/model_runner.py:642-669,717-766,980-1010`; `sglang_omni/models/voxcpm_common/state_pool.py:173-209`; `sglang_omni/models/voxcpm_common/engine_io.py:505-518`. Public advance-step inputs and outputs: `tests/unit_test/voxcpm/test_model_core.py:835-864`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 6 · V1's window and V2's generated layer history

> **In one line:** V1 keeps a bounded patch window, while V2 skips reference VAE warm-up and then saves generated state in each causal layer.

### On the stage

- This is a **constructed toy decoder**, not a model run or a real audio result. Each patch contains one number: reference patches are $R=[10,20]$, and generated patches are $g=[1,2,3]$. The toy rule says that the newest result is the sum of the three input cells. Two saved cells plus the new patch make those three cells.
- **V1** starts with two reference patches. For $g_1=1$, its input is $[10,20,1]$, the toy result is 31, and it saves $[20,1]$. For $g_2=2$, the input is $[20,1,2]$, the result is 23, and it saves $[1,2]$. For $g_3=3$, the input is $[1,2,3]$, the result is 6, and it saves $[2,3]$. The default V1 label says **two old patches plus the new patch**. By $g_3$, no reference patch remains in this window.
- **V2** uses a labelled toy layer with two history cells. The panel reads `decoder start = zero`: reference VAE warm-up is skipped, even though the same reference patches exist for the prompt. For $g_1$, the toy layer reads $[0,0,1]$, produces 1 and saves $[0,1]$. It then reads $[0,1,2]$, produces 3 and saves $[1,2]$. Finally, it reads $[1,2,3]$, produces 6 and saves $[2,3]$. Zero warm-up does not mean that generated history stays empty.
- Only one new row appears per phase, and earlier rows stay visible. A blue border, swatch and `NEW` label identify that new row. The final frame retains all six rows without a current-row highlight. The equal final toy results, 6 and 6, follow only from this toy's identical final input $[1,2,3]$; they do not compare real V1 and V2 audio.
- Desktop and phone show the same values and state transitions. The persistent notes scope zero-context to reference VAE warm-up, keep reference conditioning in the prompt, and say that real V2 stores states per layer. The last question asks whether patches decode one by one or in groups.

### Formula

$$A_n=H_{n-1}\mathbin{\Vert}[g_n],\qquad H_n=\operatorname{last}_2(A_n),\qquad y_n=\operatorname{sum}(A_n)$$
$$B_n=Z_{n-1}\mathbin{\Vert}[g_n],\qquad Z_n=\operatorname{last}_2(B_n),\qquad y'_n=\operatorname{sum}(B_n)$$
$$H_0=[10,20],\qquad Z_0=[0,0],\qquad g_n=n\quad(n=1,2,3)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $H_{n-1}$ | V1's two saved cells before patch $n$ | Starts at $[10,20]$ | Constructed V1 history |
| $Z_{n-1}$ | Toy V2 layer's two saved cells before patch $n$ | Starts at $[0,0]$ | Constructed zero warm-up |
| $g_n$ | New generated patch | $1,2,3$ in order | Constructed input |
| $\Vert$ | Append the new patch after the saved cells | Three input cells per row | Toy layout |
| $A_n,B_n$ | V1 and toy-V2 inputs for patch $n$ | Shown in each row | Saved cells plus $g_n$ |
| $H_n,Z_n$ | Last two cells saved for the next patch | Shown after `save` | Bounded toy histories |
| $y_n,y'_n$ | Toy results, not real audio | V1: $31,23,6$; V2: $1,3,6$ | Sum of the three inputs |

### The numbers on the stage

| Patch | V1 input $A_n$ | $y_n$ | Saved $H_n$ |
|---|---|---:|---|
| $g_1=1$ | $[10,20,1]$ | $10+20+1=31$ | $[20,1]$ |
| $g_2=2$ | $[20,1,2]$ | $20+1+2=23$ | $[1,2]$ |
| $g_3=3$ | $[1,2,3]$ | $1+2+3=6$ | $[2,3]$ |

| Patch | Toy-V2 input $B_n$ | $y'_n$ | Saved $Z_n$ |
|---|---|---:|---|
| $g_1=1$ | $[0,0,1]$ | $0+0+1=1$ | $[0,1]$ |
| $g_2=2$ | $[0,1,2]$ | $0+1+2=3$ | $[1,2]$ |
| $g_3=3$ | $[1,2,3]$ | $1+2+3=6$ | $[2,3]$ |

### Implementation boundary · not drawn

For real V1, the default `streaming_prefix_len` is three patches and the default patch size is two latent frames. The retained history is therefore $(3-1)\times2=4$ latent frames, not the toy's two numbers. Each decode appends one new patch, decodes the complete window and keeps only the new patch's decoded audio. The last retained frames become the next window's history.

For V2, `DEFAULT_V2_PREFIX_PATCHES = 4`, so the request builder can prepare up to three initial context patches (`prefix - 1`). The `zero_context` policy ignores that initial VAE context. A causal layer reads earlier values rather than future values. Each causal convolution or transposed convolution starts with its own zero state and then saves generated intermediate state for the next call. V2 does not use one raw-latent FIFO like the toy layer. Reference features still condition the LM prompt; zero-context applies only to VAE initialization.

The separate `generated_latents` record retains generated patches outside this bounded VAE window. Request release clears decoder state, but this step leaves that lifecycle and the CUDA arena to the later release step. Public tests cover bounded-window updates, zero reference warm-up, generated-history reuse, request isolation and release. The displayed three-cell example is constructed for this slide, not a copied test result. Public Python tests were read but not run.

### Next

Step 7 uses the public three-patch decode tests to separate the default patch-by-patch schedule from a test override that decodes every three patches, then checks streamed output against whole-utterance decoding.

Decoder policies and updates: `sglang_omni/models/voxcpm_common/streaming_vae.py:85-146,218-281`; `sglang_omni/models/voxcpm_common/engine_builder.py:243-257`. Reference-context construction and default prefixes: `sglang_omni/models/voxcpm_common/engine_io.py:315-377,497-501`; `sglang_omni/models/voxcpm_common/payload_types.py:13-14`. Default patch sizes: `sglang_omni/models/voxcpm_common/core.py:1201-1205`. Public history tests: `tests/unit_test/voxcpm/test_runtime.py:828-850,853-979,1038-1106,1109-1131`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 7 · Default decode calls, a three-patch override and whole output

> **In one line:** The default emits each new patch, a test override decodes after three patches or at a stop, and a separate public test checks joined chunks against whole causal decoding.

### On the stage

- The stage uses **public float32 test values**, meaning decimal test values rather than PCM16 audio samples, and says that no model ran. The producer still creates one patch per model step. Two public tests sit side by side as a constructed teaching composition; no single public test runs this exact comparison.
- **Default:** `vae_decode_patch_count = 1`. Calls $g_1$ through $g_4$ emit `[1]`, `[2]`, `[3]` and `[4]` immediately. The public default test uses `streaming_prefix_len = 4`, so the first three messages prove that decoder-history length is not playback buffering. Its fourth call has no stop flag.
- **Test override:** the public fixture directly assigns `runner.vae_decode_patch_count = 3`. After $g_1$, the pending row is `[1]`; after $g_2$, it is `[1,2]`. The visible `no emit` cells follow from the flush condition. The test reads its first message only after call 3, so it does not separately assert an empty outbox after calls 1 and 2. Call 3 emits `[1,2,3]` and clears the pending row. Call 4 adds stop and flushes `[4]`. The test asserts exact float32 stream bytes for both messages, stored audio chunks `[[1,2,3],[4]]`, saved latents `[1,2,3,4]`, `stop_step = 3` and `finish_kind = "stop"`.
- The blue border and `NEW` label reveal one default or override row at a time. Earlier rows stay visible. The override is not the production default and does not make the producer generate three patches in one step. A footnote also says that a grouped V1 call still walks its bounded window patch by patch.
- A separate panel uses `test_streaming_vae_chunks_match_full_causal_decode`. Whole decoding reads `[1,2,3,4,5]`. Streaming reads `[1,2]`, then `[3,4,5]`, and joins the outputs. Both visible results are `[1,3,6,9,12]`. The public test uses `torch.testing.assert_close`, a numeric closeness check with default tolerances. This is a small all-ones TinyDecoder comparison, not a general PCM16 or real-waveform equality guarantee. The final question defines **PCM16** as 16-bit audio samples and **WAV** as an audio file, then asks how chunks become those two outputs.

### Formula

$$D_{\mathrm{default}}=1,\qquad D_{\mathrm{override}}=3$$
$$\mathrm{flush}_n\iff |Q_n|\geq D\ \lor\ \mathrm{stopped}_n\ \lor\ \mathrm{atLimit}_n$$
$$y_0=x_0,\qquad y_1=x_0+x_1,\qquad y_n=x_{n-2}+x_{n-1}+x_n\quad(n=2,3,4)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $D$ | `vae_decode_patch_count`, the patches required before a scheduled decode | Default 1; direct test override 3 | Runner default and public fixture assignment |
| $Q_n$ | Pending patches before the flush decision for call $n$ | `[1]`, then `[1,2]`; cleared after calls 3 and 4 | `pending_vae_latents` |
| $\mathrm{stopped}_n$ | Whether this call requests a model stop | True only for override call 4 | Public stop input |
| $\mathrm{atLimit}_n$ | Whether this call reaches `max_new_tokens` | False in the displayed override; stop flushes instead | Flush rule |
| $x_n$ | One scalar latent input in the separate TinyDecoder test | $1,2,3,4,5$ | Public `torch.arange(1,6)` |
| $y_n$ | One output value from the public all-ones three-tap decoder | $1,3,6,9,12$ | Current value plus the previous two values, padding missing history with zeros |

### The numbers on the stage

| Default call | Stream output |
|---|---|
| $g_1$ | `[1]` |
| $g_2$ | `[2]` |
| $g_3$ | `[3]` |
| $g_4$ | `[4]` |

| Override call | Pending before decode → after | Stream output | Why it decodes |
|---|---|---|---|
| $g_1$ | `[1] → [1]` | None inferred from the rule | $1<3$, no stop or limit |
| $g_2$ | `[1,2] → [1,2]` | None inferred from the rule | $2<3$, no stop or limit |
| $g_3$ | `[1,2,3] → []` | `[1,2,3]` | Pending count reaches 3 |
| $g_4$ | `[4] → []` | `[4]` | Stop flushes the partial group |

| Position $n$ | Current $x_n$ | Previous two inputs | Output $y_n$ |
|---:|---:|---:|---:|
| 0 | 1 | 0, 0 | $1+0+0=1$ |
| 1 | 2 | 0, 1 | $2+0+1=3$ |
| 2 | 3 | 1, 2 | $3+1+2=6$ |
| 3 | 4 | 2, 3 | $4+2+3=9$ |
| 4 | 5 | 3, 4 | $5+3+4=12$ |

### Implementation boundary · not drawn

The runner reads `SGLANG_VOXCPM_VAE_DECODE_EVERY` with default `1`. The three-patch public test instead assigns `3` directly and calls the buffered collector. A count above 1 selects the buffered path and disables the CUDA async-graph route. Each successful grouped decode clears only `pending_vae_latents`; the separate `generated_latents` list keeps every produced patch. Stop and length-limit conditions both flush a partial group. The stage demonstrates stop, not the length-limit branch.

V1's `window` policy splits a grouped input into patches, decodes each bounded window and keeps only each patch's new audio. V2's `zero_context` policy updates per-layer generated state. Neither policy makes `streaming_prefix_len` a playback buffer. The whole-output panel is the public full-causal TinyDecoder check, not the result adapter's offline whole-utterance trimming path. That adapter, its prefix trimming, CUDA arena comparisons and production non-streaming defaults are outside this step. The cookbook warns that incremental decoding can change the waveform. The displayed float32 payloads are not PCM16 samples. Public Python tests were read but not run.

### Next

Step 8 follows two constructed callers, R and W. R receives a raw PCM16 stream without a WAV header. W receives the same PCM16 samples in a WAV file. The closing question asks what the terminal adapter clears before W's WAV wrap.

Schedule selection and flush behavior: `sglang_omni/models/voxcpm_common/model_runner.py:51-55,71-73,463-476,769-805,807-910`. Default immediate-emission test: `tests/unit_test/voxcpm/test_runtime.py:1469-1500`. Three-patch override and stop flush: `tests/unit_test/voxcpm/test_runtime.py:1554-1615`. Streamed-versus-whole check: `tests/unit_test/voxcpm/test_runtime.py:1134-1146`; TinyDecoder at `tests/unit_test/voxcpm/test_runtime.py:817-825`. Decoder policies: `sglang_omni/models/voxcpm_common/streaming_vae.py:85-146,218-281`. Waveform and PCM boundaries: `docs/cookbook/voxcpm.md:50-54`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 8 · Raw PCM or a WAV file

> **In one line:** R joins header-free PCM16 chunks, while W wraps the same samples in a WAV file after its terminal adapter returns.

### On the stage

- This is a **new constructed delivery example**, not Step 7's float32 test. Requests R and W are separate alternatives with the same three PCM16 samples, `[0,1,-1]`, and a model-stop finish. PCM16 stores each sample as a signed 16-bit integer. This stream is mono and little-endian, so each sample occupies two bytes with its low byte first. No model ran.
- **R, raw stream:** `stream=true` and `response_format=pcm`. Phase 1 delivers C1, samples `[0,1]`, as `00 00 01 00`. Phase 2 delivers C2, sample `[-1]`, as `FF FF`. Joining the chunks in arrival order gives `00 00 01 00 FF FF`, exactly six bytes. The raw body has no WAV header. The blue border marks the chunk that just arrived.
- **W, offline WAV:** `stream=false` and `response_format=wav`. Phase 3 shows `result_adapter → finally: ? → Client.speech`, leaving the adapter's cleanup as the only question. Phase 4 wraps the same six PCM bytes in a 44-byte WAV header, producing a 50-byte file. `RIFF` and `WAVE` are file labels, not extra audio samples. The PCM bytes after the header stay unchanged. The final question asks what `finally` clears before W's WAV wrap.
- The phone keeps the same request identities, raw chunk bytes, adapter question and 44 + 6 = 50-byte WAV calculation. Both layouts show the blue input record first, then highlight each new chunk, the adapter chain or the WAV record. The legend calls blue the current new record.

### Formula

$$\operatorname{pcm16}(s)=\text{16-bit little-endian bytes}(s)$$
$$B_{\mathrm{raw}}=C_1\Vert C_2,\qquad B_{\mathrm{WAV}}=H_{44}\Vert B_{\mathrm{raw}}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $s$ | One signed PCM16 sample | $0,1,-1$ | Constructed input |
| $C_1,C_2$ | Two raw chunks in arrival order | Four bytes, then two bytes | Constructed delivery schedule |
| $\Vert$ | Byte concatenation without inserting another header | C1 followed by C2 | Cookbook's raw-stream rule |
| $B_{\mathrm{raw}}$ | Raw response body | Six bytes | Three samples × two bytes |
| $H_{44}$ | WAV metadata header | 44 bytes | `wav_from_pcm16` |
| $B_{\mathrm{WAV}}$ | Complete WAV file | $44+6=50$ bytes | Header plus unchanged PCM bytes |

### The numbers on the stage

| Sample | Signed 16-bit value | Little-endian bytes |
|---:|---:|---|
| 0 | 0 | `00 00` |
| 1 | 1 | `01 00` |
| -1 | -1 | `FF FF` |

| Output | Calculation | Bytes |
|---|---|---:|
| C1 | Two samples × 2 B | 4 |
| C2 | One sample × 2 B | 2 |
| R raw body | $4+2$ | 6 |
| W WAV file | $44+6$ | 50 |

### Implementation boundary · not drawn

The cookbook's raw streaming route says to request `response_format="pcm"` and concatenate the body in arrival order. That body is signed 16-bit little-endian mono audio at the model's output sample rate, with no WAV container header. The stage's R follows that route.

W uses non-streaming `Client.speech`. With PCM16 input, no output-rate conversion and speed 1, `encode_audio` preserves the original PCM bytes. For `response_format="wav"`, `wav_from_pcm16` writes the RIFF/WAVE header and then those bytes. Resampling, speed changes, SSE framing, streaming WAV headers, compressed formats and error responses follow other paths and are not drawn.

The stage deliberately leaves `result_adapter`'s `finally` as a question rather than expanding a second mechanism. In the real W sequence, that `finally` finishes before the adapter's return reaches `Client.speech`; only then does `Client.speech` wrap the WAV. Step 9 opens that cleanup. The byte arithmetic here is a constructed tutorial example, not an audio measurement.

### Next

Step 9 answers the visible `finally: ?` question. It records the finish reason, clears runner, VAE and model state, then delivers R's terminal metadata and lets W's `Client.speech` wrap the WAV.

Raw PCM delivery: `docs/cookbook/voxcpm.md:54-60`. WAV assembly and non-streaming client encoding: `sglang_omni/client/client.py:483-581`; `sglang_omni/client/audio.py:255-286,416-458`. Adapter position and `finally`: `sglang_omni/models/voxcpm_common/engine_io.py:556-647`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 9 · The terminal `finally` clears request state

> **In one line:** The terminal adapter records `stop`, clears runner, VAE and model state in `finally`, then lets R's metadata and W's WAV reach their callers.

### On the stage

- The same constructed R and W continue from Step 8 with `finish_kind = "stop"`. R's six raw bytes already reached its caller in two chunks. W's identical six PCM bytes are still inside the terminal path. The first blue record marks this starting state; later blue text marks only the record added by the current phase.
- Phase 1 writes `finish_reason = "stop"` into each terminal payload. The field is not delivered yet. Phase 2 enters `finally` and calls `reset_request(R)` and `reset_request(W)`. The adapter finishes this cleanup before its return reaches either caller.
- Phase 3 pops R and W from the runner's `request_states`. Phase 4 removes their VAE initialized IDs, window history and per-layer history. The phone splits those VAE keys across two adjacent blue lines rather than dropping the initialized IDs or either history store. Phase 5 resets their model row state.
- The final outcome cards show the two different delivery orders. R's raw chunks arrived before cleanup, while its `finish_reason = "stop"` metadata follows cleanup. W's `Client.speech` wraps and delivers its 50-byte WAV after cleanup. The delivered audio bytes remain with the callers; only request-local working state is cleared.

### Formula

$$\mathrm{finish\_reason}=\mathrm{finish\_kind}\ \text{or}\ \mathrm{stop}$$
$$\mathrm{adapter}: \text{write payload} \rightarrow \text{finally reset} \rightarrow \text{return to caller}$$
$$W: \text{reset} \rightarrow \text{Client.speech WAV}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $\mathrm{finish\_kind}$ | Runner's recorded ending | `stop` for R and W | Constructed model-stop input |
| $\mathrm{finish\_reason}$ | Terminal payload metadata | `stop` | `data.finish_kind or "stop"` |
| R | Raw-stream request | Six PCM bytes before cleanup; finish metadata after cleanup | Step 8 plus terminal adapter |
| W | Offline WAV request | 50-byte WAV after cleanup | `Client.speech` after the adapter returns |

### The numbers on the stage

| Phase | Record that changes | R and W afterward |
|---:|---|---|
| 1 | `finish_reason = "stop"` is written | Not delivered yet |
| 2 | `finally: reset_request(...)` | Cleanup starts before the adapter return completes |
| 3 | `request_states: {R,W} → {}` | No runner record for R or W |
| 4 | Initialized IDs + window + layer history removed | No request-keyed VAE history for R or W |
| 5 | Model row state reset | R metadata and W WAV can now reach their callers |
| Final | Delivery | R has raw 6 B + `stop`; W has 44 + 6 = 50 B WAV |

### Implementation boundary · not drawn

`result_adapter` flushes pending audio, writes `finish_reason = data.finish_kind or "stop"`, and calls `reset_request(request_id)` in `finally`, including when payload construction raises. A hard-limit ending would record `length`; this step draws only model stop. Errors and aborts follow other routes and are not drawn.

`reset_request` pops the runner record, releases the streaming decoder and calls the model reset. Decoder release removes the request's initialized ID, window history and per-layer state. The model reset also resets its state-pool row and any audio-VAE graph or arena slot; those internals, global weights and the CUDA arena are outside this picture. Public tests cover repeated runner resets and release, but this chapter read rather than ran them.

### Next

This is the last planned step of the VoxCPM chapter and part. `src/omni/chapters.ts` has no following chapter. R's final line keeps raw delivery before cleanup and terminal metadata after it; W's final line keeps WAV delivery after cleanup. No new question is needed.

Terminal payload and `finally`: `sglang_omni/models/voxcpm_common/engine_io.py:556-647`. Runner reset: `sglang_omni/models/voxcpm_common/model_runner.py:146-153`. Decoder and model-row release: `sglang_omni/models/voxcpm_common/streaming_vae.py:163-168`; `sglang_omni/models/voxcpm_common/core.py:1339-1363`. W delivery after the adapter return: `sglang_omni/client/client.py:521-581`; `sglang_omni/client/audio.py:255-286,416-458`. Public reset test, read not run: `tests/unit_test/voxcpm/test_runtime.py:1216-1232`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.
