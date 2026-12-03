## Step 1 · Serial waiting against ideal overlap

**One sentence.** Two constructed calls take 120 ms and 80 ms, so running one after the other waits 200 ms while ideal overlap waits 120 ms.

### On the stage

- Call A takes 120 ms and call B takes 80 ms. Both durations are constructed teaching values.
- The SERIAL panel places B after A. Its total is $120+80=200$ ms.
- The IDEAL OVERLAP panel starts both at time zero. B finishes at 80 ms and A at 120 ms, so the pair finishes at $max(120,80)=120$ ms.
- Both panels use the same time origin and scale. The comparison leaves $200-120=80$ ms between the two constructed finishes.

### Formula and symbols

$$T_{serial}=T_A+T_B,\qquad T_{overlap}=max(T_A,T_B)$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_A$ | Duration of call A | Constructed: 120 ms |
| $T_B$ | Duration of call B | Constructed: 80 ms |
| $T_{serial}$ | Finish time when B starts after A | Derived: 200 ms |
| $T_{overlap}$ | Finish time when both start together and yield | Derived: 120 ms |

### The numbers on the stage

$$T_{serial}=120+80=200\ \mathrm{ms}$$
$$T_{overlap}=max(120,80)=120\ \mathrm{ms}$$
$$T_{saved}=200-120=80\ \mathrm{ms}$$

The 80 ms difference belongs only to this idealized example. Parsing, tokenization, scheduling and contention cost zero here. Real tools may block the event loop or contend for a resource, so this is not a promised speedup.

### Source boundary

The serial panel is a comparison constructed for this chapter, not a second implementation in verl. The pinned implementation creates coroutine objects and passes them to `asyncio.gather`; later steps show that path and its ordering rules.

### Next

The next step follows the parser's output into `asyncio.gather` and checks the configured parallel-call limit.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:92-102`.

## Step 2 · Parse two calls and check the cap

**One sentence.** The parser produces A and B in model output order, and both fit this example's `max_parallel_calls = 2` limit.

### On the stage

- Model span M1 contains two tool-call objects. The Hermes parser reads valid calls in textual order and returns the list `[A,B]`.
- `max_parallel_calls` limits how many parsed calls enter this iteration. This example configures 2.
- The selected list stays `[A,B]`; selection does not sort by tool duration or completion time.
- The loop creates one `_call_tool` coroutine per selected call and passes both coroutine objects to `asyncio.gather`.

### Formula and symbols

$$C=tool\_calls[:max\_parallel\_calls]=[A,B]$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Selected calls for this gathered iteration | Pinned list slice; constructed A and B |
| `max_parallel_calls` | Maximum selected calls in one iteration | Constructed configuration: 2 |
| A, B | Parsed tool calls in model output order | Constructed M1 |

### The numbers on the stage

$$|[A,B]|=2=max\_parallel\_calls$$

Both calls fit exactly. The parser and cap do not execute either tool. Creating a coroutine object also does not by itself prove that the tool has finished or produced a response.

### Scope · not drawn

The implementation slices `tool_calls[:max_parallel_calls]`. A third parsed call would be dropped rather than queued for a later gather. This chapter draws only the two-call case that fits. Malformed-call handling is not expanded.

### Next

The two coroutine objects now enter `asyncio.gather`. The next step follows their create, execute and release phases on the same constructed time scale.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:92-102` and `tool_parser.py:82-106`.

## Step 3 · Gather overlaps the independent waits

**One sentence.** `asyncio.gather` schedules both coroutines, so B releases at 80 ms and A releases at 120 ms in this constructed example.

### On the stage

- `asyncio.gather` schedules `_call_tool(A)` and `_call_tool(B)` as tasks. Both enter `tool.create()` and receive constructed instance IDs $i_A$ and $i_B$.
- The two execution bars start at time zero. Their lengths use Step 1's same time scale: 120 ms for A and 80 ms for B.
- B reaches `finally: tool.release(i_B)` first and produces $R_B$ at 80 ms.
- A reaches `finally: tool.release(i_A)` at 120 ms and produces $R_A$. Only then does the gathered pair finish.
- Release runs after both successful execution and a caught execution exception, provided that the tool and created instance ID exist.

### Formula and symbols

$$T_{gather}=max(T_A,T_B)=max(120,80)=120\ \mathrm{ms}$$

| Symbol | Meaning | Source |
|---|---|---|
| $i_A,i_B$ | Instances returned by each tool's `create()` | Constructed IDs |
| $R_A,R_B$ | Successful tool responses | Constructed outputs |
| $T_{gather}$ | Time when both gathered calls have completed | Derived: 120 ms |

### The numbers on the stage

B completes $120-80=40$ ms before A. The pair still takes 120 ms because `gather` needs both results. The timeline assumes that each task yields while it waits and that scheduling overhead is zero.

The default `BaseTool.create` returns a UUID and default `release` does nothing. Subclasses may manage real resources. This chapter does not claim that every tool allocates a resource or that `release` cannot fail.

### Next

B's response exists first. The next step checks whether completion order or invocation order determines the token block.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:97-102,136-166` and `verl/tools/base_tool.py:46-58,86-92`.

## Step 4 · Completion order does not reorder the record

**One sentence.** Although B finishes first, `gather` returns `[R_A,R_B]`, and this fitting example appends one tool block in that invocation order.

### On the stage

- The completion list is B at 80 ms, then A at 120 ms.
- `asyncio.gather` instead returns results in input-awaitable order: `[R_A,R_B]`. This is the same order as the selected `[A,B]` list.
- The loop passes that ordered response list to `apply_chat_template`. It does not append each response as it finishes.
- The constructed token block is `[T_A,T_B]`, with two symbolic IDs per response. All four tool IDs receive response mask 0.
- M1 already used three response positions. The tool block adds four, and $3+4=7<response\_length=12$, so the strict fit check passes.
- The whole gathered tool block increments `user_turns` once, not once per tool call.

### Formula and symbols

$$gather(A,B)=[R_A,R_B],\qquad M_{tools}=[0,0,0,0]$$

| Symbol | Meaning | Source |
|---|---|---|
| $R_A,R_B$ | Tool responses in invocation order | Pinned `gather` contract |
| $T_A,T_B$ | Two symbolic token IDs per tool response | Constructed: $2+2=4$ IDs |
| $M_{tools}$ | Loss mask for the tool block | Pinned append: four zeros |
| `user_turns` | Count of gathered tool-message blocks | Pinned increment: $0+1=1$ |

### The numbers on the stage

$$used+tool=3+(2+2)=7<12$$

The block fits, so all four tool IDs join `prompt_ids` and `response_ids` with mask 0. Equality would stop without appending this block; that alternative was shown in ML Systems Ch. 21 Step 4 and is not replayed here.

[Python's `asyncio.gather` contract](https://docs.python.org/3/library/asyncio-task.html#asyncio.gather) specifies input order. The code does not sort responses by their completion timestamps.

### Next

The next step starts a separate failure example. One call raises an exception after its sibling succeeds.

Sources: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/tool_agent_loop.py:99-121`; ML Systems Ch. 21 Step 4 for the strict fit boundary.

## Step 5 · One exception discards the whole tool block

**One sentence.** In a separate failure example, both created instances reach `finally`, but A's returned exception prevents both tool responses from being tokenized.

### On the stage

- This is a new constructed example, not a later phase of Step 4's successful request. B again succeeds at 80 ms; A now raises at 120 ms.
- B's success reaches `finally: tool.release(i_B)` and produces $R_B$. A's caught exception still reaches `finally: tool.release(i_A)` because $i_A$ was created.
- `_call_tool(A)` returns the exception as a value. The invocation-ordered gathered list is `[Exception_A,R_B]`.
- The `any(isinstance(r, Exception))` check breaks the agent loop before `apply_chat_template`. Neither $R_A$ nor the successful sibling $R_B$ becomes token IDs.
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
