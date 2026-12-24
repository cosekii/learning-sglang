## 第 1 步 · 必须一张原图，不收输出尺寸

> **一句话：** 这条编辑路由接受一张原图，不接受指定的输出尺寸，处理后的原图决定输出网格。

### 图上是什么

- 例 A 携带公开计算 fixture 生成的 `source.png`，尺寸为 1600×200，指令为 `make it green`。路由明确写为 `/v1/images/edits`，这不是所有图片请求共用的规则。例 A 复用公开输入，路由接受结果按固定版本的源码推导，并非 HTTP fixture 的运行结果。
- 原图长短边比在图上直接算为 $1600\div200=8:1$。另一行明确写出缩放或裁切之前选择候选网格的规则：候选网格的长短边比不超过 4:1。手机简写为 `网格长短边比 ≤ 4:1`，仍保留比较的对象。输出网格仍未知；本步不声称它是 8:1 或 4:1。
- 同一张请求记录从 `source count = unchecked` 变为 `exactly one source ✓`，再把未知的尺寸字段变为 `size, width, height = absent ✓`，最后变为 `accepted · output grid = source-derived ?`。手机把最后一行简写为 `accepted · size absent ✓ · grid = ?`。蓝色只标当前变化。
- 两个独立的构造反例保留 A 的其他字段。B 先添加 `size=1024×1024` 并出现；随后 C 添加第二张原图。两张持续卡片都写 `HTTP 400 = 拒绝 · 未运行模型`，所以最后一个阶段仍保留拒绝含义。

### 公式

$$A=\frac{\text{原图长边}}{\text{原图短边}}=\frac{1600}{200}=8,\qquad A>L=4$$

| 符号 | 是什么 | 本步数值 | 从哪来 |
|---|---|---|---|
| $A$ | 原图长短边比 | 8:1 | 公开生成的 `source.png` |
| $L$ | 候选网格允许的最大长短边比 | 4:1 | 编辑预处理规则 |
| 1600, 200 | 原图的像素宽和高 | $1600/200=8$ | 公开计算 fixture |

### 代入图上的数

| 例子 | 输入变化 | 模型运行前的结果 |
|---|---|---|
| A · 公开输入，路由结果按源码推导 | 一张 1600×200 原图；无 `size`、`width` 或 `height` | 接受；输出网格待定 |
| B · 构造的尺寸反例 | A 添加 `size=1024×1024` | HTTP 400；未运行模型 |
| C · 构造的原图数量反例 | A 添加第二张原图 | HTTP 400；未运行模型 |

候选网格的选择发生在等比缩放和中心裁切之前。本步有意不给出选中的候选网格或最终尺寸。

### 范围 · 图外

路由接受恰好一个 `image`/`image[]` 上传或一个 `url`/`url[]` 引用。图中使用 `image = source.png` 的上传写法。公开计算 fixture 从传输后的 `OmniRequest` 开始，手工提供 encoder 和 thinker 输出；独立的公开 HTTP fixture 停在 recording coordinator。两个 fixture 都没有执行从 multipart 到模型再到响应的完整链路。响应数量、streaming、base64、其他编辑控制、token 用量和 PNG 字节留给后续步骤，这里不引入。

### 接下来

下一实现单元先选择候选网格，再等比缩放和中心裁切，最后推出 source patch 网格。这份草稿目前只实现第 1 步，不提供可点击的第 2 步链接。

请求校验与 HTTP 400 路径：`sglang_omni/serve/openai_api.py:430-550,616-654`。候选网格的宽高比上限：`sglang_omni/models/llada2_uni/components/preprocessor.py:211-288`。公开原图与指令，只读未跑：`tests/unit_test/llada2_uni/test_image_decoder.py:612-760`。公开传输 fixture，只读未跑：`tests/unit_test/serve/test_image_generation_api.py:45-208,271-289`。路由契约：`docs/cookbook/llada2_uni.md:113-218`。出处均固定到 `sglang-omni@57ee4bc02f7374133b087ce653362c378c68421e`。
