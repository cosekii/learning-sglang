## 第 1 步 · 评测要哪三样

> **一句话：** 一份评测条目是三样，历史里都有对应的格子：录音、识别原文、交付文字；成功的条目要打开保存录音才填上录音，失败或取消的条目在开关之前也可能留一段临时重试录音。在你打包一个 zip 交出去之前，什么都不离开这台 Mac。

### 图上是什么

- 一张条目卡，三个格子在原地填上：`录音`、`识别原文`、`交付文字`。
- 录音格画出波形和 `1 秒 = 32,000 字节`。
- 识别原文格填上 `Good morning`；本例里它是 `final` 整段识别。
- 交付文字格填上 `Good morning.`；本例里语言模型是 `applied`，所以是整理后的文字。
- 计数从 `0 / 3` 走到 `3 / 3`；外面的大卡片把三样并成一条。
- 卡片下面一行说清理默认 90 天或按条数，也可以关掉。
- 一个虚线框标出这条留在本机；旁边一个小 zip 框说 zip 由你自己送。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 16 kHz、单声道、16 位 PCM | 录音格式，每秒 32,000 字节 |
| 32,000 字节 | 构造的一秒：16,000 个采样 × 2 字节 |
| 90 天 | 默认清理寿命；`KeepCount` 可能更早删，清理也可以关掉 |

### 代码里

评测要每段听写给出录音、`raw_text` 和 `result`；三样历史里都有对应的格子。成功的条目要打开保存录音才填上录音；失败或取消的听写在开关之前也可能留一段临时重试录音（`run.go:588-596`：`keepsRecording` 在 `Privacy.KeepAudio`、识别失败或取消时为真）。条目里存着 `RawText`、`Result` 和录音文件名 `Audio`（`Voxt/internal/store/store.go:69-138`）。会话把识别文字和交付文字写进同一条记录（`Voxt/internal/session/run.go:523`）。本例是 `final`／`applied`；`statuses` 还会在最后一次识别失败、留用录音时文字时给出 `salvaged`，在语言模型出错或没跑时给出 `failed`／`off`，所以交付文字不一定完整整理过（`collect-dictations.py:158-172`）。默认清理在 90 天后删掉记录和录音；`CleanupOff` 会关掉清理，`KeepCount` 也可能与年龄无关地删记录（`Voxt/internal/settings/history.go:6-37,41-52`）。导出只在本机做：页面不上传，由人把 zip 交出去（`Voxt/scripts/collect-dictations.py:1-16`）。

### 接下来

这三样只有在录音被保存时才齐全。第 2 步打开保存录音，并看一条记录能留多久。

## 第 2 步 · 打开保存录音

> **一句话：** 历史默认只留每段听写的文字，成功的条目不留录音；打开「保存录音」后从那一刻起才存，失败或取消的条目在开关之前也可能留一段临时重试录音。默认清理在 90 天后删掉一条记录。

### 图上是什么

- 设置 → 隐私：`保存录音` 开关从关拨到开。
- 历史条目的录音格从 `—` 变成 `32,044 字节（WAV）`：44 字节文件头 + 32,000 字节 PCM。
- 一条默认清理进度条从第 0 天走到 90 天处的标记；一行说别的保留天数或条数上限会改变它。
- 收尾一行说明只收 Transcribe；翻译和改写不算。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 32,044 字节 | 构造的一秒存成 WAV：44 字节头 + 32,000 字节 PCM |
| 90 天 | 默认自动清理（`DefaultKeepDays`）；别的保留天数或条数上限会改变它 |
| 0 段永久录音 | 开关之前，成功的条目和从 Voxt 1.x 导入的记录都是 0；失败或取消的听写仍可能留临时重试录音 |

### 代码里

`Privacy.KeepAudio` 决定录音跟不跟记录一起存；没开时，识别失败或取消仍会留一段临时的录音给 Retry，`AudioUntil` 记下这份副本什么时候到期（`Voxt/internal/session/run.go:561-596`、`Voxt/internal/store/store.go:131-138`）。录音按 16 kHz 单声道 16 位 PCM 采集，是高通、增益和静音裁剪之前的麦克风信号；模型拿到的是处理后的那份（`Voxt/docs/dictation-collection.md`；`Voxt/internal/session/run_audio.go`）。默认自动清理是开着的：删掉超过 `DefaultKeepDays` = 90 天的记录，以及每种功能超过最新 `KeepCount` 条的记录（`Voxt/internal/settings/history.go:6-37,41-52`）；`CleanupOff` 会全部保留，`KeepDays` 可选 365、180、90、30、7。要在记录和录音过期前导出。翻译和改写条目不进评测（`Voxt/docs/dictation-collection.md`）。

### 接下来

存下的录音决定哪些行可以导出；数据库本身随时能读。第 3 步看它读什么、把哪些行留下。

## 第 3 步 · 脚本只读，再过滤

> **一句话：** 脚本把数据库复制进内存、不写它，只留完成的 Transcribe 条目：有文字、也有存下的录音；被排除的每一行都计数。

### 图上是什么

- 数据库 `voxtnew.db` 带一把只读锁；跑脚本时 Voxt 可以开着。
- 五行记录排队，各自走到 `收` 或 `不收` 并给出原因：不是 Transcribe、从旧版 Voxt 1.x 导入、没完成、没存录音。
- 计数显示 `收 · 1` 和 `不收 · 4`；底部说七种原因都会计数。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 7 | 跳过原因数，按测试顺序计数 |

### 推算 · 图上没画

`asr_status` 和 `llm_status` 由 `statuses` 算出、写进 `entries.jsonl`；这一步不画它们。`asr_status` 是 `final` 或 `salvaged`；`llm_status` 是 `applied`、`failed`、`off` 或 `unknown`（`collect-dictations.py:158-172`）。

### 代码里

`snapshot_db` 用只读方式打开数据库，再通过 SQLite 的备份 API 复制进内存；Voxt 开着时，WAL 通过它的 `-shm` 索引读取，Voxt 退出后数据库按 immutable 打开（`Voxt/scripts/collect-dictations.py:123-145`）。`load_entries` 从 `settings:app` 读录音目录，再按顺序对每条记录调用 `skip_reason`：不是 Transcribe、`legacy-` 编号、状态不是 `done`、`raw_text` 或 `result` 为空、没有音频、只有临时保留的 `audio_until`、录音文件找不到（`collect-dictations.py:216-290`）。`statuses` 把识别和语言模型的结果变成 `final`／`salvaged` 和 `applied`／`failed`／`off`／`unknown`（`collect-dictations.py:158-172`）。摘要只打印计数不为零的原因，被跳过的每一行仍然计数，没有一行会被悄悄丢掉（`collect-dictations.py:487-491`）。

### 接下来

留下来的行会出现在一个页面上给你过目。第 4 步讲这个页面和 zip。

## 第 4 步 · 挑一挑，打包，送出

> **一句话：** `127.0.0.1` 上的一个页面列出条目；不想分享的取消勾选，填个代号，勾选同意分享录音、文字和应用信息，按 Pack，一个 zip 落进下载，由你送出去。

### 图上是什么

- 字幕从第一相位、勾同意之前就在：`你打的提示词原样抄：「Preeya」、网址、钥匙都会进`。提示词是你在设置里存的额外指令；设置快照会逐字抄它，所以写进去的名字、网址或钥匙会进 zip，即使专门的字段不进。`127.0.0.1` 是 Ch. 5 Step 2 讲的本机地址（请求留在本机）；`prompt` 是 Ch. 6 Step 3 定义的「完整的说明加输入」。
- 本机页面列出三个条目，先都勾上；取消勾选其中一个，这行的副标题写 `没选 · 不进 zip`。
- 代号栏填上 `ljx`，同意框写 `我同意：录音 · 文字 · 应用信息`；Pack 按钮在取消前写 `打包 · 选 3 条`，取消后写 `打包 · 选 2 条`。
- zip 里同时出现 `audio/<id>.wav`、`entries.jsonl` 和 `manifest.json`；manifest 那行写 `授权 · 计数 · 设置`，哈希行写 `SHA-256：录音 + entries.jsonl`，entries 行写 `entries：app · 标签 · 规则 · 模型 · 计时`，设置行写 `设置：开关 · 语言 · 模型`、`自定义提示词 · 场景提示词` 和 `提示词可能和旧条目不同`。
- 最后一行说 zip 不进这些专门的字段：选中的文字、翻译/改写、备注、会议、词条清单、服务地址、API key、错误信息；再问这些开关和抄进去的提示词放在哪里，由下一章第一步回答。

### 代入图上的数

| 值 | 含义 |
|---|---|
| 1 到 32 | 代号长度；只能是字母、数字、`-` 和 `_` |
| 3 | zip 的三部分：录音、`entries.jsonl`、`manifest.json` |
| SHA-256 | 每条录音一个摘要，`entries.jsonl` 一个，写进 manifest |
| 16 kHz 单声道 PCM | `audio/<id>.wav` 里的录音格式 |

### 代码里

页面服务绑在 `127.0.0.1` 的随机端口上，只回应 `Host` 对得上的请求，所以被 DNS 重绑的名字读不到它（`Voxt/scripts/collect-dictations.py:368-430,531-532`）。`write_bundle` 用 `[A-Za-z0-9_-]{1,32}` 检查代号，把选中的录音写成 `audio/<id>.wav`（存储、不重新压缩），把它的 SHA-256 放进 `files`；把导出字段加上 `asr_status`、`llm_status` 和音频哈希写进 `entries.jsonl`，`entries.jsonl` 的 SHA-256 也放进 `files`。`manifest.json` 装 schema 和 collector 版本、Voxt 版本、代号、导出时间、授权原文、计数、`files` 映射和设置快照；`manifest.json` 自己不在 `files` 里，也没有哈希（`collect-dictations.py:322-365`）。导出字段是 `id`、`app_bundle`、`app_name`、`url_host`、`rule_id`、`rule_name`、`rule_source`、`raw_text`、`result`、语音和语言模型的 provider 与模型 id、`audio_ms`、`sent_ms`、`asr_ms`、`llm_ms`、`total_ms`、`dsp` 和 `gain_db`（`collect-dictations.py:71-100`）。`record()` 另外写 `created_at`（ISO 时间）、`delivery`、`audio` 里的归档路径和 `audio_sha256`（`collect-dictations.py:310-319`）。设置快照是现在取的，不是条目里的：Voxt 不按条存提示词或完整的整理设置快照，所以它可能和塑造旧条目的设置不同；历史本身仍保留 provider／模型 id、规则数据、`dsp` 和 `gain_db`（`collect-dictations.py:175-215`）。它装着 Transcribe 的开关（含自定义提示词）、语言、词典开关、app 增强的启用标记、每个 provider 的 id 和模型，以及命中组的场景 id、名字和提示词；服务地址、词典词条和备注不进（`collect-dictations.py:175-215`）。授权原文写明四样：录音、识别原文、交付文字和应用信息（`collect-dictations.py:33`）。文档列出 zip 不放的字段：选中的文字、翻译或改写条目、从 Voxt 1.x 导入的条目、备注、会议、词典词条、服务地址、API key、错误信息，以及结果被贴进去的那个 app（`Voxt/docs/dictation-collection.md`）。这些名字指专门的结构化字段：设置快照仍会逐字抄自定义提示词和命中的场景提示词，所以写在这些提示词里的一个词、一个网址或一把钥匙照样会进 zip（`collect-dictations.py:175-215,70`）。例如自定义提示词 `Use https://api.example.com with key sk-demo` 原样被抄，那个网址和那把钥匙都会进 `manifest.json`，即使服务地址和 API key 字段不进。

### 接下来

manifest 里的设置快照是现在取的，可能和塑造旧条目的设置不同。附录回到设置页，那些开关就在那里。
