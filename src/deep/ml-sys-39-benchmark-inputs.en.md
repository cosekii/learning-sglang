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
- X uses one constructed set of draws from those ranges: inputs `[8, 11, 14, 16]` and outputs `[4, 6, 7, 8]`.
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
