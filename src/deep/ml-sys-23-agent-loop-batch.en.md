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

## Step 4 · Join prompt and response along each row

**One sentence.** Concatenation places each response immediately after its own prompt, giving both requests six-cell `input_ids` and `attention_mask` rows.

### On the stage

- `torch.cat(..., dim=1)` joins columns along each existing row. It does not mix r0 with r1.
- R0 joins `P0 P1 P2` and `A0 T0 A1`, producing `P0 P1 P2 A0 T0 A1` with attention `1 1 1 1 1 1`.
- R1 joins `p p Q0` and `B0 p p`, producing `p p Q0 B0 p p` with attention `0 0 1 1 0 0`.
- The first three columns are the padded prompt; the last three are the padded response.
- Both output tensors have shape $2\times(3+3)=2\times6$.

### Formula and symbols

$$input\_ids_r=prompt\_ids_r\mathbin{+\!\!\!+}response\_ids_r$$
$$a_r=a^{prompt}_r\mathbin{+\!\!\!+}a^{response}_r$$
$$[B,P]\mathbin{+\!\!\!+}[B,R]\rightarrow[B,P+R]=[2,6]$$

| Symbol | Meaning | Source |
|---|---|---|
| $input\_ids_r$ | Joined token IDs for request $r$ | Prompt columns then response columns |
| $a_r$ | Joined attention for request $r$ | Prompt attention then response attention |
| $[B,P]$ | Batch shape before joining | Two rows, three prompt columns |
| $[B,R]$ | Other input shape | Two rows, three response columns |
| $[B,P+R]$ | Joined shape | Two rows, six columns |

### The numbers on the stage

| Request | `input_ids` | `attention_mask` |
|---|---|---|
| r0 | `P0 P1 P2 A0 T0 A1` | `1 1 1 1 1 1` |
| r1 | `p p Q0 B0 p p` | `0 0 1 1 0 0` |

Q0 stays at column 2, immediately before B0 at column 3. The two left prompt pads and two right response pads remain in the same request row.

### Next

Step 5 applies `(attention_mask.cumsum(dim=1) - 1) * attention_mask`. It derives position IDs from the joined attention rows and zeros every pad position.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:375-379`. The two `torch.cat` calls join IDs and attention along `dim=1`.

## Step 5 · Turn attention into position IDs

**One sentence.** A running attention total counts real tokens, and subtracting one before multiplying by attention gives consecutive real positions and zero at every pad.

### On the stage

- `cumsum` means a running total. At each column, it adds the attention values seen so far in that request row.
- R0 has attention `1 1 1 1 1 1`, running totals `1 2 3 4 5 6`, and position IDs `0 1 2 3 4 5`.
- R1 has attention `0 0 1 1 0 0`, running totals `0 0 1 2 2 2`, and position IDs `0 0 0 1 0 0`.
- Q0 gets position 0 and B0 gets position 1. All four padding cells across the two requests get position 0 because their attention is 0.
- The position calculation reads attention, not the tokenizer's numeric pad ID.

### Formula and symbols

$$c_{r,j}=\sum_{k=0}^{j}a_{r,k}$$
$$position_{r,j}=(c_{r,j}-1)a_{r,j}$$

| Symbol | Meaning | Source |
|---|---|---|
| $a_{r,k}$ | Joined attention at row $r$, column $k$ | Step 4 |
| $c_{r,j}$ | Running real-token count through column $j$ | `attention.cumsum(dim=1)` |
| $position_{r,j}$ | Position ID at the same cell | $(c_{r,j}-1)a_{r,j}$ |
| $k$ | Column included in the running total | $0\leq k\leq j$ |

### The numbers on the stage

R0 is direct: $(1-1)\times1=0$, $(2-1)\times1=1$, and so on through position 5. R1 needs the padding cases:

| ID | Attention $a$ | Running $c$ | $(c-1)a$ |
|---|---:|---:|---:|
| p | 0 | 0 | 0 |
| p | 0 | 0 | 0 |
| Q0 | 1 | 1 | 0 |
| B0 | 1 | 2 | 1 |
| p | 0 | 2 | 0 |
| p | 0 | 2 | 0 |

The first pad computes $(0-1)\times0=0$. The last pad computes $(2-1)\times0=0$. A repeated running total does not advance a real token's position, while multiplication hides that total at padding.

### End

This closes the agent-infrastructure part. The worker has two rectangular rows: left-padded prompts, right-padded responses, joined IDs and attention, and position IDs derived from real-token counts. The next part opens independently with multi-turn tokenization: Ch. 24 Step 1 separates assistant and tool tokens before assigning the loss mask.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:375-385`. The position line is `(attention_mask.cumsum(dim=1) - 1) * attention_mask`.
