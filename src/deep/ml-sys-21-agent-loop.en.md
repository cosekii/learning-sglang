## Step 1 · Select the interaction owner

**One sentence.** This request needs two model calls around one tool call, and `agent_name = tool_agent` selects the loop that owns that interaction state.

### On the stage

- Request `r1` has three constructed spans: model call A, tool call T and model call B. The count is $2+1=3$ spans.
- `AgentLoopWorker` reads the registry, a name-to-loop lookup. `tool_agent` selects `ToolAgentLoop`.
- The BEFORE panel puts token generation and tool-call state inside `SGLangRollout`. The WITH AGENTLOOP panel gives tool state to `ToolAgentLoop` and leaves `SGLangRollout` with `prompt_ids → response_ids` on this path.
- Interaction state includes the parser, tool calls, turn counters and the response mask. It tells the loop when to call the model or a tool.
- The two final rules are alternatives. A missing `agent_name` field becomes `single_turn_agent`; an unregistered name fails an assert instead of silently using that default.

### Formula and symbols

$$N_{\mathrm{spans}}=N_{\mathrm{model\ calls}}+N_{\mathrm{tool\ calls}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{\mathrm{model\ calls}}$ | Model generations in this constructed request | 2, A and B |
| $N_{\mathrm{tool\ calls}}$ | Tool executions between them | Constructed: 1 |
| `agent_name` | Registry key supplied by the request | Constructed: `tool_agent` |

### The numbers on the stage

$$N_{\mathrm{spans}}=2+1=3$$

The three spans are a teaching example, not a measured trajectory or a tokenizer run.

### Source boundary

The ownership comparison describes the async AgentLoop path. It does not claim that the older multi-turn implementation inside `SGLangRollout` was deleted. AgentLoop creates one loop instance per sample; `AgentLoopWorker` and the rollout worker are different objects.

### Next

The selected `ToolAgentLoop` needs its first model generation. The next step follows `request_id` and `prompt_ids` through the token-ID serving interface.

Source: `volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a`, `verl/experimental/agent_loop/agent_loop.py:184-200,237-321` and `tool_agent_loop.py:31-32`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:85-98,643-645`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`.
