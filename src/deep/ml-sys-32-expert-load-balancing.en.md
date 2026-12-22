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
- The table keeps all six candidate records visible. `logcnt` is the current number of replicas, and `score` is `weight ÷ logcnt`.
- On phones, earlier phases show all six rows per node. The final phase keeps the two changed rows and the round-two score lists per node, then folds the per-node totals into `12+4=16`, so the controls stay beside the mechanism.
- Round 1 selects E5 on N0 and E10 on N1. The same rows then change `logcnt: 1→2` and their scores become `165 ÷ 2 = 82.5` and `183 ÷ 2 = 91.5`.
- Round 2 reads those updated rows. It selects E4 on N0 because 104 exceeds 82.5, and E1 on N1 because 132 exceeds 91.5, E0's 90 and E11's 86. The selected rows then change `logcnt: 1→2`, with scores 52 and 66.
- A separate constructed tie uses `weight=[104,104,40]` and `logcnt=[1,1,1]`, giving scores `[104,104,40]`. The pinned `(weight/logcnt).max(dim=-1).indices` call returned index 0 when executed with PyTorch 2.16.0 on CPU. This observation does not establish a tie rule on another device or PyTorch version.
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

Tie check: `weight / logcnt = [104,104,40]`. The pinned call returned index `0` on `PyTorch 2.16.0 CPU`.

### Derived · not drawn

The same pinned runtime gives these boundary results. They are not additional stage examples.

- With `weight` of shape `[1,0]` and `num_phy=0`, `replicate_experts` returns three empty tensors of shape `[1,0]`. The loop makes no selection and never calls `max`.
- With the same empty input and `num_phy=1`, the first selection raises `IndexError: max(): Expected reduction dim 1 to have non-zero size.`
- With `weight=[[0,0,0]]` and `num_phy=4`, the observed extra index is `0` and `logcnt` becomes `[[2,1,1]]`. Like the nonzero tie, this is only the observed PyTorch 2.16.0 CPU result, not a general tie rule.

### Background

The hierarchical function makes one batched `replicate_experts` call. Its two node-local weight rows are processed independently, so this is not one global twelve-to-sixteen replication job, although the final duplicated IDs coincide in this example.

### Next

Step 4 packs the resulting sixteen replicas, two per GPU, and recomputes each GPU's total estimated load.

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `eplb.py:51-76,110-118`.

## Step 4 · Pack two replicas onto each GPU

**One sentence.** Sixteen greedy choices put two replicas on every GPU, with final estimated loads from 86.5 to 156.

### On the stage

- EPLB runs two node-local packing jobs inside one batched `balanced_packing` call: N0 places eight replicas on GPU0–GPU3, then N1 places another eight on GPU4–GPU7. Each `p` is a final physical slot; two consecutive slots belong to one GPU.
- Each of the sixteen animation phases places one replica. The top card gives its `weight ÷ logcnt`, all four current GPU loads, all four free-slot counts, the selected GPU, and that GPU's load and free count after placement.
- A full GPU leaves the candidate set. If several open GPUs have the same smallest load, the lowest GPU ID wins. The highlighted slot is the object's final `p` position, not the next slot in animation order.
- The N0 order is E5,E5,E8,E3,E4,E4,E6,E7. The N1 order is E10,E10,E0,E11,E1,E1,E9,E2. The final cards retain both sequences, every slot, every per-replica estimate and every GPU sum.
- The final range is 86.5–156 against the ideal equal share of 129.125. The eight sums still total 1,033. Greedy packing does not guarantee an optimal or equal result.

### Formula and symbols

$$r_p=\frac{w_{\mathrm{phy2log}[p]}}{c_{\mathrm{phy2log}[p]}},\qquad L_g=\sum_{p\in g}r_p$$

$$g^*=\min\left\{g:f_g>0,\ L_g=\min_{h:f_h>0}L_h\right\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | Final physical replica slot | p0–p15 after placement |
| $r_p$ | Estimated load of the replica in slot $p$ | Its expert's `weight ÷ logcnt` |
| $g$ | One GPU | Two consecutive physical slots per GPU |
| $\mathrm{phy2log}[p]$ | Logical-expert ID in slot $p$ | The public placement map |
| $c_e$ | Replica count of logical expert $e$ | Step 3's `logcnt` |
| $L_g$ | Current estimated load on GPU $g$ | Sum of the replicas placed there so far |
| $f_g$ | Current free slots on GPU $g$ | Starts at 2 and decreases after each placement there |
| $g^*$ | GPU selected for the current replica | Lightest open GPU; the outer minimum breaks a tie by lower GPU ID |

### The numbers on the stage

In these lists, `L` and `F` contain the four local GPUs' current loads and free slots before the choice. N1's local entries map to GPU4–GPU7.

**N0, in animation order:**

- 1: E5, `165÷2=82.5`; `L=[0,0,0,0]`, `F=[2,2,2,2]` → GPU0; `0+82.5=82.5`, free `2→1`.
- 2: E5, `165÷2=82.5`; `L=[82.5,0,0,0]`, `F=[1,2,2,2]` → GPU1; `0+82.5=82.5`, free `2→1`.
- 3: E8, `73÷1=73`; `L=[82.5,82.5,0,0]`, `F=[1,1,2,2]` → GPU2; `0+73=73`, free `2→1`.
- 4: E3, `61÷1=61`; `L=[82.5,82.5,73,0]`, `F=[1,1,1,2]` → GPU3; `0+61=61`, free `2→1`.
- 5: E4, `104÷2=52`; `L=[82.5,82.5,73,61]`, `F=[1,1,1,1]` → GPU3; `61+52=113`, free `1→0`.
- 6: E4, `104÷2=52`; `L=[82.5,82.5,73,113]`, `F=[1,1,1,0]` → GPU2 because GPU3 is full; `73+52=125`, free `1→0`.
- 7: E6, `39÷1=39`; `L=[82.5,82.5,125,113]`, `F=[1,1,0,0]` → GPU0 on the 82.5 tie; `82.5+39=121.5`, free `1→0`.
- 8: E7, `4÷1=4`; `L=[121.5,82.5,125,113]`, `F=[0,1,0,0]` → GPU1, the only open GPU; `82.5+4=86.5`, free `1→0`.

**N1, in animation order:**

- 1: E10, `183÷2=91.5`; `L=[0,0,0,0]`, `F=[2,2,2,2]` → GPU4; `0+91.5=91.5`, free `2→1`.
- 2: E10, `183÷2=91.5`; `L=[91.5,0,0,0]`, `F=[1,2,2,2]` → GPU5; `0+91.5=91.5`, free `2→1`.
- 3: E0, `90÷1=90`; `L=[91.5,91.5,0,0]`, `F=[1,1,2,2]` → GPU6; `0+90=90`, free `2→1`.
- 4: E11, `86÷1=86`; `L=[91.5,91.5,90,0]`, `F=[1,1,1,2]` → GPU7; `0+86=86`, free `2→1`.
- 5: E1, `132÷2=66`; `L=[91.5,91.5,90,86]`, `F=[1,1,1,1]` → GPU7; `86+66=152`, free `1→0`.
- 6: E1, `132÷2=66`; `L=[91.5,91.5,90,152]`, `F=[1,1,1,0]` → GPU6 because GPU7 is full; `90+66=156`, free `1→0`.
- 7: E9, `56÷1=56`; `L=[91.5,91.5,156,152]`, `F=[1,1,0,0]` → GPU4 on the 91.5 tie; `91.5+56=147.5`, free `1→0`.
- 8: E2, `40÷1=40`; `L=[147.5,91.5,156,152]`, `F=[0,1,0,0]` → GPU5, the only open GPU; `91.5+40=131.5`, free `1→0`.

$$121.5+86.5+125+113+147.5+131.5+156+152=1{,}033$$

### Background

The code computes `tokens_per_phy = (tokens_per_mlog / mlogcnt).gather(-1, phy2mlog)` and makes one batched `balanced_packing` call. Each row is a layer-node pair, and the placement loop processes the two node-local rows independently. It writes `pack_index` and `rank_in_pack` by source input index, then inverts that mapping. This is why animation order and final slot order differ.

For two equal-load copies of one expert, the stage keeps the original input entry before the extra entry. This preserves the replica ranks used in Step 5 without changing `phy2log` or GPU totals. Each node-local job stops after its eighth placement, before that job's candidate set becomes empty; there is no empty-set GPU choice in this example.

The final map is the exact layer-0 `phy2log` printed by the README, not a placement invented for the tutorial.

### Next

Step 5 reads `phy2log`, `log2phy` and `logcnt` as three descriptions of this same placement.

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `README.md:51-60`, `eplb.py:14-48,115-128`.

## Step 5 · Read the same placement in both directions

**One sentence.** `phy2log`, `log2phy` and `logcnt` describe the placement, then one constructed E10 route consumes all three maps.

### On the stage

- `phy2log[p]` names the logical expert in physical slot $p$. The two rows are the exact sixteen-entry layer-0 map.
- `logcnt[e]` counts how many physical replicas logical expert $e$ has. Only E1,E4,E5,E10 have two; the other eight have one.
- `log2phy[e]` lists the physical slots for one logical expert. E10 → `[8,10]`, E5 → `[0,2]`, E1 → `[15,13]` and E4 → `[7,5]`.
- The last two lists are not ascending. Their columns follow replica rank: the original replica first, then the redundant replica. Physical order is a different question.
- Phase 4 follows a constructed router choice. E10 replica rank 1 is valid because `logcnt[10] = 2`. `log2phy[10,1] = 10` selects p10; Step 4's two slots per GPU put p10 on GPU5; `phy2log[10] = 10` confirms the logical expert.
- Phase 5 dispatches a new activation `x` to E10 replica 1 on GPU5/p10. Ch. 29 Step 3 supplies the same dispatch interface for comparison, not the same request.
- The closing line names the other branch: `groups % nodes ≠ 0` selects global replication, which chooses which experts get copies from all groups. The chapter does not draw that placement.

### Formula and symbols

$$\mathrm{phy2log}[p]=e,\qquad \mathrm{log2phy}[e,r]=p_r,\qquad c_e=|\{p:\mathrm{phy2log}[p]=e\}|$$
$$0 \le r < c_e,\qquad g=\left\lfloor\frac{p}{s}\right\rfloor$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | Physical slot | p0–p15 from Step 4 |
| $e$ | Logical-expert ID | E0–E11 from Step 1 |
| $r$ | Replica rank | 0 for the initial replica, 1 for its extra copy |
| $p_r$ | Physical slot holding rank $r$ | The reverse placement map |
| $c_e$ | Number of physical replicas for expert $e$ | `logcnt[e]` |
| $g$ | GPU holding the selected slot | Step 4's GPU layout |
| $s$ | Physical slots per GPU | $16 \div 8 = 2$ from Step 4 |

### The numbers on the stage

$$\mathrm{log2phy}[10]=[8,10],\quad \mathrm{log2phy}[5]=[0,2]$$
$$\mathrm{log2phy}[1]=[15,13],\quad \mathrm{log2phy}[4]=[7,5]$$
$$c=[1,2,1,1,2,2,1,1,1,1,2,1]$$
$$r=1<c_{10}=2,\qquad \mathrm{log2phy}[10,1]=10$$
$$g=\left\lfloor\frac{10}{2}\right\rfloor=5,\qquad \mathrm{phy2log}[10]=10$$

### Not expanded in this deep dive

The full `log2phy` tensor has `max(logcnt) = 2` columns. Experts with one replica use `-1` as padding in the unused second column. The stage omits those padding entries and shows only the four duplicated experts.

The E10 router and activation `x` form a new constructed consumer example. EPLB produces the placement maps; this step does not claim that EPLB itself performs dispatch. Ch. 29 Step 3 demonstrates All-to-All dispatch for its separate t0–t3 example. No runtime route, timing or throughput is measured here.

When `num_groups % num_nodes != 0`, `rebalance_experts` takes the global branch. It chooses which experts to replicate from one pool containing all experts, then packs the replicas across all GPUs instead of keeping groups inside separate nodes. It adds only enough replicas to reach the configured total; it does not duplicate every expert. The closing line names this branch and its condition. The chapter does not draw a global placement.

### Next

This is the final EPLB step. Chapter 33 starts block diffusion, a new topic.

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `README.md:30-34`, `eplb.py:51-76,127-129,148-162`; Step 4's two-slot layout; Ch. 29 Step 3 for the dispatch interface.
