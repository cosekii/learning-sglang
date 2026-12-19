## 第 1 步 · 一个 patch 有 160 ms

> **一句话：** 四个 latent 帧组成一个 160 ms 的 patch，十次 Euler 更新把它的噪声改成新 patch。

### 图上是什么

- 这个**新构造例**的路线是 `文本 → FireRedTTS3 Speaker → patch → 声音`。**latent 帧**是 40 ms 声音特征。四帧组成一个 **patch**，即一个 `4 × 64` 的连续数值网格。
- 算式卡推出 `1 ÷ 25 s = 40 ms`、`4 × 40 = 160 ms` 和 `0.160 × 24,000 = 3,840 个采样`。每帧的 64 个值来自 checkpoint 配置。
- **Euler 更新**是从噪声向 patch 改一小步。第一相展示噪声和历史网格。第 1–10 相每次填满一个更新格，只改最后四帧；更早的 latent 保持为历史。最后一相显示新 patch。
- 底部卡片固定本章的两个 patch 算例：`2 × 160 = 320 ms`、`2 × 3,840 = 7,680 个采样`。`不重复` 是第 5、6 步要检查的要求。桌面和手机都用蓝色表示声音特征和 patch。
- 末尾问两次文本 feed 和一次 patch feed 的顺序。图中不把十次更新当成 160 ms：前者是操作次数，后者是声音时长。

### 公式

$$T_f=\frac{1}{25}\ \mathrm{s}=40\ \mathrm{ms}$$

$$T_p=4T_f=160\ \mathrm{ms}$$

$$N_p=24{,}000T_p=3{,}840\ \mathrm{samples}$$

$$N_2=2N_p=7{,}680\ \mathrm{samples}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $T_f$ | 一个 latent 帧的时长 | 40 ms | 每秒 25 个 latent 帧 |
| $T_p$ | 一个四帧 patch 的时长 | 160 ms | `patch_size=4` |
| $N_p$ | 一个 patch 对应的 24 kHz 采样数 | 3,840 | `audio_sample_rate=24000` |
| $N_2$ | 本章两个 patch 算例的采样数 | 7,680 | 两个 patch |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| latent 帧 | $1\div25$ 秒 | 40 ms |
| patch | $4\times40$ ms，含 $4\times64$ 个值 | 160 ms、256 个值 |
| 每个新 patch 的更新 | 十个填色格 | 10 次 Euler 更新 |
| 24 kHz 下的一个 patch | $0.160\times24{,}000$ 个采样 | 3,840 个采样 |
| 本章算例 | $2\times160$ ms；$2\times3,840$ 个采样 | 320 ms、7,680 个采样 |

### 源码背景 · 未画出

FireRedTTS3 使用连续 latent，不用 RVQ 音频码本。RedAE decoder 把 latent 帧变成 24 kHz 声音。本章从 patch 日程开始，不展开 RedAE 架构、flow 编译或求解器性能。

### 接下来

第 2 步把文本 token、padding 和 control token 放进产生这些 patch 的 `(2,1)` feed 日程。

来源：`docs/cookbook/firered_tts3.md:1-14`；`sglang_omni/models/firered_tts3/hf_config.py:53-87`；`sglang_omni/models/firered_tts3/flow_batch.py:35-82`；`sglang_omni/models/firered_tts3/flow_execution.py:99-153`。
