## Step 1 · Six moves make a change checkable

**One sentence.** A public debug log opens with a 7.047 s full 1B weight update, and six moves turn that number into a change anyone can rerun and review.

### On the stage

- The case is chapter 7's weight-update debug log: a full 1B update measured 7.047 s (Ch. 7 Step 1) and ended near 0.5 s after the fixes (Ch. 7 Step 7).
- Four cards stand for the six moves in order: reproduce (Step 2), read the source and measure (Steps 3–4), change one thing and verify (Step 5), hand off (Step 6).
- "Checkable" is defined in the subtitle: a stranger can rerun the evidence and see the same numbers.

### The numbers on the stage

$$\text{full 1B update}=7.047\text{ s}\;\rightarrow\;\approx 0.5\text{ s}$$

The 8B model's final update time is about 0.6 s. Both endpoints come from the same public log; chapter 7 derives the intermediate values.

### Next

Move 1 builds the evidence base: a public test that reproduces the 7.047 s cost on anyone's machine.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `sglang/latency-accelerate-for-weight-updates/readme.md` (`Test Results`, `Where Did All the Time Go?`).

## Step 2 · Move 1 of 6: reproduce with a public test

**One sentence.** The log ships a small unit test that starts two processes on two GPUs and replays the same 7.047 s update, so the cost does not depend on one author's machine.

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

## Step 3 · Move 2 of 6: map the source first

**One sentence.** Before editing, the author traces the request through five named files — entry, rollout glue and engine wrapper — and only then starts changing code.

### On the stage

- `openrlhf/cli/train_ppo_ray.py` starts the PPO run.
- `openrlhf/trainer/ppo_utils/experience_maker.py` and `openrlhf/trainer/ray/ppo_actor.py` ask the inference engine for samples during rollout.
- `openrlhf/trainer/ray/vllm_engine.py` wraps the inference engine, and `openrlhf/cli/batch_inference.py` holds the branch that picks the vllm or SGLang backend.
- Inside the engine, the update call travels Runtime → tokenizer manager → scheduler → tp worker → model runner. Step 4 times each of these layers.

### The numbers on the stage

$$5\text{ files}=1\text{ entry}+2\text{ glue}+2\text{ engine-side}$$

The count covers the files the development log examines, not the whole repository.

### Next

Move 3 lists what could be slow; move 4 puts a timer on every layer of the mapped path.

Sources: `rlhf/OpenRLHF/develop-log.md` sections on `batch_inference.py` (line 265), `train_ppo_ray.py` (line 440), `experience_maker.py` (line 451), `ppo_actor.py` (line 517), `vllm_engine.py` (line 523); engine layers from the weight-update log's suspect list.

## Step 4 · Moves 3–4 of 6: suspect, then measure

**One sentence.** Five written suspects become five experiments, and one timer per layer splits the call into 0.001 s of model work inside 0.033 s of waiting.

### On the stage

- The orange card lists the log's five suspects: slow https layers, Python call overhead, missing async updates, blocking during updates, and slow NCCL.
- The blue cards hold the measurements: the model runner finished a tensor in 0.001 s while the whole interface call took 0.033 s, and three `asyncio.sleep(0.01)` waits account for 30 ms of every 33 ms call.
- The slow first broadcast (1.4–1.8 s, whichever tensor goes first) is a separate finding, fixed by one warm-up barrier after the group starts.

### The numbers on the stage

$$3\times 10\text{ ms}=30\text{ ms of every }33\text{ ms call}$$

$$0.033\div 0.001\approx 33\times\text{, rounded}$$

Removing the sleeps took the full 1B update from 7.047 s to 2.202 s; the warm-up barrier then brought it to about 0.5 s. Chapter 7 Steps 5 and 7 derive both transitions.

### Next

Move 5 checks the change the way the log checks its engine integration: two runs that differ in exactly one flag.

Sources: `sglang/latency-accelerate-for-weight-updates/readme.md`, `Where Did All the Time Go?` (suspect list, per-layer timings, sleep removal, first-broadcast tests).

## Step 5 · Move 5 of 6: verify with one variable

**One sentence.** The log's head-to-head keeps one PPO recipe with 100,000 prompts and changes only the backend flag, so any difference belongs to the new integration and nowhere else.

### On the stage

- Both runs share the same model, the same prompt data and the same PPO configuration with `max_samples 100000`.
- Run A passes `--backend sglang`; run B passes `--backend vllm`. The orange cards mark the single changed flag.
- The comparison reads reward curves: curves drifting apart would mean the integration changed learning itself, not just the plumbing. The log reports the comparison and claims no winner between backends.

### The numbers on the stage

$$\text{differences}(A,B)=1\text{ flag}$$

One-variable comparison is the same rule chapter 14 uses for profiling: change one thing, keep the rest identical, then read the curve.

### Next

Move 6 packs the evidence so a reviewer can rerun every number, and the book closes on its four threads.

Sources: `rlhf/OpenRLHF/develop-log.md`, comparison commands (line 683) with `max_samples 100000` and per-backend runs.

## Step 6 · Move 6 of 6: hand off something checkable

**One sentence.** The handoff ships the rerunnable test, the before/after numbers and the smallest diff, with one recorded boundary: a barrier that works locally still needs `device_ids=[0]` in CI.

### On the stage

- The test from Step 2 ships with the change, so reviewers rerun the evidence instead of trusting it.
- Before and after sit side by side: 7.047 s to about 0.5 s for 1B, about 0.6 s for 8B (Ch. 7 Step 7).
- The orange card is the log's closing lesson: `dist.barrier()` without `device_ids` hangs in CI because the device default differs, so the fix is `dist.barrier(device_ids=[0], group=pg)`.
- The last card closes the book: chapters 1–15 looked at one system through four threads — data (Ch. 1, Ch. 13), weights (Ch. 6–8), waits (Ch. 1, Ch. 14) and memory (Ch. 2, Ch. 15).

### The numbers on the stage

$$7.047\text{ s}\rightarrow\approx 0.5\text{ s (1B)},\quad\approx 0.6\text{ s (8B)}$$

### Next

This is the book's last chapter. The four threads stay open questions in any real system: pick one, measure it, and hand off something checkable. For a service change, attach Ch. 5 Step 8's verification record: configuration, hardware, entry, logs, warm-up, successful runs, per-run metrics, output check and untested items. For a claimed speedup, also attach Ch. 14 Step 7's benchmark record with the exact request set, length distributions, seed and per-run spread. They are templates, not evidence from this weight-update case.

Sources: `sglang/latency-accelerate-for-weight-updates/readme.md`, closing notes on the warm-up barrier and the CI `device_ids` lesson.
