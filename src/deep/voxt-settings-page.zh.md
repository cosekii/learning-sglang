## 第 1 步 · 一张纸，装着所有开关

> **一句话：** Voxt 设置页上的每个开关，都是同一张设置纸上的一个格子；抄走的整理提示词也在这张纸上；这张纸在数据库里，键是 `settings:app`。

### 图上是什么

- **设置窗口**列出五个开关：保留历史（关）、保留录音（开）、界面大小（110%）、开场动画（3 秒）、语言（中文），另有一行「快捷键」。这些选项是本章构造的。
- **一张纸**把同样的选择写成带名字的格子：`keepHistory: false`、`keepAudio: true`、`scale: 1.1`、`openingMillis: 3000`、`mainLanguage: "zh"`。
- **数据库**的 `documents` 表里有一行，键是 `settings:app`；这一行的内容就是那张纸。
- **抄走的提示词**也在这张纸上：`+ 抄进去的提示词也在` 那行标出，评测 zip 抄的 Transcribe 提示词是这里的另一格，不另存一份。
- 这一步的要点：开关是同一张纸上的格子，不是几百个各自独立的偏好。

### 代码里

文档的键是 `settings:app`（`Voxt/internal/settings/service.go:16`），它是 store 的 `documents` 表里的一份 JSON 文档（`Voxt/docs/settings.md:9`）。文档的形状是 `Settings`（`Voxt/internal/settings/settings.go`），`Privacy.KeepHistory` 和 `Privacy.KeepAudio` 在 `:106-107`，外观字段在旁边。整理提示词是同一份文档里的字段（`Features.Transcribe.Prompt`），所以也在这行里，收藏脚本因此能把它读回 `manifest.json`（Ch. 25 Step 4）。

### 下一步

如果纸在数据库里，Voxt 什么时候读它，一次改动又写回什么？第 2 步看读和写。

## 第 2 步 · 读一次，整张写回

> **一句话：** Voxt 启动时把纸读一次、放进内存；每次改动都把整张纸写回去，所以运行期间直接改数据库会被盖掉。

### 图上是什么

- **数据库那张纸** `settings:app` 显示五个值，启动时被读一次，变成内存里的一份副本。
- **一个开关在内存里变化**：`keepAudio: true → false`。
- **整张纸**被写回去，所有字段都写，不只是变了的那个；数据库的 `keepAudio` 和其他字段一起变成新值。
- **一次外部改动**在运行期间把数据库的 `mainLanguage` 改成 `"en"`。Voxt 看不到它，下一次保存把 `"zh"` 写回去盖掉，数据库又和内存一致。

### 代码里

`Open` 在启动时把文档读一次，放进 `Store.cur`（`Voxt/internal/settings/service.go:78-97`）。`Update` 复制当前页、应用改动、规范化，然后把整份文档序列化，用 `docs.Put` 写回（`service.go:112-141`）。文档写明后果：运行期间的改动看不到，下一次从 app 改动会覆盖它（`Voxt/docs/settings.md:19`）。

### 下一步

纸是整张一起读的。要是有个值不符合纸的形状，会怎样？第 3 步看类型规则。

## 第 3 步 · 整张一起读，一个类型错

> **一句话：** 一个值的类型错了，Voxt 就丢掉整张纸、从头用默认值，下一次改动把默认值存回去。

### 图上是什么

- **这张纸**有六个带类型的格子：每个开关是布尔值，大小是数字，透明度和开场是整数，语言是字符串。
- **一个错误改动**把字符串 `"false"` 放在布尔值的位置；这一格变红。
- **读取器**把纸当成一个整体来读；坏掉的那格让整张读取失败。
- **一张全新的默认值纸**替换掉用户那张。默认值是：保留历史开、保留录音关、大小 1、透明度 8、开场 2000 毫秒、语言空。
- **下一次保存**把这些默认值写回去。模型设置和做完的设置向导会丢；它们的钥匙仍留在钥匙串。

### 代码里

`Migrate` 从 `Defaults()` 开始，再用 `json.Unmarshal` 把存下的字节读进去；出错就为整份文档返回 `Defaults()`（`Voxt/internal/settings/settings.go:404-411`）。文档给出规则和代价：一个已知字段的类型不对（布尔值写成字符串 `"true"`，整数写成 `1.5`），会让 Voxt 为所有设置载入默认值，下一次更新再把它们存回去，丢掉每个设置、语言模型设置和做完的设置向导；不是合法 JSON 也一样（`Voxt/docs/settings.md:46`）。本章构造的例子用 `keepHistory: "false"`；默认值是 `Privacy{KeepHistory: true}`（`settings.go:384`）。钥匙留在钥匙串（`docs/settings.md:56`）。

### 下一步

类型都对，名字也可能写错。第 4 步看不认识、缺了和拼错的名字。

## 第 4 步 · 不认识、缺了、拼错的名字

> **一句话：** 不认识的名字保存时丢掉，缺的用默认值，拼错的多出一个格子，读哪一个说不准。

### 图上是什么

- **不认识**：`colour: "red"` 被打叉，下一次保存时丢掉。
- **缺了**：`keepAudio` 不在纸上，所以用它默认的 `false`，用灰色显示。
- **拼错**：`keephistory` 和 `keepHistory` 并排；纸上现在有两格，Voxt 读哪一个不可靠。一个问号标出这个不确定。
- 三个名字和值都是构造的。

### 代码里

规则在 `Voxt/docs/settings.md:47-49`：Voxt 不认识的字段下一次保存时丢掉；名字要写准，因为用 `json_set` 写 `keephistory` 会在 `keepHistory` 旁边多一个字段，两个里读哪一个不能依赖；缺的字段用默认值。Go 文档用准确的 JSON 标签，比如 `json:"keepHistory"`（`Voxt/internal/settings/settings.go:106`）。

### 下一步

名字和类型都对，值还可能超出范围。第 5 步看 Voxt 启动时把哪些值放回范围。

## 第 5 步 · 把值放回范围

> **一句话：** 启动时 Voxt 把几个值夹边界、取档位或换默认，放回范围；别的多数值它不检查。

### 图上是什么

- **窗口透明度** 是透明主题窗口有多透，按百分比算，范围 5 到 15。构造输入 20 夹到最近的边界 15。
- **界面大小** 是文字和控件有多大，可选 0.9、1、1.1、1.25。构造输入 0.97 取最近的档位 1。
- **开场** 是 Voxt 启动时播放的标志动画；长度可选 3000、2000 或 1000 毫秒（滑杆从乌龟 3 秒到兔子 1 秒）。构造输入 1400 离 1000 比离 2000 更近，却仍换成默认的 2000。设置里的开场滑杆只有 3000、2000、1000 三档，所以 1400 只能来自直接改过的文档；Voxt 启动时读这份文档，把 1400 换成默认值。和界面大小不同，开场长度不取最近的档位：不在 3000、2000、1000 里的值，一律换成默认的 2000。
- **一个虚线框**说别的多数值不检查。
  - **快捷键** 是你按的键，例如 `RightOption`。像 `Option+Banana` 这样的键读不懂，那个功能就没有可用的快捷键。
  - **服务 id** 是你设好的模型服务的编号，例如语言模型 id `openai`。如果没设好这个编号对应的服务，那个功能就没有可用的模型。
  - 红行写出两个结果（`⌘⌥? → 没有快捷键 · 服务 id 不认识 → 没有模型`）；那个功能会一直坏着，直到你在它的页面上改好。
- 输入 20、0.97、1400 是构造的；读不懂的 `Option+Banana` 和缺少的 `openai` 设置也是构造例。
- 手机上三张卡片用更短的标签保留同样的用途和数字（`透明度 · 窗口多透 · 5–15%`、`大小 · 文字控件多大 · 0.9/1/1.1/1.25`、`开场 · 启动动画 · 3000/2000/1000`）；虚线框用三行紧凑文字写同样的快捷键和服务 id 定义与例子（`快捷键 = 按的键；Option+Banana 读不懂`、`服务 id = 设好的服务，例如 openai`、`不认识 → 没模型 · 到它的页面改`）。两边最后一行都是「在启动时，不是你输入时」。

### 代码里

`normalize` 把 `WindowTransparency` 夹到 `MinWindowTransparency`–`MaxWindowTransparency`（5–15），把 `Scale` 取到 `Scales`（0.9、1、1.1、1.25）中最近的一个，把不在 `OpeningLengths`（3000、2000、1000）里的 `OpeningMillis` 换成 `DefaultOpeningMillis`（2000），也给侧边栏和历史详情宽度定界（`Voxt/internal/settings/service.go:167-195`，常量在 `:25-59`）。`WindowTransparency` 供透明主题使用（`Voxt/internal/settings/settings.go:81`；`Voxt/docs/settings.md:102`）。`Opening` 在每次启动时播放 Voxt 的标志，`OpeningMillis` 取 `OpeningLengths` 之一（`settings.go:84-87`；`service.go:28-34`）；文档把滑杆说成从乌龟 3 秒到兔子 1 秒，并说这一行只在 `appearance.opening` 开着且 Reduce motion 关着时出现（`Voxt/docs/settings.md:105-106`）。

`hotkey.Parse` 读取快捷键的 `keys`：修饰键来自 `Fn`、`Control`、`Option`、`Shift`、`Command`，按键取自按键表，用 `+` 连起来（`Voxt/internal/hotkey/hotkey.go:58-96,137-166`）。`Option+Banana` 读不懂，因为表里没有 `Banana`。文档给出合法快捷键（`RightOption`、`RightOption+Shift` 等）和对象形状 `{"keys": "...", "trigger": "..."}`，并说 Voxt 读不懂的快捷键会让那个功能没有可用的快捷键（`Voxt/docs/settings.md:51,77`）。

功能在 `features.<feature>.llm` 或 `.asr` 里写服务名（`Voxt/internal/settings/features.go:108-118`）。服务的 `id` 是它的预设编号，例如 `openai`、`deepseek`、`doubao`；「没人设置过的服务没有条目」（`Voxt/internal/settings/providers.go:8-24`；`Voxt/docs/settings.md:79-80,284-292`）。构造例把 `features.translate.llm` 设成 `"openai"`，而 `providers.llm` 里没有 `openai` 条目：Translate 就没有可用的模型，直到用户在它的页面上改好（`Voxt/docs/settings.md:51`）。

### 下一步

到这里所有东西都在这一张纸上。第 6 步看另外两个放这类值的地方。

## 第 6 步 · 不在这张纸上的两个地方

> **一句话：** API key 在钥匙串里；有四个值可以跟着一份和同一台 Mac 上别的应用共享的文件走；用哪个值，由 Voxt 自己那张纸上的一个按键开关决定。

### 图上是什么

- **这张纸**上有 Voxt 自己的 `general.language: "en"`，也有它自己的按键开关 `family.follow["general.language"]`，都放在 `voxtnew.db` 的 `settings:app` 里。
- **钥匙串**的 service `VoxtNew` 把钥匙存在 `llm.<id>` 和 `asr.<id>` 下；它们从不写在纸上，也不进日志。
- **共享文件** `ActNow/settings.json` 属于这台 Mac 上别的应用，不是人。里面有 `general.language: "zh-Hans"`，另有三个共享值（代理、Hub 端点、模型目录）。
- **开关**在纸上，不在共享文件里。`true` 表示用共享的 `"zh-Hans"`；`false` 表示用纸上自己的 `"en"`。
- **对比：** 输入是自己的 `"en"`、共享的 `"zh-Hans"`、`follow: true`；操作是把纸上的 `follow` 翻成 `false`；输出是同一个键上 `VOXT 用` 从 `"zh-Hans"` 变成 `"en"`。两个键值都是构造例。

### 代码里

整份设置是 `settings:app` 这一个 JSON 文档（`Voxt/docs/settings.md:9`），`family.follow` 就在这个文档里（`docs/settings.md:354`）；pinned 的例子用 `json_set(doc, '$.family.follow."general.language"', json('false'), '$.general.language', 'zh-Hans')` 改它（`docs/settings.md:69`）。在 Go 里，`Family.Follow` 是 VoxtNew 的 map，`Follows` 对缺的键返回 true（`Voxt/internal/settings/family.go:21-50`）。API key 和 ChatGPT 登录在登录钥匙串里，service 是 `VoxtNew`，账号是 `llm.<provider>` 和 `asr.<provider>`，从不写进设置、数据库或日志（`Voxt/internal/secrets/secrets.go:3-6,46-47`；`docs/settings.md:10`）。共享文件由同一台 Mac 上其他用这个模型库的应用读（`docs/settings.md:60`），`general.language` 对应 Voxt 自己的 `general.language`（`docs/settings.md:64`）；`en` 和 `zh-Hans` 都是合法的语言代码（`docs/settings.md:78`）。

本节不展开：共享文件自己的格式（pinned 文档写明这一页不覆盖它），以及这个键以外的设置表。

### 下一步

纸可能丢掉，也能找回来。第 7 步看三条退路。

## 第 7 步 · 把纸找回来

> **一句话：** 备份把纸连同模型设置原样恢复；恢复全部设置或删掉那一行都从头开始、把模型设置忘掉；三条路钥匙都留在钥匙串。

### 图上是什么

- 舞台上每种办法各有一张独立的 `settings:app` 纸，保存的模型设置个数（`modelSetups`）就记在同一张纸上、随相位改变：
  - **用备份恢复**：纸一开始是丢的，个数 `— → 2`，因为备份里有 2 个设置。个数是构造的。
  - **恢复全部设置**（设置 → 存储）：个数 `2 → 0`，因为纸变回了默认值。
  - **删掉 `settings:app` 那一行**：同一张纸上那一行 `在 → 删掉` 并被划掉；个数 `2 → 0`，设置向导随后生成一张新纸。
- **钥匙串那条记录不变**：三种办法里 `keys: 2`、`llm.openai · asr.whisper` 都保持原样，因为钥匙从不在纸上。
- 桌面和手机画的是同样三张记录和同一条钥匙串记录；手机只是把间距压紧。
- 收尾一句：这本书见过的每个开关，背后都是这一张纸。没有留给下一章的问题。

### 代码里

退路在 `Voxt/docs/settings.md:53-56`：先退出 Voxt 再把备份复制回去；设置 → 存储 → 恢复全部设置；或删掉那一行，让设置向导重跑。文档里说的「没有备份时语言模型设置会忘掉」，指的是恢复全部设置和删掉那一行这两条路；用备份恢复会把备份里原本的设置带回来。三条路钥匙都留在钥匙串。向导做完的标记是同一份文档里的 `setup.done`（`docs/settings.md:343`）。

### 下一步

这张纸和钥匙都安排好了。第 30 章第 1 步从应用启动的那个 helper 小程序讲起：它管着麦克风和键盘，一行 JSON 是一条请求或回答。
