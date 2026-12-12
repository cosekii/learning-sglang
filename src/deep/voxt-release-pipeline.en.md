## Step 1 · One build, many Macs

> **In one line:** A build goes to many Macs at once, and an installed app cannot be pulled back, so the update path itself is the risk.

### On the stage

- The new build `Voxt 2.1.3` is constructed. It is built and sealed once, then the same app goes to many Macs.
- Every app looks for a newer version at one update address. The address is fixed inside the app, so the server cannot correct a wrong one later (`docs/release.md:136-138,152`).
- If the address is wrong, an installed app asks the wrong place and no next release arrives. The app cannot be pulled back from the server; the fix is a new download.
- The footer names the documented failure: `2.1.1` and `2.1.2` shipped with an old address, so those apps showed "up to date" and their users had to install a newer version by hand (`docs/release.md:152`).
- The stage ends with the chapter's question: how does one tag become a safe new version on other Macs?

### In the sources

`docs/release.md:136-138` describes the update source as the release's own `update-darwin-arm64.json`, and the app's updater finds it through GitHub. `docs/release.md:152` records that `2.1.2` and earlier wrote a different, now-dead address, so they never see these Releases. `docs/release.md:149` says an update only moves to a higher version, so withdrawal does not downgrade an installed app. The `2.1.3` build is the constructed example; the stuck `2.1.1 / 2.1.2` pair is the document's.

### Next

Step 2 starts at the beginning: a tag.

## Step 2 · One tag starts the build

> **In one line:** A tag names one commit, and a stable tag's `X.Y.Z` version must be newer than every stable `X.Y.Z` tag.

### On the stage

- A tag is a name pinned to one commit. The example tag is `voxt-v2.1.3`.
- Check 1: the part after `voxt-v` is exactly `X.Y.Z`, with no `-beta` (`docs/release.md:44`; `voxt-release.yaml:100-110`).
- Check 2: it is newer than every stable `X.Y.Z` `voxt-v` tag. Beta tags are filtered out of that comparison; the Swift 1.x tags are included (`docs/release.md:44`; `voxt-release.yaml:78-79,112-115`).
- A failed tag may be deleted and the same version pushed again; that is why the rule is "newer than all", not "different from all" (`docs/release.md:44`).
- After both checks, the GitHub macOS runner builds the app and writes the tag's version into `mygo.json` and both `Info.plist` files (`docs/release.md:43-45`). The build is Apple silicon only and needs macOS 15 or later (`docs/release.md:37`).

### In the sources

The workflow triggers on `voxt-v*` tags (`voxt-release.yaml:25`). Its resolve step strips `voxt-v`, rejects anything that is not `X.Y.Z`, and compares against every `voxt-v` tag with a full fetch; the version ordering includes the 1.x tags (`:78-79,100-115`). The release environment is used only for a tag or a signed nightly/beta run from main (`:57-66`). The tag's version is written into the app's version files before the build (`docs/release.md:45`). The packaged app is arm64 only, with a macOS 15.0 minimum (`docs/release.md:37,43`).

### Next

The tag has started a build on a Mac in the cloud. Step 3 opens the folder that build produces.

## Step 3 · What the app carries

> **In one line:** The app folder holds the Go app, the helper and the speech runtime; the model weights are downloaded later, not shipped.

### On the stage

- The app folder builds in three rows: the Go and MyGo app, the Swift helper, and the speech runtime (`docs/release.md:29-35`).
- The runtime row holds two speech servers, one for recognition and one for voice-activity detection, their libraries and `mlx.metallib` (`docs/release.md:35`). The Metal file is a resource sealed by the app's signature, not code (`docs/release.md:37`).
- A separate card says what is not inside: the model weights. The app downloads them on first use into the model library, which other apps can share (`docs/release.md:37`; Ch. 11 Step 1).
- The sizes are the documented `0.1.0-beta.1` build: 280 MB for the app, 45 MB for the dmg (`docs/release.md:29`). They belong to that build, not to every release.

### In the sources

`docs/release.md:29-37` lists the bundle: `MacOS/VoxtNew`, `Resources/helper/voxtnew-helper`, and the runtime's `qwen3_asr_server`, the second copy of `silero_vad_server`, the dylibs and `mlx.metallib`. It also names the entitlements: the app and helper carry `audio-input`; the runtime keeps no entitlement; `mlx.metallib` is a resource sealed by the app's signature. The model files are not in the app; the user downloads them into `$HUB`, defaulting to the shared model library (`docs/release.md:37`). The 280 MB and 45 MB measurements are from `0.1.0-beta.1` (`docs/release.md:29`).

### Next

The folder is built. Step 4 puts a seal on every program inside it.

## Step 4 · Sealing the app

> **In one line:** Every program gets a Developer ID seal, a timestamp and a locked runtime, so a swapped file cannot pass as the original.

### On the stage

- The app shows its three programs. Each one gets a seal: a Developer ID, the Apple-issued name of the developer (`docs/release.md:45,252`).
- Each seal carries a timestamp: when that program was signed (`docs/release.md:45,252`).
- The runtime is locked down: hardened runtime refuses code that was not signed with the same identity, so swapping a file breaks it (`docs/release.md:252`).
- The plain-words card keeps the three apart: the seal is the Developer ID, the lock is hardened runtime, the time is the timestamp. None of them is a permission; permissions come next.

### In the sources

`scripts/release.sh` signs every nested executable, library and framework with a Developer ID, hardened runtime and a timestamp (`docs/release.md:7,17-21,252`). `release-verify.sh` later checks that same signature and hardened runtime (`docs/release.md:20-21,252`). The seal's identity is the Developer ID certificate; the runtime lock is the hardened-runtime flag; the timestamp comes from Apple's timestamp service (`docs/release.md:252`). The app and helper also carry the `audio-input` entitlement, but that is a permission and is covered in Step 5 (`docs/release.md:29-35`).

### Next

The app is sealed. Step 5 gets macOS to trust the sealed app.

## Step 5 · A ticket from Apple

> **In one line:** Apple scans the sealed app and issues a ticket, the ticket is stapled to the app, and the macOS gate checks that ticket before opening it.

### On the stage

- The sealed app is sent to Apple for a scan. At this point it is still not public.
- The scan returns a ticket. This is notarization: Apple has looked at the sealed app and found nothing wrong (`docs/release.md:19,252`).
- The ticket is stapled onto the app, so it travels with the app even offline (`docs/release.md:252`).
- Gatekeeper, the macOS gate, reads the ticket before the app opens (`docs/release.md:252`).
- A script re-checks the app before release; the sources describe some of its checks (`docs/release.md:20-21,252`).
- The footnote is the other path: a run without a tag builds the same app with `release-verify.sh ad-hoc`, with no signature and no ticket, and the dmg opens only through System Settings → Privacy & Security → Open Anyway (`docs/release.md:63`).

### In the sources

`docs/release.md:19-21,252` gives the order: sign, notarize and staple, then verify. `release-verify.sh` in `developer-id` mode checks signatures, entitlements, that the Omni servers can start from inside the app, hardened runtime, the team, Gatekeeper (`source=Notarized Developer ID`), the staple and the manifest, among other checks (`docs/release.md:252`). An untagged run uses `ad-hoc` mode, which prints the Gatekeeper result but does not require it, and keeps the dmg as an artifact for 14 days (`docs/release.md:63`).

### Next

The app is trusted. Step 6 puts the files in a release and shows the states that release goes through.

## Step 6 · Draft → public → checked → withdrawn

> **In one line:** One Release object starts private, becomes public on Publish, is checked after publication, and returns to the previous stable when withdrawn.

### On the stage

- The same Release object changes state in order: private draft, public after Publish, checked after the update check, withdrawn.
- In the draft, nothing is public and no app can see it.
- Publishing makes it public. Only apps carrying this update address see it on their next check; the old-feed `2.1.1` and `2.1.2` do not (`docs/release.md:47,152`).
- The update check runs after publication, because it is triggered by the published release (`docs/release.md:48`; `voxt-update-feed-check.yaml:25`). It reads the same version and the signed manifest.
- Withdrawing makes it a draft again or deletes it: the feed returns to the previous stable. An installed `2.1.3` stays on `2.1.3`; a fix ships as a higher version (`docs/release.md:49`).
- The footnote repeats the scope: `2.1.1` and `2.1.2` use the old address and do not see this Release.

### In the sources

The draft release's assets are `Voxt-X.Y.Z-arm64.dmg`, `Voxt-X.Y.Z-macOS.zip`, the signed tar.gz, deltas and `update-darwin-arm64.json`, each with a `.sha256` (`docs/release.md:45`). Publishing is the distribution step because the update source is the release itself (`docs/release.md:47`). The feed check runs on `release: types: [published]` and fails when the feed does not resolve to the just-published version (`voxt-update-feed-check.yaml:3-7,25,39-45`; `docs/release.md:48,156`). Withdrawal and no-downgrade are at `docs/release.md:49,149`. The old-feed limit is at `docs/release.md:152`.

### Next

The release is public or withdrawn. Step 7 shows who receives which build and how.

## Step 7 · Two automatic, one manual

> **In one line:** Stable and beta update in place, nightly is a manual download, and automatic updates only move to a higher version.

### On the stage

- Stable: from a tag, version `2.1.3` in the constructed example, updating in place for everyone carrying this address (`docs/release.md:41-47`).
- Beta: from a push to main that changes Voxt or its speech-runtime files other than filenames ending in `.md`, or that changes one of the listed workflow files, `.github/workflows/voxt*.yaml` or `.github/workflows/mac-ci.yaml` (`voxt-beta.yaml:21-27`), updating in place only for people with Beta updates on. The runtime is built on MLX, Apple's machine-learning library (Step 3). A push that only changes `.md` files does not build one. The workflow also runs when a pull request edits `voxt-beta.yaml` itself and when started by hand, signed like main (`voxt-beta.yaml:28-31`); this step follows the automatic main-push beta. Its version is the patch one past `mygo.json` plus `-beta.YYYYMMDD.N`; the constructed `2.1.4-beta.20261207.1` is newer than `2.1.3` and older than the next stable (`docs/release.md:123,145-146`). The latest five prereleases are kept (`docs/release.md:123`).
- Nightly: not in the update feed. It is a dmg and `.sha256` kept as an artifact for 14 days; you download and install it yourself. Returning to stable means installing the stable dmg (`docs/release.md:65-77`).
- The automatic rule: take the highest version, not the newest publication time, and never go down (`docs/release.md:147-149`).
- Footnotes: an unauthenticated GitHub check makes one or two requests against 60 per IP per hour; nightly runs daily at 12:34 UTC (20:34 Beijing) (`docs/release.md:67,148`).

### In the sources

The stable and beta rows are in the channel table at `docs/release.md:138-146`: versions, feed addresses, and who receives them. Beta is built by `voxt-beta.yaml` on each qualifying merge; its push paths include `Voxt/` and `sglang_omni_mlx/` changes other than `*.md` files (`!Voxt/**/*.md` and `!sglang_omni_mlx/**/*.md` exclude only that suffix), plus the listed `voxt*.yaml` workflows and `mac-ci.yaml` (`voxt-beta.yaml:21-27`). A `pull_request` run watches only `voxt-beta.yaml` itself, and a manual run from any branch is signed like main (`voxt-beta.yaml:28-31`)., with the patch bumped and the run number appended, signed and notarized (`docs/release.md:123`). Nightly is `voxt-nightly.yaml`, scheduled at `34 12 * * *`, version `X.Y.Z-nightly.YYYYMMDD`, signed and notarized but with no Release, and its dmg is an artifact kept 14 days (`:18`; `docs/release.md:67-69`). The feed resolves to the highest `voxt-v` release, not the newest by time; an unauthenticated caller gets 60 requests per IP per hour; before the first stable the feed is 404, shown as up to date (`docs/release.md:147-150`). The 75-second wait in the self-test exists because GitHub caches the unauthenticated release list for up to 60 seconds (`docs/release.md:159`).

### Next

That is the whole path: a tag, a folder, a seal, a ticket, a release object, and two automatic channels plus one manual artifact. The update the app performs after it sees a release is Ch. 11 Step 6.
