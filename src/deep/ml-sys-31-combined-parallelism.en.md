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

A node is one computer with GPUs. A deployment is the set of GPUs serving the model. Tensor Parallelism (TP) splits computation inside an attention operation, and Data Parallelism (DP) assigns different requests to attention groups, so TP × DP counts attention GPUs. Expert Parallelism (EP) distributes MoE experts on those same GPUs, so EP does not add another hardware multiplier. Ch. 27 Steps 3–6 showed DP Attention gathering activations for shared computation; Ch. 29 Steps 2–6 followed tokens through EP.

### Next

Step 2 forms the eight attention groups and puts four physical GPUs in each.

Sources: DeepSeek-V3 Technical Report v2 §3.4.1; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §6, `course-material/ch/part3/第4章_横向扩展.md`, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 2 · Eight attention groups of four GPUs

**One sentence.** DP8 forms eight request groups, with four TP GPUs in each group.

### On the stage

- Eight large cards form two rows on desktop and four rows on a phone. Each card contains four small GPU cards.
- At first, the large cards have dashed borders. The borders turn blue when they become DP attention groups.
- The physical IDs run from g0 through g31 without gaps. Group 0 contains g0–g3; group 7 contains g28–g31.
- Request A and its KV appear on DP group 0. Request B and its KV appear on DP group 1. The KV labels span a whole group, not one GPU inside it.

### Formula and symbols

$$G_{\mathrm{attention}}=D\times T$$

| Symbol | Meaning | Source |
|---|---|---|
| $G_{\mathrm{attention}}$ | Physical GPUs doing attention | The cards on this slide |
| $D$ | DP request groups | DP8 from the report |
| $T$ | GPUs sharing attention within one group | TP4 |

### The numbers on the stage

$$G_{\mathrm{attention}}=8\times4=32$$

Group $i$ owns IDs $4i$ through $4i+3$, using zero-based $i$. Group 0 therefore starts at g0, and group 7 ends at g31.

### Background

DP Attention gives different requests to different attention groups. Ch. 27 Steps 1–2 contrasted replicated request histories with a separate owner for each request. The DeepSeek-V3 report specifies TP4 and DP8, but it does not describe the KV layout inside one TP4 group. This slide therefore keeps KV at group scope and does not invent per-GPU sharding.

### Next

Step 3 keeps every GPU card in place and changes their contents from attention roles to original expert instances.

Sources: DeepSeek-V3 Technical Report v2 §3.4.1; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §3.1, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`.

## Step 3 · The same GPUs now hold experts

**One sentence.** EP32 places eight original experts on each of the same 32 GPUs.

### On the stage

- The GPU IDs g0–g31 retain their identities. Their cards turn blue and gain a constructed expert-ID range.
- An expert instance is one stored copy of an expert on a GPU. "Original" means the initial set before redundant copies.
- Each card contains eight original expert instances. The constructed IDs use E$8i$ through E$8i+7$ on GPU $i$ to make the arithmetic visible.
- The report supplies EP32 and eight original experts per GPU, but no expert-ID-to-GPU mapping. The constructed g0 E0–E7 and g31 E248–E255 ranges illustrate the count without claiming a reported placement.
- The final count excludes the redundant expert copies that Step 4 adds.

### Formula and symbols

$$N_{\mathrm{original}}=E\times n$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{\mathrm{original}}$ | Original expert instances in prefill | The ranges on the 32 cards |
| $E$ | Expert-parallel degree and physical GPU count | EP32 |
| $n$ | Original experts per GPU | Eight in the report |

### The numbers on the stage

$$N_{\mathrm{original}}=32\times8=256$$

For zero-based GPU $i$ in the constructed labeling, the first expert index is $8i$ and the last is $8i+7$. Setting $i=31$ gives E248–E255. The 32 constructed ranges cover 256 positions exactly once; the report supports the total, not this permutation.

### Background

Ch. 29 Steps 2–6 followed activations through dispatch, selected expert computation and combine. This slide does not replay that token route. It establishes where the original expert instances reside so that the next step can add redundant copies without counting them as new GPUs.

### Next

Step 4 adds one redundant expert slot per GPU and follows a constructed busy expert as a copy shares its tokens.

Sources: DeepSeek-V3 Technical Report v2 §3.4.1 supplies EP32 and eight original experts per GPU. The expert-ID ranges are constructed labels for the resulting count, not a reported placement.

## Step 4 · Add copies for busy experts

**One sentence.** One redundant expert per prefill GPU adds 32 copies for load balancing.

### On the stage

- The left panel is a constructed load example. g0's original E7 begins with 12 tokens; g1 has no E7 copy yet.
- A redundant E7′ then appears on g1. The prime means an extra copy of E7, and g1 keeps its original E8–E15. The constructed 12-token load becomes 6 tokens on each copy.
- Blue marks the original expert, and orange marks the redundant copy. The 6 + 6 split is chosen for this teaching example, not measured or guaranteed by the report.
- The right panel uses reported deployment counts: 32 GPUs each gain one redundant expert. The 256 original instances plus 32 redundant instances give 288 total instances.

### Formula and symbols

$$R=E\times r,\qquad N_{\mathrm{total}}=N_{\mathrm{original}}+R,\qquad L_0=L_1=L/2$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Redundant expert instances | One per prefill GPU |
| $r$ | Redundant experts per GPU | One in the report |
| $N_{\mathrm{total}}$ | Original plus redundant expert instances | This slide's deployment count |
| $L$ | Constructed token load before copying | Twelve tokens |
| $L_0,L_1$ | Constructed loads after copying | Six tokens each in this example |

### The numbers on the stage

$$R=32\times1=32,\qquad N_{\mathrm{total}}=256+32=288$$

$$L_0=L_1=12/2=6$$

The deployment adds expert copies without adding physical GPUs. The constructed split illustrates why a copy can reduce a busy expert's load; it does not establish how the online algorithm chooses or balances experts.

### Background

The report counts expert load from live requests, selects high-load experts and periodically reviews which busy experts receive copies. Ten minutes is its example review interval, not a guaranteed fixed period. It also describes rearranging experts within a node to balance load without increasing cross-node all-to-all traffic. That rearrangement is not drawn here.

### Next

Step 5 changes to shallow dense MLPs and contrasts their TP1 communication boundary with attention and MoE.

Sources: DeepSeek-V3 Technical Report v2 §3.4.1. The 12-token load and its even split are explicitly constructed.

## Step 5 · Dense MLPs keep one GPU per computation

**One sentence.** Shallow dense MLPs use TP1, so their internal computation needs no TP communication.

### On the stage

- The attention row shows TP4 + DP8 and a four-GPU request group. TP communication occurs inside that group.
- The MoE row shows EP32 and an example dispatch/combine path between g0 and g8. These GPUs illustrate the path; the report does not assign a token to these IDs.
- The shallow dense MLP row keeps `x → MLP → y` on g0. TP1 means one GPU computes the whole MLP, so no TP link crosses the row.
- Blue highlights one row at a time. The last frame leaves the dense row highlighted and repeats that layer types use different layouts on the same GPUs.

### Formula and symbols

$$T_{\mathrm{dense}}=1,\qquad L_{\mathrm{TP}}=T_{\mathrm{dense}}-1=0$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_{\mathrm{dense}}$ | Tensor-parallel degree inside a shallow dense MLP | TP1 in the report |
| $L_{\mathrm{TP}}$ | TP links between GPUs inside that MLP | One GPU leaves no second TP peer |

### The numbers on the stage

$$T_{\mathrm{dense}}=1,\qquad L_{\mathrm{TP}}=1-1=0$$

The zero applies to TP communication inside the shallow dense MLP. It does not set the number of attention, MoE or surrounding-layer communication events to zero.

### Background

A dense MLP is an ordinary feed-forward block without routed experts. "Shallow" means early layers; the report does not give exact layer indices. It chooses TP1 for these layers to save TP communication, rather than stating a general rule for every dense MLP. Attention still uses TP4 and DP8, while MoE still uses EP32.

### Next

Step 6 compares this prefill deployment with decode's 320 GPUs and derives the decode counts on the same scale.

Sources: DeepSeek-V3 Technical Report v2 §3.4.1.

## Step 6 · Decode reuses 320 GPUs the same way

**One sentence.** Decode's TP4, DP80 and EP320 layouts all refer to the same 320 physical GPUs.

### On the stage

- The prefill and decode bars share one scale. They are separate GPU sets, so the comparison does not add them.
- A minimum deployment unit is the smallest reported deployment for that phase. Decode has 40 nodes of eight GPUs; attention uses TP4 and DP80, and MoE uses EP320.
- The table keeps prefill visible for comparison. Each decode GPU stores one expert, whose kind can be original, redundant or shared.
- A shared expert is used by every token. A redundant expert is an extra copy of a busy expert. The account is `256 original + 64 redundant/shared = 320`; the 64 belong to the same 320 GPUs and are not additional hardware.
- The rejected product is `4 × 80 × 320 = 102,400`. The correct physical count is `4 × 80 = 320 = EP320`.

### Formula and symbols

$$G_d=N_d\times8=T_d\times D_d=E_d,\qquad N_{\mathrm{original}}+N_{\mathrm{redundant/shared}}=320$$

| Symbol | Meaning | Source |
|---|---|---|
| $G_d$ | Physical decode GPUs | Forty nodes in the report |
| $N_d$ | Decode nodes | Forty |
| $T_d$ | Decode attention tensor-parallel degree | TP4 |
| $D_d$ | Decode attention data-parallel degree | DP80 |
| $E_d$ | Decode expert-parallel degree | EP320 |
| $N_{\mathrm{original}}$ | Original experts | Step 3's 256 for the same model |
| $N_{\mathrm{redundant/shared}}$ | GPUs hosting redundant or shared experts | Sixty-four in the report |

### The numbers on the stage

$$G_d=40\times8=320,\qquad4\times80=320,\qquad E_d=320$$

$$256+64=320,\qquad4\times80\times320=102{,}400$$

The 64 are included in the 320, not added to it. The bars show ten times as many decode GPUs as prefill GPUs; they do not compare latency or throughput.

### Background

Decode treats the shared expert as a routed expert, which means every token selects it. This chapter does not expand direct point-to-point InfiniBand transfers, IBGDA, dynamic redundancy or the report's two-microbatch exploration. Those mechanisms do not change the physical layout counts shown here.

### Next

Step 7 closes with a selection map and a counting rule that keeps layouts attached to their model parts.

Sources: DeepSeek-V3 Technical Report v2 §3.4.2.

## Step 7 · Choose by the object that needs splitting

**One sentence.** A combined deployment reuses physical GPUs across layouts, so its hardware count comes from deployment groups rather than a product of names.

### On the stage

- TP splits one layer's weights and computation when one layer does not fit on one GPU, at the cost of TP communication.
- DP Attention splits requests and their KV when the same KV repeats across GPUs, while activations still need to move for shared layers.
- EP splits MoE experts when expert weights do not fit on one GPU and requires dispatch and combine.
- PP splits consecutive layers when the model must span nodes. Its costs include stage transfers and fill and drain bubbles. Ch. 30 covered this mechanism; the report's deployment in §3.4 does not name PP.
- Each phase fills one row. The last frame repeats the physical counts: prefill `4 × 8 = 32 = EP32`, decode `4 × 80 = 320 = EP320`.

### Formula and symbols

$$G_{\mathrm{physical}}=\left\lvert\bigcup_j U_j\right\rvert,\qquad G_{\mathrm{physical}}\neq T\times D\times E$$

| Symbol | Meaning | Source |
|---|---|---|
| $U_j$ | The $j$th distinct physical GPU set in a deployment | Nodes and groups identified by the deployment |
| $G_{\mathrm{physical}}$ | Total distinct physical GPUs | Union of those sets, not a product of layout labels |
| $T,D,E$ | TP, DP and EP degrees for a model part | Steps 1 and 6 |

### The numbers on the stage

Prefill has one shared set: $G=4\times8=32=E$. Decode also has one shared set: $G=4\times80=320=E$.

The inequality rejects the naive product because attention and MoE use the same set here. A deployment with genuinely disjoint GPU sets would add the sizes of those sets instead.

### Background

The selection map comes from zero-to-sglang Part III Chapter 4 §6. It tells the reader to identify the object that needs splitting, then account for communication and waiting. This chapter does not compare throughput, reproduce the prefill/decode transfer protocol or expand direct InfiniBand transfers, IBGDA, dynamic redundancy or two-microbatch overlap.

### Next

The chapter closes here. Keep layout names attached to their model parts, and count each physical GPU once.

Sources: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §6, pinned at `datawhalechina/zero-to-sglang@bcf0cd82b9d1a058e5211d56431f14efd99eaf12`; DeepSeek-V3 Technical Report v2 §3.4.
