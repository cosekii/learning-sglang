## 第 1 步 · 一条流也 encode 四行

> **一句话：** 每次 encode 都处理 4 个输入行：一条流要补 3 行 padding，四条流不用补；帧 0 不生成，也不发客户端音频。

### 图上是什么

- Magenta RealTime 3 听输入音轨，再加入自己的音乐，加入的音乐叫伴奏。stream 是一条输入音乐，row 是这条流使用的位置。A0 是流 A 的第一帧，从 0 开始数。
- 蓝色 `live` 卡放选中的输入流。虚线 `pad` 卡给空行补位，没有接流，不是等待运行的客户端 B、C、D。未选中的流保留自己的状态，没有画出。
- sample 是一个声音数值。立体声有左右两个声道，PCM16 每个样本占 2 字节，byte 是数数据大小的单位。一帧是 48,000 样本每秒中的 40 ms 声音，所以每声道有 1,920 个样本，一帧立体声 PCM16 有 7,680 字节。
- 左面板加入 A 和三行 padding：`1 live + 3 padding = 4`。右面板加入 A、B、C、D，不用 padding：`4 live + 0 padding = 4`。两次 encode 用同样的四个输入行位置和 `STEP_ROWS = 4` 总数。
- 最后一相分开两件事：四个输入行都完成 encode，但帧 0 不进行语言模型生成。engine 返回全零波形，客户端收不到音频帧。收尾问为什么没有进行生成。

### 公式

$$S=r\times u=48{,}000\times0.040=1{,}920\ \mathrm{samples/channel}$$

$$B=S\times c\times b=1{,}920\times2\times2=7{,}680\ \mathrm{bytes/stream}$$

$$R=L+P=4$$

| 符号 | 是什么 | 图上的值 |
|---|---|---:|
| $S$ | 一帧中一个声道的样本数 | 1,920 |
| $r$ | 输入采样率 | 48,000 样本/秒 |
| $u$ | 一帧的时长 | 0.040 秒 |
| $B$ | 一帧立体声 PCM16 输入的字节数 | 7,680 |
| $c$ | 立体声的左右声道数 | 2 |
| $b$ | 一个 PCM16 样本的字节数 | 2 |
| $R$ | 一次 encode 的输入行数 | 4 |
| $L$ | 选中的实时流数 | 左边 1，右边 4 |
| $P$ | 预留 padding 行数 | 左边 3，右边 0 |

### 代入图上的数

左边代入 $R=1+3=4$，右边代入 $R=4+0=4$。`MAX_STREAMS = 4` 是这套 serving 配置的流上限，不是所有模型通用的上限。engine 把 `STEP_ROWS` 设为同一个值，每次 encode 都使用它。4 是输入行数，不是实测的 4 倍耗时。

### 源码背景 · 不是延迟测量

engine 的设计说明写，一行和固定行数的单步成本几乎相同。这里的成本指计算时间，不是字节或显存。固定行数还让一条流的输出不受相邻流和部署流数影响。这些话解释设计理由，本章没有做 benchmark 验证。

第一次调用时 `frames_received == 0`，语言模型 runner 不执行。encoder 仍处理补足四行的输入，engine 返回全零波形。session hook 丢掉这第一份输出并发出空 chunk；realtime converter 遇到空 payload 时不产生 `AudioDelta`。下一份发出的帧才是 7,680 字节的静音 PCM16 payload，不是帧 0 的输出（`session_hooks.py:282-325`；`realtime.py:95-105`；`test_session_hooks.py:153-155`）。这份后续 payload 没有画在本步。台上的 7,680 字节算式描述输入帧。下一步解释 encoder 准备延迟。本步不加入播放 deadline、音质判断或模型运行。

### 接下来

第 2 步继续跟流 A 的前两次调用：帧 0 为什么让 encoder 准备并跳过生成，下一次调用为什么用一帧静音回答 A0。

以下来源位于 `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`：`docs/cookbook/magenta_rt3.md:3,33`；`sglang_omni/models/magenta_rt3/config.py:26-29`；`sglang_omni/models/magenta_rt3/engine.py:39-40,56-63,159-176,229-238`；`sglang_omni/models/magenta_rt3/session_hooks.py:282-325`；`sglang_omni/models/magenta_rt3/realtime.py:95-105`；`tests/unit_test/magenta_rt3/test_session_hooks.py:153-155`。

## 第 2 步 · 第二次调用回答第一帧

> **一句话：** seq=0 让 encoder 做首次准备并跳过生成；seq=1 回答 A0，在 A0 到达一帧后发出一帧静音 PCM16。

### 图上是什么

- 本步跟随公开测试的立体声 session，在台上改称 A。`seq` 是输入调用编号，从 0 开始数。encoder 把输入声音变成模型读取的数据，第一次输出还没有声音数据。第一次回答是 40 ms 零声音，和没有声音数据不同。
- `frames_received` 记录本次调用前已经处理的输入帧数，从 0 开始。seq=0 结束后，它从 0 变成 1，所以 seq=1 开始前已有一帧输入。
- seq=0 收到 A0，让 encoder 做首次准备。此前没有输入帧，因此 model 跳过生成。服务器丢掉零声音，留下内部空消息，app 没有音频。这条可见路径背后，session hook 丢掉第一份 engine 输出并发出内部空 chunk；realtime converter 不为它产生 `AudioDelta`。
- seq=1 收到 A1。encoder 现在准备好了 A0 的数据。台上的「model 做出声音回答」就是生成和 decode。服务器保留这份 A0 回答并发给 app：一帧立体声静音 PCM16，共 7,680 字节，在流时间 0 ms 开始，持续 40 ms。
- 收尾用 `seq=1 → A0` 对应输入和回答，并算出一帧延迟是 40 ms。A1 仍等下一次调用。本步不说非静音伴奏已经开始。

### 公式

$$f_0=0,\qquad f_{n+1}=f_n+1$$

$$a_n=n-1\quad(n\geq1),\qquad a_1=1-1=0$$

$$L=1\ \mathrm{frame}\times40\ \mathrm{ms/frame}=40\ \mathrm{ms}$$

| 符号 | 是什么 | 图上的值 |
|---|---|---:|
| $f_n$ | seq=$n$ 开始前已收到的输入帧数 | $f_0=0$，$f_1=1$ |
| $n$ | 输入调用编号 | 先 0，再 1 |
| $a_n$ | 第 $n$ 次调用回答的输入帧编号，从 0 数 | $a_1=0$ |
| $L$ | 输入帧与回答之间的延迟 | 40 ms |

### 代入图上的数

seq=0 开始前 $f_0=0$。engine 在这次调用后把计数加 1，所以 $f_1=0+1=1$，seq=1 可以生成。晚一帧回答意味着 $a_1=1-1=0$，也就是 A0。一帧是 40 ms，所以延迟为 $1\times40=40$ ms。seq=1 发出的 chunk 从 0 ms 开始，持续 40 ms。图上的 7,680 字节沿用第 1 步的立体声 PCM16 帧大小。

### 图外推导 · 没有画出

第 1 步给出了完整字节算式 $1{,}920\times2\times2=7{,}680$ 字节，也用 $48{,}000\times0.040$ 推出每声道 1,920 个样本。这些输入不画在本步，台上只保留 7,680 字节的结果和 40 ms 的时长。

### 源码背景 · 未运行模型

公开测试提供立体声 session，并检查第一段为空、第二段为静音、后续段有非零声音。它检查的开始时间是 `[0.0, 0.0, 40.0, 80.0, 120.0]`：第一段为空，不增加样本数，所以第二段静音也从 0 ms 开始。本图只跟随前两次调用，不展开后续非静音段或输入结束时的 flush（`test_session_hooks.py:134-162`）。

engine 在每次调用后把 `frames_received` 加 1，只有计数大于 0 才进行生成（`engine.py:180-185,225-232`）。session hook 丢掉第一次调用的输出，保留后续输出，把立体声样本转成 PCM16，再按已发样本数计算 chunk 的开始和时长（`session_hooks.py:282-325`）。这些顺序和数值来自源码与公开测试；这里没有运行 Python 测试、服务器、模型或 GPU。播放对齐和音质不在本段展开。

### 接下来

第 3 步跟随 seq=2 回答 A1，再在公开四帧模式上添加一个构造的 A4，用空的输入结束单元 flush A4。

以下来源位于 `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`：`docs/cookbook/magenta_rt3.md:33`；`sglang_omni/models/magenta_rt3/engine.py:159-185,204-232`；`sglang_omni/models/magenta_rt3/session_hooks.py:282-325`；`sglang_omni/models/magenta_rt3/realtime.py:95-105`；`tests/unit_test/magenta_rt3/test_session_hooks.py:134-162`。

## 第 3 步 · 空输入结束，放出最后回答

> **一句话：** seq=2 回答 A1；A4 之后，空的输入结束单元补一帧静音输入，让等待的 A4 回答出来。

### 图上是什么

- 表格沿用第 2 步的流 A 和一帧 encoder 延迟。seq=0 之后的每次调用都回答前一帧输入。seq=0 和 seq=1 重复已经讲过的空输出与 A0 静音回答。
- seq=2 收到 A2，在流时间 40 ms 回答 A1。seq=3 和 seq=4 继续在 80 ms 回答 A2、在 120 ms 回答 A3。每个回答都是一帧立体声 PCM16：7,680 字节、40 ms。流开始时间是回答音频里的位置，不是调用返回的时间。A4 占 160–200 ms，回答在这帧之后结束。
- 构造的 A4 把公开测试的四帧模式向后延续一帧。台上标明它是构造内容，不是公开测试断言的值。
- 输入结束表示不再发音乐输入，空 payload 是 0 字节。其他时候的空 payload 会被拒绝。
- 服务器在这个结束单元补一帧静音输入。这里的 flush 是让 encoder 里等待的最后回答出来。因此 seq=5 在 160 ms 回答 A4，并在 A4 之后标记回答结束。鼓声更新是把 `sglang.sampling.magenta_rt3.role` 设为 `drums` 的控制更新，不是 `instructions` 文字 prompt，也不是音频帧。收尾问：这条指示在 seq=4 前到达，该改 A3、A4，还是两个都改？

### 公式

$$a_n=n-1\quad(n\geq1)$$

$$t_n=a_n\times40\ \mathrm{ms}\quad(n\geq1)$$

| 符号 | 是什么 | 图上的值 |
|---|---|---:|
| $n$ | 输入调用编号 | 2、3、4，然后 5 |
| $a_n$ | 第 $n$ 次调用回答的输入帧编号，从 0 数 | $a_2=1$，$a_5=4$ |
| $t_n$ | 该回答在输出音频里的位置，不是调用到达时间 | $t_2=40$ ms，$t_5=160$ ms |

### 代入图上的数

| 调用 | 你发的输入 | 回答 | 流开始时间 |
|---|---|---|---:|
| seq=2 | A2 | A1 | $2-1=1$ → 40 ms |
| seq=3 | A3 | A2 | $3-1=2$ → 80 ms |
| seq=4 | A4 | A3 | $4-1=3$ → 120 ms |
| seq=5 · 结束 | 0 B，然后服务器补一帧静音 | A4 | $5-1=4$ → 160 ms |

五个输入帧 A0–A4 有五个回答帧 A0–A4。每个回答沿用第 1 步的帧大小：7,680 字节、40 ms。A4 从 160 ms 开始，持续 40 ms，所以在回答音频的 $160+40=200$ ms 结束。结束单元没有加入新的音乐输入；服务器补的静音给 encoder 多一个位置，让 A4 回答出来。

### 图外推导 · 没有画出

第 1 步推出 $48{,}000\times0.040=1{,}920$ 个每声道样本，再算 $1{,}920\times2\times2=7{,}680$ 字节。本图只保留算出的帧大小。A4 和 160 ms 开始时间是按源码延续的构造值，不是公开测试断言。

### 源码背景 · 公开模式加一个构造帧 · 未运行模型

公开立体声测试发送 A0–A3，再发送一个空的结束单元。它检查 chunk 长度、第一份回答为静音、后续回答合起来有非零声音，以及开始时间 `[0.0, 0.0, 40.0, 80.0, 120.0]`。它没有断言后面的每一帧都非静音。本章加入 A4，所以对应的构造开始时间向后增加 40 ms，到 160 ms（`test_session_hooks.py:134-162`）。

ingest hook 拒绝不是输入结束的空单元。输入结束时，generation hook 在调用 engine 前补一帧静音。同一个一帧 encoder 延迟随即放出最后回答，realtime converter 先发音频，再发结束事件（`session_hooks.py:151-157,241-252,282-329`；`realtime.py:95-105`）。这里没有运行 Python 测试、服务器、模型或 GPU。播放对齐和音质不在本段展开。

### 接下来

规划中的第 22 章从台上的问题开始：把 `sglang.sampling.magenta_rt3.role` 设为 `drums` 的控制更新在 seq=4 前到达，而 seq=4 回答 A3。下一章要判断这条指示改 A3、A4，还是两个都改。下一章仍是草稿，不是 ready 章。

以下来源位于 `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`：`docs/cookbook/magenta_rt3.md:33`；`sglang_omni/models/magenta_rt3/engine.py:159-185,204-232`；`sglang_omni/models/magenta_rt3/session_hooks.py:151-157,241-252,282-329`；`sglang_omni/models/magenta_rt3/realtime.py:95-105`；`tests/unit_test/magenta_rt3/test_session_hooks.py:134-162`。
