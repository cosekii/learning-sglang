## Step 1 · 一个模型文件夹，两个应用

> **一句话：** 启动时 Voxt 读共享的 ActNow 文件夹里的设置；如果 `models.root` 没设、Voxt 用这个共享设置，它把同系列的模型用硬链接带进自己的文件夹并写下 `models.root`——所以一个 2.47 GB 的模型只存一份，不是两份各 2.47 GB、共 4.94 GB。

### 图上是什么

- 两个应用，`VOXT` 和一个同系列应用，都要同一个语音模型。
- 每次启动 Voxt 打开共享的 `ActNow` 文件夹（`~/Library/Application Support/ActNow/`，没有就创建）并读 `settings.json`。`settings.json` 放共享设置；`models.root` 是「哪个文件夹放模型」这一项。
- `models.root` 没设、Voxt 用这个共享设置、且文件夹格式受支持（不是更新版格式）时，Voxt 运行 Gather：同系列的模型被带进 Voxt 自己的文件夹 `~/Library/Application Support/SGLang Omni/models/`，方式是一个硬链接——同一块盘上同一个文件的另一个名字，不占第二份，下载 0 字节。
- 全部过来了，Voxt 就把 `models.root` 写成这个文件夹。已经设了路径、文件夹格式更新、或 Voxt 用自己的设置，会跳过 Gather。
- `models.root` 指向这个文件夹后，用这个共享设置的应用共用它：存一份 2.47 GB；两份各 2.47 GB，共 4.94 GB。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 2.47 GB | 第 11 章第 3 步那个目录任务：模型的九个文件加 VAD 的两个 |
| 4.94 GB | 两份各 2.47 GB，共 4.94 GB（用同一个大小构造） |
| 0 B | Gather 下载的字节：同系列的模型在同一块盘上用硬链接过来 |

### 代码里

小队文件夹默认是 `~/Library/Application Support/ActNow`（`Voxt/internal/actnow/actnow.go:83-92`），不用 1.x 的旧布局。里面的文件见 `Voxt/docs/architecture.md:346`：`family.json`、`apps/<bundle id>.json`、`models/claims/<bundle id>.json`、`models/removed.json`、`runtime/<bundle id>.json` 和共享的 `settings.json`。图上没有画这些别的文件，也没有画模型文件夹里的 Hugging Face 布局（`models--<owner>--<name>/`、`snapshots/<commit>/`、`blobs/`、`refs/main`、`a8379a2`）。认领这个词在第 2 步定义。应用每次启动都会写名片，版本、快捷键、能力或模型文件夹变了也重写（`Voxt/internal/actnow/manifest.go:1-5,108-117`）。Voxt 参与的共享键是 `general.language`、`network.proxy`、`network.hfEndpoints` 和 `models.root`（`Voxt/internal/actnow/shared.go:19-25`）；模型文件夹 `$HUB` 默认 `~/Library/Application Support/SGLang Omni/models`（`Voxt/internal/models/hub.go:106-114`；`Voxt/internal/actnow/library.go:1-5`）。

启动时 `openFamily` 调用 `actnow.Open`：确保小队文件夹和 `family.json` 存在，读 `settings.json`，并决定 `$HUB`——跟随家族且 `models.root` 已设时用它，否则用 Voxt 自己的 `~/Library/Application Support/SGLang Omni/models`（`Voxt/internal/actnow/actnow.go:83-92,142-152`；`Voxt/internal/models/hub.go:106-114`）。之后 `startFamily` 在后台跑；第一次用家族协议启动的迁移做完后，调用 `gatherModels`（`Voxt/family.go:77-108`）。`gatherModels` 在三种情况下什么都不做：`models.root` 已经设了、小队文件夹的格式比这个 Voxt 认识的更新（`family.json` 的规范版本更新时 `ReadOnly` 标志为真，Voxt 不往里写；`Voxt/internal/actnow/actnow.go:103-110`）、或 Voxt 不跟随 `models.root`（`Voxt/family.go:60-72`）；`models.root` 的跟随标志在用户给 Voxt 单独设了值时为 `false`，没有写标志算跟随（`Voxt/internal/settings/family.go:46-50`；`Voxt/internal/actnow/actnow.go:142-152`）。

否则 `models.Manager.Gather` 先确保 hub 存在，把别的应用认领的模型从它们各自的库里（认领的目录为空时算家族的旧默认库 `ActNow/models/hub`）硬链接进 `SGLang Omni/models`，且只接受同一块盘上的库（`sameDisk` 调 `models.SameVolume`；`Voxt/family.go:70`；`Voxt/internal/models/claims.go:162-191,193-204`）。然后经 `commit` 写入 `settings.json: models.root = <Voxt hub>`（`Voxt/family.go:71`）。哪些输入会写 `models.root`、哪些没有认领也照写、哪些会挡住，见第 3 步的五种情况。`models.root` 指向这个文件夹后，跟随它的应用在下次启动时读这个文件夹并使用它；哪个应用用哪个模型仍由认领条决定（第 2 步）。这是格式检查，不是 Unix 写权限检查：格式受支持的文件夹若写入被拒，`ReadOnly` 仍为假，Gather 会尝试并失败，同样不写 `models.root`、下次启动再试。台上两个应用是构造的；路径、默认值、格式规则和 2.47 GB 的目录大小是真的。

### 接下来

一个应用已经认领了这个模型，另一个怎样不下载就看到它在磁盘上？

## Step 2 · 认领条说「我要用」

> **一句话：** 认领条是一张记录，说某个应用要用这个模型；同一个仓库和版本已经在磁盘上时，另一个应用下载 0 字节，卡片写「由某个应用安装」，用户选「直接使用」时才写下自己的认领。

### 图上是什么

- 模型文件夹里已经有快照 `a8379a2`，2.47 GB，只下过一次；认领文件夹里只有同系列应用的认领。
- Voxt 核对同一个 `repo@commit`，发现磁盘上已经有，下载 `0 B`。
- 卡片写「由同系列应用安装」。点「直接使用」写 `voxt.json`，来源是复用。
- 去掉 Voxt 的认领后，同系列应用的认领和文件都还在；共享文件留着。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 0 B | 同一个仓库和版本已在磁盘上时，什么都不用下 |
| 2.47 GB | 已经在盘上的字节；第二个应用不再加一份 |
| 两张认领 | 同系列和 Voxt 都要同一份快照 |

### 代码里

认领在小队的模型存储里；`Use` 以来源 `reused` 认领已装的模型，`Migrate` 以 `migrated` 认领（`Voxt/internal/models/claims.go:57-78`）。认领时写入模型的版本和来源（`claims.go:262-283`）。Voxt 的模型管理每次刷新读目录、墓碑列表和所有认领，再只留下适用于 Voxt 的（`Voxt/internal/models/manager.go:197-211`）。别的应用声明过的模型显示为「由那个应用安装」；点「直接使用」才归 Voxt 用（`Voxt/docs/behavior.md:43,67`）。选「只删本应用」时去掉 Voxt 的认领，只有没有别的应用认领或加载才删文件（`Voxt/docs/behavior.md:68,71`；`claims.go:25-55`）。台上的卡片文字和 0 字节是真实的分支结果；应用名是构造的。

### 接下来

启动时 Gather 运行，哪些输入会写 `models.root`，哪些会挡住它？

## Step 3 · Gather 什么时候写 models.root

> **一句话：** Gather 在导入和缺失检查成功后才写 `models.root`；被接受的同盘来源里装了、但 hub 没有的模型会挡住写入，而所有来源都没有的认领（`ImportAbsent`）、根本没有被接受的认领、或库在另一块盘时，最后仍会写 `models.root`。

### 图上是什么

- 五行标号，同样的检查，不同的输入和结局：
- A · 文件在同系列文件夹里：同系列认领了它，她的文件夹里有文件 → 硬链接带过来 → 写 `models.root`。
- B · 认领了，但哪个文件夹都没有文件：同系列认领了它，但哪个来源文件夹都没有文件 → 没东西可带 → 写 `models.root`。
- C · 文件带不过来（忙／出错）：文件在她文件夹里，但带不过来 → 检查失败 → 不写；下次启动再试。
- D · 别的应用都没有认领：同系列没有认领任何模型 → 跳过导入和检查 → 写 `models.root`。
- E · 同系列的文件在另一块盘：同系列认领了它，文件不在这块盘 → 跳过，不算缺失 → 写 `models.root`。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 0 B | 同一块盘上用硬链接下载的字节（行 A） |
| 没有认领 | `want` 为空：不调用 `Import` 和 `notBrought`，`commit` 仍运行（行 D） |

### 代码里

`Gather` 先确保 hub 存在，再用 `others` 得到 `srcs, want`；只有 `len(want) > 0` 时才调用 `Import` 和 `notBrought`，而 `commit()` 在这块之外，所以没有被接受的认领仍会写 `models.root`（`Voxt/internal/models/claims.go:175-190`；`Voxt/family.go:71`）。`others` 在 `keep(root)` 为假时丢掉那个库（`claims.go:180,196-209`），所以行 E 跳过另一块盘的文件、不让检查失败；`want` 只包含被接受的同盘库的认领。`notBrought`（`claims.go:230-240`）只在某个来源装了（`there == true`）而 hub 没有时才把它记为缺失——行 C，此时 Import 或检查在 `commit` 之前返回错误（`claims.go:182-186`），`models.root` 保持没设，下次启动再试。认领了但在所有来源库都没有已安装快照时，`Import` 返回 `ImportAbsent` 而不报错（`actnowkit@v0.9.1/models/import.go:228-237`；`actnowkit@v0.9.1/models/v08_test.go:134-144` 测过），`notBrought` 不加东西，`commit` 仍写 `models.root`（行 B）。行 A 是硬链接成功，行 D 是 `want` 为空。五种情况是这个台上的构造输入；分支顺序和结局是真的。

### 接下来

认领条说一个应用用这个模型，文件是共用的。有人想让文件消失时会怎样？

## Step 4 · 谁说了算

> **一句话：** 只删本应用时，Voxt 去掉认领；别的认领还要，文件就留着。所有应用一起删时，先去掉认领，别人还在用也删文件，然后写一张删除条，别的应用下次读到再去掉自己的认领。

### 图上是什么

- `START` 是共用状态：两张认领，文件 2.47 GB。
- 左边卡片是 `只删本应用 · 文件留着`：Voxt 去掉认领；同系列的认领还要这个模型，所以文件留着，什么都没删。
- 右边卡片是 `所有应用一起删 · 删文件`，按顺序：Voxt 去掉认领；别人还在用也删文件；往 `models/removed.json` 写一张删除条；同系列应用下次读到，再去掉自己的认领。
- 下面的失败条：同系列应用正在下载、占着仓库锁时，删除马上失败，报 `BusyError`；认领恢复，文件不变。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 两种范围 | 只删本应用：去掉本应用的认领；所有应用：别人在用也删文件 |
| 2.47 GB | 按范围留下或删掉的文件 |
| 一张删除条 | `models/removed.json` 给别的应用记下这次删除 |

### 代码里

`Store.Delete` 按规范 §7.6 第 1 步（`actnowkit@v0.9.1/models/decide.go:185-241`）：先去掉 Voxt 的认领；不等待地拿独占的仓库锁；只删本应用、别的应用还在用时直接返回，文件留着；否则用 `DeleteSnapshot` 删文件；然后，所有应用一起删且还有别的使用者时，才用 `AddTombstone` 写删除条（`decide.go:228,234-238`）。别的应用正在下载、占着仓库锁时返回 `*fammodels.BusyError`，认领恢复（`Voxt/internal/models/claims.go:36-38,328-336`；`Voxt/docs/behavior.md:45,68`）。别的应用下次刷新时应用墓碑（`actnowkit@v0.9.1/models/removed.go:119-142`；`Voxt/internal/models/manager.go:197-211`），所以它稍后才去掉认领（`Voxt/docs/behavior.md:71`）。台上的同系列应用、2.47 GB 和文件数是构造的；顺序、范围、删除条和失败是真的。

### 接下来

同一台 Mac 还有一份内存。两个应用怎样共用？

## Step 5 · 装之前先腾地方

> **一句话：** 一个应用给模型用的上限，是 Mac 内存的 60% 再减去别的应用占用的；一次加载放不下时，它先卸掉自己闲了 60 秒的模型（大的先），再问别的应用，等一小会儿然后照样加载。

### 图上是什么

- 一台 16 GB 的 Mac；小队上限是 60%，9.6 GB。同系列应用占了 2.5 GB，所以 Voxt 的上限是 9.6 − 2.5 = 7.1 GB。
- Voxt 自己占着 5.0 GB，还想装 2.47 GB 的模型：5.00 + 2.47 = 7.47，比上限多 0.37 GB。
- Voxt 卸掉自己闲着的 1.20 GB 模型（大的先）：7.47 − 1.20 = 6.27，低于 7.1。
- 如果还不够，Voxt 给别的应用发一个要内存的通知，等 1 秒，然后照样加载；模型要 60 秒没人用才算闲着。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 60% | 小队能用的那部分物理内存（`famruntime.FamilyCap`） |
| 9.6 GB | 构造的 16 GB Mac 的 60% |
| 2.5 GB | 同系列应用已加载的模型（构造） |
| 7.1 GB | Voxt 的上限：小队上限减去同系列的字节 |
| 2.47 GB | Voxt 要装的模型，来自第 11 章第 3 步 |
| 0.37 GB | 5.00 + 2.47 超出 7.1 的部分 |
| 1.20 GB、60 秒 | 构造的、被卸掉的闲着模型，以及闲着的门槛 |

### 代码里

每个运行中的应用写一份运行时文件 `runtime/<bundle id>.json`，里面有 pid、预算、已加载的模型（仓库、版本、worker、字节数，闲着时还有 `idleSince`）和粘贴标记；每次变化都重写，退出时删除（`Voxt/internal/actnow/runtime.go:1-13,256-297`；`Voxt/docs/architecture.md:247`）。`Budget` 是 `famruntime.Budget(0, famruntime.FamilyCap(physical), famruntime.OthersLoadedBytes(dir, bundleID))`（`runtime.go:122-124`），小队上限和闲着规则来自规范：物理内存的 60%，闲着 60 秒（`Voxt/docs/behavior.md:76`）。`Reserve` 算 `need = bytes - (Budget() - othersOf(id))`；大于 0 时，把自己闲了 `UnloadIdleAfter` 的模型按字节从大到小卸掉，最多等 3 秒让它们退出；还不够就发 `famruntime.RequestMemory`，等 1 秒，然后照样加载（`runtime.go:130-177`）。`OnMemory` 回应别的应用的请求时，只卸闲了 60 秒的模型；正在用的不动（`runtime.go:202-238`；`Voxt/docs/behavior.md:76`）。台上的 16 GB、2.5 GB、5.0 GB 和 1.2 GB 是构造的；60%、60 秒、等 1 秒、大的先和「照样加载」是真的。

### 接下来

内存是一份共用的资源，剪贴板是另一份。

## Step 6 · 一个剪贴板，两个应用

> **一句话：** 每个应用用剪贴板时都写下「正在粘贴」；另一个应用最多等这个标记 500 毫秒，然后照样粘贴，所以一次粘贴最多等 500 毫秒，之后两次粘贴可能重叠。

### 图上是什么

- 两份运行时文件，每个应用一份。
- 同系列应用正在粘贴，它的 `pasting` 是 `true`；Voxt 等着。
- 同系列在 500 毫秒内清掉标记时，Voxt 打开自己的 `pasting: true`，写剪贴板、发 ⌘V、恢复剪贴板，再清掉标记。
- 红线写出超时分支：满 500 毫秒，Voxt 照样粘贴，即使同系列的标记还是 `true`。
- 状态行和相位用同一份状态，两个标记都变成 false 之后，不会再显示「voxt 在粘」。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 500 毫秒 | 等别的应用粘完的最长时间（`famruntime.PasteWait`） |
| 一个标记 | 每个应用运行时文件里的 `pasting` |
| 三步 | 写剪贴板、发 ⌘V、恢复剪贴板 |

### 代码里

`Runtime.Paste` 先用小队文件夹和 bundle id 调 `famruntime.WaitPasting`，把 `pasting` 设成 true 并写运行时文件，运行粘贴函数，再清掉标记并重写（`Voxt/internal/actnow/runtime.go:240-254`）。`WaitPasting` 每 20 毫秒看一次，到 `PasteWait` = 500 毫秒而对方标记还在时返回 `false`（`actnowkit@v0.9.1/runtime/runtime.go:259-286`）；`Paste` 不看这个返回值，照样粘贴，所以超时后两次粘贴可能重叠。粘贴函数就是平常那条路：写剪贴板、发 ⌘V，`textio.paste` 返回后恢复剪贴板（`Voxt/docs/behavior.md:76`）。台上的同系列应用和时间线是构造的；标记、500 毫秒上限和剪贴板三步是真的。

### 图上没有的

图上不画小队的快捷键冲突检查、共享的语言和代理设置、换模型文件夹，以及两个应用之间的下载分段锁；这些留在 `Voxt/docs/behavior.md` §3.19–3.29 和 `actnow` 包里。

### 接下来

共用模型库和剪贴板这条线到这里结束。第 33 章第 1 步打开脚本读历史的那扇门：一根本机管道，权限 0600，不走网络；开关默认关着，关着时命令以 3 退出。
