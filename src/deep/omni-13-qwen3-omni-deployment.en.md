## Step 1 · Follow one request before counting processes

> **In one line:** A constructed image-and-audio request produces text through six stages in one `pipeline` process; `text-only` limits the output, not the input modalities.

### On the stage

- A stage is one job in the request's path. A process is the program that runs stages. The constructed request R contains an image, audio and a question, and asks only for text.
- The text-only walk reveals R's jobs in order. `preprocessing` prepares the request. `image_encoder` turns the image into features, and `audio_encoder` does the same for sound. `mm_aggregate` joins the features. `thinker` writes answer tokens, and `decode` turns those tokens into text.
- Only after those jobs appear does the count arrive: `4 + 2 = 6 stages` share one `pipeline` process on one GPU. Text-only describes the output. R still uses image, audio and text input.
- Default speech then adds sound output. Its thinker joins the inputs without a separate `mm_aggregate`; `decode` returns text, `talker_ar` writes sound codes and `code2wav` turns codes into sound. Its seven stages use seven processes on two GPUs.
- The blue shared realtime panel appears last and receives Chapter 12's handoff. `dialog` controls the session, and there is no `decode`. Its seven stages use seven processes on one GPU. `max_sessions` is a required cap on open sessions.

### The request and process counts on the stage

| Text-only stage | Job for request R |
|---|---|
| `preprocessing` | Prepare the image, audio and question |
| `image_encoder` | Turn the image into features |
| `audio_encoder` | Turn the sound into features |
| `mm_aggregate` | Join the features |
| `thinker` | Write answer tokens |
| `decode` | Turn answer tokens into text |

| Profile | Stages and work | Processes and GPUs |
|---|---|---|
| Text-only HTTP | 6, ending in text | 6 in one `pipeline` process; 1 GPU |
| Default-speech HTTP | 7, ending in text and sound | 7, one per stage; 2 GPUs |
| Shared realtime | 7, with `dialog` and no `decode` | 7, one per stage; 1 GPU |

The default-speech sum is `4 + 1 + 2 = 7`: four stage processes on GPU 0, one on GPU 1 and two on CPU. The shared realtime sum is `5 + 2 = 7`: five on GPU 0 and two on CPU. These are startup shapes, not measured utilization.

### Boundaries and sources

The text-only route and process grouping come from `sglang_omni/models/qwen3_omni/config.py:136-147,257-265,412-422`; both HTTP modes accept multimodal input (`docs/cookbook/qwen3_omni.md:206-208`). Default speech comes from `config.py:268-318,425-452`. The shared session stage list comes from `config.py:524-604`. Its session class selects the realtime deployment factory and requires `max_sessions` at `config.py:607-622`; `sglang_omni/models/qwen3_omni/realtime.py:12-19` applies that value as the connection cap. The counts exclude the HTTP server and coordinator.

### Next

Step 2 follows one multimodal request through the text-only and default-speech HTTP routes. It opens with a five-axis map, then shows where the inputs join and when the speech stages run. Chapter 12's clocks stay with the shared realtime profile.

## Step 2 · Join inputs, then choose outputs

> **In one line:** The same request joins its active inputs at `mm_aggregate` or inside thinker, and audio output adds talker and code2wav.

### On the stage

- The opening map puts this step at `1 of 5 · route`. The later axes are placement in Steps 3–5, precision in Step 6, capacity in Steps 7–8, and evidence in Steps 9–10. Phones keep the axis names and details but omit those step ranges.
- Constructed request R has text, image and audio input. `modalities` lists only the requested output kinds; its public default is `["text"]`.
- In the text-only alternative, blue arrows carry all three active input branches into `mm_aggregate`. That stage waits for the active branches and merges them, then thinker runs and decode returns text.
- In the speech alternative, the same three arrows enter thinker. The speech graph has no separate `mm_aggregate`; thinker owns the same wait-and-merge operation. With text output, talker and code2wav stay skipped.
- Adding `"audio"` changes only the requested output. The existing blue thinker-to-decode route stays, while the orange thinker-to-talker and talker-to-code2wav branch appears.
- Desktop keeps both deployment alternatives on screen. Phone uses the same panel in sequence and closes with the two join owners. The drawing covers thinker's input join and output route, not talker's separate early-input projections.

### The routes on the stage

| Server and requested output | Input join owner | Terminal stages |
|---|---|---|
| Text-only, text | `mm_aggregate` | `decode` |
| Speech, text | `thinker` | `decode` |
| Speech, text and audio | `thinker` | `decode` and `code2wav` |

`mm_aggregate` is a joining stage, not another model. In the text-only graph it owns `wait_for` and `merge_for_thinker`. The speech graph moves those two settings onto thinker. The code predictor remains inside `talker_ar`, so it does not add an eighth stage.

### Sources

Input routing and join ownership: `sglang_omni/models/qwen3_omni/config.py:52-189`. Output routing and terminal stages: `sglang_omni/models/qwen3_omni/config.py:212-302` and `sglang_omni/models/qwen3_omni/request_builders.py:200-261`. Code predictor placement is explicit in `sglang_omni/models/qwen3_omni/placement.py:37-40`. Request behavior: `docs/basic_usage/omni.md:22,154-170,199-200,359,386-395` and `docs/cookbook/qwen3_omni.md:206-208`.

### Next

Once audio activates the talker, its GPU placement changes the first audio wait.

## Step 3 · Two TP ranks, then explicit rulers

> **In one line:** TP2 runs one thinker through two processes on GPUs 4 and 5; only the talker moves to GPU 2, and each workload uses a labelled ruler.

### On the stage

- The public H200 experiment uses TP2: two TP processes run one thinker together, not two thinkers. Rank 0 is the leader on GPU 4 and rank 1 is the follower on GPU 5. Only the leader accepts external requests and sends results to other stages. The follower reads work through the internal work queue and has no external I/O on this slide. This is the same route as Omni Ch. 2 Step 9; later exchanges of partial results are not drawn.
- Code2wav stays with rank 1 on GPU 5. The shared talker uses GPU 4 and waits for the current thinker turn; only the talker moves to GPU 2 for isolation. Both TP ranks and code2wav keep their positions. Step 7's `r0/r1` belong to talker + code2wav replica pairs, not these TP ranks.
- First audio is the first returned audio chunk, not proof of acoustic playback. The p90 marker has 90% of measured waits at or below it; p50 has 50%. Each marker is the mean of two measured summary values. The p90 and p50 markers do not identify one request's trace.
- The concurrency-8 rows share a 0–11 second ruler. Both start at zero. The mean-of-two p90 first-audio markers are 2.680 and 1.439 seconds. The mean-of-two p50 request-end markers are 10.0475 and 9.1875 seconds. These end markers use end-to-end latency, the time from request start to request completion.
- The concurrency-1 panel uses a separate 0–120 index ruler, with shared = 100 for each metric. First audio falls to index 70.5, from a mean of 0.4885 to 0.3445 seconds. Request end rises to index 114–117. The source does not publish the absolute single-stream total seconds, so the stage does not place that total on a seconds ruler.
- With one request in flight, there is no contention to escape. The thinker-to-talker handoff also crosses a device boundary after isolation. PR #1235 names that handoff as part of the 14–17% total-time increase; it does not publish a finer latency decomposition.

### Formula

$$
\overline{F}=\frac{F_1+F_2}{2},\qquad \overline{E}=\frac{E_1+E_2}{2}
$$

$$
\overline{U}=\frac{U_1+U_2}{2},\qquad I_F=100\frac{\overline{U}_{alone}}{\overline{U}_{shared}},\qquad I_E=100+r
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $F_1,F_2$ | Two concurrency-8 p90 first-audio summaries | seconds | PR #1235 placement runs |
| $E_1,E_2$ | Matching concurrency-8 p50 end-to-end summaries | seconds | PR #1235 placement runs |
| $U_1,U_2$ | Two single-stream TTFA values, with no percentile claimed | seconds | PR #1235 single-stream runs |
| $\overline{F}$ | Mean of two first-audio summaries | seconds | This step |
| $\overline{E}$ | Mean of two request-end summaries | seconds | This step |
| $\overline{U}$ | Mean of two single-stream TTFA values | seconds | This step |
| $I_F$ | Isolated first audio as an index, shared = 100 | 70.5 | This step |
| $r$ | Published single-stream total-time increase | 14–17% | PR #1235 |
| $I_E$ | Isolated request-end index, shared = 100 | 114–117 | This step |

### The numbers on the stage

Concurrency 8 places these markers on the same seconds ruler:

$$
\overline{F}_{shared}=(2.697+2.663)\div2=2.680\ \text{s},\qquad
\overline{F}_{alone}=(1.463+1.415)\div2=1.439\ \text{s}
$$

$$
\overline{E}_{shared}=(10.043+10.052)\div2=10.0475\ \text{s}
$$

$$
\overline{E}_{alone}=(8.937+9.438)\div2=9.1875\ \text{s}
$$

The first-audio reduction is $(1-1.439\div2.680)\times100\%\approx46\%$. The stage keeps the raw pairs beside the markers so each mean can be checked.

Concurrency 1 gives these first-audio means and normalized indices:

$$
\overline{U}_{shared}=(0.484+0.493)\div2=0.4885\ \text{s},\qquad
\overline{U}_{alone}=(0.346+0.343)\div2=0.3445\ \text{s}
$$

$$
I_F=100\times0.3445\div0.4885\approx70.5,\qquad I_E=100+(14\text{ to }17)=114\text{–}117
$$

The two workloads deliberately use different, labelled rulers. The chapter does not convert the single-stream index into invented seconds or combine it with the concurrency-8 measurements.

### Boundaries and sources

PR #1235 reports 16 requests per arm at concurrency 8, interleaved arms and one server running at a time. Its table supplies the four p90 first-audio values and the four p50 end-to-end values used above. It also reports the single-stream TTFA pairs and the relative 14–17% total-time increase. For these benchmark rows, the PR does not report successful/total counts, non-empty sample counts or null/infinity handling; the single-stream sample count is also not reported. The separate 8/8 smoke test is not substituted for those missing boundaries.

The two p50 end-to-end changes are −11.0% and −6.1%. Both directions agree, but PR #1235 places each delta inside the host's calibrated 10–30% noise band. The stage preserves that caveat instead of claiming a firm end-to-end win. The pinned tuning guide publishes the rounded ranges and the same measurement boundary (`docs/cookbook/qwen3_omni/tuning.md:52-69`). The TP route follows Omni Ch. 2 Step 9 and `sglang_omni/pipeline/mp_runner.py:449-530`, `stage_workers.py:886-903`, and `docs/developer_reference/config.md:369-381`. Only the internal work queue is shown; the model's later partial-result exchanges are outside this slide. These are H200, thinker-TP2 public experiments. Step 10 instead starts with TP1, one thinker process. That is a different topology: the TP2 measurements do not show whether TP1 is better, so Step 10 needs a new A/B comparison.

### Next

The next step leaves these H200 TP2 measurements and starts a new H100 TP1 colocated example. It packs all five GPU stages onto one card and accounts for their declared memory shares.

## Step 4 · One whole-card denominator and the 73% AR budget

> **In one line:** AR means auto-regressive generation; every percentage uses the whole H100, and the thinker's 78% splits into 73% for its AR-stage budget and five points for encoder headroom.

### On the stage

- This is a new constructed H100 TP1 colocated example, separate from Step 3's H200 TP2 measurements. AR means auto-regressive: each new token or code is computed using earlier ones. Every percentage has the same denominator, the whole physical H100, rather than one stage's allocation.
- The thinker declares 78% for its whole stage. That declaration becomes a 73% effective AR-stage budget plus five whole-card percentage points of encoder headroom. The AR-stage budget covers weights, working memory and KV cache; the source supplies no measured split among them.
- The first branch row describes this config: `thinker.engine.mem_fraction_static` is unset, so the factory derives 73%. The second row lists alternative explicit settings, not this config: an explicit 0.78 matches the declared stage budget, keeps AR at 78% and skips the reserve; an explicit 0.73 conflicts with the declared 0.78 and is rejected. Five percentage points means five of the card's 100 equal shares, not 5% of 78%.
- `image_encoder` and `audio_encoder` each declare 2% for that encoder's own weights and working memory. `talker_ar` declares 10% for speech-code weights, working memory and KV. `code2wav` declares 2% for codec weights and working memory.
- `encoder_mem_reserve` is headroom for encoder work outside thinker AR. It is separate from the two encoder stages' own 2% + 2% declarations. The remaining 6% has no declared stage content and is not measured free memory.
- On phones, abbreviated row labels retain the same stages, percentages and contents. The table labels these as budget contents, not measured usage.

### Formula

$$
A=F-E
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $A$ | Effective AR-stage budget for thinker weights, working memory and KV | 0.73 | This step |
| $F$ | Declared budget for the whole thinker stage | 0.78 | H100 BF16 config |
| $E$ | Encoder headroom subtracted before AR sizing | 0.05 | Thinker factory default |

### The numbers on the stage

$$
A=0.78-0.05=0.73=73\%
$$

The subtraction uses fractions of the whole card, so it removes five percentage points rather than 5% of 78%. The declared stage total remains `2 + 2 + 78 + 10 + 2 = 94%`. Splitting 78% into 73% and 5% does not add another 5% to the card. The remaining `100 − 94 = 6%` is outside these declarations, not a measured free-memory reading.

### Boundaries and sources

The config values come from `examples/configs/qwen3_omni_colocated_h100_bf16.yaml:7-20`. `gpu_memory_fraction` is a per-stage-rank fraction of total physical GPU memory (`sglang_omni/config/schema.py:443-448`). The reserve mechanism is in `sglang_omni/models/qwen3_omni/stages.py:155-215,1230-1243,1358-1373`; encoder headroom is described in `backend/server_args_builder.py:176-210`, where `backend/` abbreviates sglang_omni/scheduling/sglang_backend/. With no explicit `thinker.engine.mem_fraction_static`, the factory derives 73%. An explicit 0.78 matches the stage declaration, keeps AR at 78% and skips the reserve; an explicit 0.73 differs from the declared 0.78 and is rejected (`tests/unit_test/qwen3_omni/test_sglang_ar_budget.py:491-511,540-562`). A byte-sized KV declaration skips the fraction adjustment (`stages.py:1384-1402`).

Upstream SGLang documents `mem_fraction_static` as the static-allocation fraction for model weights and the KV cache pool (`python/sglang/srt/arg_groups/fields/schedule.py:27-30`, SGLang 0.5.23). Omni's colocated path also passes 0.73 as the effective AR-stage total; its KV configurator subtracts measured process and stage allocations from that total (`sglang_omni/model_runner/sglang_model_runner.py:229-237`). The source does not publish a weights/working-memory/KV split for this slide, so the stage names the covered categories without assigning separate GB values to them.

Off the stage, this colocated layout permits only TP 1. A worker is the group of processes running this deployment. One colocated worker cannot add process replicas for a stage; extra copies must run as separate workers behind a router. Every GPU stage declares a budget (`sglang_omni/models/qwen3_omni/placement.py:55-60,84-108,122-187`).

### Next

The next step tests a separate video example in GB and asks whether it fits on one card.

## Step 5 · Lower the context cap until the BF16 bound fits

> **In one line:** Rounded to one decimal, the current after-move account is `80.9 − 80 = 0.9 GB over`, so the default two-GPU layout still does not fit; capping context at 32,768 leaves 77.745728 GB and 2.254272 GB free in this lower-bound example.

### On the stage

- The opening leads with the rounded constructed judgment `80.9 − 80 = 0.9 GB over`. This is the current 65,536-token example after the talker moves to GPU 1. The default two-GPU layout still does not fit this account.
- The full backreference is Learning SGLang Ch. 19 Step 4. Its previous 32,768-token video-test minimum totals 85.7 GB before the move, greater than the 80 GB card, so the talker moves to GPU 1. That earlier `85.7 > 80` before-move account is distinct from this step's current `80.9 > 80` after-move account.
- The constructed card has 80 GB. The context cap is the token limit used to size this KV example. The current default is 65,536 tokens from the Instruct checkpoint's context, following PR #2735. Learning SGLang Ch. 19 Step 1 supplies 30.5B saved thinker weights at 2 B each, giving 61.0 GB.
- Learning SGLang Ch. 19 Step 4 supplies the KV layout: `48 layers × 4 head groups × 128 values × 2 (K, V) × 2 B = 98,304 B per token`. This lower-bound ledger rounds that exact layout down to `96,000 B = 96 KB per token` and uses `1 GB = 1,000,000 KB`; it does not claim a byte-exact measurement.
- Step 4 supplies video reserve 4.0 GB, other stages 4.8 GB, held back 4.8 GB and talker 8.0 GB. Together with the 61.0 GB weights, they make 82.6 GB before KV. The held-back entry is included once, not subtracted again.
- The panels show KV results rather than expanding `tokens × 96 KB`; those products are below. The current-default KV entry is 6.291456 GB, its before total is 88.891456 GB and moving the talker leaves 80.891456 GB, exactly 0.891456 GB over. The chosen-fix panel reuses the previous 32,768-token cap. Its KV entry falls by 3.145728 GB, leaving 77.745728 GB and 2.254272 GB free.
- All four bars use the same 0–90 GB scale and the same 80 GB dashed card line. Blue stays on GPU 0, orange is the talker and red is overflow. The closing line carries the 32,768-token cap to Step 10; each checkpoint still needs its own memory check and readiness result.

### Formula

$$
\begin{gathered}
K_{layout}=L\times H_{kv}\times d\times2\times b=98{,}304\ \mathrm{B}\\
k=96\ \mathrm{KB}=96{,}000\ \mathrm{B}\le K_{layout}\\
B=W+V+O+H+X\\
K_n=n\times k\times10^{-6}\ \mathrm{GB}
\end{gathered}
$$
$$
\begin{gathered}
T_n=B+K_n\\
S_n=T_n-X\\
D_n=S_n-C
\end{gathered}
$$

| Symbol | Meaning, size and source |
|---|---|
| $L$ | Thinker layers: 48, from Learning SGLang Ch. 19 Step 4's `OMNI_LAYERS`. |
| $H_{kv}$ | K/V head groups per layer: 4, from Ch. 19 Step 4's `OMNI_KV_HEADS`. |
| $d$ | Saved values per head group: 128, from `HEAD_DIM`. |
| $b$ | Bytes per BF16 value: 2 B, from `BYTES` and `16 bits ÷ 8`. |
| $K_{layout}$ | Exact bytes for one token's K and V across all layers: 98,304 B from $L\times H_{kv}\times d\times2\times b$. |
| $k$ | Rounded rate used by this lower-bound ledger: 96 KB = 96,000 B per token, rounded down from $K_{layout}$; `1 GB = 1,000,000 KB`. |
| $B$ | Shared total before KV: 82.6 GB from $W+V+O+H+X$. |
| $W$ | Thinker weights: 61.0 GB from `30.5B × 2 B`. |
| $V$ | Video encoder reserve: 4.0 GB from `5% × 80 GB`. |
| $O$ | Other stages: 4.8 GB from `(2% + 2% + 2%) × 80 GB`. |
| $H$ | Held back outside declarations: 4.8 GB from `6% × 80 GB`. |
| $X$ | Talker: 8.0 GB from `10% × 80 GB`. |
| $n$ | Token limit: 65,536 from the current default or 32,768 for the chosen fix. |
| $K_n$ | KV cache at limit $n$: 6.291456 or 3.145728 GB from $n\times96\ \mathrm{KB}$. |
| $T_n$ | Total before the move: $B+K_n$, 88.891456 or 85.745728 GB. |
| $S_n$ | What remains after the move: $T_n-X$, 80.891456 or 77.745728 GB. |
| $C$ | H100 capacity in this example: 80 GB from Learning SGLang Ch. 19 Step 4. |
| $D_n$ | Remaining demand minus card capacity: +0.891456 GB overflows; −2.254272 GB fits in this lower-bound arithmetic. |

### Worked numbers behind the stage

Here `30.5B = 30.5 × 10^9 weights`, and `2 B` means two bytes per BF16 weight, so `30.5 × 2 = 61.0 GB`. The four other inputs are `5% × 80 = 4.0 GB`, `(2% + 2% + 2%) × 80 = 4.8 GB`, `6% × 80 = 4.8 GB` and `10% × 80 = 8.0 GB`.

- Current default, $n=65{,}536$: `K_n = 65,536 × 96 KB = 6.291456 GB` and `T_n = 82.6 + 6.291456 = 88.891456 GB`.
- After the current move: `S_n = 88.891456 − 8 = 80.891456 GB` and `D_n = 80.891456 − 80 = 0.891456 GB`, so it still overflows. Rounded to one decimal, this is the stage's `80.9 − 80 = 0.9 GB over`.
- Chosen fix, $n=32{,}768$: `K_n = 32,768 × 96 KB = 3.145728 GB`. Halving the cap removes `6.291456 − 3.145728 = 3.145728 GB`.
- Apply that reduction after the move: `80.891456 − 3.145728 = 77.745728 GB` and `80 − 77.745728 = 2.254272 GB free`.

The 4.8 GB held-back entry is already inside $B=82.6$ GB. The after-move subtraction removes only $X=8.0$ GB; $H$ remains inside $S_n$ and is not subtracted again. Before the move, the default and fixed examples total 88.891456 and 85.745728 GB. The fixed panel's after total is also `85.745728 − 8 = 77.745728 GB`.

### Boundaries and sources

The values come from `src/omni/numbers.ts`, which imports the checkpoint weight count and KV layout from `src/numbers.ts`. Learning SGLang Ch. 19 Step 1 sums 30.5B thinker parameters from the Instruct checkpoint's tensor shapes and stores them as BF16, two bytes each. Learning SGLang Ch. 19 Step 4 derives the exact 98,304-byte KV layout and supplies the previous 32,768-token tutorial snapshot. That step's video-test minimum totals 85.7 GB before the move, so its talker moves to GPU 1. This step deliberately converts the KV layout to a smaller 96,000-byte teaching rate before applying decimal `1 GB = 1,000,000 KB`, so every resulting total remains a lower bound rather than a byte-exact total. Since PR #2735, SGLang-Omni takes the thinker limit from the checkpoint context by default; the Instruct checkpoint uses 65,536 tokens. The 80 GB card and all four shared GB inputs are constructed from Step 4's percentages, not measured occupancy. These are configuration lower bounds, not measured peak-memory occupancy or proof that either checkpoint runs.

### Next

The next step compares checkpoint precision. Step 10 later reuses this 32,768-token cap and checks both checkpoints before their A/B timing.

## Step 6 · Quantization scope, not a memory total

> **In one line:** The table names each component's parameters and the weights each checkpoint quantizes; it does not turn those bits into a GB total.

### On the stage

- A weight is one saved model number, and a bit is one 0 or 1. `P` is the rounded weight count, with Learning SGLang Ch. 19 Step 1 named onstage as its source. Every component uses 16 bits under BF16.
- The component rows appear first. The FP8 column then marks selected thinker and talker weights as 8 bits, with the audio encoder, image encoder and code2wav excluded at 16 bits. A separate scope row names the output, per-token number lists (embeddings), number rescaling (normalization) and gate in plain words. The gate picks a small model piece and stays a 16-bit float under INT4, while the other scope-row tensors stay BF16; its INT4 cell therefore says `gate: float; others: BF16`. The INT4 column marks only thinker layers as 4 bits; talker, the encoders and code2wav stay at 16-bit BF16.
- The next phase narrows INT4 to `thinker.model.layers`, with 128 weights per group and `mlp.gate` still at 16 bits. The table therefore does not claim that all 30.5B thinker parameters are INT4.
- A later phase repeats Step 5's BF16 thinker KV layout on desktop: `48 × 4 × 128 × 2 × 2 B = 98,304 B/token`. Phones state that KV and working memory are separate runtime budgets instead of repeating the arithmetic. Working memory is temporary space used while the model runs, so the table has no GB total.
- Both layouts compare `30.5B ≈ 9 × 3.3B` to give the two largest counts a relative size. Desktop keeps the decision boundary in a final footnote; phones put `no GB total or winner` in the title. There is no measured precision winner. Step 10 separately requires independent fit, readiness, output-quality and local A/B checks.

### Formula and symbols

$$B_w^{\mathrm{nominal}}=\frac{p_w}{8}$$

| Symbol | Meaning | Source |
|---|---|---|
| $p_w$ | Bits used for one selected weight | 16 under BF16, 8 on FP8-selected weights, 4 on INT4-selected weights |
| $B_w^{\mathrm{nominal}}$ | Nominal payload bytes for that selected weight, before scales, packing or metadata | Unit conversion only |

This formula converts one selected weight's nominal payload. Quantization scales, packing and other metadata sit outside it. The formula does not sum a component, a loaded stage or a running server.

### The numbers on the stage

| Component | Rounded parameters | BF16 | Native FP8 | AutoRound INT4 |
|---|---:|---:|---:|---:|
| Thinker, including output layer | 30.5B | 16 | 8 on selected weights | 4 on transformer layers only |
| Talker + code predictor | 3.3B | 16 | 8 on selected weights | 16, BF16 |
| Output, per-token number lists (embeddings), number rescaling (normalization) and `mlp.gate` (picks a small model piece) | included in the two rows above | 16 | 16, excluded | gate: 16-bit float; other tensors: BF16 |
| Audio encoder | 0.65B | 16 | 16, excluded | 16, BF16 |
| Image encoder | 0.54B | 16 | 16, excluded | 16, BF16 |
| code2wav | 0.22B | 16 | 16, excluded | 16, BF16 |

A parameter is one saved weight. The rounded parameter counts come from `OMNI_PARAMS_B`, counted from checkpoint tensor shapes in Learning SGLang Ch. 19 Step 1. The stage also shows `30.5B ≈ 9 × 3.3B`. The BF16 thinker KV example remains `48 × 4 × 128 × 2 × 2 B = 98,304 B` for each token on desktop; phones keep the separate-budget statement instead of repeating that arithmetic. This is a BF16 layout, not a claim about another checkpoint's KV or total memory.

### Derived · not drawn

The nominal payload conversion gives `16 ÷ 8 = 2 B` for a BF16 weight, `8 ÷ 8 = 1 B` for an FP8-selected weight and `4 ÷ 8 = 0.5 B` for an INT4-selected weight. Quantization scales, packing and other metadata are outside these values, and they are not summed.

The FP8 checkpoint's `quantization_config.ignored_layers` excludes `thinker.visual`, `thinker.audio_tower`, `code2wav`, `lm_head`, layernorms, `mlp.gate`, `_norm`, `embed_tokens` and `codec_embedding`. The INT4 checkpoint sets `block_name_to_quantize: "thinker.model.layers"` and `group_size: 128`; its `extra_config` keeps `mlp.gate` at 16-bit floats. These exceptions explain why the table says selected weights rather than whole components.

### Boundaries and sources

The cookbook prints approximate 60, 40 and 30 GB claims without defining whether they mean weights alone, loaded stages, runtime peak or whole-server footprint. This chapter does not use those claims as a budget or a precision recommendation (`docs/cookbook/qwen3_omni.md:181-200`). BF16 remains the default, and native FP8 uses the checkpoint's own precision config rather than `--dtype fp8` (`docs/cookbook/qwen3_omni.md:153-169`; `sglang_omni/models/weight_loader.py:19-42`). The compatibility matrix remains unchanged (`docs/cookbook/qwen3_omni.md:25-44`).

Quantization scopes come from the pinned [FP8 checkpoint config](https://huggingface.co/marksverdhei/Qwen3-Omni-30B-A3B-FP8/blob/042db39a102171d5994b72ab717fade92e80061a/config.json) and [INT4 checkpoint config](https://huggingface.co/Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound/blob/c3ef7bbf0b9d866866136c1d08b6314d27f7e151/config.json). The chapter reports no local memory, speed or output-quality measurement.

### Next

Step 7 changes capacity rather than precision: replica2 adds one talker/code2wav pair, and each talker keeps its 32-request running cap.

## Step 7 · Add one speech pair

> **In one line:** Replica2 adds a second talker/code2wav pair while every talker keeps the same 32-request running cap.

### On the stage

- The running cap is the most requests a stage may process at once. It is a scheduler limit, not a measured completion rate.
- Default speech keeps `image_encoder`, `audio_encoder`, thinker and code2wav on GPU 0. Its one talker uses GPU 1 and has a 32-request cap. Code2wav does not move to GPU 1 in this panel.
- A replica pair is one `talker_ar + code2wav` working together. Replica2 keeps both encoders and the thinker on GPU 0, then runs two pairs: `r0` is the first pair on GPU 1, and `r1` is the second pair on GPU 2. Each talker still has a 32-request cap.
- The two pairs configure room for requests; they do not measure completed requests per second.

### The numbers on the stage

| Deployment | Talker + code2wav processes | Running cap per talker |
|---|---:|---:|
| Default speech | 1 + 1 | 32 |
| Replica2 | 2 + 2 | 32 |

### Boundaries and sources

Off the stage, the thinker default is 64 running requests. The process total is `5 unchanged + 2 talker_ar + 2 code2wav = 9`; the unchanged five are preprocessing, image encoder, audio encoder, thinker and decode. Each replica GPU declares `12.3% + 1.4% = 13.7%` for talker and code2wav. These facts do not appear on this slide.

Caps come from `sglang_omni/models/qwen3_omni/stages.py:1276-1286` and `sglang_omni/models/qwen3_omni/config.py:37,454-496`. Placement, process counts and budgets come from `examples/configs/qwen3_omni_speech_replica2.yaml:1-42`. Default pairing keeps each request's code2wav stream on one GPU; a custom policy need not preserve `r0/r0` and `r1/r1` pairing.

### Next

The next step uses these two talkers to derive each code2wav process's own codec-state pool.

## Step 8 · Two independent codec pools and a full pool

> **In one line:** Two talkers make each code2wav process configure 64 slots. A full pool keeps the stream and switches it to stateless left-context decoding.

### On the stage

- A codec-state slot holds decoder state for one stream. Step 7 supplied the 32-request cap per talker.
- Default speech has one talker, so its code2wav process configures `32 × 1 = 32` slots in its own pool.
- In Replica2, both talkers feed each code2wav process's capacity calculation. Process `r0` configures `32 × 2 = 64` slots in its own pool. Process `r1` does the same in a separate pool. This sizes capacity; default pairing still routes each stream to only one code2wav process.
- The two pools are not one deployment-wide pool. They configure room, not twice the throughput.
- The constructed fallback starts when stream S's first codes find all 64 slots occupied. The scheduler accepts S and marks it stateless for life. It saves no decoder state between S's windows.
- S has already emitted 30 frames in the constructed later window. Two proportional bars show the 25 earlier frames it rereads and the 10 new frames. Together, 35 frames enter code2wav.
- Code2wav decodes all 35 frames. The scheduler discards the 25 old-frame outputs and sends only the 10 new-frame sounds as the next audio chunk. Rereading earlier frames can add work; this chapter has no measured latency cost or benefit.

### Formula

$$
Z=X\times Y,\qquad C=\min(L,E),\qquad I=C+N
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $Z$ | Configured codec-state slots per code2wav process | 64 | This step |
| $X$ | Running-request cap per talker | 32 | Step 7 |
| $Y$ | Talker process replicas | 2 | Step 7 |
| $C$ | Earlier frames reread by this stateless window | 25 | Calculated here |
| $L$ | Left-context cap | 25 | `code2wav_scheduler.py` factory default |
| $E$ | Frames S already emitted | 30 | Constructed example |
| $I$ | Total input frames in this window | 35 | Calculated here |
| $N$ | New frames in one chunk | 10 | Learning SGLang Ch. 20 Steps 1–3 |

### The numbers on the stage

$$
Z=32\times2=64,\qquad C=\min(25,30)=25,\qquad I=25+10=35
$$

$$
I-C=35-25=10
$$

The implementation returns no free slot as `None`, marks that stream stateless, and keeps serving it (`components/code2wav_scheduler.py:296-314`). With no codec slot, `context_frames` returns `min(left_context_size, emitted)`. The window decoder slices its result to the new frames before emitting audio (`code2wav_scheduler.py:867-928,999-1011`). These are source-derived mechanics, not a latency measurement.

### Boundaries and sources

Slot computation: `sglang_omni/models/qwen3_omni/config.py:468-476` and `tests/unit_test/qwen3_omni/test_colocation_config.py:177-203`. Each expanded stage instance resolves factory arguments independently (`sglang_omni/pipeline/mp_runner.py:160-177`; `sglang_omni/config/runtime.py:44-61`), and each scheduler constructs its own pool (`components/code2wav_scheduler.py:1284-1299`). Default pairing keeps each request's code2wav stream on one GPU; a custom policy need not preserve `r0/r0` and `r1/r1` pairing.

The 64/64 occupancy and S's 30 emitted frames are constructed inputs for this fallback example. The slots do not prove 64 sustainable streams or twice the throughput. Rereading can increase decode work, but the chapter reports no measured latency cost or benefit.

### Next

The next step gives the launch command and readiness chain, then plans a real-traffic A/B instead of treating these caps as results.

## Step 9 · Launch, readiness, then A/B

> **In one line:** Launch the replica2 config, let its two warmup requests finish in order, then start A/B only after readiness.

### On the stage

- The launch line runs `sgl-omni serve --config examples/configs/qwen3_omni_speech_replica2.yaml --port 8091`. Phones shorten the config's display name to `replica2.yaml`; they use the same command and port. The next line gives the chain: two `POST /v1/chat/completions` requests, two HTTP 200 results, `UP`, then A/B.
- The launcher sends each warmup with `modalities=["text","audio"]`, the same small image, one second of audio and a short instruction. Each token-generating stage produces at most eight new tokens. HTTP 200 means that request finished; it shows health, not speed.
- The launcher takes the warmup count from `max(process.num_replicas)`, which is 2 here. Warmup 1 must return HTTP 200 before warmup 2 starts. The first 200 leaves the server `STARTING`; only the second 200 makes it `UP`.
- A/B sends the same requests to both choices and changes one deployment choice. The measurement plan holds inputs, sampling, hardware and warmup fixed. Choice A keeps the first choice; choice B changes one thing.
- The benchmark client records first-audio and total-request wall time. The listener separately records playback stalls.
- The bottom timeline explains a stall. Ten 80 ms frames make one 800 ms chunk. Chunk 2 is first pending, then ready before chunk 1 ends. A late chunk 2 would leave a gap in playback.
- On phones, readiness, A/B and the listener clock take turns in one panel. Two lines below carry the chain forward; the last phase keeps `UP 2/2`, one changed choice, client first-audio and total time, and listener stalls.

### Formula

$$
D=N\times F
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $D$ | Playback time in one audio chunk | 800 ms | This step |
| $N$ | Frames in one chunk | 10 | Learning SGLang Ch. 20 Steps 1–3 |
| $F$ | Playback time per frame | 80 ms | Learning SGLang Ch. 20 Steps 1–3 |

### The numbers on the stage

$$
D=10\times80=800\ \text{ms}
$$

The 800 ms deadline is playback duration, not a measured code2wav compute budget. The pending and ready states form a constructed timing example.

### Off-stage procedure and sources

The launch command comes from the documented replica2 recipe (`docs/basic_usage/process_topology.md:230-231`). Before launching, inspect the configuration with `sgl-omni config resolve --config <config.yaml> --show config` (`process_topology.md:52-53`). The stage derives the request sequence from source; this chapter did not launch a local server or produce an HTTP result. Readiness is defined in `docs/cookbook/qwen3_omni.md:202-204` and <code>sglang_omni/models/qwen3_omni/<wbr>config.py:328-366</code>; its limited warm-up coverage is in `docs/basic_usage/omni.md:345-349`.

The launcher computes <code>num_replicas = max(<wbr>process.num_replicas)</code>, creates that many copies of the warmup request and sends them one at a time (<code>sglang_omni/serve/<wbr>launcher.py:552-605,761-770</code>). Consecutive admissions bind the replicas round robin, so two requests warm both replicas of the most replicated process. `send_warmup_requests` checks each response for HTTP 200 before starting the next request. `warm_up_server` sets `ServerStatus.UP` only after every request succeeds (`launcher.py:666-675`). A non-200 response stops startup instead of marking the server ready.

The documented SeedTTS sweep is a separate example from the stage. It uses concurrency 1 and 16 with five repeats at each level, giving `2 levels × 5 repeats = 10 runs per choice`. Here `c` means concurrency, the number of requests running together. Warmup runs are separate, and requests inside one run do not become independent experiment repeats, following Ch. 8 Step 8. Keep throughput, failure, memory and raw per-run records (`benchmarks/README.md:249-288`).

The benchmark client records request wall time (`benchmarks/metrics/performance.py:27-31`; <code>benchmarks/eval/<wbr>benchmark_omni_seedtts.py:371,398,408</code>). Ch. 12 Step 8's stop wait `L−S` and response wait `N−R` remain separate listener clocks. The shipped p99 boundary has 99% of measured requests at or below it. Report p99 only when the measured sample contains results from at least 100 requests; ten runs alone neither establish nor forbid that sample count (<code>benchmarks/eval/<wbr>benchmark_omni_seedtts.py:504-505,552-561</code>; `benchmarks/benchmarker/conditions.py:19-20,95-100`).

`--generate-only` saves audio and generation-speed records, including success and failure counts. It does not transcribe audio or compute WER or speaker similarity (`benchmarks/README.md:215-220,659`). Keep those completion records, then run transcription, WER and reference-based voice-match checks separately where applicable.

### Next

The final step starts a new constructed default-speech example on two GPUs with TP1, then applies this method to one eight-request BF16/FP8 comparison.

## Step 10 · Fit both checkpoints, then change precision only

> **In one line:** Plan both checkpoints' checks and fill explicit NOT-RUN A/B record templates; empty real records cannot choose a winner.

### On the stage

- This is a **new constructed default-speech example** on two GPUs. The thinker is one TP1 process on GPU 0, and the talker runs on GPU 1. TP1 means the thinker is not split across GPUs. Step 9 used replica2 on three GPUs; only its comparison method carries over. The new example keeps request IDs `R0…R7`, the 32,768-token context cap and `c = 8` fixed. Choice A uses BF16, and choice B uses the native FP8 checkpoint. Only the checkpoint changes.
- A blue outline marks the record changing in the current phase. The top line keeps `real runs = 0` visible throughout. No checkmark claims that an unrun check succeeded.
- A's fit record keeps Step 5's full paper arithmetic: `80.891456 − 3.145728 = 77.745728`, then `80 − 77.745728 = 2.254272 GB`. Its runtime fit state is `NOT RUN`. B's total is `UNKNOWN`, so its runtime fit state is also `NOT RUN`; A cannot prove that B fits.
- The readiness records then change in the same order. A and B each need a real HTTP 200 from Step 9's small request before timing. Both show `readiness: NOT RUN` and `HTTP response: —`, so the real A/B stays blocked.
- A and B then each receive a concrete record template for `run 1/5`, where five comes from Step 9's repeat count. The input is `R0…R7`, the operation differs only by checkpoint, and the status is `NOT RUN`. The output fields exist as empty values: `audio_ttfp_s=[]`, `total_s=—`, `stalls=—`, `memory=—`, `raw=—`, and `successful/total=—`. Runs 2–5 use the same template.
- The template classifies missing evidence. `not_exercised` is excluded. A failed real request stays in the total and keeps `∞` in its raw first-audio field. The percentile input uses successful, non-null, finite first-audio values. An empty finite set gives `median/p90=EMPTY`, not zero and not a winner. Output-quality checks run separately, following Ch. 8 Step 8.
- The records also show `32 − 8 = 24` requests of talker-cap headroom. This is configuration room, not measured spare throughput. The final state keeps the default-speech route, the GPU 0 TP1 thinker, the GPU 1 talker, A's `77.745728` paper value, both NOT-RUN gates, both template sets and the no-winner decision. The closing line defines `queued audio` as sound waiting in the API process for the client to read, then asks what happens when that reader is too slow.

### Formula

$$
\begin{gathered}
S_{fix}=S_{current}-\Delta K\\
F=C-S_{fix}\\
V=X-I
\end{gathered}
$$

| Symbol | Meaning | Size | Source |
|---|---|---:|---|
| $S_{current}$ | Current default after the talker moves | 80.891456 GB | Step 5 |
| $\Delta K$ | KV removed by halving the context cap | 3.145728 GB | Step 5 |
| $S_{fix}$ | BF16 lower bound after the context fix | 77.745728 GB | This step |
| $C$ | H100 capacity in this constructed example | 80 GB | Step 5 |
| $F$ | Card capacity left by the BF16 lower bound | 2.254272 GB | This step |
| $V$ | Requests of talker-cap headroom | 24 | This step |
| $X$ | Running-request cap per talker | 32 | Step 7 |
| $I$ | Expected concurrent requests in this example | 8 | Constructed goal |

### The numbers on the stage

$$
S_{fix}=80.891456-3.145728=77.745728\ \text{GB}
$$

$$
F=80-77.745728=2.254272\ \text{GB}
$$

$$
V=32-8=24\ \text{requests}
$$

The BF16 figures are a constructed lower bound, not measured occupancy. The request headroom is not measured spare throughput. A real queue, rising first-audio tails or another bottleneck must be observed before adding replicas.

### Decision boundary

This is a constructed TP1 starting hypothesis from H200/TP2 evidence, not a benchmark winner. INT4 is outside this first A/B; the chapter neither rejects it nor claims to have measured it. Every fit, readiness and run-template state is `NOT RUN`. The chapter did not run a fit check, send an HTTP request or execute an A/B. The templates document the evidence an operator must collect; they do not claim that evidence exists.

Step 5 proves only that BF16's constructed lower bound fits on paper. Step 6 supplies no FP8 total-memory estimate, so it cannot prove FP8 fits. In a real comparison, each arm must resolve its own checkpoint configuration, check its own memory and pass its own readiness HTTP 200 before timing starts.

After both real arms pass, hold the starting layout, context cap and Step 9's other controls fixed at target concurrency 8. With only `c = 8`, five repeats give five runs per arm. Off the stage, the shipped summary provides first-audio median, p95 and p99. For the p90 shown on this slide, apply `numpy.percentile(..., 90)` to non-null `per_request.audio_ttfp_s` values from successful streaming requests, separately for each arm at `c = 8` (`benchmarks/metrics/performance.py:219-223,480`). For this chapter's evidence record, exclude `not_exercised`, keep each failed request in the total and write `∞` in its raw first-audio field. Calculate percentiles from successful, non-null, finite values and report `EMPTY` when that set is empty. Keep successful/total counts and non-empty finite sample counts beside those summaries. Keep separate first-audio, total-time and listener results, and run the output-quality checks outside the generate-only sweep. Compare all records before keeping BF16 or switching to FP8; memory or quality can outweigh a first-audio gain. Retest after any later change.

### Next

The next part follows the running service. The closing cue is `client ← queued audio (API process)`. Chapter 14 answers the closing question: after generation finishes, what happens when a client reads too slowly and audio remains queued in the API process?
