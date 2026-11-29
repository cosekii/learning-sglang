## Step 1 · One token, two scores

**One sentence.** The rollout engine and the training engine hold the same weights, yet they can score the same token differently, so the PPO ratio is not 1 before any learning happens.

### On the stage

- The plain card is one sampled token, `" York"`. The blue card is the rollout engine's log prob for it, `−2.318417`; the orange card is the training engine's, `−2.318442`. Both log probs are constructed teaching values, as the footnote says.
- The gap line derives `|−2.318417 − (−2.318442)| = 0.000025` from the two cards.
- Chapter 7 showed new weights travelling from training to rollout, so both engines can hold identical weight bytes. Chapter 8 Step 4 showed the actor loss dividing by the behaviour policy's probability (the ratio). If the sampler's score and the trainer's score differ, that ratio starts off-centre even when the policy has not moved.

### What a log prob is

A language model outputs a probability for every candidate next token. The log prob is the logarithm of the chosen token's probability: always negative, and closer to 0 means the model was more confident. Training and rollout each run a forward pass over the same token sequence and read off this score.

### Why a small gap matters

`Awesome-ML-SYS-Tutorial/rlhf/slime/mismatch/blog-cn.md` defines the mismatch this way: with identical weights, the two engines still produce slightly different log probs for the same token sequence. The PPO update assumes the distribution that sampled the data and the distribution inside the loss are the same policy. A gap between the engines quietly breaks that assumption, turning nominally on-policy training slightly off-policy. This chapter does not reuse the article's experiment sections, which still carry TODO markers; Thinking Machines' RL check (Step 4) is the verified demonstration that the gap can destabilize training if it is ignored.

### Next

The gap exists before any fix. The next step shows where it comes from: the order in which additions happen.

## Step 2 · The same sum in two orders

**One sentence.** Floating-point addition rounds every step, so the same numbers added in two orders can give two different results — and the two engines add in different orders.

### On the stage

- The plain card holds three numbers: 0.1, 0.2, 0.3. The blue card adds the left pair first, `(0.1 + 0.2) + 0.3`, and gets `0.6000000000000001`. The orange card adds the right pair first, `0.1 + (0.2 + 0.3)`, and gets exactly `0.6`. This is real IEEE-754 arithmetic, reproducible in any programming console.
- The formula lines give the mechanism: a float keeps about 16 significant digits and rounds the rest; a kernel (the GPU routine that performs one math step) splits long sums differently depending on matrix shape; rollout decodes one token at a time with tiny matrices while training prefills a whole batch with large ones; different shapes lead to different split choices, different addition orders and slightly different scores.

### The original analysis

Thinking Machines Lab's "Defeating Nondeterminism in LLM Inference" (2025-09-10, https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/) makes two precise claims behind this step. First, a single kernel run is deterministic: repeating the same matmul 1,000 times gives bitwise-identical output. Second, the reduction order inside a kernel depends on batch size — for example a matrix row computed alone (as a matvec) can differ from the same row computed inside a large batched matmul. Since server load varies, batch size varies, so outputs vary. `blog-cn.md` retells the same root cause and adds the RL workload asymmetry: rollout is a decode process, one token at a time, while training is a prefill process over the full batch.

### What this step does not claim

The 0.1 + 0.2 + 0.3 example proves only that addition order can change a result; it is not a model computation. Real log-prob gaps come from long chains of such roundings across layers, and their size is a per-run measurement (Step 3), not a constant.

### Next

The next step shows how a real run measures the gap instead of guessing it.

## Step 3 · Measure the gap first

**One sentence.** slime saves the rollout engine's log probs with every sample, the training side recomputes its own, and `--get-mismatch-metrics` reports the distance between them without touching the loss.

### On the stage

- The blue card is the rollout side: `--use-rollout-logprobs` stores the score the sampler actually used, saved with each sample. The orange card is the training side, recomputing scores with one forward over the batch. The plain card names the reported metrics: `train_rollout_logprob_abs_diff`, `mismatch_kl` and `mismatch_k3_kl`.
- The formula lines state that `--get-mismatch-metrics` only measures and does not change the loss, gloss KL as one distance score between two probability lists (0 means identical), and cite slime's GLM-5 alignment gate: the check passes only below an abs diff of `0.000001`.

### Pinned names

All flag and metric names come from `THUDM/slime@9bbe3377d640ff7026e301ccdbf77cbb333e5501`, `examples/train_infer_mismatch_helper/README.md`: `--use-rollout-logprobs` keeps the rollout engine's log probabilities, `--get-mismatch-metrics` turns on metrics only, and the metric list includes `mismatch_kl` (a forward-KL estimator), `mismatch_k3_kl`, `mismatch_training_ppl`, `mismatch_rollout_ppl` and `train_rollout_logprob_abs_diff`. The GLM-5 gate comes from `THUDM/slime@859938dcb2b0791dbae9084a4d9ae91a4f38f3b7`, `docs/en/advanced/reproducibility.md`: the end-to-end test asserts `train_rollout_logprob_abs_diff < 1e-6`.

### The K3 score

`mismatch_k3_kl` uses the k3 estimator from John Schulman's KL-approximation notes (http://joschu.net/blog/kl-approx.html): for each token it computes `r − log r − 1` with `r = exp(logp_rollout − logp_train)`, a per-token quantity that is always non-negative and equals 0 exactly when the two scores agree. It needs only the two engines' log probs for the sampled tokens, which is why slime can report it without extra forward passes.

### Next

With the gap measured, the next two steps close it in two different ways: make the engines agree, or correct the update.

## Step 4 · Align the kernels

**One sentence.** Batch-invariant kernels keep one addition order for every batch size, so identical requests stop diverging — Thinking Machines measured 80 distinct answers out of 1,000 dropping to 1, at a speed cost.

### On the stage

- The blue card is the default: of 1,000 identical temperature-0 requests, 80 distinct answers, at 26 s per batch. The orange card is the batch-invariant version: 1 distinct answer, at 42–55 s per batch. The plain card is the RL check: with alignment, KL between rollout and training stays at 0, versus about 0.001 with importance weighting alone.
- The formula lines add: default kernels hold the same answer for 102 tokens and split at token 103; the aligned operators are RMSNorm, matmul and attention; SGLang exposes this as `--enable-deterministic-inference`; the cost on their setup is 26 s → 42–55 s per batch.

### The reported numbers

All numbers in this step are reported by Thinking Machines (same post as Step 2): 1,000 completions of 1,000 tokens from Qwen3-235B-A22B-Instruct-2507 at temperature 0 produced 80 unique completions under vLLM's default kernels (the most common appearing 78 times), all identical under their batch-invariant kernels; the answers agreed for the first 102 tokens and split at token 103. Their RLVR run on BigMath collapsed without off-policy correction, held KL near 0.001 with importance weighting, and held KL flat at 0 with a bitwise-aligned sampler and trainer. Serving cost on Qwen3-8B moved from 26 s (default) to 55 s (unoptimized deterministic) or 42 s (improved attention kernel) per batch. SGLang's "Towards Deterministic Inference in SGLang and Reproducible RL Training" (2025-09-22, https://lmsys.org/blog/2025-09-22-sglang-deterministic/) reports the same approach in SGLang with an average slowdown of about 34%.

### A moved example

`blog-cn.md` links slime's `examples/true_on_policy` directory for this mode. That directory no longer exists at the pinned slime revision; the current recipe is `docs/en/advanced/reproducibility.md` (`@859938dc`), which combines SGLang deterministic inference with Megatron's deterministic mode and, for the GLM-5 structure, a batch-invariant DeepGEMM build, gated by the `1e-6` logprob check from Step 3. This chapter cites the current recipe and does not repeat the article's stale path.

### Next

Alignment is exact but slows the kernels down. The next step keeps the fast kernels and fixes the update instead.

## Step 5 · Correct the update instead

**One sentence.** Importance sampling reweights each token's update by trainer ÷ rollout, and slime's TIS/MIS rules truncate, mask or veto the weights that leave a trusted range.

### On the stage

- The blue card computes one weight per token: `w = train ÷ rollout` (a ratio of probabilities; `w = 1` means the engines agree). The orange cards are three correction rules from slime's example config: TIS truncates `w` into `[0.5, 2.0]`, MIS masks an out-of-range token to `w = 0` so it teaches nothing, and the veto drops the whole sequence if any token's ratio falls below `0.0001`.
- The formula lines add: the switch is `--use-tis` with `mis.yaml`; weights can aggregate at token, sequence or geometric level; batch normalization rescales the weights to average 1 across the batch; the bypassing variant reuses rollout scores as the old policy and skips one training-engine re-forward; Thinking Machines' RL check held KL at about 0.001 with this kind of reweighting.

### The pinned config

`mis.yaml` at `THUDM/slime@9bbe3377d640ff7026e301ccdbf77cbb333e5501` sets `use_tis: true`, `use_rs: true`, `tis_level: "token"`, `tis_mode: "truncate"` with `tis_lower_bound: 0.5` and `tis_upper_bound: 2.0`, `tis_batch_normalize: true`, and `rs_veto_threshold: 1.0e-4`. The helper README documents the three levels (token is simple but biased; sequence is unbiased with high variance; geometric is the compromise), the bypassing-PPO variant that skips the re-forward, and the decoupled three-policy variant. These are defaults of one example file, not universal constants.

### Why masking is a trust region

Yingru Li and Jiacai Liu's "Part 3: Trust Region Optimization via Sequence Masking" (https://richardli.xyz/post/rl-collapse-part3/) gives the reading behind MIS: a token whose behaviour probability is far from the trainer's sits outside the region where the correction is trustworthy, and clipping still admits it with a large weight, so masking removes it from the gradient entirely. Their sequence-level analysis also motivates the geometric level: a product of per-token ratios grows with sequence length, while the geometric mean stays length-invariant.

### Next

Both fixes are now on the table. The last step matches each one to a goal.

## Step 6 · Pick by goal

**One sentence.** slime's usage guide matches the fix to the goal: align the backends to eliminate the gap exactly, or correct the update to keep throughput — and both need the rollout score saved without post-processing.

### On the stage

- The blue card is alignment: exact, KL = 0, but the kernels run slower and the backend choices are constrained. The orange card is correction: approximate, KL ≈ 0.001 in Thinking Machines' RL check, but the fast kernels stay and only the bounds need tuning.
- The formula lines state slime's guide (eliminate → align; keep throughput → correct), note that both fixes need unprocessed rollout scores, and close the chapter: with the numbers checked, the next chapter asks whether rollout itself can generate less — speculative decoding in RL.

### The usage guide

`blog-cn.md`'s guide section recommends Truly-On-Policy-style alignment when the goal is to eliminate the mismatch, and an algorithmic correction such as MIS when the goal is to keep throughput. That recommendation is design guidance from the slime team; this chapter does not repeat the article's own measured curves, which still carry TODO markers. The verified trade-off pair on the stage is from Step 4's sources: KL = 0 at 42–55 s per batch against KL ≈ 0.001 with the default kernels' speed.

### The post-processing caveat

Both fixes compare the sampler's score with the trainer's score token by token, so the sampled tokens must reach training untouched. `blog-cn.md` points out that agent pipelines often post-process responses — Search-R1 trims them in `search_r1/llm_agent/generation.py` and slime's retool example does the same in `examples/retool/generate_with_retool.py` — and any such trimming breaks the token-to-score match. The article reports that removing the post-processing still reached similar rewards on strong base models; re-forwarding a trimmed response on the rollout engine would restore scores but adds a full extra pass. Chapter 13 Step 8's padded, untrimmed training batch is the shape this chapter's fixes assume.

### Next

Chapter 12 follows one more rollout saving: a draft model that guesses several tokens so the target verifies them in one pass, and what that costs when the target itself keeps changing during RL.
