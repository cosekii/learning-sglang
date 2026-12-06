## 第 1 步 · 两个 app，两个家

> **一句话：** Voxt 2 和 Voxt 1.x 是两个不同的 app，所以换掉 app 后旧数据留在它自己的容器里，Voxt 2 从不写它。

### 舞台上

- **「应用程序」里**有两个程序，`Voxt 1.x · com.voxt.Voxt` 和 `Voxt 2 · dev.hehehai.voxtnew`，由同一个团队签名。
- **Voxt 1.x · 它自己的容器**：`…/Containers/com.voxt.Voxt`，里面有 `voxt.sqlite`、词典和历史，录音在旁边。显示「替换」之后，它被标成「原样不动」。
- **Voxt 2 · 它自己的数据文件夹**：导入之前是空的。旧容器对别的 app 关着，但同签名的版本能直接读，别的版本要点一次。
- **「替换」做了什么**：只换 `.app` —— 旧数据不搬、不复制、不写。
- 收尾问题：Voxt 2 是直接读，还是选一次？

### 代码里

Voxt 2 的程序编号是 `dev.hehehai.voxtnew`，Voxt 1.x 的是 `com.voxt.Voxt`，两者都由团队 RY2TQTYSKQ 签名（`Voxt/docs/voxt-migration.md`）。导入只读上一个 app：它的文件开头就写「旧 app 的数据什么都不改」（`Voxt/legacy_import.go:1-11`），`legacyLibrary` 不用任何权限就找到 `~/Library/Containers/com.voxt.Voxt`（`Voxt/legacy_import.go:44-55`）。`legacyDatabase` 在容器的 `Application Support/Voxt`、`Voxt` 或 `Data/Library` 下找 `voxt.sqlite`（`Voxt/legacy_import.go:58-71`）。在 Finder 里替换 app 只换 `.app`；以旧程序编号命名的容器还留在 macOS 放它的地方（`Voxt/docs/voxt-migration.md`）。舞台上的数字：无——这一步命名两个 app 和它们的两个家。

### 接下来

旧数据在 macOS 不对别的 app 打开的容器里。第 2 步展示导入什么时候直接读它、什么时候要选一次文件夹，两种都只读。

## 第 2 步 · 能直接读就直接读，否则选一次

> **一句话：** 同签名的版本直接打开旧数据库，不用问；别的版本会拿到一次文件夹选择，那就是 macOS 要的同意。两种都只读打开数据库，连同它的 `-wal` 和 `-shm`，旧 app 里什么都不变。

### 舞台上

- **设置引导 · 那张卡片**：「上一版 Voxt 在这台 Mac 上」，按钮是「从 Voxt 1.x 导入」。
- **主路径 · 同签名**：`legacyReadable` 打开 `voxt.sqlite` 读一个字节，读得到，所以导入直接只读打开，不弹面板。
- **别的签名 / EPERM**：`legacyReadable` 读不到；macOS 打开一个文件夹面板，已经停在容器的 `Data/Library`，这一次选择就是同意。
- **两种结果相同 · 只读**：`voxt.sqlite` 连同 `-wal`、`-shm` 一起读，旧 app 里什么都不变。
- 收尾问题：什么搬过来，用什么名字？

### 代码里

设置引导显示那张卡片，带一个运行导入的按钮（`Voxt/onboarding_steps.go:42-57`）。`legacyReadable` 打开旧数据库读一个字节，用来判断这个版本能不能不用提示就读容器；同团队的版本能，临时签名的版本会拿到 `EPERM`，导入随后用打开的面板再问，面板预先停在容器的 `Data/Library`（`Voxt/legacy_import.go:77-89`）。导入在自己的文件开头解释了这件事：macOS 不让别的 app 进容器，直到用户选文件夹，导入在那里只读数据库，连同它的 `-wal` 和 `-shm`（`Voxt/legacy_import.go:1-11`）。整个导入用 10 分钟预算，给大的模型文件算哈希（`Voxt/legacy_import.go:294-295`）。舞台上的数字：无——这一步是同意和读的方式。

### 接下来

旧数据库打开来读了。第 3 步看它读出什么：词典、历史和会议。

## 第 3 步 · 不会重复的名字

> **一句话：** 词典词条把原来的替换词当作别名、按词条文字合并；历史和会议的记录用 `legacy-` 加旧编号。再导一次时，词典合并或新增词条、历史替换、已经存在的会议不动。

### 舞台上

- **词典**一次读三个架子。每个词条把替换词当作别名，最多 10 个；超过 80 个字符或空白的词条不要；active 的词条搬过来是启用的。
- **历史**：`normal` 变成 Transcribe，`translation` 变成 Translate，`rewrite` 变成 Rewrite；每条记录的编号是 `legacy-<旧编号>`；空白文字跳过。
- **会议**：会话用同样的 `legacy-` 编号；会议录音只在归档文件还在时复制，文件导入的转写留在上一版 Voxt。
- **第二次导入**：词典按词条文字合并（已有的词条补上缺的别名，新拼写就新增）；历史记录因 `legacy-` 编号稳定而替换；同 `legacy-` 编号的会议已经在了，就不动它、保留原来的内容。
- 收尾问题：这三个架子之外呢？

### 代码里

`readLegacyTerms` 读每个词条的文字、替换词和状态，再跑词典自己的 `Clean` 和 `Check`：最多 10 个别名、词条最多 80 个字符，空白或太长的词条计为跳过（`Voxt/legacy_import.go:96-145`；`Voxt/internal/dict/dict.go:26-55`）。`readLegacyHistory` 把旧类型映射成 `KindTranscribe`、`KindTranslate` 和 `KindRewrite`，编号设成 `legacy-` 加旧编号，跳过空白文字，录音留在上一版 Voxt（`Voxt/legacy_import.go:174-220`）。`mergeLegacyMeetings` 给会议同样的稳定编号，会议录音只在归档文件还在时复制，文件导入的转写留下（`Voxt/legacy_import_meetings.go`；`Voxt/docs/voxt-migration.md`）。再导一次时三个架子各按自己的规则：`dict.Merge` 按词条文字配对，已有的词条补上缺的别名，新拼写就新增（`Voxt/internal/dict/dict.go:267-306`）；历史记录因 `legacy-` 编号稳定而替换（`Voxt/legacy_import.go:174-177`、`351-357`）；`mergeLegacyMeetings` 按 `legacy-` 编号找到会议就返回，保留不动（`Voxt/legacy_import_meetings.go:76`、`110-111`）。舞台上的数字：10 个别名和 80 个字符是词典真实的限制，来自 `numbers.ts`。

### 接下来

词条、历史和会议都进来了。第 4 步看模型，它们是文件，不是行。

## 第 4 步 · 一个链接，或者跨卷复制

> **一句话：** 一个语音模型的每个文件都对上目录里固定的大小、大文件还对 SHA-256 时，它的文件被硬链接进 Voxt 2 的模型库（跨卷时复制），不用下载；对不上就重新下载。

### 舞台上

- **旧的模型文件夹**：`model-storage/mlx-audio/<owner>_<name>`，一个模型几个文件。
- **逐个文件核对**：大小等于固定的大小；大文件还对 SHA-256。
- **这个链接**：全对上——文件被硬链接进 Voxt 2 的模型库：同卷时一个数据块两个名字（旧文件夹和新模型库），不下载，也不占第二份。`os.Link` 失败时（比如跨卷），`copyFile` 改为复制：还是不下载，但要多一个数据块。
- **对不上的文件**：大小或大文件的 SHA-256 有一点不同，模型就不动它，重新下载；旧文件夹不变。
- 收尾问题：钥匙、权限和回头路呢？

### 代码里

`reuseLegacyModels` 在上一版 Voxt 的 `model-storage`（或它设置里选的文件夹）下找每个目录模型，每个固定文件核对大小，大文件还对 SHA-256，然后把文件硬链接进 Voxt 2 的 `$HUB/models--<owner>--<name>/snapshots/<commit>`（`Voxt/legacy_models.go:59-60`、`70-116`）。同卷时 `linkModelFiles` 做一个数据块两个名字，不用下载，也不占两份空间；`os.Link` 失败时（比如跨卷），它改为调用 `copyFile`，还是不下载，但要多写一个同样大小的数据块（`Voxt/legacy_models.go:182-197`）。文件对不上的模型跳过，重新下载（`Voxt/legacy_models.go:1-6`、`70-116`）。导入的 10 分钟预算就是因为给大的模型文件算哈希要些时间（`Voxt/legacy_import.go:294-295`）。舞台上的数字：除了大小和 SHA-256 的核对规则没有别的；这是一个链接，不是一个字节数。

### 接下来

模型的文件搬过来了，没重新下载。第 5 步讲留在后面的——钥匙和权限——以及另外两种搬数据的方式。

## 第 5 步 · 钥匙、权限和回头路

> **一句话：** API key 留在 Voxt 1.x 的钥匙串，每个服务提示补全；macOS 按 app 记权限，所以麦克风和辅助功能要重新允许；旧数据只被读过，所以重装就能让 Voxt 1.x 原样回来；另一台 Mac 上导入的是词典 JSON，但别导进 Voxt 2.0.0。

### 舞台上

- **API key**：留在 Voxt 1.x 的钥匙串；每个需要 key 的服务提示补全，语言模型地址搬过来时带着要核对的修正。
- **权限**：macOS 按 app 记录，所以麦克风和辅助功能要重新允许。
- **回头路**：旧数据只被读过，所以重装 1.16.3 就原样打开 Voxt 1.x。
- **另一台 Mac · 词典文件**：Voxt 1.x 的词典 → 导出是 `Voxt-Dictionary.json`（版本 3），Voxt 2 能导入。
- **一个文件的坑**：Voxt 2.0.0 把它当纯文本读，会加进大括号这样的行；别在那个版本里导入。
- 结果卡列出导入的、跳过的和留下的待办。

### 代码里

导入的报告有三张列表——已导入、跳过和待办——钥匙留在原地：每个需要 key、或旧钥匙串里原来有 key 的语言模型服务，如果 key 还没保存，就进待办；一个可能不再照旧工作的模型地址会被列出来核对（`Voxt/legacy_import.go:408-446`）。macOS 按 app 记权限，所以更新后麦克风和辅助功能要重新允许（`Voxt/docs/voxt-migration.md`；`Voxt/CHANGELOG.md` 的「Apple 芯片上的 Voxt 1.x 自己更新到 Voxt 2」）。旧数据库是只读打开的，所以重装上一版就把 app 连同它的数据原样带回来（`Voxt/docs/voxt-migration.md`）。在另一台 Mac 上，上一版 Voxt 的词典 → 导出是 `Voxt-Dictionary.json` 版本 3，由 `parseLegacyExport` 读成词条和别名（`Voxt/legacy_import.go:148-171`）；迁移指南提醒，Voxt 2.0.0 把那个文件当纯文本，把每一行加成词条，所以不能在那个版本里导入（`Voxt/docs/voxt-migration.md`）。舞台上的数字：版本 3 和 1.16.3 的名字是真的，来自 `numbers.ts`。

### 接下来

围着这一句话保留的一切现在都能搬进来了。第 6 步退后一步，把整本书画出来。

## 第 6 步 · 整本书

> **一句话：** 这本书跟着一句话和围着它保留的一切；资料库和上一版 Voxt 的数据都能搬，最后再问这些话一共攒下了什么。

### 舞台上

- **四个部分**：1–6 一次听写 · 7–11 桌面上的文字：交付、词典、历史、文件、模型 · 12–16 会议与证据 · 17–22 口述之外：改写、片段、卡片、几次搬家、下一章的数。
- 收尾：第 1 章跟着一句话从快捷键走到文字；下一个问题问这些话一共攒下了什么（第 22 章）。

### 代码里

四个部分是 roster 里的 `voxtParts` 和 `voxtChapters`（`src/voxt/chapters.ts`）；这一步没有运行 app。本章的事实来自 `Voxt/docs/voxt-migration.md` 和导入自己的代码（`Voxt/legacy_import.go`、`legacy_models.go`、`legacy_import_meetings.go`）。舞台上的数字：无——这一步是地图。

### 接下来

下一章回答这个收尾问题：它数一数首页「回顾」留下的完成结果，一天一个方格，以及谁来清掉它们。
