## 第 1 步 · 串行等待与理想并行

**一句话。** 两个构造调用分别耗时 120 ms 和 80 ms，一个接一个要等 200 ms，理想并行只等 120 ms。

### 图上是什么

- 本步沿用 ML Systems 第 21 章第 6 步预告的同一个构造请求 r3：调用 A 是 `add(2,3)`，调用 B 是 `multiply(4,5)`。
- 独立是指两个调用都不需要对方的结果。A 和 B 不必等对方，各自都能继续运行。
- 调用 A 耗时 120 ms，调用 B 耗时 80 ms。两个时长都是构造的教学值。
- SERIAL 面板把 B 排在 A 后，总等待是 $120+80=200$ ms。
- IDEAL OVERLAP 面板让两者同时开始。B 在 80 ms 完成，A 在 120 ms 完成，所以整组在 $max(120,80)=120$ ms 完成。
- 两个面板使用相同的时间起点和刻度。在这个构造对照里，理想并行比串行少等 $200-120=80$ ms。

### 公式与符号

$$T_{serial}=T_A+T_B,\qquad T_{overlap}=max(T_A,T_B)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $T_A$ | 调用 A 的时长 | 本例构造：120 ms |
| $T_B$ | 调用 B 的时长 | 本例构造：80 ms |
| $T_{serial}$ | B 等 A 完成后才开始的完成时刻 | 推导：200 ms |
| $T_{overlap}$ | 一个调用等待时让另一个继续运行时的完成时刻 | 推导：120 ms |

### 代入图上的数

$$T_{serial}=120+80=200\ \mathrm{ms}$$
$$T_{overlap}=max(120,80)=120\ \mathrm{ms}$$
$$T_{saved}=200-120=80\ \mathrm{ms}$$

80 ms 的差只属于这个理想化例子。这里把解析、编码、调度和资源争用成本都记为 0。真实工具可能阻塞事件循环或争用资源，所以这不是加速承诺。本对照没有运行 server，不报告 server 延迟、吞吐或成功调用结果。

### 来源边界

串行面板是本章构造的对照，不是 verl 里的另一套实现。固定实现让选中的调用一起开始；第 3 步解释这条路径和结果顺序。

### 接下来

下一步跟着解析结果检查并行调用数上限。第 3 步再让选中的调用一起开始。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:92-102`。

## 第 2 步 · 解析两个调用并检查上限

**一句话。** 两段具体的 Hermes `<tool_call>` 文本按顺序变成 `FunctionCall` 记录 A 和 B，两者都在本例 `max_parallel_calls = 2` 的上限内。

### 图上是什么

- 构造的 M1 文本先包含 `<tool_call>{"name":"add","arguments":{"a":2,"b":3}}</tool_call>`，再包含 `<tool_call>{"name":"multiply","arguments":{"a":4,"b":5}}</tool_call>`。Hermes 是这里使用的文本格式，每个 `<tool_call>` 包住一个 JSON 调用。JSON 是带命名字段的文本。舞台只在逗号后换行，让字符串放进面板。
- 解析列表从 `[]` 变成 `[FunctionCall A]`，再变成 `[FunctionCall A, FunctionCall B]`。A 的 `name = "add"`、`arguments = '{"a": 2, "b": 3}'`；B 的 `name = "multiply"`、`arguments = '{"a": 4, "b": 5}'`。`FunctionCall` 是解析器为一次调用生成的记录，里面有工具名和 JSON 参数。
- 后续 token 图把 M1 复用为 `M10`、`M11`、`M12` 三个符号格，让 response 排列保持可读。它们不是 tokenizer 输出，也不表示这段 Hermes 长文本只编码成 3 个 token。
- `max_parallel_calls` 限制本轮选取多少个解析结果。本例配置为 2，所以选中 `[A,B]`。选择过程不按工具时长或完成先后排序，两个工具也都还没有执行。

### 公式与符号

$$C=tool\_calls[:max\_parallel\_calls]=[FunctionCall\ A,FunctionCall\ B]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | 本轮选中的 `FunctionCall` 记录 | 固定列表切片；构造 A 和 B |
| `max_parallel_calls` | 一轮最多选取的调用数 | 构造配置：2 |
| A、B | `add` 和 `multiply` 两段文本的解析记录 | 本步构造的 M1 文本 |

### 代入图上的数

$$|C|=|[FunctionCall\ A,FunctionCall\ B]|=2=max\_parallel\_calls$$

两个调用恰好都在上限内。解析和数量检查都不执行工具。下一步才开始执行。

### 范围 · 未画出

实现使用 `tool_calls[:max_parallel_calls]` 切片。若有第三个解析结果，它会被丢弃，不会排进之后的迭代。本章只画两个都在上限内的调用，不展开格式错误的调用，也不真正运行 M1 的 tokenizer。

### 接下来

下一步把选中的调用交给 `asyncio.gather`，用同一把构造时间尺跟随它们的创建、执行和释放。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:92-102` 和 `tool_parser.py:82-106`。

## 第 3 步 · gather 让独立等待重叠

**一句话。** `asyncio.gather` 让两个调用一起开始，所以本例 B 在 80 ms 释放，A 在 120 ms 释放。

### 图上是什么

- 行内伪代码是 `await asyncio.gather(_call_tool(A), _call_tool(B))`。coroutine 是一段等待时可以暂停的工作。`asyncio.gather` 收到两个 coroutine 后，一个暂停等待时，另一个可以继续运行。
- 第二行 `_call_tool: i = create() → execute(i) → finally: release(i) → R` 给出每次调用的生命周期。图例把 $i$ 定义为实例 ID，把 $R$ 定义为工具响应。
- $i_A$ 和 $i_B$ 都先显示 `created`，再显示 `executing`。两条执行柱都从零时刻开始，沿用第 1 步的时间刻度：A 为 120 ms，B 为 80 ms。
- B 先显示 `released in finally`，在 80 ms 产生 $R_B$。
- 同一个 $i_A$ 随后在 120 ms 从 `executing` 变为 `released in finally`。下一相才出现 $R_A$ 和 `gather done`，响应在释放之后产生。
- 只要 tool 和已创建的实例 ID 都存在，无论执行成功还是抛出被捕获的异常，都会进入释放。

### 公式与符号

$$T_{gather}=max(T_A,T_B)=max(120,80)=120\ \mathrm{ms}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $i_A,i_B$ | 每个工具的 `create()` 返回的实例 ID | 构造 ID |
| $R_A,R_B$ | 成功工具的响应 | 构造输出 |
| $T_{gather}$ | 两个调用都完成的时刻 | 推导：120 ms |

### 代入图上的数

B 比 A 早 $120-80=40$ ms 完成。整组仍需要 120 ms，因为 `gather` 要拿到两个结果。时间线假设一个调用等待时会让另一个继续运行，调度开销为 0。

默认 `BaseTool.create` 返回 UUID，默认 `release` 不做事。子类可以管理真实资源。本章不声称每个工具都分配资源，也不声称 `release` 不会失败。

### 范围 · 未画出

`_call_tool` 可以在返回前把响应截短到 `max_tool_response_length`。本例构造的响应无需截短，所以舞台不画这个分支，也不编造上限数值。

### 接下来

B 的响应先产生。下一步检查完成顺序和调用顺序，哪一个决定 token 块的顺序。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:97-102,136-166` 和 `verl/tools/base_tool.py:46-58,86-92`。

## 第 4 步 · 完成先后不改变记录顺序

**一句话。** 虽然 B 先完成，`gather` 仍返回 `[R_A,R_B]`；本例容量足够，工具块和 GEN 按这个调用顺序一次追加。

### 图上是什么

- 完成列表是 80 ms 的 B，再到 120 ms 的 A。`asyncio.gather` 仍按调用顺序返回 `[R_A,R_B]`，与选中的 `[A,B]` 一致。
- 具体记录是 `R_A = { role: "tool", content: "5" }` 和 `R_B = { role: "tool", content: "20" }`，数值来自第 2 步的 `add(2,3)` 和 `multiply(4,5)`。
- 一次 `apply_chat_template([R_A,R_B], add_generation_prompt=True)` 调用把有序列表一起编码。舞台不会对每个响应各调一次模板，也不会在每个调用完成时分别追加。
- `add_generation_prompt=True` 还会加入 assistant 生成提示，记为 GEN，G0 是它的构造符号 ID。完整追加块包含 4 个工具 ID 和 GEN。
- 模板与 base：Hermes。`self.system_prompt` 来自工具响应前的 `apply_chat_template([{}])`。`[SYS0,SYS1]` 只是它的两格符号形式，未运行 tokenizer。
- 符号化的 `full` ID 列表是 `[SYS0,SYS1,TA0,TA1,TB0,TB1,G0]`，`system_prompt = [SYS0,SYS1]`。所以 `full[len(system_prompt):] = [TA0,TA1,TB0,TB1,G0]`。这里切的是 token ID，不是字符。
- 最终 token 块显示 `[TA0,TA1,TB0,TB1,G0]`，每个响应有两个符号 ID，再加一个 GEN ID：$T_A=[TA0,TA1]$、$T_B=[TB0,TB1]$、$G=[G0]$。这 5 项的原始 response mask 都是 0。
- 消费路径写作 `原始 response_mask → 最终 response_mask → 训练 loss`。手机上先单独列出原始 response mask，下一行写 `最终 response_mask → 训练 loss · 工具和 GEN = 0`。第 6 步由 worker 相乘得到最终 mask。
- M1 是 `[M10,M11,M12]`，共 3 个模型格。一个按调用顺序排列的工具块是 `[TA0,TA1] + [TB0,TB1]`，所以 $2+2=4$ 个工具 ID，GEN 再加 1 个。`response_length = 12` 是配置的 response 预算，也是 worker 最终补齐的长度。只有 $3+(2+2+1)=8<12$ 严格成立才追加；等于或超过 12 都不追加。
- 一份成功追加的 gather 工具响应列表只让 `user_turns` 增加 1，不是每个工具各加 1。两条响应记录的 `role` 都是 `tool`。下一轮先追加模型片段和 mask 1，再检查 `max_user_turns`，然后才解析更多工具。手机上，`下个模型片段追加后 → 轮次检查` 位于 loss 行上方，下一步问题位于 loss 行下方。第 6 步回到这条成功路径。

### 公式与符号

$$gather(A,B)=[R_A,R_B],\qquad M_{block}=[0,0,0,0,0]$$
$$\text{full}[\text{len}(system\_prompt):]=[\mathrm{TA0},\mathrm{TA1},\mathrm{TB0},\mathrm{TB1},\mathrm{G0}]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R_A,R_B$ | 按调用顺序排列的工具响应 | 固定 `gather` 合约；内容为 5 和 20 |
| `full` | 包含 GEN 尾巴的符号 ID 布局 | 构造：7 个 ID |
| `system_prompt` | 来自 `apply_chat_template([{}])`、按 token ID 前缀切片去掉的两格前缀 | 构造：`[SYS0,SYS1]` |
| $T_A,T_B$ | 每个工具响应的两个符号 token ID | 构造：$2+2=4$ 个 ID |
| $G$ | 同一追加块里的 assistant 生成提示 | 构造：`[G0]`，1 个 ID，原始 mask 为 0 |
| $M_{block}$ | 工具 ID 和 GEN 的 loss mask | 固定追加逻辑：5 个 0 |
| `user_turns` | 成功追加的 gather 工具响应列表数，每份计 1 次；role 仍是 `tool` | 固定递增：$0+1=1$；下一轮在模型片段追加后检查 |

### 代入图上的数

$$used+tool+GEN=3+(2+2+1)=8<12$$

前缀长度 `len(system_prompt) = 2`，所以 `full[len(system_prompt):] = full[2:] = [TA0,TA1,TB0,TB1,G0]`。本例所有 ID 都是符号，未运行 tokenizer。

工具块放得下，所以 4 个工具 ID 和 GEN 都以 mask 0 加入 `prompt_ids` 和 `response_ids`。相等时会停止，不追加这个工具块；ML Systems 第 21 章第 4 步已经演示该分支，本章不重放。

[Python 的 `asyncio.gather` 合约](https://docs.python.org/3/library/asyncio-task.html#asyncio.gather)规定了输入顺序。代码不会按完成时间给响应排序。

### 图外推导 · 来自第 2 步

第 2 步的 `add(2,3)` 得到 $2+3=5$，`multiply(4,5)` 得到 $4\times5=20$。这些输入值出现在第 2 步，不在本步舞台。只有响应内容 5 和 20 传入本步。

### 接下来

下一步另起一个失败例：一个调用在兄弟调用成功后抛出异常。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:76-133`，其中 99–121 行是追加，76–98 行是下一轮出口检查；严格容量边界与出口顺序见 ML Systems 第 21 章第 4、5 步。response-mask 的 loss 路径见 `verl/workers/actor/dp_actor.py:352-434` 和 `verl/trainer/ppo/core_algos.py:686-714,722-795`。

## 第 5 步 · 一个失败调用丢弃整个工具块

**一句话。** 在独立失败例中，两个已创建实例都进入 `finally`，但 A 返回的异常使整组工具结果都不追加。

### 图上是什么

- 这是新的构造例，不是第 4 步成功请求的后续相位。B 仍在 80 ms 成功，A 这次在 120 ms 失败。
- B 的成功路径进入 `finally: tool.release(i_B)`，产生 $R_B$。A 的异常被捕获后也进入 `finally: tool.release(i_A)`，因为 $i_A$ 已创建。
- 异常是代替响应返回的失败值。`_call_tool(A)` 返回 $Exception_A$，所以不存在成功的 $R_A$。按调用顺序汇总的结果是 `[Exception_A,R_B]`。
- `any(isinstance(r, Exception))` 检查让 agent loop 在 `apply_chat_template` 前停止。这组结果都不会变成 token ID，B 成功的 $R_B$ 也不追加。
- M1 的 3 个模型 ID 和对应 mask 1 保留。这个失败例不会再调用第二次模型。

### 公式与符号

$$\exists r\in[Exception_A,R_B]:Exception(r)\Rightarrow \operatorname{break\_before\_tokenization}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $Exception_A$ | `_call_tool(A)` 返回的异常 | 构造执行失败 |
| $R_B$ | 成功的兄弟工具响应 | 构造 B 输出；不追加 |
| M1 | 工具解析前已经追加的模型片段 | 第 2 步：3 个 ID，mask 1 |

### 代入图上的数

本例创建 2 个实例，并尝试释放 2 次。一个响应成功，一个调用失败。追加的工具响应数是 0，所以 M1 后新增的工具 token 数也是 0。

图中只覆盖 `_call_tool` 内捕获的异常。`release` 失败可能逃出该函数，本步不展开。`gather` 默认 `return_exceptions=False`，图中也不声称剩余任务会被自动取消。

### 接下来

下一步回到成功路径，读取完整的模型与工具 mask 记录。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:102-113,136-166`。

## 第 6 步 · 填满 response，再完成 mask 记录

**一句话。** M2 填满 12 个真实格，长度出口先停止，不再解析工具；本例无需补格，attention 送往模型 logits，最终 response mask 送往训练 loss。

### 图上是什么

- 成功路径从第 4 步的 8 个真实 token 继续：3 个 M1 模型 ID、4 个工具 ID 和 1 个 GEN ID。随后 M2 加入 4 个模型 ID，对应 mask 1。
- 记录现在有 $3+(2+2+1)+4=12$ 个真实 response token。第一个有序出口 `len(response_mask) >= response_length` 先停止 loop，不再解析工具。M2 没有工具调用，但后面的这项检查不会执行。
- worker 算出 $pad=\max(12-12,0)=0$。本例没有补格或 pad ID。
- `response_attention_mask` 在 12 个真实格上都是 1。最终一行把原始 response mask 与 `response_attention_mask` 相乘；原始 mask 已经达到配置宽度。
- 桌面上的 attention 消费路径是 `response_attention_mask → attention_mask → 模型 → logits`，手机上省略中间的 `attention_mask`。worker 把 response attention 和 prompt attention 拼起来。logits 是模型给每个候选 token 的分数。
- 7 个模型格保持 mask 1。4 个工具格和 GEN 的原始 mask 为 0、attention 为 1，所以它们留在模型输入里，但不参与 loss。
- loss 消费路径是 `最终 response_mask → 训练 loss`。mask 1 计入模型 token；mask 0 让工具和 GEN 不参与汇总 policy loss。
- 蓝色表示模型 token，橙色表示工具 token 和 GEN。本例没有补格对象，因此不出现灰色补格图例。

### 公式与符号

$$N_{real}=|M1|+|T_A|+|T_B|+|G|+|M2|=3+2+2+1+4=12$$
$$N_{pad}=\max(L-N_{real},0)=\max(12-12,0)=0$$
$$m_i=r_i a_i$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{real}$ | M2 后的真实 response token 数 | 本例构造：12 |
| $G$ | 第 4 步的 assistant 生成提示 | 本例构造：1 个 G0 ID |
| $L$ | 配置的 response 宽度 | `response_length = 12` |
| $N_{pad}$ | M2 后需要的右侧补格数 | $\max(12-12,0)=0$ |
| $r_i$ | 位置 $i$ 上的原始 response mask | 模型 1、工具和 GEN 0 |
| $a_i$ | 同一位置的 response attention | 12 个真实格都是 1 |
| $m_i$ | 最终 `response_mask` 的一项 | worker 相乘 |

### 代入图上的数

| 格子的种类 | 数量 | $r_i$ | $a_i$ | $m_i=r_i a_i$ |
|---|---:|---:|---:|---:|
| 模型 M1 和 M2 | 7 | 1 | 1 | 1 |
| 工具 A 和 B | 4 | 0 | 1 | 0 |
| GEN | 1 | 0 | 1 | 0 |
| 右侧补格 | 0 | — | — | — |

response 共有 $12+0=12$ 格。最终 mask 有 7 个 1 和 5 个 0；5 个 0 包括 4 个工具格和 1 个 GEN 格。它们都计算 $0\times1=0$：模型可以关注这些格子，但它们不参与 loss。本例没有补格需要计算。

### 来源边界

token ID 和长度都是构造值，不是真实 tokenizer 的输出。ML Systems 第 21 章第 6 步已经讲过同样的 worker 补格与相乘。本步不展开 prompt 左侧补格、`input_ids`、`position_ids` 和多请求合批。

### 接下来

ML Systems 第 23 章第 1 步让两个请求进入同一个 worker，数清矩形 batch 需要多少补格。第 2、3 步回答 prompt 和 response 各从哪边补，第 4、5 步拼好每一行并重算 position ID。

来源：`volcengine/verl@c5b189a1af496d0bc68320cd1d5bd7a1f1e3638a` 的 `verl/experimental/agent_loop/tool_agent_loop.py:76-133` 和 `agent_loop.py:323-385`；同样的 worker 补格机制见 ML Systems 第 21 章第 6 步。attention 消费者见 `verl/workers/actor/dp_actor.py:237-263`；response-mask 的 loss 路径见同文件 352–434 行和 `verl/trainer/ppo/core_algos.py:686-714,722-795`。
