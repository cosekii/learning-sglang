## 第 1 步 · 在输入结束前先试译

> **一句话：** Hy-SimulMT 收到 25,600 个采样就能先试译，不必等满 51,200 个。

### 图上是什么

- 本例有 3.2 秒英文语音，输出中文文字。**partial 请求**是在输入 segment 关闭前做的一次尝试。
- `WITHOUT PARTIALS` 是教学反事实，不是另一个线上模式。它要等全部 51,200 个采样到达才能发起请求。
- `WITH PARTIALS` 使用同一把声音时间尺。第一个请求在 25,600 个采样时可以开始，第二个在 51,200 个时可以开始。蓝色填充是已收到的声音，请求卡不表示 decode 耗时。
- 第 1 相填满 final-only 输入。第 2 相填入 partial 的前一半并显示第一个请求，第 3 相填入后一半并显示第二个请求。末尾问一次提前请求装有什么。

### 公式

$$S_1=16{,}000\ \mathrm{samples/s}\times1.6\ \mathrm{s}=25{,}600\ \mathrm{samples}$$

$$S_2=2S_1=51{,}200\ \mathrm{samples}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $S_1$ | 第一次 partial 边界的采样数 | 25,600 | `decode_interval_ms=1600`、16 kHz |
| $S_2$ | 构造 segment 的总采样数 | 51,200 | 两个 1.6 秒轮次 |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| 第一次 partial 边界 | $16{,}000\times1.6$ 个采样 | 25,600 个采样 |
| 整段声音 | $2\times25{,}600$ 个采样 | 51,200 个采样 |
| 整段时长 | $2\times1.6$ 秒 | 3.2 秒 |

### 源码背景 · 未画出

共享 worker 会跳过静音刷新，并根据正在处理的 buffer 末尾安排下次刷新，所以 decode 较慢时后续刷新可能合并。图上固定一个非静音例子，让每次列出的 decode 在下一个客户端事件前完成。图中不画 decode 时长，也不声称真实服务总在这些墙钟时刻开始。

### 接下来

第 2 步把前 25,600 个采样装进一次模型请求使用的音频位置。

来源：`sglang_omni/models/hy_simulmt/config.py:17-25`；`sglang_omni/serve/realtime/transcription_session.py:202-204,534-547,638-720`；`sglang_omni/models/hy_simulmt/streaming.py:34-70`。

## 第 2 步 · 把 1.6 秒装进 11 个位置

> **一句话：** 一轮声音先变成 160 个 mel 帧、21 个 encoder 帧，最后变成 11 个音频位置。

### 图上是什么

- **mel 帧**是 10 ms 声音特征的一片。**encoder 帧**是音频 encoder 读取 mel 块后压缩出的特征。**音频位置**是 prompt 里留给声音的一格。
- 第 1 相从采样推出 160 个 mel 帧。第 2 相把它们分成 100 和 60，分别应用卷积结果 13 和 8。第 3 相保留得到的 21 个 encoder 帧。
- 第 4、5 相把相邻 encoder 帧两两合并。十个 pair 使用 20 个真实帧，最后一个 pair 包含一个真实帧和一个橙色补帧，得到 11 个位置。蓝色表示声音的不同表示，橙色只表示额外补帧。
- 末尾问这次尝试若没有文字会留下什么。下一步用一条 history 记录回答，不编造可见输出。

### 公式

$$M=\frac{S_1}{160}=\frac{25{,}600}{160}=160$$

$$E(m)=\left\lfloor\frac{m}{100}\right\rfloor\times13+\left\lfloor\frac{m\bmod100+7}{8}\right\rfloor$$

$$A(m)=\left\lfloor\frac{E(m)+1}{2}\right\rfloor$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $M$ | 第一轮的 mel 帧数 | 160 | 160 采样 hop |
| $m$ | 形状公式的输入 mel 帧数 | 160 | 本轮 |
| $E(m)$ | 独立卷积块后的 encoder 帧数 | 21 | `audio_token_count` |
| $A(m)$ | 两两合并后的音频位置数 | 11 | `FrameStackAdapter` |

### 代入图上的数

| 操作 | 代入 | 结果 |
|---|---|---:|
| hop 时长 | $160\div16{,}000$ 秒 | 10 ms |
| mel 帧 | $25{,}600\div160$ | 160 |
| encoder 帧 | $1\times13+\lfloor(60+7)\div8\rfloor$ | $13+8=21$ |
| 音频位置 | $\lfloor(21+1)\div2\rfloor$ | 11 |
| pair 组成 | $10$ 个完整 pair $+1$ 个补帧 pair | 11 个 pair |

### 公式边界 · 不是音频轮次

代入 $m=0$ 得到 $E(0)=0$ 和 $A(0)=0$。这只是检查空输入的公式边界，不表示空音频合法。`TranslationTurn.end_sample` 必须大于零，request builder 也要求声音边界递增。

### 接下来

第 3 步让第一次尝试返回空结果，看哪条记录仍会进入 Hy-SimulMT 的 history。

来源：`sglang_omni/models/hy_simulmt/request_builders.py:29-54,125-177`；`sglang_omni/models/hy_simulmt/sglang_model.py:22-44,62-69,89-91`；`sglang_omni/models/hy_simulmt/streaming.py:14-25`；`tests/unit_test/hy_simulmt/test_translation.py:85-126`。

## 第 3 步 · 空译文也写入历史

> **一句话：** 成功返回空结果后，仍会把 `{end_sample: 25600, text: ""}` 追加到这段声音的 history。

### 图上是什么

- **history** 是逐轮记录组成的列表。每条记录保存本轮声音在哪里结束，以及这次尝试返回了什么文字。它属于当前活动 segment。
- partial 1 有 `is_final=false`，并带上 `hy_simulmt_history=[]`。空列表仍然是字段存在，所以请求使用同声传译指令。第 1 相把 WAV 的 25,600 帧写入 `pending_end_sample`。
- 第 2 相返回 `generated_text=""` 和空 hypothesis。第 3 相把 `{end_sample: 25600, text: ""}` 追加到同一个 history 数组。记录用蓝色表示，因为它为下一次请求保留声音边界和本轮结果。
- 本步不新增客户端事件。第 6 步会解释为什么不变的空文字不产生 partial 事件。

### 公式

$$H_1=H_0\mathbin{++}[(e_1,t_1)]=[\,]\mathbin{++}[(25{,}600,"")]$$

$$|H_0|=0\qquad |H_1|=1$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $H_0,H_1$ | partial 1 前后的 history | 空列表，然后一条记录 | `HySimulMTStreamingState.history` |
| $e_1$ | 第一轮声音相对 segment 起点的结束位置 | 25,600 个采样 | WAV 帧数 |
| $t_1$ | 第一轮生成的文字 | 空字符串 | 构造的空结果 |
| $\mathbin{++}$ | 成功的 partial 后追加 | 新增一条记录 | `update_hypothesis` |

### 代入图上的数

| 字段 | 之前 | partial 1 之后 |
|---|---|---|
| `pending_end_sample` | 0 | 25,600 |
| `history.length` | 0 | 1 |
| `generated_text` | 等待 | `""` |
| 返回的可见文字 | `""` | `""` |

### 源码背景 · 未画出

公开空轮回归测试把同样的记录交给下一次请求，验证两个音频项和一个轮末标记。本章的第一个空结果是为了展示这条规则而构造的分支。公开状态测试在另一个 partial 中使用「你好」；第 4 步会在这条空记录建立后使用这个字符串。

### 接下来

第 4 步重发完整的 3.2 秒 segment，用这条空记录把声音拆成两个 prompt 轮次，并给前一轮加上轮末标记。

来源：`sglang_omni/models/hy_simulmt/streaming.py:14-25,34-90`；`sglang_omni/models/hy_simulmt/request_builders.py:110-128`；`tests/unit_test/hy_simulmt/test_translation.py:129-148,214-255`。
