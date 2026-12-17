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

The dataset supplies requested output lengths. The final step compares those requests with the server's reported `completion_tokens` and rebuilds the metric's token numerator.

## Step 5 · Requested is not reported

> **In one line:** Native SGLang reports the tokens actually generated, so Y's metric numerator is 88 rather than the requested 96.

### On the stage

- Every Y row asks for `max_new_tokens = 8`. This example sets `ignore_eos = false` through `--disable-ignore-eos`, so generation may stop before that cap.
- The four successful native responses report `completion_tokens = [8, 3, 8, 5]`.
- The pre-send card keeps `64 input + 32 requested = 96`. The after-return card uses `64 input + 24 reported = 88`.
- The final line subtracts the eight tokens that were requested but not generated. No token/s claim is made.

### Formula

$$T_{\mathrm{return}}=\sum_i p_i+\sum_i c_i$$

| Symbol | What it means | From where |
|---|---|---|
| $p_i$ | Measured input tokens for successful request $i$ | Y's fixed input length, 16 per row |
| $c_i$ | Reported `completion_tokens` for that response | 8, 3, 8 and 5 in the table |
| $T_{\mathrm{return}}$ | Token numerator after the responses | Input plus reported output, 88 here |

### The numbers on the stage

- Requested output: $4\times8=32$; pre-send account: $64+32=96$.
- Reported output: $8+3+8+5=24$.
- Returned account: $64+24=88$, which is $96-8$.

### Implementation boundary

Pinned `serving.py:687-705` sends `output_len` as `max_new_tokens` and controls `ignore_eos`. The default ignores EOS (`serving.py:2577-2582`); this example explicitly changes that setting. `serving.py:725-728,755-800` updates output length from native `meta_info.completion_tokens`, and `serving.py:1162-1175,1268-1281` uses the resulting input and output counts. A response without a usable count or another backend may follow a different recording path.

### Next

The chapter closes here. Chapter 38 fixes when requests arrive; this chapter fixes what each row contains and which returned tokens enter the metric. Agentic traces, other datasets, tokenizer comparisons and cache benefits are not expanded.
