## 第 1 步 · 三样东西要分清

> **一句话：** 这个构造的请求把组好的文字、一个模型名和一把 API key 发给地址选定的同一家服务。

### 图上是什么

- 画面按顺序形成：先出现空的服务框，三张卡再逐一到达，箭头和 `1 + 1 + 1` 的算式最后出现。
- 蓝卡是第 4 章交出的原话 “Good morning.”。本章一直用蓝色表示文字内容。
- 中间的卡是构造的模型 ID `demo-model`。模型名让服务挑选模型；这次请求不会把模型权重上传过去。
- 橙卡是打码的教学 API key。API key 是客户端访问配置服务时出示的密钥。真实请求使用完整钥匙，不是图上的打码形式。
- 三个箭头汇到同一家配置的服务。它们是一次请求的组成部分，不是三次请求。
- `api.example.com` 是构造的外部主机。副标题写明本例的后果：文字和秘密离开这台 Mac。本例假设这套配置有钥匙；一些本机和自定义服务允许钥匙为空。

### 公式

$$
N=T+M+K
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 这里要分清的请求内容种数 | 本步计算 |
| $T$ | 组好的文字内容 | 一个构造的输入 |
| $M$ | 模型名 | 一个构造的 `demo-model` |
| $K$ | API key | 本例配置的一把钥匙 |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| 要分清的请求内容 | $1+1+1$ | 3 种 |

这里数的是内容种类，不是字节数、费用或耗时。endpoint 决定目的地，不是请求里的第 4 种内容。

### 请求边界

`partRequest` 把消息列表交给后端。`OpenAI.body` 把消息列表和模型名写进 JSON 正文，`OpenAI.send` 把非空钥匙写进 HTTP `Authorization` 请求头。后面几步逐一展开。

本章先走普通的 OpenAI 兼容 Chat Completions 路线。Voxt 也支持 Responses API 和登录 ChatGPT 的路线；它们的不同字段不放进这个开场例子。

### 接下来

三样东西有一个目的地。下一步比较本机地址和另一台电脑上的地址。

### 源码出处

公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`，路径均相对该仓库。

- session 把消息交给语言模型：`Voxt/internal/session/headstart.go:349-352`。
- 模型名和消息进入请求正文：`Voxt/internal/llm/openai.go:73-85,103-104`。
- 请求目的地和授权请求头：`Voxt/internal/llm/openai.go:177-211`；`Voxt/internal/llm/openai_http.go:22-25,38-66`。
- session 打开 provider 时读取钥匙：`Voxt/remote_link.go:189-200`。
- 允许空钥匙的预设，包括本机和自定义服务：`Voxt/internal/llm/presets.json:6-7,14,20`。

## 第 2 步 · 地址决定目的地

> **一句话：** 只换请求地址，同样三部分可以留在这台 Mac，也可以发到另一台电脑。

### 图上是什么

- 画面按顺序形成：先是顶卡，再是两个地址面板带着主机名到达，然后每个面板显示各自的目的地结果，地址 B 被选定，最后出现 `2 · 1` 的计数。
- 顶卡重复第 1 步的文字、模型名和钥匙。两个面板里只换地址。
- 主机名是地址里点名的电脑。面板只画主机名，让这一步专注目的地。
- 地址 A 是 `127.0.0.1`，一个回环地址：它指向这台机器自己。公开的 Ollama 预设是 `http://localhost:11434/v1`，也是本机地址。这个构造面板用 `127.0.0.1`，省略协议、端口和路径。
- 地址 B 是 `api.example.com`，另一台电脑上的构造主机。两个服务都假设能连通。
- 箭头是二选一。一套配置选定一个地址，所以请求只有一个目的地；Voxt 不会两份都发。
- 两个例子都带着钥匙，好让对照只变地址。允许空钥匙的本机服务可以不带钥匙。

### 代入图上的数

| 要算的量 | 从哪来 | 结果 |
|---|---|---:|
| 候选地址 | 两个构造面板 | 2 |
| 一套配置的目的地 | 一个被选定的地址 | 1 |

这些计数只描述这张图，不是 Voxt 的上限。Voxt 可以保存更多配置。

### 地址边界

外部地址意味着文字和配置的钥匙会离开这台 Mac。回环地址让 HTTP 交换留在这台 Mac；这不表示模型跑在 Voxt 进程里，本机模型服务器是一个单独的程序。

Voxt 还区分互联网目的地、内网目的地和本地名目的地。这个分类不做 DNS 查询。这些额外地址类别不在两格对照里。内网地址仍然可能离开这台 Mac。

### 接下来

地址选定目的地。下一步打开一套配置，看 Voxt 从哪里拿到完整钥匙。

### 源码出处

公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`，路径均相对该仓库。

- 地址解析和允许的 URL 形式：`Voxt/internal/llm/presets.go:92-138`。
- 不做 DNS 查询的回环、内网和本地名分类：`Voxt/internal/providers/providers.go:92-117`。
- chat 请求使用的解析后地址：`Voxt/internal/llm/openai.go:177-211`。
- 发往这个 URL 的 HTTP 请求：`Voxt/internal/llm/openai_http.go:22-38,63-71`。
- Ollama 的公开本机预设和可选钥匙：`Voxt/internal/llm/presets.json:6`。

## 第 3 步 · 设置与钥匙串

> **一句话：** Voxt 把配置的地址、模型名和完整 API key 分开保存，钥匙串项目的名字还带着种类。

### 图上是什么

- 画面按顺序形成：先是两个空框，配置名、地址、模型名逐一进入设置框，随后出现「这里没有 API key」一行，最后钥匙串项目得到名字和完整钥匙，再出现两条推导和访问边界。
- `demo` 是构造的配置 ID。保存的设置包含构造的地址和模型名，不包含 API key。
- 钥匙串是 Mac 的密码存放处。Voxt 在登录钥匙串里使用 generic-password 项目，服务名为 `VoxtNew`。
- 项目的 account 名是 `llm.demo`：`llm` 表示语言模型配置，`demo` 是配置 ID。真实项目保存完整钥匙，只有教学图会打码。
- 第二条推导画出语音一侧：语音识别配置使用 `asr.<id>`。两个列表可以共用同一个 ID（例如预设 `openai` 两边都有），所以 `llm.openai` 和 `asr.openai` 是两个不同的钥匙串项目，各有各的钥匙。
- 最后几行写明访问边界：以这个用户身份运行的任何进程都能读取钥匙，不会再弹窗询问。这个项目并非只允许 Voxt 读取。

### 项目名怎么来

Voxt 把种类和 ID 用一个点连起来：

`Account(kind, "demo") = kind + "." + "demo"`

- 语言模型配置：`llm. + demo = llm.demo`。
- 语音识别配置：`asr. + demo = asr.demo`。

种类写进名字，两类就不会互相覆盖。打开语音连接时 Voxt 读 `asr.<id>`；打开语言模型连接时读 `llm.<id>`。

### 设置存在哪里

设置是版本化的 JSON 文档，存在 store 的 `documents` 表里，键为 `settings:app`，不是单独的 `settings.json` 文件。provider 条目包含 `id`、可选的 `endpoint`、可选的 `model` 和生成设置，没有 API key 字段。

在对话框里保存新输入的钥匙时，Voxt 先写钥匙串项目，再更新配置。`Set` 通过标准输入把秘密交给 `/usr/bin/security`，不把它放进进程参数。

### 读取和访问边界

打开语言模型连接时，Voxt 在后台读取 `llm.<id>`，再把完整钥匙交给 provider 客户端。项目不存在时读到空钥匙。后面的步骤会继续跟踪这把钥匙进入请求的位置。

钥匙串项目没有应用访问列表。`/usr/bin/security` 工具以及同一用户的其他进程都能读取它，不会弹窗。因此，钥匙串不能防止已经以这个用户身份运行的其他进程读到钥匙。

### 接下来

保存的配置提供地址和模型名，钥匙串提供钥匙。下一步看哪些保存的配置现在能用。

### 源码出处

公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`，路径均相对该仓库。

- 设置文档和存储边界：`Voxt/internal/settings/settings.go:1-5`；`Voxt/internal/settings/service.go:16`。
- provider 字段和不保存的钥匙：`Voxt/internal/settings/providers.go:17-28,39-43`。
- 带种类的钥匙串 account 命名：`Voxt/internal/providers/providers.go:35-37`。
- 钥匙串服务、访问边界和后台调用要求：`Voxt/internal/secrets/secrets.go:1-19,34-49`。
- 读取钥匙，以及通过标准输入保存：`Voxt/internal/secrets/secrets.go:85-117`。
- 保存顺序和配置更新：`Voxt/remote_dialog_controller.go:229-274`。
- session 打开连接时读取钥匙：`Voxt/remote_link.go:189-200`。

## 第 4 步 · 哪些配置现在能用

> **一句话：** 用一套配置之前，Voxt 检查它有没有缺地址、模型名、钥匙，或地址不允许；什么都不缺的才拿出来用。

### 图上是什么

- 画面按顺序形成：三套保存的配置先按名字出现，各自显示地址、模型名和钥匙三行，随后出现状态，最后出现 `3 套保存 · 2 套 ready · 1 套缺钥匙` 的计数。
- `demo` 是构造的外部配置。它有地址和模型名，但没存钥匙，而它的服务要求钥匙，所以不能用。
- `ollama` 是构造的本机配置。它没有钥匙，但它的预设允许空钥匙，所以没有钥匙也能用。
- `office` 是存了钥匙的构造外部配置，所以能用。
- 红色标记那套被挡住的配置。这里的红色表示「缺东西」，不是「出错」，也不是「秘密」；钥匙本身在这一步保持中性色。
- `Ready()` 只留下能用的配置，并按预设自己的顺序列出，不按保存顺序。

### Missing() 按顺序查什么

`Missing(p, hasKey)` 返回第一样缺的东西；什么都不缺时返回 `""`：

1. **endpoint** —— 预设带基础地址，或配置存了地址；否则是 `MissingEndpoint`。
2. **model** —— 配置自己的模型名，或预设的默认模型，不为空；否则是 `MissingModel`。
3. **key** —— 存了钥匙，或预设标了 `keyOptional`；否则是 `MissingKey`。
4. **address** —— 地址能解析成允许的 URL 形式；否则是 `MissingAddress`。

`Ready(s, hasKey)` 按预设顺序走一遍，留下每个 `Missing` 为 `""` 的配置。图上的顺序是预设顺序，所以本机的 `ollama` 即使保存得更晚，也可能排在某个外部配置前面。

### 代入图上的数

| 要算的量 | 从哪来 | 结果 |
|---|---|---:|
| 图上保存的配置 | 三张构造卡 | 3 |
| 能用的配置 | `demo` 被挡，`ollama` 和 `office` 通过 | 2 |
| 缺钥匙的配置 | 只有 `demo` | 1 |

计数只针对这张构造图。Voxt 可以保存更多配置；一套配置也可能因为缺 endpoint、缺模型名或地址不允许而不可用，这一小组没有画出那几种。

### 范围

这一步讲语言模型列表。语音识别列表有同样的可用性想法（`SpeechReady`）和第 3 步的 `asr.<id>` 账户，但它属于语音识别章节。登录 ChatGPT 的路线有自己的可用性规则，不在这一步展开。

### 接下来

只有能用的配置才会被拿来发请求。下一步把文字和模型名放进请求正文。

### 源码出处

公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`，路径均相对该仓库。

- `Missing` 检查和四种缺项：`Voxt/internal/providers/providers.go:120-143`。
- `Ready` 按预设顺序筛配置：`Voxt/internal/providers/providers.go:145-157`。
- 两个列表共用的 account 命名：`Voxt/internal/providers/providers.go:35-37`。
- 用同一想法做语音识别可用性：`Voxt/internal/providers/speech.go:137`。
- 允许空钥匙的预设（`ollama`、`omlx`）：`Voxt/internal/llm/presets.json:6-7`。
- 传输前的必需钥匙检查：`Voxt/internal/llm/openai.go:187-190`。

## 第 5 步 · 文字和模型名进入正文

> **一句话：** 请求正文指定模型，并在消息列表里装入文字。

### 图上是什么

- 画面按顺序形成：先是两张来源卡和一个空正文，模型名进入 `model` 字段，文字再进入 `messages` 字段，最后出现没有钥匙的一行。
- 深色的模型名卡和蓝色文字卡重复第 1 步的值。箭头指向接收它们的字段。
- 正文是请求的主要内容。`model` 是 `demo-model`；`messages` 的简略消息列表里有 “Good morning.”。
- 橙色一行说明 API key 不在这个正文里。下一步画出它单独的位置。
- 方括号和省略号表示构造的简略正文，不是完整 JSON。生成参数和其他请求设置都省略了。

### 请求怎样组成

`partRequest` 提供已经组装好的 `llm.Request.Messages` 列表。本章不组装这个列表；第 6 章讲其中的角色、指令和清理输入。

在普通的 OpenAI 兼容 Chat Completions 路线上，`chat` 使用请求里的模型名；为空时用配置的默认模型。`body` 复制每条消息的 `role` 和 `content`，再把 `model` 和 `messages` 写进一个 map。其他请求设置可以向这个 map 添加字段。

`send` 把这个 map 序列化成 JSON，使用 HTTP `POST`，并设置 `Content-Type: application/json`。目的地是解析后的基础地址加 `/chat/completions`。API key 不在这个 map 里。

### 范围

图中只讲 Chat Completions。Voxt 的 Responses API 会转换出不同正文，登录路线另有规则。这些替代路线和所有生成字段都不在本步展开。

### 接下来

文字和模型名已经进入正文字段。下一步附上钥匙串里的钥匙，但不把它放进消息内容。

### 源码出处

公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`，路径均相对该仓库。

- 交给后端的已组装消息：`Voxt/internal/session/headstart.go:349-352`。
- 消息角色和内容、模型名回退和正文字段：`Voxt/internal/llm/openai.go:73-85,103-104,177-211`。
- Chat Completions 路径选择：`Voxt/internal/llm/responses.go:33-39`。
- JSON 序列化、POST 和内容类型：`Voxt/internal/llm/openai_http.go:22-50`。
- 钥匙单独进入请求头：`Voxt/internal/llm/openai_http.go:51-65`。

## 第 6 步 · 钥匙进入请求头

> **一句话：** Voxt 把完整钥匙放在 `Authorization` 请求头的 `Bearer` 后面，不放进请求正文。

### 图上是什么

- 画面按顺序形成：左边是钥匙串项目，右边是正文已完成、请求头空着的一次请求；先出现 `Authorization` 标签和 `Bearer` 一词，最后钥匙从钥匙串飞进请求头。任何相位里正文都没有钥匙。
- 左卡重复第 3 步构造的钥匙串项目 `llm.demo`。打开语言模型连接时，Voxt 从这个项目读出完整钥匙。
- `Authorization` 是请求头的名字。`Bearer` 指明认证方案。一个空格分开 `Bearer` 和钥匙。
- 教学图给钥匙打码。真实的请求头值包含完整钥匙，没有省略号，也不是缩短的钥匙。
- 同一次请求还有第 5 步的正文。模型名和消息留在正文里，与这个请求头分开。两部分都发往第 2 步选定的同一个地址。

### 请求头怎么写，空钥匙怎么办

Voxt 用 `"Bearer " + token` 拼出请求头值，再调用 `req.Header.Set`。保存的钥匙本身不含 `Bearer` 和分隔空格。

钥匙为空时不写 `Authorization` 请求头。要求钥匙的预设会在传输前拒绝请求（和第 4 步同一个 `MissingKey` 检查）。允许空钥匙的预设可以不带这个请求头发送。登录令牌路线另有规则，不在本章展开。

### 传输和错误边界

Voxt 向外部服务发出请求后，钥匙串保存并不能把这次发出的钥匙留在 Mac 上。选定的服务收到请求头，请求文字则随正文发出。

Voxt 的公开配置指南允许 API key 服务使用 HTTP，同时警告 HTTP 会明文传输 API key 和文字。外部服务应使用 HTTPS。把钥匙放进请求头以及给错误打码，都不能让 HTTP 加密。

服务可能在错误响应里复述钥匙。`Chat` 调用 `scrub`，把结构化错误参数里的已知秘密替换成 `[key]`。这样，Voxt 把错误记进 session 历史时，可以减少留下的秘密。

### 接下来

这次请求已经完整。下一步看服务器拒绝其中一个字段时，Voxt 怎么办。

### 源码出处

公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`，路径均相对该仓库。

- session 打开连接时读取钥匙：`Voxt/remote_link.go:189-200`。
- 传输前检查必需钥匙和可选钥匙：`Voxt/internal/llm/openai.go:177-190`。
- `Bearer` 前缀、空钥匙行为和请求头位置：`Voxt/internal/llm/openai_http.go:22-25,51-66`。
- HTTP 明文警告：`docs/get_started/voxt-tutorials/byok.md:17-19`；英文：`docs/get_started/voxt-tutorials/en/byok.md:17-19`。
- 错误打码：`Voxt/internal/llm/openai.go:154-174`；拒绝、错误正文和流式情形：`Voxt/internal/llm/openai_test.go:241-269`。

## 第 7 步 · 去掉被拒的字段再发

> **一句话：** 服务器用 400 拒绝一个字段时，Voxt 去掉那个字段，重新组正文再发一次，最多去掉三个字段。

### 图上是什么

- 画面按顺序形成：带 `model`、`messages`、`stream_options`、`temperature` 的请求正文出现在空服务框旁；第一次发送得到 `400`，点名 `stream_options`；那一行被划掉并标为去掉；第二次发送得到 `200`；最后出现最多三个字段的限制。
- 红色 `400` 是服务器的拒绝。这里的红色表示「拒绝」，不是「秘密」。
- `stream_options` 是图上被去掉的那一个字段。同一条规则还能去掉 `temperature`／`top_p`、预设的额外正文，或可选的图片，一次去掉一样。
- 两个箭头是同一次请求的两次发送，不是两次不同的请求。第二次发送带的正文里没有那个被去掉的字段。

### 放宽循环

`send` 之后，如果错误是 `CodeBadRequest`，Voxt 看错误里的 detail，一次去掉一样，每样最多一次，最多三轮：

1. `stream_options` —— 流式请求要带用量，而服务器不接受这个选项。
2. `temperature` / `top_p` —— 只允许默认值的推理模型。
3. 预设的 `ExtraBody`（例如思考开关）—— 关不掉思考的模型。
4. 可选图片 —— 不接收图片的模型。

然后重新组正文再发一次。如果 detail 没点名这几样，或者第四样也不能去，循环就停，错误照常抛出。去掉 `stream_options` 后，用量改为估算，不再从服务器读取。

### 代入图上的数

| 要算的量 | 从哪来 | 结果 |
|---|---|---:|
| 这次构造请求去掉的字段 | 只有 `stream_options` | 1 |
| 允许的放宽次数 | `for range 3` | 3 |

`3` 是四种情况合起来的上限，不是每种各试三次。这张图画的是去一个字段的情形；别的请求可能去掉另一个字段。

### 接下来

服务器现在接受请求了。下一步看回复怎样一段段到达。

### 源码出处

公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`，路径均相对该仓库。

- 放宽循环、四种情况和上限：`Voxt/internal/llm/openai.go:212-237`。
- 放宽前的 `CodeBadRequest` 检查：`Voxt/internal/llm/openai.go:216-221`。
- 两次发送之间重组正文：`Voxt/internal/llm/openai.go:235-236`。
- `ExtraBody` 和思考相关的判断：`Voxt/internal/llm/openai.go:333-343`。

## 第 8 步 · 回复以事件流到达

> **一句话：** 流式回复是一串小 `data` 事件拼成文字，最后的 `[DONE]` 结束它；在 `[DONE]` 之前停下的流是截断错误，会重试。

### 图上是什么

- 画面按顺序形成：事件行逐行到达，每条 `data` 行带着一段文字增量，右边的文字框长成 `Hello there`，再长成 `Hello there.`；结束行先显示断掉的连接和 `TRUNCATED · 会重试`，再变回 `[DONE]` 行和 `COMPLETE`。
- 蓝色文字框重复本章的意思：蓝色是文字内容。每段增量都接到同一段文字后面。
- `[DONE]` 是服务说的「这段回复结束了」的记号。`COMPLETE` 表示流到达了它。
- 断掉的那一行是对照：同一段流，但连接在 `[DONE]` 之前关闭，也没有发结束原因。

### 怎样读这段流

`readSSE` 把正文切成 Server-Sent Events，把每个事件的 `data` 交给 `readStream`。第一个 `data: [DONE]` 把 `done` 置为真并停止读取。其他每个 `data` 是 JSON：它的 `choices[].delta.content` 追加到文字里，也交给 `OnDelta`，所以 app 能边收边显示。

流在没有 `[DONE]`、也没有结束原因时结束，`readStream` 会返回 `CodeNetwork` 错误，detail 是 `stream ended early`，并标为可重试。这就是 `TRUNCATED` 状态：文字不完整，所以 Voxt 不把它当成完整回答。带 `[DONE]` 或带结束原因结束的流，才算完整。

### 代入图上的数

| 要算的量 | 从哪来 | 结果 |
|---|---|---|
| 文字 | 三段增量按顺序接起来 | `Hello there.` |
| 正常结束 | `data: [DONE]` | complete |
| 提前结束 | 没有 `[DONE]`，没有结束原因 | truncated · 会重试 |

这里的增量是构造的。规则是：文字等于流结束前收到的增量按顺序拼接，只有 `[DONE]` 或结束原因才让这段拼接算完整。

### 范围

这一步画 Chat Completions 的流。Responses API 流的事件形状不同，登录路线有自己的流规则；两者都不在这一步。非流式请求改为一次读完整正文，不使用 `[DONE]`。

### 接下来：第 6 章

连接现在有了目的地、正文、授权信息、对被拒字段的重发，以及读取回复的办法。本章停在已经组装好的 `messages` 列表，没有展开列表内部。第 6 章《文字加工厂》讲这个列表里的角色、指令、清理输入和输出约定。

### 源码出处

公开基线：`sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`，路径均相对该仓库。

- 流式入口和请求路径：`Voxt/internal/llm/openai.go:387-395`。
- `[DONE]` 停止读取；增量接进文字：`Voxt/internal/llm/openai.go:395-418`。
- 没有 `[DONE]`、没有结束原因的提前结束：`Voxt/internal/llm/openai.go:432-444`。
- SSE 分帧和 `data` 提取：`Voxt/internal/llm/openai_http.go:307-345`。
- 是否走流式（`req.OnDelta != nil`）和登录路线总是流式：`Voxt/internal/llm/openai.go:196-200`。
- 留给第 6 章的消息组装：`Voxt/internal/session/headstart.go:349-352`。
