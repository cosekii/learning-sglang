## 第 1 步 · 一个请求：模型 → 工具 → 模型

**一句话。** 请求 `r1` 形成 `A → T → B` 记录，`agent_name = tool_agent` 选中管理这份记录的 loop。

### 图上是什么

- 输入是一个构造请求：用户文本 `What is 390 + 1?` 和 `agent_name = tool_agent`。本章后续一直使用同一个 `r1`。
- 记录按执行顺序出现。A 是可读的模型调用 `add(390, 1)`；第 3 步把同一个 A 解码为包裹这次调用的 Hermes `<tool_call>` 文本。T 是工具结果 `391`，B 是模型回答 `390 + 1 = 391`。蓝色表示模型输出，橙色表示工具结果。
- `AgentLoopWorker` 查询 registry，也就是名字到 loop 的对照表。`tool_agent` 选中 `ToolAgentLoop`，由它管理 `r1` 的交互记录。
- 职责面板处理同一份记录。`ToolAgentLoop` 解析 A、调用工具、加入 T，并记录轮次和 response mask。`SGLangRollout` 通过 `prompt_ids → response_ids` 生成 A 和 B。
- 最后两条是不同输入的规则。没有 `agent_name` 字段时填入 `single_turn_agent`；名字未注册则触发 assert，不会悄悄套用默认值。

### 记录与符号

$$r1.\mathrm{record}=A\rightarrow T\rightarrow B$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| A | 第一段模型输出：请求调用工具 | 本例构造的可读调用 `add(390, 1)`，第 3 步解码为 Hermes 文本 |
| T | 两次模型调用之间加入的工具结果 | 本例构造：`391` |
| B | 第二段模型输出：给用户的回答 | 本例构造：`390 + 1 = 391` |
| `agent_name` | 请求提供的 registry 键 | 本例构造：`tool_agent` |

### 图上的记录

| 条目 | 生产者 | 内容 | 下一个消费者 |
|---|---|---|---|
| A | `SGLangRollout` | 可读的 `add(390, 1)`，在第 3 步由 Hermes 文本包裹 | 第 3 步由 `ToolAgentLoop` 解码并解析同一个 A |
| T | 构造的工具 | `391` | 第 4 步由 `ToolAgentLoop` 加入记录 |
| B | `SGLangRollout` | `390 + 1 = 391` | 第 5 步由 loop 检查是否还有工具调用 |

这份文字记录是教学构造例，不是实测 trajectory 或 tokenizer 的运行结果。后续步骤把三个可读条目换成构造的 token ID，但 A、T、B 的身份不变。

### 来源边界

职责拆分只描述 async AgentLoop 路径，不表示 `SGLangRollout` 里的旧多轮实现已经删除。AgentLoop 为每个样本创建一个 loop 实例；`AgentLoopWorker` 和 rollout worker 是不同对象。

### 接下来

选中的 `ToolAgentLoop` 需要 A 的 token ID。下一步跟着 `request_id` 和 `prompt_ids` 走过 token ID 的服务接口。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:184-200,237-321` 和 `tool_agent_loop.py:31-32,59-133`；固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:85-98,643-645`。

## 第 2 步 · 用 token ID 生成 A

**一句话。** 新 `request_id` 选择分配计数更小的 server，返回的 3 个模型 token 以 mask 1 加入记录。

### 图上是什么

- `P` 是初始 prompt 的 token ID。`ToolAgentLoop.run` 为这次运行只创建一次 `request_id = u`。
- S0 和 S1 的构造分配计数分别为 2 和 1，来自更早的新 ID。它们是累计的分配 ID 数，不是活跃请求数、GPU 压力或延迟。
- 第一次查不到这个 ID，因此 manager 按 $min(2,1)$ 选择 S1，把 S1 的计数加到 2，并记下 `u → S1`。同一个 u 再次查询时沿原映射回到 S1，两个分配 ID 计数都保持 2。
- 这组对照说明 sticky assignment 的用途：同一个 server 可以跨轮复用 prefix/KV state。台上没有展示 prefix/KV cache 命中，也不表示永久绑定。
- S1 把生成内部合成一个 token ID 接口：`AsyncSGLangServer → rollout worker → engine`。它接收 `prompt_ids`，返回模型 token ID，不决定工具调用。
- A 有三个符号 ID：A0、A1、A2。loop 把它们加入累积 ID，同时追加三个 mask 1。`assistant_turns` 变为 1。
- 最后一个面板写出 mask 的消费者：`response_mask` 送入训练 loss。mask 1 把模型 token 计入 loss，这个误差用来更新模型权重。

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
$$\text{same u again: }2\rightarrow2$$

A 对应追加的 response mask 是 $[1,1,1]$。实现中的映射使用 LRU cache；复用映射允许复用 prefix/KV state，但不证明缓存命中或永久绑定。

下游的 `compute_policy_loss` 把这个 `response_mask` 作为 loss mask。mask 0 排除工具、GEN（第 4 步定义）和补格位置；第 6 步先生成这些最终的 0，actor 再计算 loss。

### 接下来

A 里有一个工具调用。下一步创建并执行工具实例，在 `finally` 中释放，并展示异常分支。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:43-104` 和 `tool_agent_loop.py:59-78`；loss 消费者见 `verl/workers/actor/dp_actor.py:352-434` 和 `verl/trainer/ppo/core_algos.py:686-714,722-795`；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:316-392,719-738`。

## 第 3 步 · 解析 add(390, 1)，执行并释放

**一句话。** parser 把 A 的文本变成具体的计算器调用，构造工具返回 `"391"` 和两个符号 T ID，已创建的实例在 `finally` 中释放。

### 图上是什么

- A 已经以 mask 1 加入记录。构造的 parser 输入是解码文本 `<tool_call>{"name":"add","arguments":{"a":390,"b":1}}</tool_call>`。
- parser 生成 `FunctionCall(name="add", arguments='{"a": 390, "b": 1}')`。`name` 选择计算器，`arguments` 是 JSON 字符串，不是占位符或已经解析好的对象。
- 创建工具前，`tool_args = json.loads(arguments)` 把 JSON 字符串解析成参数对象。成功路径是 `i = tool.create()` → `tool.execute(i, tool_args)` → `finally: tool.release(i)` → `{ role: "tool", content: "391" }`。
- 状态标签跟随同一个成功实例 `i`，依次显示 `不存在 → 已创建 → 执行中 → 已释放`。编号行保证先解析 JSON，再创建；先执行，再释放；释放后由 `asyncio.gather` 收集本轮结果。
- 成功卡接着展示 `tool content → T0 T1`。这两个符号 ID 对应字符串 `"391"`，没有运行 tokenizer。第 4 步展开完整模板、GEN 和前缀切片。
- 只有 tool 和已创建的实例 ID 都存在时才释放。这不是整个 loop 结束时的统一清理。
- 虚线分支是另一种情况，不是成功请求里的又一个事件。若 `execute` 抛出异常，`finally` 仍释放已创建的 `i`；`_call_tool` 返回异常，`asyncio.gather` 收集本轮结果，随后 `break` 退出 model/tool loop。
- 异常分支不再编码或追加本轮 T ID，A 仍保留在记录里。

### 公式与符号

$$i:\mathrm{absent}\rightarrow\mathrm{created}\rightarrow\mathrm{executing}\rightarrow\mathrm{released}$$
$$\text{created}(i)\Rightarrow \text{finally: release}(i)$$
$$\exists r\in R:\operatorname{Exception}(r)\Rightarrow \text{追加工具 token 前停止}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i$ | `tool.create()` 返回的实例 | 本例构造的实例 |
| `tool_args` | 从 JSON 字符串解析出的参数对象 | `json.loads(tool_call.arguments)` |
| $R$ | 本轮工具调用汇总的结果 | 固定实现的 `asyncio.gather` |
| A | 已在记录里的模型片段 | 第 2 步：3 个 ID，mask 1 |
| T | 下一步展开完整模板前的工具内容 ID | 本例构造：`"391"` 对应 `[T0, T1]` |

### 代入图上的数

| 同一个构造 r1 的阶段 | 具体值 |
|---|---|
| A 的解码文本 | `<tool_call>{"name":"add","arguments":{"a":390,"b":1}}</tool_call>` |
| 解析出的 `FunctionCall` | `name="add"`、`arguments='{"a": 390, "b": 1}'` |
| 参数对象 | `tool_args = json.loads(arguments)` 得到 `{"a": 390, "b": 1}` |
| 成功实例 | `不存在 → 已创建 → 执行中 → 已释放` |
| 计算器结果 | $390+1=391$ |
| 返回记录 | `{ role: "tool", content: "391" }`，由 `asyncio.gather` 收集为本轮结果 |
| 符号 T ID | `[T0, T1]`，共 2 个 |

本例解析出 1 个调用，创建 1 个实例。并行调用时，只要有一个结果是 `Exception`，`break` 就退出 model/tool loop，本轮所有 T ID 都不追加，包括其他成功调用的 ID。

图上的 `finally` 覆盖创建后的成功路径和捕获异常路径。本章不声称 `release` 自身不会失败。格式错误的调用不在图中：固定源码的 TODO 写明，它们还没有追加回 prompt。

### 接下来

下一步使用这里的 T0、T1，展开模板和前缀切片，把 GEN 也算入追加块，检查严格容量条件，以 mask 0 加入整个块，再复用 S1 生成 B。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_parser.py:29-40,87-107` 和 `tool_agent_loop.py:92-121,136-166`；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:752-766,797-833`。

## 第 4 步 · 加入 T 和 GEN，再复用 S1 生成 B

**一句话。** 两个工具结果 token 和一个 GEN token 能放在 A 后，都以 mask 0 加入；随后同一个 request ID 复用 S1，生成 4 个 mask 1 的 B token。

### 图上是什么

- 文本层展示构造的完整模板字符串 `SYS · 391 · GEN` 和 system prompt `SYS · `。这里仍是第 3 步同一个 r1 的工具结果，只是放进了小型构造模板。GEN 是 `add_generation_prompt=True` 加入的 assistant 生成提示，G0 是它的构造符号 ID。
- token 层展示 `full_ids = [SYS0, SYS1, T0, T1, G0]` 和 `system_prompt_ids = [SYS0, SYS1]`，所以 `full_ids[len(system_prompt_ids):] = full_ids[2:] = [T0, T1, G0]`，这才是完整的 `tool_response_ids`。
- 这是 token ID 前缀切片，不是字符相减后再 encode。完整字符串和两组 ID 都是构造值，没有运行 tokenizer。
- 本步先定义 $L=\texttt{response\_length}=12$，严格的继续条件是 $3+2+1=6<L$。T 和 GEN 以三个 mask 0 加入 response 后缀，`user_turns` 变为 1。
- 图上分开两层：训练 response 后缀是 $A+T+GEN+B$，模型输入是 $P+\mathrm{suffix}$。初始 prompt P 不计入 response 预算或 mask。
- 蓝格和 mask 1 属于模型生成的 token；橙格和 mask 0 属于工具结果 token 和 GEN。
- 第二次生成用同一个 `u` 发送 `prompt_ids = P+A+T+GEN`。已有 `u → S1` 条目是分配映射命中，因此两个 server 的计数都保持 2，不发生新分配。台上没有展示 prefix/KV cache 命中。
- B 有 4 个模型 token ID，以 mask 1 加入，`assistant_turns` 变为 2。后缀现在有 $3+2+1+4=10$ 个真实 token，其中 $3+4=7$ 个来自模型。

### 模板边界

实现通过 `apply_chat_template([{}], add_generation_prompt=False)` 得到 `self.system_prompt`。随后对本轮工具结果记录调用 `apply_chat_template(..., add_generation_prompt=True)`，再在 `len(self.system_prompt)` 处切片。得到的 `tool_response_ids` 同时包含 GEN 和工具 ID，追加的每一项都标原始 response mask 0。构造的 `"SYS · "` 和 `SYS0/SYS1` 代表这个固定的空消息 base。工具结果的消息角色是 `tool`，`·` 后面的空格也是构造前缀的一部分。

### 公式与符号

$$\mathrm{tool\_response\_ids}=\mathrm{full\_ids}[\lvert\mathrm{system\_prompt\_ids}\rvert:]$$
$$\text{继续}\iff |\mathrm{mask}|+|T|+|G|<L$$
$$I_2=P+(A+T+G)=P+A+T+G$$
$$S_{\mathrm{final}}=A+T+G+B$$
$$N_{\mathrm{real}}=|A|+|T|+|G|+|B|$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| `full_ids` | 完整构造模板对应的 token ID | `[SYS0, SYS1, T0, T1, G0]` |
| `system_prompt_ids` | 构造 system prompt 的前缀 ID | `[SYS0, SYS1]`，长度为 2 |
| $L$ | 配置的 `response_length`，本步台上先定义 | 本例构造：12 |
| $P$ | 初始 prompt ID，不在 response 后缀和 mask 里 | 第 2 步 |
| $I_2$ | 第二次作为 `prompt_ids` 发送的模型输入 | $P+(A+T+G)=P+A+T+G$ |
| $S_{\mathrm{final}}$ | B 返回后的训练 response 后缀 | $A+T+G+B$ |
| $T$ | 模板化并做 token ID 前缀切片后的工具结果内容 ID | `[T0, T1]`，长度为 2 |
| $G$ | 同一追加块里的 assistant 生成提示，原始 mask 为 0 | 本例构造：`[G0]`，长度为 1 |
| $B$ | 第二段模型生成结果 | 本例构造：4 |
| $N_{\mathrm{real}}$ | worker 补零前的 response token 数 | $3+2+1+4=10$ |

### 代入图上的数

| 层 | 构造输入 | 切片与结果 |
|---|---|---|
| 文本 | `full text = "SYS · 391 · GEN"`，`system prompt = "SYS · "` | system prompt 是完整字符串的前缀，GEN 是 assistant 生成提示 |
| token ID | `full_ids = [SYS0, SYS1, T0, T1, G0]`，`system_prompt_ids = [SYS0, SYS1]` | `full_ids[2:] = [T0, T1, G0]`，共 3 个，含 GEN |

前缀长度是 2 个 token ID。实现在这个下标处切开已有的 token ID 数组，不会先做字符减法，再把剩余文本 tokenize 一次。

$$L=12,\qquad 3+2+1=6<L,\qquad N_{\mathrm{real}}=3+2+1+4=10$$

继续条件必须是严格 `<`。与 `response_length` 相等也会停止，不会追加或部分截断 T 和 GEN。`user_turns` 是追加工具结果后递增的实现计数，不会改变消息里的 `tool` 角色。

第二次调用复用 LRU 分配映射。粘性路由允许复用 prefix/KV cache，但不证明 prefix/KV cache 命中，也不证明永久绑定 server。

### 接下来

B 没有工具调用，因此这个请求停止。下一步把这个出口与长度、轮次、异常和容量出口放在一起比较。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:76-121` 和 `agent_loop.py:69-78`；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:766-782`。

## 第 5 步 · 在第一个满足的出口停止

**一句话。** B 没有工具调用，因此本请求留下 10 个真实 response token；其他出口处理长度、轮次、工具异常和放不下的工具 ID。

### 图上是什么

- 本请求有 $10<12$，两个轮次上限也都没有触发。解析 B 得到 `tool_calls = []`，循环在 `user_turns = 1`、`assistant_turns = 2` 时停止。
- 出口图按实现顺序排列。模型片段和 mask 1 追加后，依次检查 response 长度、assistant 轮次上限和 user 轮次上限。前三种停止都保留已经追加的模型片段。
- 没有工具调用是本请求的出口。B 保留，循环留下 10 个真实 token。
- 如果汇总的工具结果中有 `Exception`，本轮工具结果 ID 和 GEN 不会追加。
- 如果 `已用 + 工具 + GEN ≥ response_length`，编码后的工具 ID 和 GEN 不会追加。相等也会停止，不会追加这个块的一部分。

### 公式与符号

$$\text{工具继续}\iff R\neq\emptyset\ \land\ \neg E\ \land\ (u+|T|+|G|<L)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 当前模型片段解析出的工具调用 | 本请求在 B 后为空 |
| $E$ | 汇总结果中存在异常 | 另一种失败分支 |
| $u$ | 当前 `len(response_mask)` | 各分支的构造值 |
| $G$ | 计入 `len(tool_response_ids)` 的 assistant 生成提示 | 第 4 步：1 个构造 G0 ID |
| $L$ | 配置的 response 容量 | 本例构造：12 |

### 代入图上的数

实现按顺序检查：

1. `len(response_mask) >= response_length`
2. `max_assistant_turns` 为真且达到上限
3. `max_user_turns` 为真且达到上限
4. `not tool_calls`
5. 汇总结果中有 `Exception`
6. `len(response_mask) + len(tool_response_ids) >= response_length`

这些是不同情况下的 `break`，不是一个 trajectory 连续发生六件事，也不是返回 `COMPLETED` 或 `TRUNCATED` 标签。只有异常和容量检查都通过后才追加工具 ID 和 GEN。固定注释把严格容量条件与避免最后一个 user turn 联系起来，以便 EOS reward 通过 GAE 传播；本章不重新推导这条 GAE 结论。

### 接下来

loop 已经产生输出。下一步跟随 worker 的右侧补零、response attention 和最终 `response_mask`。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:76-133`；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/code-walk-through/readme-6.md:731-793`。

## 第 6 步 · 右侧补格，组成矩形训练 batch

**一句话。** worker 把每个 response 向右补到 12 格，再把 response attention 送往模型 logits，把最终 response mask 送往训练 loss。

### 图上是什么

- `response_ids` 从第 5 步的 10 个真实 token 开始：3 个 A ID、2 个工具 ID、1 个 GEN ID 和 4 个 B ID。右侧补格在 B 后再补 2 格，整行变成 12 格。
- `response_attention_mask` 区分真实 response 和补格：前 10 个位置是 1，最后 2 个位置是 0。
- 单独补齐的原始 `response_mask` 给模型 token 标 1，给工具 token 和 GEN 标 0。新补的 2 格写成 `p`，也就是 tokenizer 的填充 ID。
- 最后一行计算 `最终 mask = 补好的原始 mask × response_attention_mask`。模型格保持 1，工具格和 GEN 保持 0；即使 `p` 不是 0，补格也会变成 0。
- 蓝色表示模型 token，橙色表示工具 token 和 GEN，灰色虚线表示补格。最终有 7 个模型格、2 个工具格、1 个 GEN 格和 2 个补格。
- 第一条消费路径是 `response_attention_mask → attention_mask → 模型 → logits`。worker 把 response attention 和 prompt attention 拼起来，actor 的模型用合并后的 mask 计算 logits。logits 是模型给每个候选 token 的分数。
- 第二条消费路径是 `最终 response_mask → 训练 loss`。mask 1 计入模型 token；mask 0 让工具、GEN 和补格位置不参与汇总 policy loss。
- 合批面板新增一个构造的 r2 行，有 6 个真实格和 6 个补格。r1 是 $10+2=12$ 格，r2 是 $6+6=12$ 格，两行组成 $2\times12$ 的矩形。
- 下一章预览另起构造请求 r3。工具调用 A 是 `add(2,3)`，构造时长 120 ms；工具调用 B 是 `multiply(4,5)`，构造时长 80 ms。独立是指两个调用都不需要对方的结果。面板问它们能共享哪段等待。

### 公式与符号

$$m_i=r_i a_i$$
$$\operatorname{shape}(\mathrm{responses})=B\times L$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $r_i$ | 位置 $i$ 上补好的原始 response-mask 值 | 模型 1、工具 0、补格 $p$ |
| $a_i$ | 同一位置的 response attention | 真实 response 为 1，补格为 0 |
| $m_i$ | 最终的 `response_mask` 值 | worker 做乘法 |
| $p$ | 原始 mask 补格时使用的 tokenizer 填充 ID | 不假设它等于 0 |
| $B$ | 构造 batch 的请求行数 | 两行：r1 和新的 r2 |
| $L$ | 配置的 response 宽度 | 第 4 步的 `response_length = 12` |

### 代入图上的数

| 格子类型 | 数量 | $r_i$ | $a_i$ | $m_i=r_i a_i$ |
|---|---:|---:|---:|---:|
| 模型 A 和 B | 7 | 1 | 1 | 1 |
| 工具 T | 2 | 0 | 1 | 0 |
| GEN | 1 | 0 | 1 | 0 |
| 右侧补格 | 2 | $p$ | 0 | 0 |

response 共有 $10+2=12$ 个位置。最终 mask 有 7 个 1 和 5 个 0；5 个 0 分别是 2 个工具位置、1 个 GEN 位置和 2 个补格。GEN 计算 $0\times1=0$，模型可以关注它，但它不参与 loss。最终 mask 为 0 时，这个位置的逐 token loss 也归零；为 1 时，保留模型 token 的 loss。

batch 形状方面，r1 有 $10+2=12$ 格，新的 r2 有 $6+6=12$ 格，所以 $B\times L=2\times12$。相同的宽度让 worker 能把这些行堆叠成一个矩形 tensor。

### 来源边界

token ID、长度和 r2 行都是构造值，不是实际 tokenizer 或训练运行的输出。r3 的调用和时长也是构造值；未运行工具，也未测量延迟。本步只说明矩形 batch 的动机。prompt 左侧补格、`input_ids`、`position_ids` 和完整的多请求拼接 **不在本深入讲解展开**；第 23 章讲完整拼接。

### 接下来

ML Systems 第 22 章第 1 步沿用同一个构造请求 r3 的 `add(2,3)` 和 `multiply(4,5)`，回答这两个独立调用能共享哪段等待。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/agent_loop.py:323-385`，重点是 342–365 行的 response 补格和 371–385 行的返回批次。attention 消费者见 `verl/workers/actor/dp_actor.py:237-263`；response-mask 的 loss 路径见同文件 352–434 行和 `verl/trainer/ppo/core_algos.py:686-714,722-795`。
