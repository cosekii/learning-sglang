## Step 1 · One tag starts a release

> **In one line:** A `voxt-vX.Y.Z` tag starts the build, and the version must be X.Y.Z and newer than every `voxt-v` tag.

### On the stage

- The tag pill sits alone first: `voxt-v2.1.0`, a constructed example. No beta suffix, because a stable tag is only `X.Y.Z` (`docs/release.md:44`).
- Two checks light one at a time. The first is the format: exactly three numbers, with no `-beta` (`voxt-release.yaml:100-110`). The second is the comparison: the version must be newer than every other `voxt-v` tag, including the Swift 1.x tags (`docs/release.md:44`; `voxt-release.yaml:78-79,112-115`).
- A failed tag may be deleted and the same version pushed again; that is why the check is "newer than all", not "different from all" (`docs/release.md:44`).
- The GitHub macOS runner box starts after both checks. One command builds the app, and the tag's version is written into `mygo.json` and both `Info.plist` files (`docs/release.md:43-45`). The build is Apple silicon only and needs macOS 15 or later (`docs/release.md:37`).

### In the sources

The workflow triggers on `voxt-v*` tags (`voxt-release.yaml:25`). Its resolve step strips `voxt-v`, rejects anything that is not `X.Y.Z`, and compares against every `voxt-v` tag with a full fetch (`:78-79,100-115`). The job environment is the release environment only for a tag or a signed nightly/beta run from main (`:57-66`). The tag's version goes into the app's version files before the build (`docs/release.md:45`). The packaged app is arm64 only, with a macOS 15.0 minimum (`docs/release.md:37,43`).

### Next

The tag has started a build on a Mac in the cloud. Step 2 opens the bundle that build produces.

## Step 2 · What goes inside

> **In one line:** The app carries the Go app, the Swift helper and the speech runtime; the model weights are downloaded later, not shipped.

### On the stage

- The app box builds in three rows: the Go and MyGo app, the Swift helper, and the speech runtime (`docs/release.md:29-35`).
- The runtime row holds two servers, one for speech recognition and one for the voice-activity detector, their libraries and `mlx.metallib` (`docs/release.md:35`). The Metal file is not code; the app's signature seals it as a resource (`docs/release.md:37`).
- A separate card says what is not inside: the model weights. The app downloads them on first use into the model library, which other apps can share (`docs/release.md:37`; Ch. 11 Step 1).
- The sizes are the documented `0.1.0-beta.1` build: 280 MB for the app, 45 MB for the dmg (`docs/release.md:29`). They belong to that build, not to every release.

### In the sources

`docs/release.md:29-37` lists the bundle: `MacOS/VoxtNew`, `Resources/helper/voxtnew-helper`, and the runtime's `qwen3_asr_server`, the second copy of `silero_vad_server`, the dylibs and `mlx.metallib`. It also names the entitlements: the app and helper carry `audio-input`; the runtime keeps no entitlement; `mlx.metallib` is a resource sealed by the app's signature. The model files are not in the app; the user downloads them into `$HUB`, defaulting to the shared model library (`docs/release.md:37`). The 280 MB and 45 MB measurements are from `0.1.0-beta.1` (`docs/release.md:29`).

### Next

The bundle is built. Step 3 shows what must happen to it before anyone may download it.

## Step 3 · Sign, notarize, check

> **In one line:** Every executable is signed, the app is notarized and stapled, and a script checks all of it; untagged builds skip signing.

### On the stage

- Box 1 is signing: every executable gets a Developer ID signature, hardened runtime and a timestamp (`docs/release.md:45,252`).
- Box 2 is notarization: the app goes to Apple's notary service, and the ticket is stapled back onto the app (`docs/release.md:19,252`).
- Box 3 is the check: signatures, entitlements, that the runtime can start from inside the app, hardened runtime, the team, Gatekeeper after notarization, the staple and the update manifest (`docs/release.md:20-21,252`). A failure here stops the release; nothing is published.
- The footnote is the other path: a run without a tag does the same build with `release-verify.sh ad-hoc`, with no signature and no notarization. Its dmg opens only through 系统设置 → 隐私与安全性 → 仍要打开, and the artifact is kept 14 days (`docs/release.md:63`).

### In the sources

`scripts/release.sh` compiles the helper and the Omni runtime, puts both into the app, runs `go tool mygo build` to sign each nested executable, library and framework with hardened runtime and a timestamp, makes the dmg, and with `--notarize` notarizes and staples (`docs/release.md:7,17-21`). `scripts/release-verify.sh` then checks signatures, entitlements, that the runtime binaries are present and can start from inside the app, hardened runtime, the team, Gatekeeper after notarization, the staple and the manifest (`docs/release.md:20-21,252`). The workflow runs `release.sh --notarize` and only continues when `release-verify.sh developer-id` passes (`docs/release.md:45`). An untagged run uses `release-verify.sh ad-hoc` and keeps the dmg as an artifact for 14 days (`docs/release.md:63`).

### Next

The bundle passed its checks. Step 4 puts the files in a draft and shows what publishing does.

## Step 4 · Draft, then publish

> **In one line:** The files go into a draft release; publishing is the push because the update source is the release itself.

### On the stage

- The draft lists everything a release carries: the dmg, the app ZIP for the 1.x updater and Homebrew, the signed tar.gz, deltas, the update manifest and the `.sha256` files (`docs/release.md:45`). Nothing is public yet.
- The feed check reads the feed the way the app does and confirms it resolves to this version with this signed manifest and a downloadable tar.gz (`docs/release.md:48`; `voxt-update-feed-check.yaml:25-45`).
- Publishing is the push: the update source is the GitHub Release itself, so there is no second step. Every app with that update source sees the new version on its next check (`docs/release.md:47`).
- Withdrawing means making the release a draft again or deleting it. The feed immediately falls back to the previous stable, and an app already installed on the new version never downgrades, so a fix is a higher version (`docs/release.md:49`).

### In the sources

The draft release's assets are `Voxt-X.Y.Z-arm64.dmg`, `Voxt-X.Y.Z-macOS.zip`, the signed tar.gz, deltas and `update-darwin-arm64.json`, each with a `.sha256` (`docs/release.md:45`). The update-feed check is a separate workflow that parses the feed by the app's rules and fails when an installed app would not see the just-published version (`docs/release.md:48`; `voxt-update-feed-check.yaml:3-7,39-45`). The update source is the release's own `update-darwin-arm64.json`, so publishing is the whole distribution step (`docs/release.md:47,136-138`). Withdrawal and no-downgrade are stated at `docs/release.md:49`. Publishing is also when the feed check and the real install test run (`docs/release.md:48,156-159`).

### Next

The release is public. Step 5 shows the three channels that decide who receives which version.

## Step 5 · Three channels

> **In one line:** Stable, beta and nightly all take the highest version and never go down; only people who turned on beta updates receive beta.

### On the stage

- Stable: a tag release, version `2.1.0` in the constructed example, for everyone (`docs/release.md:41-47`).
- Beta: each merge to main that touches Voxt or MLX builds one. Its version is the patch one past `mygo.json` plus `-beta.YYYYMMDD.N`, so the constructed `2.0.4-beta.1` is newer than `2.0.3` and older than the next stable (`docs/release.md:123`). Only people with the beta switch on receive it; the latest five prereleases are kept, older ones are removed (`docs/release.md:123,145-146`).
- Nightly: daily at 12:34 UTC (20:34 Beijing), version `X.Y.Z-nightly.YYYYMMDD`, signed and notarized but with no Release, its dmg kept 14 days (`docs/release.md:67-77`; `voxt-nightly.yaml:18`). It is signed and notarized like a release, but it is a test build, not a published version.
- The shared rules: take the highest version, not the newest by publication time; never downgrade; an unauthenticated check makes one or two GitHub requests against 60 per IP per hour; before the first stable the feed is 404, so the app says it is up to date (`docs/release.md:145-150`).

### In the sources

The stable and beta rows are in the channel table at `docs/release.md:138-146`: versions, feed addresses, and who receives them. Beta is built by `voxt-beta.yaml` on each qualifying merge, with the patch bumped and the run number appended (`docs/release.md:123`). Nightly is `voxt-nightly.yaml`, scheduled at `34 12 * * *`, using the manifest version plus `-nightly.YYYYMMDD` and keeping artifacts 14 days (`:18`; `docs/release.md:67-69`). The feed resolves through the GitHub API to the highest `voxt-v` release, not the newest by time; an unauthenticated caller gets 60 requests per IP per hour; a missing stable feed is `mygo.ErrNotPublished`, shown as up to date (`docs/release.md:147-150`). The 75-second wait in the self-test exists because GitHub caches the unauthenticated release list for up to 60 seconds (`docs/release.md:159`).

### Next

That is the whole path: a tag, a bundle, a signature, a draft, a publish, and three channels that only move upward. The update the app performs after it sees a release is Ch. 11 Step 6.
