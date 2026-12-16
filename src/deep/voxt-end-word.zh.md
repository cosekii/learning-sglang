## 第 1 步 · 把词说在最后，再停一下

> **一句话：** 在转录页选一个词；把它说在最后再停一下，录音就像按了停止键一样结束。流式模型的文字会去掉这个词；只在停止后才读的模型会留着它（第 4 步）。

- 「说结束词停止」这一行从「关」拨到 `over`。
- 同一句录音 `hello world over` 有两种结尾：按停止键结束录音；把 `over` 说在最后再停一秒，录音自己结束。对这一步画的流式模型，两条路的结果都是 `hello world`，因为不管是哪条停下，Final 都会去掉结束词；第 4 步画上传型，那种模型会留着这个词。
- 右面板下面那条进度条，就是这一秒的等待，`DefaultEndWordPause`。

### 这个词存在哪里

设置在 `settings.Features.EndWord`：空字符串是关，其他值就是那个词（`Voxt/internal/settings/features.go:46-49`）。转录页给「关」、预设 `over`、`end`、`完毕`、`好了`，还有「自定义…」（`Voxt/feature_view_state.go:230-276`；这一行和它的说明在 `Voxt/feature_endword.go:25`）。自定义的词会先用 `strings.Fields` 规整空白，所以写 `that's  all` 存下来是 `that's all`（`normalizeFeatureEndWord`，`Voxt/feature_view_state.go:272-275`）。

两条停法最后走同一处。`Manager.Stop` 调用 `r.stopRecording()`（`Voxt/internal/session/manager.go:278-284`），结束词计时也调用同一个方法（`Voxt/internal/session/run_listen.go:305-308`）。流式会话在开流时绑定 `word = r.endWord()`（`run_listen.go:104`），Final 总是带着这个词跑 `withoutEndWord`（`run_listen.go:542`）。所以对流式模型来说，按停止键并不会留住结束词；只有不流式的模型这里才是空词（`Voxt/internal/session/endword.go:14-21`），那种情况第 4 步画。

只有给「转录」选的语音模型是流式的时候，这一行才显示。`buildFeatureEndWordViewState` 在 `input.Streaming` 为假时返回 nil，会话里的 `endWord()` 对不流式的模型返回 `""`（`Voxt/internal/session/endword.go:14-21`）。下一节会看到原因：这个词是从实时文字里听到的，而停止后才读整段的模型没有实时文字。

### 图上出现的数字

| 数字 | 值 | 从哪来 |
| --- | --- | --- |
| 停顿时长 | 1,000 毫秒 | `DefaultEndWordPause`，`Voxt/internal/session/session.go:381` |
| 预设词 | `over`、`end`、`完毕`、`好了` | `endWordPresets`，`Voxt/feature_view_state.go:230` |
| 例子句子 | `hello world over` | 公开测试 `TestEndWordStops` 的输入，`Voxt/internal/session/endword_test.go:45-75` |

### 图上没有画

转录、翻译、改写三个功能共用同一个会话循环（`Voxt/docs/behavior.md` §5.34），所以这个设置对三个都生效；图上只画了一次转录。`end` 只是预设里的一个选项，这个例子里没有说它。

### 接下来

这个词只有在最后单独出现时才停；夹在别的地方不算。

## 第 2 步 · 只认最后单独出现的词

> **一句话：** 结束词要在实时文字的最末尾，前面是空格、标点或符号，并且不分大小写；夹在更长的词里、或者不在最后，都不算。

- 五行例子按顺序得到判定：`hello world over` 和 `Hello world, Over.` 会停；`pushover`、`over and out`、`我准备好了` 都不停。
- 每行下面那句说明原因：夹在更长的词里、不在最后，或者词前面没有分开的东西。

### 规则来自公开测试

`withoutEndWord` 先从右边去掉空格、标点和符号，再看剩下的文字结尾是不是这个词，比较时忽略大小写（`strings.EqualFold`）。如果这个词不是从第 0 位开始，它前面那个字符必须是分隔符：`unicode.IsSpace`、`unicode.IsPunct` 或 `unicode.IsSymbol`。返回的文字也会把词前面的分隔符一起吃掉（`Voxt/internal/session/endword.go:48-63`）。

`TestWithoutEndWord` 的公开表就是每一行的出处（`Voxt/internal/session/endword_test.go:17-43`）：

| 句子 | 判定 | 结果 | 为什么 |
| --- | --- | --- | --- |
| `hello world over` | 会停 | `hello world` | 词在最后，前面是空格 |
| `Hello world, Over.` | 会停 | `Hello world` | 不分大小写；词前面的逗号跟着词一起去掉 |
| `pushover` | 不停 | `pushover` | `over` 夹在更长的词里 |
| `over and out` | 不停 | `over and out` | `over` 不在最后 |
| `我准备好了` | 不停 | `我准备好了` | `备` 不是空格、标点或符号 |

`备` 这样的汉字不是分隔符，所以 `我准备好了` 结尾的 `好了` 不算；`我准备好了。好了` 就算，`。` 也跟着词一起去掉（`endword_test.go:33-35`）。

### 图上没有画

多字的自定义词按整段后缀匹配，空白先规整：测试里 `ok, that's all.` 配上词 `that's  all` 会停，并返回 `ok`（`endword_test.go:32`）。匹配前先从右边去掉 `!`、`.`、`。`，所以结尾标点不会挡住真正的结束词。

### 接下来

就算词正好在最后，只看一次实时文字也还不够。

## 第 3 步 · 实时文字一秒不变才停

> **一句话：** 结束词出现在结尾会启动一秒计时；期间实时文字一变就清掉，计时走到头就按停止键一样结束录音。

- 实时文字一行行变：`hello world over`（`armed`）、半秒后还是同一句（`armed · 0.5 s`）、`hello world over there`（`cleared`）、又回到 `hello world over`（`armed again`）、最后 `1 s → stop`。
- 下面的时间轴标着 `0 s`、`0.7 s`、`1.3 s`、`2.3 s`。最后那次等待画成一秒的括号，终点是 `STOP`。

### 怎么监听

录音循环收到每一条实时文字。文字一变，就先清掉正在跑的结束词计时；如果新文字以这个词结尾，再按 `cfg.EndWordPause` 起一个新的计时。之后任何一条不同的实时文字都会清掉它；先到的是计时，就调用 `r.stopRecording()`，跟按停止键走同一条路（`Voxt/internal/session/run_listen.go:280-308`）。只认真实时文字：到达时 `update.candidate` 为真的会被跳过（`run_listen.go:277-280`）。

这一秒是按实时文字不动来算的，不是按麦克风安静下来算。所以吵的房间不会把计时拖住；公开测试 `TestEndWordLaterPartialClearsStopTimer` 在 `hello over` 之后发 `hello again`，期望不停（`Voxt/internal/session/endword_test.go:117-152`）。

### 图上出现的数字

| 标记 | 意思 |
| --- | --- |
| `0 s` | 收到 `hello world over`，开始等 |
| `0.7 s` | 收到 `hello world over there`，等待被清掉 |
| `1.3 s` | 又收到 `hello world over`，重新开始等 |
| `2.3 s` | 一秒内没有新文字，录音停止 |
| `1,000 毫秒` | `DefaultEndWordPause`（`session.go:381`） |

时间轴是构造的例子；规则和一秒的默认值是公开的。真正的计时用 `Config.AfterFunc`，测试里换成了假时钟（`endword_test.go:83-90`）。

### 图上没有画

提前整理和抢先请求没有画。这一步只讲怎么停；下一步讲这个词在文字里怎么办。

### 接下来

录音停了；流式模型的文字里不会出现这个词。只在停止后才读的模型会留着它（第 4 步）。

## 第 4 步 · 从结果和重试里去掉；只限实时模型

> **一句话：** 流式的会话会把结束词和它前面的标点从最终文字和重试里去掉；停止后才读整段的模型没有实时文字，所以这一行不显示，词会留在结果里。

- 流式面板里，`hello world, over.` 在结果和重试里都变成 `hello world`。
- 上传型面板里，这一行显示 `hidden: no live text`，同一句输入在结果里还是 `hello world, over.`。

### 在哪一步去掉

会话在拿 Final 时去掉这个词（`Voxt/internal/session/run_listen.go:542`），重试路径再用同一个 `withoutEndWord` 去一次（`Voxt/internal/session/retry.go:184`），提前请求在复用前也去一次（`Voxt/internal/session/headstart.go:214`）。不流式的模型 `endWord()` 是空的，这几处就什么都不做，设置那一行也不会出现（`Voxt/internal/session/endword.go:14-21`、`Voxt/feature_view_state.go:246-248`）。

去掉时连词前面的分隔符一起拿掉，所以 `hello world, over.` 得到 `hello world`，不会剩下 `hello world,`，也不会多一个空格（`withoutEndWord`，`endword.go:48-63`）。

### 图上没有画

图上只画转录。同一个会话循环也服务翻译和改写（`Voxt/docs/behavior.md` §5.34），附录不再重画它们的流程。舞台上的实时文字是构造的；去词规则用的是公开测试里的输入。

### 接下来

实时结果和重试都会去掉结束词；停止后才读的模型留着它。第 29 章第 1 步跟着看会话开始时菜单栏显示什么：麦克风图标亮起录音圆点，「开始」变成「停止」。
