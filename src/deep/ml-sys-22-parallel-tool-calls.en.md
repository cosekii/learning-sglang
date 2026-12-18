## Step 1 · Serial waiting against ideal overlap

**One sentence.** Two constructed calls take 120 ms and 80 ms, so running one after the other waits 200 ms while ideal overlap waits 120 ms.

### On the stage

- This is the same constructed r3 pair previewed in ML Systems Ch. 21 Step 6: call A is `add(2,3)` and call B is `multiply(4,5)`.
- Independent means neither call needs the other's result. A and B can make progress without waiting for each other.
- Call A takes 120 ms and call B takes 80 ms. Both durations are constructed teaching values.
- The SERIAL panel places B after A. Its total is $120+80=200$ ms.
- The IDEAL OVERLAP panel starts both at time zero. B finishes at 80 ms and A at 120 ms, so the pair finishes at $max(120,80)=120$ ms.
- Both panels use the same time origin and scale. In this constructed comparison, ideal overlap saves $200-120=80$ ms of waiting.

### Formula and symbols

$$T_{serial}=T_A+T_B,\qquad T_{overlap}=max(T_A,T_B)$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_A$ | Duration of call A | Constructed: 120 ms |
| $T_B$ | Duration of call B | Constructed: 80 ms |
| $T_{serial}$ | Finish time when B starts after A | Derived: 200 ms |
| $T_{overlap}$ | Finish time when each call lets the other run while it waits | Derived: 120 ms |

### The numbers on the stage

$$T_{serial}=120+80=200\ \mathrm{ms}$$
$$T_{overlap}=max(120,80)=120\ \mathrm{ms}$$
$$T_{saved}=200-120=80\ \mathrm{ms}$$

The 80 ms difference belongs only to this idealized example. Parsing, tokenization, scheduling and contention cost zero here. Real tools may block the event loop or contend for a resource, so this is not a promised speedup. No server ran for this comparison; it reports no server latency, throughput or successful-call result.

### Source boundary

The serial panel is a comparison constructed for this chapter, not a second implementation in verl. The pinned implementation starts the selected calls together; Step 3 explains that path and its ordering rules.

### Next

The next step follows the parser's output and checks the configured parallel-call limit. Step 3 starts the selected calls together.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:92-102`.

## Step 2 · Parse two calls and check the cap

**One sentence.** Two concrete Hermes `<tool_call>` strings become `FunctionCall` records A and B in text order, and both fit this example's `max_parallel_calls = 2` limit.

### On the stage

- The constructed M1 text contains `<tool_call>{"name":"add","arguments":{"a":2,"b":3}}</tool_call>`, followed by `<tool_call>{"name":"multiply","arguments":{"a":4,"b":5}}</tool_call>`. Hermes is the text format used here: each `<tool_call>` wraps one JSON call. JSON is text with named fields. The stage breaks each string after a comma only to fit the panel.
- The parsed list changes from `[]` to `[FunctionCall A]` and then `[FunctionCall A, FunctionCall B]`. A has `name = "add"` and `arguments = '{"a": 2, "b": 3}'`; B has `name = "multiply"` and `arguments = '{"a": 4, "b": 5}'`. A `FunctionCall` is the parser's record of one call, with its tool name and JSON arguments.
- The later token layouts reuse M1 as three symbolic cells, `M10`, `M11` and `M12`. They keep the response layout readable; they are not tokenizer output and do not claim that the long Hermes text encodes as only three tokens.
- `max_parallel_calls` limits how many parsed calls enter this iteration. This example configures 2, so the selected list is `[A,B]`. Selection does not sort by tool duration or completion time, and neither tool has executed yet.

### Formula and symbols

$$C=tool\_calls[:max\_parallel\_calls]=[FunctionCall\ A,FunctionCall\ B]$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Selected `FunctionCall` records for this iteration | Pinned list slice; constructed A and B |
| `max_parallel_calls` | Maximum selected calls in one iteration | Constructed configuration: 2 |
| A, B | Parsed records for the `add` and `multiply` strings | Constructed M1 text on this step |

### The numbers on the stage

$$|C|=|[FunctionCall\ A,FunctionCall\ B]|=2=max\_parallel\_calls$$

Both calls fit exactly. The parser and cap do not execute either tool. Execution starts in the next step.

### Scope · not drawn

The implementation slices `tool_calls[:max_parallel_calls]`. A third parsed call would be dropped rather than queued for a later iteration. This chapter draws only the two-call case that fits. Malformed-call handling and a real tokenization of M1 are not expanded.

### Next

The next step passes the selected calls to `asyncio.gather`. It follows their create, execute and release phases on the same constructed time scale.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:92-102` and `tool_parser.py:82-106`.

## Step 3 · Gather overlaps the independent waits

**One sentence.** `asyncio.gather` starts both calls together, so B releases at 80 ms and A releases at 120 ms in this constructed example.

### On the stage

- The inline pseudocode calls `await asyncio.gather(_call_tool(A), _call_tool(B))`. A coroutine is a piece of work that can pause while it waits. `asyncio.gather` receives two coroutines and lets one run while the other waits.
- The second line, `_call_tool: i = create() → execute(i) → finally: release(i) → R`, gives each call's lifecycle. The legend defines $i$ as an instance ID and $R$ as a tool response.
- Both $i_A$ and $i_B$ first read `created`, then `executing`. The two execution bars start at time zero and use Step 1's same time scale: 120 ms for A and 80 ms for B.
- B reaches `released in finally` and produces $R_B$ at 80 ms.
- The same $i_A$ then changes from `executing` to `released in finally` at 120 ms. The next phase reveals $R_A$ and `gather done`; the response appears only after that release.
- Release runs after both successful execution and a caught execution exception, provided that the tool and created instance ID exist.

### Formula and symbols

$$T_{gather}=max(T_A,T_B)=max(120,80)=120\ \mathrm{ms}$$

| Symbol | Meaning | Source |
|---|---|---|
| $i_A,i_B$ | Instance IDs returned by each tool's `create()` | Constructed IDs |
| $R_A,R_B$ | Successful tool responses | Constructed outputs |
| $T_{gather}$ | Time when both gathered calls have completed | Derived: 120 ms |

### The numbers on the stage

B completes $120-80=40$ ms before A. The pair still takes 120 ms because `gather` needs both results. The timeline assumes that each call lets the other run while it waits and that scheduling overhead is zero.

The default `BaseTool.create` returns a UUID and default `release` does nothing. Subclasses may manage real resources. This chapter does not claim that every tool allocates a resource or that `release` cannot fail.

### Scope · not drawn

`_call_tool` can shorten a response to `max_tool_response_length` before returning it. These constructed responses fit without truncation, so the stage does not draw that branch or invent a limit.

### Next

B's response exists first. The next step checks whether completion order or call order determines the token block.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:97-102,136-166` and `verl/tools/base_tool.py:46-58,86-92`.

## Step 4 · Completion order does not reorder the record

**One sentence.** Although B finishes first, `gather` returns `[R_A,R_B]`, and this fitting example appends one tool block and its GEN tail in that call order.

### On the stage

- The completion list is B at 80 ms, then A at 120 ms. `asyncio.gather` still returns `[R_A,R_B]` in call order, matching the selected `[A,B]` list.
- The concrete records are `R_A = { role: "tool", content: "5" }` and `R_B = { role: "tool", content: "20" }`. Their values come from Step 2's `add(2,3)` and `multiply(4,5)`.
- One `apply_chat_template([R_A,R_B], add_generation_prompt=True)` call encodes the ordered list together. The stage does not call the template once per response or append each response as it finishes.
- `add_generation_prompt=True` also adds an assistant generation-prompt tail, labelled GEN. G0 is its constructed symbolic ID. The complete appended block contains four tool IDs plus GEN.
- Template and base: Hermes. `self.system_prompt` comes from `apply_chat_template([{}])` before the tool responses. `[SYS0,SYS1]` is only its symbolic two-ID form; the tokenizer was not run.
- The symbolic `full` ID list is `[SYS0,SYS1,TA0,TA1,TB0,TB1,G0]`, and `system_prompt = [SYS0,SYS1]`. Therefore `full[len(system_prompt):] = [TA0,TA1,TB0,TB1,G0]`. This slices token IDs, not characters.
- The final token block shows `[TA0,TA1,TB0,TB1,G0]`, with two symbolic IDs per response and one GEN ID: $T_A=[TA0,TA1]$, $T_B=[TB0,TB1]$ and $G=[G0]$. All five entries receive raw response mask 0.
- The consumer line reads `raw response_mask → final response_mask → training loss`. On the phone, the raw response mask has its own line, followed by `final response_mask → training loss · tool + GEN = 0`. Step 6's worker multiplication produces the final mask.
- M1 is `[M10,M11,M12]`, three model cells. One tool block in call order is `[TA0,TA1] + [TB0,TB1]`, so $2+2=4$ tool IDs; GEN adds one more. `response_length = 12` is the configured response budget and the worker's final padding length. The fit check appends only when $3+(2+2+1)=8<12$ is strictly true; at 12 or above it does not append.
- One successfully appended gathered list of tool responses increments `user_turns` once, not once per tool call. Both response records keep `role = "tool"`. On the next model round, the implementation appends the model span and mask 1 first, then evaluates the `max_user_turns` gate before parsing more tools. The timing label says `next span appended → turn check`, using the already-defined model-span term. On the phone, this label sits above the loss line, and the Next question sits below it. Step 6 returns to this successful order.

### Formula and symbols

$$gather(A,B)=[R_A,R_B],\qquad M_{block}=[0,0,0,0,0]$$
$$\text{full}[\text{len}(system\_prompt):]=[\mathrm{TA0},\mathrm{TA1},\mathrm{TB0},\mathrm{TB1},\mathrm{G0}]$$

| Symbol | Meaning | Source |
|---|---|---|
| $R_A,R_B$ | Tool responses in call order | Pinned `gather` contract; contents 5 and 20 |
| `full` | Symbolic ID layout including the GEN tail | Constructed: seven IDs |
| `system_prompt` | Two-ID prefix from `apply_chat_template([{}])`, removed by token-ID slicing | Constructed: `[SYS0,SYS1]` |
| $T_A,T_B$ | Two symbolic token IDs per tool response | Constructed: $2+2=4$ IDs |
| $G$ | Assistant generation-prompt tail in the same appended block | Constructed: `[G0]`, one ID with raw mask 0 |
| $M_{block}$ | Loss mask for the tool IDs and GEN | Pinned append: five zeros |
| `user_turns` | Successfully appended gathered tool-response lists, one count per list; role remains `tool` | Pinned increment: $0+1=1$; next-round gate after the model-span append |

### The numbers on the stage

$$used+tool+GEN=3+(2+2+1)=8<12$$

The prefix has `len(system_prompt) = 2`, so `full[len(system_prompt):] = full[2:] = [TA0,TA1,TB0,TB1,G0]`. Every ID in this example is symbolic; no tokenizer ran.

The block fits, so all four tool IDs and GEN join `prompt_ids` and `response_ids` with mask 0. Equality would stop without appending this block; that alternative was shown in ML Systems Ch. 21 Step 4 and is not replayed here.

[Python's `asyncio.gather` contract](https://docs.python.org/3/library/asyncio-task.html#asyncio.gather) specifies input order. The code does not sort responses by their completion timestamps.

### Worked numbers behind the stage

Step 2's `add(2,3)` produces $2+3=5$, and `multiply(4,5)` produces $4\times5=20$. Those input values appear on Step 2, not this slide. Only the response contents 5 and 20 carry into this step.

### Next

The next step starts a separate failure example. One call raises an exception after its sibling succeeds.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:76-133`, especially the append at lines 99-121 and the next-round gates at lines 76-98; ML Systems Ch. 21 Steps 4 and 5 for the strict fit boundary and gate order. The response-mask loss path is in `verl/workers/actor/dp_actor.py:352-434` and `verl/trainer/ppo/core_algos.py:686-714,722-795`.

## Step 5 · One failed call discards the whole tool block

**One sentence.** In a separate failure example, both created instances reach `finally`, but A's returned exception prevents the gathered tool block from being appended.

### On the stage

- This is a new constructed example, not a later phase of Step 4's successful request. B again succeeds at 80 ms; A now fails at 120 ms.
- B's success reaches `finally: tool.release(i_B)` and produces $R_B$. A's caught exception still reaches `finally: tool.release(i_A)` because $i_A$ was created.
- An exception is a failure value returned instead of a response. `_call_tool(A)` returns $Exception_A$, so no successful $R_A$ exists. The call-ordered gathered list is `[Exception_A,R_B]`.
- The `any(isinstance(r, Exception))` check breaks the agent loop before `apply_chat_template`. No response from this block becomes token IDs. B's successful $R_B$ is not appended either.
- M1's three model IDs and their mask-1 entries remain. No second model generation happens in this failure example.

### Formula and symbols

$$\exists r\in[Exception_A,R_B]:Exception(r)\Rightarrow \operatorname{break\_before\_tokenization}$$

| Symbol | Meaning | Source |
|---|---|---|
| $Exception_A$ | Exception returned by `_call_tool(A)` | Constructed execute failure |
| $R_B$ | Successful sibling response | Constructed B output; not appended |
| M1 | Model span already appended before tool parsing | Step 2: 3 IDs with mask 1 |

### The numbers on the stage

Two instances are created and two releases are attempted in this example. One response succeeds and one call fails. The number of appended tool responses is zero, so the tool-token count added to M1 is also zero.

The figure covers exceptions caught inside `_call_tool`. A `release` failure can escape that function and is not expanded. With `gather`'s default `return_exceptions=False`, this figure also does not claim automatic cancellation of remaining tasks.

### Next

The next step returns to the successful path and reads the complete model-and-tool mask record.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:102-113,136-166`.

## Step 6 · Fill the response, then finish the mask record

**One sentence.** M2 fills all twelve real cells, so the length gate stops before tool parsing; no padding is needed, attention feeds model logits, and the final response mask feeds the training loss.

### On the stage

- The successful path resumes with Step 4's eight real tokens: three M1 model IDs, four tool IDs and one GEN ID. M2 then adds four model IDs with mask 1.
- The record now has $3+(2+2+1)+4=12$ real response tokens. The first ordered gate, `len(response_mask) >= response_length`, stops the loop before tool parsing. M2 has no tool call, but that later check is not evaluated.
- The worker computes $pad=\max(12-12,0)=0$. There is no padding cell or pad ID in this example.
- `response_attention_mask` is 1 for all twelve real cells. The final row applies $final\ mask=padded\ raw\ mask\times response\_attention\_mask$; the raw mask is already the configured width.
- The attention consumer reads `response_attention_mask → attention_mask → model → logits` on desktop, and `response_attention_mask → model → logits` on the phone. The worker combines response attention with prompt attention. Logits are the model's scores for each candidate next token.
- The seven model cells keep mask 1. The four tool cells and GEN have raw mask 0 but attention 1, so they remain model input while their loss is excluded.
- The loss consumer reads `final response_mask → training loss`. Mask 1 includes model tokens; mask 0 excludes tool and GEN positions from the aggregated policy loss.
- Blue marks model tokens and orange marks tool tokens and GEN. No grey padding swatch appears because this example has no padding object.

### Formula and symbols

$$N_{real}=|M1|+|T_A|+|T_B|+|G|+|M2|=3+2+2+1+4=12$$
$$N_{pad}=\max(L-N_{real},0)=\max(12-12,0)=0$$
$$m_i=r_i a_i$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{real}$ | Real response tokens after M2 | Constructed: 12 |
| $G$ | Assistant generation-prompt tail from Step 4 | Constructed: one G0 ID |
| $L$ | Configured response width | `response_length = 12` |
| $N_{pad}$ | Right-padding cells required after M2 | $\max(12-12,0)=0$ |
| $r_i$ | Raw response-mask entry at position $i$ | Model 1, tool and GEN 0 |
| $a_i$ | Response attention at the same position | All twelve real cells: 1 |
| $m_i$ | Final `response_mask` entry | Worker multiplication |

### The numbers on the stage

| Cell kind | Count | $r_i$ | $a_i$ | $m_i=r_i a_i$ |
|---|---:|---:|---:|---:|
| Model M1 and M2 | 7 | 1 | 1 | 1 |
| Tools A and B | 4 | 0 | 1 | 0 |
| GEN | 1 | 0 | 1 | 0 |
| Right padding | 0 | — | — | — |

The response has $12+0=12$ positions. Its final mask contains seven 1s and five 0s. The five 0s comprise four tool positions and one GEN position. Each computes $0\times1=0$: the model can attend to the cell, but its loss is excluded. No padding cell exists to evaluate.

### Source boundary

The token IDs and lengths are constructed, not output from a real tokenizer. ML Systems Ch. 21 Step 6 introduced the same worker padding and multiplication. Prompt left-padding, `input_ids`, `position_ids` and batching across requests are **not expanded in this deep dive**.

### Next

ML Systems Ch. 23 Step 1 starts two requests in the same worker and counts the padding cells their rectangular batch needs. Steps 2 and 3 answer where the prompt and response pads go; Steps 4 and 5 join the rows and derive their position IDs.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:76-133` and `agent_loop.py:323-385`; ML Systems Ch. 21 Step 6 for the same worker padding mechanism. The attention consumer is in `verl/workers/actor/dp_actor.py:237-263`; the response-mask loss path is in the same file at lines 352-434 and in `verl/trainer/ppo/core_algos.py:686-714,722-795`.
