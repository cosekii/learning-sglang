## 第 1 步 · 一份词表，一条命令

> **一句话：** `Voxt dictionary import` 读一个词表文件，请正在运行的 app 合并进去，用的就是词典页「导入…」那套合并。

### 台上是什么

- 一个 `terms.csv` 里放着用户攒下的名字和术语：`Ascend NPU`、`PostgreSQL`、`Sam`。这是第 8 章就用过的构造例子。
- 命令是 `Voxt dictionary import terms.csv`。可执行文件就是 app 本身，所以 Voxt 必须已经开着（`docs/dictionary-import.md:7-12`）。
- 命令自己读文件，把文件名和字节送给运行中的 app（`dictionary_cli.go:30-37,82`）。
- app 合并这些词，刷新词典页，弹出和「导入…」一样的提示；下一次听写就读到新词（`dictionary_socket.go:64-83`；`dictionary_import.go:36-79`；`docs/dictionary-import.md:24-26`）。

### 源码里

`docs/dictionary-import.md:7-12` 说可执行文件就是 app，`Voxt` 必须先运行。`dictionary_cli.go:23-37` 定义用法、自己打开文件，并把读取上限卡在 `dictapi.MaxBytes+1`；`:82` 用 `dictapi.Import` 送出去。`dictionary_socket.go:64-83` 记下三个数，真跑完后刷新词典页，并弹出和页面导入一样的提示。文件名、三个词和终端文字都是构造的。

### 下一步

命令接受三种文件，第 2 步看一条记录怎样读成同样的字段。

## 第 2 步 · 文件的三种样子

> **一句话：** 扩展名决定怎么读：`.json` 是 Voxt 1.x 导出，`.txt` 是文本列表，其他都按 CSV。

### 台上是什么

- `Ascend NPU` 这条记录（别名 `AscendVC`、备注 `a friend`）有三种写法：CSV 行 `Ascend NPU, AscendVC, a friend`；文本行 `Ascend NPU = AscendVC`；以及真正的 Voxt 1.x 导出 `{"version":3,"entries":[{"term":"Ascend NPU","replacementTerms":["AscendVC"]}]}`。
- 读取把每一种都变成同样的词条和别名 `Ascend NPU` / `AscendVC`。CSV 还带备注 `a friend`；文本和这个 JSON 导出不带备注。
- 这是 `terms.csv` 里的一条记录，文件里还有别的行，第 3 步合并整个文件。

### 源码里

`dictionary_import.go:92-101` 把 `.json` 交给 `parseLegacyExport`，其余交给 `dict.Import` 和 `dict.FormatOf(name)`。`legacy_import.go:140-145` 把这个导出定义成 `version` 加一个 `entries` 数组，数组里的 `term` 和 `replacementTerms` 变成词条和别名；`:156-157` 对没有 `entries` 的对象报 `dict.ErrFormat: no entries`。`dict.go:117-124` 把 `.txt` 认作文本，其余认作 CSV。`dict.go:165-188` 读文本：` = ` 分开别名，没有 ` = ` 时制表符也行，`#` 和 `//` 行是注释。`dict.go:232-252` 映射中英文表头名（`词条`、`别名`、`备注`、`启用`），第一行没有 `term` 列时退回固定列序。`dict.go:78-90` 按逗号或分号切分别名（全角的 `，`、`；` 也算）。词为空或不可用的整行跳过并计数（`dict.go:165-175`）。示例行是构造的。

### 下一步

读取把每条记录变成字段。第 3 步合并整个文件，里面还有 `PostgreSQL`、`Sam` 和一条空行。

## 第 3 步 · 合并改了什么

> **一句话：** 没有的词新增；已有的词补上缺的别名，备注只在原来没有时填；不删也不关掉任何词条。

### 台上是什么

- `Ascend NPU` 本来就有别名 `Ascend` 和备注「the team's accelerator」。文件带来别名 `AscendVC`；旧备注保留，文件里的备注不用，因为原来已经有备注。
- `PostgreSQL` 是新的，带着别名 `postgres` 进来。
- `Sam` 本来就有，所以不变。
- 一条空行没有词，跳过并计数。
- 三个数是 `新增 1 · 更新 1 · 跳过 1`，和弹出提示里的数一样（`docs/dictionary-import.md:24-26`）。

### 源码里

`dict.go:267-306` 是 `Merge`。它用 `strings.ToLower(strings.TrimSpace(...))` 比对拼写；找不到就把导入的词加进去；找到就追加导入的别名并清洗，只有原备注为空时才填文件里的备注。它从不删、也不关。`dict.go:165-175` 对过不了 `Check` 的行加 `skipped`。`dictionary_import.go:106-125` 在 `dryRun` 下只数不存，否则 `mergeImported` 给改过的词换新 id 和时间再保存。示例词条和三个数沿用第 8 章的构造导入例子。

### 下一步

列表合并完了。第 4 步看它走的是哪条路。

## 第 4 步 · 怎么送到 Voxt

> **一句话：** 命令自己读文件，通过一个权限 0600 的本机 socket 送过去；app 用词典页同一段代码合并，只回答三个数。

### 台上是什么

- 命令自己打开文件，所以 app 不需要访问用户的文件夹（`docs/dictionary-import.md:53-55`；`dictionary_cli.go:33-37`）。
- socket 是同一台 Mac 上两个程序之间的私有管道：`~/Library/Application Support/VoxtNew` 里的 `dictionary.sock`，权限 0600，没有网络端口（`dictapi.go:20-21`；`historyapi/server.go:98-111`）。
- app 在这条 socket 的 goroutine 上用 `importData` 合并，也就是词典页导入用的同一个函数（`dictionary_socket.go:48-61`；`dictionary_import.go:106-126`）。
- 上限：超过 8 MB 的文件两边都拒绝（`dictapi.go:26-28,131-134`），一次导入超过一万个可用词条就按格式错误处理（`dict.go:26-28,189-191,223-224`），同一时间只回答一个连接（`dictapi.go:62-89`）。词超过 80 个字会像空行一样跳过并计数；别名先去掉空白、重复和与词条相同的项，清理后最多保留 10 个（`dict.go:41-58,64-75,165-175`）。这条按词上限只画在桌面；手机版省掉这一行，手机读者在这里读它。
- 日志只留计数，失败时只有一句「failed」：从不写文件名、词条或错误（`dictionary_socket.go:64-83`）。

### 源码里

`dictapi.Import` 连上 Unix socket，先写一行 JSON（`op`、文件名 `name`、字节数 `bytes`、`dry_run`），再写文件字节（`dictapi.go:131-159`）。`Server.handle` 读这一行，拒绝坏 op 和超过 `MaxBytes` 的文件，读正文，调用 app 的导入函数，再写回一行 JSON（`:91-128`）。`historyapi.Listen` 把 socket 设成 0600（`server.go:98-111`）。`importForCommand` 给合并 30 秒，并在主线程记日志、刷新页面（`dictionary_socket.go:52-61`）。命令最多等 2 分钟拿回答（`dictapi.go:30-35,144`）。8 MB 和一万个词条是代码的上限，计的是可用词条，不是原始行数，也不是别名：一个词带几个别名都只算一个（`dict.go:165-175,189-191`）；文件名是构造的。

### 这一节不展开

socket 文件怎么创建和删除、坏 CSV 怎么处理、app 日志存在哪里、传输出错、重名文件、合并途中崩溃，都不在这一步。第 2 步讲读取器，第 3 步讲跳过的行。

### 下一步

回答就是几个计数，失败时还有一个退出码。第 5 步来读它们。

## 第 5 步 · 先数一数，再真跑

> **一句话：** `--dry-run` 只数不存，`--json` 打出一个对象，退出码说明发生了什么。

### 台上是什么

- `--dry-run` 打印 `Would import: 1 new, 1 updated, 1 rows skipped.`，什么也不保存（`dictionary_cli.go:48-51,99-105`；`dictionary_import.go:106-125`）。
- `--json` 打出一个对象：`{"added":1,"updated":1,"skipped":1}`；只有加 `--dry-run` 才多 `dry_run`（`dictionary_cli.go:92-98`；`dictapi.go:46-52`）。
- 退出码：0 完成、2 参数不对、3 Voxt 没开、4 导入停下或结果写不出去、5 文件不存在或读不到（`docs/dictionary-import.md:30-38`；`history_cli.go:25-28`；`transcribe_cli.go:28`）。
- 参数放在 `FILE` 前后都行，因为命令会继续解析剩下的参数（`dictionary_cli.go:53-63`）。

### 源码里

`dictionary_cli.go:39-63` 解析 `--dry-run`、`--json` 和正好一个 `FILE`，调用不对就打用法并返回 2。`:65-80` 把读不到的文件映射成 5。`:82-96` 把 `dictapi.ErrUnavailable` 映射成 3，其他导入错误映射成 4，JSON 写失败也返回 4（`:92-96`）。`dictionary_import.go:106-125` 在 `dryRun` 下只对只读列表计数，所以不保存。`dictapi.Result` 带 `added`、`updated`、`skipped`、`dry_run`（`dictapi.go:38-52`）。终端文字和计数是构造的；退出码和上限是代码的。

### 下一步

词已经进了词典，命令只回计数或退出码。第 39 章第 1 步换到一台新 Mac：第一次启动缺什么，欢迎页又怎样说明每样东西去哪里。
