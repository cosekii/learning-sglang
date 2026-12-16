## Step 1 · One token, two scores

**One sentence.** The same weights, preceding tokens and chosen token can still produce two log probs, so the probability ratio in the update starts away from 1.

### On the stage

- The first card gives the same input to both engines: preceding token `"New"`, then chosen token `" York"`. The token's probability depends on that preceding context, so the context must match too.
- Phase 1 writes rollout's constructed log prob, `−2.318417`. Phase 2 writes training's constructed log prob, `−2.318442`. Both engines hold the same weights after Ch. 7 Step 6's complete update.
- Phase 3 changes the PPO ratio card from `w = ?` to `w = 0.999975`. Ch. 8 Step 4 introduced this ratio in the actor loss. It compares probabilities, not log probs. The final lines contrast matching scores, which would give `w = 1`, with this example: training gives the token a slightly smaller probability, so `w < 1`.

### Formula and symbols

$$d=|\ell_r-\ell_t|,\qquad w=\frac{p_t}{p_r}=\exp(\ell_t-\ell_r)$$

| Symbol | Meaning | Source |
|---|---|---|
| $\ell_r$ | Rollout log prob for the chosen token | This step's blue card |
| $\ell_t$ | Training log prob for the same context and token | This step's orange card |
| $e$ | The fixed base of the natural exponential, approximately 2.71828 | The stage's $\exp(x)=e^x$ line |
| $p_r,p_t$ | The two engines' probabilities for that token | $p_r=e^{\ell_r}$, $p_t=e^{\ell_t}$ |
| $d$ | Absolute log-prob gap | This step |
| $w$ | Training probability divided by rollout probability | Ch. 8 Step 4's ratio |

### The numbers on the stage

$$d=|-2.318417-(-2.318442)|=0.000025$$

$$w=\exp(-2.318442+2.318417)=\exp(-0.000025)\approx0.999975$$

A log prob is the logarithm of a probability, so it is non-positive. A value closer to 0 means a higher probability. The ratio compares $p_t$ with $p_r$; dividing the two displayed log probs would be a different and incorrect calculation.

### Why the gap matters

`Awesome-ML-SYS-Tutorial/rlhf/slime/mismatch/blog-cn.md` defines the mismatch this way: identical weights do not guarantee identical log probs across two engines. The actor update expects the sampler and the loss to refer to the same policy. Different scores move the ratio away from 1 before any training update. This chapter does not use the article's TODO experiment sections.

### Next

The next step isolates one reason for the gap: floating-point addition can change with its order.

## Step 2 · The same sum in two orders

**One sentence.** Binary64 rounds an unrepresentable sum, so two addition orders can print different results.

### On the stage

- Both order cards start from the same three binary64 literals: 0.1, 0.2 and 0.3.
- Order A keeps `(0.1 + 0.2) + 0.3` visible while its body first computes the left pair as `0.30000000000000004`, then prints `0.6000000000000001`.
- Order B keeps `0.1 + (0.2 + 0.3)` visible while its body computes the right pair as `0.5`, then prints `0.6`. The operands remain on both settled cards. “Printed” matters: binary64 does not store the mathematical decimal 0.6 exactly.
- The final lines connect the example to GPU kernels. A kernel is a GPU math routine that combines many numbers into one result, and matrix shape can change its addition order. Rollout decode and training prefill can therefore add in different orders.

### Formula and symbols

$$(a+b)+c\;\text{need not equal}\;a+(b+c)$$

| Symbol | Meaning | Source |
|---|---|---|
| $a,b,c$ | Binary64 values 0.1, 0.2 and 0.3 | This step's input card |
| $+$ | Binary64 addition, rounded to a representable result when needed | This step |

### The numbers on the stage

Python or JavaScript binary64 reproduces the displayed sequence:

```text
0.1 + 0.2                  → 0.30000000000000004
(0.1 + 0.2) + 0.3          → 0.6000000000000001
0.2 + 0.3                  → 0.5
0.1 + (0.2 + 0.3)          → 0.6
```

Binary64 has a 53-bit significand, roughly 15–17 decimal digits. This example does not describe bf16, fp16 or fp32 precision. Rounding occurs when the exact result cannot be represented, not on every addition.

### Scope

This is a real arithmetic example, not a model computation. It proves that addition order can change a result. It does not predict the size of a model's log-prob gap.

Sources: [Thinking Machines' floating-point and batch-invariance analysis](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/), and `blog-cn.md`'s rollout-decode versus training-prefill section.

### Next

The next step calculates an absolute difference from one saved pair of scores.

## Step 3 · Measure the gap first

**One sentence.** Rollout saves its log prob, training recomputes its own, and slime calculates their absolute difference.

### On the stage

- The blue card carries Step 1's rollout log prob into a sample record. The orange card changes from `log prob = ?` to `−2.318442` after training recomputes it.
- The metrics card changes from `abs diff = ?` to `abs diff = 0.000025`, labelled `train_rollout_logprob_abs_diff`.
- The comparison line names slime's GLM-5.2 EP8 regression limit: the constructed `0.000025` is 25 times its `0.000001` threshold. The line labels the gap as constructed and the threshold as that test's limit, not a universal gate.

### Formula and symbols

$$d=|\ell_r-\ell_t|$$

| Symbol | Meaning | Source |
|---|---|---|
| $\ell_r,\ell_t$ | Rollout and training log probs for the same sampled token | Step 1 |
| $d$ | Absolute log-prob difference | This step |

### The numbers on the stage

$$d=|-2.318417-(-2.318442)|=0.000025=25\times0.000001$$

This step teaches one measurement: absolute log-prob difference. The comparison says the constructed gap is 25 times the reference gate; it does not say this constructed example came from the gated test.

### Worked numbers behind the stage

Slime also reports `mismatch_k3_kl`, which is not drawn on this slide. For samples drawn from rollout, its K3 values estimate $\mathrm{KL}(p_r\|p_t)$:

$$r=\exp(\ell_t-\ell_r),\qquad k_3=r-\log r-1$$

Using the same two scores without rounding an intermediate value:

$$k_3=\exp(-0.000025)+0.000025-1\approx3.125\times10^{-10}$$

K3 is zero when the scores match and non-negative for every sampled token. The absolute-difference card does not depend on this second metric.

### Pinned implementation names

`--get-mismatch-metrics` reports mismatch metrics without changing the loss. It requires `custom_tis_function_path`, and the training engine still recomputes log probs for those metrics. `--use-rollout-logprobs` is a separate switch: it selects rollout log probs for the loss's importance ratios; it is not a switch for saving scores, and it is mutually exclusive with `--use-tis`.

The reference gate belongs to slime's six-layer GLM-5.2 single-node EP8 regression test. EP8 assigns expert layers to eight workers; that layout is outside this chapter. The metric list also includes `mismatch_kl`, `mismatch_k3_kl`, `mismatch_training_ppl` and `mismatch_rollout_ppl`, none of which is drawn on this slide.

Sources: `THUDM/slime@9bbe3377`, <code>examples/<wbr>train_infer_mismatch_helper/<wbr>README.md:20-22,179-192</code>, `mis.py:349-353`, and <code>slime/<wbr>utils/<wbr>arguments.py:750-763,1324-1335</code>; `THUDM/slime@859938dc`, <code>docs/<wbr>en/<wbr>advanced/<wbr>reproducibility.md:74</code>.

### Next

The next two steps handle the gap in different ways: align the engines, or correct the update.

## Step 4 · Keep one addition order as batch changes

**One sentence.** Batch-invariant kernels keep the same grouping of partial sums across batch sizes, so identical requests stop diverging.

### On the stage

- A split is a group of partial sums that are joined later. The default card starts with the constructed pair `batch 1: split 4`, then changes to `batch 32: split 1`. Small batches can need split additions for lack of parallel work; these exact counts are illustrations, not reported measurements.
- The batch-invariant card keeps `every batch: split 4`. Fixed split 4 is one possible invariant implementation, not the definition or the only choice.
- The default card then adds `reported: 80 / 1,000 answers`; the invariant card adds `reported: 1 / 1,000 answers`. The `reported` label separates those measured outcomes from the constructed split values on the result lines. The final formula preserves the required experimental input: temperature 0.

### The reported completion experiment

Thinking Machines used Qwen3-235B-A22B-Instruct-2507, one prompt and 1,000 temperature-0 completions of 1,000 tokens. Default kernels produced 80 distinct answer sequences; batch-invariant kernels produced one. The answers shared the first 102 tokens and diverged at token 103. These measured outcomes sit beside the constructed split illustration; the split counts did not come from the experiment.

### Worked numbers behind the stage

The RL result is background, not another mechanism on this slide. In Thinking Machines' separate BigMath RLVR run with Qwen2.5-VL Instruct 8B and maximum rollout length 4,096, KL stayed flat at 0 with bitwise sampler–trainer alignment. Importance weighting stayed around 0.001 with occasional spikes. Batch-invariant rollout alone does not prove bitwise agreement with a different training engine.

Thinking Machines' separate serving experiment used one GPU with Qwen3-8B and 1,000 requested sequences of 90–110 output tokens. It reported **26 seconds** with default vLLM, **55 seconds** with unoptimized deterministic vLLM, and **42 seconds** after improving the deterministic attention kernel. These are total times for that serving experiment, not “seconds per batch,” and they are not drawn on this slide.

SGLang exposes deterministic rollout with `--enable-deterministic-inference`. Its separate offline Qwen3-8B TP1 H200 measurements reported a 34.35% average slowdown across FlashInfer and FA3, not a universal overhead. Slime's current recipe also makes the Megatron trainer deterministic; the SGLang flag alone is insufficient for bitwise sampler–trainer alignment.

Sources: [Thinking Machines' completion, RL and performance sections](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/), [SGLang's deterministic-inference report](https://lmsys.org/blog/2025-09-22-sglang-deterministic/), and `THUDM/slime@859938dc`, `docs/en/advanced/reproducibility.md`.

### Next

The next step keeps the fast kernels and caps token weights instead.

## Step 5 · Correct the update instead

**One sentence.** TIS `truncate` caps weights above 2 and leaves its lower bound unused.

### On the stage

- The blue card starts with three constructed raw token ratios: `[0.4, 1.2, 2.7]`.
- The TIS card changes from `capped w = ?` to `[0.4, 1.2, 2.0]`. Only 2.7 changes. In `truncate` mode, the configured 0.5 lower bound is unused.
- The final line labels these as TIS outputs **before later correction rules**, so they are not presented as final normalized weights.

### Formula and symbols

$$w_i=\frac{p_t(x_i)}{p_r(x_i)}=\exp(\ell_t(x_i)-\ell_r(x_i))$$

$$t_i=\min(w_i,2)$$

| Symbol | Meaning | Source |
|---|---|---|
| $w_i$ | Raw training-to-rollout probability ratio for token $i$ | This step |
| $t_i$ | Ratio after TIS `truncate`, before batch normalization | `mis.py` |
| $\ell_t(x_i),\ell_r(x_i)$ | Training and rollout log probs for token $x_i$ | Step 1's definition |

### The numbers on the stage

| Raw $w_i$ | TIS $t_i$ before batch normalization |
|---:|---:|
| 0.4 | 0.4 |
| 1.2 | 1.2 |
| 2.7 | 2.0 |

This is one correction rule on this stage. The next step draws the RS mask; the final normalization and remaining configuration stay below.

### Example config outside this slide

The next step isolates rejection sampling (RS) on the same raw ratios. This section keeps the remaining configuration outside the current slide.

The same config enables batch normalization. It uses the TIS weights and the original valid-token mask, so this three-token example has mean `(0.4 + 1.2 + 2.0) / 3 = 1.2`. The normalized TIS weights are `[1/3, 1, 5/3]`. Applying the separate RS mask leaves only the middle token, whose normalized ratio is 1.0. These normalized values are not drawn on this stage; Step 6 draws the RS mask itself.

The config also enables a veto: if any valid token's raw ratio is below `0.0001`, the helper masks the whole sequence. Token, sequence and geometric aggregation stay outside this worked example.

Bypassing PPO is a different algorithm, not another TIS rule. Standard PPO recomputes the old policy's log probs with the training engine. Bypassing PPO instead uses the rollout log probs saved with each generated token as the old policy in PPO's importance-ratio denominator. `--use-rollout-logprobs` selects this path, so the training engine skips that old-policy re-forward over the generated trajectories. The current training policy still performs its own forward work for the numerator and update. This flag is mutually exclusive with `--use-tis`: bypass reuses rollout scores as the old policy, while TIS computes a training-to-rollout ratio and corrects it.

**Decoupled PPO · omitted/not expanded.** It uses three roles: the target policy being updated, a proximal old policy recomputed by Megatron at each training step to anchor PPO clipping, and SGLang's behavior policy that generated the samples and supplies the off-policy correction; unlike bypass, it keeps that proximal recomputation and separate correction instead of replacing the old policy with saved rollout log probs.

The rl-collapse article motivates masking especially for very high-weight out-of-distribution samples: clipping retains such a sample with a large capped weight, while masking removes its gradient. Slime's two-sided token mask is an additional implementation detail.

Sources: `THUDM/slime@9bbe3377`, <code>examples/<wbr>train_infer_mismatch_helper/<wbr>mis.yaml:2-39</code>, `mis.py:58-82,98-112,213-245`, the helper README's `Bypassing PPO importance sampling`, `Decoupled, 3-policy PPO Importance Sampling` and `APIs of Algorithms` sections, and [rl-collapse Part 3](https://richardli.xyz/post/rl-collapse-part3/).

### Next

The next step applies RS to the same raw ratios and shows which token keeps its gradient contribution.

## Step 6 · Reject tokens with RS

**One sentence.** RS masks raw ratios outside `[0.5, 2.0]` out of the loss and its average without changing the stored ratios.

### On the stage

- The raw and TIS cards repeat Step 5's constructed values: `[0.4, 1.2, 2.7]` and `[0.4, 1.2, 2.0]`.
- The RS card changes from `mask = ?` to `[0, 1, 0]`. Only 1.2 lies inside the inclusive interval `[0.5, 2.0]`, so only the middle token keeps its gradient contribution.
- The loss-average denominator changes from 3 to 1. The raw ratios stay unchanged. TIS caps a weight; RS removes a token's gradient contribution.

### Formula and symbols

$$m_i=\mathbf{1}(0.5\leq w_i\leq2.0),\qquad D=\max\left(\sum_i m_i,1\right)$$

| Symbol | Meaning | Source |
|---|---|---|
| $w_i$ | Raw training-to-rollout probability ratio for token $i$ | Step 5 |
| $m_i$ | RS loss mask after starting with three valid tokens | `mis.py` |
| $D$ | Denominator for this one-sequence masked loss average | `get_sum_of_sample_mean` in `loss.py` and `cp_utils.py` |
| $\mathbf{1}$ | 1 when the condition is true, otherwise 0 | Interval test in `mis.py` |

### The numbers on the stage

| Raw $w_i$ | $m_i$ | In the loss average? |
|---:|---:|---|
| 0.4 | 0 | No: $0.4<0.5$ |
| 1.2 | 1 | Yes: $0.5\leq1.2\leq2.0$ |
| 2.7 | 0 | No: $2.7>2.0$ |

$$D=\max(0+1+0,1)=1$$

For one sequence under CP1 and the default per-sample reduction, `get_sum_of_sample_mean` applies the modified mask and clamps the denominator to at least 1.

The shown configuration enables both rules: TIS supplies weights and RS supplies the mask. RS reads the raw ratios, not the TIS-capped values. The helper multiplies the original valid-token mask by this interval test. A rejected token has zero gradient contribution and does not count in the loss average. The example does not show batch normalization, veto, aggregation, bypass or Decoupled PPO.

### Worked numbers behind the stage

The config leaves both RS bounds null, so the helper reuses the TIS bounds 0.5 and 2.0. The interval includes both endpoints. If all three tokens were rejected, the numerator and mask sum would both be 0; the reduction returned by `get_sum_of_sample_mean` clamps the denominator to 1, giving an average of 0 rather than a division by zero.

### Next

The last step selects alignment or correction by goal, then returns to rollout's remaining work.

Sources: `THUDM/slime@9bbe3377`, <code>examples/<wbr>train_infer_mismatch_helper/<wbr>mis.yaml:2-39</code>, `mis.py:98-112,199-216`, `slime/backends/megatron_utils/loss.py:480-488`, `cp_utils.py:59-64,85-92`, and the helper README's rejection-sampling configuration.

## Step 7 · Pick by goal

**One sentence.** Alignment targets exact scores, while correction keeps fast kernels and leaves the numerical score gap in place.

### On the stage

- The goal card first reads `exact scores`, and the alignment card reads `selected`. Alignment needs deterministic computation on both rollout and trainer.
- The goal then changes to `fast kernels`, and the correction card changes to `selected`. The caption and subtitle keep the warning that correction changes the update while the engines' score gap remains.
- The final card introduces the next chapter's visible workload: one rollout-model pass per generated token. It asks whether a helper model can guess several tokens for the rollout model to verify together.

### Choice and evidence boundaries

Slime's usage guide recommends backend alignment to eliminate mismatch and algorithmic correction to preserve fast kernels. Correction needs matching, unprocessed rollout log probs for its ratios. Alignment does not need those scores to function, although measuring or validating the mismatch still requires scores from both sides.

Step 5's bypass is another update-side choice, not a TIS rule. Its visible formula names `--use-rollout-logprobs`: the saved rollout log probs become PPO's old policy, so training skips the old-policy re-forward. It cannot be combined with `--use-tis`; TIS still needs training and rollout scores to form its ratio.

The RL source's zero KL belongs to bitwise alignment. Its roughly 0.001 KL belongs to importance weighting in a separate RL setup. Neither value is paired with the serving experiment's 26, 42 or 55 seconds as a measured trade-off. No local benchmark establishes correction's end-to-end throughput here.

### The post-processing caveat

For correction, sampled tokens must reach training untouched so each rollout log prob matches the right token. `blog-cn.md` notes response trimming in Search-R1 and slime's retool example. Trimming breaks that correspondence. Re-forwarding a trimmed response on the rollout engine can restore matching scores at the cost of another pass. This caveat belongs to correction, not to the arithmetic mechanism of kernel alignment.

### Next

Chapter 12 calls the helper a draft model and the rollout model the target. The draft guesses several tokens and the target verifies them together. The last card's `1 rollout pass / token` is the work that approach tries to reduce.
