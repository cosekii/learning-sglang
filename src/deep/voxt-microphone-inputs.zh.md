## 第 1 步 · helper 挑一个输入

> **一句话：** helper 先按你排的顺序试麦克风，再试系统默认；第一段声音到达前，你说的话不会被听见。

### 图上是什么

- `输入 · 你的顺序` 列出 USB 麦克风、AirPods，最后是默认输入。这个顺序就是 `audio.devices`，你排好的偏好列表（`Voxt/docs/settings.md:140`）。
- helper 一个一个试，第一个起得来的成为 `选中的输入`。这里选的是 USB 麦克风，回退为「没有」。
- 时间线从请求开始（`t = 0`）。`capture.started` 和第一段声音在 200–400 毫秒后到达，这时才开始听见说话。
- 超过 400 毫秒，浮窗显示「正在启动麦克风…」。脚注写出记录里见过最慢的一次：5.9 秒，当时正在加载三个模型。

### 图上的数字

| 数值 | 意思 |
|---|---|
| 200–400 毫秒 | 正常情况下请求到第一段声音（`startMs`） |
| 400 毫秒 | 浮窗「正在启动麦克风…」出现的时刻（`session.WaitMic`） |
| 5.9 秒 | 见过最慢的启动：应用刚起的第一个会话，三个模型在加载，交换分区用了 90% |

### 代码里

`capture.start` 收 `devices`，就是按你顺序排的 Core Audio UID；它一个一个试，最后才用默认输入（`Voxt/docs/helper-protocol.md` §capture.start）。回退时，`capture.started` 用 `fellBack` 和 `fallbackReason` 说出来（`helper-protocol.md` §4）。一个输入都起不来是 `device_unavailable`；麦克风没被允许是 `permission_denied`，macOS 还没问过时，任务会等你的回答（`helper-protocol.md` §capture.start、§2）。`capture.started` 跟着第一段声音发出，在请求后 200–400 毫秒；应用把 `firstFrameMs` 写进日志，超过 1 秒报警告，超过 0.4 秒显示浮窗提示（`helper-protocol.md` §capture.start）。偏好列表是 `audio.devices`，默认 `[]`，也就是系统输入（`settings.md:140`）。

### 接下来

输入选好以后，一次录音停下，引擎会怎样？

## 第 2 步 · 停下的引擎留着

> **一句话：** 停下只关输入，引擎准备好留着；下一次在同一输入录音，约 280 毫秒就启动，不用花 370–450 毫秒新造一个。

### 图上是什么

- 录音时，引擎卡写「引擎在录音」，输入开着，麦克风灯亮着。
- 停下以后，卡片写「引擎停住并保持准备」，输入关闭，麦克风灯灭。
- 下一次在同一输入、同样绑定录音，启动的是同一个引擎：停住的引擎条约 280 毫秒。
- 新造一个引擎要 370–450 毫秒，旁边并排画出来作对照。
- 配置一变，准备好的引擎就被丢掉，所以复用不是承诺。

### 图上的数字

| 数值 | 意思 |
|---|---|
| 约 280 毫秒 | 停住的引擎到第一个缓冲区 |
| 370–450 毫秒 | 新造引擎到第一个缓冲区 |
| 1 个输入 | 只有同一输入、同样绑定时才复用这个引擎 |

### 代码里

录音时输入开着，麦克风指示灯亮着。停下或取消的录音，会让引擎停住并保持准备，而不是继续跑（`helper-protocol.md` §capture.start）。这样输入关闭，麦克风指示灯也灭。下一次在同一输入、同样绑定的 `capture.start`，启动的就是这个引擎：约 280 毫秒到第一个缓冲区，新造要 370–450 毫秒。配置一变就丢掉引擎；启动失败的会换成一个新引擎（`helper-protocol.md` §capture.start）。

### 接下来

蓝牙耳机在两次录音之间会睡着。Voxt 怎样让它保持醒着？

## 第 3 步 · 让蓝牙输入保持醒着

> **一句话：** 打开保持后，一个 IOProc 让快的蓝牙输入继续跑着，但所有声音流都关掉，下一次录音就不会从耳机的安静开头开始。

### 图上是什么

- 没有保持时，AirPods Pro 的例子里开头 100 毫秒是说话声，接着 500 毫秒是零。
- 有保持时，同一个输入继续跑着，所有流都关掉，不读声音，麦克风也不在使用中。
- 保持规则：输入要在 44.1 kHz 或更高；听写要 20 秒；图上画 15 秒。
- 保持会在到期、输入出错、睡眠或 helper 退出时结束。

### 图上的数字

| 数值 | 意思 |
|---|---|
| 44.1 kHz | 保持覆盖的最低采样率 |
| 100 毫秒 | 坏的 AirPods 录音开头的一小段说话声 |
| 500 毫秒 | 没有持有时紧跟着的零 |
| 20 秒 | 听写要的保持时长；图上是 15 秒 |

### 代码里

给了正的 `holdSeconds`，停下时还会保持一个 44.1 kHz 或更高的蓝牙输入（`helper-protocol.md` §capture.start）。`InputHold` 让一个 IOProc 留在输入上，通过 `kAudioDevicePropertyIOProcStreamUsage` 把所有流关掉，并在引擎停下之前启动。设备就这样继续跑着，但没人读声音，麦克风也不在使用中。AirPods Pro 上，隔 5 秒或 15 秒再录，开头是 100 毫秒，然后约半秒的零（#4909）。如果有个 IOProc 没法把流全关掉，就不会启动它，因为那会让麦克风一直开着。听写时 Go 发 20 秒，会议不发这个字段；保持也会在到期、输入出错、睡眠或 helper 退出时结束（`helper-protocol.md` §capture.start）。图上 15 秒是构造的演示，不是默认值。

### 接下来

如果输入突然没声音，或者设备被拔掉呢？

## 第 4 步 · 没声音，或者设备没了

> **一句话：** 同一段录音的 `silentEngines` 从 0 走到 1、2、3：重建、换默认输入、结束。另一段录音的 USB 设备消失后，先试列表里下一个，再试默认；都起不来就以 `deviceLost` 结束。

### 图上是什么

- A 段是一段 USB 麦克风上的录音。记录上写 `silentEngines`、`输入`、`结果`：`0 · USB · 录音` → `1 · USB · 重建 1` → `2 · 默认 · 重建 2` → `3 · — · 结束`。
- 1.2 秒没声音，看门狗就把 `silentEngines` 加一。到 1 在 USB 上重建；到 2 换到默认输入；到 3 结束任务。收到声音就把计数归零。
- 怎么结束取决于从头有没有声音：一直没有是 `device_unavailable`，否则交回已有录音，原因 `noCallback`。
- B 段是另一段 USB 麦克风上的录音（它已经收到过声音）。USB 消失以后，设备记录走 `USB 没了 → 列表里下一个（AirPods，没起来）→ 默认（没起来）→ 结束：deviceLost`。
- 两条规则：跟着默认输入录音的，会跟着新的默认走；选定某个输入录音的，只要它连着就一直用它。

### 图上的数字

| 数值 | 意思 |
|---|---|
| 1.2 秒 | 多久没声音，看门狗就开始重建 |
| 0→1→2→3 | A 段三次没声音引擎后的 `silentEngines` |
| 1 | 第一次没声音：在用户顺序的输入上重建，这里是 USB |
| 2 | 第二个没声音的引擎：换成默认输入上的 |
| 3 | 第三次没声音：结束任务 |

### 代码里

引擎 1.2 秒没声音，看门狗就重建它（`helper-protocol.md` §capture.start）。`NoAudioEscalation.silentEngine()` 把 `silentEngines` 加一，在 1 返回 `.order`，在 2 返回 `.default`，大于 2 返回 `.end`；`engineHeard()` 把它归零（`Voxt/helper/Sources/VoxtNewHelperKit/CaptureSource.swift:151-178`；`Voxt/helper/Tests/VoxtNewHelperKitTests/NoAudioEscalationTests.swift:10-28`）。第一个缓冲区之前的每次重建都算一次没声音，收到声音就把计数清零。到 `.end` 时，`restart` 结束任务：从头就没有声音是 `device_unavailable`，否则交回已有的录音，原因 `noCallback`（`Voxt/helper/Sources/VoxtNewHelper/Capture.swift:586-591`；`helper-protocol.md` §capture.start）。

B 段是另一段录音，它的引擎已经收到过声音，所以设备消失触发的重启不算进没声音计数。正在用的设备消失时，`restartOrder(devices, current, gone: true)` 丢掉已经不在的当前设备，按用户顺序列出 `devices` 里剩下的设备，最后跟默认输入（`CaptureSource.swift:94-99`）。重启循环一个一个试；都起不来而设备确实消失了，就以原因 `deviceLost` 结束录音（`Capture.swift:597-622`）；如果有替代设备起来了，`capture.restarted` 会写出 `deviceLost` 这个原因（`helper-protocol.md` §capture.start）。图上的构造例里，列表里下一个是 AirPods，它和默认输入都起不来，所以链子停在 `deviceLost`。选定某个设备后又消失也走同一条路；跟着默认输入录音的会跟着新的默认走，选定某个输入录音的只要它还在就用它。

### 接下来

这是最后一篇附录：声音有了麦克风，后面的故事就是它怎样变成文字。
