## 第 1 步 · 程序读不了的两个回答

**一句话。** 需要 JSON 的程序无法使用这 3 个模型回答中的 2 个，所以下一步要在采样前限制 token 选择。

### 图上是什么

- JSON 是一种带命名字段的文本格式，例如 `"ok"`。parser 是读取这种结构的程序。
- 目标 `{"ok":true}` 通过 parser。`{"ok":tru}` 不是合法 JSON。`{"ok":true} sure!` 又带了非 JSON 文本。
- 3 个输出都是构造的教学输入。其中 2 个失败，但这不是模型实测失败率。
- 动画逐个检查输出，最后数出 2 个失败。

### 公式与符号

$$N_{bad}=N_{malformed}+N_{trailing}=1+1=2$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{bad}$ | 被严格 JSON parser 拒绝的输出 | 图上的 3 张构造卡 |
| $N_{malformed}$ | JSON 语法错误的输出 | `{"ok":tru}` |
| $N_{trailing}$ | 合法 JSON 后又接普通文字的输出 | `{"ok":true} sure!` |

### 代入图上的数

| 输出 | parser 结果 | 原因 |
|---|---|---|
| `{"ok":true}` | 接受 | 符合目标 JSON 值 |
| `{"ok":tru}` | 拒绝 | `tru` 不是 JSON 字面量 |
| `{"ok":true} sure!` | 拒绝 | JSON 值后还有额外文本 |

所以 $N_{bad}=2$，总数 $N_{total}=3$。$2/3$ 只描述这 3 张构造卡，不是模型基准结果。

### 范围

本步展示 parsing 问题，不是语义错误。合法 JSON 仍能装着错误事实。文法表达能力、schema 校验和应用层正确性**不在本步展开**。

### 接下来

第 2 步在 sampler 选择下一个 token 前遮住不合法词表项，并计算朴素全词表检查的工作量。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/constraint-decoding/readme.md:6-20`；`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97` 的 `docs/start/constrained_decoding.md:5-9`。
