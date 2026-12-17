## 第 1 步 · 为什么第一次启动会弹出引导

> **一句话：** 刚装好的 Voxt 还不能把声音变成字、也还不能整理文字，所以第一次启动时打开一次设置引导。

### 舞台上

- 左边卡：新 Mac 缺三样东西。权限**还没问**，语音模型**没下载**，语言模型**还没选**。缺了它们，听写和整理都跑不起来。
- 右边卡：设置引导打开在 `Welcome`，第 1 / 7 步。台上写的打开原因是存着的「已完成」开关还是「否」：设置里这一项叫 `setup.done`，关掉引导前它是 false，不是缺了某个文件（`onboarding.go:144-147`；`internal/settings/settings.go:309-311`）。
- 对话框盖在同一个窗口上。桌面脚注给出引导的大小：最大宽 600、高 440；它所在的 800 × 520 窗口写在出处里（`onboarding_view.go:88-102`；`docs/behavior.md` §8.2）。手机省略这条脚注、保留引导卡。
- 欢迎那一步还带着隐私承诺，每样东西去哪由地址决定。声音变文字默认留在这台 Mac，除非你选了远程识别服务；文字发到你配的语言模型的地址，`127.0.0.1` 就留在这台 Mac，别的主机才收到（第 4 章第 1 步；第 5 章第 1、2 步）。历史和录音（如果你留着）只在这台 Mac，可以在设置 → 隐私里关掉。浏览器地址只用来选哪组规则，语言模型看不到它。Voxt 没有自己的服务器、不要账号、不做统计（`onboarding_steps.go:33-45`）；手机保留声音、文字、历史三行并带设置 → 隐私的控制，历史和控制在两行；手机省略浏览器地址那一行和章节脚注，都写在这里。

### 出处

主窗口打开时 `maybeOnboard` 会在 `prefs.Setup.Done` 为假时调用 `openOnboarding`（`onboarding.go:144-147`）。`Setup.Done` 是引导关闭时写下的那一个布尔值（`internal/settings/settings.go:309-311`）。`onboardingDialogSize` 把宽高限制在 `obMaxW = 600`、`obMaxH = 440`，四边至少留窗口宽的 5%（不少于 32 px）和高的 7.5%（不少于 24 px）；在 800×520 的窗口里就是 600×440（`onboarding_view.go:99-102`；`docs/behavior.md` §8.2）。内容可以滚动，步骤条和底部按钮一直看得见（`docs/behavior.md` §8.2）；台上只说大小，没有画滚动。缺的三样是引导自己的权限、语音模型和语言模型输入；这一步只点名，还不画怎么修。

`obWelcomeStep` 第一行按源码原话写：`Speech is recognised on this Mac unless you choose a remote speech service. Text goes only to the language model you set up. Voxt has no server of its own, no account and no analytics.`（`onboarding_steps.go:34-35`）。第二行说结果和录音留在本机，除非你在设置 → 隐私里关掉（`:36-37`）；第三行说浏览器地址不会交给语言模型（`:38-39`）。去哪由地址决定：第 4 章第 1 步的 API 路线配 `127.0.0.1` 就留在这台 Mac；第 5 章第 1、2 步在地址是 `127.0.0.1` 时文字也留在这台 Mac，只有别的主机才收到。台上写的是前两章已有的规则，没有另立一套分法。

### 接下来

第 2 步按顺序摆出七个步骤，并说明怎样离开一步。

## 第 2 步 · 七个步骤

> **一句话：** 引导是一张七步清单——欢迎、权限、模型、三次试用和更多——每一步都能跳过；试用是一次真会话，什么都不保存，会话带着结果结束才算通过。

### 舞台上

- 步骤按顺序是：`1 欢迎`、`2 权限`、`3 模型`、`4 转写`、`5 翻译`、`6 改写`、`7 更多`（`onboarding.go:3-7`、`:48-54`）。
- 七个步骤按顺序列出，从欢迎到更多，蓝框标出当前这一步。桌面排成一行，手机排成一列。在 app 里点「继续」蓝框往前挪一步；点「上一步」回到更早的一步，「跳过这步」不通过也能往前走。蓝框只表示现在在哪，不表示做完了。
- 这一步还没有任何勾，因为还没有试用带着结果结束。第一个勾在第 3 步出现。
- 三次试用是第 4 步转写、第 5 步翻译、第 6 步改写；第 7 步「更多」加上按应用定的规则（说清 Voxt 在那个应用里做什么）、词典和快捷键列表（`onboarding.go:3-7`；`onboarding_steps.go:228-281`）。步骤标签 4–6 就是这三项试用的名字；地图下方的桌面写清白话：试用只能在会话带着结果结束时通过（✓），第 7 步「更多」加上按应用规则、词典和快捷键。手机在按钮下面加两行「4–6 是试用：带结果才通过 ✓」和「7：按应用的规则、词典、快捷键」。

### 出处

`onboarding.go:3-7` 列出七步，`0 Welcome … 6 App enhancement and the dictionary`，并写明每步都能跳过；常量是 `:48-54` 的 `obWelcome … obMore`。`obGo` 把请求的步夹在范围内（`:233-240`）。`obSessionChanged` 是唯一写 `a.ob.passed` 的地方，只在存下的试用 id 到达 `session.Done` 且结果非空时写一项（`:207-217`）；这一步没有跑试用，所以 `obHeader` 还不画勾（`onboarding_view.go:114-137`）。`buildOnboardingMore` 填第 7 步的快捷键行和预设（`onboarding_steps_state.go:78-115`）。欢迎页的三行是 `onboarding_steps.go:33-45` 里的 `obRow`。台上的七个标签就是七个步骤标题（`onboarding_view_state.go:262-265`）。

### 接下来

第 3 步演一次试用，以及它换来的勾。

## 第 3 步 · 试用怎样才算过

> **一句话：** 试用是一次真会话，但什么都不保存；只有这一次会话带着非空结果结束，这一步才通过。

### 舞台上

- 一次试用真的跑一个 `Transcribe` 会话：`开始`、录音、模型处理、带着结果 `hello world` 完成（`onboarding.go:168-182`；结果是沿用第 1 章的构造样本）。
- 试用什么都不留下：它以 `Try: true` 启动，所以不插入文字，也不写历史（`onboarding.go:168-177`；`session.StartRequest.Try`）。
- 只有这次试用启动的那次会话到达 `Done` 且结果非空，引导才给这一步打勾；「开始」和这一步这个功能自己的快捷键都会启动那次会话，别的功能的快捷键不会。台上点名三件不算数的事：按一下键、别的功能的快捷键、更早会话迟到的结果（`onboarding.go:207-217`）。
- 一次试用跑着的时候，底部不能移到别的步；关掉引导会取消正在跑的试用（`onboarding.go:220-240`；台上两句都写了）。

### 出处

`obTry` 组装 `session.StartRequest{Kind: kind, Try: true}` 并启动，把会话 id 记在当前步名下（`onboarding.go:168-190`）。`obSessionChanged` 看每个结束的快照：状态不是 `session.Done` 或 `strings.TrimSpace(s.Result)` 为空就直接返回，否则把存着这个 id 的那一步标成通过（`:207-217`）。`obGo` 在 `obBusy()` 为真时提前返回，所以试用期间底部动不了（`:233-240`）；`obBusy` 拿当前活动会话的 id 和存下的试用 id 比较（`:159-165`）。`closeOnboarding` 先取消这次会话（`:220-230`）。`hello world` 是构造文本。

### 接下来

第 4 步打开模型这一步，也是唯一会下载的一步。

## 第 4 步 · 模型这一步

> **一句话：** 引导下载一个 3.19 GB 的包——语音模型、它的 DFlash 草稿和 VAD——先提供别的 ActNow 应用已经下好的模型，再把远程语言模型指向设置。

### 舞台上

- 推荐的包是 `Qwen3-ASR 1.7B (8bit)`、它的 `Qwen3-ASR 1.7B DFlash draft` 和 `Silero VAD v6`。三个大小相加：`2,467,856,503 + 725,686,194 + 1,238,323 = 3,194,781,020 B`，显示成 `3.19 GB`、共 `13 files`，约是 `280 MB` 那个 app 的 `11.4×`（`onboarding.go:253-279`；`internal/models/catalog.go:200-203`、`:357-363`、`:349-354`；`release.md` 里 app 是 280 MB）。手机版保留三个名字、`3.19 GB · 13 files` 总数、app 倍数和每个模型的白话，省掉字节相加和位宽脚注；它们在这里。
- 进度条在下载时只有一部分，就绪时才填满。文字从「这台 Mac 上还没有」变成「在后台下载」，再到「这台 Mac 上已就绪」；下载时点「继续」可以先走（`onboarding_models.go:37-46`；`docs/behavior.md` §8.2）。
- 先出现的卡提供别的 ActNow 应用已经下在这台 Mac 上的模型。点 `Use them` 是给 Voxt 认领这些已有文件，不再下载一遍；被认领的模型仍缺的依赖，比如 VAD，这时才下载（`onboarding_models.go:3-9`；`onboarding.go:327-346`）。手机卡标题只写「已经在这台 Mac 上」；别的应用是谁由 caption 说。
- 只有推荐的包不在、而某个替代模型在磁盘上时，才提供「先用它」；下载仍是默认，因为替代是降级。这行只在桌面卡上；手机版省掉它（`onboarding_models.go:139-165`）。
- 语言模型是远程的：一个 API，或这台 Mac 上的服务器，比如 Ollama。引导把人送去 `设置 → 语言模型`，并留一条回来的路（`onboarding_models.go:48-77`；`onboarding_view.go` 的 `obBackBar`）。手机卡压成「远程，在设置 → 语言模型里配」；API／服务器和回来的路在这里。

### 出处

`obPack` 从 `a.obSpeech()` 开始，目录给了草稿就接 `obDraft()`，最后接 `models.VADSilero`（`onboarding.go:253-263`）。`obDraft` 返回语音模型的 `Model.Draft`（`:265-270`）。`obDownload` 下载语音模型和草稿（`:273-279`）。`catalog.go:200` 把 `ASRAccurate` 叫 `Qwen3-ASR 1.7B (8bit)`，带 `Draft: ASRAccurateDraft`；`:357-363` 把草稿叫 `Qwen3-ASR 1.7B DFlash draft`，`config.json` 是 `1,858 B`、`model.safetensors` 是 `725,684,336 B`；`:349-354` 把 `VADSilero` 叫 `Silero VAD v6`。字节数是同一份目录里各文件之和。`obSurvey` 在主线程外找推荐包和替代（`:281-302`）；`obUse` 先认领选中的模型，再下载缺的依赖，比如 VAD（`:327-346`）。复用卡、替代行和语言模型行在 `onboarding_models.go:79-165` 与 `:48-77`。`docs/behavior.md` §8.2 写明模型步下载中可以继续。第 11 章的 `2.47 GB` 任务是语音模型加 VAD、11 个文件；引导的包再加两个草稿文件，所以是 13 个文件、`3.19 GB`。草稿是一个更小的模型，先猜出一些 token 给语音模型核对，所以解码更快；VAD 找出哪里在说话。

### 接下来

第 5 步讲两种离开方式，以及各自写下什么。

## 第 5 步 · 关掉还是走完

> **一句话：** 关掉和走完都会写下 `setup.done = true`，所以下次引导不再自己出现；早关也会在这次运行里记住你走到哪一步。

### 舞台上

- `× 关掉` 和 `走完` 都把存着的「已完成」开关写成「是」；台上在设置卡里显示 `已完成：是`（`onboarding.go:220-230`；`internal/settings/settings.go:309-311`）。
- `done` 为真后，下次启动不会自己出现引导。仍然可以从 `设置 → 通用`、首页或 `⌘K`（命令搜索）打开（`onboarding.go:108-121`；`docs/behavior.md` §8.2）。手机卡压成「从设置 / 首页打开」；`⌘K` 留在这段深讲里，不画在图上。
- 没走完就关掉的引导，在这次运行里会回到离开时的那一步：内存里的试用表和当前步一直留到 app 退出（`onboarding.go:110-118`）。走完会把试用清掉，所以同一次运行里再次打开从欢迎页开始；手机版保留早关这句，省掉七个小圆点。
- 欢迎那一步可能提供 `Voxt 1.x`（上一大版本）的数据来导入（第 21 章）；一次性的快捷键冲突提示会等引导关掉再问：另一个 app 用了同样的键，按下会同时触发两边（`onboarding_steps.go:52-70`；`settings_shortcuts_family.go`；`docs/voxt-migration.md:85`）。桌面舞台画出导入这一行、省掉冲突提示；手机舞台两样都省掉；两件事都在这里说明。
- 走完会跳到读者在最后一步选的那页，并清掉试用清单（会话链接，`ob.tries`）和通过的勾（`ob.passed`）；关掉只是退出窗口，已过的试用还在（`onboarding.go:127-132`）。手机脚注把这条压成一行。
- 最后一相为「最后一步选了词典页」这一分支加一个示意：走完会打开词典页，画出这一页自己的搜索（`搜索：meeting`），并写明走完打开你选的那一页，让接缝问题有一个可见对象。用来重新打开引导的 `⌘K` 命令搜索是另一个框；这个示意画的是词典页的搜索，不是命令搜索。

### 出处

`closeOnboarding` 先取消正在跑的试用，把 `ob.open = false`，在 `Setup.Done` 还没写时写成真，然后弹出等着的快捷键提示（`onboarding.go:220-231`）。`openOnboarding` 在本次运行已经打开过时保留 `a.ob.step` 和 `a.ob.tries`，否则重置回欢迎步（`:110-121`）；走完会把 tries 置空，所以走完后再打开从欢迎页开始。`finishOnboarding` 先关、清掉试用和通过的勾，再跳到选的路径（`:127-132`）；`obMoreStep` 为 App enhancement 和 Dictionary 调它（`onboarding_steps.go:247-259`）。欢迎页的旧版导入卡和迁移边界在 `onboarding_steps.go:52-70` 与 `docs/voxt-migration.md:85`。引导关闭后的快捷键冲突提示在 `settings_shortcuts_family.go`。这里只补一句：挡住自动打开的是那个 `done` 标记，它不阻止读者手动再打开引导。

### 接下来

引导走完了，走完可以打开词典页。那一页有自己的搜索框，不是 ⌘K 命令搜索。打一个词进去，它会标出什么？
