## 第 1 步 · 每 80 ms 来一个声音帧

> **一句话：** 听者每 80 ms 提供 1,920 个采样，实时路线要持续供应下一段回答播放窗。

### 图上是什么

- 本章另起一个 PersonaPlex realtime 例子。C0 指听者第 0 帧，即 80 ms 的输入声音。比较尺是 12.5 帧组成 1 秒。
- Mimi 码是描述声音的数字。算式卡推出每帧有 1,920 个采样，时长 80 ms。PCM16 字节和两个输出片段留到第 4 步。
- 单元 0 是由 C0 启动的工作。蓝色圆点带这份工作经过四个阶段，不是把 caller C0 自己变成回答音频。
- 图上的数据链是 `输入 C0 声音 → C0 的 8 个 caller 码 → 回答文字和 回答码 → 输出回答文字和声音`。预处理接收听者声音，Mimi 编码写出 caller 码，LM 写出回答文字和 回答码，code2wav 从同一条输出路线交回文字和声音。图中没有单独的文字 decode 框。
- 输入线写 C0 在 0 ms 到达，下一帧在 80 ms 到达。另一条回答播放线在 0–80 ms 已有回答播放，在 80–160 ms 需要下一段回答。这个构造的播放要求不播放 caller C0，也不表示生成会在 80 ms 时完成。
- 蓝色表示当前工作，绿色表示构造的回答播放窗，桌面和手机都有对应色块。第 5 相只改变回答播放窗，第 6 相才出现末尾问题。圆点留在 code2wav，直到下一轮开始。

### 公式

$$N=\frac{24{,}000\ \mathrm{samples/s}}{12.5\ \mathrm{frames/s}}=1{,}920\ \mathrm{samples/frame}$$

$$T=\frac{N}{24{,}000}=0.080\ \mathrm{s}\qquad12.5T=1\ \mathrm{s}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $N$ | 一个 caller 帧的声音采样数 | 1,920 | `SAMPLES_PER_FRAME` |
| $T$ | 一个 caller 帧的时长 | 80 ms | `FRAME_MS` |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| C0 | $24{,}000\div12.5$ 个采样 | 1,920 个采样 |
| C0 时长 | $1{,}920\div24{,}000$ 秒 | 80 ms |
| 一秒 | $12.5\times80$ ms | 1,000 ms |
| 实时路线 | 预处理 → Mimi 编码 → LM → code2wav | 4 个阶段 |

### 源码背景 · 未画出

离线模型使用另一张五阶段图和另一种生成预算。公开 H100 benchmark 测离线请求，不能证明实时延迟、语音质量或某个部署能赶上 80 ms 要求。第 1 本第 20 章第 1–3 步解释通用播放期限，Omni 第 4 章第 2–3 步解释可缓冲流。

### 接下来

第 2 步让首个单元和后续单元各输入一帧，分别数 LM 前向次数和返回的 回答帧数。

来源：`docs/cookbook/personaplex.md:34-39,69-75,95-106`；`sglang_omni/models/personaplex/architecture.py:14-22`；`sglang_omni/models/personaplex/config.py:123-155`；`sglang_omni/models/personaplex/session_hooks.py:195-267`；`sglang_omni/models/personaplex/realtime.py:55-111`。
