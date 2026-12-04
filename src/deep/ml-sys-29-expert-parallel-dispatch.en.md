## Step 1 · One token needs experts on two GPUs

**One sentence.** Four tokens each need two expert networks, and expert parallelism places those networks on different GPUs.

### On the stage

- Blue cards are the current token activations: `x0` and `x1` start on GPU 0; `x2` and `x3` start on GPU 1.
- Orange cards are expert weights. GPU 0 owns E0 and E1; GPU 1 owns E2 and E3. The weights do not travel in this chapter.
- The phases place `t0`, `t1`, `t2` and `t3` beside their starting activations. The final phase picks out `t0`: it will need E0 on GPU 0 and E2 on GPU 1.
- The count is four tokens, two choices per token and therefore eight expert jobs. This constructed placement says nothing about elapsed time.

### Formula and symbols

$$J=T\times k,\qquad E=G\times e$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Tokens in the constructed batch | Four: `t0` through `t3` |
| $k$ | Experts selected per token | Two, constructed for this chapter |
| $J$ | Expert jobs in the batch | $T\times k=8$ |
| $G$ | GPUs holding expert weights | Two |
| $e$ | Experts resident on each GPU | Two per GPU |
| $E$ | Routed experts in this example | $G\times e=4$ |

### The numbers on the stage

$$J=4\times2=8,\qquad E=2\times2=4$$

The example gives `t0` one local expert, E0, and one remote expert, E2. Its activation must reach E2, and E2's result must return before `t0` has one output.

### Background

A Mixture of Experts (MoE) layer contains several expert networks. A router selects a few for each token rather than running every expert on every token. Expert parallelism (EP) assigns different experts to different GPUs, so each GPU stores only its share of the expert weights.

This chapter follows one normal DeepEP example. It does not compare EP backends or claim that splitting experts makes the batch faster.

### Next

Step 2 gives the router's constructed top-2 choices and weights for all four tokens.

Sources: zero-to-sglang Part III Chapter 4 §4.1–4.2, `course-material/ch/part3/第4章_横向扩展.md:90-115`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.
