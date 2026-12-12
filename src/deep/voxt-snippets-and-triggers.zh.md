## 第 1 步 · 存一次，说暗号

> **一句话：** 片段是一个暗号，代表你存好的文字；说出暗号——单独说或混在句子里——Voxt 就打出存好的文字。

### 图上是什么

- 问题：同一个地址 `ruiling@example.com`（代码自己的测试用例）一遍又一遍地打。
- **存一次**：一张卡片装着暗号 `my email address` 和它打出的文字，存在 Resources → Snippets。
- 两扇门：**单独说** → 存好的文字原样落下；**混在句子里说** → 整理之后替换。
- 本章地图：单独说（2）、命中（3）、三条边界（4）、经过模型（5）、片段页与导入（6）。
- 第一个问题：怎样算说出了 "my email address"？

### 在代码里

片段是一个暗号和它代表的文字（`internal/snippet/snippet.go:48-53`），整个列表存在自己的 store 文档里（`snippet.go:33-35`，`Key = "snippets:list"`）。页面是 Resources → Snippets，带添加和修改的对话框（`snippets_page.go:3-6`）。保存时的检查是 `Check`（`snippet.go:79-97`）：要有暗号和文字，暗号最多 80 个字符、文字最多 10,000 个（`snippet.go:42-44`），且不能和已有暗号重复——比较方式和命中时一样。这个功能在 v2.1.4 到来（`CHANGELOG.md:44`，#4456）。

### 接下来

第 2 步打开第一扇门：整段口述只是一个暗号。

## 第 2 步 · 单独说暗号

> **一句话：** 整段口述只是一个暗号时，Voxt 原样打出片段，这次交付自己不发新的整理请求——因为模型会把地址改写掉。

### 图上是什么

- 你口述一个句子：`My email address.`
- **检查**：整段是一个句子，而且正好是暗号。
- **交付**：`ruiling@example.com`，原样，去掉首尾空白。
- 变灰的框：这次交付不发新的整理请求。边录边跑的整理可能已经在进行，它给出的结果不参与这次交付。
- 历史（第 9 章）留下你说的话：`My email address.`

### 在代码里

Transcribe 会话先尝试 `insertSnippet`（`internal/session/run.go:302-312`）：`Whole` 只在整段是一个句子、且忽略大小写空格标点后正好是某个暗号时才接受（`internal/snippet/snippet.go:124-141`）。交付的文字是片段自己的，去掉两端空白（`snippet.go:115-121`，`Alone`），`insertSnippet` 用它结束会话，所以这次交付不发新的整理请求（`internal/session/snippets.go:10-28`）。函数的注释写了原因和例外：模型会把地址改写掉，不过早一点的整理可能已经问过它（`snippets.go:10-12`）。边录边跑的整理在录音还没结束时就发出请求，它的答案在这里不用——`finish` 只拿到片段文字。测试覆盖的是没有边录边跑的那种情况：说 `My email address.`，结果 `ruiling@example.com`，模型没有被问过，历史条目留下识别出的原话（`internal/session/snippets_test.go:16-52`）。

### 接下来

第 2 步用了「正好是暗号」。第 3 步讲这个命中不计较什么。

## 第 3 步 · 怎样算命中

> **一句话：** 暗号按字母和数字的小写形式匹配，所以大小写、空格和标点都不计较——繁体和简体中文也算同一个字。

### 图上是什么

- 你说 `My linked in.`——大小写、空格、句号都不同。
- 规则：只留字母和数字，转小写。两边都变成 `mylinkedin`，命中。
- 中文也会折叠：`資料 → 资料`——繁体和简体算同一个字。
- 一行：每个位置取最长的暗号，从左到右。

### 在代码里

`normalize` 把暗号折成匹配时保留的字符：字母和数字，转成小写（`internal/snippet/snippet.go:371-379`，`keep` 在 `snippet.go:423`）。所以 "my LinkedIn" 和 "My linked in." 是同一把钥匙。有汉字时，`foldScript` 先把繁体一对一折成简体（`snippet.go:383-397`，`lang.CanonicalChinese`），因为口述写出来可能是任何一种。查找本身在每个位置取最长的暗号，从左到右，不重叠，也不在另一个的替换结果里再命中（`snippet.go:299-369`，以及 `Expand` 的承诺 `snippet.go:144-155`）。本步没有台上数字——只有一条规则和它的折叠。

### 接下来

第 4 步画出即使钥匙相等也不能命中的地方：三条边界。

## 第 4 步 · 三条边界

> **一句话：** 拉丁字母的暗号只命中完整的词；中文暗号哪里都能命中，所以至少三个字；暗号也不跨过句子的结尾。

### 图上是什么

- **边界 1 · 拉丁，完整的词**：暗号 `my email` 在 `my emailed` 里不命中——命中不把词切开。
- **边界 2 · 中文，哪里都行**：`地址` 会在 `收货地址` 里走火，所以纯中文暗号至少三个字——`我的邮箱` 可以。
- **边界 3 · 不跨句**：`my. Email me` 里没有 `my email`；句子结尾是 。！？、换行，或空格前的 `. ! ?`。
- 小结带：完整的词 · 哪里都行（中文，≥ 3 字）· 不跨句。

### 在代码里

`wordRune` 是词间有空格的文字里的字母或数字，所以不包括 Han、Hiragana、Katakana、Hangul（`internal/snippet/snippet.go:428-433`）。以它开头或结尾的暗号不能落在更长的词里（`snippet.go:335-337`）。完全不含 wordRune 的暗号哪里都能命中，所以 `Check` 拒绝短于 `MinWordless = 3` 个字符的（`snippet.go:42-44`，`tooShort` 在 `snippet.go:99-112`）——「地址」会在「收货地址」这样的日常话里走火（这个常量自己的注释，`snippet.go:37-41`）。`sentenceEnd`——。！？、换行，或后面跟空格的 `. ! ?`，所以 "v1.2" 不算完——否决跨过它的命中（`snippet.go:399-413`，用在 `snippet.go:338-340`）。

### 接下来

命中规则回答了本章第一个问题。第 5 步回答第二个：为什么语言模型改不到片段自己的字。

## 第 5 步 · 经过模型，不被改掉

> **一句话：** 口述里的暗号包着记号、带着保持原样的规则交给模型，整理之后替换成存好的文字；模型自己写的暗号保持原样。

### 图上是什么

- 你说 `send it to my email address please`。
- **到模型之前**：暗号被包住——`send it to ⟦my email address⟧ please`——带一条保持原样的规则。
- 模型围着记号整理：`Send it to ⟦my email address⟧, please.`
- **整理之后**：带记号的暗号变成存好的文字——`Send it to ruiling@example.com, please.`
- 模型自己写的保留：你说 `my mail`，模型写成 `my email address`，保留不替换。
- 相接规则：去掉首尾空格（保留换行）；结尾标点让位（`Best,` 遇上 `.` → `Best.`）；挨着中文加空格（`发到a@b.com → 发到 a@b.com`）。

### 在代码里

整理之前，`Mark` 把每个说出的暗号包进 `⟦` 和 `⟧`，并记下标了哪些片段（`internal/snippet/snippet.go:229-252`）；prompt 告诉模型带记号的是已存片段的暗号，要连着括号原样保留（`internal/compose/templates/en/snippets.txt`）。整理之后，`Restore` 把片段的文字放到每个记号的位置——按记号里包的内容找，或者当模型保留了同样多的记号、却改了里面的字时，按位置找（`snippet.go:254-297`；「改了里面的字」这个情况是代码测试，`internal/session/snippets_test.go:34`）。列表里只有用户说出的暗号，所以模型自己写的保持原样（`internal/session/snippets.go:31-44`，「模型写的」测试在 `snippets_test.go:36`）。片段和文字相接时，`place` 去掉它的首尾空格、让结尾标点迁就句子的标点，并在它和中文（拉丁文字）之间加空格——日文除外（`snippet.go:158-226`；`CHANGELOG.md:44`，#4638）。流式草稿里记号已经替换成片段，所以卡片上看不到记号（`internal/session/snippets.go:46-60`）。

### 接下来

机制讲完了。第 6 步看片段住在哪里，以及一整个文件怎样搬进来。

## 第 6 步 · 片段页、导入与接下来

> **一句话：** 片段页能搜索、排序，保存时逐条检查；JSON 导入按暗号合并、跳过计数——从历史重试也会应用片段。

### 图上是什么

- 页面：搜索、排序、添加片段；保存时检查（要有暗号和文字、不重复、≤ 80 / ≤ 10,000 个字符）。
- **导入 JSON 文件**：最多 3 MB、1,000 条；暗号取 "trigger"、"keyword" 或 "name"，文字取 "text"、"expansion"、"content" 或 "snippet"——Wispr Flow 和 Raycast 的导出也行；不合要求的跳过并计数。第三行被跳过只是因为 `地址` 只有两个汉字，不到 `MinWordless = 3`；读不了的文件什么也不导入，列表保持原样。
- **合并**：已有的暗号更新文字，其余新增；结果显示 2 秒，有跳过时 3 秒。
- 两行：从历史里重试一次听写也会应用片段；目前只用于 Transcribe。
- 收尾问题：片段原样落下——第 17 章的每个答案被下一个盖住时，会留住吗？

### 在代码里

页面的搜索、排序和对话框是 `snippets_page.go:3-6`，保存检查还是 `Check`（`internal/snippet/snippet.go:79-97`）。`Import` 读一个对象列表、或 Voxt 自己的 `{"snippets": [...]}`，最多 3 MB、1,000 条，映射 Wispr Flow 和 Raycast 用的字段名，缺字段、超上限或中文暗号不足 3 个字符的跳过并计数（`internal/snippet/import.go:11-51`）。`Merge` 把列表里已有暗号的文字更新，其余分配新 ID 加入（`import.go:64-80`）。导入结果显示 2 秒，有跳过时 3 秒（`snippets_import.go:99-100`）；读不出来的列表永远不会被覆盖（`CHANGELOG.md:44`）。从历史里重试一次听写会重新应用片段（`CHANGELOG.md:44`，重试测试在 `internal/session/snippets_test.go:96-130`）；片段目前只用于 Transcribe（`CHANGELOG.md:44`）。

### 接下来

收尾问题属于第 19 章：每个改写或翻译的答案都有自己的一张卡片，会话把卡片分开。
