## 第 1 步 · 两种输出摆法，一样长

> **一句话：** 同样九帧输入得到两个 360 ms 输出；content 对齐在 A0–A2 前放六个零帧，A3–A8 没有格子可放。

### 图上是什么

- Magenta RT3 把一段音乐变成伴奏。每次 `POST /v1/chat/completions` 请求送一整段音乐，返回一个伴奏文件。请求 1 选择 `STREAM`；请求 2 不选，得到 `CONTENT`。音乐和其他设置相同。`output_alignment` 选择回答的位置，`STREAM` 和 `CONTENT` 是两个选项。
- 一帧是 40 ms 声音，每格放一帧。At 是本节给由输入帧 t 算出的伴奏起的标记。输入行有编号 0 到 8 的九帧，共 360 ms。
- stream 行把 A0 到 A8 留在各自格子。A0 是首份真实回答，不是被丢弃的 priming 输出。蓝色色块表示回答卡。请求未选择对齐方式时使用 content。它默认移六格，让伴奏延后于输入。content 行先出现六个 `0` 卡；零卡的声音值全是零，所以是静音，灰色色块表示这些卡。
- 动画随后把 A0、A1、A2 复制到 content 的第 6、7、8 格。末相的 stream 行里，A3 到 A8 用橙色虚线框标出，因为 content 的九格没有它们的位置。CONTENT 提示旁的橙色虚线色块标出这个状态。它们不会追加到文件后面。
- 两个输出行都有九帧，都是 360 ms。content 以六个零帧开头，开头静音共 240 ms，随后是真实回答 A0–A2。只有三个回答有目标格。

### 公式 · 仅限本步的九帧例子

这些等式只描述台上 $N=9$、$L=6$ 且 $N>L$ 的情况，不要套到更短的输入。

$$D=N\times F=9\times40\ \mathrm{ms}=360\ \mathrm{ms}$$

$$S=L\times F=6\times40\ \mathrm{ms}=240\ \mathrm{ms}$$

$$X=L\times F=6\times40\ \mathrm{ms}=240\ \mathrm{ms}$$

$$K=N-L=9-6=3$$

| 符号 | 是什么 | 图上的值 | 从哪来 |
|---|---|---:|---|
| $N$ | 输入帧数，也是每个输出的格数 | 9 | 公开离线测试 |
| $F$ | 一帧的时长 | 40 ms | `docs/cookbook/magenta_rt3.md:3,33` |
| $D$ | 任一输出的时长 | 360 ms | $N\times F$ |
| $L$ | content 对齐新增的零帧数 | 6 | `CONTENT_LEAD_FRAMES` |
| $S$ | 六个零帧构成的开头静音 | 240 ms | $L\times F$ |
| $X$ | content 额外移位和公开播放延迟 | 240 ms | $L\times F$ |
| $K$ | 有 content 目标格的回答数 | 3 | $N-L$ |

### 代入图上的数

| 数量 | 代入 | 结果 |
|---|---|---:|
| stream 输出时长 | $9\times40\ \mathrm{ms}$ | 360 ms |
| content 输出时长 | $9\times40\ \mathrm{ms}$ | 360 ms |
| content 开头静音 | $6\times40\ \mathrm{ms}$ | 240 ms |
| content 额外移位 | $6\times40\ \mathrm{ms}$ | 240 ms |
| 复制进 content 的回答 | $9-6$ | A0、A1、A2 |
| 没有目标格的回答 | $9-3$ | A3–A8 |

返回的 content 文件开头有 240 ms 静音。输入和 CONTENT 同时从 0 ms 播放时，CONTENT 前 240 ms 是静音，随后真实回答 A0 开始。这段延迟就是公开的对齐规则；At 标记回答由哪一帧输入算出，不表示回答会在那一帧输入旁边播放。

### 公开证据与边界

公开离线测试构造两个 `StagePayload` 输入，没有发送 HTTP 请求。测试使用九帧，检查 stream 和 content 输出的形状都为 `(9, 1920, 2)`，并检查 content 第 0–5 格都是零。它还把 content 第 6–8 格与 `live[1:4]` 的前三份真实回答帧逐一比较（`test_offline_alignment.py:66-81`）。HTTP 路线和每次响应一个文件的画法来自 `docs/cookbook/magenta_rt3.md:75-103`。

engine 的 `outputs[0]` 是静音 priming，`align_output(output[1:], …)` 把它丢弃（`engine.py:159-165`；`offline.py:217`）。A0 是 `live[1]`，即首份真实回答，不是那个 priming 输出。cookbook 的「7 个静音帧」说法描述 realtime 播放延迟，与这个固定的离线测试不一致。本章以固定测试为准：返回的 content 文件先有六个静音帧，共 240 ms，然后是 A0–A2。

另一个三帧 `align_output` 测试返回三个静音帧，共 120 ms，没有复制任何回答（`test_offline_alignment.py:84-87`）。这个短输入例子不在上面的代入公式范围内，不会产生 240 ms 静音或负数回答数。

`align_output` 在 stream 模式原样返回输入。在 content 模式，它分配同样形状的零张量，只把第 6 格以后放得下的回答复制进去（`offline.py:158-169`）。台上用 A0–A8 标记这些帧，让复制关系可见；测试本身不会打印这些标记。

**本次深入讲解不展开：** 原始 priming 输出、额外的 flush 帧和 `output[1:]` 都没有画在本步。第 2 步用它们解释输出为什么保持这个固定形状。这里没有运行 Python 测试、服务器、模型或 GPU。

### 接下来

第 2 步保留同样九格，展开复制操作。它先分开被丢弃的静音 primer 与真实回答 A0，再说明 content 对齐为什么只复制 A0–A2，也不把文件接长。

以下来源位于 `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`：`docs/cookbook/magenta_rt3.md:3,33,37,75-103`；`sglang_omni/models/magenta_rt3/engine.py:159-165`；`sglang_omni/models/magenta_rt3/offline.py:38-44,158-169,172-226`；`tests/unit_test/magenta_rt3/test_offline_alignment.py:30-44,66-87`。
