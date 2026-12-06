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
