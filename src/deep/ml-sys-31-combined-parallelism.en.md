## Step 1 · Thirty-two GPUs, not 1,024

**One sentence.** DeepSeek-V3 prefill uses the same 32 physical GPUs for attention and MoE.

### On the stage

- The left panel multiplies the layout names TP4, DP8 and EP32, producing the incorrect hardware count 1,024.
- The right panel starts with four nodes of eight GPUs each. TP4 × DP8 forms 32 attention GPUs; EP32 then names those same 32 GPUs for expert work.
- The 32 small cards are physical GPUs. Their positions stay fixed while the layout labels change.
- Blue marks the actual deployment. Red marks the incorrect label multiplication.

### Formula and symbols

$$G=N\times8=T\times D=E,\qquad W=T\times D\times E$$

| Symbol | Meaning | Source |
|---|---|---|
| $G$ | Physical GPUs in the prefill deployment | Four nodes in the report |
| $N$ | Nodes | Four in this minimum prefill unit |
| $T$ | Attention tensor-parallel degree | TP4 |
| $D$ | Attention data-parallel degree | DP8 |
| $E$ | Expert-parallel degree | EP32 |
| $W$ | Incorrect product of all layout names | Shown only as the rejected calculation |

### The numbers on the stage

$$G=4\times8=32,\qquad T\times D=4\times8=32,\qquad E=32$$

$$W=4\times8\times32=1{,}024,\qquad W/G=1{,}024/32=32$$

The naive product invents 32 times as many GPUs. It is wrong because the labels apply to different model parts on the same hardware.

### Background

Tensor Parallelism (TP) splits computation inside an attention operation. Data Parallelism (DP) assigns different requests to attention groups. Expert Parallelism (EP) distributes MoE experts. Ch. 27 Steps 3–6 showed DP Attention gathering activations for shared computation; Ch. 29 Steps 2–6 followed tokens through EP. These layouts can overlap on one set of GPUs.

### Next

Step 2 forms the eight attention groups and puts four physical GPUs in each.

Sources: DeepSeek-V3 Technical Report v2 §3.4.1; zero-to-sglang Part III Chapter 4 §6, `course-material/ch/part3/第4章_横向扩展.md`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.
