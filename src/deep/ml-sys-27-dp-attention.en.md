## Step 1 · Four copies of the same history

**One sentence.** Four GPUs each store all four requests, so 4 GB of unique attention history occupies 16 GB of physical KV cache.

### On the stage

- TP splits one layer's work across GPUs while the same batch reaches every GPU.
- KV cache is the attention history saved for later tokens. This model has one shared compressed history per token, and this TP setup copies it to every GPU.
- Each phase adds the same request to every GPU. A, B, C and D therefore appear four times each.
- Every request has a constructed 1 GB KV total across the whole model. Blue cells are stored copies, not different histories.

### Formula and symbols

$$M_{physical}=R\times K\times G,\qquad M_{unique}=R\times K$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Number of different requests | Four constructed requests A–D |
| $K$ | KV bytes per request across the model | Constructed here: 1 GB |
| $G$ | Number of physical copies per request | Four GPUs in this initial example |
| $M_{physical}$ | KV storage summed across all GPUs | $R\times K\times G$ |
| $M_{unique}$ | KV storage after counting each request once | $R\times K$ |

### The numbers on the stage

$$M_{physical}=4\times1\ \mathrm{GB}\times4=16\ \mathrm{GB}$$

$$M_{unique}=4\times1\ \mathrm{GB}=4\ \mathrm{GB}$$

The phases add 4 GB of physical KV each time: 4, 8, 12 and 16 GB. The final phase still has only 4 GB of unique history.

### Scope

The pinned source calls the shared compressed history MLA's latent entry. A model with enough independent KV heads can shard those heads instead of replicating them. The 16 GB account assumes this initial replicated MLA path; it is not a rule for every model or every current configuration. Weight replicas and temporary buffers are outside this KV-only account.

Sources: `zero-to-sglang/course-material/ch/part3/第4章_横向扩展.md:36-80`; `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/dp-attention/readme.md:26-58`; `sgl-project/sglang@976bc302e52b12d1d2e581cc5d8a952ac1c6b0a4`, `python/sglang/srt/models/deepseek_v2.py:325-465`.
