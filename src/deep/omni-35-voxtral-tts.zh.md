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

## 第 2 步 · voice 改变向量和缓存键

> **一句话：** 三个占位 ID 接收所选 voice 的向量，voice 也改变 prefix cache 的键。

### 图上是什么

- **voice** 是 checkpoint 中指定的声音风格。**缓存键**是用来找到已保存 prefill 工作的名字。只有实际输入相同才能共用这些工作，整数 ID 相同还不够。
- 两个公开构造请求都包含 `[1,25,24,24,24,36,100,25]`，其中三个位置是 ID 24。第一个请求选择 `cheerful_female`，第二个选择 `neutral_female`。
- 替换相中，第一个请求的三个占位符变成 C0、C1、C2 三行，第二个请求的变成 N0、N1、N2。C 和 N 只标记两个 voice 来源，不是测试打印的 checkpoint 数值。
- 缓存相保持 ID 不变，但形成不同的 `extra_key`，图上记为 `voxtral_voice:A` 和 `voxtral_voice:B`。真实实现在这个前缀后保存 voice 名字的 BLAKE2b 摘要，不是字母 A 或 B。

### 公式

$$E_{p_i}\leftarrow V_{\text{voice}}[i],\qquad k=\text{"voxtral\_voice:"}+\operatorname{BLAKE2b}_{16}(\text{voice})$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $p_i$ | 第 $i$ 个占位符的位置 | 三个 ID-24 位置 | 公开 voice fixture |
| $E_{p_i}$ | 该位置的输入 embedding | C 行或 N 行 | `build_prefill_input_embeds` |
| $V_{\text{voice}}$ | 所选 voice embedding | cheerful 或 neutral | `voice_embedding/*.pt` |
| $k$ | prefix cache 的命名空间 | 两个 voice 不同 | `voice_cache_key` |
| $\operatorname{BLAKE2b}_{16}$ | voice 名字的 16 字节摘要 | 图上只写 A 或 B | `hashlib.blake2b(digest_size=16)` |

### 代入图上的数

| 输入 | 操作 | 结果 |
|---|---|---|
| 八个整数 ID | 数 ID 24 | 三个 voice 占位符 |
| 三个占位符 + cheerful voice | 换成所选行 | C0、C1、C2 |
| 三个占位符 + neutral voice | 换成所选行 | N0、N1、N2 |
| 相同 ID、不同 voice 名字 | 给已存 prefill 分命名空间 | 不同的 `extra_key` |

### 源码背景 · 图外说明

未填写 voice 或填写 `default` 时使用 `cheerful_female`。公开测试把两个 voice embedding 都构造成 `torch.ones(4,8)`，因此它检查缓存命名空间，不证明数值向量不同。测试断言 `origin_input_ids` 相同、`extra_key` 不同，并选中 cheerful embedding。fixture 的 voice 文件最多有四行；模型还会统计此前 chunk 的 ID-24 位置，处理分块 prefill。

### 接下来

第 3 步跟随一个隐藏状态进入两条生成分支。一条产生 semantic code，另一条经过七次 flow-matching 更新，形成 36 个 acoustic code。

出处：`sglang_omni/models/voxtral_tts/request_builders.py:40-95`；`sglang_omni/models/voxtral_tts/model_runner.py:159-200`；`sglang_omni/models/voxtral_tts/pipeline/stages.py:49-133,202-222`；`tests/unit_test/voxtral_tts/test_pipeline.py:120-158`；`docs/cookbook/voxtral_tts.md:73-110`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。

## 第 3 步 · 一个隐藏状态变成 37 个码

> **一句话：** semantic argmax 产生一个码，七次 Euler 更新和量化产生另外 36 个。

### 图上是什么

- **semantic code** 可以停止生成。36 个 **acoustic code** 携带声音细节。**argmax** 是选出分数最大的一项。**Euler 更新**是让噪声向 acoustic 数值移动的一小步。
- semantic 面板使用构造分数 `2:0.1, 3:0.9, 4:0.2`。最大分数属于 ID 3，所以 semantic code 是 3。这个例子解释选择规则，不是 checkpoint 输出。
- acoustic 面板从噪声和八个时间点开始。相邻时间点组成 `8−1=7` 次更新。图上的采样值 `0.35` 和 `−0.6` 是更新后的两个构造值。
- 量化把它们映射到 21 级中的 14 和 4。实现再加 2 避开特殊 token ID，得到 acoustic code 16 和 6。这里只画 36 个位置中的两个。末卡把一个 semantic code 和 36 个 acoustic code 合成一帧 37 码。

### 公式

$$s=\arg\max_i \ell_i,\qquad a=\operatorname{round}\left(\frac{x+1}{2}(L-1)\right)+2$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $\ell_i$ | semantic ID $i$ 的分数 | ID 2、3、4 分别为 0.1、0.9、0.2 | 构造分数 |
| $s$ | 选中的 semantic code | 3 | `semantic_logit.argmax` |
| $x$ | 七次更新后的 acoustic 采样值 | 画出 0.35 和 −0.6 两个 | 构造的更新后数值 |
| $L$ | acoustic 量化级数 | 21 | `acoustic_codebook_size` |
| $a$ | 加 offset 后的 acoustic code | 画出 16 和 6 两个 | 量化加特殊 token offset |
| $2$ | 保留的特殊 token 数 | `empty_audio`、`end_audio` | `AudioSpecialTokens` |

### 代入图上的数

| 输入 | 操作 | 输出 |
|---|---|---|
| semantic 分数 0.1、0.9、0.2 | 选最大项 | semantic code 3 |
| 八个时间点 | 数相邻更新 | $8−1=7$ |
| 采样值 0.35 | $\operatorname{round}(0.675\times20)+2$ | acoustic code 16 |
| 采样值 −0.6 | $\operatorname{round}(0.2\times20)+2$ | acoustic code 6 |
| 一个 semantic + 36 个 acoustic | 拼接 | 一帧 37 码 |

### 源码背景 · 图外说明

acoustic transformer 每帧重新抽取 Gaussian 噪声，在七次更新中应用 classifier-free guidance，把采样值截到 `[-1,1]`，再量化并加 offset。构造的更新后数值只解释最后的算术，不声称 checkpoint 或某个 seed 会产生它们。temperature 为零固定 semantic decode，却不会去掉 acoustic 噪声。

### 接下来

第 4 步把 semantic code 交给 SGLang 的停止路径，同时把全部 37 个码的 embedding 喂给下一步。EOS、finished 和 retracted 行不留下输出。

出处：`sglang_omni/models/voxtral_tts/model_config.py:31-39`；`sglang_omni/models/voxtral_tts/acoustic_transformer.py:294-354,422-501`；`sglang_omni/models/voxtral_tts/audio_tokenizer.py:592-652`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。
