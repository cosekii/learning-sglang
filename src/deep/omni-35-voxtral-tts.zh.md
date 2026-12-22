## 第 1 步 · 五帧携带 185 个码

> **一句话：** 首个传输批携带 185 个码，代表 400 ms 声音，但不能由此确定首音延迟。

### 图上是什么

- **帧**是一个时间片的一行 37 码。**vocoder** 把码行变成声音。**PCM16** 用有符号 16 位值保存每个采样。后续步骤会逐个打开路线上的这些对象。
- 路线从文字和指定 voice 开始，经过 37 码帧、五帧传输批和 vocoder，最后输出 PCM16。请求使用 `stream=true` 和 `response_format=pcm`。
- 四帧有 `4×37=148` 个码，仍需等待。第五帧凑成 `5×37=185` 个码，发向 vocoder。蓝色表示等待的批次，橙色表示完整批次。
- 每帧代表 80 ms，完整批次代表 `5×80=400` ms 声音。末行区分这个声音时长和首音延迟，本章不测量后者。

### 公式

$$C=F\times37,\qquad T=F\times80\text{ ms}$$

$$f=\frac{24000}{240\times2\times2\times2\times1}=12.5\text{ frames/s}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $F$ | 当前传输记录中的帧数 | 等待时 4，随后 5 | `VoxtralStreamOutput.transport_frames` |
| $C$ | 这些帧的码数 | 148，随后 185 | $F\times37$ |
| $T$ | 这些帧代表的声音时长 | 五帧为 400 ms | $F\times80$ ms |
| $f$ | codec 帧率 | 每秒 12.5 帧 | `AudioTokenizerArgs.frame_rate` |
| $24000$ | 每秒声音采样数 | 24,000 | `sampling_rate` |
| $240$ | 每个 pretransform patch 的输入采样数 | 240 | `pretransform_patch_size` |
| $2,2,2,1$ | encoder 的时间步长 | 乘积为 8 | `encoder_convs_strides_str` |

### 代入图上的数

| 记录 | 代入 | 结果 |
|---|---|---:|
| 四帧等待 | $4\times37$ | 148 码 |
| 五帧发出 | $5\times37$ | 185 码 |
| 每帧采样数 | $24000\div12.5$ | 1,920 个 |
| 每帧时长 | $1000\div12.5$ | 80 ms |
| 本批声音时长 | $5\times80$ | 400 ms |

### 测量边界 · 图外说明

预处理、backbone 执行、调度、传输和 vocoder 计算都需要实际时间。公开单元测试只检查消息何时可以发出、里面有哪些行，没有测量这些耗时。因此本步不声明首音或 chunk 延迟。

### 接下来

第 2 步打开请求指定的 voice。三个占位 ID 接收该 voice 的向量，voice 也加入 prefix cache 的键。

出处：`sglang_omni/models/voxtral_tts/model_config.py:31-39`；`sglang_omni/models/voxtral_tts/request_builders.py:98-150`；`sglang_omni/models/voxtral_tts/audio_tokenizer.py:38-68,109-113,592-608`；`tests/unit_test/voxtral_tts/test_pipeline.py:406-421`；`docs/cookbook/voxtral_tts.md:112-143`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。
