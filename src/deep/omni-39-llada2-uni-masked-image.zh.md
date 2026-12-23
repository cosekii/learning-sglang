## 第 1 步 · 一个请求需要 1,024 个图像 token

> **一句话：** 默认图片尺寸产生 32×32 的 token 格，三项实际执行的工作把这些 token 变成图片。

### 图上是什么

- 同一份请求记录从 `POST /v1/images/generations`、`size = 1024 × 1024` 开始，网格和 token 字段最初未知。本章跟随普通 text-to-image 生成，调用方提供文字，不提供输入图片。
- 一个网格单元覆盖 32×32 像素。两个方向都算出 $1024\div32=32$，同一份请求记录的 grid 字段从 `? × ?` 变成 `32 × 32`。**masked cell** 是等待一个码的空白格，**图像 token** 就是这个格的码。
- token 卡推出 $32\times32=1,024$ 个图像 token，请求记录的 `max_new_tokens` 也从 `?` 变成 `1,024`。这是 preprocessor 设置的生成预算，不代表模型必须分别前向 1,024 次。
- 图中选择的是**生成图片的分支**。蓝色 token 预算 pill 从 `preprocessing` 移到 `thinker`，再移到 `image_decode`。它在 `image_encoder` 消失，因为没有输入图片，这一阶段标为 `SKIP`。旁边的 `decode` 分支生成文字，本步不画；这不表示完整运行图只执行三个阶段。
- 末相保留变化后的请求记录、网格、token 数、masked cell 定义和选中的分支，再问 1,024 个 token 是否需要 1,024 次前向。

### 公式

$$h=\frac{H}{32},\qquad w=\frac{W}{32},\qquad N=h\,w$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $H,W$ | 请求图片的高和宽 | 各 1,024 像素 | 默认请求 |
| $h,w$ | 语义网格的行数和列数 | 各 32 | $H\div32$ 和 $W\div32$ |
| $N$ | 图像 token 生成预算 | 1,024 | $h\times w$ |

### 代入图上的数

| 计算 | 结果 |
|---|---|
| $1024\div32$ | 32 行 |
| $1024\div32$ | 32 列 |
| $32\times32$ | 1,024 个图像 token |

### 路线与预算背景 · 图外

preprocessor 写入 `grid_h` 和 `grid_w`，追加图像头部，再把 `max_new_tokens` 改为 $N$。普通路线还检查条件 prompt 与这 $N$ 个 token 能否装进配置的 8,192 token context。通用的 2,048 token 默认值不会限制这个普通图片请求。本步只画网格计算，不展开独立的 context 检查。

### 接下来

本章改用六格构造网格，数一次前向能给多少个位置打分。

路线：`sglang_omni/models/llada2_uni/config.py:244-287`；`sglang_omni/models/llada2_uni/request_builders.py:418-425`。网格、请求校验和 token 预算：`sglang_omni/models/llada2_uni/components/preprocessor.py:98-143,445-446,488-535,669-677`。公开请求指南：`docs/cookbook/llada2_uni.md`。出处均固定到 `sglang-omni@20474df472baf517a77ded5119b028265617a262`。
