## Step 1 · Shared prefixes can cluster long decodes

**One sentence.** Prefix-maximum routing can save repeated prefill while putting all four long answers on one worker.

### On the stage

- A1–A4 share one 6-token beginning and each need 8 decode units. B1–B4 share another 6-token beginning and each need 2.
- A decode unit is one constructed unit of answer-writing work, matching Chapter 17's drawn time slots rather than seconds.
- Prefix maximum sends all A requests to worker 0 and all B requests to worker 1. The request names stay attached to their decode lengths.
- Blue bars count decode work: worker 0 has $4\times8=32$ and worker 1 has $4\times2=8$.
- Orange bars count prefill token positions under the chapter's reuse rule: each worker computes one shared 6-token prefix, then two unique prompt tokens for each of its four requests.
- The round finishes only when the slower worker finishes. Worker 1 then has $32-8=24$ idle units.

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
- Card 3 enlarges the graph from 12 to 16 positions. This addresses capacity and needs a restart in the article's deployment path.
- The cards are alternatives for different bottlenecks. They are not three operations that every request must undergo in order.

### Formula and symbols

There is no shared numerical formula in this map. Each following step defines its own quantities. The map uses one categorical test per card: which object changes, and which wait remains?

### The numbers on the stage

The numbers are previews, not results from three experiments: $32$ and $8$ come from Step 1, $1{,}024=4\times256$ is the article's gradient-accumulation example, and $12\to16$ is this chapter's constructed context-cap example.

### Next

Open card 1 first: keep the same eight requests and compare prefix maximum with a decode-balanced assignment on the same scales.

Source: `Awesome-ML-SYS-Tutorial/rlhf/partial-rollout/readme.md:76,105-111`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.
