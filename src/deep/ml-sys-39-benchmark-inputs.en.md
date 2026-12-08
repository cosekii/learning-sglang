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
