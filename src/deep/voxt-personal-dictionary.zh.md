## 第 1 步 · 识别听错的那个词

> **一句话：** 一次听写从声音走到最终文字经过六个阶段，词典用一行在「本地替换」这个阶段、在语言模型之外，把别名 `Preeya` 换成词条 `Priya`。

### 图上是什么

- 桌面版顶部六个框是同一次听写，从左往右读：**声音**（你说 “call Priya”）、**语音模型**（写出文字）、**识别文字**（橙色，`call Preeya.`）、**本地替换**（蓝色，`Preeya → Priya`）、**语言模型清理**（收到 `call Priya.`）、**最终文字**（`call Priya.`）。手机版把同样六个阶段从上往下叠成六行，每行左边是阶段名，右边是文字。
- 高亮一个阶段一个阶段往前走，文字也跟着出现：识别文字先写出 `call Preeya.`，本地替换写成 `call Priya.`，语言模型清理收到已经改好的句子，最终文字显示 `call Priya.`。桌面版用移动的红框框住当前框；手机版把当前那行的蓝色描边加粗。
- **本地替换**标着 `模型外`：Voxt 在识别文字上、清理之前就做这一步。**语言模型清理**标着 `模型内`：语言模型只在这个阶段运行。
- 下面蓝色框是词典的一行：词条 `Priya`、别名 `Preeya`、行内备注「在设计团队里」。行内备注属于这一行，私有，不发送到任何地方；它不是第 6 步的全词典备注。
- 图上还写着手动改要 `删 6 个字符 + 打 5 个字符 = 11 次按键`。桌面版在行下多一行：本地替换在语言模型清理之前运行，所以模型关掉也照样换。

### 三个部分各是什么

| 部分 | 含义 | 例子 |
|---|---|---|
| 词条（term） | 你希望写出来的正确写法 | `Priya` |
| 别名（alias） | 识别常写成的样子；一个词条可以有多个 | `Preeya` |
| 行内备注（row note） | 写在这一行上的自由文字，可选、私有、从不发送 | 在设计团队里 |

`store.Term` 还有 `Enabled` 和两个时间戳。`Enabled` 决定词条是否生效，`UpdatedAt` 决定第 3 步提示的顺序（`Voxt/internal/dict/dict.go`）。`Check` 拒绝空词条、带换行的词条、以及超过 `MaxTermChars = 80` 个字符的词条（`dict.go:70`）；`Clean` 最多保留 `MaxAliases = 10` 个别名（`dict.go:50`）。

### 公式

`replace(word)`：整词匹配到别名时返回词条，否则原样保留。这一行只有一个别名：

$$\text{replace}(\text{Preeya}) = \text{Priya}, \qquad \text{replace}(\text{Priya}) = \text{Priya}$$

| 符号 | 是什么 | 这一行 |
|---|---|---|
| $T$ | 词条，你要的写法 | `Priya`（5 个字符） |
| $A$ | 别名，识别会写成的样子 | `Preeya`（6 个字符） |
| $\text{replace}$ | 整词、忽略大小写的别名替换；边界规则在第 4 步 | `call Preeya.` → `call Priya.` |
| $\lvert T\rvert \le 80$ | 词条长度上限 | `dict.go:70` |
| $\lvert \text{Aliases}\rvert \le 10$ | 别名个数上限 | `dict.go:50` |

代入：$T$ 是 `Priya`，$A$ 是 `Preeya`。语音说的 `call Priya` 到模型这里是 `call Preeya.`，`replace` 把它换回 `call Priya.`。

### 为什么这一步是本地替换

本地替换在 Voxt 里对识别文字运行，在语言模型清理之前（`session/cleanup.go` 的 `spoken()`，在 `session/run.go` 里先于 `transcribe()` 调用）。这条链把那个阶段标为模型外，把清理阶段标为模型内；第 4 步讲匹配规则，以及模型关掉或失败时替换为什么照样有效。

### 为什么先讲代价

识别不认识这个人名时，每次都会写错，你每次都得手改。词典让这件事只做一次：填一行，之后每次听写都用。第 2 步画出词条的三个去处，以及另一处设置里的全词典备注。

### 接下来

一行里有三样东西。下一步看词条和别名去哪里，行内备注为什么留下。

## 第 2 步 · 词条三个去处，设置一个去处

> **一句话：** 在同一条六阶段听写链上，词条去语音模型当提示，别名去本地文字替换，词条和别名一起进语言模型术语表；左边两个去处不用语言模型，术语表和另一处设置里的 `settings.Dictionary.Notes` 随语言模型的请求进去。行内备注保持私有。

### 图上是什么

- 桌面版顶部从左往右排同一条六阶段链：**声音**、**语音模型**、**识别文字**、**本地替换**、**语言模型清理**、**最终文字**。手机版把同样六个阶段从上往下叠成六行。两种布局里，移动的高亮都标出当前去处到达哪个阶段：提示到语音模型，文字替换到本地替换，术语表和备注到语言模型清理。
- 链下面的蓝色框是词典那行：词条 `Priya`、别名 `Preeya`、行内备注「在设计团队里」。行内备注私有，不发送到任何地方。
- 桌面版在行下面放四张卡片，分在两个有标题的组面板里：**语言模型之外**放第 1 个去处「语音模型提示」和第 2 个去处「文字稿本地替换（清理之前）」；**语言模型之内 · 它的请求**放第 3 个去处「术语表：词条 + 别名」和第 4 个去处「全词典 `settings.Dictionary.Notes`」。手机版没有这两个组面板：副标题写「模型外：1–2 · 模型内：3–4」，四个去处叠在行下面，每个一行，第一行标题、第二行写发出去的内容和开关。第 1 个去处不经过语言模型，但不一定是本地：语音模型可能是另一台机器上的远程 ASR 服务，提示会离开这台 Mac。只有第 2 个去处是本地替换。
- 每个卡片高亮后显示它发出去的内容（`发送：Priya`、`替换：Preeya → Priya`、`发送：Priya + Preeya`、`发送：备注文字`）和需要的开关；手机版每个去处把内容和开关写在第二行。
- 第四个去处来自另一处设置 `settings.Dictionary.Notes`，不是这一行自己的备注。

### 四个去处和开关

| 去处 | 拿到什么 | 开关 |
|---|---|---|
| 语音模型 · 提示 | 只要启用的词条 | 词典开 + 语音提示开 |
| 文字稿 · 替换 | 别名换回词条 | 词典开 |
| 语言模型 · 术语表 | 只复制词条 + 别名，不复制行内备注 | 词典开 + 术语表开 |
| 语言模型 · 全词典备注 | 另一处 <code>settings.<wbr>Dictionary.<wbr>Notes</code> | 词典开，且未关备注 |

出处：`run_audio.go:36`、`cleanup.go:69`、`run_transcribe.go:110-120`、`text.go:120-126`。

行内的 `store.Term.Note` 在源码里明确标为「不发送到任何地方」（`internal/store/store.go:215-230`）。`glossary()` 只新建含 `Term` 和 `Aliases` 的 `compose.Term`，所以行内备注也不会搭术语表进入提示。

开关都在 `settings.Dictionary` 里：`Enabled`、`ASRHints`、`Glossary`、`NotesOff`（`Voxt/internal/settings/settings.go:285-306`）。默认 `Enabled`、`ASRHints`、`Glossary` 都开（`settings.go:393`）。

### 为什么分开

左边两个去处都在语言模型之外：识别器只认词表（语音模型可能是远程 ASR 服务），本地替换只读别名并在清理之前运行。右边两个去处随发给语言模型的请求进去：术语表只复制词条和别名，全词典备注来自另一处设置。行内备注不属于任何一条发送路线。这条链保留顺序：提示先到语音模型，本地替换在清理之前发生，术语表和备注放进清理请求里。

### 接下来

后四步按这张图一个一个走，每步标出「第几个 / 共 4 个」。

## 第 3 步 · 词条去语音模型当提示

> **一句话：** 提示是让语音模型偏向的词：启用的词条按「最近改过优先」发过去，槽位（放提示的位置）不够的服务从末尾删；别名不发，因为发过去等于让它偏向错误的拼法。

### 图上是什么

- 左边蓝色框列出两个启用的词条：`Priya`（最近改过，排第一）和 `MOSS-Transcribe`（同一部词典里的第二个词条，前两步只画了 `Priya`）。框的标题写着 `启用的词条 · 勾了「使用这个词条」`；在 `2 个词条 → 2 条提示` 下面，两行分别是两个开关（`设置：使用词典 + 识别热词`）和词条怎么加进来（`词典页：添加词条 → 勾「使用这个词条」`）。副标题把提示说成语音模型会偏向的词。这个框和箭头三相都不变。
- 每相只有右边的语音模型卡在变；左边的词条卡、箭头和「提示为什么有帮助」两行保持同色同字。
- 相位 0：语音模型写「等提示」。
- 相位 1：语音模型列出 `1 · Priya` 和 `2 · MOSS-Transcribe`，并写 `2 条提示 · 最近改的在前 · 没有别名`。
- 相位 2：语音模型换成 `只有 1 个槽位的服务 = 只放 1 条提示（构造例）`：`slot 1: Priya ✓` 留下，`MOSS-Transcribe` 从末尾删掉；下面写「最近改的留在前面」。台上这样就把槽位解释成放一条提示的位置。
- 下方的「提示为什么有帮助」框沿用第 1 步的句子：声音是 “call Priya”；没有提示时语音模型会猜一个相近的拼法，写成 `call Preeya.`；提示里有 `Priya`，它就会偏向 `Priya`，更可能写对。下面一行解释：「偏向 = 更可能选中，不是强迫」。
- 绿色框写 `Preeya ✗`：别名不发，因为发过去等于让语音模型偏向它本来就会写错的那个拼法。
- 手机上同样的框从上往下叠放。左边的词条卡保留标题 `启用的词条 · 勾了「使用这个词条」`，用一行写 `1 · Priya · 2 · MOSS-Transcribe`，再写 `设置：使用词典 + 识别热词` 与 `词典页：添加词条 → 勾「使用这个词条」`。手机上省掉单独的 `2 个词条 → 2 条提示` 计数行和桌面右侧的「最近改过」「第二个词条」细节；这一行的两个词条、语音模型卡上的 `2 条提示 · 最近改的在前 · 没有别名` 与 caption 一起表达同样的信息。副标题缩短成「提示是语音模型会偏向的词。」，省掉「最近改的留在前面」一行，「提示为什么有帮助」用更短的话，绿色框的别名警告也缩短成「发过去等于让它偏向错误的拼法」。手机也保留两条脚注：倒数第二行 `Voxt 上限：阿里云 500 个词条 · 豆包 duplex 100 个 token`，最底一行 `dict.Hints · asr.go：让模型偏向的词`。
- 桌面脚注给出 Voxt 自己发多少：最多发 500 个词条给阿里云、100 个 token 的热词给豆包 duplex。阿里云服务本身按模型接受 500 到 2000 个热词；500 是 Voxt 的 `maxVocabulary` 上限（见「边界」）。

### 提示怎么排

`dict.Hints` 复制词条列表，按 `UpdatedAt` 从新到旧稳定排序（`Voxt/internal/dict/dict.go:95`）。然后按顺序收启用的、非空的、忽略大小写不重复的词条（`dict.go:100-103`）。所以图上 2 个词条进、2 条提示出。

$$
\begin{aligned}
\text{提示} = [\,&\text{启用的词条},\\
&\text{按 } UpdatedAt \text{ 从新到旧}\,]
\end{aligned}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| 词条 `Priya` | 用户想要的标准写法 | 第 1 步 |
| 别名 `Preeya` | 识别常写成的样子 | 第 1 步 |
| `UpdatedAt` | 词条最近一次修改的时间 | 本步 `dict.go:95` |
| `ASRHints` | 是否把词条发去语音模型 | 词典设置 |
| 槽位（slot） | 服务能放一条提示的位置 | 本步 |

### 为什么提示有帮助

语音模型要在几个听起来差不多的拼法里挑一个，生僻名字常常输给常见的拼法：第 1 步那次听写就写成了 `call Preeya.`。提示就是让语音模型偏向的热词。Voxt 的 ASR 层把提示定义成「让模型偏向的词」；没有单独提示槽位的语音模型会把提示并进提示词里（`Voxt/internal/asr/asr.go:68-70`）。Voxt 的阿里云客户端把每条提示放进内联热词表，用文档建议的权重 4，最多发 500 个词条（`maxVocabulary = 500`）；阿里云服务本身按模型接受 500 到 2000 个（`Voxt/internal/asr/aliyun/inference.go:33-38,120-131`）。Voxt 的豆包客户端在 duplex 端点给热词 100 个 token 的额度（`streamHintTokens = 100`，`Voxt/internal/asr/doubao/payload.go:50-54`）。提示只是让选择偏向一边，不强迫拼法，公开代码也没有承诺准确率数字。

### 为什么别名不发

别名是「识别本来就会写错的那个样子」。把它当提示发给语音模型，等于告诉它「往这个方向写」，反而让错误拼法更可能出现；它不会强迫模型一定写错。提示只放正确词条。

### 界面：词典开关、「识别热词」和「添加词条」

台上的「使用词典」「识别热词」「添加词条」这些名字，都是 pinned 应用自己的标签：

- **两个开关管着提示。** 词典页的设置对话框里有「使用词典」（`Voxt/dictionary_settings.go:20-25`）和「识别热词」，说明文字是“让语音识别更容易认出这些词。”（`:27-32`）；同样的项目也在这一页的 ⋯ 菜单里（`Voxt/dictionary_page.go:96-108`）。关掉「使用词典」时，「识别热词」会变灰不能点（`Disabled(off)`，`dictionary_settings.go:29`）；而且只有 `Dictionary.Enabled` 和 `Dictionary.ASRHints` 同时为真，`SpeechHints` 才返回提示，否则返回 `nil`（`Voxt/internal/session/run_audio.go:36-40`）。所以要有提示，总开关、提示开关、词条自己的开关都得开着。
- **词条从「添加词条」进来。** 页头的「添加词条」按钮（`Voxt/dictionary_page.go:137-139`）打开标题为「添加词条」的对话框（`:310-355`），里面有「词条」（提示“正确的写法，比如 Voxt、Kubernetes、豆包。”）、「可能听成」（要替换掉的错误写法，用逗号分隔，存成别名）、「备注」（“只给你看，不会发送。”），以及「使用这个词条」复选框——它就是词条的 `Enabled`；点保存才写下这一行。`dict.Hints` 只留 `Enabled` 为真的词条（`dict.go:100-103`），所以保存时没勾「使用这个词条」的词条不会变成提示。

以上界面细节来自 pinned 公开源码 `sglang-omni@3a31bd72`，不是运行 Voxt 应用得到的；没有对词典页做真实点击或截图。

### 边界

只有 1 个槽位的服务是构造例，用同样的两个词条就能看见从末尾删的效果。真实服务能收多得多，不过这里的数字是 Voxt 自己发的上限：Voxt 在内联热词表里最多向阿里云发 500 个词条（`maxVocabulary = 500`；阿里云服务本身按模型接受 500 到 2000 个，`Voxt/internal/asr/aliyun/inference.go:33-38`），最多向豆包 duplex 发 100 个 token 的热词（`streamHintTokens = 100`，`Voxt/internal/asr/doubao/payload.go:51-56`）；两个 Voxt 上限都远高于台上的 2 个词条。`dict.Hints` 的注释说，收得少的服务会从列表末尾删。截尾保留列表前面的词条，所以按最近改过优先排时，新词条最能保住。开关与「添加词条」的证据是 pinned 版本的源码级证据；真实应用没有运行。

### 接下来

下一步看识别完的文字怎样把别名换回来。

### 源码出处

公开性能证据（保留 PR、测量 head、setup 与边界；不来自 pinned 代码基线）：

- [PR #4589](https://github.com/sgl-project/sglang-omni/pull/4589)：跨 realtime 刷新复用 ASR Final，无风扇 M4 MacBook Air、Qwen3-ASR 1.7B 8-bit + DFlash、greedy、93 段 2–38 秒、每段一次 Final、取平均。无词典 535 → 290 ms；30 个词条 643 → 304 ms；463 个词条 2769 → 382 ms。测量 head 未单列且混合两轮；另有 10 段 31.5–59.5 秒的独立样本，不能合并进这些数字。

## 第 4 步 · 别名在清理之前换回词条

> **一句话：** 识别出的原句 `call Preeya.` 走进语言模型之外的本地替换，在清理之前变成 `call Priya.`；在这一句的例子里，模型关掉或失败时替换照样跑完。

### 图上是什么

- 上面一行是一句话的替换过程，从左往右：**识别原句**（`call Preeya.`，来自语音模型）、**本地替换 · 模型之外**、**替换之后**（`call Priya.`）、**语言模型清理**（收到 `call Priya.`）。
- 高亮每次只走过一个框，同时只让这一个框的内容出现：先是识别原句；接着本地替换框出现 `Preeya → Priya`；然后结果框出现 `call Priya.` 和「只换了 Preeya」；最后清理框显示它收到 `call Priya.`。桌面用移动的红框标出当前框；手机把四行从上到下叠放，当前行换成更粗的蓝色边框。
- 左下框列匹配规则。右下框标题是 `模型关掉或失败 · 这一句`，讲这一句的模型关掉分支：它的相位之前问「清理被跳过或出错时最终文字是什么？」；到了这一相回答 `最终文字：call Priya.`、`不是原来的 call Preeya.`、`替换在清理之前已经跑完`、`这一句：整句保持换好的文字`，并写代码顺序 `run.go:301 spoken(raw) → :312 transcribe(text)` 与 `cleanup.go:88 result := text`。
- 手机上，一句话、本地替换、替换结果、清理叠成四行；匹配规则和模型关掉面板接在下面；脚注保留 `dict.Replace` 和 `spoken()` 在 `transcribe()` 之前的顺序。

### 对应的例子：一句进去，一句出来

| 识别原句 | 本地替换 | 替换之后 | 清理收到（模型开着） | 最终文字（这一句：模型关掉或失败） |
|---|---|---|---|---|
| `call Preeya.` | `Preeya → Priya` | `call Priya.` | `call Priya.` | `call Priya.` |

只有别名那个词换了；`call ` 和最后的 `.` 不变。本来就写着 `call Priya.` 的句子没有可换的，仍是 `call Priya.`（`alias.go:90`）。原句不会被覆盖：快照里的 `Raw` 和历史记录保留识别出的原文（`session/cleanup.go:64-67`）。

### 公式

$$
\begin{gathered}
\text{替换}(\text{Preeya}) = \text{Priya}, \qquad \text{替换}(\text{Priya}) = \text{Priya}\\
\text{这一句的最终文字} = \begin{cases}
\text{清理}(\text{替换}(\text{原句})), & \text{模型开着且清理成功}\\
\text{替换}(\text{原句}), & \text{模型关掉、跳过或失败}
\end{cases}\\
\text{长听写分多段：成功的段保留 } \text{清理}(\text{替换}(\text{段})),\\
\text{失败的段保留 } \text{替换}(\text{段})
\end{gathered}
$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| 识别原句 | 语音模型写出的文字 | 第 3 步的语音模型 |
| 别名 | 要被替换掉的写法 | 第 1 步 |
| 词条 | 替换成的正确写法 | 第 1 步 |
| `替换` | 整词、不分大小写的别名换词条 | 本步的匹配规则 |
| 最终文字 | Voxt 用作结果的文字 | `cleanup.go:224` |

代入：原句是 `call Preeya.`，别名是 `Preeya`，词条是 `Priya`。那么替换后是 `call Priya.`。清理关掉、被跳过或失败时，这一句的最终文字仍是 `call Priya.`。长听写分成多段时，`cleanParts` 保留成功段的清理答案，失败段使用 `p.Text`（该段替换后的文字，`cleanup.go:399-431`），所以模型失败可能返回部分清理过的文字，不一定整段都是 `替换(原句)`。

### 匹配规则

`dict.Replace` 只看启用的词条（`Voxt/internal/dict/alias.go:25`）：

- 拉丁别名只有某一端本身是汉字、平假名、片假名、韩文以外的字母或数字时，才检查那一端的边界（`wordRune`，`alias.go:140-147`、`190-197`）。`Preeya` 两端都是字母，所以两边都不能贴着这四种文字以外的字母或数字；紧挨着汉字、平假名、片假名或韩文不挡匹配。若别名以标点结尾，那一端就不查边界，`Priya!` 可以匹配到 `Priya!next` 里面。
- `wordRune` 不把汉字、平假名、片假名和韩文当单词字符，所以用这几种文字写的别名任意位置都能匹配。
- 同一位置有多个别名能匹配时，**最长**的那个胜出（模式先按长度降序排，`alias.go:73`）。
- 已经按词条写好的原文不动，所以再跑一次也不会改坏（`alias.go:90`）。

### 为什么不受模型影响

三条按顺序连起来，说明替换在清理之前跑完，而且清理不在也照样换：

1. `session/run.go:301` 写 `text := r.spoken(raw)`，`run.go:312` 再把这个 `text` 交给 `r.transcribe(text)`。词典关着时 `spoken()` 原样返回 `raw`；开着时返回 `dict.Replace(raw, r.terms)`（`session/cleanup.go:68-77`）。它的注释写着替换发生在「清理之前，所以没有语言模型也成立」（`cleanup.go:64-67`）。
2. `transcribe(text)` 一开头写 `result := text`（`cleanup.go:88`）。只有清理功能开着并且模型就绪时才请求清理（`cleanupRequested := cleanupEnabled && r.svc.LLM != nil`，`cleanup.go:90-91`）。清理关掉或没有模型时整段跳过，最后 `r.finish(Done, problem, r.expandSnippets(text, result), ...)` 用的就是替换后的 `text`（`cleanup.go:224`）。
3. 清理被跳过或超过软期限时写 `result = text`（`cleanup.go:206-210`）。模型失败时写 `result = output.text`（`:204`）；`output.err != nil` 在 `:214-216` 处理，保留这个结果并记录警告「the text goes on as recognised」。对这一句的单段情况，失败的请求会拿回输入的 `text`：`cleanTranscribe` 以 `cleanupOutput{text: text}` 开头（`:236-237`），请求组不起来或模型不可用时返回该输入（`:339`、`:384`）；`cleanParts` 也会把失败段的 `p.Text` 加入 `answers`（`:414-422`），`JoinParts` 返回单段结果（`:431`），所以最终文字仍是已经换好的 `call Priya.`，不是原来的 `call Preeya.`。长听写分成多段时，成功的段保留清理后的答案（`answers` 不会重置），只有失败的段回落到 `p.Text`（`:414-422`、`:431`），所以模型失败可能交出部分清理过的文字，不一定整段都是替换后的输入。任何时候都成立的是顺序：替换在清理之前已经跑完。

关于日志措辞：`transcribe(text)` 的参数 `text` 已经是替换后的文字；那里的「按识别结果」指的是 `transcribe` 收到的输入，不是最原始的识别输出。

### 接下来

替换只改别名。若识别器写出了一个既不是词条、也不在任何别名里的错法，就得靠下一步的术语表提醒语言模型。

### 源码出处

公开性能证据（保留 PR 与边界；不来自 pinned 代码基线）：

- [PR #3795](https://github.com/sgl-project/sglang-omni/pull/3795)（已关闭；经 [PR #3826](https://github.com/sgl-project/sglang-omni/pull/3826) 落地）：建立 alias 索引，大词典听写不再等待别名替换。这是一条没有公开计时数字的事实。

## 第 5 步 · 术语表放在哪条消息里

> **一句话：** 小词典把整份术语表放进 system；大词典只把匹配到的词条按存储顺序放在 user 开头，同时受 60 行和 2,000 字节限制；清理读取这些行，把每个术语按上面的写法写对。

### 图上是什么

- 桌面上，左上方面板是不超过 30 个不同的启用词条。system 框（`system · 固定规则，每次听写都一样`）列出 `- MOSS-Transcribe` 和 `- Priya (heard as: Preeya)`，并说明清理读取它，把这些术语按原样写出，即使识别器听成了别的写法。user 框（`user · 这次听写的文字`）里是 `call Priya.`。
- 术语表按存储顺序排列（`term COLLATE NOCASE, id`），所以 `MOSS-Transcribe` 排在 `Priya` 前面。这和上一步的语音提示是两种排法：提示按 `UpdatedAt` 最近改的在前。本例里两条路线用的是同两个词条，顺序正好相反。
- 桌面上，右面板是超过 30 个不同词条。system 框只有通用规则：把 `<glossary>` 里的术语按原样写出，不要输出这个块。每个例子各有一个标好的「组装」框（输入和候选）和一个单独的「user · 消息」框（渲染出的术语表非空时先放术语表，再放请求输入）。
- 例 A 点到 `Priya`：组装框列出候选 `Priya`，user 消息框依次放 `<glossary>`、`- Priya (heard as: Preeya)`、`</glossary>`，再写 `call Priya.`。例 B 的输入是 `call Sam.`，没点到词条：组装框没有候选，user 消息框只有 `call Sam.`，也没有 `<glossary>` 块。
- 左下方的代入面板把 30 条边界算出来：`n = 30` 个不同启用词条时，全部 30 个成为候选；`n = 31` 时只有点到的词条成为候选。它还给出排序例：如果文字先提到 `Priya`、再提到 `MOSS-Transcribe`，术语表仍先列 `MOSS-Transcribe`，再列 `Priya`，因为候选保持存储顺序，不按提到先后。
- 手机上同样的内容压成紧凑行：小词典的 system 框和 `call Priya.` 这行 user 文字、大词典框里的边界与例 A／例 B，以及两行上限说明。
- 有术语表的例子用 `call Priya.`，因为第 4 步已把 `Preeya` 换成 `Priya`，语言模型收到的是替换后的文字（`session/run.go:301-312`）。
- 底部几行给出两个上限（60 行、2,000 个 UTF-8 字节，按行字节加换行分隔计算）和一个构造例：3 条各 900 字节的候选行依次得到 900、1,801 留下，第 3 行是 2,702 > 2,000 停止，后面的行不再取。它们还说明术语表只影响清理，从不去语音模型或本地替换。

### system 和 user 的角色，以及清理怎么用术语表

`system` 是固定规则层：放 Voxt 的角色、输入说明、清理规则、任务、词典备注、场景、术语表层（或通用的 `<glossary>` 规则）、输出约定和听写清理示例。小词典把渲染后的术语表作为 system 的一层；大词典的 system 只留通用规则，匹配到词条时 user 消息才以 `<glossary>` 块开头。

`user` 放这次听写的文字：经过第 4 步的别名替换后，请求输入是 `call Priya.`，放在 user 消息里；本例没有 history。最终消息顺序是 system、history、user（`compose.go:253-258`）。Voxt 不把听写文字放进 system，一是说话内容不能假装成规则，二是同一设置下 system 提示不变，provider 的 prompt 缓存可以复用（`compose.go:20-25`）。同理，随文字变化的术语表在大词典时必须放在 user。

清理读取术语表来写对术语的拼法。小词典的 system 模板写：「术语表：下面的词按这里的写法输出，即使语音识别听成了别的写法。」（`templates/zh-Hans/glossary.txt`，英文版在 `templates/en/glossary.txt`）。大词典的 system 模板说：user 消息可能以 `<glossary>` 块开头，里面是文字点到、词典里的词条；把这些词条按列出的写法输出，即使识别器听成了别的写法，且永远不要输出这个块（`templates/en/glossary-user.txt`）。`heard as:` 后面的别名说明哪些听错写法对应这个词条。这次听写请求只在 `Dictionary.Enabled && Dictionary.Glossary` 时从启用的词条读术语表（`run_transcribe.go:110-120`）；它从不去语音模型或 `dict.Replace`。它只影响清理输出：不改识别结果，不强迫模型照做；清理关掉或模型不可用时根本不会组装清理请求，术语表也不会发送。

### 候选和发送位置

`compose.Build` 先去重，再按不同词条数选择候选（`Voxt/internal/compose/compose.go:366-377`、`585-599`）：

| 不同启用词条数 | 候选 | system | user |
|---|---|---|---|
| $n \le 30$ | 全部不同词条，保持存储顺序（`term COLLATE NOCASE, id`） | 通用规则 + 渲染后的术语表 | 替换后的输入 |
| $n > 30$ | 只挑文字点到词条本身或它的任一别名的那些词条 | 只有通用规则 | 渲染出的术语表非空时，先放 `<glossary>`，再放替换后的输入 |

大词典没有匹配，或匹配到的词条没有一行放得下时，渲染出的术语表为空，user 开头就没有 `<glossary>` 块，system 的通用规则仍在（`compose.go:411-416`、`576-582`）。

### 公式

$$
C = \begin{cases}
\text{全部不同词条}, & n \le 30\\
\text{文字点到词条或别名的}, & n > 30
\end{cases}
$$

$$G = \text{满足 } |G| \le 60 \text{ 且 } B(G) \le 2000 \text{ 的 } C \text{ 的最长前缀}$$

$$B(G) = \sum_{g \in G}\operatorname{bytes}(g) + \max(|G| - 1, 0)$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| $n$ | 去掉首尾空白、去掉空词条、忽略大小写去重后的启用词条数 | <code>distinct<wbr>Terms</code>，<code>compose.<wbr>go:<wbr>585-599</code> |
| $C$ | 按存储顺序排好的候选词条；$n > 30$ 时，规范化文字含某词条本身或任一别名，该词条才成为候选 | 本步的选择规则 |
| $G$ | 实际发送的连续前缀 | <code>compose.<wbr>go:<wbr>576-580</code> |
| $\lvert G\rvert$ | 发送的完整行数 | 本步 |
| $g \in G$ | $G$ 中的一条完整术语表行 | <code>- Term<wbr> (heard as:<wbr> alias)</code> |
| $\sum_{g \in G}$ | 把 $G$ 中每一行的字节数加起来 | 本步 |
| $\operatorname{bytes}(g)$ | 这一行的 UTF-8 字节数，包含 `- `、别名列表和括号 | Go 的 <code>len(<wbr>string)</code> |
| $\max(\lvert G\rvert-1, 0)$ | 行与行之间的换行数；没有行时为 0 | <code>strings.<wbr>Join(<wbr>lines,<wbr> "\n")</code> |
| $B(G)$ | 行内容和换行分隔的字节数，不含 `<glossary>` 标签 | <code>compose.<wbr>go:<wbr>576-582</code> |
| 30 / 60 / 2000 | 整份候选阈值 / 行数上限 / 字节上限 | <code>compose.<wbr>go:<wbr>244-250</code> |

循环遇到首个放不下的行就 `break`。它不跳过该行去找更短的行，也不把任何一行截成两半。只有相邻两行之间才有换行，所以 $N$ 行有 $N-1$ 个换行。代码每留下一行就累加 `size += len(line) + 1`，下一行前检查 `size+len(line) > 2000`，两种写法算的是同一个 $B(G)$（包含候选行前的分隔换行）。

这里说的「最长前缀」就是按顺序保留下来的前 N 行。2000 字节大约是一页普通文字；常见汉字通常占 3 字节，也有汉字占 4 字节，所以同样的上限装得下的汉字比 ASCII 字母少。

### 30 条边界和排序的代入例

下面的构造表把阈值和两种顺序代进去。词典按存储顺序放词条；例子里的大词典包含 `Priya` 和 `MOSS-Transcribe`。

| 不同启用词条数 $n$ | 替换后的文字 | 候选 $C$ | 变化 |
|---|---|---|---|
| 30 | `call Priya.` | 全部 30 个词条，存储顺序（`MOSS-Transcribe` 排在 `Priya` 前） | 文字不筛选列表 |
| 31 | `call Priya about MOSS-Transcribe.` | `MOSS-Transcribe`、`Priya` | 只留点到的两个；虽然先提到 `Priya`，仍保持存储顺序 |
| 31 | `call Sam.` | 无 | user 里没有 `<glossary>` 块；system 的通用规则还在 |

匹配用的是 `Glossary` 的归一化规则：去掉空格、连字符和下划线，再转小写；规范化后的 `Instruction + "\n" + Text + "\n" + Typed` 含某词条的规范化词条或任一别名，该词条就匹配（`compose.go:366`、`523-543`）。听写请求的 `Text` 是替换后的识别文字，所以第 4 步的替换已经跑过。候选切片保持存储返回的顺序（`ORDER BY term COLLATE NOCASE, id`，`sqlitestore/dictionary.go:95`）；循环按这个顺序筛选匹配，所以提到先后不会重排行。选完后两种情况都还要过 60 行和 2,000 字节上限：小词典如果每行很长，也可能在写满 30 条前就停。

### 舞台上的 900 字节例

舞台底部用的是这个构造例，3 条候选行，每行 900 字节：

| 候选行 | 若加入后的输出字节数 | 结果 |
|---|---|---|
| 第 1 行 | $900$ | 留下 |
| 第 2 行 | $900 + 1 + 900 = 1801$ | 留下 |
| 第 3 行 | $1801 + 1 + 900 = 2702$ | 超过 2000，停止 |

所以 $G$ 只有前两条完整行。若第 61 行才超出行数上限，也同样在第 60 行后停止。

### 缓存能保证什么

小词典的术语表位于 system，且 system 不随本次听写文字变化。其他设置也不变时，provider **可能**复用这个未变前缀的 prompt 缓存；测试只保证 system 字符串不随输入变化（`compose_test.go:574-577`、`595-630`）。说白了，模型服务可能已经把这段没变的开头存着，不用重读，理论上省时也省 token；但这里不保证这一点。

### 边界

术语表只影响语言模型的输出；它不改识别结果，也不保证模型一定照做。术语表开关关掉时，`glossary()` 返回空（`run_transcribe.go:110-112`）；清理关掉或模型不可用时不会组装清理请求，术语表也不会发送。

### 接下来

词条和别名都讲完了。下一步是另一处设置里的全词典备注，以及 system、history、user 的完整顺序。

## 第 6 步 · 全词典备注和完整消息顺序

> **一句话：** 整部词典的 `settings.Dictionary.Notes` 作为单独一层进 system；这次请求的输入只在 user，行内备注仍然私有。

### 图上是什么

- 左边蓝色框是**全词典备注**，来源写成 `settings.Dictionary.Notes`，例如「文档里写全 MOSS-Transcribe；不缩写成 MT。」它是共享的 Markdown，不是那一行的行内备注「在设计团队里」。
- 箭头指向右边 system 提示的备注一层。这里明确写着：这次请求的输入不在 system。
- 下方橙色框列出**从不发到**的两个地方：语音模型、文字稿替换。
- 底部先给消息顺序 `system → history → user`，再说关掉备注能挡住全词典备注。最后一行写行内备注 `store.Term.Note`：留在自己那一行，私有，从不发送。

### 两种备注不是一回事

行内的 `store.Term.Note` 是私有备注，源码明确写着「不发送到任何地方」（`internal/store/store.go:215-230`）。本步讲的是另一处 `settings.Dictionary.Notes`：整部词典共用的一段 Markdown，只给语言模型看。

| | 行内备注 | 全词典备注 |
|---|---|---|
| 存在哪 | `store.Term.Note`，某一行的字段 | `settings.Dictionary.Notes`，整部词典共用的一段 Markdown |
| 跟当前档案走吗 | 是，跟着所在的行 | 不跟，所有档案共享（`Voxt/docs/dictionary-profiles.md:9`） |
| 在哪编辑 | 词条对话框的 `Note on the term` 栏（`Voxt/dictionary_page.go:334`） | 「个人词典 Markdown」视图，带自己的「加到语言模型的提示词里」开关（`Voxt/dictionary_notes.go:36-42`） |
| 谁保存 | 添加或编辑那一行时保存；Markdown 栏自动保存（`Voxt/dictionary_notes_controller.go:9-35`） | 只有 Markdown 栏自动保存；导入和导出不碰它 |
| 发到哪 | 哪都不发，从不发送 | 只在 `Dictionary.Enabled && !NotesOff` 时进语言模型的 system 提示（`session/text.go:120-126`） |

`PromptDictionary` 只在 `Dictionary.Enabled && !NotesOff` 时返回这段全词典备注（`Voxt/internal/session/text.go:120-126`）。`addDictionary` 去掉首尾空白，把它作为 `dictionary` 一层加在任务说明之后、scene 和术语表之前（`Voxt/internal/compose/dictionary.go:11-17`）。层与层之间用空行连接。

### 公式

$$
\begin{gathered}
\text{system} = [\text{任务层},\ \text{全词典备注},\\
\text{scene},\ \text{小词典术语表（如有）},\\
\text{输出约定},\ \text{清理示例（如有）}]
\end{gathered}
$$

$$\text{messages} = [\text{system},\ \ldots\text{history},\ \text{user}]$$

$$\text{user} = [\text{大词典的 } \langle glossary\rangle\text{（如有）}] \oplus [\langle input\rangle\text{call Priya.}\langle /input\rangle]$$

| 符号 | 是什么 | 从哪来 |
|---|---|---|
| 全词典备注 | 整部词典共用的 <code>settings.<wbr>Dictionary.<wbr>Notes</code> | <code>session/<wbr>text.<wbr>go:<wbr>120-126</code> |
| scene | 当前任务的其他上下文层 | <code>compose/<wbr>dictionary.<wbr>go:<wbr>11-17</code> 的位置关系 |
| 小词典术语表 | 第 5 步中不超过 30 个词条时放在 system 的内容 | 第 5 步 |
| 输出约定 | 告诉模型怎样写回答的规则层 | <code>compose.<wbr>go:<wbr>379-392</code> |
| 清理示例 | Transcribe 在 system 里的示例；其他任务可以没有 | <code>compose.<wbr>go:<wbr>387-392</code> |
| $\oplus$ | 把两部分按顺序接起来 | 本步 |
| messages | 发给语言模型的完整消息序列 | <code>compose.<wbr>go:<wbr>253-258</code> |
| history | system 和 user 之间的历史消息；本 Transcribe 示例为空 | <code>compose.<wbr>go:<wbr>253-258</code>、<code>387-392</code> |
| user | 最后一条用户消息 | <code>compose.<wbr>go:<wbr>253-258</code> |
| $\langle input\rangle$ | 包住这次请求替换后输入的标签 | <code>compose/<wbr>before.<wbr>go:<wbr>13-17</code> |
| `call Priya.` | 第 4 步替换后的请求输入 | 第 4、5 步 |

### 为什么全词典备注和术语表不同

术语表是结构化的「词条 → 别名」，由程序按规则挑；全词典备注是自由文字，你说什么模型读什么。它能放术语表放不下的说明，比如「Priya 可能被识别成 Preeya，别改这个团队的说法」。它只给语言模型看，所以不会改变识别，也不会在文字稿里做替换。

### 边界

关掉备注开关只挡住提示，不删掉已经写的文字。全词典备注为空时这一层不加，system 和没有备注时一样。其他任务可以有 history；本章的 Transcribe 示例没有，它的清理示例位于 system，而不是 history（`compose.go:387-392`）。

### 接下来

四个去处讲完。下一步把词条装进有名字的档案，看每一档各自读哪组词条。

## 第 7 步 · 有名字的档案决定用哪组词条

> **一句话：** 词典里有几个有名字的档案，同一时间只有一个当前档案；只有它的词条进入语音提示、别名替换和术语表，而个人词典 Markdown 和说话背景始终共享。

### 图上是什么

- 两张卡分别叫 **Default** 和 **Work**。Default 一开始是当前档案，有 3 个词条（`Preeya → Priya`、`MOSS-Transcribe`，还有关着的 `Kubernetes`）；Work 有 2 个（`Ascend → Ascend NPU`、`Sam`）。
- 蓝色箭头把当前档案里开着的词条送进右边三个去处：语音提示、别名替换、术语表。
- 一个切换箭头指向 Work；切换后同样的三个去处改读 Work 的词条，Default 的词条原样等着。
- 底部橙色一条是两个档案共享的：**全词典备注**，也就是第 6 步的个人词典 Markdown，和**说话背景**，说明谁在说、说什么。
- 只有一个档案时，页面上根本不显示这个选择器（`dictionary_profiles.go:22-25`），所以这一步一开始就有两个。

### 什么跟着当前档案走，什么不跟

Voxt 的词典仓库读写的是当前档案，所以页面、会话、会议、导入和学习都跟着同一个选择（`Voxt/dictionary_profiles.go:3-7`）。Transcribe、Translate、Rewrite 只拿当前档案的词条去做语音提示、别名替换和语言模型术语表（`Voxt/docs/dictionary-profiles.md:3`）。导入、导出、从选中文字添加、接受的建议，也都落在当前档案。

两个共享项不是词条，切换当前档案时它们不变（`Voxt/docs/dictionary-profiles.md:9`）：

- **全词典备注**是 `settings.Dictionary.Notes`，也就是第 6 步的个人词典 Markdown：用户写一次的 Markdown，只进语言模型的 system 提示，从不进语音识别（`Voxt/internal/settings/settings.go:296-300`）。行内备注不共享：它属于某一行，切换当前档案时跟着那一行走。
- **说话背景**是 `settings.Dictionary.SpeechContext`，一段说明这段话的文字（谁在说、说什么），语音模型在收到提示之前拿到它，词典开着关着都发；不接受提示的服务会忽略它（`Voxt/internal/settings/settings.go:291-295`）。

| 东西 | 跟着当前档案？ | 出处 |
|---|---|---|
| 词条、别名、行内备注（`store.Term.Note`）、开关 | 是；行内备注跟着所在的行 | `Voxt/internal/store/store.go:250-262` |
| 语音提示、别名替换、术语表 | 是 | `Voxt/docs/dictionary-profiles.md:3` |
| 导入、导出、从选区添加、接受的建议 | 是 | `Voxt/docs/dictionary-profiles.md:9` |
| 全词典备注（第 6 步的 Markdown，`settings.Dictionary.Notes`） | 不跟，共享 | `Voxt/internal/settings/settings.go:296-300` |
| 说话背景（`settings.Dictionary.SpeechContext`） | 不跟，共享 | `Voxt/internal/settings/settings.go:291-295` |

$$\text{当前档案} = 1,\qquad \text{它喂的去处} = 3,\qquad \text{共享} = 2$$

| 符号 | 是什么 | 出处 |
|---|---|---|
| 当前档案 | 同一时间被读取的那一个档案 | `Voxt/docs/dictionary-profiles.md:3` |
| 它喂的去处 | 语音提示、别名替换、术语表 | `Voxt/docs/dictionary-profiles.md:3` |
| 共享 | 全词典备注和说话背景 | `Voxt/docs/dictionary-profiles.md:9` |

图上 Default 有 $3$ 个词条、其中 $2$ 个开着，Work 有 $2$ 个；同一时间只有一个当前档案，所以 $3$ 个去处每次只读当前档案里开着的词条，不会两边都读。Default 的提示显示 `Priya, MOSS-Transcribe`（第 3 步的最近改的在前），术语表显示 `MOSS-Transcribe, Priya`（存储顺序 `term COLLATE NOCASE, id`）；同一组词条在两个去处顺序相反，因为两处排序规则不同。第三个词条 `Kubernetes` 关着。Work 的提示和术语表都是 `Ascend NPU, Sam`。别名那条只显示映射：Default 是 `Preeya → Priya`，Work 是 `Ascend → Ascend NPU`。$2$ 个共享项从不切换。

### 新建、切换和删除

新建的档案是**非当前**的：`CreateProfile` 加进去时当前标记是关的（`store.go:256`），所以新建 Work 不会切过去，原来的词条保持当前。切换用一个事务先清掉旧的 `active` 再设新的（`sqlitestore/dictionary_profiles.go:76-92`）；id 不存在返回 `ErrNotFound`。

删除当前档案会选另一个顶上，最后一个档案不能删：只剩一个时 `DeleteProfile` 返回 `core.ErrInvalid`（`sqlitestore/dictionary_profiles.go:52-74`；`store.go:259-262`）。删除会连带删掉它的词条，确认框里写明了（`dictionary_profiles.go:92-93`）。

### 从外部切换

其他程序用 `voxtnew://dictionary/profile?name=Work` 切换档案（`Voxt/docs/dictionary-profiles.md:17-35`）。入口去掉两边的空格，按档案自己的名字或翻译后的 `Default` 标签匹配（`dictionary_profiles_controller.go:83-105`）。找不到这个名字就不改当前档案，只弹一句「No dictionary profile named …」。`open` 命令只说明 macOS 收下了这个 URL，不说明 Voxt 找到了这个档案。

### 边界

只有一个档案时选择器不显示。新建的档案总是非当前。URL 切换不改页面，也不需要新权限。旧数据会迁进一个当前档案 Default，每个词条的行内备注、开关和时间戳都保留（`Voxt/docs/dictionary-profiles.md:5`；迁移测试在 `sqlitestore_test.go:492-530`）。

### 接下来

档案讲完。下一步导入一整份文件，看它怎样并进来。

## 第 8 步 · 导入是合并，不是覆盖

> **一句话：** 当前档案是 Work 时，导入按词条把每一行对进当前档案，不分大小写。新词条加进来，老词条只补它缺的别名，你写过的行内备注留着；全词典备注不在这份文件里。

### 图上是什么

- 当前档案是 **Work**，也就是第 7 步最后停在的那个；导入读写当前档案（`Voxt/dictionary_profiles.go:3-7`；`Voxt/docs/dictionary-profiles.md:3`）。
- 左边卡片是要导入的文件：一个老词条行 `Ascend NPU · AscendVC · 行内备注：a friend`，一个新词条行 `PostgreSQL · postgres`，一个词条字段为空的记录（`CSV 行：, , , true`）。
- 右边卡片是导入后的 Work 词典。`Ascend NPU` 在 `Ascend` 旁边补上别名 `AscendVC`，行内备注 `团队的加速卡` 留着；`PostgreSQL` 加进来。
- 词条为空的那行被跳过，底部条计数 `新增 1 · 更新 1 · 跳过 1`。
- Work 里另一个词条 `Sam` 不在文件里，保持不变；右侧卡里留着他，并标成未改动。
- 这一步的新词是**导入**：把一整份行文件并进当前档案。
- 已有行内备注 `团队的加速卡` 和文件里的行内备注 `a friend` 是这一步的构造例；它们演示的合并规则来自 `dict.go`。另有一行写明全词典备注是另一处设置，不在这份文件里。

### Import 和 Merge 做了什么

`Import` 读 CSV 或文本，每行先过 `Clean` 再过 `Check`；`Clean` 用 `oneLine` 把空白收成一行，所以带换行的词条会变成一行、不会因为换行被拒（`dict.go:38-42`、`170-177`）。只有清洗后词条为空、或超过 `MaxTermChars = 80` 个字符的行才计入跳过。文本里的空白行直接跳过、不计数；这里的跳过行是一条词条字段为空的 CSV 记录。之前先去掉 UTF-8 BOM，不是 UTF-8 的文件直接拒收（`dict.go:166-169`）。文本一行一个词条，写成 `Term = alias, alias`，`#` 和 `//` 是注释，也接受制表符分隔；CSV 读 `term, aliases, note, enabled`，可以带表头指名这几列，也可以按这个顺序给（`dict.go:178-227`、`230-251`）。超过 `MaxImportRows = 10000` 个**有效**词条的文件报错，不会悄悄截断；这个检查数的是通过 `Check` 的行，不是所有输入行（`dict.go:170-177`、`189-190`、`223-224`）。

`Merge` 先用当前档案的现有词条建一张表，键是去掉两边空格、转成小写的词条（`dict.go:267-272`）。键不存在的行当作新词条追加，计入 `added`。键存在的行把现有别名加上导入的别名一起过一遍 `Clean`，所以只补它缺的别名；行内备注只在现有行内备注为空时才填（`dict.go:284-297`）。已有的行内备注和开关永远不被覆盖，什么都没变的行不计成 updated。导入不会删掉别的词条：`Merge` 从 `slices.Clone(have)` 开始，现有词条都在结果里，`mergeImported` 只对变了的行调用 `repo.Put`（`dict.go:267-269`；`dictionary_import.go:130-148`）。

| 文件行 | Work 导入前 | Work 导入后 | 计数 |
|---|---|---|---|
| `Ascend NPU, AscendVC, a friend, true` | `Ascend NPU`，别名 `Ascend`，行内备注 `团队的加速卡` | 补上 `AscendVC`；行内备注留着 | 更新 |
| `PostgreSQL, postgres, , true` | 没有 | `PostgreSQL`，别名 `postgres` | 新增 |
| `, , , true` | — | 被 `Check` 丢掉（词条为空） | 跳过 |

$$\text{新增} = 1,\qquad \text{更新} = 1,\qquad \text{跳过} = 1$$

| 符号 | 含义 | 出处 |
|---|---|---|
| 新增 | 词条原本没有、被追加的行 | `dict.go:277-282` |
| 更新 | 补上了别名或行内备注的老词条行 | `dict.go:284-297` |
| 跳过 | `Import` 里没通过 `Check` 的行 | `dict.go:170-177` |

### 导出

`Export` 写 CSV 时带 UTF-8 BOM 和表头 `term, aliases, note, enabled`，别名用 `; ` 连接（`dict.go:148-155`），四个字段都在。文本格式一行一个 `Term = alias, alias`，不写行内备注，停用的词条写成 `#` 注释（`dict.go:134-147`）；`Import` 把 `#` 行当注释跳过（`dict.go:180-182`），所以文本导出再导入会丢行内备注、也带不回停用的行。导出这一步不在图上动，舞台说 CSV 保留四个字段、文本只留词条和别名。

### 行内备注，不是全词典备注

CSV 的 `note` 列、`Merge` 保留的已有备注、文本格式丢掉的备注，指的都是 `store.Term.Note`，也就是行内备注。同一个字段在词条对话框的 `Note on the term` 栏里编辑（`Voxt/dictionary_page.go:334`），随那一行存进当前档案。它不是第 6 步的全词典 `settings.Dictionary.Notes`：导入和导出都不读也不写那个字段。

### 接下来

导入并好了。下一步看一个你手动改对的词怎样变成建议。

## 第 9 步 · 一个手动改对的词变成建议

> **一句话：** 识别结果粘贴进别的应用的输入框之后，Voxt 最多看那个输入框 30 秒，把你改对的一个整词条变成建议；它读到的输入框文字不保存、不发送，建议本身会先存进 `dict:suggestions`，点「添加」或保存成功之前不会写词典行。

### 图上是什么

- 左上是这个构造例里别的应用的输入框：你改之前是 `call Preeya.`，改之后是 `call Priya.`（第 1 步的别名和词条）。
- 观察框写明观察目标：它看的是那个应用的输入框，不是 Voxt 自己的窗口。最多看 30 秒，头一次读取在粘贴后 0.9 秒，之后每秒读一次，取插入点前后各 300 个 UTF-16 单位（helper 读输入框时用的固定编码单位）；它读到的输入框文字不保存、不发送（`internal/learn/watch.go:15,21,24,28,31-35,37-40,178-186`；`dictionary_page.go:135`）。
- 本地规则框写明不用模型，并把两条算例都标成构造例。规则是 `改动次数 ÷ 整段粘贴字数 ≤ 80%`。接受例就是上面输入框里的修改 `call Preeya.` → `call Priya.`：12 个粘贴字符、2 次改动，`2 ÷ 12 ≈ 16.7% ≤ 80% ✓ 留下`。另一个独立的拒绝例是 `Priya` → `Kubernetes`：5 个粘贴字符、9 次改动，`9 ÷ 5 = 180% > 80% ✗ 丢掉`。改出来的得是一个整词条、最多四个词，数字和时间跳过。
- 第 3 相的建议卡显示 `Book.Propose` 已经存下的东西：`已存建议 · dict:suggestions`（保存建议的存储）、词条 `Priya`、`听成：Preeya`、`来自你的改正`，还有「添加」「编辑…」「忽略」；末行写 `点「添加」或保存前不写词典行`。
- 底下区域随后显示的是**两个选择（alternatives）**，不是先后两步：标题写 `两个分支选一个 · 各自有一份建议副本`。每个分支从自己那份已存建议开始，走到自己的终态。**「添加」分支**：自己那份建议副本 `Priya` 被移除，点「添加」写下一行新词典行：词条 `Priya`、启用 ✓、别名 —、行内备注 —，不开对话框。**「编辑…」分支**：自己那份建议副本 `Priya` 被移除，点「编辑…」打开词条对话框，预填 `Priya`、启用 ✓、别名 —、备注 —；构造的改动填别名 `Preeya`、行内备注 `on the design team`，再点保存写下 `Priya · 别名 Preeya · 备注 on the design team · ✓` 这一行。`听成：Preeya` 只显示在建议卡上，不会自己填进别名。两个分支都不碰全词典的 `settings.Dictionary.Notes`。
- **建议**是这里的新词：Voxt 提出、并存进 `dict:suggestions` 的一个词，还不是词典行。

### 这个词从哪来

`suggestionFromEdit` 先判断这次改动，再过词条规则（`internal/learn/propose.go:45-61`）。`editRatio` 是改前和改后输入框的编辑距离，除以整段粘贴文字的长度，不是被改那个词的长度（`propose.go:147-155`）；只有这个比例不超过 `maxEditRatio = 0.8`，也就是 80%，才留下（`propose.go:15,124-128`）。构造的接受例里，粘贴 `call Preeya.`（12 个字符）后改成 `call Priya.` 是 2 次编辑（一个 `e` 改成 `i`，再删掉另一个 `e`），2 ÷ 12 ≈ 16.7%，不超过 80%，留下。构造的拒绝例里，粘贴 `Priya`（5 个字符）后整段改写成 `Kubernetes` 是 9 次编辑，9 ÷ 5 = 1.8 = 180%，超过 80%，这次改动当重写丢掉。算比例前两边都转小写并去掉首尾空白。改前或改后的文字超过 `maxExactLength = 2000` 时，`editRatio` 返回 1，超过上限，这次改动丢掉。改出来的东西要像词条：2–48 个字符、在一行里、最多四个词，或者一个最多八个字的汉字词；只改了数字或时间的丢掉（`propose.go:15-19,45-61,273-289`）。一次改动最多得出一条建议，词条用你写的样子，`Heard` 记识别原本写的样子（`propose.go:61`）。上面接受例和拒绝例的输入都是构造例，不是实测值。

| 符号 | 含义 | 出处 |
|---|---|---|
| 改动次数 | 改前和改后输入框之间的 Levenshtein 改动次数 | `propose.go:149-155` |
| 粘贴字符数 | 整段粘贴文字的字符数，转小写并去掉首尾空白 | `propose.go:149-155` |

这段深入讲解不展开：多行输入框怎样截到插入所在的那一行（`propose_scope.go`），以及观察的重试和空闲结束条件（`watch.go:21-27,159-176`）。

### 代码里

`learnFromSession` 只对确实插入、知道位置、没有自动按键的听写结果开始观察，而且 `Dictionary.Enabled` 和 `Dictionary.Learn` 都得开着（`learn_link.go:42-54`）。`Learn` 的默认值变过。本章钉住的 `3a31bd72`（设置版本 6）默认关（`internal/settings/settings.go:303-306`）；当前 `origin/main@2748ec0b`（版本 7）对全新安装默认开（`Defaults` 里 `Learn: true`，`settings.go:398`），而 `Migrate` 对版本 7 之前的旧文档保留它原来的值（`settings.go:435-445`）。所以现在全新安装默认会观察改正，升级上来的文档保持原来的开关。`Learner.Learn` 读那个输入框，`suggestionFromEdit` 做判断（`internal/learn/watch.go:134`）；读到的输入框文字只在内存里，不保存、不发送（`watch.go:37-40`；`dictionary_page.go:135`）。改动被留下时，`Book.Propose` 把建议放进建议文档并调 `b.save`，在任何按钮被点之前就写进 `dict:suggestions`（保存建议的存储，`book.go:19,81-87,117-151`）。一条建议只有 `Term`、`Heard`、`Source`（`learn.go:25-29`），没有输入框文字，也没有应用。观察目标是那个应用的输入框：`Insertion` 就是粘贴进别的应用输入框的识别结果（`watch.go:31-35`），`follow` 通过 helper 的 textio read 按该应用的进程 ID 读取，范围从插入点前 300 个 UTF-16 单位开始，越过粘贴的文字再加上后 300 个单位（`watch.go:178-186`）；位置未知、插入后又按过键、文字为空时都不观察（`watch.go:159-169`）。`Book.Propose` 丢掉词典里已有的词条或别名、90 天内忽略过的，同一个词再来就合并 `Heard`，最多留 200 条（`internal/learn/book.go:19-22,113-151`）。

点「添加」或保存成功之前不会写词典行。两个按钮是二选一：它们是同一条已存建议分出的两个独立分支，不是一次运行里的先后两步，所以台上给每个分支自己一份建议副本和自己的终态。点「添加」调用 `acceptDictionarySuggestion`，把 `suggestion.AsTerm()` 以 `fromDialog` 为 false 交给 `acceptSuggestion`（`dictionary_suggest_controller.go:42-49`）。`AsTerm` 是 `{Term: s.Term, Enabled: true}`：只有词条、启用、无别名、行内备注为空（`internal/learn/learn.go:34-35`）。`acceptSuggestion` 调 `Book.Accept`：清洗这一行，用 `dict.Merge`（导入用的合并规则）合并，写下改动的行，再移除建议键；如果合并后写行失败，`Accept` 的注释说明建议会留着，再接受一次会继续合并（`dictionary_suggest_controller.go:62-68`；`book.go:153-188`）。点「编辑…」调用 `editDictionarySuggestion`，用 `openTerm(suggestion.AsTerm())` 打开词条对话框，并记下 `edit.suggestion = key`（`dictionary_suggest_controller.go:51-60`；`dictionary_controller.go:290-296`）。这一行还没有 id，所以对话框标题是 `Add term`；字段有 Term、Heard as／Aliases of the term、`Note on the term`（行内备注）和 `Use this term`（启用）（`Voxt/dictionary_page.go:315-337`）。因为 `AsTerm` 不带别名，对话框打开时别名和备注都为空；`Heard` 只显示在建议卡上，从不自动加进别名（`learn.go:25-29`）。点保存调用 `submitTerm`，清洗改过的字段；因为设了 `edit.suggestion`，它调用 `acceptSuggestion(key, term, true)`，同一个 `Book.Accept` 合并改过的行并移除建议（`dictionary_controller.go:298-311`；`dictionary_suggest_controller.go:62-84`）。两个按钮都不碰全词典 `settings.Dictionary.Notes`。点「忽略」调用 `Book.Dismiss`，移除建议并把折叠后的写法藏 90 天（`dictionary_suggest_controller.go:86-100`；`book.go:190-215`）。构造的「编辑…」分支里的别名 `Preeya` 和备注 `on the design team` 是用户在对话框里输入的，不是从 `Heard` 预填的。

### 接下来

另一条路不看输入框，去读旧的识别结果。第 10 步跟一次扫描。

## 第 10 步 · 扫一遍旧识别结果找名字

> **一句话：**「扫描历史」把还没读过的识别结果，每 12 条一批、每条只留前 320 个字符，发给听写用的那个模型；一条本地规则留下名字，它们变成建议。

### 图上是什么

- 顶上一条是听写历史：一部分读过，30 条没读，虚线标出读到哪。一批成功后没读的缩到 `30 − 12 = 18` 条，虚线右移。
- 一批框取 12 条没读的结果，每条只留前 320 个字符。模型框下面一行写词典不发出去。
- 模型框是听写用的那个语言模型，固定提示词要它找名字和术语。
- 过滤框丢掉通用词、指代短语、路线和车次航班号，以及模型自己编的名字；留下 3 个名字。
- 底部框放这 3 条建议。历史下面的说明写清这批之后的条数和移动的标记。

### 一次扫描做什么

扫描器列出标记之后、已经完成的听写记录，从最旧的开始，每 `scanBatchEntries = 12` 条一批（`internal/learn/scan.go:18,57-80,96-143`）。每条记录用它的 `Result`，没有就用 `RawText`，去掉首尾空白后截到 `scanRecordChars = 320` 个字符（`scan.go:19,42-51`）。模型返回一个 `terms` 数组（`scan.go:24-30`）；`keep` 丢掉不在记录里出现的词、通用词或指代短语、纯数字、路线和车次航班号（`internal/learn/keep.go:50-106`）。一批成功后标记移到这批最后一条的 `(CreatedAt, ID)`（`scan.go:139-141`）。扫描失败或中途停止会保留已经找到的建议，标记停在上一个完成批次的末尾（`dictionary_scan_controller.go:87-100`）。

| 数值 | 含义 | 出处 |
|---|---|---|
| 12 | 每批的条数 | `scan.go:18` |
| 320 | 每条留下的字符数 | `scan.go:19` |
| 30 → 18 | 一批成功前后没读的条数 | 构造例子 |
| 3 | 过滤后留下的名字数 | 构造例子 |

这段深入讲解不展开：每批提示词的确切措辞和模型的 JSON 结构（`scan.go:24-30`）；图上只画返回的 `terms`。

### 建议本子

两条路写同一份文档 `dict:suggestions`（`book.go:19`）。它存待处理的建议、忽略过的写法和日期、以及扫描标记（`book.go:24-33`）。词典页最多显示五条，多了显示 `全部（N）`，侧栏显示待处理的条数（`dictionary_suggest.go:24-35`；`behavior.md:262`）。「添加」「编辑…」「忽略」和第 9 步一样；接受的建议进当前档案（`docs/dictionary-profiles.md:9`）。扫描在词典页的菜单里；没有模型时菜单项不能点、页面说明原因，开始前对话框写明要把多少条结果发给哪个模型（`behavior.md:263`；`CHANGELOG.md:767`）。

### 代码里

`startScan` 把听写用的模型、这个模型的打开函数和语言交给扫描器，结束后重新载入建议（`dictionary_scan_controller.go:79-100`）。扫描器拒绝不是所请求的那个模型（`scan.go:82-95`）。每批的提示词是 `compose.Scan`；词典从不进入请求（`scan.go:96-131`）。

### 接下来

两条路最后都进建议框。第 11 步回到这一章的四个去处，看语言模型不在时哪些还管用。

## 第 11 步 · 没有语言模型时还剩什么

> **一句话：** 语音提示和别名替换在语言模型之外运行，模型关掉或失败也还在；术语表和全词典备注会一起消失。

### 图上是什么

- 四行分别列出语音提示、别名替换、术语表、全词典备注，每行有一个去处说明。
- 右边橙色列是「模型关掉」时的状态：前两行 ✓，后两行 ✗。
- 下面两行说前两者在语言模型之外运行，模型失败也还在；词典总开关一关，四个都不走。
- 底部虚线框把话题交给下一章：录音和历史留多久。

### 为什么前两个还在

`SpeechHints` 只在发送识别请求时调用 `dict.Hints`（`session/run_audio.go:36`），`spoken()` 只在送清理之前调用 `dict.Replace`（`session/cleanup.go:68`）。两者都不需要语言模型。术语表由 `glossary()` 组装，全词典备注由 `addDictionary` 加进 system，两处都只在组装清理请求时才用；没有模型就没有这份请求。

| 去处 | 模型关掉时 | 原因 |
|---|---|---|
| 语音提示 | 仍在 | 发给识别器，不经过语言模型 |
| 别名替换 | 仍在 | 识别完立刻换，早于清理 |
| 术语表 | 消失 | 随语言模型提示一起发 |
| 全词典备注 | 消失 | 随语言模型消息一起发 |

### 总开关

`Dictionary.Enabled` 关掉时，`SpeechHints`、`spoken()`、`glossary()`、`PromptDictionary` 都返回空，四个去处一起停。其余三个开关（语音提示、术语表、关闭备注）各管一处。

### 接下来

词典只把文字写对。那次录音和它的历史还在，下一章看它们保留多久、怎样到期。
