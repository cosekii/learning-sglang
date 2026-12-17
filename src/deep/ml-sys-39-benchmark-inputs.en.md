## Step 1 · One arrival plan, two token bills

> **In one line:** The same four-request trace can carry 74 or 96 pre-send tokens because the dataset rows carry different lengths.

### On the stage

- The orange card keeps Chapter 38 Step 3's trace, `[0, 500, 1000, 1500] ms`. This chapter does not change when requests start, and all four succeed.
- A dataset row holds prompt text, an input length and a requested output length. X uses four different pairs; Y repeats `(16, 8)` four times.
- X has `8 + 11 + 14 + 16 = 49` input tokens and `4 + 6 + 7 + 8 = 25` requested output tokens. Its pre-send total is 74.
- Y has `4 × 16 = 64` input tokens and `4 × 8 = 32` requested output tokens. Its pre-send total is 96.
- The bottom map names the next four mechanisms: choose lengths, build prompt text, select rows and count reported output tokens.

### Formula

$$T_{\mathrm{pre}}=\sum_i p_i+\sum_i o_i$$

| Symbol | What it means | From where |
|---|---|---|
| $p_i$ | Input tokens in row $i$ | The `input` value on that row |
| $o_i$ | Requested output tokens in row $i$ | The `requested` value on that row |
| $T_{\mathrm{pre}}$ | The pre-send token account | Input plus requested output across the four rows |

### The numbers on the stage

- X: $49+25=74$ tokens.
- Y: $64+32=96$ tokens.
- Y has $96-74=22$ more pre-send tokens under the same arrival plan.

### Implementation boundary

Pinned `datasets/common.py:23-41` defines `DatasetRow` with `prompt`, `prompt_len` and `output_len`. `serving.py:1625-1636` copies those values into `RequestFuncInput`. This step's `requested` label is the plain-language name for `output_len` before generation. It is not yet the server's reported output count, and the sum is not a time, memory or FLOP estimate.

### Next

The next step derives X's length pairs from `random_input_len`, `random_output_len` and `random_range_ratio`, then derives Y by setting the ratio to 1.

## Step 2 · A ratio sets the sampling range

> **In one line:** `random_range_ratio` sets the lower bound for random input and output lengths; 0.5 does not fix every row to half the full length.

### On the stage

- The configuration starts with full input 16, full output 8 and ratio 0.5. The token-ID path avoids special-token text adjustments.
- The input lower bound is 8 and the output lower bound is 4. The upper bounds remain 16 and 8 because `randint` excludes its `high` argument.
- X uses one constructed set of draws from those ranges: A(8,4), B(11,6), C(14,7) and D(16,8). The panel sums their 49 input tokens and 25 requested output tokens into 74.
- Setting ratio 1 collapses the choices to input 16 and output 8. Four such rows form Y.

### Formula

$$\mathrm{low}=\max(\operatorname{int}(\mathrm{full}\times r),1),\qquad \ell\sim\operatorname{randint}(\mathrm{low},\mathrm{full}+1)$$

| Symbol | What it means | From where |
|---|---|---|
| $\mathrm{full}$ | Configured full input or output length | 16 and 8 on the configuration card |
| $r$ | `random_range_ratio` | 0.5 for X; 1 for Y |
| $\ell$ | One sampled length | A value from low through full, including both endpoints |

### The numbers on the stage

- Input: $\max(\operatorname{int}(16\times0.5),1)=8$, so the choices are 8 through 16.
- Output: $\max(\operatorname{int}(8\times0.5),1)=4$, so the choices are 4 through 8.
- X: $49+25=74$ tokens. Y with ratio 1: $64+32=96$ tokens.

### Implementation boundary

Pinned `datasets/common.py:58-66` computes the bounds, and `datasets/random.py:68-83` samples input and output lengths independently. `serving.py:2447-2452` makes 0.0 the default ratio, not 0.5. These arrays are constructed draws, not output from a seeded run. The text-mode special-token adjustment is not expanded here; the next step uses token IDs.

### Next

The length fields do not say which token IDs fill the prompt. The next step repeats and truncates one user prompt to meet A's sampled input length of 8.

## Step 3 · Repeat, then truncate the prompt

> **In one line:** The `random` dataset repeats a user prompt's IDs and slices the result to the sampled input length.

### On the stage

- The constructed shuffled record belongs to X/A. It has user text `add 2 and 3`, represented by symbolic IDs `[10,20,30]`. These are not real tokenizer IDs.
- X/A needs 8 input tokens. The repeat count is `ceil(8 / 3) = 3`, producing nine IDs.
- The first eight IDs remain blue. The ninth becomes a dashed grey cell to show that truncation removes it.
- X/A's requested output stays 4, the independent draw from Step 2. The original assistant record's 50 tokens do not replace it.
- The closing seam names X/A with prompt length 8 and requested output 4, then Step 5's different Y rows with prompt length 16 and requested output 8.

### Formula

$$r=\left\lceil\frac{p}{|u|}\right\rceil,\qquad q=(u\times r)[0:p]$$

| Symbol | What it means | From where |
|---|---|---|
| $u$ | The first user prompt's token IDs | Constructed `[10,20,30]` on the record card |
| $p$ | The sampled input length | 8 for A in Step 2 |
| $r$ | Repeat count | $\lceil8/3\rceil=3$ |
| $q$ | Final prompt IDs | Nine repeated IDs sliced to the first eight |

### The numbers on the stage

- $[10,20,30]\times3=[10,20,30,10,20,30,10,20,30]$.
- $q=[10,20,30,10,20,30,10,20]$, so $p=8$.
- The output field remains $o=4$, not the original assistant's 50.

### Implementation boundary

Pinned `datasets/common.py:112-126` retains the first two turns. `datasets/random.py:95-131` shuffles records, takes `data[0]`, repeats or truncates the prompt IDs and creates `DatasetRow`. `serving.py:2089-2092,2743-2747` restricts `--tokenize-prompt` to the native `sglang` backend. `random-ids` follows a different branch and is not covered. Step 4's separate ShareGPT override changes requested `o` before filtering. It does not create Y's reported output or latency in Step 5.

### Next

Random constructs prompt IDs from a record. The next step switches to `sharegpt`, where output-length overriding can change which records survive filtering.

## Step 4 · One override changes the sample

> **In one line:** Overriding output length before filtering can admit a different second row and change the token account.

### On the stage

- A new, separate constructed ShareGPT set replaces X/A. Its shuffled sequence is A(1,5), B(6,4), C(7,4), D(4,1), E(3,2), F(8,2). Each canonical row has prompt text, a prompt length and an original output length; the stage prints the two lengths.
- Every examined row uses the same rules: `prompt ≥ 2`, `examined output ≥ 2`, and `prompt + examined output ≤ 10`. The scan stops after two kept rows. The override sets only examined outputs to 4. On phones, `N` means natural and `O4` means output 4.
- The natural branch examines A through E in order. A is short, B is kept, C is over, D is short and E completes the pair. F is then marked unchecked because the scan has already stopped.
- The override branch then examines A through D in order. A is still short, B stays first, C is still over and D passes `4 + 4 ≤ 10`. E and F stay unchecked.
- The final panels keep every examined result and both totals: B,E gives 15; B,D gives 18. An unchecked row creates no `DatasetRow` and no request replay.

### Formula

$$\operatorname{keep}(r)\iff p_r\geq2\ \land\ o_r\geq2\ \land\ p_r+o_r\leq C$$

| Symbol | What it means | From where |
|---|---|---|
| $p_r$ | Prompt length of candidate $r$ | The pair printed on that candidate's row |
| $o_r$ | Natural or overridden output length | Natural: the pair's second value. Override: 4 when the row is examined; the phone's `O4` label states the same rule |
| $C$ | Context limit | The 10 in the visible sum rule |

### The numbers on the stage

- Natural: B contributes `(6,4)` and E contributes `(3,2)`, so input is 9, output is 6 and the total is 15.
- Override: B contributes `(6,4)` and D contributes `(4,4)`, so input is 10, output is 8 and the total is 18.
- F is `not checked`, not `filtered`; the natural branch stops after E. The override branch stops after D, leaving E and F unchecked.

### Implementation boundary

Pinned `datasets/sharegpt.py:55-86` shuffles and calls the filter. `datasets/common.py:129-189` applies an optional output override before the length checks and stops at `num_prompts`. A supplied ShareGPT output override is at least 4. `sharegpt.py:29-39` rejects `--tokenize-prompt`; chat templates and suffixes are excluded here because they change prompt lengths.

### Next

The dataset supplies requested output lengths. Step 5 compares those requests with the server's reported `completion_tokens` and rebuilds the metric's token numerator.

## Step 5 · One response set, two metric accounts

> **In one line:** The same four responses give 88 returned tokens and 410 ms mean E2E; only the token rate divides by the 2.000 s report window.

### On the stage

- Y comes from random ratio 1, not from Step 4's separate ShareGPT set. A–D each have prompt 16 and requested output 8. This example sets `ignore_eos = false` through `--disable-ignore-eos`, so generation may stop before that cap. All four responses succeed, and warmup W is excluded.
- Each row reports `c = completion_tokens` and `L = E2E = done − start`. A–D contribute `(c, L) = (8, 320), (3, 620), (8, 360), (5, 340)`.
- The token account changes from `64 input + 32 requested = 96` to `64 input + 24 reported = 88`. The output-only numerator is 24.
- Mean E2E is `(320 + 620 + 360 + 340) ÷ 4 = 1,640 ÷ 4 = 410 ms`. The report window is `D = 1,840 + 160 = 2,000 ms`, so `D ≠ 410 ms`.
- Total throughput is `88 ÷ 2.000 s = 44 tokens/s`. The four cards preserve the requested-to-reported change, the mean, the report window and the rate on phones.

### Formula

$$T=\sum_{i=1}^{4}(p_i+c_i),\qquad L_i=\mathrm{done}_i-\mathrm{start}_i,\qquad \bar L=\frac{1}{4}\sum_{i=1}^{4}L_i,\qquad R=\frac{T}{D}$$

| Symbol | What it means | From where |
|---|---|---|
| $p_i$ | Measured input tokens for successful request $i$ | Y's fixed prompt length, 16 per row |
| $c_i$ | Reported `completion_tokens` for that response | 8, 3, 8 and 5 in the table |
| $L_i$ | One response's E2E latency | Its done timestamp minus its actual start timestamp |
| $D$ | Full report window in seconds | 1,840 ms through gather plus 160 ms of client cleanup, giving 2.000 s |
| $T$ | Total-token throughput numerator | Input plus reported output across A–D, 88 here |
| $R$ | Total-token throughput | $T/D = 44$ tokens/s |

### The numbers on the stage

- Per-response token totals: A is $16+8=24$, B is $16+3=19$, C is $16+8=24$ and D is $16+5=21$. Their sum is $24+19+24+21=88$.
- Requested output is $4\times8=32$ and the pre-send account is $64+32=96$. Reported output is $8+3+8+5=24$, so the returned account is $64+24=88$.
- Latencies sum to $320+620+360+340=1,640$ ms. Mean E2E is $1,640÷4=410$ ms.
- Gather ends at 1,840 ms and client cleanup adds 160 ms, so $D=2,000$ ms $=2.000$ s.
- Total throughput is $88÷2.000=44$ tokens/s. Mean E2E is not its denominator.

### Derived · not drawn

- Chapter 40 Step 2 adds the timestamps behind the cleanup total: the progress bar closes at 1,900 ms and server information returns at 2,000 ms, so the 160 ms is $60+100$.
- Chapter 40 Step 5 also reports output-only throughput, $24÷2.000=12$ tokens/s. This chapter's stage draws only total throughput.

### Implementation boundary

Pinned `serving.py:687-705` sends `output_len` as `max_new_tokens` and controls `ignore_eos`. The default ignores EOS (`serving.py:2577-2582`); this example explicitly changes that setting. `serving.py:725-728,755-800` updates output length from native `meta_info.completion_tokens`, and `serving.py:751,799` records each response's latency. `serving.py:1162-1201,1268-1302` filters successful responses, sums their token counts, divides those counts by `dur_s` and computes `mean_e2e_latency_ms` from the per-response latencies. `serving.py:1663-1698` closes progress, fetches server information and only then sets `benchmark_duration` before calling `calculate_metrics` (`1689-1698`). In this constructed record, replacing requested output with reported output changes the numerator, not the already fixed window. A different run could change both. Step 4's separate ShareGPT override changes requested output before filtering, not `c`, `L` or `D`. No server or tokenizer ran.

### Next

Step 6 switches to a separate generated-shared-prefix example and checks its cache keys and reuse boundaries.

## Step 6 · When old rows can be used again

> **In one line:** A file key can reuse old rows and memory can reuse one sorted ID list, but neither checks whether the model or IDs have changed.

### On the stage

- This separate constructed GSP example has prompts that share a beginning. Two groups with two prompts each produce four rows. The base case has output length 5, `GSP ratio = 1` and one conversation turn. Model-A uses tokenizer type A.
- K5 is a file key built from settings, including output length and tokenizer type. Its name does not come from row contents or the model name. Output length 6 selects K6 instead.
- The first memory miss stores sorted prompt ID choices `[1,2,3]`. A different tokenizer replaces the one resident list. The first disk miss writes four rows under K5. The next identical call reuses those old rows and does not call memory.
- Output 6 causes a K6 disk miss and another write while memory hits. `GSP ratio = 0.5` can change the generated lengths without changing the filename, so disk reads and writes are bypassed. Multiple turns change the row shape and also stay outside the key, so they bypass too.
- Model-B has the same tokenizer type but different IDs. It can therefore read model-A's old rows under the same key, and those IDs may be wrong for it. A damaged row file fails to open and is not rebuilt.
- The terminal review preserves the cold memory miss and disk write before the K5 hit. Its memory result belongs to K6 regeneration; its disk result belongs to K5 reuse without generation. Ratio and turns stay outside the key. The visible handoff returns to A–D and asks whether warmup W joins their 88 tokens.

### Formula · derived, not drawn

The exact strings below come from the pinned filename function. They are not printed on the stage, which uses K5 and K6 as shorthand.

$$K(o)=\operatorname{concat}(P,o,S)$$

$$P=\texttt{gen\_shared\_prefix\_v2\_7\_2\_2\_4\_3\_}$$

$$S=\texttt{\_PreTrainedTokenizerFast.pkl}$$

$$C=(r=1)\land(n=1)\land\neg s$$

| Symbol | What it means | From where |
|---|---|---|
| $o$ | `gsp_output_len` | 5 for K5; 6 for K6 on the stage |
| $K(o)$ | Exact generated-row cache filename | Pinned `get_gen_prefix_cache_path` applied to the constructed configuration; derived, not drawn |
| $P$ | The key prefix before output length | Derived from seed 7, group counts and lengths; `concat` joins strings rather than multiplying values |
| $S$ | The tokenizer-class suffix | `_PreTrainedTokenizerFast.pkl`; derived, not drawn |
| $r$ | `gsp_range_ratio` | 1 for cacheable runs; 0.5 for the bypass example on the stage |
| $n$ | `gsp_num_turns` | One conversation turn on the stage |
| $s$ | `gsp_send_routing_key` | False in this derived example; true would bypass disk caching and is not a stage phase |
| $C$ | Whether this call may read and write the row cache | Derived from the three cacheability conditions, not displayed as a stage value |

### The numbers on the stage

- Two groups with two prompts each give $2\times2=4$ rows. K5 has output length 5; K6 has output length 6.
- The sorted symbolic ID choices are $[1,2,3]$. They stand for IDs the prompt builder may choose, not output from a real tokenizer.
- `GSP ratio` changes from 1 to 0.5 only in the bypass phase. Step 2's `random_range_ratio` is a different parameter on another dataset.

### Derived · not drawn

- With $r=1,n=1,s=\mathrm{false}$, $C=\mathrm{true}$. With $r=0.5$, $C=\mathrm{false}$, so the call bypasses disk even if K5 exists.
- The exact K5 filename joins `gen_shared_prefix_v2_7_2_2_4_3_5_` and `PreTrainedTokenizerFast.pkl`. Changing only output length gives the corresponding K6 ending `_6_PreTrainedTokenizerFast.pkl`.

### Implementation boundary

Pinned `generated_shared_prefix.py:130-165` builds the filename from the seed, group and prompt counts, three lengths, non-uniform distribution and Zipf alpha when present, `input_ids`, `ordered`, `fast_prepare`, and `tokenizer.__class__.__name__`. The stage says `settings` for these fields and `tokenizer type` for the class name. `load` accepts `model_id` at `108-127` but does not pass it into the sampler or filename. Two models using the same tokenizer class can therefore collide; the filename proves neither the model nor the vocabulary content. Model-B's different IDs are a constructed counterexample, not a real tokenizer comparison.

`generated_shared_prefix.py:201-226` computes the cache path and bypasses when `gsp_range_ratio != 1`, `gsp_send_routing_key` is true or `gsp_num_turns != 1`. Only the ratio and multi-turn rules appear on the stage; the routing-key branch is not drawn. A cacheable existing path returns `pickle.load` immediately. `361-365` writes a new pickle after generation. The stage's `row file` is this pickle file. There is no expiry check, content hash, schema validation or catch-and-regenerate branch for a malformed existing file. A different output length changes the key; Step 4's ShareGPT output override belongs to another dataset and is not an input to this GSP key. Step 2's `random_range_ratio` only samples random lengths; it does not trigger this GSP bypass.

`datasets/common.py:69-80` implements `get_available_tokens(tokenizer)` with `@lru_cache(maxsize=1)`. Its memory key is the tokenizer argument, and its value is the sorted vocabulary list. A different key or process restart misses; the next key can evict the one resident entry. The stage's `new tokenizer = new list` states that replacement rule. GSP reaches the helper through `gen_prompt` at `81-89`. The random and random-ids branches in Steps 1–5 do not use this memory cache, and this step does not draw the separate Hugging Face raw-file cache.

All cache states and IDs on this slide are constructed. No tokenizer, pickle file, model or server ran, and the diagram makes no speedup claim.

### Next

The stage ends by returning to A–D and asking whether warmup W joins their 88 tokens. Chapter 40 Step 1 answers that W contributes 24 tokens outside the 88-token report. Step 2 derives the 2.000 s report window and Step 5 divides all four throughput numerators by that window.
