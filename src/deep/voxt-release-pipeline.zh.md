## Step 1 · 一个构建，很多 Mac

> **一句话：** 一个构建同时到达很多 Mac，而装好的 app 收不回来，所以风险就在更新这条路本身。

### 图上是什么

- 新构建 `Voxt 2.1.3` 是构造的。它只构建、封好一次，然后同一个 app 送到很多 Mac。
- 每个 app 都在一个更新地址找新版本。这个地址写在 app 里，服务端以后改不了写错的地址（`docs/release.md:136-138,152`）。
- 地址写错时，装好的 app 问错地方，下一个版本不会来。服务端收不回这些 app；只能让用户重新下载。
- 页脚点名文档里的失败：`2.1.1` 和 `2.1.2` 带的是旧地址，所以那些 app 一直显示已是最新，用户只能手动装一个新版本（`docs/release.md:152`）。
- 舞台最后落到本章的问题：一个 tag 怎样变成别人 Mac 上的安全新版本？

### 代码和文档里

`docs/release.md:136-138` 说更新源就是 Release 自己的 `update-darwin-arm64.json`，app 的更新器通过 GitHub 找到它。`docs/release.md:152` 记录 `2.1.2` 及更早的版本写的是另一个已经失效的地址，所以它们看不到这些 Release。`docs/release.md:149` 说更新只往更高的版本走，所以撤回不会让已装的 app 降级。`2.1.3` 是构造的例子；卡住的 `2.1.1 / 2.1.2` 来自文档。

### 接下来

第 2 步从开头讲起：一个 tag。

## Step 2 · 一个 tag 启动构建

> **一句话：** tag 给一个提交起名字；正式 tag 的 `X.Y.Z` 版本要比所有稳定的 `X.Y.Z` tag 都新。

### 图上是什么

- tag 是钉在一个提交上的名字。例子是 `voxt-v2.1.3`。
- 检查 1：`voxt-v` 后面正好是 `X.Y.Z`，没有 `-beta`（`docs/release.md:44`；`voxt-release.yaml:100-110`）。
- 检查 2：它比所有稳定的 `X.Y.Z` `voxt-v` tag 都新。beta tag 被过滤掉，不参与比较；Swift 1.x 的 tag 要算（`docs/release.md:44`；`voxt-release.yaml:78-79,112-115`）。
- 失败的 tag 可以删掉、再推同一个版本；所以规则是「比所有 tag 新」，不是「和所有 tag 不同」（`docs/release.md:44`）。
- 两项都过，GitHub 的 macOS runner 构建 app，把 tag 的版本写进 `mygo.json` 和两个 `Info.plist`（`docs/release.md:43-45`）。构建只发 Apple 芯片，macOS 15 起（`docs/release.md:37`）。

### 代码和文档里

工作流由 `voxt-v*` tag 触发（`voxt-release.yaml:25`）。解析这一步去掉 `voxt-v`，拒绝不是 `X.Y.Z` 的版本，再用完整的 fetch 和所有 `voxt-v` tag 比较，版本排序包括 1.x 的 tag（`:78-79,100-115`）。只有 tag，或从 main 签名的 nightly／beta 运行，才进发布环境（`:57-66`）。tag 的版本号在构建前写进 app 的版本文件（`docs/release.md:45`）。发出去的 app 只有 arm64，最低 macOS 15.0（`docs/release.md:37,43`）。

### 接下来

tag 已经在云端的一台 Mac 上启动了构建。第 3 步打开它产出的那个文件夹。

## Step 3 · app 里装着什么

> **一句话：** app 文件夹里装着 Go 应用、helper 和语音运行时；模型权重之后才下载，不装进包。

### 图上是什么

- app 文件夹按三行形成：Go + MyGo 的应用、Swift helper、语音运行时（`docs/release.md:29-35`）。
- 运行时这一行里有两个语音服务器，一个做识别、一个做语音活动检测，还有它们的库和 `mlx.metallib`（`docs/release.md:35`）。Metal 文件由 app 的签名当作资源封住，不是代码（`docs/release.md:37`）。
- 另起一张卡说明不在里面的东西：模型权重。app 第一次用到时才下载，放进模型库，别的应用也能共用（`docs/release.md:37`；第 11 章第 1 步）。
- 大小来自文档里的 `0.1.0-beta.1` 构建：app 280 MB，dmg 45 MB（`docs/release.md:29`）。它们只属于那次构建，不是每个版本。

### 代码和文档里

`docs/release.md:29-37` 列出包里的东西：`MacOS/VoxtNew`、`Resources/helper/voxtnew-helper`，以及运行时的 `qwen3_asr_server`、`silero_vad_server` 的第二个副本、各个 dylib 和 `mlx.metallib`。它也写清 entitlement：app 和 helper 带 `audio-input`，运行时保留它原来的（没有），`mlx.metallib` 由 app 的签名封住。模型文件不在 app 里；用户把它下到 `$HUB`，默认就是共用的模型库（`docs/release.md:37`）。280 MB 和 45 MB 是 `0.1.0-beta.1` 的测量（`docs/release.md:29`）。

### 接下来

文件夹构建好了。第 4 步给里面的每个程序盖一个章。

## Step 4 · 把 app 封好

> **一句话：** 每个程序都拿到 Developer ID 的章、一个时间戳和锁住的运行时，换过的文件就冒充不了原件。

### 图上是什么

- app 先列出三个程序。每个程序都盖一个章：Developer ID，Apple 发给开发者的名字（`docs/release.md:45,252`）。
- 每个章带一个时间戳：这个程序是什么时候签的（`docs/release.md:45,252`）。
- 运行时是锁住的：hardened runtime 拒绝没有用同一个身份签名的代码，换掉一个文件就会坏（`docs/release.md:252`）。
- 白话卡把三样分开：章是 Developer ID，锁是 hardened runtime，时间是时间戳。它们都不是权限；权限下一步才讲。

### 代码和文档里

`scripts/release.sh` 给每个嵌套的可执行文件、库和 framework 签名，带 Developer ID、hardened runtime 和时间戳（`docs/release.md:7,17-21,252`）。`release-verify.sh` 之后会核对同一个签名和 hardened runtime（`docs/release.md:20-21,252`）。章的身份就是 Developer ID 证书；运行时的锁是 hardened-runtime 标记；时间戳来自 Apple 的时间戳服务（`docs/release.md:252`）。app 和 helper 还带 `audio-input` entitlement，但那是权限，第 5 步再讲（`docs/release.md:29-35`）。

### 接下来

app 封好了。第 5 步让 macOS 相信这个封好的 app。

## Step 5 · Apple 的凭据

> **一句话：** Apple 检查封好的 app 并发一张凭据，凭据被 staple 到 app 上，macOS 的门看过这张凭据才打开。

### 图上是什么

- 封好的 app 先交给 Apple 检查。这时它还没公开。
- 检查回来一张凭据。这一步叫公证：Apple 看过封好的 app，没发现问题（`docs/release.md:19,252`）。
- 凭据被 staple 到 app 上，所以离线时也跟着 app 走（`docs/release.md:252`）。
- Gatekeeper 是 macOS 的门，app 打开前它先读这张凭据（`docs/release.md:252`）。
- 发布前脚本会把 app 再核对一遍；「代码和文档里」列了其中一部分检查项（`docs/release.md:20-21,252`）。
- 页脚是另一条路：不带 tag 的运行照样构建，但用 `release-verify.sh ad-hoc`，不签名、没有凭据，dmg 只能在 系统设置 → 隐私与安全性 → 仍要打开 里打开（`docs/release.md:63`）。

### 代码和文档里

`docs/release.md:19-21,252` 给出顺序：签名、公证并 staple、再检查。`release-verify.sh` 在 `developer-id` 模式下核对签名、entitlement、Omni 服务器能否从 app 里启动、hardened runtime、Team、Gatekeeper（`source=Notarized Developer ID`）、staple 和清单等（`docs/release.md:252`）。不带 tag 的运行用 `ad-hoc` 模式，只打印 Gatekeeper 的结论、不要求通过，dmg 作为 artifact 留 14 天（`docs/release.md:63`）。

### 接下来

app 被信任了。第 6 步把文件放进一个 Release，看它经过哪些状态。

## Step 6 · 草稿 → 公开 → 已检查 → 已撤回

> **一句话：** 同一个 Release 对象先是私有草稿，点发布后公开，发布之后才检查，撤回则退回上一个正式版。

### 图上是什么

- 同一个 Release 对象按顺序换状态：私有草稿、点发布后公开、更新检查跑完、最后撤回。
- 在草稿状态，什么都还没公开，没有 app 看得到。
- 发布让它公开。只有带这个更新地址的 app 下次检查才看得到；带旧地址的 `2.1.1` 和 `2.1.2` 看不到（`docs/release.md:47,152`）。
- 更新检查在发布之后跑，因为由已发布的 Release 触发（`docs/release.md:48`；`voxt-update-feed-check.yaml:25`）。它读到同一个版本和签名清单。
- 撤回就是改回草稿或删掉：更新源退回上一个正式版。已装 `2.1.3` 的 app 留在 `2.1.3`；要修就发一个更高的版本（`docs/release.md:49`）。
- 页脚再写一次范围：`2.1.1` 和 `2.1.2` 用旧地址，看不到这个 Release。

### 代码和文档里

草稿 Release 的文件是 `Voxt-X.Y.Z-arm64.dmg`、`Voxt-X.Y.Z-macOS.zip`、签名的 tar.gz、增量和 `update-darwin-arm64.json`，每个都有 `.sha256`（`docs/release.md:45`）。发布就是分发步骤，因为更新源就是这个 Release（`docs/release.md:47`）。更新源检查由 `release: types: [published]` 触发，解析不到刚发布的版本就失败（`voxt-update-feed-check.yaml:3-7,25,39-45`；`docs/release.md:48,156`）。撤回和不降级写在 `docs/release.md:49,149`。旧地址的限制在 `docs/release.md:152`。

### 接下来

Release 要么公开、要么撤回。第 7 步看谁收到哪个构建、怎么收。

## Step 7 · 两个自动，一个手动

> **一句话：** 正式版和 beta 原地更新，nightly 要手动下载；自动更新只往更高的版本走。

### 图上是什么

- 正式版：来自 tag，构造例子里是 `2.1.3`，给所有带这个地址的人原地更新（`docs/release.md:41-47`）。
- beta：来自推到 main 的改动：改动 Voxt 或它的语音运行时文件（文件名不以 `.md` 结尾），或改动列出的工作流文件 `.github/workflows/voxt*.yaml` 或 `.github/workflows/mac-ci.yaml`（`voxt-beta.yaml:21-27`），只给打开 Beta 更新的人原地更新；运行时建在 MLX 上，MLX 是 Apple 的机器学习库（第 3 步）；只改 `.md` 文件的改动不算。工作流还会在 PR 改到 `voxt-beta.yaml` 本身时、以及手动启动时跑，手动启动和 main 一样签名（`voxt-beta.yaml:28-31`）；本步只跟自动的 main-push beta。版本是 `mygo.json` 的补丁号加一，再加 `-beta.YYYYMMDD.N`；构造的 `2.1.4-beta.20261207.1` 比 `2.1.3` 新、比下一个正式版旧（`docs/release.md:123,145-146`）。只留最新 5 个 prerelease（`docs/release.md:123`）。
- nightly：不在更新源里。它是作为 artifact 留 14 天的 dmg 和 `.sha256`，要你自己下载、自己安装。回正式版就装正式版的 dmg（`docs/release.md:65-77`）。
- 自动更新的规则：取版本号最高，不看发布时间，也绝不往下（`docs/release.md:147-149`）。
- 页脚：未登录的 GitHub 检查每次一到两个请求，上限每个 IP 每小时 60 次；nightly 每天 12:34 UTC（北京 20:34）跑（`docs/release.md:67,148`）。

### 代码和文档里

正式版和 beta 的对照表在 `docs/release.md:138-146`：版本号、更新源地址、谁会收到。beta 由 `voxt-beta.yaml` 在每次符合条件的合入时构建；它的 push 路径包括 `Voxt/` 和 `sglang_omni_mlx/` 中 `*.md` 以外的改动（`!Voxt/**/*.md` 与 `!sglang_omni_mlx/**/*.md` 只排除这个后缀），以及列出的 `voxt*.yaml` 工作流和 `mac-ci.yaml`（`voxt-beta.yaml:21-27`）。`pull_request` 只在改到 `voxt-beta.yaml` 本身时跑，手动从任何分支启动的构建和 main 一样签名（`voxt-beta.yaml:28-31`）。，补丁号加一、再拼上运行序号，签名并公证（`docs/release.md:123`）。nightly 是 `voxt-nightly.yaml`，定时 `34 12 * * *`，版本 `X.Y.Z-nightly.YYYYMMDD`，签名并公证但不建 Release，dmg 作为 artifact 留 14 天（`:18`；`docs/release.md:67-69`）。更新源找版本号最高的 `voxt-v` Release，不看发布时间；未登录的调用每个 IP 每小时 60 次；第一个正式版之前更新源是 404，显示成已是最新（`docs/release.md:147-150`）。自测里等 75 秒，是因为 GitHub 会把未登录的 release 列表缓存最多 60 秒（`docs/release.md:159`）。

### 接下来

整条路就是这样：一个 tag、一个文件夹、一个章、一张凭据、一个 Release，再加上两个自动频道和一个手动产物。app 看到发布之后怎样更新，是第 11 章第 6 步。
