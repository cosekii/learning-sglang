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
