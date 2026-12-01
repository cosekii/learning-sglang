## 第 1 步 · 选中交互状态的管理者

**一句话。** 这个请求要在工具调用前后各生成一次，`agent_name = tool_agent` 选中管理这段交互状态的 loop。

### 图上是什么

- 请求 `r1` 有三段构造交互：模型调用 A、工具调用 T、模型调用 B，共 $2+1=3$ 段。
- `AgentLoopWorker` 查询 registry，也就是名字到 loop 的对照表。`tool_agent` 选中 `ToolAgentLoop`。
- 「之前」面板把 token 生成和工具调用状态都放在 `SGLangRollout` 里。「使用 AgentLoop」面板把工具状态交给 `ToolAgentLoop`，这条路径上的 `SGLangRollout` 只保留 `prompt_ids → response_ids`。
- 交互状态包括解析器、工具调用、轮次计数和 response mask。它决定什么时候调用模型，什么时候调用工具。
- 最后两条是不同输入的规则。没有 `agent_name` 字段时填入 `single_turn_agent`；名字未注册则触发 assert，不会悄悄套用默认值。

### 公式与符号

$$N_{\mathrm{spans}}=N_{\mathrm{model\ calls}}+N_{\mathrm{tool\ calls}}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{\mathrm{model\ calls}}$ | 这个构造请求的模型生成次数 | 2 次，A 和 B |
| $N_{\mathrm{tool\ calls}}$ | 两次生成之间的工具执行次数 | 本例构造：1 |
| `agent_name` | 请求提供的 registry 键 | 本例构造：`tool_agent` |

### 代入图上的数

$$N_{\mathrm{spans}}=2+1=3$$

这三段是教学构造例，不是真实 trajectory 或 tokenizer 的运行结果。

### 来源边界

职责对照只描述 async AgentLoop 路径，不表示 `SGLangRollout` 里的旧多轮实现已经删除。AgentLoop 为每个样本创建一个 loop 实例；`AgentLoopWorker` 和 rollout worker 是不同对象。

### 接下来

选中的 `ToolAgentLoop` 需要第一次模型生成。下一步跟着 `request_id` 和 `prompt_ids` 走过 token ID 的服务接口。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:184-200,237-321` 和 `tool_agent_loop.py:31-32`；固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:85-98,643-645`。

## 第 2 步 · 用 token ID 生成 A

**一句话。** 新 `request_id` 选择分配计数更小的 server，返回的 3 个模型 token 以 mask 1 加入记录。

### 图上是什么

- `P` 是初始 prompt 的 token ID。`ToolAgentLoop.run` 为这次运行只创建一次 `request_id = u`。
- S0 和 S1 的构造分配计数分别为 2 和 1，来自更早的新 ID。它们不是活跃请求数、GPU 压力或延迟。
- 第一次查不到这个 ID，因此 manager 按 $min(2,1)$ 选择 S1，把 S1 的计数加到 2，并记下 `u → S1`。
- S1 把生成内部合成一个 token ID 接口：`AsyncSGLangServer → rollout worker → engine`。它接收 `prompt_ids`，返回模型 token ID，不决定工具调用。
- A 有三个符号 ID：A0、A1、A2。loop 把它们加入累积 ID，同时追加三个 mask 1。`assistant_turns` 变为 1。

### 公式与符号

$$s^*=\arg\min_s c_s,\qquad c'_{s^*}=c_{s^*}+1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $c_s$ | server $s$ 的分配计数 | 本例构造：$c_0=2$、$c_1=1$ |
| $s^*$ | 新 ID 选中的 server | 计数最小：S1 |
| $c'_{s^*}$ | 保存新分配后的计数 | $1+1=2$ |
| A | 第一段模型生成结果 | 本例构造：3 个 token ID |

### 代入图上的数

$$min(2,1)=1\Rightarrow S1,\qquad 1+1=2$$

A 对应追加的 response mask 是 $[1,1,1]$。实现中的映射使用 LRU cache；本例不声称永久绑定，也不声称测到了 prefix cache 命中。

### 接下来

A 里有一个工具调用。下一步创建并执行工具实例，在 `finally` 中释放，并展示异常分支。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:43-104` 和 `tool_agent_loop.py:59-78`；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:316-392,719-738`。
