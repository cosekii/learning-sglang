## Step 1 · Same responses, different reports

> **In one line:** Warmup, the clock and averaging rules can change the report for the same A–D responses; this step excludes default warmup W.

### On the stage

- The opening caption and subtitle name three report choices: warmup inclusion, the clock and averaging. The first action defines warmup on both desktop and phone as one practice request before measurement. The phone W card keeps a short definition, `1 PRACTICE REQUEST · THEN MEASURE`, visible in every phase, including reduced motion. This step covers warmup; Steps 2–4 cover the other choices with the same fixture.
- The measured fixture is visible before any summary. Each A–D row gives `input/output · start→first text→done`: A `16/8 · 20→120→340`, B `16/3 · 500→700→1120`, C `16/8 · 1060→1180→1420` and D `16/5 · 1500→1580→1840`, all in milliseconds.
- W is the default practice request before measurement. The left card derives it from A: input 16 and requested output `min(8, 32) = 8`. The cap leaves this row unchanged.
- W has 24 returned tokens: 16 input plus 8 output. That is not the measured set's separate total of 24 output tokens. W is excluded.
- The measured list contains A, B, C and D, all successful. Their totals are 64 input, 24 output and 88 returned tokens.
- The final dashed card is a counterfactual, not a second report. Wrongly including W would produce 5 requests, 80 input, 32 output and 112 returned tokens.

### Formula

$$T_W=p_W+c_W,\qquad T=\sum_{i\in\{A,B,C,D\}}(p_i+c_i)$$

| Symbol | What it means | From where |
|---|---|---|
| $p_W$ | Warmup input tokens | A's input length, 16 |
| $c_W$ | Warmup reported output tokens | Constructed response, 8 |
| $T_W$ | Warmup input plus output | $16+8=24$ |
| $p_i$ | Input tokens in measured row $i$ | Ch. 39 Step 5, 16 per row |
| $c_i$ | Reported output tokens in measured row $i$ | Ch. 39 Step 5, `[8,3,8,5]` |
| $T$ | Measured returned-token account | Input plus reported output across A–D |

### The numbers on the stage

| Response | Input | Output | Start (ms) | First text (ms) | Done (ms) |
|---|---:|---:|---:|---:|---:|
| A | 16 | 8 | 20 | 120 | 340 |
| B | 16 | 3 | 500 | 700 | 1,120 |
| C | 16 | 8 | 1,060 | 1,180 | 1,420 |
| D | 16 | 5 | 1,500 | 1,580 | 1,840 |

- Warmup: $T_W=16+8=24$ returned tokens, excluded.
- Measured output: $8+3+8+5=24$ tokens. This is a different account from W's 24 returned tokens.
- Measured returned tokens: $T=4\times16+(8+3+8+5)=64+24=88$ tokens.
- Counterfactual inclusion: $T+T_W=88+24=112$ tokens and $4+1=5$ requests.

### Implementation boundary

Pinned `serving.py:1415,2019-2021,2738-2742` makes one warmup request the default. `serving.py:1454-1515` builds warmup inputs from the first dataset row and applies the 32-token cap. `serving.py:1515-1528` gathers warmup separately. The measured output list starts later at `1569-1570` and reaches `calculate_metrics` without W at `1638-1643,1689-1698`.

This chapter uses the single-turn native path. It does not infer a cold cache, a cache benefit or a real latency measurement.

### Next

The measured set is fixed. The next step establishes which client work belongs inside its 2.000-second duration.

## Step 2 · Client cleanup stays on the report clock

> **In one line:** Gather finishes at 1,840 ms, but the client spends another 160 ms before the report clock stops at 2,000 ms.

### On the stage

- The measured clock starts at 0 ms after warmup. The subtitle calls it the **client benchmark wall clock**, not server-only generation time. English phone shortens the same statement to `client wall clock · not server-only generation`. Blue marks the measured responses and their gather.
- Gather returns when D, the last of A–D, finishes at 1,840 ms. The clock keeps running.
- Orange marks post-gather benchmark work. The progress bar closes at 1,900 ms, and the server-information request answers at 2,000 ms.
- The official duration card evaluates `1,840 + 60 + 100 = 2,000 ms`, which is 2.000 s. `calculate_metrics` starts afterward, so its own work stays outside the 2.000 s.
- The final dashed card is a comparison, not another report. It reuses the same numerators: 4 completed requests, 64 input tokens, 24 output tokens and `64 + 24 = 88` total tokens. The official 2.000 s window gives `2 / 32 / 12 / 44` for request/input/output/total throughput.
- The comparison wrongly stops the same clock at gather, using 1.840 s instead. The four rates become `2.17 / 34.78 / 13.04 / 47.83`. The pinned implementation does not stop there; this is arithmetic for a mistaken early stop.

### Formula

$$D=(t_g-t_0)+(t_c-t_g)+(t_s-t_c)=t_s-t_0,\qquad Q_x=\frac{N_x}{D}$$

| Symbol | What it means | From where |
|---|---|---|
| $t_0$ | Measured clock start | 0 ms, after warmup |
| $t_g$ | Gather completion | Constructed D completion, 1,840 ms |
| $t_c$ | Progress-bar close | Constructed client event, 1,900 ms |
| $t_s$ | Server-information completion and clock stop | Constructed client event, 2,000 ms |
| $D$ | Report duration passed to `calculate_metrics` | $t_s-t_0$ |
| $N_x$ | Numerator for rate $x$ | 4 requests, 64 input tokens, 24 output tokens, or 88 total tokens |
| $Q_x$ | Request, input, output or total throughput | $N_x/D$ |

### The numbers on the stage

- Through gather: $t_g-t_0=1{,}840-0=1{,}840$ ms.
- Client cleanup: $(t_c-t_g)+(t_s-t_c)=60+100=160$ ms.
- Full duration: $D=1{,}840+60+100=2{,}000\ \text{ms}=2.000\ \text{s}$.
- Official rates: $4/2.000=2$ requests/s, $64/2.000=32$ input tokens/s, $24/2.000=12$ output tokens/s and $88/2.000=44$ total tokens/s.
- Wrong-stop comparison: $4/1.840=2.173913\ldots\approx2.17$ requests/s, $64/1.840=34.782608\ldots\approx34.78$ input tokens/s, $24/1.840=13.043478\ldots\approx13.04$ output tokens/s and $88/1.840=47.826086\ldots\approx47.83$ total tokens/s.
- Calculate the total rate from the unrounded `64 + 24 = 88` numerator. Adding the displayed rounded input and output rates gives 47.82, which is not the correctly rounded direct result, 47.83.

### Implementation boundary

Pinned `serving.py:1569-1570` starts the measured clock after warmup. Tasks are created and gathered at `1638-1643`. The single-turn path skips output flattening at `1644-1645`, but it still runs later client work. The progress bar closes at `1663-1664`, and the native SGLang path fetches `/server_info` at `1666-1686`.

The stopwatch is read only at `1689`. `calculate_metrics` receives that elapsed value as `dur_s` at `1690-1698`, so the calculator itself is outside the measured duration. The printed benchmark duration comes from the same value at `1718-1720`. The request, input, output and total rates divide their numerators by that same `dur_s` at `1275-1279`.

All timestamps in this example are constructed. No server, progress bar or `/server_info` request ran. The source proves the order of operations, not these elapsed times. It never substitutes 1.840 s; that denominator belongs only to the wrong-stop comparison.

### Next

The 2.000-second window is fixed. The next step follows the native response events to build the gaps between output tokens.

## Step 3 · Assign native event gaps as ITL samples

> **In one line:** After the first text, native SGLang divides each gap with new tokens among those tokens, producing 20 assigned ITL samples with a 45 ms mean.

### On the stage

- Request A selects `stream: true` on SGLang's own `/generate` path, called native here. Each non-empty text event supplies cumulative text and cumulative `completion_tokens`, not a separate arrival record for every token. The client takes one timestamp for that event and cannot observe independent per-token arrival times inside it.
- The empty event at 80 ms is skipped. The first text, `a1`, arrives at 120 ms and ends the TTFT wait: `120 − 20 = 100 ms`. It does not create an ITL sample.
- On desktop, three blue event cards show later cumulative text at 180, 260 and 320 ms. On phone, compact rows show the same events. At 180 ms, one event reveals tokens 2–4 together. Its `1→4` count and 60 ms gap produce three assigned 20 ms entries, not three observed token arrivals.
- Desktop's right card is labelled `ASSIGNED ITL SAMPLES`; one event can add several samples. It collects A's 7 assigned entries and prints their 200 ms sum: three 20 ms entries, two 40 ms entries and two 30 ms entries. Phone shows the same 7 entries in its compact rows; their 200 ms sum is **Derived · not drawn** there.
- `[DONE]` means the stream has finished. It arrives at 340 ms, 20 ms after the last text. It adds no ITL sample, but A's E2E latency is `340 − 20 = 320 ms`.
- B–D's raw stream events stay visible before their results. Each timestamp has its cumulative `completion_tokens` in parentheses. B has `700(1)→1000(3)→1120[DONE]`; C has `1180(1)→1260(3)→1380(8)→1420[DONE]`; D has `1580(1)→1660(2)→1780(5)→1840[DONE]`.
- Phases 5, 6 and 7 derive B, C and D in that order. B assigns two 150 ms samples; C assigns two 40 ms and five 24 ms samples; D assigns one 80 ms and three 40 ms samples.
- Phase 8 runs `calculate_metrics` after 2,000 ms. It pools all 20 assigned samples into one list and leaves out the four `[DONE]` tails. Their 900 ms total divided by 20 gives the shipped 45 ms mean ITL.

### Formula

For a later text event $j$, let $k$ count the new tokens inside that event:

$$n_j=c_j-c_{j-1}>0,\qquad g_j=t_j-t_{j-1},\qquad I_{j,k}=\frac{g_j}{n_j}\quad(k=1,\ldots,n_j)$$

$$\overline{I}=\frac{\sum_{r\in\{A,B,C,D\}}\sum_{x\in I_r}x}{\sum_{r\in\{A,B,C,D\}}|I_r|}$$

| Symbol | What it means | From where |
|---|---|---|
| $c_j$ | `completion_tokens` reported with event $j$ | Native response event |
| $t_j$ | Client clock reading when event $j$ arrives | Constructed event timestamp |
| $n_j$ | New tokens in event $j$ | Current count minus the preceding text event's count |
| $g_j$ | Time since the preceding text event | Current timestamp minus the preceding text timestamp |
| $I_{j,k}$ | ITL assigned to new token $k$ in event $j$ | $g_j/n_j$ |
| $I_r$ | The ITL list for successful response $r$ | `RequestFuncOutput.itl` |
| $x$ | One sample in that list | This step |
| $\overline{I}$ | Mean across all four ITL lists | `calculate_metrics` |

### The numbers on the stage

| Text event | Output count | New tokens | Gap | Assigned ITL samples |
|---|---:|---:|---:|---|
| 180 ms, `a1…a4` | $1\to4$ | $3$ | $180-120=60$ ms | $[60/3,60/3,60/3]=[20,20,20]$ ms |
| 260 ms, `a1…a6` | $4\to6$ | $2$ | $260-180=80$ ms | $[80/2,80/2]=[40,40]$ ms |
| 320 ms, `a1…a8` | $6\to8$ | $2$ | $320-260=60$ ms | $[60/2,60/2]=[30,30]$ ms |

- A: $20\times3+40\times2+30\times2=200$ ms across $3+2+2=7$ samples.

| Response | Raw later events and cumulative output count | Gap and new tokens | Assigned ITL samples |
|---|---|---|---|
| B | 700 ms: 1 → 1000 ms: 3 | $1000-700=300$ ms, 2 new | $[150,150]$ ms; sum 300 ms |
| C | 1180 ms: 1 → 1260 ms: 3 → 1380 ms: 8 | $80$ ms, 2 new; then $120$ ms, 5 new | $[40,40]$ and $[24,24,24,24,24]$ ms; sum 200 ms |
| D | 1580 ms: 1 → 1660 ms: 2 → 1780 ms: 5 | $80$ ms, 1 new; then $120$ ms, 3 new | $[80]$ and $[40,40,40]$ ms; sum 200 ms |

- All four responses: $200+300+200+200=900$ ms across $7+2+7+4=20$ samples.
- Mean ITL: $\overline{I}=900/20=45$ ms.
- **Derived · not drawn.** A's ITL samples span $320-120=200$ ms. First text to done spans $340-120=220$ ms; the last $220-200=20$ ms belongs to E2E, not to another ITL entry.
- The done event gives A a separate E2E value: $340-20=320$ ms.

### Implementation boundary

Pinned `serving.py:702-705` makes streaming a request option; this fixture selects `stream: true`. The event loop at `739-795` skips empty text, treats the first text as the TTFT endpoint and handles later text events. Lines `775-778` take one client timestamp and read cumulative text and `completion_tokens` for that event. Lines `787-792` compute `num_new_tokens`, skip an event when that count is zero, divide `chunk_gap` by a positive count and append the adjusted value once per new token with `output.itl.extend([adjust_itl] * num_new_tokens)`. The client therefore assigns repeated samples from one event observation; it does not obtain independent token timestamps or prove that the server generated those tokens simultaneously.

The `[DONE]` branch at `751-753` appends no sample. The final chunk still supplies `latency` at `751,799`, which is why the done event can change E2E without changing ITL. `calculate_metrics` concatenates successful responses' ITL lists at `1162-1189` and takes their mean at `1295`.

All events and times are constructed. No server or tokenizer ran. The fixture has four successful responses and 20 assigned ITL samples; it does not exercise an empty list or an all-failed run.

### Next

The four ITL lists are fixed. The next step separates two choices: pooling gaps or giving each response equal weight, and excluding or including the `[DONE]` tail.

## Step 4 · Separate averaging from the [DONE] tail

> **In one line:** Two averaging methods and two tail choices give four averages; SGLang ships 45 ms mean ITL and 85.18 ms mean TPOT.

### On the stage

- The top card gives `TPOT = (E2E − TTFT) ÷ (output tokens − 1)`. Each response contributes one value because all four succeeded and returned more than one token. The `[DONE]` tail remains inside `E2E − TTFT`.
- Four blue cards reveal A, B, C and D in order. Step 3 showed all four event streams and derived their ITL lists. The same constructed native fixture keeps those done times and adds E2E latencies and TTFT values.
- A has `320 − 100 = 220 ms` after the first token and 7 later gaps, so its TPOT is `220 ÷ 7 = 31.43 ms`.
- B, C and D evaluate `420 ÷ 2 = 210 ms`, `240 ÷ 7 = 34.29 ms` and `260 ÷ 4 = 65 ms`.
- After the four cards, the report first averages their values to 85.18 ms. The final phase then replaces the cards with a 2×2 comparison after the 2,000 ms clock. Its rows choose **all 20 gaps together** or **one value per response**. Its columns exclude or include each `[DONE]` tail.
- Every bar track spans 0–90 ms. Solid blue bars mark the two shipped SGLang metrics: pooled ITL without tails, 45 ms, and response-equal TPOT with tails, 85.18 ms. Dashed orange bars mark the two explanatory counterfactuals: pooled post-first time with tails, 57 ms, and response-equal post-first time without tails, 64.29 ms. They are not additional SGLang metrics.
- The response row keeps both exact formulas. Excluding tails uses `200/7 + 300/2 + 200/7 + 200/4`; including them uses `220/7 + 420/2 + 240/7 + 260/4`. The final line retains A–D's shipped TPOT values, `31.43, 210, 34.29, 65` ms.

### Formula

For successful response $r$ with more than one output token:

$$T_r=\frac{L_r-F_r}{c_r-1},\qquad \overline{T}=\frac{T_A+T_B+T_C+T_D}{4}$$

For the other three cells, let $V_r=L_r-F_r$, let $D_r$ be the `[DONE]` tail, and let $U_r=V_r-D_r$ be the last-text-to-first-text time:

$$\overline{I}=\frac{\sum I}{20},\qquad P_D=\frac{\sum I+\sum_rD_r}{20},\qquad R_U=\frac{1}{4}\sum_r\frac{U_r}{c_r-1}$$

| Symbol | What it means | From where |
|---|---|---|
| $L_r$ | E2E latency of response $r$ | This step's card; done minus start in the constructed fixture |
| $F_r$ | TTFT of response $r$ | This step's card; first text minus start in the same fixture |
| $c_r$ | Reported output tokens in response $r$ | Native `completion_tokens` |
| $T_r$ | TPOT for response $r$ | $(L_r-F_r)/(c_r-1)$ |
| $\overline{T}$ | Arithmetic mean over eligible responses | `calculate_metrics`; each response contributes once |
| $I$ | One assigned ITL sample | Step 3; 20 samples totaling 900 ms |
| $V_r$ | Post-first time including the tail | $L_r-F_r$, giving `[220,420,240,260]` ms |
| $D_r$ | `[DONE]` arrival minus last-text arrival for response $r$ | Constructed stream, `[20,120,40,60]` ms |
| $U_r$ | Post-first time without the tail | $V_r-D_r$, giving `[200,300,200,200]` ms |
| $P_D$ | Pooled post-first time including tails | Explanatory counterfactual, not an SGLang metric |
| $R_U$ | Response-equal post-first time excluding tails | Explanatory counterfactual, not an SGLang metric |

### The numbers on the stage

| Response | Post-first numerator and gap count | TPOT |
|---|---|---:|
| A | $(320-100)/(8-1)=220/7$ | $31.428571\ldots\approx31.43$ ms |
| B | $(620-200)/(3-1)=420/2$ | $210$ ms |
| C | $(360-120)/(8-1)=240/7$ | $34.285714\ldots\approx34.29$ ms |
| D | $(340-80)/(5-1)=260/4$ | $65$ ms |

$$\overline{T}=\frac{220/7+420/2+240/7+260/4}{4}=85.178571\ldots\approx85.18\ \text{ms}$$

| Averaging choice | Without `[DONE]` tails | With `[DONE]` tails |
|---|---|---|
| All 20 gaps together | $900/20=45$ ms · shipped mean ITL | $1{,}140/20=57$ ms · counterfactual |
| One value per response | $(200/7+300/2+200/7+200/4)/4=64.285714\ldots\approx64.29$ ms · counterfactual | $(220/7+420/2+240/7+260/4)/4=85.178571\ldots\approx85.18$ ms · shipped mean TPOT |

- The four tails total $20+120+40+60=240$ ms. Step 3's 900 ms of ITL samples plus those tails gives the pooled counterfactual numerator, $900+240=1{,}140$ ms.
- The no-tail response numerators are $220-20=200$, $420-120=300$, $240-40=200$ and $260-60=200$ ms. Dividing each by its own gap count gives $200/7$, $300/2$, $200/7$ and $200/4$; their equal-weight mean is $64.285714\ldots\approx64.29$ ms.
- On the shared 90 ms track, the bar fractions are $45/90=0.5000$, $57/90=0.6333$, $64.285714\ldots/90\approx0.7143$ and $85.178571\ldots/90\approx0.9464$. The two counterfactual bars use dashed orange so they cannot be read as new SGLang metrics.
- **Empty input · not drawn.** If no successful response has `output_len > 1`, `tpots` is empty and the pinned `np.mean(tpots or 0)` reports 0 ms for mean TPOT.

### Implementation boundary

Pinned `serving.py:1162-1175` includes only successful responses with `output_len > 1` and appends `(latency − ttft) / (output_len − 1)` to `tpots`. Lines `1289-1294` apply `np.mean(tpots or 0) * 1000`, so the report uses milliseconds and gives each eligible response one equal-weight sample. Step 3's pooled 45 ms mean ITL comes from the same calculator at `1162-1189,1295`. The 57 ms and 64.29 ms cells are explicit counterfactual arithmetic on this fixture, not fields in the pinned report.

The native handler updates `latency` before testing for `[DONE]` at `739-753`, then stores it at `799`. The `[DONE]` branch adds no ITL and does not update the last-text timestamp, but its arrival still determines E2E and therefore the TPOT numerator.

All records and times are constructed. No server or tokenizer ran. This step does not calculate TPOT percentiles or compare real systems.

### Next

The per-response latency metric is fixed. The next step uses the same 2.000-second window to calculate request, input-token, output-token and total-token throughput.

## Step 5 · One standalone benchmark report

> **In one line:** The constructed report keeps 2.000 s, two latency means, four totals and four rates; it describes this fixture, not model performance.

### On the stage

- The top card fixes the denominator at 2.000 s. Step 2 derived that window, including 160 ms of client cleanup after gather. All four responses succeeded, so the fixture has 4/4 successes and no failed rows. Warmup W remains excluded.
- The account card carries Chapter 39 Step 5's measured numerators: 4 requests, 64 input tokens and 24 server-reported output tokens. Input plus output gives 88 returned tokens.
- Four blue cards reveal one rate at a time. Every card divides by the same 2.000 s. Request throughput counts completed responses. Input throughput counts prompt tokens, output throughput counts generated tokens, and total throughput counts input plus output.
- The final card is a standalone constructed report. It keeps the 2.000 s window, 4/4 success and W's exclusion beside Step 3's 45 ms mean ITL and Step 4's 85.18 ms mean TPOT. It lists all four totals and all four rates. Output throughput measures generated tokens per second; total throughput is the report's input-plus-output convention. `calculate_metrics` produces the report, and Ch. 14 Step 7 supplies the record schema. The card explicitly says these constructed values are not model performance. Blue marks calculated report results.

### Formula

$$Q_{\mathrm{req}}=\frac{N_{\mathrm{done}}}{D},\qquad Q_{\mathrm{in}}=\frac{P}{D},\qquad Q_{\mathrm{out}}=\frac{C}{D},\qquad Q_{\mathrm{total}}=\frac{P+C}{D}$$

| Symbol | What it means | From where |
|---|---|---|
| $N_{\mathrm{done}}$ | Successful measured responses | 4 in this fixture; failed responses would not enter this numerator |
| $P$ | Input tokens across those responses | Ch. 39 Step 5, $4\times16=64$ |
| $C$ | Server-reported output tokens across those responses | Ch. 39 Step 5, $8+3+8+5=24$ |
| $D$ | Shared report duration | Step 2, $2{,}000\ \mathrm{ms}=2.000\ \mathrm{s}$ |
| $Q_{\mathrm{req}}$ | Completed requests per second | `request_throughput` |
| $Q_{\mathrm{in}}$ | Input tokens per second | `input_throughput` |
| $Q_{\mathrm{out}}$ | Output tokens per second | `output_throughput` |
| $Q_{\mathrm{total}}$ | Input plus output tokens per second | `total_throughput` |

### The numbers on the stage

- Requests: $Q_{\mathrm{req}}=4/2.000=2\ \mathrm{requests/s}$.
- Input: $Q_{\mathrm{in}}=64/2.000=32\ \mathrm{tokens/s}$.
- Output: $Q_{\mathrm{out}}=24/2.000=12\ \mathrm{tokens/s}$.
- Total: $Q_{\mathrm{total}}=(64+24)/2.000=88/2.000=44\ \mathrm{tokens/s}$.
- The shared denominator also gives $32+12=44\ \mathrm{tokens/s}$. Request throughput uses different units and cannot be added to the token rates.
- The report also shows mean ITL as 45 ms and mean TPOT as 85.18 ms. Output throughput measures generated tokens per second; total throughput counts input plus output tokens per second.

### Worked numbers behind the stage

- Step 3 derived the displayed mean ITL as $900/20=45$ ms. Step 4 derived the displayed mean TPOT as $(220/7+420/2+240/7+260/4)/4=85.178571\ldots\approx85.18$ ms. Their inputs remain on those earlier slides; this closing report carries the two results without drawing their derivations again.

### Implementation boundary

Pinned `serving.py:1162-1201` increments `completed` only for successful outputs, adds their input lengths, and appends zero output length for a failed output. Lines `1268-1286` divide `completed`, `total_input`, `sum(output_lens)` and input plus output by the same `dur_s`. Step 2 fixed that argument at 2.000 s before this calculator starts.

This fixture has no failed response. A failed response would add no successful request, input-token or output-token numerator, but it would not remove elapsed time from `dur_s`. The calculator still divides by the full report window.

The stage uses server-reported counts, not retokenized text. `output_throughput_retokenized` and `total_throughput_retokenized` are **not expanded in this deep dive** because no tokenizer or server ran. Percentiles, Goodput, A/B analysis and real performance claims are also outside this step.

### Next

The chapter closes with a standalone constructed report: 2.000 s, 4 successful responses, 64 input tokens, 24 output tokens, 88 returned tokens, 45 ms mean ITL, 85.18 ms mean TPOT and rates of 2 requests/s, 32 input tokens/s, 12 output tokens/s and 44 total tokens/s. Output throughput describes generation speed; total throughput is the input-plus-output report convention. These constructed values describe the fixture, not model performance. Ch. 14 Step 7 supplies the record schema, not a pre-existing copy of this report. A real record also needs the exact setup, request set, per-run results and correctness checks; this constructed example does not supply a real run to record.
