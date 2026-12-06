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

Sources: `deepseek-ai/EPLB@d52c72d5b2f2fb4c41afbf8eb21366820239913d`, `README.md:35-60`; zero-to-sglang Part III Chapter 4 §4.3 for the waiting caused by uneven expert loads.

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
