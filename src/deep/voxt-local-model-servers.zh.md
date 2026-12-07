## 第 1 步 · 模型是另一个程序

> **一句话：** Voxt 不把语音模型放进自己的进程：应用里有一个 runtime，负责把 `qwen3_asr_server`（旁边还有 Silero）当成另一个程序启动，再通过 `127.0.0.1` 和它说话；所以冷启动和崩溃都留在服务器那边。

### 图上是什么

- 一个 `VOXT APP` 盒子，里面装着 `RUNTIME`；runtime 负责启动、看管和停止服务器。
- 右边是两个分开的服务器盒子：`SPEECH SERVER`（`qwen3_asr_server`）和 `SILERO VAD`，都通过 `127.0.0.1` 访问。
- 最后出现两个标签：冷启动可能要 `180 秒`；崩掉的是服务器，不是应用。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 180 秒 | 默认启动超时，因为第一次冷加载要编译 Metal 内核 |
| 127.0.0.1 | 服务器监听的地址；每个自己挑一个端口 |
| 一个 | 同时只用一个语音模型；Silero 在旁边跑 |

### 代码里

`Runtime` 的注释写它「看管服务器：每个模型一个，同时一个语音模型，Silero 在旁边」（`Voxt/internal/omni/runtime.go:101-102`）。runtime 在应用进程里；`spawn` 启动一个单独的可执行文件，它标准输出上的第一行是一个 JSON 事件（`Voxt/internal/omni/process.go:57-176`）。默认 `StartTimeout` 是 `180 * time.Second`，因为「第一次冷加载要编译 Metal 内核」（`runtime.go:30`）。`DefaultIdleTimeout` 是 `10 * time.Minute`，`DefaultStallTimeout` 是 `15 * time.Second`（`runtime.go:31-32`），第 4 步会用到。台上的崩溃和时刻是构造的；分开进程和 180 秒上限是真的。

### 接下来

启动这个程序是 runtime 的第一件事：找到它、运行它，等它说自己就绪。

## 第 2 步 · 冷启动一个服务器

> **一句话：** 没有热好的服务器时，应用找到服务器程序，用 `--supervised --port 0` 启动它，等它写回第一行 JSON：一次运行拿到 `ready` 行，交回 host、port、模型和 pid；另一次运行拿到 `failed`，或 180 秒没有一行，就被杀掉。

### 图上是什么

- 一行 `SETUP`：`LOCATE`（`$VOXTNEW_OMNI_RUNTIME`，否则应用包）、`SPAWN`（`--supervised --port 0`，先让出位置最多 5 秒）、`WAIT`（第一行 JSON）；本例没有 draft。
- 两次分开的运行，各有标签：`RUN A` 拿到 `ready` 行（host、port、`model_name`、`server_pid`；台上的 0.4 秒回答是构造的），启动完成；`RUN B` 拿到 `failed`，或 180 秒没有一行，就被杀掉。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 180 秒 | `StartTimeout`：等第一行 ready 的上限 |
| 5 秒 | `BeforeLoad` 的上限，内存预算趁这段时间让出位置 |
| 端口 0 | 服务器自己挑一个空闲端口；ready 行把它报回来 |

### 代码里

`Locate` 先看 `$VOXTNEW_OMNI_RUNTIME`（一个装着 `bin/qwen3_asr_server` 的目录，或者直接给二进制），否则看 `<exe>/../Resources/omni`（`runtime.go:21-26,76-98`）。`spawn` 用 `--supervised --host 127.0.0.1 --port 0 --model-directory <dir> --startup-timeout-s <180>` 加上模型参数运行它（`process.go:57-120`）。`waitReady` 读第一个事件：`ready` 要有端口，并填好 `endpoint{host, port, model, pid}`；`failed` 杀掉并返回原因；别的事件，或 `StartTimeout` 内没有事件，也杀掉（`process.go:140-176`）。`launch` 在 `startProcess` 之前用 5 秒的 context 调 `BeforeLoad`（`runtime.go:69-70`；`server.go:113-121`）。台上画的是冷启动：没有热好的服务器，也没有 draft。一次会话开始时，`Warm` 可以先把服务器启动，所以热好之后的真正使用会跳过这段流程（`runtime.go:337-342`）；带 draft 启动失败时，同一次使用会不带 draft 再试一次（`server.go:155-162`）。这两条分支都不在图上。

### 接下来

启动好的服务器靠租用来使用；换另一个语音模型会把旧的停用。

## 第 3 步 · 同一时间只跑一个语音模型

> **一句话：** 每次使用服务器都算一个租用；第一次租用把它标成忙，最后一次租用开始算空闲。换到另一个语音模型时，旧服务器被停用，等它最后一次用完才停；新的等它排空完，或者等 180 秒排空期限到了再启动。

### 图上是什么

- `MODEL A` 把两次使用画成两个租用，所以它是忙的。
- `switch to B` 把 A 停用：不再接新的使用，并标成正在排空；使用 1 先结束，使用 2 再结束，A 才停。
- `MODEL B` 等 A 停，或者等 180 秒期限，然后启动并变成就绪；旁边一个小 `SILERO VAD` 盒子陪语音模型跑。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 2 → 1 → 0 | A 的租用，随着两次使用结束而减少 |
| 一个 | 同时一个语音模型；拿到 B 就把别的语音模型服务器停用 |
| 排空之后，或 180 秒 | A 停了 B 就启动；到期限 A 还有租用，`waitDrained` 也返回，B 照样启动 |

### 代码里

`acquire` 用模型 id、目录和 draft 给服务器做键（`runtime.go:196-230`）。当 spec 是语音模型时，`acquire` 把别的语音模型服务器从表里删掉、把它们的进程放进排空列表，并调用 `retire("another speech model is in use")`；被停用的服务器会标自己，并在最后一个租用结束时停（`runtime.go:196-230`；`server.go:267-292`）。`waitDrained` 最多等一个启动超时；到 180 秒期限时，即使被停用的服务器还有健康租用，它也返回，`launch` 随后调用 `startProcess`（`server.go:361-377`；`server.go:113-121`），所以「同一时间只跑一个语音模型」有这个例外。租用来自 `server.acquire`：已有活进程就 `leases++`；最后一个 `release` 调 `armIdle`（`server.go:74-112,225-262`）。Silero 是语音模型旁边的第二个 spec；台上的 A／B 名字、0.4 秒和进程号是构造的。

### 接下来

没人换模型时，服务器什么时候自己停？两个时钟回答：空闲时间和沉默的回答。

## 第 4 步 · 服务器自己结束的两种方式

> **一句话：** 两次分开的运行让服务器结束：一次是没人用满 10 分钟，服务器停了；另一次是正在服务的回答沉默 15 秒，被杀了。明确停止时先发 `shutdown` 等 5 秒，再发 SIGTERM 等 3 秒，最后才杀。

### 图上是什么

- `RUN A` 是没人用的时间：横条从最后一次使用走到 10 分钟，然后停掉服务器。
- `RUN B` 是另一个服务器上的沉默回答：三次心跳一相来一次，每次把 15 秒的横条归零。心跳行标着每 250 毫秒一次；横条是距上次心跳的时间，先显示 6 秒，再明确跳到 15 秒，服务器被杀。
- 脚注是明确停止的阶梯：`shutdown` → 5 秒 → SIGTERM → 3 秒 → 杀。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 10 分钟 | `DefaultIdleTimeout`：最后一个租用结束后，没人用多久就停 |
| 250 毫秒 | 服务器在回答行之间的心跳 |
| 15 秒 | `DefaultStallTimeout`：回答沉默这么久，就判服务器卡住 |
| 5 秒、3 秒 | 先等 `shutdown` 5 秒，再等 SIGTERM 3 秒，最后 SIGKILL |

### 代码里

`armIdle` 在最后一个租用之后按 `IdleTimeout` 设定时器；`SetIdleTimeout` 可以改它，负值表示一直留到 `Close`（`runtime.go:164-194`；`server.go:232-262`）。`transcribe` 用 `time.AfterFunc(stall)` 起一个计时器，每读到一行就调 `watch.Reset(stall)`；心跳是一行 `:`，如果超过 stall 还没重置，就取消请求，租用会杀掉进程（`final.go:117-120,140-180`）。`process.stop` 写 `{"command":"shutdown"}`、关掉标准输入，等 `shutdownGrace` = 5 秒；然后 SIGTERM 等 `terminateGrace` = 3 秒；最后 SIGKILL（`process.go:191-215`）。`Unload` 在删模型文件前把它自己的服务器停用。`Close` 停掉仍在 `rt.servers` 里的服务器并等待；它清掉 `rt.draining`，所以已经换走、还在排空的服务器不在这个等待里（`runtime.go:232-246`）。构造的是台上的时刻、0.4 秒的 ready 回答和 A／B 名字；常量和分支是真的。

### 图上没有画

舞台不画 draft 模型、内存预算自己的记账、列出 `Running()` 和 `Processes()` 的 Local models 页面，也不画 `Close` 漏掉排空服务器这一情况；这些留在代码里。

### 接下来

附录到这里结束。前面的章讲这些服务器操作的东西：第 4 章讲识别路线，第 10 章讲文件路线，第 11 章讲模型文件和卸载，第 30 章讲管麦克风的 helper 进程。
