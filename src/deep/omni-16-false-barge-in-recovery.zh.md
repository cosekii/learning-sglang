## 第 1 步 · 误打断会丢掉回答

> **一句话：** 咳嗽会打断回答 A；空 ASR 文本不会让剩余声音重新播放。

### 图上是什么

- 这是一个新构造例。回答 A 有 A1、A2、A3 三段声音，不沿用第 12 章的回答或时间戳。
- VAD 检测语音开始，ASR 把声音转成文字。蓝色 A1 正在播放，A2、A3 在队列里等待。
- `speech.started` 带来咳嗽。回答 A 收到 `INTERRUPT`。对应 LLM/TTS 工作先收到取消请求；随后 A2、A3 变成橙色，表示不会再听到，A1 最后记为已听完。每个变化都有独立动画相位。
- ASR 完成时文本为空。这份完成结果就是 final transcript。图中的路径不会让回答 A 重新播放。第 12 章第 3 步已经说明，删除边界无法收回交给 client 的声音。

### 公式

$$M=C-H$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $M$ | 听者没有听到的段数 | 本步 |
| $C$ | 构造回答 A 的总段数 | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $H$ | 打断前已经听完的段数 | `BARGE_IN_HEARD_CHUNK_COUNT` |

### 代入图上的数

$$M=3-1=2\text{ 段}$$

三段是教学选择，不是协议规定的 chunk 数。源码支持这种状态变化，没有报告这种丢失发生的频率。

### 接下来

下一步对同一种语音开始启用 tentative recovery。它先保留未交付的声音，不再立刻丢弃。

来源：`sglang_omni/models/streaming_cascade/dialog.py:485-507,545-560,1114-1115`；`tests/unit_test/models/test_streaming_cascade.py:161-178`；`docs/developer_reference/full_duplex_guide.md:297-305`。

## 第 2 步 · 暂存回答，不取消工作

> **一句话：** 内部恢复选项暂停回答 A 的剩余声音，同时让模型工作继续。

### 图上是什么

- 构造回答和咳嗽保持不变。`tentative_barge_in` 是内部 session-open 选项，默认关闭。本例在合格的 cascade 上打开它。
- `yield_output` 表示暂停交付，不是取消模型工作。它的事件卡在 `speech.started` 之后出现。
- A2、A3 在独立相位从排队变为暂存。A1 随后在下一个相位记为已听完。LLM/TTS 记录始终保持运行。
- 最后共有两段暂存声音。图中没有测量听者等待时长。脚注指向第 6 步的图契约。

### 公式

$$N=C-P$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N$ | 暂停交付给听者的段数 | 本步 |
| $C$ | 回答 A 的总段数 | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $P$ | 开始暂存时正在播放或已听完的段数 | `BARGE_IN_HEARD_CHUNK_COUNT` |

### 代入图上的数

$$N=3-1=2\text{ 段暂存声音}$$

工作记录是另一项事实：仍为 `running`，不是 `cancel requested`。

### 源码背景

coordinator 在进入普通图路由前发出 `yield_output`。这个顺序是可见命令的实现背景；图上没有另画 coordinator 框。

### 接下来

下一步用空 ASR final 决定这次暂存是否恢复。只有这时才能决定 resume 或 fence。该步也对照成功的空 final 与 ASR 失败。

来源：`sglang_omni/client/client.py:134-147`；`sglang_omni/pipeline/session_graph.py:176-204,256-305`；`sglang_omni/models/streaming_cascade/dialog.py:545-560`；`docs/developer_reference/full_duplex_guide.md:297-305`。
