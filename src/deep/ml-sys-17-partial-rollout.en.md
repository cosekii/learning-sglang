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
- In this constructed example, one finished request supplies one training sample. This one-to-one rule differs from Ch. 6 Step 2's eight answers per prompt; the chapter does not combine the two configurations.
- The grid represents the article's constructed split. It does not show loss, reward, optimizer work or real training time.

### Formula and symbols

$$N=N_{\text{done}}+N_{\text{pending}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Started requests | Article's constructed example: 512 |
| $N_{\text{done}}$ | Finished requests used for early training | Article: 128, or $4\times32$ |
| $N_{\text{pending}}$ | Unfinished requests | Article: 384, or $12\times32$ |

### The numbers on the stage

$$512=128+384,\qquad 512-128=384=3\times128$$

The first 128 are worker A's records from Step 1. This timing makes the constructed split concrete; it does not claim that one worker always supplies the first training batch.

### Next

The next step follows r385, one request still pending on worker D, and maps three ways to handle it.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:85-95`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.
