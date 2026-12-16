## Step 1 · Fixed assignment leaves empty worker time

**One sentence.** Four workers each receive 128 requests, but their constructed finish time slots differ, so three workers wait before training can open.

### On the stage

- `512 ÷ 4 = 128` requests go to each DP worker. A DP worker is a generator with its own fixed request list. Requests do not move between workers in this example.
- A time slot is one drawn decode unit, not a second. Workers A, B, C and D finish at time slots 2, 4, 6 and 10.
- Worker D owns requests 385–512, including r385. Its longer decode keeps the training gate closed until time slot 10.
- Dashed tails mark worker time with no assigned rollout work. The final formula sums these constructed empty spans.

### Formula and symbols

$$I=\sum_{i\in\{A,B,C\}}(T_D-T_i)$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_i$ | Finish time slot for worker $i$ | Constructed here: 2, 4, 6 and 10 |
| $T_D$ | Last finish time slot | Constructed here: 10 |
| $I$ | Empty worker-time slots before all requests finish | Sum in this step |

### The numbers on the stage

$$I=(10-2)+(10-4)+(10-6)=8+6+4=18$$

Worker A has no assigned work for eight time slots. The 18 worker-time slots count the three empty rows: $18/40=45\%$ of the four workers' $4\times10=40$ total time slots. They do not measure GPU utilization or elapsed seconds.

### Next

At time slot 2, worker A has exactly 128 completed requests. The next step lets those records train before B, C and D finish.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:72-83`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 2 · The first 128 records train early

**One sentence.** Partial rollout trains on the first 128 finished requests while the other 384 requests remain unfinished.

### On the stage

- The round needs 128 completed samples, but 512 requests start so one group can finish early. This split replaces Step 1's wait-for-all gate.
- The grid has 16 rows of 32 requests. Four blue rows are complete; twelve outlined rows are pending.
- `partial rollout` means training on a finished subset before every request finishes.
- Only the 128 completed records enter the orange training box. Training produces newer weights, while the pending cells stay visible.
- In this constructed example, one finished request supplies one training sample.
- The grid represents the article's constructed split.

### Background · not drawn

Ch. 6 Step 2 uses eight answers per prompt; this chapter does not combine that configuration with its one-to-one example. Loss, reward, optimizer work and real training time are not drawn.

### Formula and symbols

$$N=N_{\text{done}}+N_{\text{pending}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Started requests | Article's constructed example: 512 |
| $N_{\text{done}}$ | Finished requests used for early training | Article: 128, or $4\times32$ |
| $N_{\text{pending}}$ | Unfinished requests | Article: 384, or $12\times32$ |

### The numbers on the stage

$$512=128+384,\qquad 512-128=384=3\times128$$

### Derived · not drawn

The first 128 are worker A's records from Step 1. This timing makes the constructed split concrete; it does not claim that one worker always supplies the first training batch.

### Next

The next step follows r385, one request still pending on worker D, and maps three ways to handle it.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:85-95`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 3 · Map three handlers for r385

**One sentence.** The same pending answer can finish with v0, resume with v1, or discard its prefix and restart with v1.

### On the stage

- Request r385 has three v0 tokens and five empty cells: $3+5=8$. A policy version names which weights wrote a token; v0 is the old version and v1 is the new one.
- Card 1 continues with v0. Step 4 adds the overlap and old-writer conditions.
- Card 2 keeps the old beginning and switches to v1. Step 5 opens the generation-state details.
- Card 3 discards the old prefix and writes the whole answer with v1.
- The cards are alternatives for the same request, not three successive training rounds.

### Formula and symbols

$$T=P+R$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Tokens in this constructed answer | Constructed here: 8 |
| $P$ | Existing v0 tokens at the beginning, also called the prefix | Constructed here: 3 |
| $R$ | Remaining token positions | $T-P=5$ |

### The numbers on the stage

The final cells give three accounts: finish-old keeps three and writes five with v0; resume-new keeps three and writes five with v1; restart-new keeps zero and writes eight with v1.

### Background · not drawn

Strict on-policy requires every training token to come from the weights that are latest when that record enters training. Partial rollout can relax that requirement, but restart can preserve it. Step 6 checks each completed answer against this training-time condition.

### Next

The next three steps animate these alternatives in map order. Step 4 keeps r385's generator on v0 while training runs.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:93-103`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 4 · Keep the v0 writer during training

**One sentence.** r385 writes two suffix tokens with v0 during training and three more after v1 is ready, so all eight tokens come from the old policy.

### On the stage

- The first card trains the 128 completed records. During that active training, r385's generator stays on v0 and writes the first two suffix tokens.
- The training card then announces v1. The same r385 writer remains on v0 and writes the other three suffix tokens.
- From that announcement onward, the stage labels the answer `stale`: its writer is one version behind the latest weights. The visible gap is $1-0=1$, separate from v1 becoming ready.
- This option needs both conditions from the article: generation and training do not interfere, and the request's generator keeps using its original policy. Overlap alone would not keep a v0 writer alive.
- The first three cells stay v0. Five empty cells fill with v0, ending with $0/8$ tokens from v1.

### Formula and symbols

$$T=P+R,\qquad N_{v1}=0,\qquad \Delta=v_{\text{latest}}-v_{\text{writer}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Completed answer length | Constructed here: 8 |
| $P$ | Kept v0 prefix | Step 3: 3 tokens |
| $R$ | New v0 tokens after the split | Filled here: 5 tokens |
| $N_{v1}$ | Final cells written by v1 | Count here: 0 of 8 |
| $\Delta$ | Latest version minus the writer's version | Stage gap after v1 arrives |

### The numbers on the stage

$$3+5=8,\qquad 8\ \text{cells are v0},\quad 0\ \text{cells are v1},\qquad \Delta=1-0=1$$

### Derived · not drawn

If r385 enters training while v1 is still the latest policy, this answer has $0/8$ latest-policy tokens and fails the strict on-policy check. This step does not say when r385 enters a later training batch.

### Next

The next step pauses after the same three v0 tokens and resumes from saved generation state with v1.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:93-99`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 5 · Resume saved state with v1

**One sentence.** Resuming keeps three v0 tokens and their generation state, then writes five tokens with v1, producing a mixed-policy answer.

### On the stage

- The generation-state card saves the three v0 tokens and resume position 4. This is the article's abstract option, not a specified engine format.
- After v1 is ready, the same request resumes at token 4. Its identity and old prefix stay in place.
- Five suffix cells fill with v1. The completed answer contains three v0 cells and five v1 cells.
- The account keeps three old tokens and writes five after the split.

### Formula and symbols

$$T=P_{v0}+S_{v1}=3+5=8$$

| Symbol | Meaning | Source |
|---|---|---|
| $P_{v0}$ | Prefix written by v0 | Step 3: 3 tokens |
| $S_{v1}$ | Suffix written by v1 | Filled here: 5 tokens |
| $T$ | Completed mixed-policy answer | Sum in this step |

### The numbers on the stage

The final v1 count is $5/8$, compared with $0/8$ in Step 4. Both choices write five post-split tokens, but their writers differ.

### Derived · not drawn

If r385 enters training while v1 is still latest, this mixed answer fails strict on-policy because three cells came from v0.

### Implementation boundary · not drawn

Cross-version state reuse needs implementation support. The article gives no cache serialization, KV-reuse rule or engine API, so this picture does not claim that every system can resume this way.

### Next

The next step discards the old prefix instead and restarts r385 from token 1 with v1.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:95,99-101`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 6 · Restart with v1 and close the account

**One sentence.** Restarting discards three old tokens and writes all eight with v1, then the three accounts compare kept work and policy versions on one scale.

### On the stage

- Attempt 0's three v0 cells and generation state are marked for discard. Request r385 keeps its identity for attempt 1.
- Attempt 1 starts at token 1 with v1 and fills all eight cells.
- The final rows compare kept prefix tokens, post-split writes, repeated prefix writes and final v1 counts.
- The v1 counts describe this pending answer only. Restarting r385 does not rewrite the earlier 128 trajectories or prove a learning benefit.
- The strict on-policy line includes its time condition: v1 must still be the latest policy when r385 enters training.

### Formula and symbols

$$W=T-K,\qquad Q=W-R,\qquad R=T-P$$

| Symbol | Meaning | Source |
|---|---|---|
| $K$ | Kept old prefix tokens | 3, 3 and 0 for the three choices |
| $W$ | Tokens written after the split | Computed per choice |
| $P$ | Prefix length before the split | Step 3: 3 tokens |
| $R$ | Original remaining positions | $T-P=5$ |
| $Q$ | Old positions written again | $W-R$ |
| $T$ | Final answer length | Constructed here: 8 |

### The numbers on the stage

| Choice | $K$ | $W=8-K$ | $Q=W-5$ | Final v1 |
|---|---:|---:|---:|---:|
| Finish with v0 | 3 | 5 | 0 | 0/8 |
| Resume with v1 | 3 | 5 | 0 | 5/8 |
| Restart with v1 | 0 | 8 | 3 | 8/8 |

Restart writes three old positions again: $8=3+5$. The other choices write only the five missing positions. Strict on-policy requires every training token to come from the latest weights when that record enters training. If v1 is still latest when r385 enters training, $0/8$ and $5/8$ fail this token-provenance check, while $8/8$ passes.

### Derived · not drawn

If training has already advanced to v2, the v1 cells are stale too. These counts do not measure FLOPs, latency, speedup or model quality.

### End

The strict on-policy comparison ends here. ML 18 Step 1 opens a separate prefix-maximum routing example: A1–A4 go to worker 0 and B1–B4 go to worker 1, giving decode totals of 32 and 8. It does not continue r385.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:99-103`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.
