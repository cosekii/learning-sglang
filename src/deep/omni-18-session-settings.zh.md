## 第 1 步 · 一个运行中的回答，三种设置范围

> **一句话：** 回答 A 继续按 0.2 运行，地图逐项回答 Ch. 17 Step 5：说明到下一次 prompt，采样到下一次回答，profile 字段到下一次服务器运行。

### 图上是什么

- 舞台明写新的构造 session，不接 Ch. 17 的 `item_1` 和修复历史。跨章的只有三个候选设置的名字。回答 A 已按 `temperature=0.2` 和 `max_tokens=64` 开始。
- 末相逐项回答 Ch. 17 Step 5：`instructions` 到下一次 prompt；`temperature` 和 `max_new_tokens_per_unit` 到下一次回答；`max_sessions` 等服务器 profile 字段在重启后到下一次服务器运行。
- session 就是这场正在进行的对话。范围指设置从什么时候开始生效。第一种是下一次 prompt，第二种是下一次回答，第三种是下一次服务器运行。
- 更新请求新说明和 `temperature=0.8`。地图不会在 A 开始后把新值塞回 A。已存表示已经接受，请求修改表示客户端要求改动。
- LLM 是 AI 语言模型，prompt 是它按顺序读取的消息，token 是一小段文本。`instructions` 是下一次 prompt 里的 system 说明。
- sampling 为回答选择 token。temperature 控制 token 选择的随机程度，数值越高，选择越随机。公开的 `max_new_tokens_per_unit` 字段限制新生成的 token 数。
- server 是运行这些 session 的程序，启动时读取 launch profile。服务器 profile 保存这些启动设置，不是客户端更新。构造的 `max_sessions` 修改是 16→32。
- 末相把三种范围放在一起：下一 prompt、下一回答、下次服务器运行。这些卡按设置类型分类，不是一条流水线的三段。

### 公式

$$
\operatorname{consumer}(I)=P_{next},\qquad
\operatorname{consumer}(T,M)=R_{next},\qquad
\operatorname{consumer}(S)=N_{next}
$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $I$ | 新 prompt 的 instructions | `Answer in Chinese.` | 构造更新 |
| $T$ | 新回答的 temperature | 0.8 | 构造更新 |
| $M$ | 新回答的 token 上限 | 128 | 构造更新 |
| $S$ | 服务器 profile 设置 | `max_sessions=32` | 构造 profile 修改 |
| $P_{next}$ | 下一次 LLM prompt | 读取 $I$ | 会话设置表 |
| $R_{next}$ | 下一次回答 | 读取 $T,M$ | 会话设置表 |
| $N_{next}$ | 下一次服务器运行 | 读取 $S$ | 重启表 |

### 代入图上的数

$$T_A=0.2,\qquad T_U=0.8,\qquad M_A=64,\qquad M_U=128$$

$$S_{\mathrm{sessions}}:16\rightarrow32$$

A 的 0.2 和请求的 0.8 是两条不同记录。地图不对它们取平均，也不改写 A 的开始值。A 的 `internal max_tokens=64` 是公开 `max_new_tokens_per_unit=64` 的内部写法，舞台在公开更新旁标出这层对应；只有 B 的内部请求正文使用 `max_tokens=128`。profile 修改要先编辑，再由之后的服务器运行读取，不是同一个 `session.update` 的第三个字段。

### 源码背景 · 未画出

文档的默认 profile 允许 16 个 session，并用 `--max_sessions 32` 展示覆盖写法。真实部署仍需要足够显存和服务容量。本章不测试容量或输出质量。

### 接下来

下一步接受 instructions 和 sampling 更新，分别跟随回答 A、下一次 prompt 和回答 B。

来源：`docs/developer_reference/full_duplex_guide.md:1685-1688,1744-1767`。

## 第 2 步 · 热更新等待各自的消费者

> **一句话：** profile 声明支持热 sampling，所以这次更新被接受。回答 A 保持 0.2，下一次 prompt 读中文说明，回答 B 按 0.8 和 128 token 开始。

### 图上是什么

- 这个构造 profile 定义 `hot = ports.hot_settings`，声明的字段是 `{instructions, sampling}`，它们可以在 session 打开后修改。能力卡先从等待变成 `supports_sampling_updates=true`，因为这里声明了 `sampling`；随后常驻记录才接受新值。不支持热 sampling 的 profile 可以拒绝这类修改。
- 先是 `session.update` 请求，随后常驻 session 记录得到 accepted 值，再由 `session.updated` 确认。
- 回答 A 保持三个开始值：`Answer in English.`、temperature 0.2 和 `max_tokens=64`。更新不会在 A 内部重开工作。
- 下一次 prompt 的 system 行改为 `Answer in Chinese.`。prompt 是语言模型按顺序读取的消息，舞台上直接定义了这个消费者。
- 回答 B 是携带新值的新回答请求。公开的 `max_new_tokens_per_unit=128` 在 B 的内部 chat 请求正文中写成 `max_tokens=128`，它们是同一个构造上限在公开协议和内部请求层的名字。
- 末相链条是 `热字段声明 → 支持热 sampling → 已接受记录 → B 0.8 / 128`。A 和 B 是同一构造 session 中的不同回答。回答 A 保持可见。手机上，最后一行保留 `prompt: Answer in Chinese.`，旁边还有回答 B 和从接受到 B 的回顾。

### 公式

$$H=\{\mathrm{instructions},\mathrm{sampling}\},\qquad C_s=(\mathrm{sampling}\in H)$$

$$A=(I_0,T_0,M_0),\qquad B=(I_1,T_1,M_1)$$

| 符号 | 是什么 | 回答 A | 下一 prompt／回答 B | 从哪来 |
|---|---|---|---|---|
| $H$ | 这个 profile 声明的热更新字段 | `{instructions, sampling}` | 同一份声明 | `ports.hot_settings` |
| $C_s$ | 热 sampling 能力，台上写作 `supports_sampling_updates` | true | true | `capabilities_of` |
| $I$ | system 说明 | `Answer in English.` | `Answer in Chinese.` | 构造值 |
| $T$ | temperature | 0.2 | 0.8 | 构造值 |
| $M$ | 新 token 上限 | 64 | 128 | 构造值 |

### 代入图上的数

$$\mathrm{sampling}\in H\Rightarrow C_s=true$$

| 消费者 | $I$ | $T$ | $M$ |
|---|---|---:|---:|
| 已在运行的回答 A | `Answer in English.` | 0.2 | 64 |
| 下一次 prompt | `Answer in Chinese.` | 不是 prompt 输入 | 不是 prompt 输入 |
| 新回答 B | `Answer in Chinese.` | 0.8 | 128 |

下一 prompt 一行有意不放 sampling：temperature 和 token 上限属于回答生成，instructions 属于 prompt 文本。更新没有改变 A 内部的任何数值。

### 源码背景 · 未画出

runtime 等 adapter 接受后才保存候选配置。session bridge 只发送图中声明为热字段且实际变化的设置。能力为 false 时，negotiation 仍把 sampling 当作打开后固定的字段，之后的 sampling 修改可能报 `invalid_state · session field is frozen`。本步画的是支持热更新的分支。

### 接下来

下一步在 patch 中加入 `model=other-model`。这个冻结修改会拒绝整个 patch，包括其中本来合法的 temperature 修改。

来源：`docs/developer_reference/full_duplex_guide.md:1519,1744-1753`；`sglang_omni/serve/realtime/runtime.py:250-303`；`sglang_omni/serve/realtime/session_bridge.py:126-137,369-380`；`sglang_omni/serve/realtime/negotiation.py:33-59`；`sglang_omni/models/streaming_cascade/dialog.py:392-423`；`sglang_omni/models/streaming_cascade/generators.py:316-326`。

## 第 3 步 · 冻结字段让整次更新被拒绝

> **一句话：** patch 1 修改 model，整个 patch 被拒绝；patch 2 只改 temperature，因此被接受。

### 图上是什么

- 已存 session 起初是 `cascade-demo`、temperature 0.8 和 `Answer in Chinese.`，也就是第 2 步接受后的状态。model 是这个 session 使用的语言模型。
- patch 是一组请求修改。patch 1 同时请求 `other-model` 和 temperature 0.9。冻结指 session 进入 OPEN 后固定。
- model 比较失败：`cascade-demo ≠ other-model`。台上的错误是 `invalid_state · session field is frozen`。
- 没有 `session.updated` 接受 patch 1。已存 model、说明和 temperature 都不变，其中看似合法的 temperature 部分也不会保存。
- patch 2 先作为未确认的请求出现。下一相才保存 0.9 并发出 `session.updated`。末相仍是 `cascade-demo` 和相同说明，只有 temperature 变为 0.9。
- 末相保留 `之前=0.8 → 拒绝后=0.8 → 重试后=0.9`，以及两个结果：patch 1 整体被拒绝，patch 2 单独被接受。

### 公式

$$C_1=\operatorname{merge}(C_0,\{M_{\text{model}}=M_{\text{other}},T=0.9\})$$

$$\operatorname{fixed}(C_1)\ne\operatorname{fixed}(C_0)\Rightarrow\operatorname{reject}(C_1),\quad C_{saved}=C_0$$

$$C_2=\operatorname{merge}(C_0,\{T=0.9\})\Rightarrow\operatorname{accept}(C_2)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_0$ | patch 1 前保存的配置 | 第 2 步接受后的状态 |
| $C_1$ | 同时含 model 和 temperature 修改的候选 | 构造 patch 1 |
| $C_2$ | 只含 temperature 修改的候选 | 构造 patch 2 |
| $\operatorname{fixed}$ | OPEN 后不能修改的字段 | `admission_fields` |
| $C_{saved}$ | 拒绝后保留的配置 | runtime 赋值顺序 |

### 代入图上的数

| 事件 | 已存 model | 已存 temperature | 已存说明 |
|---|---|---:|---|
| patch 1 之前 | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| patch 1 被拒绝 | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| patch 2 被接受 | `cascade-demo` | 0.9 | `Answer in Chinese.` |

0.8→0.9 只在合法重试中发生。不存在已经保存 `other-model` 或 patch 1 的 0.9 的中间状态。

### 源码背景 · 未画出

negotiation 先合并 patch，再比较固定字段。runtime 在 adapter 接受后才保存候选。热更新支持取决于发布的图，本例不表示所有部署都接受 sampling 更新。

### 接下来

下一步离开当前会话，修改服务器 profile 的上限；这项修改通过服务器重启生效。

来源：`sglang_omni/serve/realtime/negotiation.py:15-28,33-59,69-86`；`sglang_omni/serve/realtime/runtime.py:250-303`；`docs/developer_reference/full_duplex_guide.md:1744`。

## 第 4 步 · 服务器 profile 的修改需要重启

> **一句话：** 把 `max_sessions` 从 16 改为 32 会影响下一次服务器运行；章末追问 S 创建时能不用重启覆盖什么。

### 图上是什么

- 第 1–3 步的构造 session 在这里命名为 S，供下一章接续。`launch.yaml` 是保存服务器启动设置的文件，代表服务器 profile，不是第 2、3 步 S 的 Realtime `session.update` 字段。
- 编辑只把 `max_sessions` 从 16 改为 32。`unit_ms=200` 表示服务器按 200 ms 的声音单元确认输入。`max_output_lead_ms=1000` 允许回答声音最多比实时提前一秒交付。两者都保持不变。
- 箭头表示服务器重启。下一次服务器运行读取修改后的 profile，最多同时有 32 个 session。
- `other launch settings` 概括本例之外的字段，它们的 schema 留在源码背景中。
- 收尾再次对照设置地图：instructions 到下一 prompt，sampling 到下一回答，profile 上限到下一次服务器运行。
- 末相链条是 `16 → 修改 profile → 重启 → 同时 32 个 session`。这个数值变化不证明输出质量或容量结果。台上最后追问 S 创建时能不用重启覆盖什么。

### 公式

$$P_1=P_0[\mathrm{max\_sessions}:16\rightarrow32]$$

$$N_{next}=\operatorname{readProfile}(P_1)\quad\text{after restart}$$

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---:|---|
| $P_0$ | 修改前的服务器 profile | `max_sessions=16` | 文档默认值 |
| $P_1$ | 修改后的服务器 profile | `max_sessions=32` | 按文档覆盖示例构造 |
| $N_{next}$ | 重启后的下一次服务器运行 | 最多同时有 32 个 session | 重启规则 |

### 代入图上的数

$$\mathrm{max\_sessions}:16\rightarrow32$$

$$\mathrm{unit\_ms}:200\rightarrow200,\qquad\mathrm{max\_output\_lead\_ms}:1000\rightarrow1000$$

只有 session 上限改变。200 ms 输入单元和 1,000 ms 交付提前量保持原值；舞台不把毫秒与 session 数相加，也不把毫秒当成显存预算。

### 源码背景 · 未画出

重启列表还包括 `services`、节点集合、`inputs`、`session_publish`、`stages`、`timeout_s` 和 `max_pending_output_*`。这些启动 profile 字段要到下一次服务器运行才生效。相比之下，`/v1/session` 可以在创建 session 时接收逐节点选项。这些选项只属于这个 session，不修改启动 profile。这个协议另有逐节点 `configure` 行为：节点替换会等组件可以替换，并接管对话状态。这条后续更新路径不进入本章四步的 Realtime `session.update` 示例。

### 接下来

Ch. 19 Step 1 回到 S 创建时，也就是本步重启之前。Ch. 18 的 session 更新发生在第 2–3 步。Ch. 19 用 `params.nodes.tts.sentence_pause_ms=400` 回答章末问题：S 打开时就是 400 ms 停顿，启动 profile 保持 200 ms，不需要重启。

来源：`docs/developer_reference/full_duplex_guide.md:1685-1688,1755-1767`；`sglang_omni/models/streaming_cascade/session.py:150-201`。
