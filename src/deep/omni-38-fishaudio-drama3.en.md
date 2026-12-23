## Step 1 · Less weight memory, three stages

> **In one line:** Int4 reduces the documented engine weights by 16.2 GB, and a request then crosses three stages to become sound.

### On the stage

- Two bars use the same 40 GB scale. The FP8 checkpoint's engine weights occupy 37.0 GB; the int4 checkpoint's occupy 20.8 GB. **Engine weights** are the saved numbers the engine reads to compute. The int4 saving appears as $37.0-20.8=16.2$ GB and $16.2\div37.0\approx43.8\%$.
- The saving is a weight-size comparison, not a promise that either checkpoint fits a chosen card. KV cache, preprocessing and the vocoder also need memory. The int4 checkpoint keeps several components in bf16, so 4 bits does not describe every weight.
- The route starts at `/v1/audio/speech`. A **stage** is one named unit in the serving pipeline. The three reveals add `preprocessing`, `tts_engine` and `vocoder` in order. Their labels say what each produces: prepared inputs, new audio frames, then sound. The default config initially places all three on GPU 0.
- The last reveal keeps the two bars, the saving and the complete route, then asks which speaker tag the server accepts.

### Formula

$$S=W_{\mathrm{FP8}}-W_{\mathrm{int4}},\qquad p=\frac{S}{W_{\mathrm{FP8}}}\times100\%$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $W_{\mathrm{FP8}}$ | Engine-weight size in the default checkpoint | 37.0 GB | Public model table |
| $W_{\mathrm{int4}}$ | Engine-weight size in the int4 checkpoint | 20.8 GB | Public model table |
| $S$ | Weight-size reduction | 16.2 GB | Subtraction |
| $p$ | Reduction as a share of the FP8 size | About 43.8% | Division |

### The numbers on the stage

| Computation | Result |
|---|---|
| $S=37.0-20.8$ | $16.2$ GB |
| $p=16.2\div37.0\times100\%$ | $43.8\%$ rounded to one decimal |

### Precision and fit boundary

The default uses FP8 MoE experts and bf16 elsewhere. Int4 quantizes the routed experts and listed attention projections; the shared expert, router, other listed projections, output head and codebook-MTP audio decoder remain in bf16. GPTQ-Marlin requires compute capability 8.0 or newer. This step does not calculate total GPU memory or choose a deployment.

### Next

Step 2 checks speaker tags before reference encoding and distinguishes the cookbook's tag list from the pinned server's accepted set.

Weight sizes and stage route: `docs/cookbook/fishaudio_drama3.md:35-45,69-92`; `docs/cookbook/fishaudio_drama3/reference.md:54-56`; `sglang_omni/models/fishaudio_drama3/config.py:139-204`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.

## Step 2 · Only speaker 0 passes

> **In one line:** The pinned server accepts speaker 0 and rejects speaker 1 before it encodes a reference.

### On the stage

- The top card separates two sources. The cookbook lists sixteen tag spellings, from `<|speaker:0|>` through `<|speaker:15|>`. The pinned speech preprocessor accepts only speaker 0. This is a version boundary, not sixteen working speakers in this server.
- Request A uses the public accepted input `<|speaker:0|> Hello`. It reaches the prompt builder and can continue toward `tts_engine`. An untagged `Hello` also receives speaker 0, although that alternative is not drawn.
- Request B changes only the tag to `<|speaker:1|> Hello`. The preprocessor collects this nonzero ID and raises a bad-request error before constructing `ReferencePart` or calling reference audio encoding. The serving layer maps the request error to **HTTP 400**, which means the caller's request is rejected.
- The two cards appear in sequence so the accepted path and rejected path never share one successful run. The final frame retains both outcomes and asks how much room a reference clip occupies.

### Formula

$$A(s)=\begin{cases}\text{continue to prompt construction}, & s=0,\\\text{HTTP 400 before reference encoding}, & s\neq0.\end{cases}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $s$ | Speaker ID parsed from the input or a reference transcript | 0 for A, 1 for B | Public request examples |
| $A(s)$ | Preprocessing outcome | Accept A, reject B | Pinned `Drama3SpeechPreprocessor` |

### The numbers on the stage

| Request | Tag | Reference encoding | Result |
|---|---|---|---|
| A | 0 | May proceed after validation | Prompt construction continues |
| B | 1 | Does not start | HTTP 400; no prompt rows |

### Source background · not drawn

Malformed spellings, including a leading zero or an ID above 15, fail the prompt builder's separate tag validation. The public multi-reference prompt builder can preserve nonzero tags, but the speech preprocessor rejects them first. This chapter follows the public `/v1/audio/speech` path, not a direct call to the lower-level builder.

### Next

Step 3 turns reference seconds into approximate prompt rows and compares the per-reference and whole-prompt limits.

Cookbook tag list: `docs/cookbook/fishaudio_drama3.md:9`. Gate and call order: `sglang_omni/models/fishaudio_drama3/speech_request.py:213-267`. Public accepted and rejected examples: `tests/unit_test/fishaudio_drama3/test_speech_request.py:145-156,338-372`. Lower-level tag validation: `sglang_omni/models/fishaudio_drama3/prompt.py:26-80,97-103`. All pin to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.
