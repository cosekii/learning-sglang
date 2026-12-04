## Step 1 · Two pipeline stages take turns

**One sentence.** One request group uses one stage at a time, leaving the other GPU idle.

### On the stage

- The model has eight layers. GPU 0 holds PP stage 0, layers 1–4; GPU 1 holds PP stage 1, layers 5–8. Each stage keeps its own layers' weights and KV.
- A is one group of requests. An activation is the layer output that crosses the boundary to the next stage.
- In slot 1, stage 0 computes A while stage 1 is idle. In slot 2, stage 1 computes A while stage 0 is idle. The animation replays this hand-off.
- The final count is two compute cells plus two idle cells, four stage-slots in total. Blue marks computation and grey marks an idle cell.

### Formula and symbols

$$C=P\times S,\qquad U=P,\qquad I=C-U$$

| Symbol | Meaning | Source |
|---|---|---|
| $P$ | PP stages | Two: stage 0 and stage 1 |
| $S$ | Time slots for one group to cross both stages | Two in this constructed example |
| $C$ | Available stage-slots | $P\times S=4$ |
| $U$ | Useful compute cells | One per stage, so $P=2$ |
| $I$ | Idle cells | $C-U=2$ |

### The numbers on the stage

$$C=2\times2=4,\qquad U=2,\qquad I=4-2=2$$

The count describes this grid only. Every stage computation takes one slot and boundary communication takes no slot in the teaching assumptions.

### Background

Pipeline parallelism (PP) partitions a model's consecutive layers into stages. A PP stage owns a part of the same model. It is different from an SGLang-Omni runtime stage, which can represent a processing component such as a thinker or talker. This chapter uses only forward passes; it does not discuss backward passes, training schedules, 1F1B or virtual pipelines.

### Next

Step 2 runs four request groups without overlap and counts the full baseline's compute and idle cells.

Sources: zero-to-sglang Part III Chapter 4 §5.1–5.2, `course-material/ch/part3/第4章_横向扩展.md:132-148`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`. The PP-stage boundary differs from the Omni-stage boundary defined in `src/components/viz/StagesSchedulers.svelte:24,165-227`.
