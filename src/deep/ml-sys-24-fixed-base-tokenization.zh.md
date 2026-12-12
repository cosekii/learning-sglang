## 第 1 步 · 新增 10 个 token，只有 7 个参与训练

**一句话。** user 问 `2 + 2`，assistant 调用计算器，tool 返回 `4`，后续 assistant 回答；只有两条 assistant 消息参与 loss。

### 图上是什么

- 一个构造的 rollout 按 `user → assistant → tool → assistant` 展开：「2 + 2 等于多少？」「先思考，再调用计算器」「计算器：4」「答案是 4。」
- `U0 U1` 是 user 的 prompt ID。在第一条 assistant 里，`R0 R1` 表示 reasoning，即模型的思考草稿；`A0 A1 A2` 表示计算器调用。
- `T0 T1 T2` 属于 tool 返回，`B0 B1` 属于后续 assistant。
- 摊平后的 response 不含 user 的 prompt ID：`R0 R1 A0 A1 A2 T0 T1 T2 B0 B1`，共 10 个 ID。蓝色表示 assistant ID，橙色表示 tool ID。
- loss 行在 assistant ID 下标 7 个 1，在 tool ID 下标 3 个 0。loss 1 表示学习这个 token；loss 0 表示把它留在上下文里，但不学习它。

### 公式与符号

$$N=N_A+N_T=7+3=10$$
$$m_j=\begin{cases}1&\text{第 }j\text{ 个 token 属于 assistant 消息}\\0&\text{第 }j\text{ 个 token 属于 tool 消息}\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | user prompt 之后新增的 response token | 图上的 10 个符号 response ID |
| $N_A$ | assistant token 数 | $2+3+2=7$ |
| $N_T$ | tool token 数 | 3 |
| $m_j$ | 第 $j$ 个 response 位置的 loss mask | assistant 为 1，tool 为 0 |

### 代入图上的数

| 消息 | ID | 数量 | Loss |
|---|---|---:|---|
| 第一条 assistant | `R0 R1 A0 A1 A2` | 5 | `1 1 1 1 1` |
| Tool | `T0 T1 T2` | 3 | `0 0 0` |
| 后续 assistant | `B0 B1` | 2 | `1 1` |
| Response 合计 | 10 个 ID | 10 | 7 个 1、3 个 0 |

user 的 `U0 U1` 留在 prompt 里，因此不计入 $N$。模型学习 7 个 assistant token；3 个 tool token 留在输入上下文里，loss mask 为 0。

### 来源边界

这段对话和这些 ID 组成一个构造例。ID 是符号，不是 tokenizer 的运行输出。保留 reasoning ID，是因为后面几步要检查会删除旧 reasoning 的模板。补格和 `position_ids` 已在第 23 章讲过，本章不重复。

### 接下来

第 2 步看分开分词为什么会改变文字接缝处的 ID，即使解码后的文字完全相同。

来源：`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `docs/sglang_multiturn/multiturn.rst:43-53` 说明角色对应缺失；`verl/workers/rollout/schemas.py:134-141,153-171` 给出 assistant 和 tool 的 mask 赋值；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:97-114` 说明多轮 rollout 仍只从 assistant 回答学习。

## 第 2 步 · 同一个文字接缝，两列不同的 ID

**一句话。** 一次 `encode` 调用在两个换行的接缝处得到 271；分开两次调用则在调用边界两侧各得到一个 198。

### 图上是什么

- `prefix` 是接缝前的文字 `1 + 1 = 2\n`，`suffix` 是接缝后的文字 `\n</tool_response>`。两段合成 `1 + 1 = 2\n\n</tool_response>`，也就是来源例中 `2` 后面的两个换行。
- 「一次调用」面板计算 `encode(prefix + suffix)`。tokenizer 在一次调用里看到两个换行，在接缝处得到 `271`。
- 「两次调用」面板计算 `encode(prefix) ++ encode(suffix)`。每次调用只看到一个换行，各得到 `198`，边界处写成 `198 | 198`。
- `++` 把两列 ID 拼接起来。竖线只标出调用边界，不是另一个 token ID。
- 两条路径都解码回同样的两个换行。调用边界改变的是 token 身份，不是文字。

### 公式与符号

$$\operatorname{encode}(p+s)\rightarrow\ldots,271,\ldots$$
$$\operatorname{encode}(p)\mathbin{+\!\!\!+}\operatorname{encode}(s)\rightarrow\ldots,198\mid198,\ldots$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $p$ | prefix，接缝前的文字 | 图上第一行 |
| $s$ | suffix，接缝后的文字 | 图上第二行 |
| $\operatorname{encode}$ | 把文字变成 token ID | 来源例中的 tokenizer |
| $\mathbin{+\!\!\!+}$ | 两次独立调用后，拼接两列 ID | 两次调用面板 |
| $\mid$ | 标出两个 198 之间的调用边界 | 两次调用面板；不是 token ID |
| 271 | 本例中表示连续两个换行的一个 ID | 来源文章 |
| 198 | 本例中表示一个换行的 ID | 来源文章 |

### 代入图上的数

| 路径 | 调用在哪里分开 | 接缝处的 ID | 解码文字 |
|---|---|---|---|
| `encode(prefix + suffix)` | 两个换行不被调用分开 | `271` | 两个换行 |
| `encode(prefix) ++ encode(suffix)` | 每次调用各有一个换行 | `198, 198` | 同样的两个换行 |

prefix 末尾有一个换行，suffix 开头也有一个换行。分开调用会把它们保留为两个 198。拼接 ID 列不会让 tokenizer 重新处理接缝两侧的文字。

### 来源边界

这是来源文章里的 Qwen 例子，本章没有重跑 tokenizer。舞台只取其中的换行情形，不声称每个模型都使用这些 ID，也不声称分开分词一定会改变结果。271 只是另一个 token ID，不是 merge rank，也不是 198 加 198 的和。

### 接下来

第 3 步分别渲染加入新消息前后的对话，只取新增后缀，并给后缀标上对应角色的 mask。

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:189-205`。

## 第 3 步 · 先切文字，再编码 delta

**一句话。** delta 分词分别渲染加入一条消息前后的文本，切出新增字符，再编码这段后缀并设置对应角色的 loss mask。

### 图上是什么

- `template` 把消息列表变成文字。构造的文本直接用 `user:`、`assistant:` 或 `tool:` 标出角色。示意图用 `⏎` 表示一个换行。第 2 步的 `|` 仍表示 encode 调用边界。
- tool 消息到达前，`prev = template(messages[:i])` 得到具体的示意文字 `user:2+2?⏎assistant:Call calc`。
- tool 消息到达后，`curr = template(messages[:i+1])` 得到 `user:2+2?⏎assistant:Call calc⏎tool:4`。旧文字不变，只在末尾追加 tool 后缀。
- `len(prev) = 29` 数的是字符，不是 token。因此 `curr[29:]` 切出文字后缀 `⏎tool:4`，不是在切 token ID。
- 完成文字切片后，`encode(delta)` 才把后缀映射为本章的符号 ID `T0 T1 T2`，并给 tool 设置 loss mask `0 0 0`。
- 对下一条 assistant 后缀 `⏎assistant:The answer is 4.` 重复同样步骤，得到符号 ID `B0 B1` 和 loss mask `1 1`。

### 公式与符号

$$C_{i-1}=\operatorname{template}(messages[:i]),\qquad C_i=\operatorname{template}(messages[:i+1])$$
$$\Delta_i=C_i[\lvert C_{i-1}\rvert:],\qquad ids_i=\operatorname{encode}(\Delta_i)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_{i-1}$ | 第 $i$ 条消息加入前的格式化文本 | 图上具体的 `prev` 字符串 |
| $C_i$ | 第 $i$ 条消息加入后的格式化文本 | 图上具体的 `curr` 字符串 |
| $\Delta_i$ | 新增的文字后缀 | `curr[len(prev):]` |
| $ids_i$ | 切片后才产生的 token ID | `encode(delta)` |
| $\lvert C_{i-1}\rvert$ | 格式化字符串中的字符偏移 | `len(prev) = 29`，不是 token 数 |

### 代入图上的数

| 操作 | 具体结果 | 给谁用 |
|---|---|---|
| 测量 `prev` | `len(prev) = 29` 个字符 | 文字切片的起点 |
| 切 `curr` | `curr[29:] = "⏎tool:4"` | `encode` 的输入 |
| 编码 tool 增量 | `T0 T1 T2` | 训练记录，三个位置的 loss 都是 0 |
| 编码下一条 assistant 增量 | `B0 B1` | 训练记录，两个位置的 loss 都是 1 |

29 来自图上 `prev` 字符串的字符长度，不能用来索引 `T0 T1 T2` 或其他 ID 列。两列 ID 是说明角色对应机制的符号，不是 tokenizer 跑出的数字。

### 来源边界

格式化字符串和符号 ID 都是构造的。来源直接执行 `encode(curr[len(prev):])`；本步把它拆成文字切片和随后的 encode 调用，免得混淆两种下标。这只是最初的 delta 思路，不能处理所有模板。换行接缝仍需最后的完整分词对照。assistant 渲染还要决定 generation prompt 是否进入增量，第 5 步的固定基础实现会分开这个锚点。

### 接下来

第 4 步加入一条 user 消息，观察 reasoning 模板删除旧 assistant 的 reasoning，破坏「旧前缀不变」这个前提。

来源：`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `docs/sglang_multiturn/multiturn.rst:54-77`；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:208-235`。

## 第 4 步 · 旧前缀发生变化

**一句话。** 新的 QwQ-32B 构造例里，后到的 user 消息让模板删掉旧 reasoning、保留旧回答，因此后缀切分失效。

### 图上是什么

- 这是一个新的构造例，与第 3 步的 tool 增量字符串分开。`U` 是旧 user，`U2` 是新 user。
- 本例局部定义 `R0 R1` 为旧 assistant 的 reasoning ID，`A0 A1 A2` 为它的回答 ID。这里的 `A` 不沿用第 1 步的计算器调用含义。
- `→` 表示「下一条消息」。箭头只是示意顺序，不是模板原文，也不是第 2 步的 `|` 调用边界。
- 在 `prev` 中，旧 assistant 位于最后。格式化序列包含 `<think>` 里的 `R0 R1` 和回答 ID `A0 A1 A2`。
- 在 `curr` 中，`U2` 跟在这条 assistant 后。`A0 A1 A2` 保留，但 `R0 R1` 消失。
- 虚线 `R0 R1` 框表示被删掉的内容，不是追加到序列里的新 token。
- 因此 `curr ≠ prev + 新增后缀`。沿旧前缀位置切片，无法只取出新消息。

### 公式与符号

$$C_i\neq C_{i-1}\mathbin{+\!\!\!+}\Delta_i\quad\text{当模板改写旧内容时}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_{i-1}$ | 旧 assistant 位于最后时的渲染 | 包含 `R0 R1` 和 `A0 A1 A2` |
| $C_i$ | 第 $i$ 条 user 消息到来后的渲染 | 包含 `A0 A1 A2` 和 `U2`，丢失 `R0 R1` |
| $\Delta_i$ | 预期的新消息后缀 | 这里无法通过旧前缀切片取得 |
| $U2$ | 构造的新 user 消息 | 加在两次渲染之间 |

### 代入图上的数

这条旧 assistant 在示意图中有两个 reasoning ID 和三个回答 ID。第一次渲染保留全部五个，第二次只留下 `A0 A1 A2`；还没考虑新 user 内容，两个旧 ID 就已消失。

这是内容变化例，不表示所有模型或所有 chat template 都会删除 reasoning。这里的具名情形是 QwQ-32B；来源还描述了 Qwen3 的相关变体。来源支持删除 reasoning、保留回答这一行为。`U`、`U2`、符号 ID 和箭头都是本章记号，不是 tokenizer 输出，也不是模板原文。

### 本步不展开

本步不展开自动模板替换。来源中的模型类型、模板 hash 和模型名称检测都依赖各自的模型假设，会把第二种机制塞进本步。Qwen3 的具体删除边界和 QwQ 模板修订提案也不在这张图里。

### 接下来

第 5 步把旧 assistant 消息移出渲染基础。固定的 system+user 基础对话提供稳定的 assistant 和 tool 偏移，让每条新消息都能独立切片，不再要求模板保留旧 reasoning。

来源：`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `docs/sglang_multiturn/multiturn.rst:92-147`；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:236-313`。

## 第 5 步 · 使用不变的基础对话

**一句话。** 回到第 1 步的 rollout，用构造的 22 字符固定基础对话预先量出偏移，再切出每条新消息的文字、编码并按角色拼上 mask。

### 图上是什么

- 本步回到第 1 步的 rollout 和原来的含义：`R/A` 是第一条 assistant 的思考草稿和计算器调用，`T` 是 tool 返回，`B` 是后续 assistant。第 4 步 QwQ 例里的局部含义不带过来。
- `BASE_CHAT_HISTORY` 只有一条 system 和一条 user 消息，不含旧 assistant 内容。构造的序列化字符串是 `BASE = "system:Rules→user:2+2?"`，`len(BASE) = 22` 个字符。
- `→` 在这个构造字符串里占一个字符，表示「下一条消息」。它不冒充 verl 或 QwQ 的模板原文。
- assistant 偏移用 `add_generation_prompt=True` 渲染基础对话，并加上构造的 generation prompt `<assistant>`，所以增加 11 个字符。generation prompt 是模板用来要求 assistant 回答的标记，偏移因此是 `22 + 11 = 33`。新 assistant 消息使用 `add_generation_prompt=False`，但构造的 assistant 角色前缀仍是 `<assistant>`。这个 flag 不会删掉角色前缀，所以完整渲染是 `BASE + "<assistant>" + "Think;Call calc"`。从 33 切得到 `Think;Call calc`，随后 `encode` 才得到符号 ID `R0 R1 A0 A1 A2`，mask 为 `1 1 1 1 1`。
- tool 偏移用 `add_generation_prompt=False` 渲染基础对话，所以是 22。新 tool 消息也使用 `False`。切出的文字是 `tool:4`，`encode` 映射为 `T0 T1 T2`，mask 为 `0 0 0`。
- 下一条 assistant 复用偏移 33 和同一个 assistant 角色前缀。切出的文字是 `The answer is 4.`，编码为 `B0 B1`，mask 为 `1 1`。
- 切片移除的是每次当前渲染里的固定前缀。旧 assistant 增量不再渲染，也不会被删掉，而是留在拼接后的训练 ID 里，最终还原 10 个 response ID 和 7 个 1、3 个 0 的 mask。

### 公式与符号

$$b_{\mathrm{assistant}}=22+11=33,\qquad b_{\mathrm{tool}}=22$$
$$\Delta_i=\operatorname{render}(B+m_i,\mathrm{False})[b_{r_i}:],\qquad I\leftarrow I\mathbin{+\!\!\!+}\operatorname{encode}(\Delta_i)$$
$$\ell_i=\begin{cases}1&r_i=\mathrm{assistant}\\0&r_i=\mathrm{tool}\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $B$ | 固定的 system+user 基础对话 | 图上构造的 `BASE`；实现里的 `BASE_CHAT_HISTORY` |
| $m_i$ | 新的 assistant 或 tool 消息 | 本步构造的消息 |
| $r_i$ | 第 $i$ 条消息的角色 | assistant 或 tool |
| $b_{r_i}$ | 用带或不带 generation prompt 的基础对话量出的字符偏移 | assistant 为 33，tool 为 22 |
| $\Delta_i$ | 这条消息切出的文字，尚未经过 `encode` | `render(..., False)[b_{r_i}:]` |
| $I$ | 拼接后的训练 `input_ids` | 旧 ID 加 `encode(delta)` |
| $\ell_i$ | 这段增量的 loss mask | assistant 为 1，tool 为 0 |

### 代入图上的数

- 基础对话长度是 `7 + 5 + 1 + 5 + 4 = 22`，五段依次是 `system:`、`Rules`、`→`、`user:`、`2+2?`。
- 第一条 assistant 的偏移前缀是 `BASE + "<assistant>"`，所以 `22 + 11 = 33`。渲染为 `BASE + "<assistant>" + "Think;Call calc"`，`render[33:] = "Think;Call calc"`。随后 `encode` 才得到符号 `R0 R1 A0 A1 A2`，对应 5 个 1。
- tool 的偏移前缀是 `BASE`，所以偏移为 22。渲染为 `BASE + "tool:4"`，`render[22:] = "tool:4"`。随后 `encode` 得到 `T0 T1 T2`，对应 3 个 0。
- 下一条 assistant 使用同一个 33 字符前缀，切出 `The answer is 4.`，编码为 `B0 B1`，对应 2 个 1。
- 拼接新增量后共有 10 个 ID、7 个 1 和 3 个 0。固定基础对话不给训练序列贡献 ID，旧 assistant 增量仍保留。

### 来源边界

源码用带 `add_generation_prompt=True` 的固定基础对话量出 assistant 偏移。新 assistant 和 tool 消息都用 `False` 渲染，然后切片、编码并追加。`False` 不会删掉 assistant 消息的角色前缀。这里的构造字符串不是 verl 的 `BASE_CHAT_HISTORY` 原文（`You are a helpful assistant.` 和 `I am a user.`），`<assistant>` 也不是通用的 generation prompt。实际字符串和偏移取决于模板及提供的 tool schema。

本例所有字符都在基本多文种平面，因此 Python 按 code point 计算的 `len` 和 JavaScript 按 UTF-16 计算的 `.length` 都得到 22 和 33。固定基础对话依赖一个假设：模板不会按条件改写其中的 system 或 user 内容。第 6 步用完整分词核对拼接 ID，不把这个假设当成证明。QwQ-32B 模板修订提案和模型专用替换模板**不在本步展开**。

### 接下来

第 6 步对照拼接增量与完整分词。ID 相同就不报警；ID 不同则发出警告，但不改写已记录的 ID。

来源：`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `verl/workers/rollout/schemas.py:31,102-127,134-141,153-170`；`docs/sglang_multiturn/multiturn.rst:148-187`。

## 第 6 步 · 最后对照两列 ID

**一句话。** 收尾时对照固定基础增量拼出的 ID 与完整对话分词，不一致只报警，下游 rollout caller 仍把不变的拼接 response ID 送进训练 batch。

### 图上是什么

- 两个构造例起初都显示「训练 · 等待检查」。各自完成对照后，训练状态才改变。
- 手机上，两个情形依次使用同一张卡。末相在不一致卡片下方保留「一致 · 10 = 10 ✓」；不一致卡片本身保留 `10 − 2 = 8`、报警和训练使用 10 个拼接 ID。
- 一致例中，`chat template → 10 个 ID` 是完整分词结果，与拼接增量相同。相等检查通过，不报警也不抛错，状态变成「训练使用拼接 response_ids · 10 个 ID」。
- 构造的不一致例中，`inference 模板 → 8 个 ID` 是模板删除旧 reasoning ID `R0 R1` 后的完整分词结果。完整列表因此是 `10 − 2 = 8` 个 ID，拼接增量仍有 10 个。
- 不一致面板写着「第 2 步调用接缝：271 vs 198 | 198」。第 2 步比较的是一次调用得到 271，与两次调用在换行接缝得到 `198 | 198`。本步则用会删除旧 reasoning 的模板渲染完整消息列表。
- 不相等只触发 `logger.warning`。已记录的 `input_ids` 不变，也不抛错；训练状态同样变成「训练使用拼接 response_ids · 10 个 ID」。检查不会替换或修复 ID。
- `enable_tokenization_sanity_check = True` 启用比较。检查只发现两列 ID 不同，不能判断哪列正确。脚注还说明本教程没有测量报警频率。

### 公式与符号

$$same=(I_{\Delta}=I_{full})$$
$$same=\mathrm{false}\Longrightarrow \operatorname{logger.warning}(\text{tokenization mismatch})$$
$$|I_{full}|=|I_{\Delta}|-|R|=10-2=8\quad\text{构造的不一致例}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $I_{\Delta}$ | 固定基础增量累计的 ID | 第 5 步 |
| $I_{full}$ | 完整消息列表渲染出的 ID | `finalize` |
| $R$ | 这个 inference 模板删除的旧 reasoning ID `R0 R1` | 第 4 步和不一致面板 |
| $same$ | 两列 ID 及顺序完全相同 | 实现里的 `!=` 比较 |
| $\operatorname{logger.warning}$ | 不相等时发出的警告 | `schemas.py:190-192` |

### 代入图上的数

| 情形 | 拼接增量 | 完整模板渲染 | 结果与训练消费者 |
|---|---:|---:|---|
| 一致 | 10 个 ID | 10 个 ID | 不报警、不抛错；训练使用这个请求同样的 10 个未补格 response ID |
| 构造的不一致 | 10 个 ID | `10 − 2 = 8` 个 ID | 只报警；`input_ids` 不变，训练仍使用这 10 个未补格 response ID |

不一致例正好删去第 4 步的两个旧 reasoning ID。tool 和后续 assistant 加入后，第一条 assistant 不再是最后一条消息，因此这个 reasoning 模板删去它的 `R0 R1`。这是完整渲染的内容变化，不是第 2 步的 encode 调用边界把 271 换成两个 198。对照能发现列表差异，但不能证明哪一列适合训练或生产。这里的 10 是单请求在 batch 补格前的未补格 response ID 数，低于固定配置的 512 上限，不是最终张量宽度。本教程没有测量报警出现的频率。

### 来源边界

`finalize` 对完整消息列表调用 `apply_chat_template`，使用 `add_generation_prompt=False` 和 `tokenize=True`。一致例和不一致例为同一个完整渲染操作构造了不同的模板行为。实现会记录警告，并在 INFO 级别记录解码输出；比较本身不会抛错或改写 ID。`finalize` 在 `schemas.py:202` 通过 `input_ids[len(prompt_ids):]` 生成 `response_ids`，并在 `:218` 截断后重新生成。下游 rollout caller 在 `sglang_rollout.py:944-945` 读取 `req.response_ids`，在 `:968-971` 补格，并在 `:996-1006` 把它放进训练 batch。图上的 10 个 ID 是单请求补格前的计数。把 `enable_tokenization_sanity_check = False` 设为关闭，只适合已经检查过差异的情况，不等于修复。

### 接下来

第 7 步比较 rollout 的两种模板选择。保留完整 reasoning 可能让 rollout 与生产 inference 看到不同历史，所以要把检查结果和模板选择放在一起理解。

来源：`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `verl/workers/rollout/schemas.py:180-221`；`verl/workers/rollout/sglang_rollout/sglang_rollout.py:944-945,968-971,996-1006,1059`；`verl/trainer/config/ppo_trainer.yaml:36,329,450`；`docs/sglang_multiturn/multiturn.rst:64-77`。第 2 步的调用边界例来自 `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:189-205`。

## 第 7 步 · 选择 rollout 看到的历史

**一句话。** tool 后，下一轮 rollout prompt 可以读取已记录的 ID，也可以读取 inference 模板的渲染结果；后续 assistant 再加入训练记录，训练仍保留全部 10 个 response ID。

### 图上是什么

- 时间线跟随同一个构造请求：第一轮生成记录 `R0 R1 A0 A1 A2`，tool 加入 `T0 T1 T2`，下一轮 rollout prompt 选择输入，训练最后读取拼接记录。
- tool 刚加入时，记录有 8 个 response ID。`use_inference_chat_template = False` 是 `ppo_trainer.yaml` 的默认值，它读取这些记录 ID，并保留 `R0 R1`。
- `True` 使用模型的 inference 模板渲染当前消息。在这个构造的 reasoning 情形中，它删去 `R0 R1`，留下 6 个 response ID。这样可以匹配生产 inference 的模板和历史。
- 下一轮生成随后才产生 `B0 B1`。这两个 ID 加入后，训练记录有 10 个 response ID。两种模板选择都不会改写这份拼接训练记录。
- 这些数字只数 response ID，不含原来的 user prompt 和 generation-prompt ID，因此不是 `get_generation_prompt_ids` 返回列表的原始长度。
- 末相回收固定基础、loss mask 和只报警的检查。另一个下一章批次把 `A B C D` 标成 4 份结果的目标，`E F` 仍在运行，再问怎样停下它们、取消的工作去哪了。手机上，末相用这个交棒替换选项细节；底行仍显示 `False 8`、`True 6`，训练记录仍保留 10 个 ID。

### 公式与符号

$$\begin{gathered}P_{false}=I_8\\P_{true}=\operatorname{template}_{inference}(M)\\I_{10}=\operatorname{append}(I_8,B)\end{gathered}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $P_{false}$ | 选项为 `False` 时，下一轮 prompt 的 response ID | `self.input_ids` |
| $P_{true}$ | 选项为 `True` 时，渲染的 response ID | 当前消息 |
| $I_8$ | tool 刚加入时的拼接记录 | 5 个 assistant + 3 个 tool ID |
| $M$ | tool 刚加入时的当前消息 | 同一个构造请求 |
| $\operatorname{template}_{inference}$ | 生产 inference 模板 | 可删 R0 R1 |
| $B$ | 后续 assistant 的 `B0 B1` | 下一轮 prompt 之后生成 |
| $I_{10}$ | 最终拼接训练记录 | 加入 B0 B1 |

### 代入图上的数

| 时刻 | 使用的 ID | 数量 | R0 R1 |
|---|---|---:|---|
| 第一轮生成 | `R0 R1 A0 A1 A2` | 5 | 保留 |
| tool 加入后 | R/A + `T0 T1 T2` | 5+3=8 | 保留 |
| 下一轮 prompt，`False` | 目前已记录的 ID | 8 | 保留 |
| 下一轮 prompt，`True` | inference 渲染 | 8−2=6 | 本例删除 |
| 最终训练记录 | $I_8$ + `B0 B1` | 8+2=10 | 保留 |

两种 prompt 选项相差 $8-6=2$ 个 response 位置。这是上下文长度例，不是延迟或质量测量。第 6 步之后的完整渲染对照仍是 10 个拼接 ID 对 8 个完整 inference ID，因为那时已经生成 `B0 B1`。

### 来源边界与版本范围

rollout 循环在 `sglang_rollout.py:738-766` 加入 tool 返回，然后调用 `get_generation_prompt_ids`。它在 `:767-811` 生成并加入后续 assistant。`schemas.py:143-163` 展示两个 prompt 分支以及之后的 assistant 追加。`True` 分支返回一份独立渲染，不会替换已记录的 `input_ids`。

默认值声明特意点名 `ppo_trainer.yaml`。同一提交中的 `ppo_megatron_trainer.yaml` 设置为 `use_inference_chat_template: True`，这两份文件没有统一默认值。来源给出的取舍涉及训练与 rollout 一致性、上下文用量和生产 inference 一致性，没有给出普遍获胜的选项，也没有给出训练、rollout、生产 inference 三阶段的统一方案。

### 收尾

固定基础增量还原带角色的训练 ID，收尾检查将它们与完整分词对照，具名配置默认让 rollout 与训练保留完整 reasoning。收尾问题属于另一个 6 请求批次：只要 4 份结果时，怎样停下另外两个请求，取消的工作去哪了？第 25 章第 1 步用同一组 `A` 到 `F` 请求和同一时间尺回答，再跟随取消进入 padding 和奖励分母。

来源：`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `verl/workers/rollout/schemas.py:143-163`；`verl/workers/rollout/sglang_rollout/sglang_rollout.py:738-811`；`verl/trainer/config/ppo_trainer.yaml:449-452` 和 `ppo_megatron_trainer.yaml:181-190`；`docs/sglang_multiturn/multiturn.rst:188-209`；`zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0` 的 `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1127-1213`；`Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/release_log/over_sample.md:89-91,114-140,201-238`。
