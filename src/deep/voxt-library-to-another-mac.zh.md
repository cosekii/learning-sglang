## 第 1 步 · 两台 Mac，一份资料库

> **一句话：** 你教给 Voxt 的一切——设置、历史、会议、词典、片段，以及装在里面的卡片和会话——都放在这台 Mac 的一个数据库里；设置 → 存储 → 换到另一台 Mac 有搬走它的两行。

### 舞台上

- 第 19 章留下的问题：卡片和会话都在这台 Mac 上 —— 换一台 Mac：什么跟着走，什么留下？
- **这台 Mac · A**：你的资料库在这里。一个数据库 `voxtnew.db` 装着五样：设置 · 历史 · 会议 · 词典 · 片段。
- 卡片和会话也装在里面（第 19 章）：卡片从历史里重建，会话是同一个数据库里的一个文档。
- **新 Mac · B**：还没有你的东西（虚线，等着）。
- **设置 → 存储 → 换到另一台 Mac**：导出资料库 · 五样装进一个文件 —— 录音、模型、API key 留下；导入资料库 · 用文件里的替换这台 Mac 的，然后重启。
- 本章地图：装进一个文件（2）· 留下的与为什么（3）· 先放好再检查（4）· 重启时的交换（5）· 新 Mac 和整本书（6）。

### 代码里

存储设置页有「换到另一台 Mac」一节，就是这两行、这两句话（`Voxt/settings_storage.go:59-69`）；这个功能在 2.1.4 到来，编号 #4651（`Voxt/CHANGELOG.md:109`，英文 `:50`）。资料库是数据文件夹里的 SQLite 数据库 `voxtnew.db`——默认在 `~/Library/Application Support/VoxtNew/`（<code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>sqlitestore.<wbr>go:<wbr>46</code>，`Voxt/docs/settings.md:15`）。数据库把设置、历史、会议和词典存成表，把片段和会话存成文档——所以第 19 章的卡片和会话也在这一个文件里：卡片从历史重建（`Voxt/session_restore.go:3-6`），会话是数据库的 sessions 文档（`Voxt/session_keep.go:3-8`）。舞台上的数字：无——这一步只命名各个部分。

### 接下来

两行设置有了。第 2 步按下导出…：五样东西怎样在 Voxt 照常工作时装进一个文件。

## 第 2 步 · 导出：五样，一个文件

> **一句话：** 导出… 用 macOS 自带的 sqlite3 在 Voxt 照常工作时给数据库拍一份一致的快照，把里面的路径改写成替身根目录，检查快照，再逐字节核对地复制出来。

### 舞台上

- **Mac A · 设置 → 换到另一台 Mac → 导出…**：保存面板建议一个带今天日期的名字：`Voxt-2026-11-28.voxtlibrary`。
- **1 · 一份一致的快照**：macOS 自带的 sqlite3 `.backup` 在 Voxt 照常工作时复制数据库 —— 你可以继续听写 · 最多 5 分钟。
- **2 · 路径改写**：数据库记得它的文件放在哪里；A 的文件夹变成替身 `/voxt-exported-library`，这样文件落在哪里都能用。
- **3 · 先检查，再复制**：快照被打开通读（完整性无误）；复制到你选的位置逐字节核对（SHA-256）；提示「资料库已导出到 Voxt-2026-11-28.voxtlibrary」。
- **这个文件**：一个 `.voxtlibrary`，数据库在第一次快照时就整份到了 —— 设置 · 历史 · 会议 · 词典 · 片段，还有装在里面跟着走的卡片和会话，从那时起都在；后面的步骤只改变同一个文件的状态：快照 → 路径改写 → 已验证导出。

### 代码里

`exportLibrary` 用日期拼出建议文件名——`Voxt-` + `2006-01-02` + `.voxtlibrary`——并以 5 分钟超时运行导出（`Voxt/settings_storage_library.go:28-32`）；成功提示文件的基本名，失败提示「无法导出」（`settings_storage_library.go:35-41`）。`ExportLibrary` 先用 macOS 的 `/usr/bin/sqlite3` 执行 `.backup` 得到临时快照——app 继续写入时也是一致的一份，这正是用它而不用 `VACUUM INTO` 的原因（`Voxt/internal/datadir/library.go:33-35`，`38-46`）。然后 `RewritePaths` 把数据文件夹的路径在每个文本列里替换成替身 `/voxt-exported-library`，普通文本和 JSON 字符串里的都换（`library.go:28-30`，`49`；<code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>maintenance.<wbr>go:<wbr>78-104</code>）。`CheckFile` 打开快照，跑 SQLite 的完整性检查并确认第一个迁移的表（`library.go:52`；`maintenance.go:41-74`）。最后 `copyVerified` 把快照复制到所选位置，并按原文件的 SHA-256 核对副本（`library.go:55`；`Voxt/internal/datadir/datadir.go:182-186`）。舞台上的数字：5 分钟预算，来自 `numbers.ts`（`VOXT_LIBRARY_EXPORT_TIMEOUT_MIN`）；文件名里的日期是本章的例子。

### 接下来

文件装的是数据库，别的都没有。第 3 步画出分界：什么留在这台 Mac，为什么。

## 第 3 步 · 留在这台 Mac 的

> **一句话：** 文件就是一个数据库——录音是它旁边的音频文件，模型住在单独的文件夹，API key 在钥匙串里，所以三样都留在各自的 Mac 上。

### 舞台上

- **装进文件**（蓝色）：`voxtnew.db` —— 设置 · 历史 · 会议 · 词典 · 片段，卡片和会话也在里面（第 19 章），导出为一个 `.voxtlibrary`。
- **留在这台 Mac**（虚线），一次一个框：
  - **录音**：数据库旁边的音频文件 · 两个保留时钟（第 9 章）。
  - **模型**：单独的模型文件夹 · 每台 Mac 自己下载（第 11 章）。
  - **API key**：在钥匙串里，不在数据库里（第 5 章）· 每台 Mac 开自己的账户。
- **为什么这样分界**：文件是一个数据库；录音和模型是文件，key 在钥匙串里。

### 代码里

导出写的是数据库，只有数据库（`Voxt/internal/datadir/library.go:38-56`），功能说明直接写出这条分界：「录音、模型和 API key 不随文件走」（`Voxt/CHANGELOG.md:109`；代码注释同样，`library.go:6-7`）。录音是文件：历史的音频默认在数据文件夹的 `audio/`（`Voxt/docs/settings.md:134`），在第 9 章的两个保留时钟上。模型根本不在数据文件夹里：它们住在全家共用的模型文件夹，在设置 → 存储里是单独的一节（`Voxt/settings_storage_erase.go:12-16`，第 11 章）。API key 在钥匙串里（第 5 章），复制的数据库不带任何秘密。提到录音路径的历史记录会跟过来——路径被改写成新 Mac 的文件夹——但音频文件本身不来；录音没到齐时历史记录显示什么，本章 pin 的来源没有覆盖，所以舞台上不画。舞台上的数字：无——这一步是一条分界和它的三个框。

### 接下来

文件到了 Mac B。第 4 步放好导入：复制进数据文件夹，三道检查，一个标记，然后重启。

## 第 4 步 · 导入：先放好，再检查

> **一句话：** 导入… 先询问，把文件复制进数据文件夹并命名为 `import.voxtlibrary`，做三道检查，写上标记 `import.json`，然后重启——检查不过就删掉放好的副本，什么都不变。

### 舞台上

- **Mac B · 导入… →「导入资料库？」**：文件里的资料库替换这台 Mac 的，然后 Voxt 重启。这台 Mac 的资料库留作 `voxtnew.db.before-import`。按钮：取消 · 选择文件…。
- **1 · 放好，再检查**：文件被复制进 B 的数据文件夹，名为 `import.voxtlibrary`，复制逐字节核对；接着三道检查逐相落在同一个文件上 —— 能打开、通读无误（完整性）· 是 Voxt 资料库（最初的表）· 这个 Voxt 读得了的版本（数据库的结构版本，schema）：1–13。
- **2 · 写上标记，然后重启**：`import.json` 请下一次启动换入资料库 → Voxt 重启。检查不过就删掉放好的副本 —— 什么都不变。

### 代码里

导入… 先弹出确认：「导入资料库？Voxt 会重启，用文件里的设置、历史、会议、词典和片段替换这台 Mac 的。原来的资料库留在数据文件夹里，文件名是 %s。」——填入的名字是 `voxtnew.db.before-import`（`Voxt/settings_storage.go:129-141`，`Voxt/settings_storage_view_state.go:88`），只有「选择文件…」才打开选文件面板，只接受 `.voxtlibrary`（`Voxt/settings_storage_library.go:16-24`）。`StageImport` 把选中的文件复制进数据文件夹，名为 `import.voxtlibrary`，用和导出一样的 SHA-256 核对复制（`Voxt/internal/datadir/library.go:62-65`）。检查是 `CheckFile`——SQLite 的 `PRAGMA integrity_check` 加上第一个迁移的表 `documents`、`history`、`dictionary_terms`——以及结构版本在 1 到这个版本的迁移数之间，这个版本是 13（<code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>maintenance.<wbr>go:<wbr>41-74</code>，`sqlitestore.go:113`，迁移 `001`–`013`；版本错误在 `library.go:68-69`）。只有全部通过的文件才会得到标记 `import.json`（`library.go:22-24`，`72`）；任何失败都删掉放好的副本（`library.go:74-76`）并提示「无法导入」（`settings_storage_library.go:53`）。然后 Voxt 重启——交换本身发生在下一次启动（`settings_storage_library.go:56`）。舞台上的数字：版本范围 1–13，来自 `numbers.ts`（`VOXT_LIBRARY_SCHEMA_MAX`）。

### 接下来

标记写下，Voxt 重启。第 5 步看交换：数据库关闭时发生了什么。

## 第 5 步 · 重启时的交换

> **一句话：** 下一次启动时，在数据库打开之前，放好文件里的路径被改写成这台 Mac 的文件夹，再检查一遍，然后两次改名把它换进来——被替换的资料库留在旁边，任何失败都保住现在的。

### 舞台上

- **Mac B · 启动前的数据文件夹**：`voxtnew.db`（B 的资料库）· `import.voxtlibrary`（A 的，放好了）· `import.json`（标记）。
- **1 · 再改路径**：替身 `/voxt-exported-library` 变成 B 自己的文件夹 —— 文件现在指向 B 的文件。
- **2 · 再查一遍**：和导入时一样的三道检查。
- **3 · 两次改名**：`voxtnew.db` → `voxtnew.db.before-import`；`import.voxtlibrary` → `voxtnew.db`。B 原来的资料库留在数据文件夹里。
- **任何失败都保住现在的资料库** · Voxt 打开的是 A 的资料库；B 原来的留在旁边。

### 代码里

`Resolve` 在每次启动时运行：`import.json` 存在就先调 `finishImport`，再打开数据文件夹（`Voxt/internal/datadir/datadir.go:114-115`）。`finishImport` 删掉标记，把放好文件里的路径从替身 `/voxt-exported-library` 改写成这台 Mac 的数据文件夹，再跑一遍 `CheckFile`（`Voxt/internal/datadir/library.go:85-95`）。然后交换：现在的 `voxtnew.db` 改名为 `voxtnew.db.before-import`——连同预写日志——放好的 `import.voxtlibrary` 改名为 `voxtnew.db`（`library.go:99-108`，改名助手在 `115-123`）。每次改名都有回滚：失败就把现在的数据库放回去并保住它（`library.go:101-108`），整步的约定是「任何失败都保住现在的数据库」（`library.go:82-83`）。被替换的资料库是故意留下的：`BeforeImport` 就是 `voxtnew.db.before-import`（`library.go:26-27`）。舞台上的数字：无——机制是两次改名和它们的顺序。

### 接下来

交换完成，Mac B 打开的是 A 的资料库。第 6 步落到那里：什么跟过来了，什么各机自备——这本书也走到了哪里。

## 第 6 步 · 新 Mac，和整本书

> **一句话：** Mac B 打开的是 A 的设置、历史、会议、词典和片段——卡片和会话也在；B 自己贴 API key、自己下载模型，录音留在 A 上，两台 Mac 都没有东西丢失。

### 舞台上

- **Mac B 打开的是 A 的资料库**：设置 · 历史 · 会议 · 词典 · 片段 · 卡片和会话也在（第 19 章）；录音留在 A 上（第 9 章）。
- **B 自己要做的**：把 API key 贴进 B 的钥匙串（第 5 章）· 下载 B 的模型（第 11 章）。
- **没有东西丢失**：A 的资料库没动过 · B 原来的留作 `voxtnew.db.before-import`。
- **整本书**：1–6 一次听写 · 7–11 桌面上的文字 · 12–16 会议与证据 · 17–22 口述之外 —— 改写、片段、卡片、这几次搬家。
- 收尾：第 1 章跟着一句话从快捷键走到文字；再搬一次，把上一版 Voxt 的数据搬过来（第 21 章）。

### 代码里

交换之后，打开的数据库就是 A 的（`Voxt/internal/datadir/library.go:99-108`），所以里面的一切——设置、历史、会议、词典、片段，以及装着卡片的 sessions 文档——都直接在那里。不在里面的，每样需要一件事：API key 重新贴进 B 的钥匙串（第 5 章；key 从不离开任何一台 Mac 的钥匙串，`Voxt/CHANGELOG.md:109`），模型照常下载进 B 的模型文件夹（第 11 章）。A 自己的资料库导出动都没动过——快照是复制出来的——B 被替换的资料库留在数据文件夹里，名为 `voxtnew.db.before-import`（`library.go:26-27`）。整次搬运在 app 二进制里有冒烟测试：`Voxt/scripts/library-e2e.sh` 让 Mac A 导出、Mac B 导入并重启，然后核对 B 的资料库就是 A 的——这是第 16 章的放大镜算上的代码测试之一。舞台上的数字：无——这一步是分界的账单，一行一条。

### 接下来

资料库到了 Mac B。下一章再搬一次：把上一版 Voxt 自己的词典、历史和模型搬过来（第 21 章）。
