## 第 1 步 · 一个 helper，一行一句话

> **一句话：** 应用启动一个 helper 小程序，用 JSON 行说话：请求带编号，回答重复这个编号，job 的通知没有编号。

- helper 是那个管麦克风、键盘、权限和文字插入的 Swift 小程序。
- 应用每发一个请求写一行；helper 每个回答写一行，每个通知也写一行。
- 请求带 `id`，回答重复它，通知没有 `id`。

### 一个进程，两条管道

协议包写得很直接：消息是 JSON-RPC 形状，一行一条，应用写进 helper 的标准输入，helper 写回标准输出；没有 `jsonrpc` 成员，编号是字符串（`Voxt/internal/helper/proto/proto.go:1-35`）。helper 从不发请求，只发回答和通知；有些通知不属于任何请求，比如用户按下绑定键时的 `hotkey.event`（`proto.go:14-18`）。

`Supervisor.Call` 发一个请求并等它的回答，返回结果或错误（`Voxt/internal/helper/helper.go:167-178`）。读取循环按行分流：回答交给同编号的调用，通知按 job 找到调用，`log` 通知进应用日志（`supervise_io.go:9-75`）。标成 `job` 的请求一直跑到 `job.cancel`，中途用带名字的通知回报（`methods.go:9-16`）。

一行由 `MaxLine = 4 << 20` 字节封顶，也就是 4 MiB（`proto.go:31-32`）。更长的行被跳过；超过上限的请求在写出前就被拒绝（`supervise_io.go:47-59`、`:183-186`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 协议版本 | 1 | `proto.Version`，`proto.go:28` |
| 一行上限 | 4 MiB | `MaxLine = 4 << 20`，`proto.go:31-32` |
| 回答的编号 | 请求的 id | `supervise_io.go:14-27` |
| 通知的编号 | 没有 | `supervise_io.go:29-46` |

这四个值在桌面和手机布局里都写在舞台上：协议号和 4 MiB 上限在卡片上，编号在请求和回答行上，通知没有编号。

### 图上没有画

舞台画一个请求、一个回答和一个采集通知。它不画取消 job 的请求、日志通知自己的内容，也不画管道 Swift 那一头；这些只点名，不画出来。

### 接下来

应用发的第一行不是普通请求。第 2 步是那个必须先回答的 hello。

## 第 2 步 · 先说 hello

> **一句话：** 两次运行都发 `helper.hello`；一次 0.4 秒就回答、时钟停住，另一次没有回答、走到 10 秒超时。

- 两次运行都在任何其他请求之前发 `helper.hello`，带协议 1。
- A 运行的答案 0.4 秒就到，时钟停在那里，helper 变成 ready。
- B 运行没有回答，时钟走到 10 秒，应用杀掉它并标成失败。

### 同一个握手的两次运行

`handshake` 建一个受 `HelloTimeout` 限制的 context，调用 `helper.hello`，带上 `Protocol: proto.Version`（`supervise.go:23-25`；`supervise_proc.go:158-161`）。默认是 10 秒（`supervise.go:23-24`）。`HelloParams` 带协议、应用版本和日志级别（`methods.go:77-84`）；`HelloResult` 带 helper 的协议、构建版本、pid、方法清单和设备（`methods.go:86-95`）。

A 运行是正常路径：答案到了，只有协议和 `Version` 不同才会被拒绝（`methods.go:86-88`）；回答成功后状态设为 `Ready`，并记住 hello 里的 pid（`supervise_proc.go:195-210`）。台上的 0.4 秒是构造的回答时间；只有 10 秒上限是真的。

B 运行是另一次、没有回答的运行。hello 没回答之前，其他请求一律返回 `not_initialized`（`methods.go:77-79`）。10 秒的 context 到点后，代码走 deadline 分支，用 `FailHandshake` 杀掉进程（`supervise_proc.go:182-184`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| hello 超时 | 10 秒 | `HelloTimeout`，`supervise.go:23-24` |
| 发出的协议号 | 1 | `proto.Version`，`proto.go:28` |
| A 运行的回答时间 | 0.4 秒 | 构造的示例 |
| A 运行的 pid | 512 | 构造的示例 |
| A 运行的方法 | `capture.*`、`hotkey.*` | `HelloResult.Methods` 的构造摘要，`methods.go:93` |

### 图上没有画

舞台点名了回答里的其他字段（构建版本、方法、设备），但不画它们的值；它们不改变这个时间问题。helper 的设备名、应用版本字符串和日志级别不在图上。

### 接下来

hello 回答后 helper 就开跑了，然后它可能崩。第 3 步是重启预算和越等越久的等待。

## 第 3 步 · 崩一次，等久一点

> **一句话：** 非预期退出让所有还在等的请求失败，应用隔 1 秒、2 秒、4 秒重启，10 分钟里最多 3 次。

- 崩溃把 helper 标成失败，并让正在等的调用失败。
- 应用隔 1 秒、2 秒、4 秒再启动它。
- 10 分钟里允许三次自动重启；第四次崩溃就停在失败，等手动重启。

### 退出、预算和等待

`exited` 关掉进程，让每个还在等的调用返回 `ErrExited`；如果没有别的原因，就把 helper 标成 `FailCrashed`（`supervise_proc.go:232-261`）。故意退出会提前返回，不算崩溃（`supervise_proc.go:245-254`）。

重启预算是 `RestartWindow = 10 分钟` 内的 `MaxRestarts = 3` 次（`supervise.go:26-30`）。每次自动重启前，代码先丢掉窗口外的记录，再看还剩几次（`supervise_proc.go:263-266`）。等待时间是 `min(1 秒 << 已重启次数, 30 秒)`（`supervise_proc.go:267`）：第一次 1 秒，然后 2 秒，然后 4 秒。窗口内第四次崩溃就停在失败，没有定时器；`Restart()` 清空列表并重置预算（`supervise.go:157-181`）。

重启还没到时，`readyProc` 让新调用等新进程，而不是马上失败；已经停止、或者不会重启的 helper 则立刻报错（`supervise.go:279-300`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 自动重启上限 | 3 次 | `MaxRestarts`，`supervise.go:26-27` |
| 窗口 | 10 分钟 | `RestartWindow`，`supervise.go:29-30` |
| 第一次重启前等待 | 1 秒 | `1 << 0`，`supervise_proc.go:267` |
| 第二次 | 2 秒 | `1 << 1` |
| 第三次 | 4 秒 | `1 << 2` |
| 等待上限 | 30 秒 | `min(..., 30 秒)` |
| 比例尺 | 50 像素 = 1 秒 | 两种布局相同 |

计数器在两种布局里是同一个值：第一次崩溃前 `已用重启` 是 0，之后每次安排重启加一，变成 1、2、3；第四次崩溃仍停在 3。

### 图上没有画

第四次崩溃在两种布局里都是 8 像素的标记，30 秒上限写在舞台上，精确的左移公式留在这里。手动 `Restart()`、失败调用各自的错误，以及故意停止为什么不重启，都不画。

### 接下来

崩溃不是进程结束的唯一方式。第 4 步是应用自己要求的停止。

## 第 4 步 · 故意停止

> **一句话：** 故意停止先把 helper 标成 intentional、状态直接设成 stopped，再发 `helper.shutdown`、关输入。两次运行最多等 3 秒：一个 helper 自己退出，从不调 kill；一个 3 秒时还在，于是应用杀掉它再等它退出。两种都不安排重启。

- 停止之前 helper 在跑，也没有标成 intentional。
- Stop 先把它标成 intentional，状态直接设成 stopped，然后才发最多等 1 秒的 `helper.shutdown`，再关掉输入；状态已经写着 stopped 时，helper 进程可能还在跑。
- 两次运行都最多等 3 秒：A 运行里 helper 在 1.2 秒自己退出（构造值），没到上限，所以从不调用 `kill`；B 运行里 3 秒时它还在，应用就杀掉它，再等它退出。两种退出都不算崩溃，也不安排重启。

### 停止的顺序

`Stop` 设 `stopped`，停掉还在等的重启定时器，把进程标成 `intentional`，清掉 `s.proc`，并在和 helper 说话之前就把状态设成 `Stopped`（`supervise.go:183-200`）。状态枚举里没有 `stopping`（`Voxt/internal/helper/helper.go:61-66`）。然后它在 1 秒的 context 下发 `helper.shutdown`，并关掉 helper 的标准输入（`supervise.go:203-206`）。接着它在两件事里选一件：`p.exited` 或 3 秒定时器（`supervise.go:207-212`）。A 运行里 `p.exited` 在 1.2 秒到达（构造值），没到上限，`select` 走这一支，从不调用 `p.kill()`。B 运行里 3 秒定时器先到，代码调用 `p.kill()`，再等 `<-p.exited` 才返回。

因为 `Stop` 已经把 `s.proc` 设成 nil，后来的 `exited` 在 `s.proc != p` 处就返回（`supervise_proc.go:246-249`），走到下面的 intentional 检查之前。所以这条路径不记录失败，也不安排重启。`supervise_proc.go:251-254` 的 intentional 分支是给「进程仍然是当前进程」的情况留的第二道检查。进程真正退出时，还在等的请求仍会返回 `ErrExited`，因为 `exited` 在检查 `s.proc` 之前就关掉了它们（`supervise_proc.go:240-243`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| shutdown 请求上限 | 1 秒 | `supervise.go:203` |
| 等退出 | 3 秒 | `supervise.go:209` |
| A 运行退出时刻 | 1.2 秒 | 构造例，在 3 秒上限以内 |
| 中点时钟 | 0.6 秒 | 构造例（`1.2 ÷ 2`） |
| B 运行被杀时刻 | 3 秒 | `time.After(3 * time.Second)`，`supervise.go:209-211` |
| 状态 | running → stopped | `helper.go:61-66`；`supervise.go:195` |
| intentional | false → true | `supervise.go:191-193` |
| 安排的重启 | 没有 | `supervise_proc.go:246-249` |

两次运行画同一把 0–3 秒的尺：A 的游标停在 1.2 秒，B 的游标走到 3 秒末端才进入 kill 分支。

### 图上没有画

舞台画了进程退出时还在等的请求会失败，但不画 helper 已经在跑的 job 会怎样，也不画取消路径另外的 `CancelGrace`（3 秒）。它画的是停止的握手和两种等待结局，不画 shutdown 回答的内容。

### 接下来

还有一种是没崩、但 helper 也结束的情况：应用自己被更新换掉了。第 5 步是那个检查。

## 第 5 步 · 更新之后

> **一句话：** 更新把更新的 helper 放到磁盘上，所以下次启动前的检查失败，应用不启动 helper，也不重启。

- 每次启动前，应用先问自己的包是不是已经被换掉。
- 更新后答案是「是」，所以它不启动 helper，也不发 hello。
- 状态标成失败并提示重启，没有自动重启；包没被换掉但协议不匹配是另一条分支，提示重新构建。

### 启动前的包检查

`spawn` 在调用 `startProcess` 之前先查 `stale()`（`supervise_proc.go:44-58`）。`Config.Stale` 表示磁盘上的应用已经不是正在跑的那个，因为更新换掉了应用包，连 helper 一起换；这时 supervisor 不启动 helper，用 `FailUpdated` 失败，不重启（`helper.go:152-158`；`supervise_proc.go:44-56`）。

所以更新后的正常路径根本不启动新 helper，也不做握手。舞台画的就是这条：更新、检查、不启动、`FailUpdated`。

协议不匹配是另一条分支。只有已经启动的 helper 在 hello 里报出别的协议号，才会走到 `protocolMismatch`（`supervise_proc.go:191-193`、`:219-228`）。包没被换掉时，它用 `FailProtocol` 杀掉 helper 并提示重新构建（`supervise_proc.go:227`）。如果包在第一次检查之后、答案到达之前这很窄的窗口里才被换掉，同一条分支会走 `FailUpdated`（`supervise_proc.go:223-225`）；这个竞态不是正常路径，图上不画。

两种不匹配结果都设 `noRestart = true`，所以不动自动重启预算（`supervise_proc.go:222-227`）。

### 图上的数字

| 情况 | 应用协议 | 磁盘上的 helper | 结果 |
| --- | --- | --- | --- |
| 更新前 | 1 | 1 | ready |
| 更新后、下次启动 | 1 | 2 | 检查失败：不启动，`FailUpdated`，不重启 |
| 没换包、helper 报 2 | 1 | 2 | 停掉，`FailProtocol`，重新构建 |

三行都用 `proto.Version = 1`（`proto.go:28`）；检查在 `supervise_proc.go:44-55`，不匹配分支在 `supervise_proc.go:191-193`。

### 图上没有画

舞台不画更新怎样换掉应用包、哪个进程先发现、macOS 的重启提示，也不画「已经启动的 helper 在包变旧之后才回答」那个窄竞态。它画的是更新后的正常路径和另一条「没换包但不匹配」的分支。

### 接下来

不重启就不会起 helper。第 37 章回答下一个问题：一个构建好、签好名的 app 怎样复制到很多台 Mac；第 1 步说明更新地址写错一次，装好的 app 怎样再也找不到下一个版本。
