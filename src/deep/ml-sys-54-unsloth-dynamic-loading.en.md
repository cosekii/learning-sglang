## Step 1 · Dynamic BNB sits between the two earlier memory values

> **In one line:** Dynamic BNB reports 3.17 GB and adds three MLP prefixes to the four skipped names from Ch. 53.

### On the stage

- Three orange bars compare article-reported runtime GPU memory for the same Phi-4-mini family: the original checkpoint uses 7.27 GB, BNB 4-bit uses 2.86 GB, and dynamic BNB uses 3.17 GB. All three bars start at zero and share one 0–8 GB scale. Orange means an article-reported GPU-memory value; blue marks only the record being added. These GB values are not checkpoint file sizes.
- The comparison card computes `3.17−2.86=0.31 GB` more than BNB and `7.27−3.17=4.10 GB` less than the original, or about 56% less. Dynamic BNB therefore sits between the two checkpoints compared in Ch. 53.
- Dynamic BNB means that this checkpoint leaves selected layers unquantized. Unquantized layers keep ordinary-precision weights, as Ch. 53 Step 6 showed. An MLP is a matrix block that transforms each token. The dynamic checkpoint's `llm_int8_skip_modules` retains the four earlier names and adds `model.layers.1.mlp`, `model.layers.3.mlp` and `model.layers.30.mlp`, giving seven names. Those three added MLPs stay unquantized; other linear layers use BNB.
- The closing handoff defines `gate_up`: the gate and up matrices are already stored together in one checkpoint tensor. It explicitly marks the offsets question as planned Step 2, which is not implemented yet. This step does not derive those offsets.
- Phones preserve the same three memory records and arithmetic. They abbreviate the three model names, keep all four baseline skip identities on two lines, and write the three added prefixes as `model.layers.{1,3,30}.mlp`. The layer identities, seven-name count and `other linear layers → BNB` scope do not change. Reduced motion shows the completed records directly with no loop badge.

### Formula and symbols

$$E=M_d-M_b,\qquad S=M_o-M_d,\qquad p=\frac{S}{M_o}\times100\%,\qquad w(m)=\frac{m}{8}\times W$$

| Symbol | What it means | From where |
|---|---|---|
| $M_o$ | Reported GPU memory without quantization | 7.27 GB in the article's table |
| $M_b$ | Reported GPU memory for BNB 4-bit | 2.86 GB in the same table |
| $M_d$ | Reported GPU memory for dynamic BNB | 3.17 GB in the same table |
| $E$ | Dynamic BNB's extra memory over BNB | $M_d-M_b$ |
| $S$ | Dynamic BNB's memory saving over the original | $M_o-M_d$ |
| $p$ | Saving as a percentage of the original | $S/M_o\times100\%$ |
| $m$ | One bar's memory value | 7.27, 2.86 or 3.17 GB |
| $w(m)$ | Drawn bar width | Linear scale shared by all three bars |
| $W$ | Width assigned to 8 GB | 320 SVG units on desktop, 200 on phones |

### The numbers on the stage

| Record | Arithmetic | Result |
|---|---|---:|
| Dynamic minus BNB | $3.17-2.86$ | 0.31 GB |
| Original minus dynamic | $7.27-3.17$ | 4.10 GB |
| Dynamic saving share | $4.10\div7.27\times100\%$ | 56.40%, displayed as about 56% |
| Original desktop bar | $7.27\div8\times320$ | 290.8 SVG units |
| BNB desktop bar | $2.86\div8\times320$ | 114.4 SVG units |
| Dynamic desktop bar | $3.17\div8\times320$ | 126.8 SVG units |
| Original phone bar | $7.27\div8\times200$ | 181.75 SVG units |
| BNB phone bar | $2.86\div8\times200$ | 71.5 SVG units |
| Dynamic phone bar | $3.17\div8\times200$ | 79.25 SVG units |

The skip-list count is `4+3=7` names. The memory differences come only from the three table cells. The source does not decompose the 0.31 GB into per-layer contributions, so this slide does not assign a GB value to any added MLP.

### Source and scope

- `Awesome/sglang/quantization/unsloth.md:67-89`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, supplies the three model names and their reported GPU-memory values. `unsloth.md:50-57` describes Unsloth's dynamic skip list and says that skipped layers remain unquantized.
- `unsloth/Phi-4-mini-instruct-unsloth-bnb-4bit@592a72d622b2cfa275bf38b17fc4d2e5e83aa504`, `config.json` under `quantization_config.llm_int8_skip_modules`, supplies all seven names. Ch. 53's pinned BNB config supplies the four-name baseline.
- `python/sglang/srt/layers/quantization/bitsandbytes.py:156-184` in `sgl-project/sglang@09cd93015a328781e52fe993bc7e0c67fe59f445` applies exact component or cumulative-prefix matches and selects `UnquantizedLinearMethod` for skipped `LinearBase` layers. This is the same rule shown in Ch. 53 Step 6, not a new matching rule.
- The article associates intermediate memory with skipped layers. It does not report repeated samples for these cells or prove a per-layer causal decomposition. This slide presents the values as a historical source example, not a local measurement or a promise for another deployment.

**Not expanded in this deep dive:** pre-concatenated `gate_up` offsets, Gemma-3 and SigLIP, throughput, latency, MMLU, quantization algorithms, actual per-layer byte counts and other checkpoints. No model, checkpoint, kernel or GPU ran.

### Next

Planned Step 2 will follow Phi-4-mini's pre-concatenated `gate_up` tensor into the loader. It asks how shard sizes and offsets should be counted when the gate and up matrices already arrive together, using the article and `sgl-project/sglang#4982` as sources. That step is not implemented yet.
