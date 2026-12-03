## Step 1 · Two loops produce one worker batch

**One sentence.** Two requests run through separate agent loops, and their eight real tokens need four padding cells in a twelve-cell rectangular batch.

### On the stage

- Request r0 has prompt IDs `P0 P1 P2` and response IDs `A0 T0 A1`: three real tokens on each side.
- Request r1 has prompt ID `Q0` and response ID `B0`: one real token on each side.
- Each request has its own AgentLoop. `asyncio.gather` waits until both outputs are ready; this picture makes no timing claim.
- The configured prompt and response lengths are both 3. Two rows therefore need $2\times3+2\times3=12$ cells.
- Eight cells contain real IDs. The other four are padding, so every row has the same shape.

### Formula and symbols

$$C=B(P+R)=2(3+3)=12$$
$$C_{pad}=C-N_{real}=12-8=4$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Requests in this worker batch | Constructed: r0 and r1 |
| $P$ | Configured `prompt_length` | Constructed: 3 |
| $R$ | Configured `response_length` | Constructed: 3 |
| $C$ | Prompt plus response cells in the batch | $B(P+R)$ |
| $N_{real}$ | Real prompt plus response tokens | $3+1+3+1=8$ |
| $C_{pad}$ | Padding cells | $C-N_{real}$ |

### The numbers on the stage

| Request | Real prompt | Real response | Padded prompt cells | Padded response cells |
|---|---:|---:|---:|---:|
| r0 | 3 | 3 | 3 | 3 |
| r1 | 1 | 1 | 3 | 3 |
| Total | 4 | 4 | 6 | 6 |

The batch contains twelve cells. Eight are real and four are pads. “Rectangular” only means that both rows have the same number of cells; it does not say that padding carries information.

### Source boundary

The IDs and lengths are constructed. The stage shows task creation and gathering, not their wall-clock durations. The later padding sides, concatenation and position IDs are introduced one at a time in the next steps.

### Next

Step 2 pads the prompts on the left and marks the two added cells with prompt attention 0.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:237-321,323-385`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:437-496,534-596`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 2 · Left-pad prompts, then mask the pads

**One sentence.** The worker places two padding cells before Q0 and gives those cells prompt attention 0.

### On the stage

- `padding_side = left` means that padding goes before the real prompt tokens.
- r0 already has three prompt IDs, so its row is `P0 P1 P2` without padding.
- r1 starts with only `Q0`. Its padded row is `p p Q0`, which keeps Q0 in the last of three columns.
- The corresponding `prompt_attention_mask` rows are `1 1 1` and `0 0 1`. Attention 1 marks a real prompt token; attention 0 marks a pad.
- The symbol $p$ is the tokenizer's pad ID, not an assumption that its numeric value is zero.

### Formula and symbols

$$prompt\_ids_r=[\underbrace{p,\ldots,p}_{P-|prompt_r|}]\mathbin{+\!\!\!+}prompt_r$$
$$a^{prompt}_{r,j}=\begin{cases}0&j<P-|prompt_r|\\1&\text{otherwise}\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $prompt_r$ | Real prompt IDs for request $r$ | Step 1's constructed rows |
| $P$ | Configured prompt length | 3 |
| $P-|prompt_r|$ | Number of left pads for request $r$ | r0: 0; r1: 2 |
| $a^{prompt}_{r,j}$ | Prompt attention at row $r$, column $j$ | Real token 1, pad 0 |

### The numbers on the stage

| Request | $P-|prompt_r|$ | `prompt_ids` | `prompt_attention_mask` |
|---|---:|---|---|
| r0 | $3-3=0$ | `P0 P1 P2` | `1 1 1` |
| r1 | $3-1=2$ | `p p Q0` | `0 0 1` |

Left padding does not move Q0 to a later row or duplicate it. It places Q0 in the last prompt column, next to where the response will be joined in Step 4.

### Next

Step 3 pads responses on the opposite side. It also multiplies the padded raw response mask by response attention, so padding ends with mask 0 even when $p\ne0$.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:323-351`. The worker sets `self.tokenizer.padding_side = "left"`, requests `padding="max_length"`, and uses the configured prompt length.

## Step 3 · Right-pad responses, then clear their masks

**One sentence.** The worker places two padding cells after B0 and multiplies the padded raw response mask by response attention, giving both pads final mask 0.

### On the stage

- `padding_side = right` puts padding after the real response IDs.
- r0 keeps `A0 T0 A1`; its raw response mask is `1 0 1`, because T0 is a tool token and the other two are model tokens.
- r1 changes from `B0` to `B0 p p`. The raw mask becomes `1 p p`, while response attention is `1 0 0`.
- Element-wise multiplication produces r1's final mask `1 0 0`. R0's final mask remains `1 0 1`.
- Blue marks model tokens, orange marks tool tokens and dashed grey marks padding. The same $p$ symbol represents the pad ID in both padded ID rows and padded raw masks.

### Formula and symbols

$$response\_ids_r=response_r\mathbin{+\!\!\!+}[\underbrace{p,\ldots,p}_{R-|response_r|}]$$
$$m_{r,j}=r_{r,j}a^{response}_{r,j}$$

| Symbol | Meaning | Source |
|---|---|---|
| $response_r$ | Real response IDs for request $r$ | Step 1 |
| $R$ | Configured response length | 3 |
| $r_{r,j}$ | Padded raw response-mask entry | Model 1, tool 0, pad $p$ |
| $a^{response}_{r,j}$ | Response attention | Real response 1, pad 0 |
| $m_{r,j}$ | Final `response_mask` entry | Worker multiplication |

### The numbers on the stage

| Request | `response_ids` | Raw mask | Attention | Final mask |
|---|---|---|---|---|
| r0 | `A0 T0 A1` | `1 0 1` | `1 1 1` | `1 0 1` |
| r1 | `B0 p p` | `1 p p` | `1 0 0` | `1 0 0` |

For r1's first pad, $m_{r,1}=p\times0=0$. The second pad gives the same result. The calculation does not assume $p=0$.

**Derived · not drawn:** even if the pad ID were 9, the raw entry 9 would still produce $9\times0=0$.

### Next

Step 4 joins each padded prompt and padded response along the row axis. It shows both `input_ids` and the concatenated attention mask.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:352-374`. The worker right-pads responses, pads the raw response mask separately, asserts equal shapes and multiplies by `response_attention_mask`.
