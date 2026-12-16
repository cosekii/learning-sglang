## 第 1 步 · 三样东西要分清

> **一句话：** 这个构造的请求把组好的文字、一个模型名和一把 API key 发给地址选定的同一家服务。

### 图上是什么

- 画面按顺序形成：先出现空的服务框，三张卡再逐一到达，箭头和 `1 + 1 + 1` 的算式最后出现。
- 蓝卡是第 4 章第 8 步交出的原话 “Good morning.”。本章一直用蓝色表示文字内容。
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

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- session 把消息交给语言模型：<code>Voxt/<wbr>internal/<wbr>session/<wbr>headstart.go:349-352</code>。
- 模型名和消息进入请求正文：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:73-85,<wbr>103-104</code>。
- 请求目的地和授权请求头：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:177-211</code>；<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-25,<wbr>38-66</code>。
- session 打开 provider 时读取钥匙：<code>Voxt/<wbr>remote_link.go:189-200</code>。
- 允许空钥匙的预设，包括本机和自定义服务：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.json:6-7,<wbr>14,<wbr>20</code>。

## 第 2 步 · 地址决定目的地

> **一句话：** 只换请求地址，同样三部分可以留在这台 Mac，也可以发到另一台电脑。

### 图上是什么

- 画面按顺序形成：先是顶卡，再是两个地址面板带着主机名到达，然后每个面板显示各自的目的地结果，随后同一张顶卡变蓝、写下选定的地址 `api.example.com` 并指向面板 B，最后出现 `2 · 1` 的计数。
- 顶卡重复第 1 步的文字、模型名和钥匙。两个面板里只换地址。
- 主机名是地址里点名的电脑。面板只画主机名，让这一步专注目的地。
- 地址 A 是 `127.0.0.1`，一个回环地址：它指向这台机器自己。公开的 Ollama 预设是 `http://localhost:11434/v1`，也是本机地址。这个构造面板用 `127.0.0.1`，省略协议、端口和路径。
- 地址 B 是 `api.example.com`，另一台电脑上的构造主机。两个服务都假设能连通。
- 两个面板是二选一。一套配置选定一个地址，所以请求只有一个目的地；Voxt 不会两份都发。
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

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- 地址解析和允许的 URL 形式：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.go:92-138</code>。
- 不做 DNS 查询的回环、内网和本地名分类：<code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:92-117</code>。
- chat 请求使用的解析后地址：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:177-211</code>。
- 发往这个 URL 的 HTTP 请求：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-38,<wbr>63-71</code>。
- Ollama 的公开本机预设和可选钥匙：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.json:6</code>。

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

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- 设置文档和存储边界：<code>Voxt/<wbr>internal/<wbr>settings/<wbr>settings.go:1-5</code>；<code>Voxt/<wbr>internal/<wbr>settings/<wbr>service.go:16</code>。
- provider 字段和不保存的钥匙：<code>Voxt/<wbr>internal/<wbr>settings/<wbr>providers.go:17-28,<wbr>39-43</code>。
- 带种类的钥匙串 account 命名：<code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:35-37</code>。
- 钥匙串服务、访问边界和后台调用要求：<code>Voxt/<wbr>internal/<wbr>secrets/<wbr>secrets.go:1-19,<wbr>34-49</code>。
- 读取钥匙，以及通过标准输入保存：<code>Voxt/<wbr>internal/<wbr>secrets/<wbr>secrets.go:85-117</code>。
- 保存顺序和配置更新：<code>Voxt/<wbr>remote_dialog_controller.go:229-274</code>。
- session 打开连接时读取钥匙：<code>Voxt/<wbr>remote_link.go:189-200</code>。

## 第 4 步 · 哪些配置现在能用

> **一句话：** 用一套配置之前，Voxt 检查它有没有缺 endpoint、模型名、钥匙，或地址不允许；只有 `Missing` 结果为空的那套才会被拿来用。

### 图上是什么

- 画面按顺序形成：`openai`、`ollama`、`deepseek` 三套保存的配置出现，各自显示地址、模型名和钥匙三行，随后显示各自的 `Missing()` 结果，然后出现一行 `Ready()` 按顺序列出 `ollama`、`deepseek`，最后出现 `3 套保存 · 2 套 ready` 的计数。
- `openai` 是真实预设，带基础地址和默认模型，但没存钥匙，而它的服务要求钥匙，所以 `Missing(openai, false)` 是 `key`，不能用。
- `ollama` 是真实预设，带基础地址和模型，且 `keyOptional: true`，所以 `Missing(ollama, false)` 是 `""`，没有钥匙也能用。
- `deepseek` 是真实预设，存了钥匙和模型 `deepseek-v4-pro`，所以 `Missing(deepseek, true)` 是 `""`，能用。
- 红色标记那套被挡住的配置和它的 `key` 结果。这里的红色表示「缺东西」，不是「出错」，也不是「秘密」；钥匙本身保持中性色。
- `Ready()` 按预设顺序留下能用的配置。在这三套里，预设顺序是 `openai`、`ollama`、`deepseek`，所以 `Ready()` 返回 `ollama`，再返回 `deepseek`，把 `openai` 留在外面。

### Missing() 按顺序查什么

`Missing(p, hasKey)` 返回第一样缺的东西；什么都不缺时返回 `""`：

1. **endpoint** —— 预设已知且带基础地址，或配置存了地址。未知的 ID 也落在这里（`!ok`），不会算到钥匙检查上。否则是 `MissingEndpoint`。
2. **model** —— 配置自己的模型名，或预设的默认模型，不为空。否则是 `MissingModel`。
3. **key** —— 存了钥匙，或预设带 `keyOptional`。否则是 `MissingKey`。
4. **address** —— 地址能解析成允许的 URL 形式。否则是 `MissingAddress`。

`Ready(s, hasKey)` 按 `llm.Presets()` 自己的顺序走一遍，留下每个 `Missing` 为 `""` 的配置。它不是预设的 ID 永远不会被返回。

### 代入图上的数

| 要算的量 | 从哪来 | 结果 |
|---|---|---:|
| 图上保存的配置 | 三个真实预设 | 3 |
| `Missing = "key"` | `openai`，没存钥匙，又需要它 | 1 |
| `Missing = ""` | `ollama`（不需要钥匙）和 `deepseek`（存了钥匙） | 2 |
| `Ready()` 的输出 | `ollama`、`deepseek`，按预设顺序 | 2 |

计数只针对这张构造图。Voxt 可以保存更多配置；一套配置也可能因为缺 endpoint、ID 未知、缺模型名或地址不允许而不可用，这一小组没有画出那几种。

### 范围

这一步讲语言模型列表。语音识别列表有同样的可用性想法（`SpeechReady`）和第 3 步的 `asr.<id>` 账户，但它属于语音识别章节。登录 ChatGPT 的路线有自己的可用性规则，不在这一步展开。

### 接下来

只有 `Missing` 为空的配置才会被拿来发请求。下一步把文字和模型名放进请求正文。

### 源码出处

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- `Missing` 检查和四种缺项：<code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:120-143</code>。
- `Ready` 按预设顺序筛配置：<code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:145-157</code>。
- 两个列表共用的 account 命名：<code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:35-37</code>。
- 用同一想法做语音识别可用性：<code>Voxt/<wbr>internal/<wbr>providers/<wbr>speech.go:137</code>。
- 用这三类做的测试：<code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers_test.go:23-37</code>。
- 允许空钥匙的预设（`ollama`、`omlx`）：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.json:6-7</code>。
- 传输前的必需钥匙检查：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:187-190</code>。

## 第 5 步 · 文字和模型名进入正文

> **一句话：** 请求正文指定模型，并在消息列表里装入文字。

### 图上是什么

- 画面按顺序形成：先是两张来源卡和一个空正文，同一张模型名卡移进正文、变成 `model` 字段，同一张文字卡再移进去、变成 `messages` 字段，最后出现没有钥匙的一行。
- 深色的模型名卡和蓝色文字卡重复第 1 步的值。卡在移动时保持身份，虚线框留下它原来的位置。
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

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- 交给后端的已组装消息：<code>Voxt/<wbr>internal/<wbr>session/<wbr>headstart.go:349-352</code>。
- 消息角色和内容、模型名回退和正文字段：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:73-85,<wbr>103-104,<wbr>177-211</code>。
- Chat Completions 路径选择：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>responses.go:33-39</code>。
- JSON 序列化、POST 和内容类型：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-50</code>。
- 钥匙单独进入请求头：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:51-65</code>。

## 第 6 步 · 钥匙进入请求头

> **一句话：** Voxt 把完整钥匙放在 `Authorization` 请求头的 `Bearer` 后面，不放进请求正文。

### 图上是什么

- 画面按顺序形成：左边是钥匙串项目，右边是正文已完成、请求头空着的一次请求；先出现 `Authorization` 标签和 `Bearer` 一词，最后同一把钥匙离开钥匙串卡片、落到请求头的 `Bearer` 后面，钥匙串项目的标题改成「仍然保存着」，虚线槽标出钥匙原来的位置。任何相位里正文都没有钥匙。
- 左卡重复第 3 步构造的钥匙串项目 `llm.demo`。打开语言模型连接时，Voxt 从这个项目读出完整钥匙，所以项目里保留着它。
- `Authorization` 是请求头的名字。`Bearer` 指明认证方案。一个空格分开 `Bearer` 和钥匙。
- 教学图给钥匙打码。真实的请求头值包含完整钥匙，没有省略号，也不是缩短的钥匙。
- 同一次请求还有第 5 步的正文。模型名和消息留在正文里，与这个请求头分开。两部分都发往第 2 步选定的同一个地址。

### 请求头怎么写，空钥匙怎么办

Voxt 用 `"Bearer " + token` 拼出请求头值，再调用 `req.Header.Set`。保存的钥匙本身不含 `Bearer` 和分隔空格。

钥匙为空时不写 `Authorization` 请求头。要求钥匙的预设会在传输前拒绝请求（和第 4 步同一个 `MissingKey` 检查）。允许空钥匙的预设可以不带这个请求头发送。登录令牌路线另有规则，不在本章展开。

### 传输边界

Voxt 向外部服务发出请求后，钥匙串保存并不能把这次发出的钥匙留在 Mac 上。选定的服务收到请求头，请求文字则随正文发出。第 7 步沿路看这两部分，第 8 步看服务器在错误里引用钥匙时发生什么。

### 接下来

这次请求已经完整。下一步看请求在去服务的路上能被读到什么。

### 源码出处

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- session 打开连接时读取钥匙：<code>Voxt/<wbr>remote_link.go:189-200</code>。
- 传输前检查必需钥匙和可选钥匙：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:177-190</code>。
- `Bearer` 前缀、空钥匙行为和请求头位置：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-25,<wbr>51-66</code>。

## 第 7 步 · 明文 HTTP 请求在路上能被读到

> **一句话：** HTTP 不加密就发送同一把钥匙和文字，所以路上能读到两者；HTTPS 把路上内容加密，服务照样读到请求。

### 图上是什么

- 画面按顺序形成：先是同一个请求卡，写着 `Authorization: Bearer sk-…1234` 和 `body: “Good morning.”`；然后出现左右两个面板：左边 `http:// · 没有加密`，右边 `https:// · 已加密`。HTTP 面板里先出现「在路上」和「路上能读到：」，接着是 `header: Bearer sk-…1234`，再是 `body: “Good morning.”`。HTTPS 面板里「在路上」和「路上看到：」带着 `8f 3a 9c 71 …` 和「加密 · 读不懂」出现。随后两个面板都显示「服务照样收到」，计数行显示「路上能读到：http:// 2 · https:// 0」，最后一行写「外部服务：用 https://」。
- 同一个请求卡放在两个面板上方，对照只换地址里的协议：左边 `http://`，右边 `https://`。请求卡写着 `Authorization: Bearer sk-…1234` 和 `body: “Good morning.”`；这一步没有画模型名，两个面板也没有再画一份请求。
- `http:// · 没有加密` 用红色。这里的红色表示路上暴露，不是拒绝或缺项。
- `Authorization: Bearer sk-…1234` 是第 6 步的请求头，`body: “Good morning.”` 是第 5 步的简略正文。走 HTTP 时，这台 Mac 和服务之间的网络能读到这两部分。
- `8f 3a 9c 71 …` 代表 HTTPS 路上的加密字节。两端之间的网络看到的是这些字节，不是钥匙和文字。另一端的服务解开连接后，读到的还是同一个请求。
- `路上能读到：http:// 2 · https:// 0` 数的是请求的两部分（请求头和正文）里有几部分能在路上读到。真实请求使用完整钥匙；图上给它打码。

### 公式

$$
R(\text{scheme}) = \text{路上能读到的请求部分数}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $R$ | 网络路径能读到的请求部分数 | 本步的计数行 |
| $H$ | 带着钥匙的 `Authorization` 请求头 | 第 6 步 |
| $B$ | 带着文字的正文 | 第 5 步 |
| $\text{scheme}$ | 地址协议，`http` 或 `https` | 两个面板 |

### 代入图上的数

| 要算的量 | 算式 | 结果 |
|---|---|---:|
| `http://` 路上能读到的部分 | $H + B = 1 + 1$ | 2 |
| `https://` 路上能读到的部分 | 路上是加密字节 | 0 |

### 传输规则

Voxt 的公开配置指南允许 API key 服务使用 HTTP，并警告：`HTTP sends the API key and text without encryption, so use it only on a network you trust.`（HTTP 不加密就发送 API key 和文字，所以只用在信任的网络里。）外部服务要用 HTTPS。地址解析还拒绝带用户名或密码的 URL；登录令牌路线在这台 Mac 之外要求 HTTPS。本章的配置是 API key 服务，所以 `http://` 和 `https://` 都能通过解析；台上那行规则告诉读者离开这台 Mac 时该选哪个。

把钥匙放进请求头（第 6 步）和给错误打码（第 8 步）都不能给路上加密。HTTPS 保护两端之间的路；目的地服务照样读到钥匙和文字。回环 `http://` 留在这台 Mac（第 2 步）；外部 `http://` 离开时没有加密。

### 接下来

HTTPS 保护了路上。下一步看服务器的错误里引用钥匙时，Voxt 怎么做。

### 源码出处

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- HTTP 明文警告：<code>docs/<wbr>get_started/<wbr>voxt-tutorials/<wbr>byok.md:18</code>；英文：<code>docs/<wbr>get_started/<wbr>voxt-tutorials/<wbr>en/<wbr>byok.md:18</code>。
- 协议规则和地址检查：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.go:103-138</code>；地址测试，包括 API key 服务允许远程 HTTP、拒绝带凭据的地址：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_test.go:272-300</code>。
- 发往该地址的请求头和正文：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-66</code>。

## 第 8 步 · 错误信息把钥匙换成 [key]

> **一句话：** 服务器的错误回复可能引用钥匙；Voxt 在截断前、也在错误存进 session 历史前，把已知秘密换成 `[key]`。

### 图上是什么

- 副标题先定义这个状态：`400 = 服务器不接受这次请求`。画面按顺序形成：左边先出现 `服务器 · 400 回复` 面板，里面是构造的 JSON 正文，消息引用了 `sk-…1234`；接着出现箭头和「截到 300 字节前先换掉钥匙」；然后右边出现 `交回 session 的错误` 面板，写着 `code: llm.bad_request`，`detail` 里的钥匙已经是 `[key]`。一行写「session 历史记下这个错误 · 没有钥匙」，另一行写「非 JSON 错误回复和坏掉的流事件也一样」。
- 服务器的正文是结构化错误回复：`{"error": {"message": "bad header: Authorization: Bearer sk-…1234"}}`。服务器可以引用它收到的任何东西；回显请求头的服务器就把钥匙写进了消息里。
- 箭头表示变换：`hide(raw)` 先把原始回复字节里的每个已知秘密换成 `[key]`，再由 `errorDetail` 取出消息，`clip` 把 detail 截到 300 字节。`hide` 在截断前运行，因为被截掉一半的钥匙已经不再和 `scrub` 要找的完整秘密相同。
- `交回 session 的错误` 是 `Chat` 返回的 `*Error`；它的 `detail` 参数写着 `bad header: Authorization: Bearer [key]`。`Chat` 还会调用 `scrub(err)`，遍历 `err.Params` 里的每个字符串值，把已知秘密换成 `[key]`。
- 最后一行点名同一个 `hide` 覆盖的其他回复形状：非 JSON 错误正文和格式坏掉的流事件。测试 `TestOpenAIErrorsHideKey` 检查结构化 400、HTML 正文和坏流事件，并且带和不带一段把钥匙推到截断边界附近的长前缀都测。
- 教学图给钥匙打码；真实的 `hide` 换掉完整钥匙（以及所有记住的长度至少 4 的令牌）。

### 公式

$$
\text{保留的 detail} = \text{clip}(\text{errorDetail}(\text{hide}(\text{raw})), 300)
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $\text{raw}$ | 服务器 400 回复的原始字节 | 构造的服务器面板 |
| $\text{hide}$ | 在解析或截断前把每个已知秘密换成 `[key]` | 下方源码 |
| $\text{errorDetail}$ | 从结构化错误正文里取出消息 | 下方源码 |
| $\text{clip}(\cdot, 300)$ | 对 bad request 的 detail 最多保留 300 字节 | 下方源码 |
| $\text{保留的 detail}$ | 返回错误和 session 历史里的 `detail` | 右侧面板 |

### 代入图上的数

| 要算的量 | 从哪来 | 结果 |
|---|---|---:|
| 保留 detail 里的秘密数 | 钥匙已换成 `[key]` | 0 |
| detail 字节上限 | 这个 400 走 `clip(detail, 300)` | 300 字节 |

构造的消息很短，300 字节上限不会截到它。上限仍然决定了顺序：隐藏发生在截断前的原始字节上。

### 打码规则

`scrub` 只作用于 `*Error` 值；它遍历 `e.Params` 的值，不处理请求正文或任意字符串。配置的钥匙长度至少 4 字节时会被替换，见过的登录令牌长度至少 4 字节时也会被替换；更短的字符串跳过，免得把普通单词抹掉。`hide` 在 `errorDetail` 和 `clip` 之前对原始回复正文做同样的替换，因此也覆盖非 JSON 正文和格式坏掉的流事件。登录路线上，过期的令牌会被记住，第二次尝试的错误也会被打码。

这不能让明文 HTTP 路变保密（第 7 步），也不会改变服务器已经收到的内容。它限制的是交回的错误和 session 历史留下什么。

### 接下来

错误已经干净了。下一步看服务器拒绝请求里的一个字段时，Voxt 怎么办。

### 源码出处

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- `Chat` 返回 `o.scrub(err)`；`scrub` 替换 `e.Params` 里的已知秘密：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:154-174</code>。
- `hide` 在截断前抹掉秘密：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:140-197</code>。
- 结构化正文提取和 300 字节 detail 截断：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:198-240</code>；<code>Voxt/<wbr>internal/<wbr>llm/<wbr>errors.go:167-204,<wbr>213-222</code>。
- 非 JSON 回复和坏流事件也调用 `hide`：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:352-369,<wbr>387-410</code>。
- 拒绝、错误正文和流式测试情形：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_test.go:241-270</code>。

## 第 9 步 · 去掉被拒的字段再发

> **一句话：** 服务器用 400 拒绝一个字段时，Voxt 去掉错误点名的那部分，重新组正文再发一次，最多三轮。

### 图上是什么

- 画面按顺序形成：带 `model`、`messages`、`stream_options`、`temperature` 的请求正文出现在空服务框旁；第一次发送得到 `400`，点名 `stream_options`；那一行被划掉并标为去掉；第二次发送得到 `200`；最后出现三轮的限制。
- 红色 `400` 是服务器的拒绝。这里的红色表示「拒绝」，不是「秘密」。
- `stream_options` 是图上被去掉的那一个字段。一轮可以去掉不止一个字段：拒绝 `temperature` 时会连 `top_p` 一起去掉，关掉预设的额外正文会一次去掉那个 map 里的所有字段。
- 两个箭头是同一次请求的两次发送，不是两次不同的请求。第二次发送带的正文里没有那个被去掉的字段。

### 放宽循环

`send` 之后，如果错误是 `CodeBadRequest`，Voxt 看错误里的 detail，每一轮去掉一样「东西」，最多三轮：

1. `stream_options` —— 流式请求要带用量，而服务器不接受这个选项。
2. `temperature` / `top_p` —— 只允许默认值的推理模型；这一轮会把两个字段一起去掉。
3. 预设的 `ExtraBody`（例如思考开关）—— 关不掉思考的模型；这一轮去掉整个 map，不管里面有几个字段。
4. 可选图片 —— 不接收图片的模型；这一轮去掉所有图片，不是一张。

然后重新组正文再发一次。如果 detail 没点名这几样，或者第四样也不能去，循环就停，错误照常抛出。去掉 `temperature` 时 `top_p` 一起走；去掉 `stream_options` 后，用量改为估算，不再从服务器读取。

### 代入图上的数

| 要算的量 | 从哪来 | 结果 |
|---|---|---:|
| 这次构造请求去掉的字段 | 一轮里的 `stream_options` | 1 |
| 允许的放宽轮数 | `for range 3` | 3 |

`3` 限制的是*轮数*，不是字段数。一轮可以去掉好几个字段（`temperature` 和 `top_p` 一起，或 `ExtraBody` 里的每个 key），所以去掉的字段数可以超过三个。这张图画的是去一个字段的情形。

### 接下来

服务器现在接受请求了。下一步看回复怎样一段段到达。

### 源码出处

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- 放宽循环、四种情况和轮数上限：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:212-237</code>。
- `temperature` 和 `top_p` 一起去掉：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:203-207,<wbr>226-227</code>。
- 两次发送之间重组正文：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:235-236</code>。
- `ExtraBody` 和思考相关的判断：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:333-343</code>。

## 第 10 步 · 回复以事件流到达

> **一句话：** 流式回复是一串小 data 事件拼成文字；`[DONE]` 或结束原因能结束它，两者都没有、而文字已经发出去时，这次就失败。

### 图上是什么

- 画面按顺序形成：三条文字值逐行到达，每条都从 `choices[0].delta.content` 读出，右边的文字框长成 `Hello there`，再长成 `Hello there.`。接着出现 `[DONE]` 行和 `COMPLETE`。最后是一个标着「如果提前结束」的单独情形，显示既没有 `[DONE]` 也没有结束原因的连接关闭、`FAILED · CodeNetwork`，以及「已经发过文字 → 不重试」。
- 左边的行是简写：每条文字行显示解析器从 `choices[0].delta.content` 读到的值。最后一行是原始的 `[DONE]` data，不是文字内容。完整 payload 是 `{"choices":[{"delta":{"content":"Hel"}}]}`。
- 蓝色是文字内容，和本章其他地方一样。`[DONE]` 用中性色，因为它是记号，不是文字。
- `COMPLETE` 接受两种结束：`[DONE]`，或非空的 `finish_reason`。对照行是唯一的失败情形：两者都没有。

### 怎样读这段流

`readSSE` 把正文切成 Server-Sent Events，把每个事件的 `data` 交给 `readStream`。第一个 `data: [DONE]` 把 `done` 置为真并停止读取；它前面的文字就算完整，即使没有结束原因。其他每个 `data` 是 JSON：`readStream` 把每个 `choices[].delta.content` 追加到文字里，也交给 `OnDelta`；`choices[].finish_reason` 会把回复的结束原因设上。

结束时，只有流既没有 `[DONE]`、也没有结束原因，`readStream` 才返回 `CodeNetwork` 错误，detail 是 `stream ended early`。单有结束原因就是完整的结束，不要求 `[DONE]`。

### 有输出之后的重试

`CodeNetwork` 被标为可重试，但 `Client.Chat` 只在还没发出文字时重试某一次尝试；一旦有输出流出去，就停止重试。有输出之后还要重试，调用方必须把 `RetryPrivateStream` 设成一个函数：它原子地丢弃这段私有的输出，并确认它从没被暴露出去。默认（nil）从不重试已经流出的文字，`TestOpenAIStreamTruncated` 就是发一次请求、在收到一段增量后失败。本章的文字已经在屏幕上，所以对照行写「不重试」。实时清理（`livepolish.go`）是那个可以靠丢弃私有输出来重试的调用方；这条私有路径不在本步。

### 代入图上的数

| 要算的量 | 从哪来 | 结果 |
|---|---|---|
| 文字 | 三个 `delta.content` 值按顺序接起来 | `Hello there.` |
| 完整结束 | `[DONE]` 或非空结束原因 | complete |
| 失败结束 | 两者都没有，且已发过文字 | `CodeNetwork` · 不重试 |

这里的增量是构造的。规则是：文字等于结束前收到的 `choices[].delta.content` 按顺序拼接，结束由 `[DONE]` 或结束原因给出。

### 范围

这一步画 Chat Completions 的流。Responses API 流的事件形状不同，登录路线有自己的流规则；两者都不在这一步。非流式请求改为一次读完整正文，不使用 `[DONE]`。

### 接下来：第 6 章

连接现在有了目的地、正文、授权信息、网络路径、错误打码、对被拒字段的重发，以及读取回复的办法。本章停在已经组装好的 `messages` 列表，没有展开列表内部。第 6 章《文字加工厂》先讲识别结果能进入的三种任务，第 2 步再讲 `messages` 列表里怎样放入固定说明、本次输入和输出约定。

### 源码出处

公开基线：<code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>，路径均相对该仓库。

- 流式入口和请求路径：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:387-395</code>。
- `[DONE]` 停止读取；增量接进文字：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:395-420</code>。
- 结束原因会设上 finish reason，因此也能结束：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:421-423</code>。
- 只有既无 `[DONE]` 又无结束原因才提前结束：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:437-441</code>。
- SSE 分帧和 `data` 提取：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:307-345</code>。
- 文字流出后只发一次请求、不重试：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_test.go:207-215</code>。
- 有输出后客户端停止重试，除非 `RetryPrivateStream` 授权：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>client.go:105-106,<wbr>205-210</code>；字段约定：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>llm.go:79-82</code>。
- 丢弃私有输出后重试的调用方：<code>Voxt/<wbr>internal/<wbr>session/<wbr>livepolish.go:402-410</code>。
- 带 `choices[].delta.content` 的合法流 payload：<code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_test.go:151-155</code>。
