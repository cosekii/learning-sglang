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

## 第 2 步 · 两次文本 feed，再一次 patch feed

> **一句话：** 测试的 `(2,1)` 日程让每组两次文本 feed 后接一次产生 patch 的 C，七次 feed 做出两个 patch。

### 图上是什么

- `(2,1)` 表示每组两次文本 feed 后接一次 patch feed。**C** 是 control token 0：它在 SGLang 引擎轨道上保留一个词表内 token，不是采样得到的声音 token。**P** 是文本 padding 151671。
- 卡片依次展示从 `post_prefill` 到 decode 6 的公开顺序。蓝卡是文本 feed，橙色 C 卡是产生 patch 的 feed。`p` 是该 feed 后已经生成的 patch 数，不是位置或时间。
- 完整组是 `G1 = [101,102,C] → patch 1` 和 `G2 = [103,P,C] → patch 2`。最后的 P 属于下一组。手机用两排保留同样的七张卡和计数。
- 日程后显示预算卡：每个 patch 三次引擎 feed，最多 600 个 patch，再加 20 个 slack token，得到 1,820。这是引擎步数预算，不是 1,820 个声音 token 或输出 token。
- 末尾进入一次 C feed 内部。下一步展示第 1 步介绍的十次更新。

### 公式

$$B=\left\lceil\frac{T+A}{A}\times M\right\rceil+20$$

$$B=\left\lceil\frac{2+1}{1}\times600\right\rceil+20=1{,}820$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $T$ | 一组的文本 feed 数 | 2 | Speaker `(2,1)` 算例 |
| $A$ | 一组的 patch feed 数 | 1 | Speaker `(2,1)` 算例 |
| $M$ | 最大 patch 数 | 600 | Speaker 请求默认值 |
| $B$ | 引擎 decode 步数预算 | 1,820 | `engine_token_budget` |

### 代入图上的数

| 引擎切换 | feed | 之后的 patch 数 |
|---|---:|---:|
| `post_prefill` | 101 | 0 |
| decode 1 | 102 | 0 |
| decode 2 | C，token 0 | 1 |
| decode 3 | 103 | 1 |
| decode 4 | P，token 151671 | 1 |
| decode 5 | C，token 0 | 2 |
| decode 6 | P，token 151671 | 2 |
| 预算 | $(2+1)\div1\times600+20$ | 1,820 |

### 源码背景 · 未画出

实现从 checkpoint 读取 `text_latent_interleave_ratio`。其他测试也覆盖 `(2,3)` 和 `(3,3)`。舞台固定文档中的 Speaker `(2,1)` 例子，不声称所有 checkpoint 都使用它。

### 接下来

第 3 步打开一次 C feed，跟随噪声、条件和两行引导输入走过十次 Euler 更新。

来源：`sglang_omni/models/firered_tts3/preprocessing.py:117-125`；`sglang_omni/models/firered_tts3/model_runner.py:421-473`；`sglang_omni/models/firered_tts3/request_builders.py:35-41`；`sglang_omni/models/firered_tts3/payload_types.py:24-28,225-249`；`tests/unit_test/firered_tts3/test_text_ar_state_machine.py:352-380`；`tests/unit_test/firered_tts3/test_request_builders.py:303-317`。

## 第 3 步 · 十次引导更新做出一个 patch

> **一句话：** 每次 C feed 在十次 Euler 更新中混合两行 DiT 变化量，只改新的四帧尾部。

### 图上是什么

- **DiT** 是 patch 计算器。**velocity（变化量）**表示一次更新让数值改变多少。输入是这次 C feed 的 `4 × 64 = 256` 个噪声值、保留的 latent 历史和 backbone 条件，图上称为文本提示。
- **guidance（引导）**混合两行。第 1 行使用条件；第 2 行使用同样的噪声和历史，但把条件乘零。蓝色表示这些有条件的输入。
- 混合使用 Speaker 的 `inference_cfg=1.2`，所以 `v = 2.2v_c − 1.2v_u`。明确标为构造的算例设 `v_c=3`、`v_u=1`，得到 `v=5.4`。它们只是算术输入，不是实测模型激活。
- 第 3–12 相填满第 1 步的十次更新轨。橙色表示混合后的更新和结果 patch。每次只改最后四帧，更早的 latent 历史不动。末相保留输入、两行、混合、更新和新 `4 × 64` patch 的完整链。
- 手机用小卡保留同样的两行、构造混合和更新计数。末尾问完成的 patch 交给哪些消费者。

### 公式

$$v=(1+g)v_c-gv_u$$

$$v=2.2v_c-1.2v_u=2.2\times3-1.2\times1=5.4$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $g$ | classifier-free guidance 强度 | 1.2 | Speaker `inference_cfg` |
| $v_c$ | 有条件的变化量 | 3 | 构造算术输入 |
| $v_u$ | 零条件的变化量 | 1 | 构造算术输入 |
| $v$ | Euler 更新使用的混合变化量 | 5.4 | `euler_flow_loop` 公式 |

### 代入图上的数

| 对象 | 算式 | 结果 |
|---|---|---:|
| 噪声网格 | $4\times64$ 个值 | 256 个值 |
| 引导行 | 一行有条件 + 一行零条件 | 2 行 DiT |
| 有条件权重 | $1+1.2$ | 2.2 |
| 构造混合 | $2.2\times3-1.2\times1$ | 5.4 |
| 每次 C patch feed 的更新 | 十个填色格 | 10 次更新 |

### 源码背景 · 未画出

源码用十一个 cosine 时间点完成十次更新，并用 `dt` 应用混合变化量。本步只拆混合算式，不指定教学 `dt`，也不复现模型轨迹。公开测试比较 eager 和 graph 的输出形状和值；本章没有运行模型。

### 接下来

第 4 步把完成的 patch 交给 vocoder，并把同一个 patch 折回下一次 backbone 输入。

来源：`docs/cookbook/firered_tts3.md:1-14,214-223`；`sglang_omni/models/firered_tts3/flow_batch.py:35-82`；`sglang_omni/models/firered_tts3/flow_execution.py:99-153`；`tests/unit_test/firered_tts3/test_flow_graph.py:24-54,106-128`。
