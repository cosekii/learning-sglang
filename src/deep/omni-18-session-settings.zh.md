## 第 1 步 · 一个运行中的回答，三种设置范围

> **一句话：** 回答 A 继续按 0.2 运行，地图逐项回答 Ch. 17 Step 5：说明到下一次 prompt，采样到下一次回答，profile 字段到下一次服务器运行。

### 图上是什么

- 舞台明写新的构造 session，不接 Ch. 17 的 `item_1` 和修复历史。跨章的只有三个候选设置的名字。回答 A 已按 `temperature=0.2` 和内部 chat 请求的 `max_tokens=64` 开始。
- 末相逐项回答 Ch. 17 Step 5：`instructions` 到下一次 prompt；`temperature` 和 `max_new_tokens_per_unit` 到下一次回答；`max_sessions` 等服务器 profile 字段在重启后到下一次服务器运行。
- session 就是这场正在进行的对话。范围指设置从什么时候开始生效。第一种是下一次 prompt，第二种是下一次回答，第三种是下一次服务器运行。
- 更新请求新说明和 `temperature=0.8`。地图不会在 A 开始后把新值塞回 A。已存表示已经接受，请求修改表示客户端要求改动。
- LLM 是 AI 语言模型，prompt 是它按顺序读取的消息，token 是一小段文本。`instructions` 是下一次 prompt 里的 system 说明。
- sampling 为回答选择 token。temperature 控制 token 选择的随机程度，数值越高，选择越随机。客户端更新里的公开字段 `max_new_tokens_per_unit` 限制新生成的 token 数。接受后，内部 chat 请求把这个上限写成 `max_tokens`。第 3 步的公开字段 `max_new_tokens` 是另一个协议字段，不是这两个名字的别名。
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

A 的 0.2 和请求的 0.8 是两条不同记录。地图不对它们取平均，也不改写 A 的开始值。舞台分开客户端更新层和内部 chat 请求层：接受的 `max_new_tokens_per_unit=64` 在 chat 请求中写成 `max_tokens=64`。只有 B 的内部请求正文使用 `max_tokens=128`。这是接受后的对应，不表示名字相近的协议字段可以互换。profile 修改要先编辑，再由之后的服务器运行读取，不是同一个 `session.update` 的第三个字段。

### 源码背景 · 未画出

文档的默认 profile 允许 16 个 session，并用 `--max_sessions 32` 展示覆盖写法。真实部署仍需要足够显存和服务容量。本章不测试容量或输出质量。

### 接下来

下一步接受 instructions 和 sampling 更新，分别跟随回答 A、下一次 prompt 和回答 B。

来源：`docs/developer_reference/full_duplex_guide.md:1685-1688,1744-1767`。

## 第 2 步 · 热更新等待各自的消费者

> **一句话：** profile 声明支持热 sampling，所以这次更新被接受。回答 A 保持 0.2，下一次 prompt 读中文说明，回答 B 按 0.8 和 128 token 开始。

### 图上是什么

- 这个构造 profile 定义 `hot = ports.hot_settings`，声明的字段是 `{instructions, sampling}`，它们可以在 session 打开后修改。能力卡把 `supports_sampling_updates` 从等待变成 true，因为这里声明了 `sampling`。不支持热 sampling 的 profile 可以拒绝这类修改。
- 回答 A 的请求在后续 `session.update` 之前已经构造。它保留 `Answer in English.`、temperature 0.2 和 `max_tokens=64`。更新到来后，A 的卡片才加上「更新后不重建」。
- adapter 是把更新传给 session 的执行者。第 2 相，`adapter.update_at_input` 收到 negotiation 构造的 `candidate` 和 `accepted_samples`，后者是已经接受的声音样本数。candidate 含新说明、temperature 0.8 和上限 128。
- adapter 返回后，runtime 才保存记录。runtime 是记录保存者：第 3 相分别写入 `self.config = candidate` 和 `self.granted = granted`。随后才出现 `session.updated`。回执里的 `public_config` 是 candidate 的深拷贝，但删掉 `reference_audio` 和 `tts_reference_audio`，不是这两个内部字段的另一个名字。
- 下一次 prompt 的 system 行改为 `Answer in Chinese.`。prompt 是语言模型按顺序读取的消息，舞台上直接定义了这个消费者。
- 回答 B 先作为值仍在等待的下一请求出现。完成后的卡片读取新 prompt 和 sampling 设置。客户端更新的 `max_new_tokens_per_unit=128` 在 B 的内部 chat 请求正文中写成 `max_tokens=128`，它们是同一个构造上限在公开更新和内部请求层的名字。
- 末相卡片保留这个顺序：A 的请求先构造 → adapter 收到 candidate 和 accepted_samples → runtime 保存两份内部记录 → B 读取新设置。A 和 B 是同一构造 session 中的不同回答。手机上，最后一行还保留 `prompt: Answer in Chinese.` 和 A→adapter→runtime 保存→B 的回顾。

### 公式

$$H=\{\mathrm{instructions},\mathrm{sampling}\},\qquad C_s=(\mathrm{sampling}\in H)$$

$$A_{\mathrm{req}}=(I_0,T_0,M_0),\qquad B_{\mathrm{req}}=(I_1,T_1,M_1)$$

| 符号 | 是什么 | 回答 A | 下一 prompt／回答 B | 从哪来 |
|---|---|---|---|---|
| $H$ | 这个 profile 声明的热更新字段 | `{instructions, sampling}` | 同一份声明 | `ports.hot_settings` |
| $C_s$ | 热 sampling 能力，台上写作 `supports_sampling_updates` | true | true | `capabilities_of` |
| $I$ | system 说明 | `Answer in English.` | `Answer in Chinese.` | 构造值 |
| $T$ | temperature | 0.2 | 0.8 | 构造值 |
| $M$ | 新 token 上限 | 64 | 128 | 构造值 |

$A_{\mathrm{req}}$ 是回答 A 已构造的请求记录，$B_{\mathrm{req}}$ 是回答 B 新构造的请求记录。它们不是两个常驻 snapshot 对象。

### 代入图上的数

$$\mathrm{sampling}\in H\Rightarrow C_s=true$$

| 消费者 | $I$ | $T$ | $M$ |
|---|---|---:|---:|
| 已在运行的回答 A | `Answer in English.` | 0.2 | 64 |
| 下一次 prompt | `Answer in Chinese.` | 不是 prompt 输入 | 不是 prompt 输入 |
| 新回答 B | `Answer in Chinese.` | 0.8 | 128 |

下一 prompt 一行有意不放 sampling：temperature 和 token 上限属于回答生成，instructions 属于 prompt 文本。更新没有改变 A 内部的任何数值。

### 源码背景 · 未画出

session bridge 只为 `ports.hot_settings` 中实际变化的字段发送 `CONFIGURE`。正在工作的 chat 节点可以把这些设置留在 pending，所以回执不代表节点替换已经完成。runtime 保存内部记录后才构造 `public_config`，再把带这份公开记录深拷贝的 `session.updated` 放进队列。

回答 A 的 `request_body()` 已把英文 system 消息序列化，并从旧 chat 节点配置读出 0.2 和 64。这个运行中的请求不会再次调用 `request_body()`。之后的 append 可以先应用 pending 替换，回答 B 的新 `request_body()` 再读出 0.8 和 128。源码没有单独的常驻 `ReplyA` snapshot 类，所以台上写的是构造的请求记录。能力为 false 时，negotiation 仍把 sampling 当作打开后固定的字段，之后的 sampling 修改可能报 `invalid_state · session field is frozen`。本步画的是支持热更新的分支。

### 接下来

下一步先尝试两次不合法的更新，再做一次合法重试。冻结的 model 修改和不在 profile 清单里的 sampling 字段，都会让各自整次更新被拒绝。

来源：`docs/developer_reference/full_duplex_guide.md:1519,1744-1753`；`sglang_omni/serve/realtime/runtime.py:250-262,295-317`；`sglang_omni/serve/realtime/session_bridge.py:126-143,324-338,369-381`；`sglang_omni/serve/realtime/negotiation.py:19-29,33-85,268-355`；`sglang_omni/models/streaming_cascade/session.py:125-148,176-202`；`sglang_omni/models/streaming_cascade/dialog.py:395-419,1156-1196`；`sglang_omni/models/streaming_cascade/generators.py:301-367`。

## 第 3 步 · 两次更新被拒绝，一次合法重试

> **一句话：** u1 和 u2 都没通过各自的准入检查，所以没有保存；u3 只修改 temperature，因此被接受。

### 图上是什么

- 已存 Realtime 配置起初是部署名 `cascade-demo`、temperature 0.8 和 `Answer in Chinese.`，也就是第 2 步接受后的状态。这里的 `session.model` 是 Realtime 部署名，不是工作节点使用的语言模型 checkpoint。
- 工作节点另有 `llm.model`，也就是它写进 chat 请求的 model ID。对话 history 只保存消息，没有 `model` 字段。舞台上的工作节点和 history 都保持不变。
- patch 是一组请求修改。u1、u2、u3 是对同一个 OPEN session 的三次独立更新，不是同一次请求的三种结果。
- u1 把 `other-model` 和 temperature 0.9 合并成一个候选 C1。部署 model 在 OPEN 后固定，所以 `cascade-demo ≠ other-model` 让整个 C1 以 `invalid_state` 被拒绝。adapter 不会被调用，runtime 保留 C0，也不会发出 `session.updated`。C1 里的 temperature 0.9 不会单独保存。
- u2 请求 temperature 0.9 和 `max_new_tokens=128`。协议里有这个字段，但这个构造 profile 的 sampling 清单只有 `temperature` 和 `max_new_tokens_per_unit`，没有 `max_new_tokens`。不支持就是指字段不在这份清单里。
- u2 报 `not_applicable`，参数是 `session.sglang.sampling`，台上同时指出不支持的字段。协议认识公开的 `max_new_tokens` 字段，但这个 profile 拒绝它。它不同于公开的 `max_new_tokens_per_unit`；这两个公开字段也都不是内部 chat 请求的 `max_tokens`。
- 两次被拒绝的更新都不改变已存 model、工作节点或 history。其中看似合法的 temperature 也不会保存，两次拒绝后的已存 temperature 都仍是 0.8。
- u3 先作为未确认的请求出现。它的候选继承 `cascade-demo`，只修改 temperature。下一相才保存 0.9 并发出 `session.updated`。末相保留两次拒绝后的 0.8 和 u3 接受后的 0.9。

### 公式

$$C_1=\operatorname{merge}(C_0,\{M_{\text{model}}=M_{\text{other}},T=0.9\})$$

$$\operatorname{fixed}(C_1)\ne\operatorname{fixed}(C_0)\Rightarrow\operatorname{reject}(C_1),\quad C_{saved}=C_0$$

$$C_2=\operatorname{merge}(C_0,\{T=0.9,N=128\}),\quad N\notin P\Rightarrow\operatorname{reject}(C_2),\quad C_{saved}=C_0$$

$$C_3=\operatorname{merge}(C_0,\{T=0.9\})\Rightarrow\operatorname{accept}(C_3)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C_0$ | u1 前保存的配置 | 第 2 步接受后的状态 |
| $C_1$ | 同时含 model 和 temperature 修改的候选 | 构造更新 u1 |
| $C_2$ | 含 temperature 和 `max_new_tokens` 的候选 | 构造更新 u2 |
| $C_3$ | 只含 temperature 修改的候选 | 构造更新 u3 |
| $\operatorname{fixed}$ | OPEN 后不能修改的字段 | `admission_fields` |
| $N$ | 请求修改的 `max_new_tokens` 字段 | 构造更新 u2 |
| $P$ | profile 的 sampling 清单：`temperature`、`max_new_tokens_per_unit` | 构造的 `ports.sampling_parameters` |
| $C_{saved}$ | 拒绝后保留的配置 | runtime 赋值顺序 |

### 代入图上的数

| 事件 | 已存 model | 已存 temperature | 已存说明 |
|---|---|---:|---|
| u1 之前 | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| u1 被拒绝 | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| u2 被拒绝 | `cascade-demo` | 0.8 | `Answer in Chinese.` |
| u3 被接受 | `cascade-demo` | 0.9 | `Answer in Chinese.` |

0.8→0.9 只在 u3 中发生。不存在已经保存 `other-model`、`max_new_tokens=128` 或任一被拒绝更新的 0.9 的中间状态。

### 源码背景 · 未画出

协议里有 `max_new_tokens` 这个合法字段，所以 u2 先通过字段校验，再由 negotiation 按不支持字段拒绝。negotiation 抛出 `ProtocolError(code="not_applicable", message="unsupported sampling parameters: max_new_tokens", param="session.sglang.sampling")`。两次被拒绝的更新都不会调用 adapter，也不会执行 runtime 保存。到传输边界时，u2 成为非 fatal 的 `invalid_request_error`，不是 `server_error`；这条路径没有调用下游服务器。

对 u1，negotiation 先合并 patch，再比较固定字段。拒绝发生在 `grant()`、adapter 调用和 runtime 赋值之前。runtime 只有在 adapter 接受后才保存任何候选。热更新支持和 sampling 参数清单取决于发布的 profile，本例不表示所有部署都接受相同字段。

`RealtimeSessionManager` 把部署的 model 名字交给 `SessionRuntime`，`grant()` 再把这个名字写进已接受的公开候选。工作节点的 `OpenAIChatGenerator.request_body()` 则读取自己的 `self.config.model`，舞台上写作 `llm.model`。`SessionBridge.session_params()` 只传 instructions、sampling 和可选的 turn detection，不传 `model`，所以这两次被拒绝的更新不会向工作节点发送 `CONFIGURE`。`ChatMessage` 历史条目有角色、内容以及可选的工具或图片字段，但没有 model 字段。这两个 model 名字是不同的记录，不是同一个 checkpoint 的别名。

### 接下来

下一步离开当前会话，修改服务器 profile 的上限；这项修改通过服务器重启生效。

来源：`sglang_omni/serve/realtime/manager.py:61-76,111-117`；`sglang_omni/serve/realtime/negotiation.py:19-29,33-59,64-94,111-125,180-216,347-355`；`sglang_omni/serve/realtime/runtime.py:82-101,250-317`；`sglang_omni/serve/realtime/schema.py:134-160`；`sglang_omni/serve/realtime/session_bridge.py:116-162,369-381`；`sglang_omni/serve/realtime/types.py:41-45`；`sglang_omni/serve/realtime/protocol.py:195-200,229-230`；`sglang_omni/serve/realtime/projection.py:343-354`；`sglang_omni/models/streaming_cascade/generators.py:70-80,301-323`；`sglang_omni/models/streaming_cascade/base.py:98-108,181-205`；`docs/developer_reference/full_duplex_guide.md:1744`。

## 第 4 步 · 服务器 profile 的修改需要重启

> **一句话：** 把 `max_sessions` 从 16 改为 32 会影响下一次服务器运行；章末追问在回答 A、B 之前，S 创建时能覆盖什么。

### 图上是什么

- 第 1–3 步的构造 session 在这里命名为 S，供下一章接续。回答 A 是它当前的模型输出，下一 prompt 是回答 B 的模型输入，回答 B 是下一个模型输出。Ch. 19 继续使用这些相同记录。
- `launch.yaml` 是保存服务器启动设置的文件，代表服务器 profile，不是第 2、3 步 S 的 Realtime `session.update` 字段。
- 编辑只把 `max_sessions` 从 16 改为 32。`unit_ms=200` 表示服务器按 200 ms 的声音单元确认输入。它计量声音时长，不计量 token，与 `max_new_tokens_per_unit` 无关。`max_output_lead_ms=1000` 允许回答声音最多比实时提前一秒交付。两者都保持不变。
- 箭头表示服务器重启。下一次服务器运行读取修改后的 profile，最多同时有 32 个 session。`other launch settings` 概括本例之外的字段。
- 底部地图同时保留 `SESSION S · REPLY A`、`NEXT PROMPT → REPLY B` 和 `NEXT SERVER RUN`，把两个模型回答及其输入与服务器 profile 分开。
- 末相链条是 `16 → 修改 profile → 重启 → 同时 32 个 session`。这个数值变化不证明输出质量或容量结果。台上最后追问在回答 A、B 之前，S 创建时能覆盖什么。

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

Ch. 19 Step 1 从 open 开始回放同一个 S，时间点早于回答 A、回答 B 和本步重启。Ch. 18 的 session 更新发生在第 2–3 步。Ch. 19 用 `params.nodes.tts.sentence_pause_ms=400` 回答章末问题：S 打开时就是 400 ms 停顿，启动 profile 保持 200 ms，不需要重启。随后继续同一个 A→B 顺序。

来源：`docs/developer_reference/full_duplex_guide.md:1685-1688,1755-1767`；`sglang_omni/models/streaming_cascade/session.py:150-201`。
