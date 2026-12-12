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
