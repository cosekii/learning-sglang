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

下一计划步继续跟流 A 的前两次调用：帧 0 为什么让 encoder 准备并跳过生成，下一次调用为什么能生成伴奏。

以下来源位于 `sglang-omni@ba4b275c828b6dfa2fce9baf418f82b2f67b18cf`：`docs/cookbook/magenta_rt3.md:3,33`；`sglang_omni/models/magenta_rt3/config.py:26-29`；`sglang_omni/models/magenta_rt3/engine.py:39-40,56-63,159-176,229-238`；`sglang_omni/models/magenta_rt3/session_hooks.py:282-325`；`sglang_omni/models/magenta_rt3/realtime.py:95-105`；`tests/unit_test/magenta_rt3/test_session_hooks.py:153-155`。
