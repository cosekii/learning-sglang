## Step 1 · Try before the segment closes

> **In one line:** Hy-SimulMT can attempt a translation after 25,600 samples instead of waiting for all 51,200.

### On the stage

- The example contains 3.2 seconds of English speech and produces Chinese text. A **partial request** is an attempt made before the input segment closes.
- `WITHOUT PARTIALS` is a teaching counterfactual, not a second shipped mode. Its request becomes eligible only after the full 51,200 samples arrive.
- `WITH PARTIALS` uses the same audio-time scale. The first request becomes eligible after 25,600 samples and the second after 51,200. The blue fill is received audio; request cards are not decode-time measurements.
- Phase 1 fills the final-only input. Phase 2 fills the first half of the partial input and reveals its first request. Phase 3 fills the second half and reveals the second request. The final question asks what one early request contains.

### Formula

$$S_1=16{,}000\ \mathrm{samples/s}\times1.6\ \mathrm{s}=25{,}600\ \mathrm{samples}$$

$$S_2=2S_1=51{,}200\ \mathrm{samples}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $S_1$ | Samples at the first partial boundary | 25,600 | `decode_interval_ms=1600`, 16 kHz |
| $S_2$ | Samples in the complete constructed segment | 51,200 | Two 1.6-second turns |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| First partial boundary | $16{,}000\times1.6$ samples | 25,600 samples |
| Whole segment | $2\times25{,}600$ samples | 51,200 samples |
| Whole-segment duration | $2\times1.6$ seconds | 3.2 seconds |

### Source background · not drawn

The shared worker skips silent refreshes. It schedules the next refresh from the buffer end being processed, so a slow decode can coalesce later refreshes. The stage fixes one non-silent example in which each listed decode finishes before the next client event. It does not show decode durations or claim that production always starts at these exact wall-clock times.

### Next

Step 2 packs the first 25,600 samples into the audio positions used by one model request.

Sources: `sglang_omni/models/hy_simulmt/config.py:17-25`; `sglang_omni/serve/realtime/transcription_session.py:202-204,534-547,638-720`; `sglang_omni/models/hy_simulmt/streaming.py:34-70`.
