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

### 图上没有画

舞台画一个请求、一个回答和一个采集通知。它不画取消 job 的请求、日志通知自己的内容，也不画管道 Swift 那一头；这些只点名，不画出来。

### 接下来

应用发的第一行不是普通请求。第 2 步是那个必须先回答的 hello。

## 第 2 步 · 先说 hello

> **一句话：** 进程刚启动，应用就发 `helper.hello`，带协议 1，等 10 秒；没有回答就杀掉它并标成失败。

- 任何其他请求之前，应用先发 `helper.hello`。
- 回答带 helper 的协议号、构建版本、pid 和方法清单，然后它才是 ready。
- 10 秒内没有回答，应用就杀掉它，把这次握手标成失败。

### 握手和它的超时

`handshake` 建一个受 `HelloTimeout` 限制的 context，调用 `helper.hello`，带上 `Protocol: proto.Version`（`supervise.go:23-25`；`supervise_proc.go:158-161`）。默认是 10 秒（`supervise.go:23-24`）。`HelloParams` 带协议、应用版本和日志级别（`methods.go:77-84`）；`HelloResult` 带 helper 的协议、构建版本、pid、方法清单和设备（`methods.go:86-95`）。

helper 报的协议和 `Version` 不同，应用就拒绝它（`methods.go:86-88`）。hello 没回答之前，其他请求一律返回 `not_initialized`（`methods.go:77-79`）。超时走 deadline 分支，用 `FailHandshake` 杀掉进程（`supervise_proc.go:182-184`）；协议不同则走 `protocolMismatch`（`supervise_proc.go:185-193`），第 5 步再回来讲。

回答成功后，状态设为 `Ready` 并记住 hello，包括 helper 自己报告的 pid（`supervise_proc.go:195-210`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| hello 超时 | 10 秒 | `HelloTimeout`，`supervise.go:23-24` |
| 发出的协议号 | 1 | `proto.Version`，`proto.go:28` |
| 构建版本 | 一个字符串 | `HelloResult.Version`，`methods.go:91` |
| pid | `HelloResult.PID` | `methods.go:92` |
| 方法清单 | helper 自己报的 | `HelloResult.Methods`，`methods.go:93` |

### 图上没有画

舞台把正常回答和超时画成两个分开的输入。它不画 helper 的设备名、应用版本字符串和日志级别参数；它们在同一条消息里，但对这步的时间问题没有帮助。

### 接下来

hello 回答后 helper 就开跑了，然后它可能崩。第 3 步是重启预算和越等越久的等待。

## 第 3 步 · 崩一次，等久一点

> **一句话：** 非预期退出让所有还在等的请求失败，应用隔 1 秒、2 秒、4 秒重启，10 分钟里最多 3 次。

- 崩溃把 helper 标成失败，并让正在等的调用失败。
- 应用隔 1 秒、2 秒、4 秒再启动它。
- 10 分钟里允许三次自动重启；第四次崩溃就停在失败，等手动重启。

### 退出、预算和等待

`exited` 关掉进程，让每个还在等的调用返回 `ErrExited`；如果没有别的原因，就把 helper 标成 `FailCrashed`（`supervise_proc.go:232-261`）。故意退出会提前返回，不算崩溃（`supervise_proc.go:251-254`）。

重启预算是 `RestartWindow = 10 分钟` 内的 `MaxRestarts = 3` 次（`supervise.go:26-30`）。每次自动重启前，代码先丢掉窗口外的记录，再看还剩几次（`supervise_proc.go:263-266`）。等待时间是 `min(1 秒 << 已重启次数, 30 秒)`（`supervise_proc.go:267`）：第一次 1 秒，然后 2 秒，然后 4 秒。窗口内第四次崩溃就停在失败，没有定时器；`Restart()` 清空列表并重置预算（`supervise.go:157-181`）。

重启还没到时，`readyProc` 让新调用等新进程，而不是马上失败；已经停止、或者不会重启的 helper 则立刻报错（`supervise.go:279-300`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 自动重启上限 | 3 次 | `MaxRestarts`，`supervise.go:26-27` |
| 窗口 | 10 分钟 | `RestartWindow`，`supervise.go:29-30` |
| 第一次重启等待 | 1 秒 | `1 << 0`，`supervise_proc.go:267` |
| 第二次 | 2 秒 | `1 << 1` |
| 第三次 | 4 秒 | `1 << 2` |
| 等待上限 | 30 秒 | `min(..., 30 秒)` |

### 图上没有画

舞台给三次等待用同一把尺（50 像素 = 1 秒），第四次崩溃画成零长度的柱。它不画手动 `Restart()`、30 秒上限，也不画失败调用各自的错误内容。

### 接下来

崩溃不是进程结束的唯一方式。第 4 步是应用自己要求的停止。

## 第 4 步 · 故意停止

> **一句话：** 故意停止先发 `helper.shutdown`，关掉输入，最多等 3 秒再杀，而且不安排重启。

- 停止先把这次退出标成 intentional。
- 它发 `helper.shutdown`，最多等 1 秒，然后关掉 helper 的输入。
- 它最多等 3 秒让进程退出；还不走就杀掉。这些都不算崩溃。

### 停止的顺序

`Stop` 设 `stopped`，停掉还在等的重启定时器，把进程标成 `intentional`，清掉进程和状态，再去和 helper 说话（`supervise.go:183-200`）。然后它在 1 秒的 context 下发 `helper.shutdown`，并关掉 helper 的标准输入（`supervise.go:203-206`）。它等 `p.exited`；3 秒还没到就杀掉进程再等（`supervise.go:207-212`）。

因为 `intentional` 已经设好，`exited` 会在崩溃分支前返回，所以不记录失败，也不安排重启（`supervise_proc.go:251-254`）。shutdown 请求自己的 1 秒上限和退出等待的 3 秒都直接写在 `Stop` 里（`supervise.go:203`、`:209`）。

### 图上的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| shutdown 请求上限 | 1 秒 | `supervise.go:203` |
| 等退出 | 3 秒 | `supervise.go:209` |
| 安排的重启 | 没有 | `supervise_proc.go:251-254` |
| `intentional` | true | `supervise.go:191-193` |

### 图上没有画

舞台不画 helper 正在跑的 job 会怎样，也不画取消路径另外的 `CancelGrace`（3 秒）。它只画停止的握手和退出。

### 接下来

还有一种是没崩、但 helper 也结束的情况：应用自己被更新换掉了。第 5 步是那个检查。

## 第 5 步 · 更新之后

> **一句话：** 更新把更新的 helper 放到磁盘上，于是协议不匹配时应用停掉它、提示重启 Voxt，并且不安排重启。

- 每次启动前，应用先问自己的包是不是已经被换掉。
- 更新后磁盘上的 helper 是新版本的，报协议 2。
- 应用停掉它，标成需要重启，也不自动重启；如果包没被换掉，同样不匹配就提示重新构建 helper。

### 包被换掉和协议不匹配

`spawn` 在启动进程前先查 `stale()`（`supervise_proc.go:44-55`）。`Config.Stale` 表示磁盘上的应用已经不是正在跑的那个，因为更新换掉了应用包，连 helper 一起换；这时 supervisor 不启动 helper，用 `FailUpdated` 失败，不重启（`helper.go:152-158`；`supervise_proc.go:44-56`）。

如果 hello 报出别的协议号，`protocolMismatch` 用同一个检查分支（`supervise_proc.go:191-193`、`:219-228`）。包已被换掉时，它用 `FailUpdated` 杀掉 helper，消息是 `Voxt was updated: restart it to finish the update (the helper on disk is the new version's)`（`supervise_proc.go:213-214`、`:223-225`）。包没被换掉时，它用 `FailProtocol` 杀掉，并提示重新构建 helper（`supervise_proc.go:227`）。两条都设 `noRestart = true`，所以不动自动重启预算（`supervise_proc.go:222-227`）。

### 图上的数字

| 情况 | 应用协议 | helper 协议 | 结果 |
| --- | --- | --- | --- |
| 更新前 | 1 | 1 | ready |
| 更新后 | 1 | 2 | 停掉，`FailUpdated`，不重启 |
| 不是更新但不匹配 | 1 | 2 | 停掉，`FailProtocol`，重新构建 |

三行都用 `proto.Version = 1`（`proto.go:28`）和 `supervise_proc.go:191-193` 的不匹配分支。

### 图上没有画

舞台不画更新怎样换掉应用包、哪个进程先发现，也不画 macOS 的重启提示。它只画两个协议和两种结果。

### 接下来

附录到这里结束。前面的章讲 helper 操作的东西：第 2 章讲快捷键和权限，第 3 章讲麦克风帧，第 10 章讲文件路线，第 23 章讲浮窗，第 29 章讲菜单栏图标——它说明应用还在跑。
