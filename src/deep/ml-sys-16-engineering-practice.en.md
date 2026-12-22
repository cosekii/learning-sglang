## Step 1 · Six moves make a change checkable

**One sentence.** A public debug log opens with a 7.047 s full 1B weight update, and six moves turn that number into a change anyone can rerun and review.

### On the stage

- The case is chapter 7's weight-update debug log: a full 1B update measured 7.047 s (Ch. 7 Step 1) and ended near 0.5 s after the fixes (Ch. 7 Step 7).
- Four cards stand for the six moves in order: reproduce (Step 2), read the source and measure (Steps 3–4), change one thing and verify (Step 5), hand off (Step 6).
- "Checkable" is defined in the subtitle: a stranger can rerun the test and inspect the evidence. A new machine can produce different timings, so the reproduction target is the same operation and a fresh measurement, not an identical 7.047 s.

### The numbers on the stage

$$\text{full 1B update}=7.047\text{ s}\;\rightarrow\;\approx 0.5\text{ s}$$

The 8B model's final update time is about 0.6 s. Both endpoints come from the same public log; chapter 7 derives the intermediate values.

### Next

Move 1 builds the evidence base: a public test that reruns the same update and measures it on the reader's hardware.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `sglang/latency-accelerate-for-weight-updates/readme.md` (`Test Results`, `Where Did All the Time Go?`).

## Step 2 · Move 1 of 6: reproduce with a public test

**One sentence.** The log ships a small unit test that starts two processes on two GPUs and replays the update measured at 7.047 s in the log, so readers can measure the same operation on their own hardware.

### On the stage

- `mp.spawn` starts two processes. Rank 0 broadcasts each named weight tensor into a fresh process group; rank 1 runs the engine and applies `update_parameter_from_distributed`.
- The test asserts at least two GPUs before it starts. Parameter names and shapes come from the model's state dict.
- The blue card holds the measured outcome: the full 1B update took 7.047 s, the number every later move works against.

### The numbers on the stage

$$\text{ranks}=2=1\text{ sender}+1\text{ engine}$$

The update covers every named tensor in the state dict, one broadcast per tensor. The per-tensor breakdown of the 7.047 s is chapter 7's Step 5 and is not repeated here.

### Next

With the cost reproducible, move 2 locates where in the source a request actually travels before any edit.

Sources: `sglang/latency-accelerate-for-weight-updates/readme.md`, `Test Results` unit-test code (<code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b</code>).

## Step 3 · Move 2 of 6: map two separate paths

**One sentence.** Before editing, the author maps a standalone batch-generation tool and the PPO rollout path separately instead of joining their five files into one request.

### On the stage

- The orange card is <code>openrlhf/<wbr>cli/<wbr>batch_inference.py</code>, a standalone generation and reward tool. It is not the entry point for PPO training.
- The blue path starts at <code>openrlhf/<wbr>cli/<wbr>train_ppo_ray.py</code>, which starts the PPO run. <code>openrlhf/<wbr>trainer/<wbr>ppo_utils/<wbr>experience_maker.py</code> asks the inference engine for rollout samples; <code>openrlhf/<wbr>trainer/<wbr>ray/<wbr>ppo_actor.py</code> is the actor-side file inspected next.
- <code>openrlhf/<wbr>trainer/<wbr>ray/<wbr>vllm_engine.py</code> wraps the rollout engine and holds its backend branch. There is no arrow from the standalone batch tool into this PPO path.
- The next step changes sources. Its engine-internal weight-update chain comes from the separate weight-update debug log, not from either generation path on this slide.

### The numbers on the stage

$$5\text{ files}=1+4$$

The 1 is the standalone batch tool; the 4 are PPO rollout files. The count covers the files the development log examines, not the whole repository. The two maps have different entry points and jobs.

### Next

Move 3 lists what could be slow in the separate weight-update log. Move 4 follows one `q_proj` tensor through that log's timers.

Sources: `rlhf/OpenRLHF/develop-log.md` sections on `batch_inference.py` (line 265), `train_ppo_ray.py` (line 440), `experience_maker.py` (line 451), `ppo_actor.py` (line 517), `vllm_engine.py` (line 523). The next step's engine layers come from `sglang/latency-accelerate-for-weight-updates/readme.md`.

## Step 4 · Moves 3–4 of 6: suspect, then measure q_proj

**One sentence.** A separate weight-update log follows `model.layers.0.self_attn.q_proj.weight` through each timer and finds 0.001 s of model work inside a 0.033 s interface call.

### On the stage

- The orange card lists this weight-update log's five suspects: slow https layers, Python call overhead, missing async updates, blocking during updates, and slow NCCL.
- The same `q_proj` tensor crosses Runtime → tokenizer manager → scheduler → tp worker → model runner. Its model-runner measurement is 0.001 s; the whole interface measurement for that same tensor is 0.033 s.
- Three `asyncio.sleep(0.01)` waits in the tokenizer manager account for 30 ms of this 33 ms call. The tensor and call do not change between these measurements.
- The slow first broadcast (1.4–1.8 s, whichever tensor goes first) is a separate finding, fixed by one warm-up barrier after the group starts. It is not part of the 0.033 s `q_proj` comparison.

### The numbers on the stage

$$3\times 10\text{ ms}=30\text{ ms of this }33\text{ ms q\_proj call}$$

$$0.033\div 0.001\approx 33\times\text{, rounded}$$

Removing the sleeps took the full 1B update from 7.047 s to 2.202 s; the warm-up barrier then brought it to about 0.5 s. Chapter 7 Steps 5 and 7 derive both transitions. Those full-model totals are background, not measurements of this one tensor.

### Next

Move 5 sets up two Hyperbolic PPO commands whose training inputs differ only in backend selection. This is another experiment, not a continuation of the `q_proj` timing run; the cited section retains no reward curves.

Sources: `sglang/latency-accelerate-for-weight-updates/readme.md`, `Where Did All the Time Go?` (suspect list, the same `q_proj` tensor's per-layer timings, sleep removal, first-broadcast tests).

## Step 5 · Move 5 of 6: set up a one-variable check

**One sentence.** Hyperbolic names a separate public experiment group whose two commands change only the backend selection among the training inputs; the log retains no reward curves or measured winner.

### On the stage

- The footnote explains that Hyperbolic 100K is the public experiment group's name. The blue card shows 100,000 prompts, 32 prompts per training batch and the same `rlhf-sglang` installed-software environment.
- The subtitle defines a backend as the engine that generates tokens. Run A selects `--backend sglang`; run B selects `--backend vllm`. Only that training input changes. Orange marks the backend choices, and red outlines the card currently being revealed.
- The formulas define `train_batch_size 32`, compare 100,000 prompts with groups of 32 for scale, and state that the public log retains no reward curves. This is a controlled setup, not a measured backend result.

### The numbers on the stage

$$\text{training-input differences}(A,B)=1$$

$$100{,}000=3{,}125\times32$$

The second equality only makes 100,000 prompts easier to picture against the visible group size of 32. It does not claim 3,125 actual training updates.

### Experiment setup behind the stage · not drawn

Both Hyperbolic commands enter `rlhf-sglang`, use Ray address `172.27.13.23:1234` and use the same `PYTHONPATH`. Both also set `micro_rollout_batch_size 32`, `rollout_batch_size 1024` and `max_samples 100000`. Output paths, run names and log destinations differ to label the runs; they are not training inputs.

The NV01 pair uses `rlhf-sglang` against `rlhf-vllm` and `train_batch_size 32` against 64. This step does not cite NV01 as a one-variable comparison.

The cited Hyperbolic section supplies two commands, not reward curves or an outcome. A rerun could compare the curves, but this chapter presents that as a protocol rather than a completed measurement.

### Next

Move 6 returns to the weight-update evidence and packs its test, numbers and smallest change. This step supplies the one-variable method, not a backend result.

Sources: `rlhf/OpenRLHF/develop-log.md`, Hyperbolic 100K commands (lines 1023–1142), especially the matching environment at lines 1029–1040 and 1087–1099 and the matching batch settings at lines 1060–1064 and 1118–1122. The NV01 contrast is at lines 709–826.

## Step 6 · Move 6 of 6: hand off something checkable

**One sentence.** The handoff ships the rerunnable test, the before/after numbers and the smallest diff, with one recorded boundary: a barrier that works locally still needs `device_ids=[0]` in CI.

### On the stage

- The test from Step 2 ships with the change, so reviewers rerun the evidence instead of trusting it.
- Before and after sit side by side: 7.047 s to about 0.5 s for 1B, about 0.6 s for 8B (Ch. 7 Step 7).
- The orange card contrasts a local pass with the project's tests after submission. That separate project run is CI; the code must choose its GPU explicitly there.
- The first formula keeps only the changed code lines this fix needs. That is what the caption means by the smallest change.
- The last card asks which code, test, CI and review evidence a merged PR leaves behind.

Implementation detail, not drawn on the stage: the log's closing lesson is that `dist.barrier()` without `device_ids` hangs in CI because the device default differs, so it uses `dist.barrier(device_ids=[0], group=pg)`.

### The numbers on the stage

$$7.047\text{ s}\rightarrow\approx 0.5\text{ s (1B)},\quad\approx 0.6\text{ s (8B)}$$

### Next

Step 7 separates the public PR's code, local tests, CI evidence and review outcome. For a service change, attach Ch. 5 Step 10's verification record: configuration, hardware, entry, logs, warm-up, successful runs, per-run metrics, output check and untested items. For a claimed speedup, also attach Ch. 14 Step 7's benchmark record with the exact request set, length distributions, seed and per-run spread. They are templates, not evidence from this weight-update case.

Sources: `sglang/latency-accelerate-for-weight-updates/readme.md`, closing notes on the warm-up barrier and the CI `device_ids` lesson. The service-verification template reused from Ch. 5 Step 10 follows [zero-to-sglang Part 0.2: Deploy Your First SGLang Server](https://zero-to-sglang.datawhale.cc/eng/part0/Part0-Deploy-Your-First-SGLang-Server.html) and [Part IV Chapter 1: Deploying SGLang with the Cookbook](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter1_Deploying-SGLang-with-the-Cookbook.html). The benchmark-record template reused from Ch. 14 Step 7 follows [zero-to-sglang Part I Chapter 5: Introduction to Benchmark](https://zero-to-sglang.datawhale.cc/eng/part1/Chapter5_Introduction_to_Benchmark.html), §§2 and 4–5.

## Step 7 · PR #2279: evidence before outcome

**One sentence.** PR #2279 has public code, local measurements and a final review, but GitHub retains no CI check runs for its head commit, so joining main does not prove which tests ran.

### On the stage

- The code card shows PR version `21fad9b0a398c66fdd9325461394c80850893bdf`, weight-update code and tests across 12 files, with 1,119 additions and 60 deletions. The chapter names that scope but does not call the diff tiny.
- The local-test card shows the public log's 7.047 s to roughly 0.5 s result for 1B. A formula names the two reported causes: three 10 ms sleeps per update call and a missing warm-up for the slow first broadcast.
- The CI card shows zero retained check runs and no raw CI log. A merge cannot fill those gaps or prove that CI passed.
- The review card shows four `CHANGES_REQUESTED` reviews before approval and addition to main on 2024-12-02. The last formula leads to the pinned CI trigger sequence.

### Formula and symbols

$$N_{\text{retained checks}}=0,\qquad R_{\text{change requests}}=4$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{\text{retained checks}}$ | Check runs returned for the PR head on 2026-11-30 | GitHub check-runs and workflow-runs APIs: both zero |
| $R_{\text{change requests}}$ | Reviews that requested changes before approval | PR review history |

### The numbers on the stage

$$\text{scope}=\text{weight-update code}+\text{tests},\quad 12\ \text{files},\quad +1{,}119/-60$$

$$4\times\mathrm{CHANGES\_REQUESTED}\rightarrow1\times\mathrm{APPROVED}\rightarrow\mathrm{ADDED\ TO\ MAIN}$$

The visible local timing comparison is $7.047\rightarrow\approx0.5$ s for 1B. These are before-and-after local timings, not fixed-head test fail/pass evidence.

### Evidence behind the stage · not drawn

The public log is pinned separately at <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>. It also reports about 0.6 s for 8B. Fixed-head fail-before/pass-after test evidence is not retained in the inspected artifacts. The PR adds a test command to `.github/workflows/pr-test.yml`, which proves registration only. Its final test file selects one CI case: small model, TP 1, DP 1 and Engine. The large model, TP 2, DP 2 and Server are outside that selection.

The branch was force-pushed at 02:33:55Z, approved at 07:23:13Z and merged at 07:23:18Z. The merge commit is `983bfcf386861812aeaf1f0495371549a94b01c1`. These records establish a fresh review on the final head, not a fresh CI run. The public note about `dist.barrier()` hanging in CI is a boundary note, not a retained raw CI log.

### Pinned CI rules · not drawn

The contribution guide pinned at `50ed4c011ffb37e1c16248b99deab7d4dbdde79b` requires `run-ci`. `/tag-run-ci-label` adds only the label and affects future commits; `/tag-and-rerun-ci` adds the label and starts checks on the current commit. A new commit needs fresh validation. These pinned rules tell a reader what to record for a new PR; they do not prove which rules ran or which checks passed on the 2024 PR.

### Next

Step 8 puts this pinned CI trigger sequence on the stage before the author checklist.

Sources: [zero-to-sglang Part IV Chapter 3: SGLang PR Workflow](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter3_SGLang-PR-Workflow.html), [PR #2279](https://github.com/sgl-project/sglang/pull/2279), [final CI-only test selection](https://github.com/sgl-project/sglang/blob/21fad9b0a398c66fdd9325461394c80850893bdf/test/srt/test_update_weights_from_distributed.py#L539-L567), [workflow registration diff](https://github.com/sgl-project/sglang/pull/2279/files), [reviews](https://github.com/sgl-project/sglang/pull/2279/reviews), [check-runs API](https://api.github.com/repos/sgl-project/sglang/commits/21fad9b0a398c66fdd9325461394c80850893bdf/check-runs), [pinned contribution guide](https://github.com/sgl-project/sglang/blob/50ed4c011ffb37e1c16248b99deab7d4dbdde79b/docs_new/docs/developer_guide/contribution_guide.mdx), and the public weight-update log at <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>.

## Step 8 · PR #123: each head keeps its own checks

**One sentence.** Constructed PR #123 starts at head A with no label or checks; its comment creates checks(A), and pushing B adds checks(B) without erasing A's result.

### On the stage

- The first event is the complete starting record: `head=A`, `label=none`, `checks=[]`. PR #123 is a constructed reader model, not a live GitHub run.
- An authorized `/tag-and-rerun-ci` comment adds `run-ci` and creates checks(A). The same A row changes from `queued` to `running` to `passed`: waiting, executing, then finished successfully.
- Pushing B changes the head to B and adds a separate checks(B) row. A's row stays `passed` in the history. B moves from `queued` to `running`, and the final state says `not passed`.
- Blue marks the persistent PR and check records. Orange marks a comment, push, or wait. Red outlines the record changing in that phase. The phone stage keeps the same PR fields and check statuses in compact rows.
- The formula area retains the whole sequence: A's three states, B's two shown states, A's preserved history, and `A passed ≠ B passed`.

### Formula and symbols

$$\mathrm{start}(123)=(H=A,\ \mathrm{label=none},\ \mathrm{checks=[]})$$

$$\texttt{/tag-and-rerun-ci on head A}\rightarrow \mathrm{checks}(A):\ \mathrm{queued}\rightarrow\mathrm{running}\rightarrow\mathrm{passed}$$

$$\mathrm{push}(B)\rightarrow H=B,\ \mathrm{checks}(A)=\mathrm{passed}\ \text{retained},\ \mathrm{checks}(B):\mathrm{queued}\rightarrow\mathrm{running}$$

$$\mathrm{passed}(\mathrm{checks}(A))\not\Rightarrow\mathrm{passed}(\mathrm{checks}(B))$$

| Symbol | Meaning | Source |
|---|---|---|
| $H$ | PR head commit visible now | The pinned guide's current-commit rule |
| $A$ | First constructed head, with its own retained check row | Constructed PR #123 |
| $B$ | Later constructed head on the same PR | The course's fresh-validation rule |
| $\mathrm{checks}(H)$ | The queued, running, or passed record attached to head $H$ | Constructed reader model; no live run claimed |

### The numbers on the stage

Set $H=A$ for the comment. The command creates checks(A), which finishes `passed`. Set $H=B$ after the push. The final record contains two rows: checks(A) remains `passed`, while checks(B) is only `running`. The number 123 identifies this constructed PR; it is not a measurement.

### Pinned scope

The commands come from the contribution guide at `50ed4c011ffb37e1c16248b99deab7d4dbdde79b`, not from PR #2279's 2024 records. The fresh-validation rule follows zero-to-sglang Part IV Chapter 3 §3.2. `/tag-run-ci-label` adds only the label for future commits; that alternative is not drawn here. Later command syntax and permission changes are not expanded. The chapter starts no real CI run and does not present the constructed states as a production trigger log.

### Next

Step 9 turns the course's author-responsibility advice into six answers to prepare before asking for review.

Sources: [pinned contribution guide](https://github.com/sgl-project/sglang/blob/50ed4c011ffb37e1c16248b99deab7d4dbdde79b/docs_new/docs/developer_guide/contribution_guide.mdx), `How to Trigger CI Tests`; [zero-to-sglang Part IV Chapter 3: SGLang PR Workflow](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter3_SGLang-PR-Workflow.html), §3.2.

## Step 9 · Before review: six author answers

**One sentence.** Before asking for review, answer six questions about your own change, then ask what else you can contribute besides code.

### On the stage

- The first blue card names the motivation: the public case starts with a 7.047 s weight update. A clear problem comes before a patch.
- The second blue card points to the public two-GPU test and shows 7.047 s becoming about 0.5 s. It defines a profile as time spent, showing where that time goes. Step 4 shows the first profile; Step 6 shows the after numbers.
- The first orange card combines two code-understanding checks. Map your files, edits, calls and other effects, then ask what fails if you delete a function. That deletion question is the course's concrete function-level self-test. Step 3's five-file map is an earlier example and is not presented as your diff here.
- The last orange card keeps the edits small and tested. The formula defines a dependency as another project's code, an abstraction as a shared helper, and a default as a starting value. Discuss these design changes before coding and link the discussion. If the change has none of them, record `none`; do not invent a discussion for the public case.
- The last formula asks what you can contribute besides code.

### The numbers on the stage

$$6=1+1+2+1+1$$

The terms count motivation, reproduction, the two code-understanding checks, the small-and-tested-edits check, and the design-discussion check. The public example supplies the first two answers. The orange cards ask for answers about your own edits; the chapter does not claim the public log answered them.

### Next

Step 10 answers the closing question with four non-code contributions, reviews four existing threads, then hands off to Chapter 17's fixed worker lists.

Sources: [zero-to-sglang Part 0.1: Coding Ethics and Open-Source Spirit](https://zero-to-sglang.datawhale.cc/eng/part0/Part0-Coding-Ethics-and-Open-Source-Spirit.html), `Coding ethics` §§1–4; `sglang/latency-accelerate-for-weight-updates/readme.md` for the public example.

## Step 10 · More than code: useful things to leave

**One sentence.** Documentation, translation, reproduction and finding a bug's cause are useful contributions; four review threads then lead into Chapter 17's fixed DP worker lists.

### On the stage

- The document card leaves setup notes so the next person can start faster.
- The translation card gives a concrete input and output: `update weights → 更新权重`. The mechanism stays the same; the reader gets it in a language they understand.
- The reproduction card leaves a command and numbers so the next person can check the result.
- The last card leaves a small failing case and its cause, so the next person can fix the right thing. The course calls this contribution issue isolation.
- The review formulas revisit four existing threads: data (Ch. 1, 13), weights (Ch. 6–8), waits (Ch. 1, 14) and memory (Ch. 2, 15).
- The last two lines open Chapter 17's separate part. A DP worker is a generator with its own fixed request list. Its Step 1 puts 128 requests on each of four workers; A finishes at slot 2 and D at slot 10, leaving an 8-slot wait.

### The numbers on the stage

$$\text{one system}\rightarrow\text{data}+\text{weights}+\text{waits}+\text{memory}$$

The four terms are review categories, not a new measurement. Their visible chapter references point back to the chapters that developed each thread.

### Next

Chapter 17 starts a separate part, so this chapter does not end with a question. Step 1 fixes 128 requests on each of four DP workers. Worker A finishes at slot 2 and worker D at slot 10; training waits 8 more slots.

Sources: [zero-to-sglang Part 0.1: Coding Ethics and Open-Source Spirit](https://zero-to-sglang.datawhale.cc/eng/part0/Part0-Coding-Ethics-and-Open-Source-Spirit.html), `Open-source spirit`.
