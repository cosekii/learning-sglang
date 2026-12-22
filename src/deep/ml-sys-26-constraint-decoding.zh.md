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

## 第 2 步 · 先遮住，再采样

**一句话。** 把不合法 logit 设为 $-\infty$ 后，softmax 给它们的概率是 0；朴素方法则每生成一个 token 都检查整个词表。

### 图上是什么

- 在前缀 `{"ok":` 后，教学规则接受 `true` 和 `false`，其余 4 个教学 token 不合法。
- 有限 logit 都是构造值。不合法项在采样前变为 $-\infty$，概率变为 0。
- 两个合法 logit 都是 0，所以遮住其他项后，它们的概率各为 $1/2$。
- 下一相位给出构造采样结果：sampler 选中 true。mask 不替 sampler 选择，只把 `true` 和 `false` 留作可选项。
- 来源文章的 Llama-3 例有 128,000 个词表项。生成 4 个 token 需要 $4\times128,000=512,000$ 次朴素检查。
- 手机布局保留 6 行、采样结果和朴素成本，只省略重复的下一步提示行。

### 公式与符号

$$p_i=\frac{e^{z_i}}{\sum_j e^{z_j}},\qquad z_i=-\infty\implies p_i=0$$

$$C_{naive}=V\times T=128,000\times4=512,000$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $z_i$ | token $i$ 被 mask 后的模型分数 | 构造教学值与 `masked_fill_` |
| $p_i$ | softmax 后的概率 | 采样阶段，也就是选一个 token |
| $V$ | vocabulary 中的 token 选项数 | 来源文章的 128,000-token 例 |
| $T$ | 生成的 token 数 | 本成本例的 4 个 |
| $C_{naive}$ | 优化前的全词表检查数 | $V\times T$ |

### 代入图上的数

| token | 原 logit | mask 后 logit | mask 后概率 |
|---|---:|---:|---:|
| `true` | 0 | 0 | $1/2$ |
| `false` | 0 | 0 | $1/2$ |
| `tru`、`Paris`、`}`、`"` | 4、3、2、1 | $-\infty$ | 0 |

实现用 `masked_fill_(bit_masks == 0, float("-inf"))` 把 bit mask 应用到完整 logits，不是先列出短候选表再修改候选概率。softmax 和采样发生在 grammar mask 之后。

### 范围

512,000 是朴素检查次数，不是耗时，也不是 XGrammar 优化后的工作量。真实 JSON 字符串的分词和跨规则边界的部分 token **不在本步展开**。

### 接下来

第 3 步给出三种优化的地图：缓存局部判断、保留父解析状态、重叠独立的 CPU 和 GPU 工作。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/constraint-decoding/readme.md:12-22`；`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97` 的 `docs/start/constrained_decoding.md:5-9`、`python/xgrammar/kernels/apply_token_bitmask_inplace_torch.py:6-20`；`sgl-project/sglang@0dcc48f9fbba47e316cc5e78fe8847a039b87761` 的 `python/sglang/srt/layers/sampler.py:262-290`。

## 第 3 步 · 三种优化地图

**一句话。** 缓存、父状态匹配和 overlap 解决不同成本，本章把它们画成互补机制，不是可以互换的 backend。

### 图上是什么

- **缓存**提前算好不需要父上下文的 token 判断，把工作从解码时移到文法编译时。
- **父状态**保留解析历史，用来判断 `)` 这类依赖前文的 token。
- **overlap** 把独立的 CPU mask 生成放到 GPU forward 旁边执行。
- 前两种机制分开处理不同 token 检查，第三种改变独立工作的执行时间。

### 公式与符号

$$\mathcal O=\{C,P,V\}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $C$ | adaptive token-mask cache | 第 4–5 步与 XGrammar `CompiledGrammar` |
| $P$ | 父解析状态 | 第 6 步与当前 Earley parser state |
| $V$ | CPU／GPU overlap | 第 7 步与 XGrammar engine integration |
| $\mathcal O$ | 本章讲的三种机制 | 图上的地图 |

### 代入图上的数

| 地图位置 | 机制 | 解决的成本 | 本章步骤 |
|---|---|---|---|
| 1 of 3 | 缓存 | 重复的局部 token 判断 | 第 4–5 步 |
| 2 of 3 | 父状态 | 依赖上下文的合法性 | 第 6 步 |
| 3 of 3 | overlap | 独立工作的外露等待 | 第 7 步 |

这是一张机制地图，不是性能排名。有三个条目不代表任何数字提速。

### 范围

文法内联、等价状态合并、历史 persistent stack 和 speculative rollback **不在本步展开**。第 6 步会明确区分当前 Earley matcher 与旧 persistent-stack 描述。

### 接下来

第 4 步打开 1 of 3：adaptive token-mask cache，以及它能复用的判断。

来源：`Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7` 的 `sglang/constraint-decoding/readme.md:24-74`；`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97` 的 `docs/start/workflow_of_xgrammar.md:65-87`、`docs/using_xgrammar/engine_integration.md:28-50`。

## 第 4 步 · 1 of 3：复用局部 token 判断

**一句话。** adaptive token-mask cache 保存一个解析状态下合法与不合法的项，只有不确定项还要在运行时匹配。

### 图上是什么

- 这是 `ParserState = bool_value` 的新教学规则，不是第 2 步那张 6 行图。
- 缓存接受 `true` 和 `false`，拒绝 `tru`、`Paris`、`}` 和 `)`。在这构造状态下，这 6 个判断不需要父历史。
- `true}` 能先走完 `true`，再把 `}` 留给父规则，所以它不确定，要交给运行时 matcher。`)` 在 `bool_value` 中没有能接受的开头，所以当前状态直接拒绝它。
- 动画依次出现 accepted、rejected、uncertain，再数出 6 个缓存判断和 1 个运行时检查。

### 公式与符号

$$V=A\cup R\cup U,\qquad |A|+|R|+|U|=2+4+1=7$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $A$ | 接受的 tokenizer 项 | `adaptive_token_mask_cache` |
| $R$ | 拒绝的 tokenizer 项 | `adaptive_token_mask_cache` |
| $U$ | 需要父信息的不确定项 | 运行时 matcher |
| $V$ | 本步的 7 个教学词表项 | 构造例 |

### 代入图上的数

| 类别 | 教学项 | 在哪里判断 |
|---|---|---|
| Accepted | `true`、`false` | 缓存 |
| Rejected | `tru`、`Paris`、`}`、`)` | 缓存 |
| Uncertain | `true}` | 带父状态的运行时 matcher |

当前 XGrammar 分类的是完整 tokenizer token，不只是标准字符串。uncertain token 先走过当前规则能接受的一段，到达规则末尾，再把后缀留给父规则。`true}` 符合这个边界，`)` 不符合。`CompiledGrammar` 按 parser state 持有缓存。accepted 项可以直接复制进结果 bitset；uncertain 项仍要经过匹配。

### 范围

舞台展示预先构建缓存的例子，第 5 步再展示可选的按需构建路径。缓存大小、真实 tokenizer 覆盖率和提速都未测量。

### 接下来

第 5 步继续讲 1 of 3：动态编译只构建一次缺失的 mask，另一个 matcher 等待这次构建。

来源：`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97` 的 `cpp/compiled_grammar_impl.h:37-47,146-162`、`cpp/grammar_compiler.cc:1263-1273,1285-1335`、`cpp/grammar_matcher.cc:371-402,1988-2005,2060-2075`。

## 第 5 步 · 1 of 3：缺失的 mask 只建一次

**一句话。** 默认配置会对同一份缺失 mask 报错；可选的动态编译则只构建一次，让两个 matcher 复用。

### 图上是什么

- 第一个相位保留默认配置 `enable_dynamic_compilation = false`。两个 matcher 查询同一个空的 `bool_value` 缓存，都得到报错，没有构建 mask。
- 下一相位只把选项改为 `true`。布局、parser state 和两个调用方不变，但缺失条目现在可以在首次使用时构建。
- A 发布一条 pending 记录并构建 mask。B 找到同一条 pending 记录后等待，不再开始第二次构建。
- 保存的 mask 沿用第 4 步分类：2 个 accepted、4 个 rejected、1 个 uncertain，共 7 项。
- A 先复用刚构建的 mask，B 再醒来复用。它们完成第一次构建，都不是之后的缓存命中。
- 两个 matcher 随后各自再次查询。已有条目产生 HIT，不重新构建就给出同一份 mask。命中只提供 mask，不选择 token；第 2 步由 sampler 完成另一个选择。
- 红色表示默认查询报错，橙色表示启用后的构建，蓝色表示已经保存。

### 公式与符号

$$N_{build}^{false}=0,\qquad N_{build}^{true}=1,\qquad N_{hit}^{true}=2,\qquad |E|=|A|+|R|+|U|=2+4+1=7$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $N_{build}^{false}$ | 默认查询报错前的构建次数 | 相位 0，没有 pending 记录 |
| $N_{build}^{true}$ | 启用后两个调用方共享的构建次数 | pending 记录与最后的计数 |
| $N_{hit}^{true}$ | 之后查询到已有条目的次数 | 每个 matcher 各再次查询一次 |
| $E$ | 已存 mask 中的 7 个教学词表项 | 第 4 步的 `bool_value` 构造例 |
| $A$ | 2 个 accepted 项 | 第 4 步的 `true` 和 `false` |
| $R$ | 4 个 rejected 项 | 第 4 步的 `tru`、`Paris`、`}` 和 `)` |
| $U$ | 1 个 uncertain 项 | 第 4 步的 `true}` |

### 代入图上的数

| 相位 | matcher A | matcher B | 选项、缓存与构建次数 |
|---|---|---|---|
| 0 | `MISS → ERROR` | `MISS → ERROR` | 默认 `false` · 0 次构建 |
| 1 | `MISS → BUILD` | 需要同一份 mask | 启用 `true` · pending 第 1 次构建 |
| 2 | 构建中 | `PENDING → WAIT` | pending · 第 1 次构建 |
| 3 | 构建中 | 等待 | 已保存 · $2+4+1=7$ |
| 4 | 复用已存 mask | 等待 | 已保存 · 不再构建 |
| 5 | 复用已存 mask | `WAKE → REUSE` | 已保存 · 不再构建 |
| 6 | `第 2 次查询 → 命中` | `第 2 次查询 → 命中` | 已有条目 · 不再构建 |
| 7 | 复用已存 mask | 复用已存 mask | $N_{build}^{true}=1$，$N_{hit}^{true}=2$ |

默认与启用后的两次运行使用同两个调用方和同一个空缓存，只改变选项。启用后的两个调用方收到同一份已存 mask，`true}` 仍是 uncertain。再次查询才是缓存命中；构建和等待是更早的事件。所有相位都不选择 token。

### 来源边界 · 不画在图上

禁用动态编译时，`GetAdaptiveTokenMask` 在 `grammar_compiler.cc:1033-1037` 要求已有条目，未命中会检查失败。启用时，同一函数在 `:1044` 转入未命中处理。第一个调用方在 `:1055-1077` 发布 `PendingMask`，后来的调用方在 `:1060-1073` 等待。构建方在 `:1097-1129` 插入 mask、把 pending 标为完成并通知等待者。编译器在 `:1263-1267` 提前返回，跳过预先构建 adaptive mask。`include/xgrammar/compiler.h:66-74` 定义该选项及默认值 `false`。

### 范围

舞台展示默认查询报错和一次成功的启用后构建。启用后开始构建时发生的失败及其传播、缓存键归一化、跨文法 rule-level cache 和队列耗时**不在本步展开**。舞台不声称这是 SGLang 默认值，也不声称提速。

### 接下来

第 6 步换用单独的括号配对规则，打开 2 of 3，说明不确定项为什么需要父状态。

来源：`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97` 的 `include/xgrammar/compiler.h:66-74`、`cpp/compiled_grammar_impl.h:157-177`、`cpp/grammar_compiler.cc:1032-1044,1055-1129,1243-1269`。

## 第 6 步 · 2 of 3：父状态决定 `)`

**一句话。** 只有保留的解析历史里还有未配对左括号时，右括号才合法。

### 图上是什么

- 教学规则要求括号配对。prefix 是已经接受的字符，$u$ 记录还有多少个 `(` 在等待配对。
- 记录 A 读取嵌套输入。记录 B 是读取 `()` 的独立记录，不共享 A 的历史。
- 每次只收一个字符，并在原记录里更新。第 1–4 相只更新 A，第 5–6 相只更新 B。
- 蓝框表示能接受下一个 `)`，红框表示拒绝。记录上方的两个色块写出同一规则。
- 末相保留两条接受路径：A 的 `空 → ( → (( → (() → (())`，B 的 `空 → ( → ()`。

### 公式与符号

$$u=\text{未配对 `(` 的数量},\qquad \operatorname{valid}())\iff u>0$$

$$\text{接受 `(`}\implies u\leftarrow u+1,\qquad \text{接受 `)`}\implies u\leftarrow u-1$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $u$ | 这条记录里的未配对左括号数 | 父解析历史的构造视图 |
| $\operatorname{valid}())$ | `)` 能否成为下一个 token | 父状态检查 |
| `(`, `)` | 左右括号 token | 教学括号配对规则 |

### 代入图上的数

| 记录与相位 | 最近字符 | 已接受前缀 | 更新后的 $u$ | 下一个 `)` |
|---|---|---|---:|---|
| A，第 0 相 | 开始 | 空 | 0 | 拒绝 |
| A，第 1 相 | 收下 `(` | `(` | 1 | 接受 |
| A，第 2 相 | 收下 `(` | `((` | 2 | 接受 |
| A，第 3 相 | 收下 `)` | `(()` | 1 | 接受 |
| A，第 4 相 | 收下 `)` | `(())` | 0 | 拒绝 |
| B，第 0–4 相 | 开始 | 空 | 0 | 拒绝 |
| B，第 5 相 | 收下 `(` | `(` | 1 | 接受 |
| B，第 6 相 | 收下 `)` | `()` | 0 | 拒绝 |

所以 A 依次是 `空,u=0,拒绝 → (,u=1,接受 → ((,u=2,接受 → ((),u=1,接受 → (()),u=0,拒绝`。B 通过另一条独立路径也得到 $u=0$。

接受 `)` 只表示它能成为下一个 token，不表示整个字符串已经完整。当前 XGrammar 的 uncertain 项需要父 `ParserState` 信息。adaptive cache 可以跨父上下文复用局部 mask 判断，但解析相等性仍保留 rule-start 历史。

### 当前实现边界

当前 matcher 基于 Earley。源码把 persistent-stack tree 标为旧描述，所以本章不把 `PersistentExecutionStack` 当成当前机制。rollback、fork 和 draft-tree traversal **不在本步展开**。

### 接下来

第 7 步打开 3 of 3：在 GPU forward 旁边生成下一份 CPU mask，然后在 apply 和采样前重新会合。

来源：`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97` 的 `cpp/compiled_grammar_impl.h:37-47`、`cpp/earley_parser.h:177-217,310-349`、`cpp/grammar_matcher.cc:371-402,466-478`、`tests/python/test_grammar_matcher_ebnf.py:473-484`。

## 第 7 步 · 3 of 3：重叠独立工作

**一句话。** 上一个 token 被接受后，下一份文法 mask 不需要本次 GPU forward 的 logit，因此能与这次 forward 一起算。

### 图上是什么

- 上一个 token 被接受后，保留的解析状态随之更新。下一份 mask 由这个状态决定，不由当前 logit 决定。
- $G$ 是 GPU forward，$M$ 是 CPU mask 生成，$A$ 是传输并应用 mask，$S$ 是采样并接受 token。
- 串行时间线先等 $G$，再执行 $M$、$A$、$S$：$8+5+1+1=15$ 构造毫秒。
- 重叠时间线上的红色播放头表示构造时间。$G$ 和 $M$ 同时开始；$M$ 在 5 ms 完成，$G$ 继续运行到 8 ms。
- apply 等两个输入都就绪后在 8–9 ms 运行，随后采样并推进 matcher 状态，时间为 9–10 ms。末相保留这条因果链，减少动态效果时也能读到。
- 两条时间线使用同一把毫秒尺和同样四个操作。手机布局保留这些记录和时间，只省略重复的解析状态箭头和下一步提示。

### 公式与符号

$$T_{serial}=G+M+A+S=8+5+1+1=15\ \mathrm{ms}$$

$$T_{overlap}=\max(G,M)+A+S=\max(8,5)+1+1=10\ \mathrm{ms}$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $G$ | 产生当前 logit 的 GPU forward | XGrammar 集成指南 |
| $M$ | 下一 token mask 的 CPU 生成 | 上一个 token 接受后的 matcher 状态 |
| $A$ | 把 mask 传输并应用到 logit | 集成依赖 |
| $S$ | 采样并接受一个 token | 推进 matcher 状态 |

### 代入图上的数

| 时间线 | 计算 | 构造总时长 |
|---|---|---:|
| 串行 | $8+5+1+1$ | 15 ms |
| 重叠 | $\max(8,5)+1+1$ | 10 ms |

这个理想例把 5 毫秒 CPU mask 工作藏进 GPU 时间，但没有删掉 $M$、$A$ 或 $S$。mask 和 logit 都准备好之前，apply 不能开始。

### 范围

这些时长是 XGrammar 集成模式下的构造值，不是 SGLang 实测。图不声称普通 SGLang decode 都以同样方式重叠。编译与 prefill 的 overlap、speculative-verify 调度**不在本步展开**。

### 接下来

第 8 步让 mask 时间超过 GPU forward，看看 overlap 仍留下哪段等待。

来源：`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97` 的 `docs/using_xgrammar/engine_integration.md:28-67`。

## 第 8 步 · overlap 藏不住多出的时间

**一句话。** CPU mask 生成比 GPU forward 更慢时，多出的 CPU 时间仍会留在 apply 开始前。

### 图上是什么

- 四个操作不变，但 $M$ 从 5 增加到 12 构造毫秒，$G=8$、$A=1$、$S=1$ 保持不变。
- 串行总时长变为 $8+12+1+1=22$ ms，重叠总时长为 $\max(8,12)+1+1=14$ ms。
- 同一个红色播放头驱动这些操作记录。$G$ 在 8 ms 完成，$M$ 继续运行到 12 ms。apply 在 8–12 ms 显示「mask 未就绪」，随后在 12–13 ms 运行，$S$ 在 13–14 ms 运行。
- 露出区域随播放头增长：$8-8=0$、$10-8=2$、$12-8=4$ ms。末相和减少动态效果的画面保留等待原因和完整因果链。
- 手机布局保留相同状态、时间和公式，省略重复的来源脚注和收尾句；串行与重叠总时长仍写在各自标题里。

### 公式与符号

$$T_{serial}=8+12+1+1=22\ \mathrm{ms}$$

$$T_{overlap}=\max(8,12)+1+1=14\ \mathrm{ms}$$

$$T_{exposed}=M-G=12-8=4\ \mathrm{ms},\qquad M>G$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $M$ | 更长的 CPU mask 生成 | 本边界例构造为 12 ms |
| $G$ | GPU forward | 沿用第 7 步的 8 ms |
| $T_{exposed}$ | GPU 结束后仍未完成的 mask 时间 | $M>G$ 时为 $M-G$ |
| $A,S$ | apply，再采样并接受 | 仍要等待 mask 终点 |

### 代入图上的数

| 数量 | 计算 | 结果 |
|---|---|---:|
| 串行总时长 | $8+12+1+1$ | 22 ms |
| 重叠总时长 | $\max(8,12)+1+1$ | 14 ms |
| 被重叠的 mask 工作 | $\min(8,12)$ | 8 ms |
| 露出的 mask 工作 | $12-8$ | 4 ms |

overlap 藏住 8 毫秒 mask 工作，不是全部 12 毫秒。apply 需要两个输入的依赖不变。$G$ 和 $M$ 改变时露出量也会改变，所以 14 ms 不是通用提速结论。

### 范围

这是构造边界例，不是基准结果或生产建议。编译队列、异步 GPU 时序和 speculative-verify 调度**不在本步展开**。

### 接下来

本章在依赖地图收尾：缓存局部判断、保留父状态、重叠独立工作，然后在 apply 前会合。这里不引出下一章问题。

来源：`mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97` 的 `docs/using_xgrammar/engine_integration.md:44-67`。
