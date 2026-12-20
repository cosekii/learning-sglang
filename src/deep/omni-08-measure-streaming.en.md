## Step 1 · Measure the first-sound wait

**One sentence.** PR #1235 changed only the talker's placement and recorded mean p90 first sound at about 2.7 seconds beside the thinker and 1.4 seconds on its own GPU; those aggregates do not locate an internal wait.

### On the stage

- `First sound` is the first audio the client receives. Learning SGLang Ch. 20 Step 1 already separated this first chunk from later gaps.
- `P90` means that 9 in 10 requests received their first sound within this time. The blue bars share one scale; they do not show individual requests inside either run.
- The dark vertical line is a clock sweeping the seconds ruler. Each bar grows with the clock and stops when the clock reaches that placement's mean, so both bars read on the same scale.
- The visible `2.68 − 1.44 ≈ 1.2 s` subtracts the two-decimal means. The roughly 46% improvement uses the same two values.

### Formula and symbols

$$\bar t=\frac{t_1+t_2}{2},\qquad s=\left(1-\frac{\bar t_{\mathrm{alone}}}{\bar t_{\mathrm{shared}}}\right)\times100\%$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_1,t_2$ | Two p90 results for one placement | PR #1235 |
| $\bar t_{\mathrm{shared}}$ | Mean p90 with the talker beside the thinker | 2.697 and 2.663 seconds |
| $\bar t_{\mathrm{alone}}$ | Mean p90 with the talker on its own GPU | 1.463 and 1.415 seconds |
| $s$ | Percentage by which the own-GPU wait is shorter | Calculated in this step |

### The numbers on the stage

$$2.68-1.44\approx1.2\ \text{s}$$

$$s=(1-1.44\div2.68)\times100\%\approx46\%$$

### Worked numbers behind the stage · not drawn

The four public run values below are source inputs; they do not appear on the slide.

$$\bar t_{\mathrm{shared}}=(2.697+2.663)\div2=2.68\ \text{s}$$

$$\bar t_{\mathrm{alone}}=(1.463+1.415)\div2=1.439\ \text{s}\approx1.44\ \text{s}$$

The test used H200s and 8 concurrent requests, with the thinker split across two GPUs. The shared case placed the talker beside one thinker half, not every stage on one card. These results describe that public experiment only.

### Next

The two means differ without locating the internal wait: aggregate p90 runs cannot say which internal wait differs. The next step fixes when the timer starts and which event stops it, and Step 8 explains how a new per-run A/B could locate that wait.

Sources: Learning SGLang Ch. 19 Step 5; the PR #1235 measurement notes in `src/pages/ch/19-sharing-gpus.mdx`.

## Step 2 · Stop TTFT at the first audio delta

**One sentence.** This streaming benchmark starts at POST submission, records TTFT at the first delta with nonempty `audio.data`, and separately times the whole stream to `[DONE]`.

### On the stage

- These client events belong to one constructed request R on one teaching clock. The dark cursor sweeps the clock; each event appears when the cursor reaches it, the orange TTFT bar freezes at 1.4 seconds, and the blue total bar keeps growing until 3.2 seconds. On phones, the same two intervals are the narrow vertical bars beside the event rail. Steps 3 to 5 align further constructed events on this clock without joining real logs.
- `POST` is request submission, set to 0.0 seconds in this constructed example.
- A `text delta` carries no audio data, so it cannot stop the TTFT timer.
- `First audio delta` is the first streaming event with nonempty `audio.data`, set to 1.4 seconds here. The orange TTFT interval stops there.
- `[DONE]` ends the stream at a constructed 3.2 seconds. The blue total-time interval runs from POST to this event.
- Orange and blue distinguish the two timing boundaries. They do not represent CPU or GPU work.

### Formula and symbols

$$T_{\mathrm{TTFT}}=t_{\mathrm{first\ audio}}-t_{\mathrm{submit}},\qquad T_{\mathrm{total}}=t_{\mathrm{done}}-t_{\mathrm{submit}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_{\mathrm{submit}}$ | The `time.perf_counter()` start | Before POST, 0.0 seconds in this example |
| $t_{\mathrm{first\ audio}}$ | Arrival of the first delta with nonempty `audio.data` | 1.4 seconds in this example |
| $t_{\mathrm{done}}$ | Time after the stream finishes | 3.2 seconds in this example |
| $T_{\mathrm{TTFT}}$ | Wait for the first audio | Calculated in this step |
| $T_{\mathrm{total}}$ | Wait for the whole streaming request | Calculated in this step |

### The numbers on the stage

$$T_{\mathrm{TTFT}}=1.4-0.0=1.4\ \text{s}$$

$$T_{\mathrm{total}}=3.2-0.0=3.2\ \text{s}$$

The code checks HTTP errors and streaming `error` events. If a server returns 200 without any audio delta, `_measure_one` raises an error instead of recording a valid measurement. Each `RunResult` stores TTFT, total seconds, audio chunk count and status code.

### Next

Sound can still stop after the first chunk. The next step places chunk arrivals on the playback timeline and calculates the silent gap.

Sources: `benchmarks/eval/benchmark_omni_streaming_ttft.py:73-82,148-205,259-275`.

## Step 3 · Calculate silence from chunk arrivals

**One sentence.** The player consumes 800 ms chunks in order; a missing next chunk leaves silence for the amount by which its arrival passes the playback deadline.

### On the stage

- The dark cursor is request R's clock from Step 2, zoomed to 1.0–3.3 seconds. The playing and silence blocks fill as the cursor passes them.
- The two blue dots above mark client chunk arrivals: chunk 1 at 1.4 seconds and chunk 2 at 2.5 seconds.
- The blue blocks below are playing sound. Chunk 1 plays from 1.4 seconds to $1.4+0.8=2.2$ seconds.
- The orange block runs from 2.2 to 2.5 seconds. The player has no next chunk, so it stays silent for 0.3 seconds.
- Chunk 2 starts at 2.5 seconds and ends at 3.3 seconds. Every block uses one time scale.
- These are constructed times. The gap covers 37.5% of one 800 ms chunk; it is not a public measurement.

### Formula and symbols

$$e_1=a_1+d,\qquad g=\max(0,a_2-e_1)$$

| Symbol | Meaning | Source |
|---|---|---|
| $a_1$ | Chunk 1 arrival | Constructed here, 1.4 seconds |
| $d$ | Playback duration of one chunk | Learning SGLang Ch. 20, 0.8 seconds |
| $e_1$ | Time when chunk 1 ends and chunk 2 is needed | Calculated here, 2.2 seconds |
| $a_2$ | Actual chunk 2 arrival | Constructed here, 2.5 seconds |
| $g$ | Silent gap with no chunk to play | Calculated in this step |

### The numbers on the stage

$$e_1=1.4+0.8=2.2\ \text{s}$$

$$g=\max(0,2.5-2.2)=0.3\ \text{s}$$

$$\frac{g}{d}=\frac{0.3}{0.8}=37.5\%$$

If chunk 2 arrives before 2.2 seconds, `max` clamps the negative result to zero instead of reporting negative silence.

### The shipped continuity statistics

`benchmarks/metrics/playback_continuity.py` applies the same playback rule to every chunk, using each chunk's measured duration. A chunk starts when it arrives or when the previous chunk ends, whichever is later. `compute_max_playback_underrun_s` keeps the longest silent gap in one request and returns N/A for a request with fewer than two chunks.

Across requests, `max_playback_underrun_max_s` is the largest of those per-request longest gaps. `c50`, `c100` and `c200` are the percentages of scored requests whose longest gap is at most 50, 100 and 200 ms. `playback_continuity_requests` counts scored multi-chunk requests; `playback_continuity_na_requests` counts the excluded one-chunk requests.

Step 2's TTFT script increments `audio_chunks` but does not store each $a_i$ or calculate this metric. The TTS benchmark records HTTP chunk arrival times and measured durations before calling the continuity helper. The stage's 0.3-second gap and fixed 800 ms chunks are constructed teaching values, not benchmark output.

### Next

Arrival times locate the gap without explaining which hand-off caused it. The next step enables communication tracing and places timestamped events on that hand-off.

Sources: `benchmarks/eval/benchmark_omni_streaming_ttft.py:179-205`; `benchmarks/metrics/playback_continuity.py:11-83`; `benchmarks/metrics/performance.py:50-60,177-181,272-273`; `benchmarks/tasks/tts.py:1272-1306`; Learning SGLang Ch. 20 Step 1.

## Step 4 · Enable communication tracing

**One sentence.** The environment switch makes the runtime write JSON records with timestamps and local durations for sends, reads and other events.

### On the stage

- `SGLANG_OMNI_COMM_TRACE=1` appears in the footnote because it enables the records. With no value, 0, false or another disabled value, `emit` returns without logging.
- A `server read` here means one stage reading a chunk. This step shows its `comm_stream_read` record; `obj-17` is a constructed object identifier that needs no mapping to another event.
- The record marks a server read finishing at a constructed 2.5 seconds on request R's teaching clock. Step 3's client chunk-2 arrival is a different constructed event at the same displayed time. The chapter does not equate the events or join records from two processes into a real cross-process timeline.
- `ns` means nanoseconds. `ts_ns` is the wall-clock timestamp when the record is emitted after the read. `comm_stream_read.elapsed_ms` measures this server read's local duration, not the client arrival time or the whole request.
- `start_ns` is the reading when this read starts, and `end_ns` is the reading when it ends. `elapsed_ms: <read>` describes the field without inventing a zero duration.

### Formula and symbols

$$d=\frac{\mathrm{end\_ns}-\mathrm{start\_ns}}{1{,}000{,}000}$$

| Symbol | Meaning | Source |
|---|---|---|
| $\mathrm{start\_ns}$ | <code>perf_counter_<wbr>ns()</code> before the operation | `now_ns()` |
| $\mathrm{end\_ns}$ | <code>perf_counter_<wbr>ns()</code> after the operation | `elapsed_ms()` |
| $d$ | Duration of this operation in milliseconds | Calculated and converted here |
| $1{,}000{,}000$ | Nanoseconds in one millisecond | Unit conversion |

### The numbers on the stage

Derived · not drawn: this step invents no duration. A local interval of 20,000 nanoseconds gives this arithmetic example, not a new measurement or a value on the stage.

$$d=20{,}000\div1{,}000{,}000=0.020\ \text{ms}$$

`comm_stream_read` is emitted after reading and measures that read, not the whole request. In the implementation, `time.time_ns()` gives the wall-clock timestamp, while `perf_counter_ns()` supplies readings suited to duration subtraction.

### Next

The next step looks inside that server read at a separate CUDA IPC wait. That inner wait has its own `elapsed_ms` scope and its own host and GPU-event measurements.

Sources: <code>sglang_omni/profiler/<wbr>comm_trace.py:14-34</code>; <code>sglang_omni/comm/<wbr>engine.py:327-393</code>; <code>sglang_omni/pipeline/stage/<wbr>runtime.py:665-682</code>.

## Step 5 · Read two independent measurements inside one wait

**One sentence.** Inside the server read, one CUDA IPC wait independently reports host waiting and a GPU-event interval; subtraction gives a diagnostic difference, not a sequential remainder.

### On the stage

- Step 4's `comm_stream_read.elapsed_ms` covers the whole server read. This step looks inside it at a separate `cuda_ipc_get_wait_copy.elapsed_ms`, constructed as 12 ms. The inner value is not the outer read's total duration.
- Two independent bars start at zero on the same millisecond scale. The blue host-wait bar grows to 12 ms; the orange GPU-event bar grows to 5 ms and stops. They are separate rows, not adjacent time segments.
- `host` is the CPU side of this inner wait. A `GPU event` places start and done marks on the GPU; `receiver_gpu_wait_copy_ms` measures the interval between those marks.
- `host_minus_receiver_gpu_ms = 12 − 5 = 7 ms` is an arithmetic difference between scalar fields. It does not place the GPU interval inside the host wait or after another interval.
- The difference is not proof of a host remainder, CPU compute time or GPU copying time.
- Every value is a constructed inner-wait example, not a captured CUDA IPC record.

### Formula and symbols

$$r=h-g$$

| Symbol | Meaning | Source |
|---|---|---|
| $h$ | Inner host wait, <code>cuda_ipc_get_<wbr>wait_copy.<wbr>elapsed_ms</code> | Constructed here, 12 ms |
| $g$ | GPU start/done event interval, <code>receiver_gpu_<wbr>wait_copy_ms</code> | Constructed here, 5 ms |
| $r$ | Scalar difference, <code>host_minus_<wbr>receiver_gpu_ms</code> | Calculated in this step |

### The numbers on the stage

$$r=12-5=7\ \text{ms}$$

The code does not establish an ordering or containment relationship between $h$ and $g$. Their difference can be negative; it is not clamped into a nonnegative remainder. The code writes $g$ and $r$ only when GPU start and done events exist. On the thread-synchronize path, the record can also include `worker_queue_ms`, `worker_block_ms` and `worker_done_to_resume_ms`. `completion_mode=query_ready` does not produce those worker fields. Missing events do not become a fake zero difference.

### Next

These fields describe local measurements, but an optimization still needs a fair comparison. The next step fixes inputs, seed, hardware and warmup while changing only partial start.

Sources: `sglang_omni/relay/cuda_ipc.py:526-581`; `sglang_omni/profiler/comm_trace.py:19-24`.

## Step 6 · Change only partial start

**One sentence.** Both A/B sides keep the same inputs, seed and measurement counts while changing only whether the talker starts after 5 thinker chunks instead of the complete input.

### On the stage

- `Partial-start` starts the talker when part of the prefix is ready, without waiting for the whole thinker input. B sets the threshold to 5 chunks; A disables the feature.
- The two labels are two server launches on the same host and model: launch 1 runs A's flags, the server restarts, and launch 2 runs B's flags. The flag never flips inside a running server.
- Blue marks unchanged work, and orange marks B's changed setting. Both sides also keep the same sampling method and generated-token limit, detailed below.
- The stage's practice runs are the script's `warmup`: uncounted requests that fill caches and finish first-run setup. Each prompt gets 2 practice runs and then 5 measured repeats.
- The short prompt has 7 English words, and the medium prompt has 34. Each label uses both, so it discards $2\times2=4$ warmups and keeps $2\times5=10$ measured results.
- The stage shows no winning result because the repository script does not include a fixed set of outputs.

### Formula and symbols

$$N_{\mathrm{warm}}=p\times w,\qquad N_{\mathrm{kept}}=p\times r$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | Prompts per label | `PROMPTS`: short and medium, 2 |
| $w$ | Warmups per prompt | `--warmup` default, 2 |
| $r$ | Measured repeats per prompt | `--repeats` default, 5 |
| $N_{\mathrm{warm}}$ | Warmups discarded per label | Calculated here |
| $N_{\mathrm{kept}}$ | Measured results kept per label | Calculated here |

### The numbers on the stage

$$N_{\mathrm{warm}}=2\times2=4,\qquad N_{\mathrm{kept}}=2\times5=10$$

Warmup and measured requests reuse seed 1000, reducing cold-start and sampling differences between A and B. `max_tokens 256` caps generated tokens rather than input length. The seed controls sampling choices but does not guarantee identical outputs under concurrent scheduling. Every measured result remains in the JSON instead of leaving only an average. The output also records the label, base URL, sampling parameters and available fingerprint fields for checking conditions.

### Next

The protocol leaves 10 measured TTFT values. The next step reads mean, min, max and stdev so one slow run cannot hide inside an average.

Sources: `benchmarks/eval/benchmark_omni_streaming_ttft.py:11-25,59-69,73-95,126-145,224-283,316-365`.

## Step 7 · Keep the spread beside the mean

**One sentence.** One 2.6-second run makes this five-run mean 1.60 seconds; min, max and stdev make that slow run visible again.

### On the stage

- The five bars share one time scale. The four faster runs are 1.3, 1.4, 1.3 and 1.4 seconds, and the orange run is 2.6 seconds.
- One clock sweeps up the shared scale; each bar stops when the clock reaches its run, so the 2.6-second run keeps growing after the other four stop.
- Their sum is 8.0 seconds, giving a mean of 1.60 seconds. The distances on the stage show all four faster runs below that mean.
- `Min=1.30` and `max=2.60` show the endpoints. The maximum is twice the minimum.
- `Stdev`, also written σ, describes spread around the mean. Population means all 5 runs are included. The values 0.3, 0.2, 0.3, 0.2 and 1.0 seconds are the runs' distances from the 1.60-second mean. The script uses `statistics.pstdev`, giving about 0.502 seconds.
- These are five constructed results for one prompt, not a mixture of Step 6's two prompts and not measurements.

### Formula and symbols

$$\bar t=\frac{1}{n}\sum_{i=1}^{n}t_i,\qquad \sigma=\sqrt{\frac{1}{n}\sum_{i=1}^{n}(t_i-\bar t)^2}$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_i$ | TTFT in run $i$ | Five constructed values in this step |
| $n$ | Number of results | 5 in this step |
| $\bar t$ | Mean TTFT, `ttft_mean` | Calculated here |
| $\sigma$ | Population standard deviation, `ttft_stdev` | `statistics.pstdev` |

### The numbers on the stage

$$\bar t=\frac{1.3+1.4+1.3+1.4+2.6}{5}=\frac{8.0}{5}=1.60\ \text{s}$$

The deviations are $-0.3,-0.2,-0.3,-0.2,1.0$ seconds, with squared deviations summing to $1.26$:

$$\sigma=\sqrt{\frac{1.26}{5}}=\sqrt{0.252}\approx0.502\ \text{s}$$

Derived · not drawn: the four faster runs average $5.4\div4=1.35$ seconds, which the overall mean alone cannot show.

Mean, min, max and stdev do not replace individual `per_run` records. These five constructed values provide no confidence interval or significance test. A real comparison also keeps each run's conditions and variability.

### Next

The last step assembles the evidence a fair comparison needs and returns to Step 1's question: which wait actually became shorter?

Sources: `benchmarks/eval/benchmark_omni_streaming_ttft.py:245-296,354-365`; `Awesome-ML-SYS-Tutorial/sglang/sglang-omni/batch.md:221-227`.

## Step 8 · Attribute the GPU move with a new comparison

**One sentence.** Step 1 needs a new A/B of the two GPU placements with per-run waits to locate the changed wait; Steps 6–7 demonstrate protocol with partial-start and do not explain PR #1235.

### On the stage

- The opening statements answer Step 1's question. Public p90 runs aggregate many requests and cannot locate the internal wait that changed. A new A/B of those same two placements, with per-run waits under the same conditions, could locate that wait.
- `SAME INPUT` preserves prompts, sampling and input/output lengths so the two placements perform the same work. The source uses a seed to control sampling choices.
- `SAME CONDITIONS` preserves hardware, configuration and practice runs so an environment change cannot hide inside the placement's effect. Practice runs are the script's warmup.
- The orange `RECORD EACH RUN` card is additional required instrumentation, not a claim about fields the TTFT script already stores. Its current `RunResult` contains TTFT, total seconds, audio-chunk count and status code. A placement comparison also needs input/output lengths and, when measured, stalls and host/GPU fields for each run. Aligning client and server records across processes remains outside this chapter.
- `VALID RESULTS` first checks completion, then transcribes the generated audio and counts word errors. Voice match compares the speaker with the input reference audio. Other workloads can check answer accuracy. Performance numbers do not replace these checks, and the mean and spread remain beside them.
- `AR` is the loop that generates tokens one by one. The `encoder` turns reference audio into numeric features the model can read. They are two places to inspect in the next chapter, not a new sequential pipeline in this picture.

### Formula and symbols

$$\Delta\bar T_{\mathrm{placement}}=\bar T_{\mathrm{beside}}-\bar T_{\mathrm{own}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $\bar T_{\mathrm{beside}}$ | Mean per-run TTFT with the talker beside the thinker | New placement A/B required; unassigned |
| $\bar T_{\mathrm{own}}$ | Mean per-run TTFT with the talker on its own GPU | New placement A/B required; unassigned |
| $\Delta\bar T_{\mathrm{placement}}$ | Mean first-audio wait saved by the own-GPU placement | Calculate only after that new experiment |

### The numbers on the stage

This step invents no placement A/B output and leaves $\Delta\bar T_{\mathrm{placement}}$ unassigned. The public p90 aggregates from Step 1 are not substituted into this formula. Steps 6–7 use partial-start to teach controls and spread; their example does not measure GPU placement and cannot attribute PR #1235. Requests within one run share queues and the environment, so they do not provide the same number of independent experiment repeats.

### Next

Chapter 9 inspects AR and the encoder: whether a cache avoids repeated work, asynchronous decode removes waiting, and CUDA graphs reduce launch work. This chapter does not claim those mechanisms already help.

Sources: <code>benchmarks/eval/<wbr>benchmark_omni_streaming_ttft.py:<wbr>73-82,354-365</code>; <code>docs/developer_reference/<wbr>omni_offline_bench.md:<wbr>310-379,435-443</code>; `Awesome-ML-SYS-Tutorial/sglang/sglang-omni/batch.md:221-235`; `docs/plan-omni.md`, Chapter 9.
