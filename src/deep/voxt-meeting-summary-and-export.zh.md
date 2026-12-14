## 第 1 步 · 散会之后：一条链

> **一句话：** 贴好标签的终稿存下来了；自动开关打开时，纠正和总结按顺序自己跑，追问和导出等你点——纠正失败也照常总结，读的是识别原文。

### 舞台上

- 上面的面板是**存好的终稿**。它是一条新构造的周四计划会，不是第 14 章的预算会：五行，每行带时间和说话人标签——`Me`（灰色，麦克风这头的你）和 `Speaker 1`（琥珀色，对面）。
- 两个框逐个出现：**纠正 · 自己跑**（修听错的词）和**总结 · 自己跑**（写标题和待办）。
- 下面再出现两个写着**你点**的框：**追问**（问这场会议的问题）和**导出**（剪贴板或文件）。
- 链式一行：`终稿 → 纠正 → 总结 · 自己跑`，以及边界：纠正失败也照常总结——那时读的是识别原文。
- 两行：设置里有个开关能关掉这条自动链；本章地图——链（1）、纠正（2）、总结（3–5）、追问（6）、导出（7）、证据之问（8）。

### 代码里的链

会后那一遍跑完、`NoAutoSummary` 关掉时，`runFinalize` 在后台启动 `correctAndSummarize`（`manager_finalize.go:53-99`）：先纠正，后总结（`manager_finalize.go:121-133`）。每一步失败只记一条警告：纠正失败时，总结照样跑，读的是识别原文——和听写同一个逐段兜底（behavior.md 5.31a，第 6 章）。开关是会议设置（`settings/meeting.go:14`）；两个活也能在会议页面手动重跑（`meeting_link.go:247`、`meetings_detail_controller.go:214`）。

本深入讲解不展开：在第二条音轨还在转写时就先纠正第一条音轨的投机重叠（`manager_finalize.go:63-75`、`correct_overlap.go`）。它完成的批次会被第 2 步的纠正复用，不改变本章展示的任何结果。

### 接下来

先看纠正：第 2 步讲这些行怎样到语言模型手里，以及答案漏掉的行会怎样。

## 第 2 步 · 纠正：分批

> **一句话：** 这些行打成一串 JSON 发给语言模型，一个请求最多 250 行或 20,000 字；答案漏掉的行保留识别原文，而且只有文字会变。

### 舞台上

- **存好的终稿**（构造例）：五行，第 1 行是听错的 `can Preeya join Thursday`。
- **一批的上限**：最多 250 行、20,000 字：`5 ≤ 250 行 · 106 ≤ 20,000 字 → 1 个请求`。
- **请求 · 一串 JSON**：`[{"i":1,"text":"can Preeya join Thursday"}, …]`，词典跟着走（第 8 章）：Preeya → Priya。
- **答案 → 存回**：第 1 行变成 `can Priya join Thursday`（改好了），上面存稿面板里的第 1 行也同时换成改好的文字、标绿；第 4 行答案里没提，保留识别原文；时间、说话人、顺序都不动——只改文字。
- 一条边界：失败的一批保留原文，其余批次一次存回（第 6 章的逐段兜底）。

### 公式

$$
\begin{aligned}
\text{分批} &= \text{先到 } 250 \text{ 行就切}\\
&\quad \text{或到 } 20{,}000 \text{ 字就切}
\end{aligned}
$$

<div style="overflow-x:auto">

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---|---|
| 250 行 | 一个纠正请求最多装的行数 | 250 | `correct.go:31-34`（`correctBatchLines`） |
| 20,000 字 | 一个请求最多装的正文字数 | 20,000 | `correct.go:31-34`（`correctBatchRunes`） |
| 106 字 | 五行的正文，不算标签 | 24 + 28 + 21 + 12 + 21 | 按舞台上的行数，和 `correctionBatches` 的算法一致 |

</div>

一个 rune 就是一个字符，空格和标点也各算一个。舞台在批的上限旁边写了这句话，因为 `runes` 第一次就出现在这里。

### 舞台上的数

<div style="overflow-x:auto">

| 量 | 算式 | 结果 |
|---|---|---|
| 批里的行数 | 五行存稿 | 5 ≤ 250 ✓ |
| 批里的字数 | 24 + 28 + 21 + 12 + 21 | 106 ≤ 20,000 ✓ |
| 这场会的请求数 | 一批 | 1 |

</div>

### 什么落地、什么保留

`CorrectTranscript` 逐批走；答案是 `{"i", "text"}` 的 JSON 数组，取第一个 `[` 到最后一个 `]` 之间解析，`i` 没被问过或文字为空的条目什么也不改（`correct.go:160-183`）。答案漏掉的行保留识别原文；请求失败的一批整批保留，其余批次照常落地——一次原子的 `UpdateSegmentTexts` 存回，存失败就什么也不落（`correct.go:60-105`）。时间、说话人和顺序根本不在请求里。系统提示带着规则（修听错、去口吃、其他都不动）、说话语境、命中这段文字的词条和词典备注（`correct.go:36-58`、`138-158`）——第 8 章的 `Preeya = Priya` 就是舞台上这处修改拼对的来历。

### 接下来

改好的终稿存回去了。第 3 步讲总结读什么——以及纠正失败时它读什么。

### 公开会议校对证据

校对曾经要等会议结束才开始，每个识别块各发一个请求；每条保留 PR 与状态。这条链减少请求、让识别与校对重叠、限制 reasoning；数字只适用于取得它们的会议样本和测量 head。

- [PR #4539](https://github.com/sgl-project/sglang-omni/pull/4539)（已关闭，未合并）：一场会议装得下时，用一个语言模型请求完成校对。
- [PR #4541](https://github.com/sgl-project/sglang-omni/pull/4541)（已关闭，未合并）：每个会议识别请求最多送一分钟连续语音。
- [PR #4640](https://github.com/sgl-project/sglang-omni/pull/4640)（已关闭，未合并）：系统音轨还在转写时就开始校对会议。
- [PR #4644](https://github.com/sgl-project/sglang-omni/pull/4644)（仍 OPEN）：在 MTD 分块之间校对系统音轨。
- [PR #4645](https://github.com/sgl-project/sglang-omni/pull/4645)（已关闭，未合并）：给会议校对请求的 reasoning 加上界。
- [PR #4573](https://github.com/sgl-project/sglang-omni/pull/4573)（仍 OPEN）：保留会议尾部等待、无语音 piece 跳过和 detector scheduling；未换算成用户延迟收益。
- 已关闭未合并的条目作为未落地分支保留，不是当前路径；仍 OPEN 的条目不是已发布结果。

## 第 3 步 · 总结：按窗读

> **一句话：** 总结重读存好的终稿——纠正成功读改好的，失败读识别的——按 12,000 字一窗来读，所以短会议是一窗，长会议是很多窗。

### 舞台上

- **总结重读存好的终稿**：终稿变成「说话人：文字」的记录行——`Me：can Priya join Thursday`、`Speaker 1：she reviews the budget first`，还有三行。
- `26 + 38 + 31 + 15 + 31 + 4 个换行 = 145 ≤ 12,000 字 → 1 个窗`：这个和是五行记录的字符加上它们之间的四个换行，所以 145 在舞台上就能核对。
- **一个窗**是模型一次读的一块。同一场会议的完整长度（构造例，约三小时）是 `100,000 字`；先画成一根长条，再切成 `⌈100,000 / 12,000⌉ = 9` 个窗。这个构造输入的切点在 12,000 字上限；`SummaryWindows` 还会按句子边界切，所以任意文字不一定正好 9 个窗。

### 公式

$$
\left\lceil \frac{100{,}000}{12{,}000} \right\rceil = 9 \text{ 个窗（仅对这个切点落在上限的构造输入）}
$$

<div style="overflow-x:auto">

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---|---|
| 12,000 字 | 一个总结窗 | 12,000 | `summary.go:15-17`（`summaryWindowMax`） |
| 145 字 | 五行记录加换行 | 26 + 38 + 31 + 15 + 31 + 4 | 按舞台上的行数 |
| 100,000 字 | 构造的完整会议长度 | 100,000 | 本章为舞台编的 |

</div>

### 舞台上的数

<div style="overflow-x:auto">

| 量 | 算式 | 结果 |
|---|---|---|
| 五行会议的窗数 | 145 ≤ 12,000 | 1 |
| 完整会议的窗数 | ⌈100,000 / 12,000⌉ | 9 |

</div>

### 代码里的重读

`GenerateMeetingSummary` 在纠正*之后*从存储里加载这场会议和它的行，所以读到的是存下来的文字——纠正成功是改好的，失败是识别的（`manager_summary.go:23-31`）。记录是每行一个「说话人：文字」，用全角冒号（`summary.go:111-125`）；标签来自 `SpeakerLabel`：`me` 是 Me，`s1` 是 Speaker 1 或用户改过的名字（`summary.go:96-109`）。终稿按 `summaryWindowMax = 12,000` 字一窗来读（`summary.go:15-17`）。

### 这一段没展开

答案里有什么、每段答案怎样裁断和重新分组、用哪种语言写，是第 4、5 步。

### 接下来

九个窗还要变成一个答案。第 4 步讲窗答案怎样再总结一次。

## 第 4 步 · 总结：再总结一次

> **一句话：** 每段窗答案裁到 4,000 字，再把答案总结一次，直到只剩一段；`groupSummaryUnits` 会在两段之间放两个换行，所以三段满 4,000 字的答案装不进一个 12,000 字的窗——舞台用 3,998 字的答案来演 9 → 3 → 1。

### 舞台上

- 九段窗答案出现，每段 `3,998` 字。
- 三段答案加上它们之间的两个换行是 `3 × 3,998 + 2 × 2 = 11,998 ≤ 12,000`，所以三段并成一组。计数读作 `9 → 3 → 1`。
- 满上限时不同：三段满 `4,000` 字是 `3 × 4,000 + 2 × 2 = 12,004 > 12,000`，所以满长度的会分成 `9 → 5 → 3 → 2 → 1`。

### 公式

$$
\begin{aligned}
\text{构造（3,998）：}\quad &3 \times 3{,}998 + 2 \times 2 = 11{,}998 \le 12{,}000 \;\to\; 9 \to 3 \to 1\\
\text{满上限（4,000）：}\quad &3 \times 4{,}000 + 2 \times 2 = 12{,}004 > 12{,}000 \;\to\; 9 \to 5 \to 3 \to 2 \to 1
\end{aligned}
$$

<div style="overflow-x:auto">

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---|---|
| 4,000 字 | 每段中间答案的上限 | 4,000 | `summary.go`（`GenerateSummary`） |
| 2 个换行 | `groupSummaryUnits` 放在两段之间的分隔符 | 2 | `summary.go`（`groupSummaryUnits`） |
| 3,998 字 | 让三段装进一窗的构造答案大小 | 3,998 | 本章为舞台编的 |
| 9 → 3 → 1 | 构造答案再总结到只剩一段 | 9、3、1 | `summary.go:15-17` 加分隔符 |
| 9 → 5 → 3 → 2 → 1 | 满长度答案再总结到只剩一段 | 9、5、3、2、1 | `summary.go:15-17` 加分隔符 |

</div>

### 舞台上的数

<div style="overflow-x:auto">

| 量 | 算式 | 结果 |
|---|---|---|
| 构造的一组 | 3 × 3,998 + 2 × 2 = 11,998 ≤ 12,000 | 3 |
| 构造的第二轮 | 3 段 3,998 字并成一组 | 1 |
| 满上限时的一组 | 3 × 4,000 + 2 × 2 = 12,004 > 12,000 | 每组 2 段，所以 9 → 5 → 3 → 2 → 1 |

</div>

### 代码里的递归

超过一窗的终稿分层总结：每窗的答案裁到 4,000 字，再分组总结，直到只剩一段（`summary.go:15-17`、`GenerateSummary`）。`groupSummaryUnits` 用两个换行 rune 连接各段，所以分组按连接后的字数算，不是按答案个数算。

### 接下来

留下的那一段答案是一个 JSON 对象。第 5 步讲它的字段。

## 第 5 步 · 总结：交回的答案

> **一句话：** 最终答案是一个 JSON 对象，有两个顶层键——`transcript_summary`（里面装 `title` 和 `content`）和 `todo_list`——用你的主要语言写到会议行上。

### 舞台上

- **答案 · 一个合法 JSON 对象**：空的 `{ }` 逐层填上——先是 `"transcript_summary": {`，再填它的叶子 `"title": "Thursday plan"` 和 `"content": "Priya joins; budget first…"`，最后是 `"todo_list": ["send the file Friday"]` 和收尾的 `}`。最后这个对象是合法 JSON。
- 答案有 **2 个顶层键**（`transcript_summary`、`todo_list`）和 **3 个叶子值**（`title`、`content`、一条待办）。它存到会议行上。总结用你的主要语言写。

### 公式

$$
\text{一个答案} = \{\,\text{transcript\_summary}: \{\text{title},\ \text{content}\},\ \text{todo\_list}\,\}
$$

<div style="overflow-x:auto">

| 键 | 装什么 | 从哪来 |
|---|---|---|
| transcript_summary | 一个带 `title` 和 `content` 的嵌套对象 | `summary.go:20-90` |
| todo_list | 找到的待办 | `summary.go:20-90` |

</div>

### 舞台上的数

<div style="overflow-x:auto">

| 量 | 值 |
|---|---|
| 答案的顶层键 | 2（`transcript_summary`、`todo_list`） |
| 叶子值 | 3（`title`、`content`、一条待办） |
| 写回的会议行 | 1 |

</div>

### 代码里的答案

`DefaultSummaryPrompt` 要求一个 JSON 对象，两个顶层键 `transcript_summary` 和 `todo_list`，其中 `transcript_summary` 里嵌 `title` 和 `content`；标题和编码后的总结写到会议行上（`summary.go:20-90`、`manager_summary.go:55-66`）。全部用用户的主要语言写，没设置时用终稿里占多数的语言（`manager_summary.go:84-92`、`summary.go:148-152`）。

### 接下来

总结是对终稿的一次压缩阅读。第 6 步讲对会议提问时读什么。

## 第 6 步 · 追问：挑窗

> **一句话：** 挑窗有三条规则：终稿装得下就全带上；问整场取第一窗加最后一窗；其余按问题的词在每个窗里出现的次数打分，留下前三名（同分靠前的窗胜出），再合并到 6,000 字以内；终稿比总结更算数。

### 舞台上

- **挑窗 · 三条规则**：① 装得下（≤ 3 窗、≤ 6,000 字）→ 全部 · ② 问整场 → 首尾 · ③ 其余 → 按词频，同分靠前，取前三。本步走 ③。
- **预先切好的示范**（构造例）：六个窗，每个窗就是台上的一行。它只演排名和合并；`SummaryWindows` 把原稿切成 6,000 字一块的过程（`summary.go:15-17`）这里不跑。
- **问题** `who will send the file?` 拆成两个字母以上的词：who · will · send · the · file。第一问没有更早的问答，后面的问题才带上存下的问答记录。
- 得分**一个窗一个窗出现**：w1 `0`，接着 w2 `2`、w3 `4`、w4 `1`、w5 `4`、w6 `3`。
- 然后靠前的窗**一个接一个亮起**：w3 是 `4`；w5 也是 `4`，但靠前的 w3 胜出；w6 是 `3`，前三名是 w3 · w5 · w6。
- **中文问题**还会带上它的二元组：发送文件 变成整词加 发送 · 送文 · 文件，一个窗里出现一次就得分 `1 + 1 + 1 + 1 = 4`。
- **预算**按顺序合并：w3 是 35 字，加 2 和 w5 的 26 得 63，再加 2 和 w6 的 25 得 90，即 `35 + 26 + 25 + 2 + 2 = 90`，没超过 6,000。每个 `+ 2` 就是合并时两窗之间那个空行：`strings.Join(parts, "\n\n")`，两个换行 rune。一个 rune 是一个字符，所以空格和标点也各算一个；三段窗的文字分别是 35、26、25 个字。
- **请求带着**问题、历史问答（第一问没有）、总结和 w3 · w5 · w6；终稿比总结更算数，答案「Speaker 1，周五发」从 w3 读出。
- 问整场的问题（overall、总结……）不打分，直接取第一窗加最后一窗；终稿没提答案时模型直说没提。

### 公式

$$
\begin{aligned}
\mathrm{score}(w) &= \sum_{t \in \text{terms}} \mathrm{count}(t \text{ in } \mathrm{lower}(w))\\
\text{排名} &= \text{分高在前，同分靠前的窗在前}\\
\text{上下文} &= \text{前 } \min(3,n) \text{ 个窗，合并} \le 6{,}000
\end{aligned}
$$

<div style="overflow-x:auto">

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---|---|
| 6,000 字 | 一个追问窗，也是整个上下文预算 | 6,000 | `followup.go:11-14`（`FollowUpWindowMax`） |
| 3 | 一个问题最多带的窗数 | 3 | `followup.go:12-13`（`followUpMaxWindows`） |
| terms | 两个字母以上的每个词，外加中文二元组 | who · will · send · the · file | `followup.go:178-208`（`followUpSearchTerms`） |

</div>

### 舞台上的数

<div style="overflow-x:auto">

| 窗 | 行（整个窗） | 长度 | 含哪些词 | 得分 |
|---|---|---|---|---|
| w1 | calm opening, no questions | 26 | — | 0 |
| w2 | Priya will review the budget | 28 | will、the | 2 |
| w3 | Speaker 1 will send the file Friday | 35 | will、send、the、file | 4 |
| w4 | the budget goes out today | 25 | the | 1 |
| w5 | the file: will you send it | 26 | will、send、the、file | 4 |
| w6 | send the plan to the team | 25 | send、the ×2 | 3 |
| 前三 | w3、w5、w6 | — | w3 排在 w5 前：4 = 4，靠前胜 | 4、4、3 |
| 合并顺序 | w3 35 →（+2 + 26）63 →（+2 + 25）90 | — | 35 + 26 + 25 + 2 + 2 | 90 ≤ 6,000 |

</div>

### 代码里的挑选

`RelevantFollowUpContext` 先拿到终稿，用 `SummaryWindows` 切成 6,000 字一个窗（`followup.go:85`）；三个以内且合计不超 6,000 字就整段带上（`followup.go:90-92`）。否则把问题拆成词——两个字母以上的每个词，外加中文二元组（`followup.go:178-208`）；问整场的问题（overall、entire、总结……）改取第一窗加最后一窗（`followup.go:94-97`、`210-226`）。每个窗对每个词做 `strings.Count`（小写文本里的出现次数）再相加（`followup.go:98-106`）；因为是子串计数，"the" 也会算进 "then" 里面，示范行避开了这种情况。窗按分数从高到低排序，同分靠前的窗在前（`followup.go:107-120`）；取前三名（`followup.go:121-128`）。终稿为空时返回空；问题里没有可用的词时，和问整场一样取第一窗加最后一窗（`followup.go:86-97`）。`joinFollowUpSelectedWindows` 用同样的顺序再排一次，边加边保证合并文本不超过 6,000 字（`followup.go:132-176`）。

**图外推导 · 没画（超预算那条路）：** 如果示范中间那个窗是满 6,000 字，而不是 w5 的 26 字，合并会先放 w3（35 字），接着发现 35 + 2 + 6,000 > 6,000，于是把这个 6,000 字窗的前 `6,000 − 35 − 2 = 5,963` 字接上然后停下，w6 没有位置。舞台上的示范不会超预算，所以只演装得下的那条路。

提示写明终稿是第一来源、总结和问答记录只是压缩过的语境，并要求终稿没有答案时直说（`followup.go:22-38`）；问题和答案追加存到会议的问答记录里（`manager_followup.go:38-63`）。第一问时 `ParseChatMessages` 返回空的问答记录，所以系统消息后面只跟这个问题；后面的问题才把存下的问答重放进去（`followup.go:255-266`）。本章 pin `a6e2fc6d…`，那里的 6,000 上限和合并都按字（rune）算；当前 main 改成按词（`compose.Words`，`followup.go:87-98`），所以这里的字数算式是 pin 的规则，不是当前的。

### 接下来

到这里都还在 app 里面。第 7 步把终稿拿出去：复制和导出。

## 第 7 步 · 导出：TXT 或 Markdown

> **一句话：** 复制把纯文本版放进剪贴板；导出…经文件对话框写出 .txt 或 .md——用的是同样的存稿行。

### 舞台上

- **存好的行 · 两个按钮**：`00:05 · Me · can Priya join Thursday`、`00:40 · Speaker 1 · she reviews the budget first · +3 行`，旁边是**复制**和**导出…**。
- **复制 → 剪贴板 · 纯文本**：`00:05 Me can Priya join Thursday`、`00:40 Speaker 1 she reviews the budget first`、`01:10 Speaker 1 then we send the file`——时间 · 名字 · 文字，一行一条。
- **导出… → 文件对话框写出** `Thursday plan.txt`。
- **Markdown 版**：`# Thursday plan`，然后 `**00:05** Me can Priya join Thursday`。
- 一行：标签——`me → Me`、`s1 → Speaker 1`；译文挂成 `-> `（txt）或 `> `（md）。

### 公式

$$
\begin{aligned}
\text{txt 行} &= \texttt{mm:ss}\ \text{名字}\ \text{文字}\\
\text{md 行} &= \texttt{**mm:ss**}\ \text{名字}\ \text{文字}
\end{aligned}
$$

<div style="overflow-x:auto">

| 符号 | 是什么 | 大小 | 从哪来 |
|---|---|---|---|
| `mm:ss` | 行的开始时间，取整到秒；过 1 小时带小时 | 00:05 | `export.go:62-75`（`formatExportTime`） |
| 名字 | 存下的说话人变成的标签 | Me、Speaker 1 | `summary.go:96-109`（`SpeakerLabel`） |
| `-> ` / `> ` | 译文挂的位置 | 每行 | `export.go:44-52`、`33-42` |

</div>

### 两个按钮，在代码里

复制用存好的行生成纯文本导出，写进剪贴板（`meetings_detail_controller.go:246-254`、`export.go:17-31`）。导出…把同样的行生成 `.txt`，或生成 Markdown 版 `.md`，文件名按会议标题起、把 `/` 和 `:` 换掉，写到文件对话框选的位置（`meetings_detail_controller.go:256-289`、`export.go:33-42`）。两种格式都跳过空行（`export.go:17-52`）。导出读的和总结读的是同一批存好的行——纠正成功就是改好的文字——每行的标签来自存下的说话人（`summary.go:96-109`）。

### 接下来

四个活，一条存好的会议记录。第 8 步把它们排开：各自读什么、写什么。

## 第 8 步 · 一行会议记录，四个活

> **一句话：** 纠正、总结、追问、导出都读同一行会议记录；功能链走完了——这些结论哪些有测试或评测证据？

### 舞台上

- 四行逐个出现：
  - **纠正**——读：存稿 + 你的词典；写：只改文字——时间、说话人、顺序不动。
  - **总结**——读：存好的终稿，无论纠正成没成功；写：标题 + 总结 + 待办。
  - **追问**——读：挑出的窗 + 总结 + 历史问答；写：把答案追加进问答记录。
  - **导出**——读：存好的行；写：剪贴板或文件。
- 收尾问题：功能链走完了——哪些结论有测试或评测证据？

### 代码里的地图

本章每个活都从同一个地方出发：`Store.Meeting`，存下的那条记录和它的行（`correct.go:60-66`、`manager_summary.go:23-31`、`manager_followup.go:16-24`、`meetings_detail_controller.go:246-289`）。纠正把行的文字写回去（`correct.go:99-105`），总结写标题和总结两列（`manager_summary.go:55-66`），追问追加问答记录列（`manager_followup.go:52-63`），导出什么也不写——只读。四个活里三个要叫语言模型；导出是唯一一个模型不在也能跑的。

### 接下来

第 16 章给整本书装上放大镜：哪些结论有代码测试、样本评测或真机检查，哪些还没验证。
