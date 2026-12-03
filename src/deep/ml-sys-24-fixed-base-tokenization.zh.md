## 第 1 步 · 新增 10 个 token，只有 7 个参与训练

**一句话。** 两个 assistant 消息贡献 7 个 token，一个 tool 消息贡献 3 个，但只有 7 个 assistant token 的 loss mask 是 1。

### 图上是什么

- 第一条 assistant 消息有 5 个符号 ID：两个 reasoning ID `R0 R1` 和三个回答 ID `A0 A1 A2`。
- tool 消息有 `T0 T1 T2`，第二条 assistant 消息有 `B0 B1`。
- 摊平后顺序不变：`R0 R1 A0 A1 A2 T0 T1 T2 B0 B1`，共 10 个 ID。
- loss 行在 assistant ID 下标 7 个 1，在 tool ID 下标 3 个 0。蓝色表示参与模型训练的 token，橙色表示不参与 loss 的工具 token。

### 公式与符号

$$N=N_A+N_T=7+3=10$$
$$m_j=\begin{cases}1&\text{第 }j\text{ 个 token 属于 assistant 消息}\\0&\text{第 }j\text{ 个 token 属于 tool 消息}\end{cases}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 这次构造 rollout 新增的 response token | 图上的 10 个符号 ID |
| $N_A$ | assistant token 数 | $2+3+2=7$ |
| $N_T$ | tool token 数 | 3 |
| $m_j$ | 第 $j$ 个 response 位置的 loss mask | assistant 为 1，tool 为 0 |

### 代入图上的数

| 消息 | ID | 数量 | Loss |
|---|---|---:|---|
| 第一条 assistant | `R0 R1 A0 A1 A2` | 5 | `1 1 1 1 1` |
| Tool | `T0 T1 T2` | 3 | `0 0 0` |
| 第二条 assistant | `B0 B1` | 2 | `1 1` |
| 合计 | 10 个 ID | 10 | 7 个 1、3 个 0 |

模型只从这 7 个自己的输出学习。3 个工具 token 仍留在输入上下文里，但 loss mask 为 0。

### 来源边界

这些 ID 是构造符号，不代表真实 tokenizer 会怎样切开这些消息。保留 reasoning ID，是因为后面几步要检查会删除旧 reasoning 的模板。补格和 `position_ids` 已在第 23 章讲过，本章不重复。

### 接下来

第 2 步看分开分词为什么会改变文字接缝处的 ID，即使解码后的文字完全相同。

来源：`verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a` 的 `docs/sglang_multiturn/multiturn.rst:43-53` 说明角色对应缺失；`verl/workers/rollout/schemas.py:134-141,153-170` 给出 assistant 和 tool 的 mask 赋值。

## 第 2 步 · 同一个文字接缝，两列不同的 ID

**一句话。** 两个换行在一个字符串里分词得到 ID 271，分开编码得到 ID 198 和 198，但解码后的文字完全相同。

### 图上是什么

- 输入包含 `<tool_response>`、两个换行符和 `1 + 1 = 2`。
- 「一起分词」面板把整个字符串作为一段输入，换行接缝处得到 `271`。
- 「分开分词」面板每次只编码一个换行，得到 `198 198`。
- 两个面板都解码回同样的两个换行。这里的问题是 token 身份不同，不是文字变了。

### 公式与符号

$$\operatorname{encode}(\text{"\\n\\n"})=[271]$$
$$\operatorname{encode}(\text{"\\n"})\mathbin{+\!\!\!+}\operatorname{encode}(\text{"\\n"})=[198,198]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\operatorname{encode}$ | 把文字变成 token ID | 来源例中的 tokenizer |
| $\mathbin{+\!\!\!+}$ | 拼接两列 ID | 两次独立的分词调用 |
| 271 | 本例中表示连续两个换行的一个 ID | 来源文章 |
| 198 | 本例中表示一个换行的 ID | 来源文章 |

### 代入图上的数

| 路径 | 接缝处的 ID | 解码文字 |
|---|---|---|
| 一起分词 | `271` | 两个换行 |
| 分开分词 | `198 198` | 同样的两个换行 |

这两列 ID 不能当作同一份训练输入互换。角色 mask 必须对应实际采用的分词路径所产生的 ID。

### 来源边界

这是来源文章里的 Qwen 例子，本章没有重跑 tokenizer。舞台只取其中的换行情形，不声称每个模型都使用这些 ID，也不声称分开分词一定会改变结果。

### 接下来

第 3 步分别渲染加入新消息前后的对话，只取新增后缀，并给后缀标上对应角色的 mask。

来源：固定于 `d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:189-205`。
