## 第 1 步 · 在输入结束前先试译

> **一句话：** Hy-SimulMT 收到 25,600 个采样就能先试译，不必等满 51,200 个。

### 图上是什么

- 这个**新构造例**有 3.2 秒英文语音，输出中文文字。请求路线是 `声音 → Hy-SimulMT 模型 → 客户端文字`；本章跟随模型的 partial 和 final 请求。
- **partial 请求**是在输入 segment 关闭前做的一次尝试。`WITH PARTIALS` 是实际路线，与对照组使用同一把声音时间尺。第一个请求在 25,600 个采样时可以开始，第二个在 51,200 个时可以开始。
- `FINAL-ONLY` 是教学反事实，不是另一个线上模式。它要等全部 51,200 个采样到达才能发起请求。蓝色填充是已收到的声音，请求卡不表示 decode 耗时。
- 第 1 相填入实际 partial 路线的前一半并显示第一个请求。第 2 相填入后一半并显示第二个请求。第 3 相填满 final-only 对照。末尾问一次提前请求装有什么。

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
- 手机卡片按同样的相位顺序变化。较小的公式区保留 `E(160)=13+8=21` 和 `A(160)=⌊(21+1)÷2⌋=11`；hop 时长和 `+7` 的代入可在桌面公式区及下表查看。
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

## 第 4 步 · 重发两个轮次

> **一句话：** partial 2 重发全部 51,200 个采样，沿空轮边界切开，并使用 22 个音频位置。

### 图上是什么

- **累计重发**指每次 partial 都包含活动 segment 从采样 0 到当前末尾的全部声音。因此请求 2 携带 0–51,200，而不只是新增的一半。
- 第 3 步的 history 记录提供 25,600 的切点。前一轮覆盖 0–25,600，当前轮覆盖 25,600–51,200。两者分别应用第 2 步的 `160 mel → 21 encoder → 11 个位置`。
- 前一轮写入 `text=""` 和 `<｜hy_EOT｜>`。**EOT** 是这次已完成模型轮次的结束标记，不是整段声音的结束。当前轮还没有 EOT。
- 蓝色格子是每轮的 11 个音频位置。总数是 `21 + 21 = 42` 个 encoder 帧和 `11 + 11 = 22` 个位置。Hy-SimulMT 生成构造的第二个结果「你好」，用橙色表示。手机把生产者和结果分成两行。最后一相追加它的 history 记录，使记录数变成两条。

### 公式

$$E_{\mathrm{partial\ 2}}=E(160)+E(160)=21+21=42$$

$$P_2=A(160)+A(160)=11+11=22$$

$$H_2=H_1\mathbin{++}[(51{,}200,\text{你好})]$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $E_{\mathrm{partial\ 2}}$ | 两个独立音频项的 encoder 帧总数 | 42 | 第 2 步应用两次 |
| $P_2$ | partial 2 的音频位置数 | 22 | 逐项合并和奇数尾补帧 |
| $H_2$ | partial 2 成功后的 history | 两条记录 | `update_hypothesis` |
| $\text{你好}$ | 构造的第二个结果 | 公开 fixture 字符串 | `test_translation.py:228-241` |

### 代入图上的数

| 对象 | 声音范围 | 转换 | 结束标记 |
|---|---|---|---|
| 前一轮 | 0–25,600 个采样 | $160\to21\to11$ | 空文字 + `<｜hy_EOT｜>` |
| 当前轮 | 25,600–51,200 个采样 | $160\to21\to11$ | 尚未写入 |
| partial 2 合计 | 0–51,200 个采样 | $42$ 个 encoder 帧，$22$ 个位置 | prompt 中一个 EOT |

### 源码背景 · 未画出

builder 检查历史边界是否递增且不超过完整波形。它为每轮创建一个 multimodal item，并因 `hy_simulmt_history` 存在而写入同声传译指令。重发声音说明请求内容，不说明引擎 cache 是否避免重复计算。

### 接下来

第 5 步提交同一段声音。final 请求省略 history 字段，把 3.2 秒作为一个音频项读取。

来源：`sglang_omni/models/hy_simulmt/request_builders.py:110-177`；`sglang_omni/models/hy_simulmt/sglang_model.py:22-44,89-91`；`sglang_omni/models/hy_simulmt/streaming.py:63-90`；`tests/unit_test/hy_simulmt/test_translation.py:129-148,214-255`。

## 第 5 步 · final 不带历史重新翻译

> **一句话：** final 请求省略 partial 历史，把整段声音装进 21 个位置，而不是 22 个。

### 图上是什么

- **fresh final** 是不带 partial 历史的普通整段翻译。`input_audio_buffer.commit` 将同样的 0–51,200 个采样排入这个请求。
- `PARTIAL 2` 保留两轮 prompt、同声传译指令和 22 个蓝色位置格。`FINAL` 把 history 字段改为**省略**，选择普通翻译，并读取一个完整音频项。字段省略不同于第一次 partial 中字段存在但列表为空。
- 两个面板都有 42 个 encoder 帧，并使用相同的格子宽度和起点。partial 2 有 `11 + 11 = 22` 格，因为两条奇数链各需一个补尾。final 是 `320 mel → 42 encoder → 21`，因为偶数链组成 21 个完整 pair，不需要补帧。
- Hy-SimulMT 生成 final 结果「你好，世界。」，用橙色表示。两条旧 history 记录保持不动，不随 final 发送，也不新增第三条。末尾问客户端保留哪份文字。

### 公式

$$E(320)=3\times13+\left\lfloor\frac{20+7}{8}\right\rfloor=39+3=42$$

$$F=A(320)=\left\lfloor\frac{42+1}{2}\right\rfloor=21$$

$$P_2-F=22-21=1\qquad |H_{\mathrm{final}}|=|H_2|=2$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $F$ | final 完整音频项的位置数 | 21 | `audio_token_count(320)` |
| $P_2$ | partial 2 的位置数 | 22 | 第 4 步 |
| $H_{\mathrm{final}}$ | final 返回后保留的旧 history | 两条记录 | `pending_final` 直接返回 |

### 代入图上的数

| 面板 | 音频项 | encoder 帧 | pair | 位置 |
|---|---|---:|---|---:|
| partial 2 | 两个 1.6 秒轮次 | $21+21=42$ | 每轮 $10$ 个完整 pair + $1$ 个补帧 pair | $11+11=22$ |
| final | 一个 3.2 秒片段 | $320$ mel $\to42$ | $21$ 个完整 pair，没有奇数尾 | $21$ |
| 差值 | 同样的声音 | $42-42=0$ | 两个奇数尾对零个 | $22-21=1$ |

### 源码背景 · 未画出

公式里的 `39 + 3 = 42` 拆分在这里推导，没有画到图上。舞台只显示它的 `320 mel → 42 encoder` 结果。final 分支不把生成文字追加到 history，也不清空已有的两条记录。图中保留它们，标成没有随 final 发送的旧 partial 状态。少一个位置只描述本例的 prompt 形状，不证明计算更少、延迟更低、cache 复用或翻译更好。

### 接下来

第 6 步跟随空 partial、非 final 的「你好」和 final 的「你好，世界。」到客户端，看最终 segment 怎样替换此前显示，并提供 `transcription.completed`。

来源：`sglang_omni/models/hy_simulmt/streaming.py:63-90`；`sglang_omni/models/hy_simulmt/request_builders.py:110-128`；`sglang_omni/models/hy_simulmt/sglang_model.py:22-44,89-91`；`sglang_omni/serve/realtime/transcription_session.py:608-636,734-807`；`tests/unit_test/hy_simulmt/test_translation.py:243-255`。

## 第 6 步 · 同一段译文交给客户端

> **一句话：** 客户端把非 final 的「你好」替换成 final 的「你好，世界。」，`transcription.completed` 使用最终文字。

### 图上是什么

- 三张回顾卡保留本章身份：partial 1 返回空并增加一条 history，partial 2 使用 22 格并返回「你好」，final 使用 21 格并返回「你好，世界。」。
- partial 1 先改变 history，再由 session 比较文字。返回的空字符串等于 `segment.last_text`，所以 partial 事件被抑制，客户端显示仍为空。
- partial 2 发出 `transcription.segment`，字段为 `segment_id=0`、`audio_end_ms=3200`、`is_final=false` 和「你好」。舞台把这个事件解释为一次文字更新。同一个客户端文字记录变为「你好」。
- `input_audio_buffer.committed` 确认声音 segment 已关闭，它先于最终翻译到达。随后 final 的 `transcription.segment` 携带 `is_final=true` 和「你好，世界。」，改变同一个显示，并向 `committed_segments` 追加一条留给完成事件的记录。
- 客户端发送 `transcription.done` 后，session 等待 pending finals，再用已提交的最终文字发送 `transcription.completed`。回顾保留两条规则：partial 用累计声音和逐轮历史，final 用不带历史的整段声音。

### 公式

$$T_0=""\qquad T_1=\text{你好}\qquad T_2=\text{你好，世界。}$$

$$\mathrm{completed.text}=T_2\qquad |\mathrm{committed\_segments}|=1$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---|---|
| $T_0$ | 空 partial 不变后的客户端文字 | 空字符串 | `text == segment.last_text` |
| $T_1$ | partial 2 后的客户端文字 | `你好` | 非 final `TranscriptionSegment` |
| $T_2$ | final 后的客户端文字 | `你好，世界。` | final `TranscriptionSegment` |
| $\mathrm{completed.text}$ | 交给完成事件消费者的文字 | $T_2$ | 一条已提交的 final segment |

### 代入图上的数

| 顺序 | 记录或事件 | 客户端效果 |
|---|---|---|
| 1 | 空 partial：history +1，文字不变 | 没有新的 `transcription.segment`，$T_0=""$ |
| 2 | `transcription.segment(is_final=false, audio_end_ms=3200)` | $T_1=$「你好」 |
| 3 | `input_audio_buffer.committed` | 声音关闭，final 仍待完成 |
| 4 | `transcription.segment(is_final=true)` | $T_2=$「你好，世界。」 |
| 5 | `committed_segments` +1 | 一条最终记录 |
| 6 | `transcription.done` → `transcription.completed` | 完成事件使用 $T_2$ |

### 源码背景 · 未画出

`queue_final` 在 final segment 前发送 commit 回执。`handle_transcription_done` 提交剩余输入，等待 final waiters，按 ID 排序 committed segments，再拼接文字。本例只有一个 segment，所以 completed 文字就是 final segment 的文字。图中展示事件顺序，不表示实时延迟或模型质量。

### 接下来

本章结束。partial 读取累计声音和逐轮历史，final 读取不带历史的整段结果，完成输出读取最终 committed segment。

来源：`sglang_omni/models/hy_simulmt/streaming.py:72-90`；`sglang_omni/serve/realtime/transcription_session.py:608-636,734-807,843-879`；`sglang_omni/serve/realtime/events.py:97-110`。
