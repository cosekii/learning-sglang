## Step 1 · 两个应用，两个文件夹

> **一句话：** 启动时 voxt 读 `ActNow/settings.json`；如果 `models.root` 没设且 voxt 跟随共享设置，它把 sister 同一块盘上的快照硬链接进 `SGLang Omni/models/`，再把 `models.root` 写在那里——存一份 2.47 GB 的快照，不是两份各 2.47 GB、共 4.94 GB。

### 图上是什么

- `ActNow` 是共享家族文件夹的名字；共享它的应用叫 ActNow 应用。两个 ActNow 应用 `voxt`（语音输入）和 `sister`（另一个 ActNow 应用）共用这台 Mac。台上用短 ID `voxt`、`sister`；`voxt.json`、`sister.json` 在代码里是 `<bundle id>.json`。
- `~/Library/Application Support/ActNow/` 放它们的协调记录：`settings.json`（共享设置，含 `models.root`）、各应用的认领（`models/claims/voxt.json`、`sister.json`）、`models/removed.json`，以及各应用的运行时文件（`runtime/voxt.json`、`sister.json`，记着内存用的已加载模型和 `pasting` 标记）。`~/Library/Application Support/SGLang Omni/models/` 放模型文件。
- 模型身份是仓库加精确版本：`mlx-community/Qwen3-ASR-1.7B-8bit @ a8379a2`（固定版本 `a8379a2e…` 的 7 位前缀）。`refs/main` 指向 `a8379a2`，`snapshots/a8379a2/` 是这个版本的文件，`blobs/` 放文件内容。同一个仓库换一个版本就不是这个固定模型。
- 每次启动 voxt 打开 `ActNow/`、读 `settings.json` 并检查：`models.root` 没设、voxt 用共享设置、文件夹格式受支持（不是更新版）。已经设了路径、格式更新、或 voxt 用自己的设置，就跳过 Gather。
- 检查通过时，Gather 把 sister 同一块盘上的快照硬链接进 `SGLang Omni/models/`（同一个文件的另一个名字，下载 0 字节），再把 `models.root` 写成这个文件夹。`voxt` 和 `sister` 读同一份快照：存一份 2.47 GB；两份各 2.47 GB，共 4.94 GB。
- 这台 Mac 有三条共用的线：磁盘是 `SGLang Omni/models/` 里的快照；内存是 `runtime/voxt.json`、`runtime/sister.json` 记着的已加载模型；剪贴板是同一批运行时文件里的 `pasting` 标记。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 2.47 GB | 第 11 章第 3 步那个目录任务：模型的九个文件加 VAD 的两个 |
| 4.94 GB | 两份各 2.47 GB，共 4.94 GB（用同一个大小构造） |
| 0 B | Gather 下载的字节：sister 的快照在同一块盘上用硬链接过来 |
| `a8379a2` | `mlx-community/Qwen3-ASR-1.7B-8bit` 固定版本 `a8379a2e…` 的 7 位前缀；`refs/main` 指向它 |

### 代码里

小队文件夹默认是 `~/Library/Application Support/ActNow`（`Voxt/internal/actnow/actnow.go:83-92`），不用 1.x 的旧布局。它的记录见 `Voxt/docs/architecture.md:346`：`family.json`、`apps/<bundle id>.json`（名片）、`models/claims/<bundle id>.json`、`models/removed.json`、`runtime/<bundle id>.json` 和共享的 `settings.json`。模型库是 `$HUB`，默认 `~/Library/Application Support/SGLang Omni/models`（`Voxt/internal/models/hub.go:106-114`；`Voxt/internal/actnow/library.go:1-5`），用 Hugging Face 布局 `models--<owner>--<name>/{blobs,snapshots/<commit>,refs}`；运行时从 `snapshots/<commit>` 加载（`Voxt/docs/architecture.md:345`）。台上画了 `refs/main → a8379a2 → snapshots/a8379a2/ → blobs/`，也点名了协调记录；`family.json`、`apps/<bundle id>.json` 名片和其他认领没有画。应用每次启动都会写名片，版本、快捷键、能力或模型文件夹变了也重写（`Voxt/internal/actnow/manifest.go:1-5,108-117`）。Voxt 参与的共享键是 `general.language`、`network.proxy`、`network.hfEndpoints` 和 `models.root`（`Voxt/internal/actnow/shared.go:19-25`）。

启动时 `openFamily` 调用 `actnow.Open`：确保小队文件夹和 `family.json` 存在，读 `settings.json`，并决定 `$HUB`——跟随家族且 `models.root` 已设时用它，否则用 Voxt 自己的 `~/Library/Application Support/SGLang Omni/models`（`Voxt/internal/actnow/actnow.go:83-92,142-152`；`Voxt/internal/models/hub.go:106-114`）。之后 `startFamily` 在后台跑；第一次用家族协议启动的迁移做完后，调用 `gatherModels`（`Voxt/family.go:77-108`）。`gatherModels` 在三种情况下什么都不做：`models.root` 已经设了、小队文件夹的格式比这个 Voxt 认识的更新（`family.json` 的规范版本更新时 `ReadOnly` 标志为真，Voxt 不往里写；`Voxt/internal/actnow/actnow.go:103-110`）、或 Voxt 不跟随 `models.root`（`Voxt/family.go:60-72`）；`models.root` 的跟随标志在用户给 Voxt 单独设了值时为 `false`，没有写标志算跟随（`Voxt/internal/settings/family.go:46-50`；`Voxt/internal/actnow/actnow.go:142-152`）。

否则 `models.Manager.Gather` 先确保 hub 存在，把别的应用认领的模型从它们各自的库里（认领的目录为空时算家族的旧默认库 `ActNow/models/hub`）硬链接进 `SGLang Omni/models`，且只接受同一块盘上的库（`sameDisk` 调 `models.SameVolume`；`Voxt/family.go:70`；`Voxt/internal/models/claims.go:162-191,193-204`）。然后经 `commit` 写入 `settings.json: models.root = <Voxt hub>`（`Voxt/family.go:71`）。哪些输入会写 `models.root`、哪些没有认领也照写、哪些会挡住，见第 3 步的五种情况。`models.root` 指向这个文件夹后，跟随它的应用在下次启动时读这个文件夹并使用它；哪个应用用哪个模型仍由认领条决定（第 2 步）。这是格式检查，不是 Unix 写权限检查：格式受支持的文件夹若写入被拒，`ReadOnly` 仍为假，Gather 会尝试并失败，同样不写 `models.root`、下次启动再试。台上两个应用、短 ID `voxt`／`sister` 是构造的；路径、默认值、HF 布局、版本、格式规则和 2.47 GB 的目录大小是真的。

### 接下来

一个应用已经认领了这个模型，另一个怎样不下载就读取同一份快照？

## Step 2 · 认领条说「我要用」

> **一句话：** 认领条是一张记录，说某个应用要用这个模型；同一个仓库和版本已经在磁盘上时，voxt 从网络读 0 字节，显示「由 sister 安装」，用户选「直接使用」时才往 `ActNow/models/claims/voxt.json` 写下自己的认领。

### 图上是什么

- `SGLang Omni/models/` 里已经有 `Qwen3-ASR-1.7B-8bit` 的快照 `a8379a2`；`refs/main → a8379a2 → snapshots/a8379a2/ → blobs/`，磁盘上 2.47 GB，只下过一次。`voxt` 读这份快照。
- `ActNow/models/claims/sister.json` 说 sister 要用它；这张认领是 sister 安装模型时写的。
- `voxt` 核对仓库和精确版本 `a8379a2`，在磁盘上找到快照，从网络读 `0 B`。Voxt「语音模型」列表这一行的模型卡写「由 sister 安装」。
- 点「直接使用」后，`voxt` 写 `ActNow/models/claims/voxt.json`，来源是 `reused`。两张认领现在都指向同一份快照；只去掉 voxt 的认领是第 4 步「只删本应用」那条路。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 0 B | 同一个仓库和精确版本已在磁盘上时，从网络什么都不用读 |
| 2.47 GB | 已经在盘上的字节；第二个应用不再加一份 |
| 两张认领 | `voxt.json` 和 `sister.json` 都指向同一份快照 `a8379a2` |

### 代码里

认领在 `ActNow/models/claims/<bundle id>.json`；`Use` 以来源 `reused` 认领已装的模型，`Migrate` 以 `migrated` 认领（`Voxt/internal/models/claims.go:57-78`）。认领时写入模型的仓库、版本和来源（`claims.go:262-283`）。Voxt 的模型管理每次刷新读目录、墓碑列表和所有认领，再只留下适用于 Voxt 的（`Voxt/internal/models/manager.go:197-211`）。别的应用声明过的模型显示为「由那个应用安装」；点「直接使用」才归 Voxt 用（`Voxt/docs/behavior.md:43,67`）。只去掉 Voxt 的认领、而另一个应用还认领或加载着模型，是第 4 步「只删本应用」那条路（`Voxt/docs/behavior.md:68,71`；`claims.go:25-55`）。台上的卡片文字、短 ID 和 0 字节分支结果是真的；应用名是构造的。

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

> **一句话：** 在 Voxt 里，两条删除路都先请求卸载；「只删本应用」只删 `voxt.json`，`sister.json` 还认领就留下快照；「所有应用一起删」删掉 `voxt.json` 和快照、写 `removed.json`，sister 下次刷新读到后去掉认领。

### 图上是什么

- `START` 是这台 Mac 上的共用状态：`ActNow/models/claims/` 里 `voxt.json ✓`、`sister.json ✓`，`SGLang Omni/models/` 里是 `Qwen3-ASR-1.7B-8bit @ a8379a2` 的快照 `a8379a2`，2.47 GB。在 Voxt 里两个操作是「只删本应用」和「所有应用一起删」；两边都先请求卸载。
- 卸载：闲着的 worker 马上停；忙的 worker 退役，等最后一次用完再停。卸载请求不等忙的 worker：存储删除照常进行，退役的 worker 用完最后一次再停。它在存储删任何东西之前先跑（`Voxt/internal/local/library.go:72-79`；`Voxt/internal/omni/runtime.go:249-265`）。
- `只删本应用 · 从 Voxt 移除`：voxt 删 `ActNow/models/claims/voxt.json`；`sister.json` 还认领，所以快照 `a8379a2` 留在 `SGLang Omni/models/`，什么都没删。
- `所有应用一起删 · 删除所有应用`，按顺序：voxt 删 `ActNow/models/claims/voxt.json`；删掉快照 `a8379a2`（2.47 GB，sister 还在用也删）；把删除条写进 `ActNow/models/removed.json`；sister 下次刷新读到它，去掉 `sister.json`，卡片提示下次加载前要重新下。
- 单独的 `忙` 情况：这里的锁是 `$HUB/.locks/models--…/` 下按仓库分的家族锁，不是整个模型库的锁。如果 sister 正在下载这个仓库、占着这个仓库的共享下载锁，voxt 申请这个仓库的独占删除锁会收到 `BusyError`；`voxt.json` 恢复，快照 `a8379a2` 不变，也不写 `removed.json`。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 两种范围 | 只删本应用只删 `voxt.json`；所有应用一起删会把快照也删掉（别人在用也删） |
| 2.47 GB | 按范围留下或删掉的快照 |
| 一份快照 | `SGLang Omni/models/` 里的 `snapshots/a8379a2/`，对应 `Qwen3-ASR-1.7B-8bit @ a8379a2` |
| 一张删除条 | `ActNow/models/removed.json` 给别的应用记下这次所有应用删除 |

### 代码里

两条路都先请求卸载：`Library.Delete` 先调 `Openers.Unload`，再调 `models.Manager.Delete`（`Voxt/internal/local/library.go:72-79`）；`omni.Runtime.Unload` 把这个模型的服务从活跃表里拿掉，经 `drain` 退役——没人用就马上停，有人用就等用完再停（`Voxt/internal/omni/runtime.go:249-265`）。`Store.Delete` 按规范 §7.6 第 1 步（`actnowkit@v0.9.1/models/decide.go:185-241`）：先去掉 Voxt 的认领；不等待地申请这个仓库的独占锁（`TryLockRepo(..., family.Exclusive, ...)`；`decide.go:203-217`）；只删本应用、别的应用还在用时直接返回，文件留着；否则用 `DeleteSnapshot` 删快照；然后，所有应用一起删且还有别的使用者时，才用 `AddTombstone` 写 `ActNow/models/removed.json`（`decide.go:228,234-238`）。下载持有这个仓库的共享锁（`actnowkit@v0.9.1/hfhub/download.go:106-118`），所以独占删除请求马上失败，返回 `*fammodels.BusyError`；Voxt 的认领恢复（`Voxt/internal/models/claims.go:36-38,328-336`；`Voxt/docs/behavior.md:45,68`）。别的应用下次刷新时应用墓碑（`actnowkit@v0.9.1/models/removed.go:119-142`；`Voxt/internal/models/manager.go:188-211`），所以它稍后才去掉认领并显示「重新下载」卡（`Voxt/docs/behavior.md:71`）。台上的 sister 应用和 2.47 GB 是构造的；卸载顺序、两种范围的差别、路径、删除条、失败和锁的作用域是真的。

### 接下来

同一台 Mac 还有一份内存。两个应用怎样共用？

## Step 5 · 装之前先腾地方

> **一句话：** Voxt 的软目标是 Mac 内存的 60% 再减去 sister 已加载的；加载 `Qwen3-ASR-1.7B-8bit @ a8379a2` 放不下时，Voxt 先卸自己闲了 60 秒或更久的模型（大的先），写自己的运行时文件；还不够就问 sister、等 1 秒，然后照样加载。

### 图上是什么

- 内存这条线由 `voxt` 和 `sister` 分别写进 `ActNow/runtime/voxt.json` 和 `ActNow/runtime/sister.json`。在一台构造的 16 GB Mac 上，软目标是 60% = 9.6 GB。
- `voxt` 读 `ActNow/runtime/sister.json`，看到 sister 占着 2.5 GB，所以自己的预算是 9.6 − 2.5 = 7.1 GB。
- `voxt` 自己占着构造的 5.0 GB，其中有一条 1.20 GB 的闲着部分用虚线框画在这根条里（`unused 1.2`）；它想加载 `Qwen3-ASR-1.7B-8bit @ a8379a2`：Reserve 输入 2.47 GB。5.00 + 2.47 = 7.47，比预算多 0.37 GB。
- `voxt` 挑出自己闲着 60 秒或更久的模型，先卸最大的，卸掉 1.20 GB：5.00 − 1.20 + 2.47 = 6.27 ≤ 7.10。它把 6.27 GB 写进 `ActNow/runtime/voxt.json`。
- 如果还不够，`voxt` 让 sister 卸掉闲着的模型，等 1 秒，然后照样加载：60% 是软协调目标，不是硬上限。正在用的模型留着。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 60% | 小队能用的那部分物理内存（`famruntime.FamilyCap`）；软目标 |
| 9.6 GB | 构造的 16 GB Mac 的 60% |
| 2.5 GB | sister 已加载的模型，从 `ActNow/runtime/sister.json` 读到（构造） |
| 7.1 GB | Voxt 的预算：软目标减去 sister 已加载的字节 |
| 5.0 GB | Voxt 已加载的模型，包含构造的 1.20 GB 闲着模型 |
| 2.47 GB（Reserve 输入） | 主模型 `Size()`，`2,467,856,503 B` ≈ 2.47 GB；第 11 章任务总数是 `2,467,856,503 B + 1,238,323 B = 2,469,094,826 B` ≈ 2.47 GB，加载后的运行时字节也可能不同 |
| 0.37 GB | 5.00 + 2.47 超出 7.1 的部分 |
| 1.20 GB、60 秒 | 构造的、被卸掉的闲着模型，以及闲着的门槛 |

### 代码里

每个运行中的应用写一份运行时文件 `runtime/<bundle id>.json`（台上叫 `ActNow/runtime/voxt.json`、`sister.json`），里面有 pid、预算、已加载的模型（仓库、版本、worker、字节数，闲着时还有 `idleSince`）和粘贴标记；每次变化都重写，退出时删除（`Voxt/internal/actnow/runtime.go:1-13,256-297`；`Voxt/docs/architecture.md:247`）。`Budget` 是 `famruntime.Budget(0, famruntime.FamilyCap(physical), famruntime.OthersLoadedBytes(dir, bundleID))`（`runtime.go:122-124`），小队上限和闲着规则来自规范：物理内存的 60%，闲着 60 秒（`Voxt/docs/behavior.md:76`）。`Reserve` 算 `need = bytes - (Budget() - othersOf(id))`；大于 0 时，把自己闲了 `UnloadIdleAfter` 的模型按字节从大到小卸掉，最多等 `ownWait`（3 秒）让它们退出；还不够就发 `famruntime.RequestMemory`，等 1 秒，然后照样加载（`runtime.go:130-177`）。等完又回来照样加载，正是 60% 是软目标而不是操作系统硬上限的原因。`OnMemory` 回应别的应用的请求时，只卸闲了 60 秒的模型；正在用的不动（`runtime.go:202-238`；`Voxt/docs/behavior.md:76`）。`Reserve` 是 Voxt 加载前调用的那一步；这里的 `bytes` 是主模型的 `Size()`，不是下载任务总数，也不是实测内存。台上的 16 GB、2.5 GB、5.0 GB 和 1.2 GB 是构造的；60%、60 秒、等 1 秒、大的先和「照样加载」是真的。

### 接下来

内存是一份共用的资源，剪贴板是另一份。

## Step 6 · 一个剪贴板，两个应用

> **一句话：** 每个应用在自己的运行时文件里写 `pasting` 标记；正常那次 sister 在 500 毫秒前清掉标记，voxt 粘贴、恢复旧剪贴板、清掉标记；超时那次满 500 毫秒 voxt 照样粘贴，两次写入和恢复可能重叠，最终剪贴板不由这条规则决定。

### 图上是什么

- 剪贴板这条线用 `ActNow/runtime/voxt.json` 和 `ActNow/runtime/sister.json`；每个应用各自往自己的文件里写 `pasting` 标记。
- `A · 正常那次`：sister 的 `pasting` 是 `true`，voxt 读 sister 的运行时文件，最多等 500 毫秒。sister 在 500 毫秒前清掉标记；voxt 写自己的 `pasting: true`，把临时文字写进剪贴板，发 ⌘V，恢复旧剪贴板，再清掉自己的标记。正常结果：剪贴板恢复，两个标记都是 false。
- `B · 超时那一次`（同样两个文件，单独一次运行）：满 500 毫秒时 sister 的 `pasting` 还是 `true`；voxt 写自己的 `pasting: true`，照样粘贴。两边都写并恢复剪贴板，所以两次粘贴可能重叠；最终剪贴板和粘出的文字不由这条规则决定。

### 代入图上的数

| 数 | 意思 |
|---|---|
| 500 毫秒 | 等别的应用粘完的最长时间（`famruntime.PasteWait`） |
| 每个应用一个标记 | `ActNow/runtime/voxt.json` 和 `sister.json` 里的 `pasting` |
| 三步 | 写剪贴板、发 ⌘V、恢复剪贴板 |
| 两次运行 | A：sister 在 500 毫秒前清掉；B：满 500 毫秒超时 |

### 代码里

`Runtime.Paste` 先用小队文件夹和 bundle id 调 `famruntime.WaitPasting`，把 `pasting` 设成 true 并写运行时文件，运行粘贴函数，再清掉标记并重写（`Voxt/internal/actnow/runtime.go:240-254`）。`WaitPasting` 每 20 毫秒看一次，到 `PasteWait` = 500 毫秒而对方标记还在时返回 `false`（`actnowkit@v0.9.1/runtime/runtime.go:259-286`）；`Paste` 不看这个返回值，照样粘贴，所以在 B 那次超时后两次粘贴可能重叠。粘贴函数就是平常那条路：写剪贴板、发 ⌘V，`textio.paste` 返回后恢复剪贴板（`Voxt/docs/behavior.md:76`）。台上的 sister 应用和两次运行是构造的；每个应用自己的文件路径、标记、500 毫秒上限和剪贴板三步是真的。

### 图上没有的

图上不画小队的快捷键冲突检查、共享的语言和代理设置、换模型文件夹，以及两个应用之间的下载分段锁；这些留在 `Voxt/docs/behavior.md` §3.19–3.29 和 `actnow` 包里。

### 接下来

共用模型库和剪贴板这条线到这里结束。下一章就绪的附录第 37 章走另一条线：一个 tag 怎样构建 Voxt、给它签名和公证，再把文件放进草稿发布。
