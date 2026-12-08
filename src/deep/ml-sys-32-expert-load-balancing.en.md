## Step 1 · One expert carries twice the average

**One sentence.** The public example gives E10 183 load units, 2.1 times the twelve-expert average.

### On the stage

- Each logical expert is one expert ID before replication. The twelve bars show the input load estimates from the EPLB README.
- Estimated load is a work score derived from earlier traffic. It is not elapsed time, so the bars have load units rather than milliseconds.
- The bars fill first. E10 then turns red as the hottest expert, with 183 units.
- The final arithmetic gives the twelve-expert average and the ideal equal share across eight GPUs: 129.125 units each. The ideal share is a comparison target, not an algorithm guarantee.

### Formula and symbols

$$\bar{w}=\frac{1}{E}\sum_{e=0}^{E-1}w_e,\qquad w_{\mathrm{ideal}}=\frac{1}{G}\sum_{e=0}^{E-1}w_e$$

| Symbol | Meaning | Source |
|---|---|---|
| $E$ | Logical experts | Twelve input IDs, E0–E11 |
| $G$ | GPUs | Eight in the public configuration |
| $w_e$ | Estimated load of logical expert $e$ | The input `weight` row |
| $\bar{w}$ | Average load per logical expert | Total load divided by $E$ |
| $w_{\mathrm{ideal}}$ | Equal share per GPU | Total load divided by $G$ |

### The numbers on the stage

$$\bar{w}=\frac{1{,}033}{12}=86.083\ldots\approx86.1,\qquad \frac{w_{10}}{\bar{w}}=\frac{183}{86.083\ldots}\approx2.1$$

$$w_{\mathrm{ideal}}=\frac{1{,}033}{8}=129.125\approx129.1$$

### Background

Chapter 29 Steps 2–6 showed tokens travelling to experts and back. Chapter 31 Step 4 introduced redundant copies for a busy expert. This step supplies the actual public load vector that EPLB will use. It does not claim that E10 alone determines a GPU's load before placement.

### Next

Step 2 groups the twelve experts and packs whole groups onto two nodes before choosing any copies.

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `README.md:35-60`; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html) §4.3 for the waiting caused by uneven expert loads.

## Step 2 · Pack whole groups before making copies

**One sentence.** The hierarchical policy packs G1 and G2 onto node 0, and G3 and G0 onto node 1.

### On the stage

- Each expert group contains three neighboring logical-expert IDs. The four group sums are G0 = 262, G1 = 330, G2 = 116 and G3 = 325.
- `4 groups % 2 nodes = 0`, so EPLB selects hierarchical load balancing. Its order is group packing, node-local replication, then GPU packing.
- The animation follows the greedy packing order: G1 → N0, G3 → N1, G0 → N1 and G2 → N0. Each choice puts the heaviest unassigned group on the lighter node that still has a group slot.
- N0 finishes with G1+G2 and 446 load units. N1 finishes with G3+G0 and 587. Two groups per node does not mean equal node loads.

### Formula and symbols

$$W_g=\sum_{e\in g}w_e,\qquad N_g\equiv0\pmod{n}$$

| Symbol | Meaning | Source |
|---|---|---|
| $g$ | One expert group | Four groups of three neighboring IDs |
| $W_g$ | Total estimated load in group $g$ | Sum of its three input weights |
| $n$ | Nodes | Two computers in the public configuration |
| $N_g$ | Number of groups | Four; divisible by two |

### The numbers on the stage

$$W_0=90+132+40=262,\quad W_1=61+104+165=330$$
$$W_2=39+4+73=116,\quad W_3=56+183+86=325$$
$$N0=W_1+W_2=330+116=446,\qquad N1=W_3+W_0=325+262=587$$

### Background

The source uses group-limited expert routing: keeping a group on one node can reduce inter-node traffic when the configuration allows it. `balanced_packing` sorts by weight and chooses the least-loaded pack with a free slot. It balances greedily; it does not solve for the optimal partition.

### Next

Step 3 stays inside each node and adds two replicas to its six logical experts.

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `README.md:15-31`, `eplb.py:14-48,89-108,148-156`.

## Step 3 · Copy the hottest expert in each node

**One sentence.** Node 0 copies E5 then E4; node 1 copies E10 then E1.

### On the stage

- N0 holds E3–E8 from G1+G2. N1 holds E9,E10,E11,E0,E1,E2 from G3+G0. Each starts with six logical experts and adds two physical replicas.
- `logcnt` is the current number of replicas. Each round selects the largest `weight ÷ logcnt`, adds one copy, and increments that expert's count.
- Round 1 selects E5 on N0 and E10 on N1. Their per-replica estimates become `165 ÷ 2 = 82.5` and `183 ÷ 2 = 91.5`.
- Round 2 selects E4 on N0 because 104 exceeds 82.5. It selects E1 on N1 because 132 exceeds 91.5, E0's 90 and E11's 86. Their per-replica estimates become 52 and 66.
- The final total is `12 logical + 4 extra = 16 physical replicas`. Dividing weight by `logcnt` is the planner's estimate, not a promise about how later token routing splits traffic.

### Formula and symbols

$$s_e=\frac{w_e}{c_e},\qquad (e^*,c_{e^*})\leftarrow(\arg\max_e s_e,\ c_{e^*}+1)$$

| Symbol | Meaning | Source |
|---|---|---|
| $w_e$ | Estimated load of expert $e$ | Step 1's input vector, restricted to this node |
| $c_e$ | `logcnt` for expert $e$ | Starts at 1; increases after each copy |
| $s_e$ | Selection score | Current weight per replica |
| $e^*$ | Expert selected for the next copy | Maximum $s_e$ in this node and round |

### The numbers on the stage

$$N0:\ E5:\ 165/1\to165/2=82.5;\qquad E4:\ 104>82.5,\ 104/2=52$$
$$N1:\ E10:\ 183/1\to183/2=91.5;\qquad E1:\ 132>91.5,\ 132/2=66$$

### Background

The hierarchical function calls `replicate_experts` independently for the two node-local weight rows. This is not one global twelve-to-sixteen replication call, although the final duplicated IDs coincide in this example.

### Next

Step 4 packs the resulting sixteen replicas, two per GPU, and recomputes each GPU's total estimated load.

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `eplb.py:51-76,110-118`.

## Step 4 · Pack two replicas onto each GPU

**One sentence.** The public placement puts two replicas on every GPU, with estimated loads from 86.5 to 156.

### On the stage

- Each `p` is a physical replica slot. Two consecutive slots form one GPU's card, so the sixteen slots become eight GPUs.
- The packing rule sorts replicas by estimated load and places the heaviest remaining replica in the lightest GPU that still has a free slot. Every GPU receives exactly two.
- The cards appear one by one. Each shows its two logical-expert IDs, their per-replica estimates and the sum.
- The final range is 86.5–156 against the ideal equal share of 129.125. The eight sums still total 1,033. This greedy placement balances loads; it does not guarantee an optimal or equal result.

### Formula and symbols

$$L_g=\sum_{p\in g}\frac{w_{\mathrm{phy2log}[p]}}{c_{\mathrm{phy2log}[p]}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | Physical replica slot | p0–p15 after replication |
| $g$ | One GPU | Two consecutive physical slots per GPU |
| $\mathrm{phy2log}[p]$ | Logical-expert ID in slot $p$ | The public placement map |
| $c_e$ | Replica count of logical expert $e$ | Step 3's `logcnt` |
| $L_g$ | Estimated load on GPU $g$ | Sum of its two per-replica estimates |

### The numbers on the stage

- GPU0: E5+E6 = `82.5 + 39 = 121.5`; GPU1: E5+E7 = `82.5 + 4 = 86.5`.
- GPU2: E8+E4 = `73 + 52 = 125`; GPU3: E3+E4 = `61 + 52 = 113`.
- GPU4: E10+E9 = `91.5 + 56 = 147.5`; GPU5: E10+E2 = `91.5 + 40 = 131.5`.
- GPU6: E0+E1 = `90 + 66 = 156`; GPU7: E11+E1 = `86 + 66 = 152`.

$$121.5+86.5+125+113+147.5+131.5+156+152=1{,}033$$

### Background

The code computes `tokens_per_phy = (tokens_per_mlog / mlogcnt).gather(-1, phy2mlog)` and calls `balanced_packing` within each node. The map above is the exact layer-0 `phy2log` printed by the README, not a new placement invented for the tutorial.

### Next

Step 5 reads `phy2log`, `log2phy` and `logcnt` as three descriptions of this same placement.

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `README.md:51-60`, `eplb.py:115-128`.

## Step 5 · Read the same placement in both directions

**One sentence.** `phy2log`, `log2phy` and `logcnt` describe physical slots, their logical experts and the replica counts.

### On the stage

- `phy2log[p]` names the logical expert in physical slot $p$. The two rows are the exact sixteen-entry layer-0 map.
- `logcnt[e]` counts how many physical replicas logical expert $e$ has. Only E1,E4,E5,E10 have two; the other eight have one.
- `log2phy[e]` lists the physical slots for one logical expert. E10 → `[8,10]`, E5 → `[0,2]`, E1 → `[15,13]` and E4 → `[7,5]`.
- The last two lists are not ascending. Their columns follow replica rank: the original replica first, then the redundant replica. Physical order is a different question.
- The closing line names the other branch: `groups % nodes ≠ 0` selects global replication, which chooses which experts get copies from all groups. The chapter does not draw that placement.

### Formula and symbols

$$\mathrm{phy2log}[p]=e,\qquad \mathrm{log2phy}[e,r]=p_r,\qquad c_e=|\{p:\mathrm{phy2log}[p]=e\}|$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | Physical slot | p0–p15 from Step 4 |
| $e$ | Logical-expert ID | E0–E11 from Step 1 |
| $r$ | Replica rank | 0 for the initial replica, 1 for its extra copy |
| $p_r$ | Physical slot holding rank $r$ | The reverse placement map |

### The numbers on the stage

$$\mathrm{log2phy}[10]=[8,10],\quad \mathrm{log2phy}[5]=[0,2]$$
$$\mathrm{log2phy}[1]=[15,13],\quad \mathrm{log2phy}[4]=[7,5]$$
$$c=[1,2,1,1,2,2,1,1,1,1,2,1]$$

### Not expanded in this deep dive

The full `log2phy` tensor has `max(logcnt) = 2` columns. Experts with one replica use `-1` as padding in the unused second column. The stage omits those padding entries and shows only the four duplicated experts.

When `num_groups % num_nodes != 0`, `rebalance_experts` takes the global branch. It chooses which experts to replicate from one pool containing all experts, then packs the replicas across all GPUs instead of keeping groups inside separate nodes. It adds only enough replicas to reach the configured total; it does not duplicate every expert. The closing line names this branch and its condition. The chapter does not draw a global placement.

### Next

This is the final EPLB step. Chapter 33 starts block diffusion, a new topic.

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `README.md:30-34`, `eplb.py:51-76,127-129,148-162`.
