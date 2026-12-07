## Step 1 · 一个 tag 启动一次发布

> **一句话：** 一个 `voxt-vX.Y.Z` tag 启动构建，版本号必须是 X.Y.Z，而且比所有 `voxt-v` tag 都新。

### 图上是什么

- 先只有那颗 tag：`voxt-v2.1.0`，是构造的例子。后面没有 beta，因为正式 tag 只有 `X.Y.Z`（`docs/release.md:44`）。
- 两项检查依次亮起。第一项看格式：正好三个数字，不带 `-beta`（`voxt-release.yaml:100-110`）。第二项看比较：版本号要比其他所有 `voxt-v` tag 都新，包括 Swift 1.x 的 tag（`docs/release.md:44`；`voxt-release.yaml:78-79,112-115`）。
- 失败的 tag 可以删掉、再推同一个版本；所以检查的是「比所有 tag 新」，不是「和所有 tag 不同」（`docs/release.md:44`）。
- 两项都过，GitHub 的 macOS runner 框才开始。一条命令构建 app，tag 的版本号被写进 `mygo.json` 和两个 `Info.plist`（`docs/release.md:43-45`）。构建只发 Apple 芯片，macOS 15 起（`docs/release.md:37`）。

### 代码和文档里

工作流由 `voxt-v*` tag 触发（`voxt-release.yaml:25`）。解析这一步去掉 `voxt-v`，拒绝不是 `X.Y.Z` 的版本，再用完整的 fetch 和所有 `voxt-v` tag 比较（`:78-79,100-115`）。只有 tag，或从 main 签名的 nightly／beta 运行，才进发布环境（`:57-66`）。tag 的版本号在构建前写进 app 的版本文件（`docs/release.md:45`）。发出去的 app 只有 arm64，最低 macOS 15.0（`docs/release.md:37,43`）。

### 接下来

tag 已经在云端的一台 Mac 上启动了构建。第 2 步打开它产出的那个包。

## Step 2 · 包里装了什么

> **一句话：** app 里装着 Go 应用、Swift helper 和语音运行时；模型权重之后才下载，不装进包。

### 图上是什么

- app 框按三行形成：Go + MyGo 的应用、Swift helper、语音运行时（`docs/release.md:29-35`）。
- 运行时这一行里有两个服务器，一个做语音识别、一个做语音活动检测，还有它们的库和 `mlx.metallib`（`docs/release.md:35`）。Metal 文件不是代码，由 app 的签名当作资源封住（`docs/release.md:37`）。
- 另起一张卡说明不在包里的东西：模型权重。app 第一次用到时才下载，放进模型库，别的应用也能共用（`docs/release.md:37`；第 11 章第 1 步）。
- 大小来自文档里的 `0.1.0-beta.1` 构建：app 280 MB，dmg 45 MB（`docs/release.md:29`）。它们只属于那次构建，不是每个版本。

### 代码和文档里

`docs/release.md:29-37` 列出包里的东西：`MacOS/VoxtNew`、`Resources/helper/voxtnew-helper`，以及运行时的 `qwen3_asr_server`、`silero_vad_server` 的第二个副本、各个 dylib 和 `mlx.metallib`。它也写清 entitlement：app 和 helper 带 `audio-input`，运行时保留它原来的（没有），`mlx.metallib` 由 app 的签名封住。模型文件不在 app 里；用户把它下到 `$HUB`，默认就是共用的模型库（`docs/release.md:37`）。280 MB 和 45 MB 是 `0.1.0-beta.1` 的测量（`docs/release.md:29`）。

### 接下来

包已经构建好。第 3 步看它要经过什么，才允许别人下载。

## Step 3 · 签名、公证、检查

> **一句话：** 每段可执行文件都签名，app 再拿去公证并 staple，最后有脚本逐项检查；不带 tag 的构建不签名。

### 图上是什么

- 第 1 个框是签名：每一段可执行文件都拿到 Developer ID 签名、hardened runtime 和时间戳（`docs/release.md:45,252`）。
- 第 2 个框是公证：app 交给 Apple 的公证服务，再把凭据 staple 回 app（`docs/release.md:19,252`）。
- 第 3 个框是检查：签名、entitlement、运行时能否从 app 里启动、hardened runtime、Team、公证后的 Gatekeeper、staple 和更新清单（`docs/release.md:20-21,252`）。这里失败就停在发布之前，什么都不发。
- 页脚是另一条路：不带 tag 的运行照样构建，但用 `release-verify.sh ad-hoc`，不签名、不公证。它的 dmg 只能在 系统设置 → 隐私与安全性 → 仍要打开 里打开，产物留 14 天（`docs/release.md:63`）。

### 代码和文档里

`scripts/release.sh` 编译 helper 和 Omni 运行时，把它们放进 app，用 `go tool mygo build` 给每个嵌套的可执行文件、库和 framework 签名（hardened runtime、时间戳），做出 dmg；带 `--notarize` 时再公证并 staple（`docs/release.md:7,17-21`）。随后 `scripts/release-verify.sh` 检查签名、entitlement、运行时文件在不在、能不能从 app 里启动、hardened runtime、Team、公证后的 Gatekeeper、staple 和清单（`docs/release.md:20-21,252`）。工作流跑的是 `release.sh --notarize`，只有 `release-verify.sh developer-id` 全部通过才继续（`docs/release.md:45`）。不带 tag 的运行改用 `release-verify.sh ad-hoc`，dmg 作为 artifact 留 14 天（`docs/release.md:63`）。

### 接下来

包检查完了。第 4 步把它放进草稿，并看「发布」到底做了什么。

## Step 4 · 先草稿，再发布

> **一句话：** 文件先进草稿 Release；点发布就是推送，因为更新源就是这个 Release 本身。

### 图上是什么

- 草稿列出一次发布带的全部文件：dmg、给 1.x 更新器和 Homebrew 的 app ZIP、签名的 tar.gz、增量、更新清单和各个 `.sha256`（`docs/release.md:45`）。这时还没公开。
- feed check 按 app 的规则读更新源，确认它解析到的就是刚发布的版本、清单是这个版本的签名清单、tar.gz 能下载（`docs/release.md:48`；`voxt-update-feed-check.yaml:25-45`）。
- 点发布就是推送：更新源就是这个 GitHub Release 本身，没有第二步。装着这个更新源的 app，下次检查就看到新版本（`docs/release.md:47`）。
- 撤回就是把 Release 改回草稿或删掉。更新源立刻退回上一个正式版；已经装上新版的 app 不会降级，要修就发一个更高的版本（`docs/release.md:49`）。

### 代码和文档里

草稿 Release 的文件是 `Voxt-X.Y.Z-arm64.dmg`、`Voxt-X.Y.Z-macOS.zip`、签名的 tar.gz、增量和 `update-darwin-arm64.json`，每个都有 `.sha256`（`docs/release.md:45`）。更新源检查是一个独立工作流，按 app 的规则解析更新源，装了新版的 app 看不到它就失败，要马上处理（`docs/release.md:48`；`voxt-update-feed-check.yaml:3-7,39-45`）。更新源是 Release 自己的 `update-darwin-arm64.json`，所以发布就是整个分发步骤（`docs/release.md:47,136-138`）。撤回和不降级写在 `docs/release.md:49`。发布时也会跑 feed check 和真实安装测试（`docs/release.md:48,156-159`）。

### 接下来

发布已经公开。第 5 步看三个频道怎样决定谁收到哪个版本。

## Step 5 · 三个频道

> **一句话：** 正式版、beta 和 nightly 都取版本号最高的、绝不往下；只有打开 beta 的人收到 beta。

### 图上是什么

- 正式版：来自 tag，构造例子里是 `2.1.0`，给所有人（`docs/release.md:41-47`）。
- beta：每次改动 Voxt 或 MLX 的 main 合入构建一个。版本是 `mygo.json` 的补丁号加一，再加 `-beta.YYYYMMDD.N`，所以构造的 `2.0.4-beta.1` 比 `2.0.3` 新、比下一个正式版旧（`docs/release.md:123`）。只有打开 beta 开关的人收到；只留最新 5 个 prerelease，更早的删掉（`docs/release.md:123,145-146`）。
- nightly：每天 12:34 UTC（北京 20:34），版本 `X.Y.Z-nightly.YYYYMMDD`，签名并公证但不建 Release，dmg 留 14 天（`docs/release.md:67-77`；`voxt-nightly.yaml:18`）。它像正式版一样签名、公证，但它是测试构建，不是公开版本。
- 共同规则：取版本号最高，不看发布时间；绝不降级；未登录的检查每次一到两个 GitHub 请求，上限每个 IP 每小时 60 次；第一个正式版之前更新源是 404，app 显示已是最新（`docs/release.md:145-150`）。

### 代码和文档里

正式版和 beta 的对照表在 `docs/release.md:138-146`：版本号、更新源地址、谁会收到。beta 由 `voxt-beta.yaml` 在每次符合条件的合入时构建，补丁号加一、再拼上运行序号（`docs/release.md:123`）。nightly 是 `voxt-nightly.yaml`，定时 `34 12 * * *`，用清单里的版本加 `-nightly.YYYYMMDD`，产物留 14 天（`:18`；`docs/release.md:67-69`）。更新源通过 GitHub API 找版本号最高的 `voxt-v` Release，不看发布时间；未登录的调用每个 IP 每小时 60 次；缺少正式版更新源就是 `mygo.ErrNotPublished`，显示成已是最新（`docs/release.md:147-150`）。自测里等 75 秒，是因为 GitHub 会把未登录的 release 列表缓存最多 60 秒（`docs/release.md:159`）。

### 接下来

整条路就是这样：一个 tag、一个包、一次签名、一份草稿、一次发布，再加上三个只往上走的频道。app 看到发布之后怎样更新，是第 11 章第 6 步。
