## Step 1 · Warmup runs before the report

> **In one line:** Default warmup reuses A, but its response never enters the four measured responses or their token totals.

### On the stage

- W is the default practice request before measurement. The left card derives it from A: input 16 and requested output `min(8, 32) = 8`. The cap leaves this row unchanged.
- W returns 8 output tokens in this constructed example. Its card is marked `EXCLUDED FROM MEASURED OUTPUTS`.
- The measured list contains A, B, C and D, all successful. Their totals are 64 input, 24 reported output and 88 returned tokens.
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

- Warmup: $T_W=16+8=24$ tokens, excluded.
- Measured: $T=4\times16+(8+3+8+5)=64+24=88$ tokens.
- Counterfactual inclusion: $T+T_W=88+24=112$ tokens and $4+1=5$ requests.

### Implementation boundary

Pinned `serving.py:1415,2019-2021,2738-2742` makes one warmup request the default. `serving.py:1454-1515` builds warmup inputs from the first dataset row and applies the 32-token cap. `serving.py:1515-1528` gathers warmup separately. The measured output list starts later at `1569-1570` and reaches `calculate_metrics` without W at `1638-1643,1689-1698`.

This chapter uses the single-turn native path. It does not infer a cold cache, a cache benefit or a real latency measurement.

### Next

The measured set is fixed. The next step establishes which client work belongs inside its 2.000-second duration.
