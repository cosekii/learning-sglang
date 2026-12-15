## Step 1 · One request: model → tool → model

**One sentence.** Request `r1` builds an `A → T → B` record, and `agent_name = tool_agent` selects the loop that owns that record.

### On the stage

- The input is one constructed request: user text `What is 390 + 1?` plus `agent_name = tool_agent`. The same `r1` continues through this chapter.
- The record appears in execution order. A is the readable model call `add(390, 1)`; Step 3 decodes that same A as a Hermes `<tool_call>` payload wrapping this call. T is the tool result `391`, and B is the model answer `390 + 1 = 391`. Blue marks model output; orange marks the tool result.
- `AgentLoopWorker` reads the registry, a name-to-loop lookup. `tool_agent` selects `ToolAgentLoop`, which owns `r1`'s interaction record.
- The responsibility panels divide the work on that same record. `ToolAgentLoop` parses A, runs the tool, appends T, and tracks turns and the response mask. `SGLangRollout` generates A and B through `prompt_ids → response_ids`.
- The two final rules are alternatives. A missing `agent_name` field becomes `single_turn_agent`; an unregistered name fails an assert instead of silently using that default.

### Record and symbols

$$r1.\mathrm{record}=A\rightarrow T\rightarrow B$$

| Symbol | Meaning | Source |
|---|---|---|
| A | First model output: a request to call the tool | Constructed readable call `add(390, 1)`, decoded as the Hermes payload in Step 3 |
| T | Tool result appended between the model calls | Constructed: `391` |
| B | Second model output: the answer to the user | Constructed: `390 + 1 = 391` |
| `agent_name` | Registry key supplied by the request | Constructed: `tool_agent` |

### The record on the stage

| Entry | Producer | Content | Next consumer |
|---|---|---|---|
| A | `SGLangRollout` | Readable `add(390, 1)`, wrapped by the Hermes text in Step 3 | `ToolAgentLoop` decodes and parses that same A in Step 3 |
| T | The constructed tool | `391` | `ToolAgentLoop` appends it in Step 4 |
| B | `SGLangRollout` | `390 + 1 = 391` | The loop checks it for another tool call in Step 5 |

The text record is a teaching example, not a measured trajectory or a tokenizer run. Later steps replace these three readable entries with their constructed token IDs while keeping the same A, T and B identities.

### Source boundary

This responsibility split describes the async AgentLoop path. It does not claim that the older multi-turn implementation inside `SGLangRollout` was deleted. AgentLoop creates one loop instance per sample; `AgentLoopWorker` and the rollout worker are different objects.

### Next

The selected `ToolAgentLoop` needs A's token IDs. The next step follows `request_id` and `prompt_ids` through the token-ID serving interface.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:184-200,237-321` and `tool_agent_loop.py:31-32,59-133`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:85-98,643-645`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.

## Step 2 · Generate A through token IDs

**One sentence.** A new `request_id` chooses the server with the smaller assignment count, and the returned three model tokens join the record with mask 1.

### On the stage

- `P` is the initial prompt's token IDs. `ToolAgentLoop.run` creates `request_id = u` once for this run.
- S0 and S1 start with constructed assignment counts 2 and 1 from earlier new IDs. These are cumulative assigned-ID counts, not active requests, GPU pressure or latency.
- The first ID lookup misses, so the manager selects S1 with $min(2,1)$, increments S1 to 2 and stores `u → S1`. A later lookup with that same u follows the stored mapping back to S1, and both assigned-ID counts stay at 2.
- The comparison shows why sticky assignment matters: the same server can reuse prefix/KV state across turns. The stage does not show a prefix/KV cache hit or a permanent assignment.
- S1 collapses the generation internals into one token-ID interface: `AsyncSGLangServer → rollout worker → engine`. It accepts `prompt_ids` and returns model token IDs, not tool decisions.
- A contains three symbolic IDs, A0, A1 and A2. The loop appends them to the accumulated IDs and appends three mask-1 entries. `assistant_turns` becomes 1.
- The last panel names the mask's consumer: `response_mask` feeds the training loss. Mask 1 includes model tokens in that loss, which supplies the error used to update model weights.

### Formula and symbols

$$s^*=\arg\min_s c_s,\qquad c'_{s^*}=c_{s^*}+1$$

| Symbol | Meaning | Source |
|---|---|---|
| $c_s$ | Assignment count for server $s$ | Constructed: $c_0=2$, $c_1=1$ |
| $s^*$ | Server chosen for the unseen ID | Least count: S1 |
| $c'_{s^*}$ | Count after storing the new assignment | $1+1=2$ |
| A | First model-generated span | Constructed: 3 token IDs |

### The numbers on the stage

$$min(2,1)=1\Rightarrow S1,\qquad 1+1=2$$
$$\text{same u again: }2\rightarrow2$$

The response mask gains $[1,1,1]$, one for each A token. The mapping is an LRU cache in the implementation. Reusing it permits prefix/KV reuse but does not demonstrate a cache hit or a permanent assignment.

Downstream, `compute_policy_loss` receives this `response_mask` as its loss mask. Mask 0 excludes tool, GEN (defined in Step 4) and padding positions; Step 6 constructs those final zeros before the actor computes the loss.

### Next

A contains one tool call. The next step creates and executes the tool instance, releases it in `finally`, and shows the exception branch.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:43-104` and `tool_agent_loop.py:59-78`; the loss consumer is in `verl/workers/actor/dp_actor.py:352-434` and `verl/trainer/ppo/core_algos.py:686-714,722-795`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:316-392,719-738`.

## Step 3 · Parse add(390, 1), execute, release

**One sentence.** The parser turns A's text into a concrete calculator call, the constructed tool returns `"391"` and two symbolic T IDs, and the created instance is released in `finally`.

### On the stage

- A is already appended with mask 1. The constructed parser input is the decoded text `<tool_call>{"name":"add","arguments":{"a":390,"b":1}}</tool_call>`.
- The parser produces `FunctionCall(name="add", arguments='{"a": 390, "b": 1}')`. `name` selects the calculator, and `arguments` is a JSON string, not a placeholder or an already parsed object.
- Before creating the tool, `tool_args = json.loads(arguments)` parses the JSON string into the argument object. The successful path is `i = tool.create()` → `tool.execute(i, tool_args)` → `finally: tool.release(i)` → `{ role: "tool", content: "391" }`.
- The status label follows that same successful `i` through `absent → created → executing → released`. The numbered lines put JSON parsing before creation, execution before release, and release before `asyncio.gather` collects this iteration's result.
- The success card then shows `tool content → T0 T1`. These are two constructed symbolic IDs for the string `"391"`; no tokenizer ran. Step 4 expands the full template, GEN and prefix slicing.
- Release is conditional on having both a tool and a created instance ID. It is not general loop-exit cleanup.
- The dashed branch is a separate alternative, not another event in the successful request. If `execute` throws, `finally` still releases the created `i`; `_call_tool` returns the exception, and `asyncio.gather` collects this iteration's result. `break` then exits the model/tool loop.
- That exception branch does not tokenize or append this iteration's T IDs. A remains in the record.

### Formula and symbols

$$i:\mathrm{absent}\rightarrow\mathrm{created}\rightarrow\mathrm{executing}\rightarrow\mathrm{released}$$
$$\text{created}(i)\Rightarrow \text{finally: release}(i)$$
$$\exists r\in R:\operatorname{Exception}(r)\Rightarrow \text{break before tool-token append}$$

| Symbol | Meaning | Source |
|---|---|---|
| $i$ | Instance returned by `tool.create()` | Constructed instance |
| `tool_args` | Argument object parsed from the JSON string | `json.loads(tool_call.arguments)` |
| $R$ | Results gathered from this iteration's tool calls | Pinned `asyncio.gather` |
| A | Model span already in the record | Step 2: 3 IDs, mask 1 |
| T | Tool-content IDs before the next step's full template expansion | Constructed: `[T0, T1]` for `"391"` |

### The numbers on the stage

| Stage of the same constructed r1 | Concrete value |
|---|---|
| Decoded A text | `<tool_call>{"name":"add","arguments":{"a":390,"b":1}}</tool_call>` |
| Parsed `FunctionCall` | `name="add"`, `arguments='{"a": 390, "b": 1}'` |
| Parsed argument object | `tool_args = json.loads(arguments)` gives `{"a": 390, "b": 1}` |
| Successful instance | `absent → created → executing → released` |
| Calculator result | $390+1=391$ |
| Returned record | `{ role: "tool", content: "391" }`, collected by `asyncio.gather` for this iteration |
| Symbolic T IDs | `[T0, T1]`, two IDs |

This example has one parsed call and one created instance. With parallel calls, any returned `Exception` makes `break` exit the model/tool loop before any of that iteration's T IDs append, including IDs from successful sibling responses.

The displayed `finally` covers the success path and the caught-exception path after creation. The chapter does not claim that `release` itself cannot fail. Malformed calls are not shown: the pinned TODO says they are not yet appended back to the prompt.

### Next

The next step takes these T0 and T1 IDs, expands their template and prefix slicing, includes the GEN tail, checks the strict fit, appends the whole block with mask 0, and reuses S1 for B.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_parser.py:29-40,87-107` and `tool_agent_loop.py:92-121,136-166`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:752-766,797-833`.

## Step 4 · Append T and GEN, then reuse S1 for B

**One sentence.** Two tool-response tokens and one GEN token fit after A and join with mask 0, then the same request ID reuses S1 to generate four B tokens with mask 1.

### On the stage

- The text layer shows the constructed full templated string `SYS · 391 · GEN` and its system prompt `SYS · `. These are the same r1 tool result from Step 3, now wrapped in a small constructed template. GEN is the assistant generation prompt added by `add_generation_prompt=True`; G0 is its constructed symbolic ID.
- The token layer shows `full_ids = [SYS0, SYS1, T0, T1, G0]` and `system_prompt_ids = [SYS0, SYS1]`. Thus `full_ids[len(system_prompt_ids):] = full_ids[2:] = [T0, T1, G0]`, the complete `tool_response_ids` block.
- This is token-ID prefix slicing. It is not character subtraction followed by re-encoding. The full string and both ID arrays are constructed; no tokenizer ran.
- This step defines $L=\texttt{response\_length}=12$ before using it. The strict continuation check is $3+2+1=6<L$. T and GEN join the response suffix with three mask-0 entries, and `user_turns` becomes 1.
- The stage separates two layers. The training response suffix is $A+T+GEN+B$, while the model input is $P+\mathrm{suffix}$. The initial prompt P is not in the response budget or mask.
- The blue cells and mask 1 belong to model-generated tokens; the orange cells and mask 0 belong to tool-response tokens and GEN.
- The second generation sends `prompt_ids = P+A+T+GEN` with the same `u`. The existing `u → S1` entry is an assignment-map hit, so both server counts stay at 2 and no new assignment is made. The stage does not show a prefix/KV cache hit.
- B contains four model token IDs. It joins with mask 1, bringing `assistant_turns` to 2. The suffix now has $3+2+1+4=10$ real tokens and $3+4=7$ model tokens.

### Template boundary

The implementation builds `self.system_prompt` with `apply_chat_template([{}], add_generation_prompt=False)`. It then applies the chat template to this iteration's gathered tool-response records with `add_generation_prompt=True` and slices at `len(self.system_prompt)`. The resulting `tool_response_ids` includes GEN as well as the tool IDs, and the append gives every entry raw response mask 0. The constructed `"SYS · "` and `SYS0/SYS1` stand for that fixed empty-message base. The tool-response message role is `tool`, and the space after `·` is part of the constructed prefix.

### Formula and symbols

$$\mathrm{tool\_response\_ids}=\mathrm{full\_ids}[\lvert\mathrm{system\_prompt\_ids}\rvert:]$$
$$\text{continue}\iff |\mathrm{mask}|+|T|+|G|<L$$
$$I_2=P+(A+T+G)=P+A+T+G$$
$$S_{\mathrm{final}}=A+T+G+B$$
$$N_{\mathrm{real}}=|A|+|T|+|G|+|B|$$

| Symbol | Meaning | Source |
|---|---|---|
| `full_ids` | Token IDs for the whole constructed template | `[SYS0, SYS1, T0, T1, G0]` |
| `system_prompt_ids` | Prefix IDs for the constructed system prompt | `[SYS0, SYS1]`, length 2 |
| $L$ | Configured `response_length`, defined on this step's stage | Constructed: 12 |
| $P$ | Initial prompt IDs, outside the response suffix and mask | Step 2 |
| $I_2$ | Second model input sent as `prompt_ids` | $P+(A+T+G)=P+A+T+G$ |
| $S_{\mathrm{final}}$ | Training response suffix after B returns | $A+T+G+B$ |
| $T$ | Tool-response content IDs after templating and token-ID prefix slicing | `[T0, T1]`, length 2 |
| $G$ | Assistant generation-prompt tail in the same appended block, with raw mask 0 | Constructed: `[G0]`, length 1 |
| $B$ | Second model-generated span | Constructed: 4 |
| $N_{\mathrm{real}}$ | Response tokens before worker padding | $3+2+1+4=10$ |

### The numbers on the stage

| Layer | Constructed input | Slice and result |
|---|---|---|
| Text | `full text = "SYS · 391 · GEN"`, `system prompt = "SYS · "` | The system prompt is a prefix of the full string; GEN is the assistant generation prompt |
| Token IDs | `full_ids = [SYS0, SYS1, T0, T1, G0]`, `system_prompt_ids = [SYS0, SYS1]` | `full_ids[2:] = [T0, T1, G0]`, three IDs including GEN |

The prefix length is 2 IDs. The implementation slices the existing token-ID array at that index; it does not subtract characters and tokenize the remainder again.

$$L=12,\qquad 3+2+1=6<L,\qquad N_{\mathrm{real}}=3+2+1+4=10$$

Continuation requires strict `<`. Equality with `response_length` also stops, without appending or partially truncating T and GEN. `user_turns` is the implementation counter incremented after a tool-response append; it does not rename the message role, which remains `tool`.

The second call reuses the LRU assignment map. Sticky routing permits prefix/KV cache reuse but does not demonstrate a prefix/KV cache hit or a permanent server assignment.

### Next

B has no tool call, so this request stops. The next step places that exit among the length, turn, exception and fit gates.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:76-121` and `agent_loop.py:69-78`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:766-782`.

## Step 5 · Stop at the first failed gate

**One sentence.** B contains no tool call, so this request stops with ten real response tokens; the other gates cover limits, tool exceptions and tool IDs that do not fit.

### On the stage

- The current path starts with $10<12$ and neither turn cap firing. Parsing B returns `tool_calls = []`, so the loop breaks with `user_turns = 1` and `assistant_turns = 2`.
- The gate map is ordered by the implementation. After appending a model span and mask 1, it checks response length, the assistant-turn cap and the user-turn cap. These three stops keep the model span already appended.
- The no-tool-call gate is the current request's exit. B remains, and the loop stops with ten real tokens.
- If any gathered tool result is an `Exception`, that iteration's tool-response IDs and GEN never append.
- If `used + tool + GEN ≥ response_length`, the encoded tool IDs and GEN never append. Equality stops; there is no partial block append.

### Formula and symbols

$$\text{tool continuation}\iff R\neq\emptyset\ \land\ \neg E\ \land\ (u+|T|+|G|<L)$$

| Symbol | Meaning | Source |
|---|---|---|
| $R$ | Parsed tool calls from the current model span | This request: empty after B |
| $E$ | Any gathered result is an exception | Alternative failure branch |
| $u$ | Current `len(response_mask)` | Constructed per branch |
| $G$ | Assistant generation-prompt tail counted in `len(tool_response_ids)` | Step 4: one constructed G0 ID |
| $L$ | Configured response budget | Constructed: 12 |

### The numbers on the stage

The source checks, in order, are:

1. `len(response_mask) >= response_length`
2. `max_assistant_turns` is truthy and reached
3. `max_user_turns` is truthy and reached
4. `not tool_calls`
5. any gathered item is an `Exception`
6. `len(response_mask) + len(tool_response_ids) >= response_length`

These are alternative `break` conditions, not six events in one trajectory and not returned `COMPLETED` or `TRUNCATED` labels. Tool IDs and GEN append only after the exception and fit checks pass. The pinned comment connects the strict fit rule to avoiding a final user turn for EOS-reward propagation through GAE; this chapter does not re-derive that GAE claim.

### Next

The loop has produced its output. The next step follows the worker's right padding, response attention and final `response_mask`.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:76-133`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:731-793`.

## Step 6 · Right-pad for a rectangular training batch

**One sentence.** The worker right-pads each response to twelve cells, then sends response attention toward model logits and the final response mask toward the training loss.

### On the stage

- `response_ids` starts with the ten real tokens from Step 5: three A IDs, two tool IDs, one GEN ID and four B IDs. Right padding adds two padding cells after B, so the row has twelve cells.
- `response_attention_mask` distinguishes real response cells from padding: the first ten entries are 1 and the last two are 0.
- The separately padded raw `response_mask` keeps 1 for model tokens and 0 for tool tokens and GEN. Its two new entries are written `p`, the tokenizer's pad ID.
- The final row applies `final mask = padded raw mask × response_attention_mask`. Model cells stay 1; tool and GEN cells stay 0; padding becomes 0 even if `p` is not 0.
- Blue marks model tokens, orange marks tool tokens and GEN, and dashed grey marks padding. The final counts are seven model cells, two tool cells, one GEN cell and two padding cells.
- The first consumer panel follows `response_attention_mask → attention_mask → model → logits`. The worker concatenates response attention with prompt attention, and the actor's model uses that combined mask when it computes logits. Logits are the model's scores for each candidate next token.
- The second consumer panel follows `final response_mask → training loss`. Mask 1 includes model tokens; mask 0 excludes tool, GEN and padding positions from the aggregated policy loss.
- The batch panel adds a new constructed r2 row with six real cells and six padding cells. R1 has $10+2=12$ cells and r2 has $6+6=12$, so the two rows form a $2\times12$ rectangle.
- The next-chapter panel starts a separate constructed request, r3. Tool call A is `add(2,3)` with a constructed 120 ms duration; tool call B is `multiply(4,5)` with a constructed 80 ms duration. Independent means neither call needs the other's result. The panel asks which waiting these two calls can share.

### Formula and symbols

$$m_i=r_i a_i$$
$$\operatorname{shape}(\mathrm{responses})=B\times L$$

| Symbol | Meaning | Source |
|---|---|---|
| $r_i$ | Padded raw response-mask entry at position $i$ | Model 1, tool 0, padding $p$ |
| $a_i$ | Response attention at the same position | Real response 1, padding 0 |
| $m_i$ | Final `response_mask` entry | Worker multiplication |
| $p$ | Tokenizer pad ID used when the raw mask is padded | Not assumed to equal 0 |
| $B$ | Number of request rows in the constructed batch | Two rows: r1 and the new r2 |
| $L$ | Configured response width | `response_length = 12` from Step 4 |

### The numbers on the stage

| Cell kind | Count | $r_i$ | $a_i$ | $m_i=r_i a_i$ |
|---|---:|---:|---:|---:|
| Model A and B | 7 | 1 | 1 | 1 |
| Tool T | 2 | 0 | 1 | 0 |
| GEN | 1 | 0 | 1 | 0 |
| Right padding | 2 | $p$ | 0 | 0 |

The response has $10+2=12$ positions. The final mask contains seven 1s and five 0s; the five 0s comprise two tool positions, one GEN position and two padding positions. GEN computes $0\times1=0$, so the model can attend to it while its loss is excluded. A zero final mask removes its position's per-token loss, while a one keeps the model token's loss.

For the batch shape, r1 contributes $10+2=12$ cells and the new r2 contributes $6+6=12$. Thus $B\times L=2\times12$. Equal widths let the worker stack the rows into one rectangular tensor.

### Source boundary

The token IDs, lengths and r2 row are constructed, not output from a real tokenizer or training run. The r3 calls and durations are also constructed; no tool ran and no latency was measured. This step motivates the rectangular batch shape only. Prompt left-padding, `input_ids`, `position_ids` and full multi-request assembly are **not expanded in this deep dive**; Chapter 23 covers that assembly.

### Next

ML Systems Ch. 22 Step 1 keeps the same constructed r3 pair, `add(2,3)` and `multiply(4,5)`, and answers which waiting the independent calls can share.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:323-385`, especially response padding at lines 342-365 and the returned batch at lines 371-385. The attention consumer is in `verl/workers/actor/dp_actor.py:237-263`; the response-mask loss path is in the same file at lines 352-434 and in `verl/trainer/ppo/core_algos.py:686-714,722-795`.
