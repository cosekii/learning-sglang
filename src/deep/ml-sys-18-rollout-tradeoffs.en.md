## Step 1 · Shared prefixes can cluster long decodes

**One sentence.** Prefix-maximum routing can save repeated prefill while putting all four long answers on one worker.

### On the stage

- A1–A4 share one 6-token beginning and each need 8 decode units. B1–B4 share another 6-token beginning and each need 2.
- A decode unit is one constructed unit of answer-writing work, matching Chapter 17's drawn time slots rather than seconds.
- Prefix maximum sends all A requests to worker 0 and all B requests to worker 1. The request names stay attached to their decode lengths.
- Blue bars count decode work: worker 0 has $4\times8=32$ and worker 1 has $4\times2=8$.
- Orange bars count prefill token positions under the chapter's reuse rule: each worker computes one shared 6-token prefix, then two unique prompt tokens for each of its four requests.
- The round finishes only when the slower worker finishes. Worker 1 then has $32-8=24$ idle units.
- A footnote makes the construction explicit: requests run sequentially within each worker, finish is the slower worker's decode-unit total, and prefill uses a separate scale rather than wall-clock time.

### Formula and symbols

$$D_w=\sum_{r\in w}d_r,\qquad F=\max_wD_w$$

$$P_w=p+\sum_{r\in w}u_r$$

| Symbol | Meaning | Source |
|---|---|---|
| $d_r$ | Constructed decode units for request $r$ | Stage: 8 for A, 2 for B |
| $D_w$ | Total decode units assigned to worker $w$ | Sum over that worker's requests |
| $F$ | Finish time on this sequential-per-worker model | Maximum $D_w$ |
| $p$ | Shared prefix positions computed once per worker | Constructed: 6 |
| $u_r$ | Unique prompt positions for request $r$ | Constructed: 2 |
| $P_w$ | Prefill positions on worker $w$ after prefix reuse | Formula at left |

### The numbers on the stage

$$D_0=4\times8=32,\qquad D_1=4\times2=8$$

$$P_0=P_1=6+4\times2=14$$

$$F=\max(32,8)=32,\qquad I_1=32-8=24$$

The model here runs each worker's requests sequentially so the totals can be compared without a simulator. Real workers can schedule differently. The article supplies the routing tradeoff, not these request lengths or a speedup.

### Next

The next step maps three follow-up choices without mixing their costs: where requests go, when weights update and how many positions the graph holds.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:76`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`. Chapter 17 Step 1 defines the fixed worker lists and drawn decode units used here.

## Step 2 · Map three different costs

**One sentence.** The chapter's three follow-ups act on request placement, loss-batch memory and graph capacity, so they are not interchangeable.

### On the stage

- The first card revisits Step 1's 32 versus 8 decode totals and 14 + 14 prefill totals.
- Card 1 moves the same A and B requests. It tests both prefill reuse and decode balance rather than assuming one improvement is free.
- Card 2 splits 1,024 complete records into four groups of 256 before one weight update. The full rollout still precedes those loss batches.
- Card 3 enlarges the graph from 12 to 17 positions. This addresses capacity and needs a restart in the article's deployment path.
- The cards are alternatives for different bottlenecks. They are not three operations that every request must undergo in order.

### Formula and symbols

There is no shared numerical formula in this map. Each following step defines its own quantities. The map uses one categorical test per card: which object changes, and which wait remains?

### The numbers on the stage

The numbers are previews, not results from three experiments: $32$ and $8$ come from Step 1, $1{,}024=4\times256$ is the article's gradient-accumulation example, and $12\to17$ is this chapter's constructed context-cap example.

### Next

Open card 1 first: keep the same eight requests and compare prefix maximum with a decode-balanced assignment on the same scales.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:76,105-111`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 3 · Balance decode at a prefill cost

**One sentence.** Spreading two long and two short answers across each worker makes both decode totals 20, while duplicating both prefixes raises total prefill from 28 to 40.

### On the stage

- Both panels keep the same A1–A4 at 8 decode units each and B1–B4 at 2 each. Every request still has a 6-token shared prefix within its group and 2 unique prompt tokens.
- The prefix-maximum panel assigns A to worker 0 and B to worker 1. Decode is 32 versus 8 and total prefill is $14+14=28$.
- The balanced panel assigns A1, A2, B1 and B2 to worker 0, and A3, A4, B3 and B4 to worker 1. Both decode totals are 20.
- Each balanced worker now handles both prefixes. Its prefill is $(6+2\times2)+(6+2\times2)=20$, so the two workers total 40.
- Blue decode bars share a 0–32 scale. Orange prefill bars share a separate 0–40 scale. The changed quantities are +12 prefill positions and −12 finish units.
- A footnote keeps the same construction visible: sequential requests within each worker, finish as the slower worker's decode-unit total, and a separate prefill scale with no wall-clock measurement.

### Formula and symbols

$$D_w=2d_A+2d_B,\qquad P_w=(p+2u)+(p+2u)$$

| Symbol | Meaning | Source |
|---|---|---|
| $d_A,d_B$ | Decode units per A or B request | Constructed: 8 and 2 |
| $p$ | Shared prefix positions within one group | Constructed: 6 |
| $u$ | Unique prompt positions per request | Constructed: 2 |
| $D_w$ | Decode on either balanced worker | Two A plus two B |
| $P_w$ | Prefill on either balanced worker | Both prefixes, each with two unique tails |

### The numbers on the stage

$$D_0=D_1=2\times8+2\times2=20$$

$$P_0=P_1=2\times(6+2\times2)=20,\qquad P_{total}=40$$

$$\Delta P=40-28=12,\qquad \Delta F=32-20=12$$

The comparison shows a tradeoff, not a universal winner. Reuse patterns, scheduling and real prefill/decode costs can change the result. The article motivates that tradeoff but does not provide this assignment or a measured 12-unit gain.

### Next

Card 2 asks a different question: can four smaller loss batches remove the wait for a complete rollout before the weight update?

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:76`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 4 · Accumulate four loss batches before one update

**One sentence.** Four 256-record batches add to the same gradient G, and the same weights W stay at v0 until all four additions finish.

### On the stage

- The rollout box begins at 0 of 1,024 complete records with loss waiting. It then changes to 1,024 of 1,024, all generated by policy v0.
- The four loss cards run in order. Card $i$ reads 256 records and produces $g_i$ only when that batch finishes.
- One persistent G row shows every addition: $0\to g_1\to g_1+g_2\to g_1+g_2+g_3\to g_1+g_2+g_3+g_4=\sum g$.
- One persistent W row stays at v0 through all four additions. The following phase changes that same row to v0 → v1 and marks one update.
- The cost area isolates three facts: a loss batch holds 256 records at a time in this schematic account, all 1,024 complete trajectories still precede loss 1, and rollout/training switching overhead is possible but not timed.
- Chapter 17 Step 6 defines strict on-policy by token provenance. Here every training token comes from v0, and v0 remains current until the single update.

### Formula and symbols

$$N=Km,\qquad G_0=0,\qquad G_i=G_{i-1}+g_i\quad(i=1,\ldots,K)$$

$$G=G_K=\sum_{i=1}^{K}g_i,\qquad W_i=\begin{cases}v_0,&0\le i<K,\\v_1,&i=K.\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Complete records available for the update | Article: 1,024 |
| $K$ | Loss microbatches before the update | Article: 4 |
| $m$ | Records in one microbatch | $N/K=256$ |
| $g_i$ | Gradient signal from microbatch $i$ | Produced when batch $i$ finishes |
| $G_i$ | Same accumulated gradient after batch $i$ | Recurrence at left |
| $G$ | Accumulated gradient used for the one update | $G_K$, the sum over all four |
| $W_i$ | Same model weights after batch $i$ | Stays at $v_0$ until the update phase |
| $v_0,v_1$ | Policy weights before and after the one update | $v_0$ produced every rollout trajectory |

### The numbers on the stage

$$1{,}024=4\times256$$

$$G_0=0,\quad G_1=g_1,\quad G_2=g_1+g_2,\quad G_3=g_1+g_2+g_3$$

$$G_4=g_1+g_2+g_3+g_4=\sum g,\qquad W_0=W_1=W_2=W_3=v_0,\quad W_4=v_1$$

There is one parameter update after four gradient additions. The example preserves strict on-policy data because all 1,024 trajectories come from v0. It does not start loss 1 early, and the stage gives no elapsed time or memory bytes.

The article warns that repeatedly switching between rollout and training can add overhead. That is a possible cost, not a measured slowdown in this chapter.

### Next

Card 3 leaves rollout scheduling and opens a different limit: the started engine's graph has only 12 positions, while one request needs 16.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:105-109`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`. Strict on-policy token provenance is defined in Chapter 17 Step 6.

## Step 5 · Restart when the request outgrows the graph

**One sentence.** The started graph has 12 positions, the request needs 16, and the article's deployment path restarts the engine with 17 positions so a constructed client can resubmit 16 tokens and generate token 17.

### On the stage

- The first server fixes its graph at startup with context length 12. Twelve outlined cells show the available positions.
- The request has 10 prompt positions and 6 answer positions, so it needs 16 cells in total.
- At the comparison, the four cells beyond 12 turn red: $16-12=4$ positions do not fit.
- The red restart card stops the old engine and starts it with context length 17. The article describes this kill-and-relaunch path; the stage does not claim an in-place resize.
- The new graph has 17 cells. The client resubmits the 10 prompt and 6 generated tokens, and the restarted engine recomputes those 16 blue cells without restoring the old engine's generation state. One cell remains free, then turns orange when the engine generates token 17.
- Context length here means the maximum prompt-plus-answer positions this started graph can hold. The 12 and 17 values are constructed, not engine defaults.

### Formula and symbols

$$R=P+A,\qquad \text{fits}\iff R\le C$$

| Symbol | Meaning | Source |
|---|---|---|
| $P$ | Prompt positions for the request | Constructed: 10 |
| $A$ | Answer positions for the request | Constructed: 6 |
| $R$ | Total positions the request needs | $P+A=16$ |
| $C$ | Context length fixed into the started graph | Constructed: 12, then 17 |

### The numbers on the stage

$$R=10+6=16>C_{old}=12,\qquad R-C_{old}=4$$

$$C_{new}=17,\qquad R=16=C_{new}-1$$

$$R+1=17=C_{new}$$

The seventeenth cell is free after recomputation, so one more decode has a position. The source supplies the startup constraint and restart mechanism, not these caps, a restart time, or a request-state restoration sequence. The client resubmission and token 17 are constructed. A weight checkpoint stores model weights, not the interrupted request's generation state, so the restarted engine recomputes the resubmitted tokens instead of restoring them from that checkpoint.

### End

This chapter's closing step separates graph capacity from generation-state restoration: the client resubmits 16 tokens, the engine recomputes them, and one free position lets it generate token 17. The three tools address different costs, without a universal performance ranking.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:111,119`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.
