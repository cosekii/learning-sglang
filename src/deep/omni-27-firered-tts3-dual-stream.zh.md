## 第 1 步 · 一个 patch 有 160 ms

> **一句话：** 四个 latent 帧组成一个 160 ms 的 patch，十次 Euler 更新把它的噪声改成新 patch。

### 图上是什么

- 这个**新构造例**的路线是 `文本 → FireRedTTS3 Speaker → patch → 声音`。一个**声音特征帧**有 40 ms 声音特征。四帧组成一个 **patch**，即一个 `4 × 64` 的连续数值网格。
- 算式卡推出 `1 ÷ 25 s = 40 ms`、`4 × 40 = 160 ms` 和 `0.160 × 24,000 = 3,840 个采样`。每帧的 64 个值来自 checkpoint 配置。
- 每个格子都是从噪声向 patch 改一次。第一相展示噪声和早期 patch 网格。随后十相每次填满一个格子，只改最后四帧；更早的 latent 不动。最后一相显示新 patch。
- 底部卡片固定本章的两个 patch 算例：`2 × 160 = 320 ms`、`2 × 3,840 = 7,680 个采样`。这两个 patch 的总量也用于第 2、5、6 步的日程和停止算例。桌面和手机都用蓝色表示声音特征和 patch。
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

源码把每次小更新称为 **Euler 更新**。FireRedTTS3 使用连续 latent，不用 RVQ 音频码本。RedAE decoder 把 latent 帧变成 24 kHz 声音。本章从 patch 日程开始，不展开 RedAE 架构、flow 编译或求解器性能。

### 接下来

第 2 步把文本 token、padding 和 control token 放进产生这些 patch 的 `(2,1)` feed 日程。

来源：`docs/cookbook/firered_tts3.md:1-14`；`sglang_omni/models/firered_tts3/hf_config.py:53-87`；`sglang_omni/models/firered_tts3/flow_batch.py:35-82`；`sglang_omni/models/firered_tts3/flow_execution.py:99-153`。

## 第 2 步 · 两次文本 feed，再一次 patch feed

> **一句话：** 测试的 `(2,1)` 日程让每组两次文本 feed 后接一次产生 patch 的 C，七次 feed 做出两个 patch。

### 图上是什么

- `(2,1)` 表示每组两次文本 feed 后接一次 patch feed。**C** 是 control token 0：它标记 patch 工作，同时在引擎输入轨道上保留有效 token，不是采样得到的声音 token。**P** 是文本 padding 151671，用来填满空文本位。
- 第一张卡是首次 feed，之后是 decode 1–6。蓝卡是文本 feed，橙色 C 卡是产生 patch 的 feed。`total` 是该 feed 后的累计 patch 数，不是位置或时间。
- 完整组是 `G1 = [101,102,C] → patch 1` 和 `G2 = [103,P,C] → patch 2`。最后的 P 属于下一组。手机用两排保留同样的七张卡和计数。
- 末尾进入一次 C feed 内部。下一步展示十次改动怎样做出 patch。

### 代入图上的数

| 引擎切换 | feed | 之后的 patch 数 |
|---|---:|---:|
| 首次 feed，测试中称为 `post_prefill` | 101 | 0 |
| decode 1 | 102 | 0 |
| decode 2 | C，token 0 | 1 |
| decode 3 | 103 | 1 |
| decode 4 | P，token 151671 | 1 |
| decode 5 | C，token 0 | 2 |
| decode 6 | P，token 151671 | 2 |

### 源码背景 · 未画出

实现从 checkpoint 读取 `text_latent_interleave_ratio`。其他测试也覆盖 `(2,3)` 和 `(3,3)`。舞台固定文档中的 Speaker `(2,1)` 例子，不声称所有 checkpoint 都使用它。另一条引擎预算公式是 `ceil((2 + 1) ÷ 1 × 600) + 20 = 1,820`：每个 patch 三次 feed，最多 600 个 patch，再加 20 个 slack token。它预算 feed 步数，不是声音 token 或输出 token，特意不画到舞台上。

### 接下来

第 3 步打开一次 C feed，跟随噪声、文本提示和两行变化量走过十次更新。

来源：`sglang_omni/models/firered_tts3/preprocessing.py:117-125`；`sglang_omni/models/firered_tts3/model_runner.py:421-473`；`sglang_omni/models/firered_tts3/request_builders.py:35-41`；`sglang_omni/models/firered_tts3/payload_types.py:24-28,225-249`；`tests/unit_test/firered_tts3/test_text_ar_state_machine.py:352-380`；`tests/unit_test/firered_tts3/test_request_builders.py:303-317`。

## 第 3 步 · 十次改动做出一个 patch

> **一句话：** 每次 C feed 在十次更新中混合两行变化量，只改新的四帧尾部。

### 图上是什么

- **patch 计算器**是把噪声改成 patch 的模型部分。**变化量**表示一次更新让数值改变多少。输入是这次 C feed 的 `4 × 64 = 256` 个噪声值、早期 patch 和文本提示。
- 混合使用两行。第 1 行使用文本提示；第 2 行使用同样的噪声和早期 patch，但把提示乘零。蓝色表示这些有提示的输入。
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

源码把 patch 计算器称为 DiT，把变化量称为 velocity，把这次混合称为 classifier-free guidance。它用十一个 cosine 时间点完成十次更新，并用 `dt` 应用混合变化量。本步只拆混合算式，不指定教学 `dt`，也不复现模型轨迹。公开测试比较 eager 和 graph 的输出形状和值；本章没有运行模型。

### 接下来

第 4 步把完成的 patch 交给 vocoder，并把同一个 patch 折回下一次 backbone 输入。

来源：`docs/cookbook/firered_tts3.md:1-14,25,259-267`；`sglang_omni/models/firered_tts3/flow_batch.py:35-82`；`sglang_omni/models/firered_tts3/flow_execution.py:99-153`；`tests/unit_test/firered_tts3/test_flow_graph.py:24-54,106-128`。

## 第 4 步 · 一个 patch，两个消费者

> **一句话：** vocoder 立即收到每个 patch，PatchEncoder 再把同一个 patch 折成下一次 backbone 输入。

### 图上是什么

- **vocoder** 把 latent patch 变成声音。**PatchEncoder** 把一个 patch 折成文本模型的一份输入，这个模型就是在第 3 步给出提示的模型。反馈 **embedding** 是这个文本模型的一条输入向量。本步设置 `stream=true`，所以 vocoder 立即收到每个 patch。
- 蓝色 `4 × 64` patch 在第 1 相分叉。第 2 相给 vocoder 发送一个 patch；第 3 相显示第 1 步推出的 3,840 个媒体采样。这是 dual-stream 的一条消息，不是分档 chunk。
- 第 4、5 相运行八层 PatchEncoder，并排队一个 2,048 维反馈 embedding。算式是 `4 × 64 = 256` 个输入值变成一个输出向量，不是把 256 个值变成一个数。
- 第 6 相让下一次 C feed 使用排队的 embedding，替代 control token 的普通 token embedding。橙色表示 vocoder 和反馈输出。同一个 patch 现在有声音消费者和下次输入消费者。
- 手机保留两个消费者、一个 patch 的 stream 计数、queue 计数和下一次 C 的替换。末尾问这个循环何时停止。

### 公式

$$V=4\times64=256\ \mathrm{input\ values}$$

$$E=\operatorname{PatchEncoder}(V)\in\mathbb{R}^{2048}$$

$$N_p=0.160\times24{,}000=3{,}840\ \mathrm{samples}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $V$ | 生成的 patch 中的数值 | 256 | 第 1 步的 `4 × 64` |
| $E$ | 给下一次 C feed 的折叠反馈 embedding | 2,048 个值 | backbone hidden size |
| $N_p$ | patch 对应的媒体采样数 | 3,840 | 第 1 步的 24 kHz 换算 |

### 代入图上的数

| 对象 | 之前 | 之后 |
|---|---|---|
| `streamed_patches` | 0 | 向 vocoder 发送 1 个 patch |
| PatchEncoder 输入 | $4\times64$ 个 latent 值 | 256 个值 |
| PatchEncoder 输出 | 没有排队 embedding | 一个 2,048 维 embedding |
| `pending_feedback_queue` | 0 | 给下一次 C feed 的 1 份 embedding |
| 媒体对应量 | 一个 160 ms patch | 3,840 个采样 |

### 源码背景 · 未画出

公开流式测试创建三个 patch，观察到 chunk 大小 `[1,1,1]`，随后没有第四条消息。非 dual-stream 请求使用另一条 1／2／4 个 patch 的分档路线。本章只跟随 dual stream，不把那条分档路线混入本日程。

### 接下来

第 5 步先让停止用的 patch 产出，再由下一次 patch feed 决定循环是否结束。

来源：`sglang_omni/models/firered_tts3/modules.py:229-278`；`sglang_omni/models/firered_tts3/flow_batch.py:140-155`；`sglang_omni/models/firered_tts3/embeddings.py:220-269`；`sglang_omni/models/firered_tts3/request_builders.py:227-275`；`tests/unit_test/firered_tts3/test_request_builders.py:348-369`。

## 第 5 步 · 下一次 patch feed 决定停止

> **一句话：** 先保留停止 patch，下一次 patch feed 再检查分数和最小数量。

### 图上是什么

- **stop head** 给出可以结束循环的分数。**min_patches** 是允许停止前必须已有的 patch 数。本测试的 threshold 是 0.0、最小数量是 2；构造分数 0.0 用来写清第一个比较。
- 日程保留第 2 步的七次 feed。decode 5 产生第二个 patch。decode 6 是下一次 patch feed：它在 patch 已存在后检查分数和数量，然后返回 C 而不是 P。橙色先标停止 patch，再标停止判断；蓝色仍是文本 feed。
- 两个检查是 `0.0 ≥ 0.0` 和 `2 ≥ 2`。都通过，所以 decode 6 返回 C，以 `FINISH · stop matched C` 结束，保留两个 patch，不生成第三个。手机用两行保留同样的检查和完成数量。
- 独立的默认值卡不是本测试配置。它给出 threshold 0.5 和至少六个 patch，所以 `6 × 160 = 960 ms`；Speaker 上限是 `600 × 160 ms = 96 s`。
- 末尾在这次判断 feed 前暂停，问 re-prefill 怎样恢复而不重复停止 patch。

### 公式

$$\mathrm{stop}\iff s\ge\theta\ \land\ p\ge m$$

$$0.0\ge0.0\ \land\ 2\ge2\implies\mathrm{stop}$$

$$T_{\min}=6\times160=960\ \mathrm{ms}\qquad T_{\max}=600\times160\ \mathrm{ms}=96\ \mathrm{s}$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $s$ | stop head 分数 | 0.0 | 构造分数 |
| $\theta$ | 本测试的 threshold | 0.0 | 公开停止顺序测试 |
| $p$ | 已生成的 patch 数 | 2 | 测试中的 decode 5 |
| $m$ | 本测试的最小 patch 数 | 2 | 公开停止顺序测试 |
| $T_{\min},T_{\max}$ | 默认最短和 Speaker 最长媒体时长 | 960 ms、96 s | 公开默认值 |

### 代入图上的数

| 事件 | patch 数 | 停止状态 |
|---|---:|---|
| decode 1–4 | 0、1、1、1 | 未结束 |
| decode 5 | 2 | 停止 patch 已存在，尚未结束 |
| decode 6 | 2 | `0.0 ≥ 0.0` 且 `2 ≥ 2`，所以结束 |
| 判断后新增 patch | 0 | 没有第三个 patch |

### 源码背景 · 未画出

实现把停止记为 `FINISH_MATCHED_TOKEN(CONTROL_TOKEN_ID)`。stop head 使用 sigmoid 概率。threshold 为 0.0 时，公开测试的分数检查对任何有限概率都通过；舞台上的 0.0 只是一个具体代入。另一条同步、非 dual-stream 的优化可以在数量不足时跳过 stop head，但它不改变最小数量或 threshold，也不在本科 dual-stream 画面内。

### 接下来

第 6 步在这次 feed 附近 retract 请求，重放保留的输入，并检查恢复和 pending stop 都不会新增 patch。

来源：`docs/cookbook/firered_tts3.md:259-267`；`sglang_omni/models/firered_tts3/model_runner.py:432-473,495-532`；`tests/unit_test/firered_tts3/test_text_ar_state_machine.py:245-289,383-400`。

## 第 6 步 · 重放 feed，不重复 patch

> **一句话：** re-prefill 重建保留 feed 和状态，再按情况恢复 P 或返回 C 停止，不新增 patch。

### 图上是什么

- **re-prefill** 重放保留 feed 来重建请求状态。**暂停**会停止请求并清理临时工作区，同时保留两个已生成 patch 和噪声生成器停下的位置。
- 两种情况都在第二个 patch 之后、decode 6 之前暂停，但停止配置不同。**情况 A** 使用第 2 步的无停止预测日程。**情况 B** 使用第 5 步的停止预测测试。左 panel 是不中断 decode：六个保留 feed 为 `101 → 102 → C → 103 → P → C`，两个 patch，next feed 为 P，每个 patch 只交给 vocoder 一次。右 panel 在相同位置使用相同数值。
- `now:` 卡重放文本 101、102、103、P，再用保留 patch 的 embedding 重放两个 C。它生成 0 个 patch，恢复保存的提示和噪声状态。这个暂停点没有需要重新排队的中断反馈。
- **情况 A** 没有停止预测，恢复普通的下一 feed P，与不中断 decode 相同。**情况 B** 有停止预测：重放返回 C，patch 更新 0 次；之后的 decode 完成停止，不再生成 patch。此分支的右卡显示 C，不显示 P。
- 蓝色表示保留记录，橙色表示下一结果。回顾保留两种结果：情况 A 恢复 P，情况 B 以 C 停止，patch 数保持 `2 → 2`。每个 patch 只交给 vocoder 一次，pending stop 新增 0 个。本章收束 FireRed 部分，不虚构下一章。

### 公式

$$p_{\mathrm{after}}=p_{\mathrm{before}}+\Delta p=2+0=2$$

$$f_A=P\qquad f_B=C\qquad N_{\mathrm{flow\ runs\ after\ stop}}=0$$

| 符号 | 是什么 | 本步的值 | 从哪来 |
|---|---|---:|---|
| $p_{\mathrm{before}},p_{\mathrm{after}}$ | 重放前后保留的 patch 数 | 2、2 | `latent_patches` 和重放测试 |
| $\Delta p$ | 重放或 pending stop 新增的 patch 数 | 0 | 保留 patch 不再运行 flow |
| $f_A$ | 情况 A 的普通下一 feed | P | 第 2 步的日程 |
| $f_B$ | pending-stop 分支返回的 token | C | `stop_pending` 和 `CONTROL_TOKEN_ID` |
| $N_{\mathrm{flow\ runs\ after\ stop}}$ | `stop_pending` 后的 flow 调用数 | 0 | 延迟停止的归属 |

### 代入图上的数

| 状态 | patch 数 | 下一结果 | 新增 patch |
|---|---:|---|---:|
| retract 前 | 2 | 普通路径为 P | — |
| 重放文本和两个保留 C | 2 | 按保留顺序重建 | 0 |
| 情况 A：恢复 | 2 | P | 0 |
| 情况 B：`stop_pending` 后由 decode 完成 | 2 | C，再由 decode 完成 | 0 |

### 源码背景 · 未画出

源码把暂停称为 retract，并用 `stop_pending` 记录重放中发现的停止。重放还恢复早先提供 patch 条件的 hidden 行（保存的文本模型提示），一般情况下最多允许一个被中断的反馈 patch。本例的两 patch 暂停点没有需要重新排队的中断反馈。测试逐个暂停点对比不中断 decode，并在延迟停止后反复 retract。其中一些 runner 层测试强制使用 Instruct variant；它们证明重放机制，不证明公开 Instruct HTTP 支持 dual stream。本章公开请求仍只使用 Speaker，并设置 `stream=true`。

### 本部分收束

第 1 步推出 160 ms patch。第 2–4 步跟随它的日程、构造和两个消费者。第 5–6 步证明停止 patch 先于停止判断存在，重放不会再次创建它。

来源：`sglang_omni/models/firered_tts3/model_runner.py:180-270,591-650`；`sglang_omni/models/firered_tts3/embeddings.py:136-201`；`sglang_omni/models/firered_tts3/prefill.py:129-182,185-255`；`tests/unit_test/firered_tts3/test_retraction_reprefill.py:174-280,343-391`。
