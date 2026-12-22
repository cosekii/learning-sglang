## 第 1 步 · 五帧携带 185 个码

> **一句话：** vocoder 收到五帧就能开始，不用等整个请求；这批代表 400 ms 声音，不代表首音延迟。

### 图上是什么

- **帧**是一个时间片的一行 37 码。**vocoder** 把码行变成声音。**PCM16** 用有符号 16 位值保存每个采样。后续步骤会逐个打开路线上的这些对象。
- 路线从文字和指定 voice 开始，经过 37 码帧、五帧传输批和 vocoder，最后输出 PCM16。请求 R 使用 `stream=true`，表示边生成边发 chunk；`response_format=pcm` 表示 raw 声音字节。vocoder 是消费者，不用等全部帧都存在才开始。
- 四帧有 `4×37=148` 个码，不足五帧门槛，所以等待。第五帧凑成 `5×37=185` 个码，发向 vocoder。末卡在此前 148 码的等待记录旁保留完整批次。蓝色表示等待，橙色表示完成。
- 每帧代表 80 ms，完整批次代表 `5×80=400` ms 声音。末行区分这个声音时长和首音延迟，本章不测量后者。

### 公式

$$C=F\times37,\qquad T=F\times80\text{ ms}$$

| 符号 | 是什么 | 数值 | 从哪来 |
|---|---|---:|---|
| $F$ | 当前传输记录中的帧数 | 等待时 4，随后 5 | `VoxtralStreamOutput.transport_frames` |
| $C$ | 这些帧的码数 | 148，随后 185 | $F\times37$ |
| $T$ | 这些帧代表的声音时长 | 五帧为 400 ms | $F\times80$ ms |

### 代入图上的数

| 记录 | 代入 | 结果 |
|---|---|---:|
| 四帧等待 | $4\times37$ | 148 码 |
| 五帧发出 | $5\times37$ | 185 码 |
| 本批声音时长 | $5\times80$ | 400 ms |

### 图外推导

图上直接给出每帧 80 ms。以下源码输入可以推出这个结果，但没有画在图上：

$$f=\frac{24000}{240\times2\times2\times2\times1}=12.5\text{ frames/s}$$

| 输入 | 含义 | 代入和结果 |
|---|---|---|
| $24000$ | `sampling_rate` | 每秒 24,000 个声音采样 |
| $240$ | `pretransform_patch_size` | 每个 patch 输入 240 个采样 |
| $2,2,2,1$ | `encoder_convs_strides_str` | 乘积为 8 |
| $f$ | `AudioTokenizerArgs.frame_rate` | $24000\div(240\times8)=12.5$ 帧/秒 |
| 每帧采样数 | $24000\div f$ | 1,920 个 |
| 每帧时长 | $1000\div f$ | 80 ms |

### 测量边界 · 图外说明

预处理、backbone 执行、调度、传输和 vocoder 计算都需要实际时间。公开单元测试只检查消息何时可以发出、里面有哪些行，没有测量这些耗时。因此本步不声明首音或 chunk 延迟。

### 接下来

第 2 步另起一个标明两个请求的 voice fixture。三个占位 ID 接收所选 voice 的向量，voice 也加入 prefix cache 的键。

出处：`sglang_omni/models/voxtral_tts/model_config.py:31-39`；`sglang_omni/models/voxtral_tts/request_builders.py:98-150`；`sglang_omni/models/voxtral_tts/audio_tokenizer.py:38-68,109-113,592-608`；`tests/unit_test/voxtral_tts/test_pipeline.py:406-421`；`docs/cookbook/voxtral_tts.md:112-143`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。

## 第 2 步 · voice 改变向量和缓存键

> **一句话：** 新的两请求 fixture 展示三个占位符接收 voice 向量，以及不同的 prefix cache 键。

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

- **hidden state** 是 backbone 交给两条生成分支的向量。**semantic code** 可以停止生成。36 个 **acoustic code** 携带声音细节。**argmax** 是选出分数最大的一项。**Euler 更新**是让噪声向 acoustic 数值移动的一小步。
- semantic 面板使用构造分数 `2:0.1, 3:0.9, 4:0.2`。最大分数属于 ID 3，所以 semantic code 是 3。这个例子解释选择规则，不是 checkpoint 输出。
- acoustic 面板先展示构造噪声 `x₀=−0.6`，再把同一条记录变成七次更新后的 `x₇=0.35`。八个时间点形成 `8−1=7` 次相邻更新。动画改变这个值的记录，不只揭示最终结果。
- 量化代入 `round(((0.35+1)÷2)×20)=14`。实现再加 2，因为 ID 0 和 1 留给特殊 token，得到 acoustic code 16。这里只画 36 个位置中的一个。末卡把一个 semantic code 和 36 个 acoustic code 合成一帧 37 码。

### 公式

$$s=\arg\max_i \ell_i,\qquad a=\operatorname{round}\left(\frac{x+1}{2}(L-1)\right)+2$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $\ell_i$ | semantic ID $i$ 的分数 | ID 2、3、4 分别为 0.1、0.9、0.2 | 构造分数 |
| $s$ | 选中的 semantic code | 3 | `semantic_logit.argmax` |
| $x$ | 七次更新后的 acoustic 采样值 | 画出 0.35 一个 | 构造的更新后数值 |
| $L$ | acoustic 量化级数 | 21 | `acoustic_codebook_size` |
| $a$ | 加 offset 后的 acoustic code | 画出 16 一个 | 量化加特殊 token offset |
| $2$ | 保留的特殊 token 数 | `empty_audio`、`end_audio` | `AudioSpecialTokens` |

### 代入图上的数

| 输入 | 操作 | 输出 |
|---|---|---|
| semantic 分数 0.1、0.9、0.2 | 选最大项 | semantic code 3 |
| 八个时间点 | 数相邻更新 | $8−1=7$ |
| 采样值 0.35 | $\operatorname{round}(0.675\times20)+2$ | acoustic code 16 |
| 一个 semantic + 36 个 acoustic | 拼接 | 一帧 37 码 |

### 源码背景 · 图外说明

acoustic transformer 每帧重新抽取 Gaussian 噪声，在七次更新中应用 classifier-free guidance，把采样值截到 `[-1,1]`，再量化并加 offset。构造的起点和终值只解释最后的算术，不声称 checkpoint 或某个 seed 会产生它们。temperature 为零固定 semantic decode，却不会去掉 acoustic 噪声。

### 选择边界 · 图外说明

semantic codebook 固定且非空，所以这里 `argmax` 不会收到空候选集。构造并列分数 `2:0.9, 3:0.9` 时，PyTorch `argmax` 选择第一个最大值的索引，也就是 ID 2。量化使用 `torch.round`，中间值舍到偶数，因此 13.5 变成 14。这些边界不改变图上的码 3 和码 16。

### 接下来

第 4 步另起 async fixture，使用 semantic code 11、22、33。semantic code 进入 SGLang 停止路径，全部 37 个码的 embedding 喂给下一步。

出处：`sglang_omni/models/voxtral_tts/model_config.py:31-39`；`sglang_omni/models/voxtral_tts/acoustic_transformer.py:294-354,422-501`；`sglang_omni/models/voxtral_tts/audio_tokenizer.py:592-652`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。

## 第 4 步 · 活跃行继续前进，EOS 行退出

> **一句话：** 活跃行把全部 37 个码的 embedding 交给下一步，semantic code 控制停止，跳过的行什么也不留下。

### 图上是什么

- 这是新的公开 async fixture，与第 3 步的码 3 独立。它只画 semantic code 11、22、33，方便看清请求 A 的路径。真实每行仍有 37 码。**feedback** 是合并后的码向量，由下一个 backbone step 读取。**retracted** 表示从活跃 batch 移除。
- 活跃请求 A 依次收集 semantic code 11、22、33。当前 semantic code 也进入 `next_token_ids`，SGLang 用这个字段处理停止和请求计数。
- 独立的 toy 卡构造 37 个 embedding 中的两个：`e(11)=[1,2]` 和 `e(12)=[3,4]`。它们的和 `[4,6]` 演示下一步合并的是 embedding，不是原始码 ID。手机也保留「37 个里画 2 个」的限定。
- 请求 B 先等第一个码，随后第一个码就是 EOS。B 是 fixture 中 EOS／finished 的请求，C 是 retracted 的请求。B 此前没有接受任何码，所以 0 输出和 0 stream 行与 fixture 一致。B 和 C 有 0 行输出、0 行 stream、0 行待处理 feedback；A 在旁边保持活跃。末相保留「retracted = 从活跃 batch 移除」。

### 公式

$$f=\sum_{j=1}^{37}e(c_j),\qquad c_1\in\text{next\_token\_ids}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $c_j$ | 活跃帧第 $j$ 个位置的码 | 三步的 semantic code 为 11、22、33 | 公开 async fixture |
| $e(c_j)$ | 该码的 embedding | 小例画出 [1,2] 和 [3,4] | 构造小例 |
| $f$ | 下一步的 feedback 向量 | 小例为 [4,6] | `audio_token_embedding(...).sum(dim=1)` |
| $c_1$ | SGLang 使用的 semantic code | 依次为 11、22、33 | `result.next_token_ids` |
| EOS | 声音结束的 semantic ID | 结束该请求的输出和 feedback | `AudioSpecialTokens.end_audio` |

### 代入图上的数

| 请求或输入 | 操作 | 结果 |
|---|---|---|
| 活跃 step 1 | 收集行和 feedback | semantic code 11 |
| 活跃 step 2 | 追加，不替换 | 码 [11,22] |
| 活跃 step 3 | 再追加 | 码 [11,22,33] |
| 小例 embedding [1,2]、[3,4] | 对应位置相加 | feedback [4,6] |
| EOS、finished、retracted 请求 | 跳过三种输出 | 0 输出、0 stream、0 feedback |

### 源码背景 · 图外说明

async decode 可以先发布设备侧 feedback，再收集主机输出。host staging buffer 会复用，所以 stream 行要先 clone。finished 或 retracted 请求在 resolve 时清空待处理 feedback。公开 fixture 让两步同时在途，仍检查活跃请求按序收到 11、22、33。这些断言证明控制流，不测量延迟。

### 接下来

第 5 步另起传输 fixture，使用 0 到 6。四行等待，五行发出，两行尾部等结束，最后由 flush 发出。

出处：`sglang_omni/models/voxtral_tts/model_runner.py:69-147,202-270`；`tests/unit_test/voxtral_tts/test_pipeline.py:424-561`；`docs/cookbook/voxtral_tts.md:56-61`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。

## 第 5 步 · 五帧发出，结束时发尾部

> **一句话：** generation outbox 攒到五帧就发送，结束时把不足五帧的尾部也发一次。

### 图上是什么

- **pending** 表示生成行仍在 outbox 等待。**flush** 表示把仍在等待的行全部发出。每条消息的目标都是 `vocoder`。
- 这是新的公开传输 fixture，使用 0 到 6，不是 11／22／33 的 async fixture。先放入四个 pending semantic 值 `[0,1,2,3]`。因为 `4<5`，没有消息。第五行凑成 `[0,1,2,3,4]`，发出一条消息，pending 清空。
- 后来的两行形成 pending 尾部 `[5,6]`，因为 `2<5` 而在图上等待。显式的结束 flush 随后把它们发出。第二次 flush 没有行，不再发消息。因此消息计数是两条，不是三条。
- 主消息有 `5×37=185` 个码，尾部有 `2×37=74` 个。末张 pending 卡保留此前两次等待，每种视口都保留「传输 5 ≠ vocoder decode 5／25」。

### 公式

$$m=\mathbf{1}[p\geq5],\qquad r=\begin{cases}p,&m=0\\0,&m=1\end{cases},\qquad f=\mathbf{1}[\text{is\_final}\land r>0]$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $p$ | 普通调用前的 pending 行数 | 4，随后 5，尾部为 2 | 公开传输 fixture |
| $m$ | 普通调用产生的消息数 | 低于门槛为 0，达到门槛为 1 | `VoxtralStreamOutput.__call__` |
| $r$ | 这次调用后剩余的行数 | 4、0、2，随后 0 | 普通 flush 后的 pending 记录 |
| `is_final` | 显式结束信号 | 普通到达为 false，尾部 flush 为 true | 公开传输 fixture |
| $f$ | 结束 flush 产生的消息数 | 只有仍有等待行时为 1 | `VoxtralStreamOutput.flush` |
| $5$ | 传输门槛，单位为帧 | 五行 | `transport_frames` |
| $185$ | 主消息的码数 | $5\times37$ | 第 1 步的帧宽 |
| $74$ | 尾消息的码数 | $2\times37$ | fixture 剩余两行 |

### 代入图上的数

| 事件 | 普通 $m$ | 剩余 $r$ | 结束 $f$ | 结果 |
|---|---:|---:|---:|---|
| 四行到达，未结束 | 0 | 4 | 0 | 无消息 |
| 第五行到达，未结束 | 1 | 0 | 0 | 发 `[0,1,2,3,4]` |
| 两行时结束 | 0 | 2 | 1 | 发 `[5,6]` |
| 空 flush | 0 | 0 | 0 | 无新消息 |

### 源码背景 · 图外说明

fixture 只检查第一个码本列 `[0,1,2,3,4]` 和 `[5,6]`。真实消息包含完整的 37 码行和 metadata `{"modality":"audio_codes","stream":true}`。flush 把行堆叠起来，清空 pending，再产生一个 `OutgoingMessage`。短尾可以发出，五帧是门槛，不需要补齐。

### 接下来

第 6 步另起 20 帧 backlog fixture，打开 vocoder 的独立规则：首次五帧就绪，后续 25 帧就绪，重读 25 个旧帧，并使用有界窗口。

出处：`sglang_omni/models/voxtral_tts/request_builders.py:98-150`；`tests/unit_test/voxtral_tts/test_pipeline.py:406-421`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。

## 第 6 步 · vocoder 就绪规则与有界窗口

> **一句话：** 首次 decode 等五个新帧，后续等 25 个，每个有界窗口可以重读 25 个旧帧。

### 图上是什么

- **就绪**表示有足够新帧可以 decode。**前导**表示在新工作之前带上的热身或旧帧，为 causal codec 提供上下文，不会再次发出。
- 生产使用三个独立数值：首次就绪 5、后续就绪 25、左侧上下文 25。一个完整窗口可以包含 `25 旧 + 50 新 = 75 帧`。50 帧上限按窗口计算，不限制整个最终 drain。
- 这是新的公开 backlog fixture，与传输的 0–6 行分开。它故意使用较小的测试值：首次 2、稳定 chunk 3、上下文 2。20 帧经过 `[8,6,8,6]` 四个窗口。规则卡还把 5 帧标成 0.4 秒，把 25 帧标成 2 秒。
- 卡片标明每窗成员：warmup `f0,f0`，也就是把第一帧重复两次，加新帧 `f0…f5`；旧帧 `f4,f5` 加新帧 `f6…f9`；旧帧 `f8,f9` 加新帧 `f10…f15`；最后旧帧 `f14,f15` 加新帧 `f16…f19`。首次前导是 warmup，后续前导是旧帧。
- 窗口记录先显示等待，再分两批获得成员，`emitted` 同时从 0 到 10 再到 20。末行保留 `6+4+6+4=20`，所以读者能看到 backlog 全部排空，没有丢失或重复输入帧。

### 公式

$$W_i=L+N_i,\qquad \sum_i N_i=20$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $W_i$ | backlog 第 $i$ 窗的帧数 | 8、6、8、6 | `build_window` 和公开 fixture 记录 |
| $L$ | 测试中的前导帧数 | 2 | `left_context_frames=2`，首次为 warmup |
| $N_i$ | 第 $i$ 窗提交的新帧数 | 6、4、6、4 | `new_frames` |
| $25$ | 生产稳定门槛和旧上下文上限 | 各 25 | `chunk_frames`、`left_context_frames` |
| $50$ | 一个生产窗口的最大新帧数 | $2\times25$ | `total=min(...emitted+2*chunk_frames)` |

### 代入图上的数

| 窗口 | 前导 | 新帧 | 合计 |
|---|---:|---:|---:|
| 0 | 2 个 warmup | 6 | 8 |
| 1 | 2 个旧帧 | 4 | 6 |
| 2 | 2 个旧帧 | 6 | 8 |
| 3 | 2 个旧帧 | 4 | 6 |
| 求和 | 不再发出 | $6+4+6+4=20$ | backlog 排空 |

### 源码背景 · 图外说明

就绪条件是 `new_frames>0`，并且 `is_final` 为真或达到相应门槛。因此最后一次调用可以释放短尾。生产 backlog 上限含前导共 75 帧；CUDA graph 也按这个最大值创建，CPU 使用 eager 窗口 decode。首次五帧代表 400 ms，25 帧代表两秒，但都不是交付时间测量。

### 接下来

第 7 步另起公开 causal fake-codec fixture。它的流式 chunk 含 12、15、3 个采样，实际拼接值与整段 decode 相同。

出处：`sglang_omni/models/voxtral_tts/vocoder.py:151-185,216-323`；`tests/unit_test/voxtral_tts/test_pipeline.py:369-403`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。

## 第 7 步 · 重读上下文，每个采样只发一次

> **一句话：** 公开 fake codec 在流式 chunk 中发出 12、15、3 个采样，拼成的 30 个采样与整段 decode 相同。

### 图上是什么

- 这是新的公开 causal fake-codec fixture，与 20 帧 backlog 分开。它有 10 帧、2 个码本，每帧 3 个采样。**causal** 表示每个 decode 值使用当前输入值和上一个值。**pre-fade** 表示前 10 个采样做音量渐变之前，不是另一段 decode 序列。整段 pre-fade y 序列是 `[33,43,54,65,76,87,98,109,120,131]`，每个值重复三次。
- 第一帧计算 `10×3+3=33`。在下一个窗口边界，旧值 5 和 6 被重读；新值 7 使用上一个值 6，所以 `10×7+6=76`。这个例子用两个不同值说明旧帧的作用。
- 输入依次到达 `1+3+5+1` 个真实帧，随后是 EOS。chunk 展示 pre-fade y 值：`[33,43,54,65]×3=12`、`[76,87,98,109,120]×3=15`，最后 `[131]×3=3`。末相保留「最初 1<2 等待」和「EOS 增加 0 帧」。
- 提交操作先切掉前导采样再交付。因此流式 chunk 与整段 decode 不仅有相同数量，也有相同的 pre-fade y 序列。相等卡在三个 chunk 都出现后才显示，核对 `12+15+3=30=10×3`。

### 公式

$$y_t=10v_t+p_t,\qquad p_0=v_0,\quad p_t=v_{t-1}\ (t>0)$$

$$N_{\text{stream}}=12+15+3=30=N_{\text{full}}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $v_t$ | 第 $t$ 帧第一个码本的值 | 3 到 12 | 公开 fake-codec fixture |
| $p_t$ | causal fake 使用的上一个值 | 首帧 3；图中边界 6 | `torch.cat([values[:1],values[:-1]])` |
| $y_t$ | 重复前的 fake decode 值 | 首帧 33；边界 76 | $10v_t+p_t$ |
| $N_{\text{stream}}$ | 全部流式 chunk 的采样数 | 12 + 15 + 3 = 30 | 公开断言 |
| $N_{\text{full}}$ | 整段 decode 的采样数 | $10\times3=30$ | 同一 fixture |

### 代入图上的数

| 到达或操作 | 发出的新帧 | 发出的采样 |
|---|---:|---:|
| 首次 1 帧 | 0，低于初始值 2 | 0 |
| 边界：旧值 5、6；新值 7 | $10\times7+6$ | 76，再重复三次 |
| 再来 3 帧 | 4 | $4\times3=12$ |
| 再来 5 帧 | 5 | $5\times3=15$ |
| EOS | 0 | 没有新 chunk |
| 最后 flush 剩余一帧 | 1 | $1\times3=3$ |
| 拼接 | 10 | $12+15+3=30$，等于整段 decode |

### 源码背景 · 图外说明

真实 tokenizer 在 decode 前减去两个特殊 token 的 offset。每个流式窗口先返回整个输入的采样，`commit_window` 再从前导 offset 后选出 `new_frames×downsample_factor`。公开相等断言使用 `CausalFakeAudioTokenizer`，证明窗口和切片逻辑，不证明 Voxtral checkpoint 权重的数值相等。EOS 结束输入，不贡献帧。随后两条路线在 fake fixture 的 1 kHz 采样率下，都对前 10 个采样做相同淡入；生产在 24 kHz 下淡入 240 个采样。相同淡入保持流式与整段结果相等。

### 接下来

第 8 步把得到的采样变成调用方可见字节。raw PCM16 每采样占两字节，WAV 再加 44 字节头。

出处：`sglang_omni/models/voxtral_tts/vocoder.py:38-110,237-323`；`sglang_omni/models/voxtral_tts/audio_tokenizer.py:627-708`；`tests/unit_test/voxtral_tts/test_pipeline.py:296-366`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。

## 第 8 步 · PCM16 字节或 WAV 容器

> **一句话：** 一秒单声道 PCM16 有 48,000 字节，实现的 WAV 容器再加 44 字节头。

### 图上是什么

- 这是新的一秒构造字节例，与 fake-codec fixture 分开。两块面板是两种可选响应，不是先后产生的两份输出。
- 路线 A 流式返回 raw PCM16。一秒有 24,000 个单声道采样，每个占两字节，因此 chunk 总计 `24000×2=48000` 字节。手机也保留这个 chunk 总数。流使用 `audio/pcm`，报告 `X-Sample-Rate:24000`、`X-Channels:1` 和 `X-Bit-Depth:16`。
- 路线 B 用这个实现的 WAV writer 返回一个完整文件。**头部**是存放在 PCM16 采样前的文件信息。这个 writer 的 44 字节头由 12 字节 RIFF、24 字节格式 chunk 和 8 字节 data chunk 组成，得到 `48000+44=48044` 字节。手机也保留算式，caption 不把 44 字节推广到所有 WAV writer。
- 收尾回顾本章判断规则：voice 形成 `5×37=185` 码，代表 400 ms；传输门槛 5 不同于 decode 就绪 5／25；重读上下文时每个新采样只发一次；代表时长不等于延迟。调用方可以核对 raw PCM 字节或这个 writer 的 WAV +44 字节。

### 公式

$$B_{\text{PCM}}=n\times c\times\frac{16}{8},\qquad B_{\text{WAV}}=B_{\text{PCM}}+44$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $n$ | 构造片段的采样数 | 24,000 | 24 kHz 下的一秒 |
| $c$ | 声音通道数 | 1，单声道 | 默认响应 |
| $16/8$ | 每个 PCM16 采样的字节数 | 2 | 有符号 16 位编码 |
| $B_{\text{PCM}}$ | raw PCM16 字节数 | 48,000 | `encode_pcm` |
| $44$ | WAV 容器开销，单位为字节 | 12 + 24 + 8 | `wav_from_pcm16` |
| $B_{\text{WAV}}$ | WAV 文件字节数 | 48,044 | PCM payload 加头部 |

### 代入图上的数

| 响应 | 代入 | 调用方看到的总数 |
|---|---|---:|
| raw PCM16 流 | $24000\times1\times2$ | chunk 共 48,000 字节 |
| WAV 头 | $12+24+8$ | 44 字节 |
| 完整 WAV 文件 | $48000+44$ | 48,044 字节 |
| 开场传输批 | $5\times37$ | 185 码，代表 400 ms |

### 编码边界 · 图外说明

浮点采样先截到 `[-1,1]`，乘 32,767，再转成有符号 16 位整数。raw PCM 没有容器头。图上的 WAV 大小只对应这个实现的 PCM16 writer，不代表所有 WAV 文件或压缩格式。本章没有真正合成这一秒声音。

### 接下来

本章到此结束。读者可以跟随文字和 voice 进入 37 码帧，区分传输和 decode 就绪，解释重读上下文为什么不等于重复输出，并核对调用方的 PCM 或 WAV 字节数。

出处：`sglang_omni/client/audio.py:240-286,371-379,416-460`；`sglang_omni/serve/openai_api.py:2356-2420`；`docs/cookbook/voxtral_tts.md:112-143`。固定到 `sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498`。
