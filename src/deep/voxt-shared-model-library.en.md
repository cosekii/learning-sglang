## Step 1 · Two apps, two folders

> **In one line:** At startup voxt reads `ActNow/settings.json`; if `models.root` is unset and voxt follows the shared setting, it hard-links sister's same-disk snapshot into `SGLang Omni/models/` and writes `models.root` there — one 2.47 GB snapshot instead of two copies totaling 4.94 GB.

### On the stage

- `ActNow` is the name of the shared family folder; an ActNow app is one that shares it. Two ActNow apps, `voxt` (voice input) and `sister` (another ActNow app), share this Mac. The stage uses the short IDs `voxt` and `sister`; each file named `voxt.json` or `sister.json` stands for `<bundle id>.json` in code.
- `~/Library/Application Support/ActNow/` holds their coordination records: `settings.json` (shared settings, including `models.root`), each app's claim (`models/claims/voxt.json`, `sister.json`), `models/removed.json`, and each app's runtime file (`runtime/voxt.json`, `sister.json`, carrying loaded models for RAM and its `pasting` flag). `~/Library/Application Support/SGLang Omni/models/` holds the model bytes.
- The model identity is a repo plus an exact commit: `mlx-community/Qwen3-ASR-1.7B-8bit @ a8379a2` (the 7-character prefix of the pinned commit; the full hash begins `a8379a2e…`). `refs/main` resolves to `a8379a2`, `snapshots/a8379a2/` exposes that revision's files, and `blobs/` holds their contents. The same repo at another commit is not this pinned model.
- At startup voxt opens `ActNow/`, reads `settings.json`, and checks: `models.root` is not set, voxt uses the shared setting, and the folder format is supported (not newer). A path already set, a newer folder format, or voxt keeping its own setting skips Gather.
- When the checks pass, Gather hard-links sister's same-disk snapshot into `SGLang Omni/models/` (another name for the same file, 0 bytes downloaded) and writes `models.root` with that folder. `voxt` and `sister` read the same snapshot: 2.47 GB once; two 2.47 GB copies would total 4.94 GB.
- Three shared lines sit on this Mac: disk is the snapshot in `SGLang Omni/models/`; RAM is the loaded models recorded in `runtime/voxt.json` and `runtime/sister.json`; clipboard is the `pasting` flag in those same runtime files.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2.47 GB | the catalogue job from Ch. 11 Step 3: the model's nine files plus the VAD's two |
| 4.94 GB | two 2.47 GB copies total 4.94 GB (constructed from the same size) |
| 0 B | downloaded by Gather: sister's snapshot comes over as a hard link on the same disk |
| `a8379a2` | 7-character prefix of the pinned commit `a8379a2e…` of `mlx-community/Qwen3-ASR-1.7B-8bit`; `refs/main` resolves to it |

### In code

The family directory defaults to `~/Library/Application Support/ActNow` (`Voxt/internal/actnow/actnow.go:83-92`); v1.x's old layout is not used. Its records are listed in `Voxt/docs/architecture.md:346`: `family.json`, `apps/<bundle id>.json` (manifest), `models/claims/<bundle id>.json`, `models/removed.json`, `runtime/<bundle id>.json` and the shared `settings.json`. The model library is `$HUB`, by default `~/Library/Application Support/SGLang Omni/models` (`Voxt/internal/models/hub.go:106-114`; `Voxt/internal/actnow/library.go:1-5`), with the Hugging Face layout `models--<owner>--<name>/{blobs,snapshots/<commit>,refs}`; the runtime loads `snapshots/<commit>` (`Voxt/docs/architecture.md:345`). The stage draws `refs/main → a8379a2 → snapshots/a8379a2/ → blobs/` and names the coordination records; `family.json`, the `apps/<bundle id>.json` manifests and the other claims are not drawn. An app writes its manifest at every start and when its version, shortcuts, capabilities or model folder change (`Voxt/internal/actnow/manifest.go:1-5,108-117`). The shared keys Voxt participates in are `general.language`, `network.proxy`, `network.hfEndpoints` and `models.root` (`Voxt/internal/actnow/shared.go:19-25`).

At start `openFamily` calls `actnow.Open`, which ensures the family folder and `family.json`, reads `settings.json`, and resolves `$HUB`: the family's `models.root` when Voxt follows it and it is set, else Voxt's own `~/Library/Application Support/SGLang Omni/models` (`Voxt/internal/actnow/actnow.go:83-92,142-152`; `Voxt/internal/models/hub.go:106-114`). Then `startFamily` runs in the background; after the first-start migration it calls `gatherModels` (`Voxt/family.go:77-108`). `gatherModels` returns without doing anything when `models.root` is already set, the family folder is in a newer format than this Voxt knows (its `ReadOnly` flag is set when `family.json`'s spec version is newer, and Voxt writes nothing there; `Voxt/internal/actnow/actnow.go:103-110`), or Voxt does not follow `models.root` (`Voxt/family.go:60-72`); the follow flag for `models.root` is `false` when the user chose a different setting for Voxt, and a missing flag counts as following (`Voxt/internal/settings/family.go:46-50`; `Voxt/internal/actnow/actnow.go:142-152`).

Otherwise `models.Manager.Gather` ensures the hub, hard-links the other apps' claimed models from the library each keeps them in (an empty claim root means the family's old default, `ActNow/models/hub`) into `SGLang Omni/models`, and accepts only libraries on the same disk (`sameDisk` calls `models.SameVolume`; `Voxt/family.go:70`; `Voxt/internal/models/claims.go:162-191,193-204`). It then writes `settings.json: models.root = <Voxt hub>` via `commit` (`Voxt/family.go:71`). Which inputs write `models.root`, which still write it with no claims, and which block it are the five rows of Step 3. Once `models.root` names that folder, an app that follows it reads that folder at its next start; claims still decide which app uses which model (Step 2). This is a format check, not a Unix write-permission check: on a supported folder where writing is denied, `ReadOnly` stays false, Gather attempts the work and fails, which also writes no root and retries next start. The stage's two-app example and the short IDs `voxt` / `sister` are constructed; the paths, defaults, HF layout, commit, format rule and 2.47 GB job size are real.

### Next

If one app already claims the model, how does the other app read the same snapshot without downloading?

## Step 2 · A claim says I use this

> **In one line:** A claim is a small record that says an app uses a model; when the same repo and commit are already on disk, voxt reads 0 bytes from the network, shows "installed by sister", and writes its own claim to `ActNow/models/claims/voxt.json` only when the user chooses to use it.

### On the stage

- `SGLang Omni/models/` already holds snapshot `a8379a2` of `Qwen3-ASR-1.7B-8bit`; `refs/main → a8379a2 → snapshots/a8379a2/ → blobs/`, on disk 2.47 GB, downloaded once. `voxt` reads that snapshot.
- `ActNow/models/claims/sister.json` says sister uses it; sister wrote that claim when it installed the model.
- `voxt` checks repo + exact commit `a8379a2`, finds the snapshot on disk, and reads `0 B` from the network. The model card in Voxt's Speech models list row says sister installed it.
- Choosing "use directly" makes `voxt` write `ActNow/models/claims/voxt.json` with origin `reused`. Two claims now point at one snapshot; removing only voxt's claim is the This App path in Step 4.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 0 B | nothing is read from the network when the same repo and exact commit are on disk |
| 2.47 GB | the bytes already there; the second app adds no copy |
| two claims | `voxt.json` and `sister.json` both point at one snapshot `a8379a2` |

### In code

Claims live in `ActNow/models/claims/<bundle id>.json`; `Use` claims installed models with origin `reused`, and `Migrate` claims with origin `migrated` (`Voxt/internal/models/claims.go:57-78`). The claim call writes a `Claim` with the model's repo, revision and origin (`claims.go:262-283`). Voxt's model manager reads the catalogue, the tombstone list and all claims on every refresh, then keeps only what applies to Voxt (`Voxt/internal/models/manager.go:197-211`). A model another app declared shows as installed by that app; choosing "use directly" is what makes it Voxt's (`Voxt/docs/behavior.md:43,67`). Removing only Voxt's claim while another app still claims or loads the model is the This App path of Step 4 (`Voxt/docs/behavior.md:68,71`; `claims.go:25-55`). The stage's card wording, the short IDs and the 0 B branch outcomes are real; the app names are constructed.

### Next

When Gather runs on startup, which inputs write `models.root` and which block it?

## Step 3 · When Gather writes models.root

> **In one line:** Gather writes `models.root` after its import and missing-model check succeed; a model installed in an accepted same-disk source but missing from the hub blocks the write, while a claim absent from every source (`ImportAbsent`), no accepted claims at all, or a library on another volume still ends with `models.root` written.

### On the stage

- Five labelled rows, the same checks, different inputs and ends:
- A · installed in sister's folder: sister claims it; her folder has the files → hard link brings it over → WRITE `models.root`.
- B · claimed, but no folder has the files: sister claims it; no source folder has the files → nothing to bring → WRITE `models.root`.
- C · files can't come over (busy / error): files are in her folder, but cannot be brought → check fails → NO write; next start retries.
- D · no other app claims a model: no sister claim at all → skip import + check → WRITE `models.root`.
- E · sister's files are on another disk: sister claims it; her files are off this disk → skipped, not missing → WRITE `models.root`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 0 B | downloaded by a hard link on the same disk (row A) |
| no claims | `want` is empty: `Import` and `notBrought` are not called; `commit` still runs (row D) |

### In code

`Gather` ensures the hub, then calls `others` for `srcs, want`; only inside `if len(want) > 0` does it call `Import` and `notBrought`, and `commit()` is outside that block, so no accepted claims still writes `models.root` (`Voxt/internal/models/claims.go:175-190`; `Voxt/family.go:71`). `others` drops libraries where `keep(root)` is false (`claims.go:180,196-209`), which is how row E skips another-volume files without failing the check; `want` contains only claims from accepted same-disk libraries. `notBrought` (`claims.go:230-240`) only marks a repo missing when some source has it installed (`there == true`) and the hub does not — row C, where Import or the check returns an error before `commit` (`claims.go:182-186`), so `models.root` stays unset and the next start retries. A claim whose installed snapshot is absent from every source library returns `ImportAbsent` without an error (`actnowkit@v0.9.1/models/import.go:228-237`; tested in `actnowkit@v0.9.1/models/v08_test.go:134-144`), so `notBrought` adds nothing and `commit` still writes `models.root` (row B). Row A is the hard-link success, and row D is the empty-`want` path. The five rows are constructed inputs for this stage; the branch order and outcomes are real.

### Next

A claim says an app uses the model, and the files are shared. What happens when someone wants the files gone?

## Step 4 · Who gets to delete it

> **In one line:** In Voxt, both scopes first request unload; Remove from Voxt deletes only `voxt.json` and keeps the snapshot while `sister.json` claims it, while Delete for All Apps deletes `voxt.json`, deletes the snapshot, writes `removed.json`, and sister drops its claim on its next refresh.

### On the stage

- `START` shows the shared state on this Mac: `voxt.json ✓` and `sister.json ✓` in `ActNow/models/claims/`, and `Qwen3-ASR-1.7B-8bit @ a8379a2`, snapshot `a8379a2` in `SGLang Omni/models/`, 2.47 GB. In Voxt, the two actions are Remove from Voxt and Delete for All Apps; both first request unload.
- Unload: an idle worker stops now; a busy worker retires and stops after its last use. The unload request does not wait for a busy worker: the store delete proceeds while the retired worker finishes its last use. This runs before the store deletes anything (`Voxt/internal/local/library.go:72-79`; `Voxt/internal/omni/runtime.go:249-265`).
- `THIS APP · REMOVE FROM VOXT`: voxt deletes `ActNow/models/claims/voxt.json`; `sister.json` still claims the model, so snapshot `a8379a2` stays in `SGLang Omni/models/` and nothing is deleted.
- `ALL APPS · DELETE FOR ALL APPS`, in order: voxt deletes `ActNow/models/claims/voxt.json`; deletes snapshot `a8379a2` (2.47 GB) even while sister uses it; writes the delete note `ActNow/models/removed.json`; on sister's next refresh, sister reads it, drops `sister.json`, and its card says download again before the next load.
- Separate `BUSY` case: repo locks are per-repo family locks in `$HUB/.locks/models--…/`, not locks on the whole library. If sister is downloading this repo and holds this repo's shared download lock, voxt's request for this repo's exclusive delete lock returns `BusyError`; `voxt.json` is restored, snapshot `a8379a2` is unchanged, and no `removed.json` is written.

### The numbers on the stage

| Value | Meaning |
|---|---|
| two scopes | Remove from Voxt deletes only `voxt.json`; Delete for All Apps deletes the snapshot even in use |
| 2.47 GB | the snapshot that stays or goes, depending on the scope |
| one snapshot | `snapshots/a8379a2/` under `SGLang Omni/models/` for `Qwen3-ASR-1.7B-8bit @ a8379a2` |
| one delete note | `ActNow/models/removed.json` records an All Apps deletion for other apps |

### In code

Both paths first request unload: `Library.Delete` calls `Openers.Unload` before `models.Manager.Delete` (`Voxt/internal/local/library.go:72-79`); `omni.Runtime.Unload` removes the model's server from the active list and retires it through `drain`, which stops it at once when unused and otherwise after its uses end (`Voxt/internal/omni/runtime.go:249-265`). `Store.Delete` follows spec §7.6 step 1 (`actnowkit@v0.9.1/models/decide.go:185-241`): Voxt's claim goes first; an exclusive repo lock is requested without waiting (`TryLockRepo(..., family.Exclusive, ...)`; `decide.go:203-217`); with This App and another app still using the model it returns and leaves the files; otherwise `DeleteSnapshot` removes the snapshot; only then, with All Apps and other users present, `AddTombstone` writes `ActNow/models/removed.json` (`decide.go:228,234-238`). The download holds the repo's shared lock (`actnowkit@v0.9.1/hfhub/download.go:106-118`), so the exclusive delete request fails at once with a `*fammodels.BusyError`; Voxt's claim is restored (`Voxt/internal/models/claims.go:36-38,328-336`; `Voxt/docs/behavior.md:45,68`). The other app applies the tombstone on its next refresh (`actnowkit@v0.9.1/models/removed.go:119-142`; `Voxt/internal/models/manager.go:188-211`), so it drops its claim later and shows the download-again card (`Voxt/docs/behavior.md:71`). The stage's sister app and 2.47 GB size are constructed; the unload order, scope differences, paths, note, failure and lock scope are real.

### Next

The same Mac also has one pool of memory. How do two apps share it?

## Step 5 · Make room before loading

> **In one line:** Voxt's soft target is 60% of the Mac's memory minus what sister holds; when loading `Qwen3-ASR-1.7B-8bit @ a8379a2` does not fit, Voxt unloads its own models idle for 60 s or more, largest first, writes its runtime file, and if still short asks sister, waits 1 s, and loads anyway.

### On the stage

- The RAM line is written by `voxt` and `sister` to `ActNow/runtime/voxt.json` and `ActNow/runtime/sister.json`. On a constructed 16 GB Mac, the soft target is 60% = 9.6 GB.
- `voxt` reads `ActNow/runtime/sister.json` showing sister holds 2.5 GB, so its budget is 9.6 − 2.5 = 7.1 GB.
- `voxt` holds a constructed 5.0 GB, with a 1.20 GB idle part outlined inside that bar (`unused 1.2`), and wants to load `Qwen3-ASR-1.7B-8bit @ a8379a2`: Reserve input 2.47 GB. 5.00 + 2.47 = 7.47, which is 0.37 GB over the budget.
- `voxt` selects its own models idle for 60 s or more, unloads the largest first, and drops the 1.20 GB model: 5.00 − 1.20 + 2.47 = 6.27 ≤ 7.10. It writes 6.27 GB to `ActNow/runtime/voxt.json`.
- If it were still short, `voxt` asks sister to unload idle models, waits 1 s, and loads anyway: 60% is a soft coordination target, not a hard limit. Models in use stay loaded.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 60% | the family's share of physical memory (`famruntime.FamilyCap`); a soft target |
| 9.6 GB | 60% of the constructed 16 GB Mac |
| 2.5 GB | sister's loaded models, read from `ActNow/runtime/sister.json` (constructed) |
| 7.1 GB | Voxt's budget: the soft target minus sister's loaded bytes |
| 5.0 GB | Voxt's loaded models, including the constructed 1.20 GB idle model |
| 2.47 GB (Reserve input) | the main model's `Size()`, `2,467,856,503 B` ≈ 2.47 GB; the Ch. 11 job total is `2,467,856,503 B + 1,238,323 B = 2,469,094,826 B` ≈ 2.47 GB, and loaded runtime bytes can differ |
| 0.37 GB | how far 5.00 + 2.47 goes past 7.1 |
| 1.20 GB, 60 s | the constructed idle model Voxt drops, and the idle threshold |

### In code

Each running app writes `runtime/<bundle id>.json` in the family directory (stage: `ActNow/runtime/voxt.json`, `sister.json`), with its pid, budget, loaded models (repo, revision, worker, bytes, and `idleSince` when idle) and its paste flag; every change rewrites it, and quitting removes it (`Voxt/internal/actnow/runtime.go:1-13,256-297`; `Voxt/docs/architecture.md:247`). `Budget` is `famruntime.Budget(0, famruntime.FamilyCap(physical), famruntime.OthersLoadedBytes(dir, bundleID))` (`runtime.go:122-124`), and the family's cap and idle rule are the spec's: 60% of physical memory and 60 s of idle (`Voxt/docs/behavior.md:76`). `Reserve` computes `need = bytes - (Budget() - othersOf(id))`; if it is positive, it sorts Voxt's own models idle for `UnloadIdleAfter` by bytes, largest first, unloads them and waits up to `ownWait` (3 s) for them to leave; if still short, it sends `famruntime.RequestMemory` and waits 1 s, then loads anyway (`runtime.go:130-177`). The wait then returning to load is why 60% is a soft target rather than a hard OS limit. `OnMemory` answers another app's request by unloading only models idle for 60 s; a model in use stays (`runtime.go:202-238`; `Voxt/docs/behavior.md:76`). `Reserve` is the call Voxt makes before loading; `bytes` is the main model's `Size()` here, not the download job total and not measured RAM. The stage's 16 GB, 2.5 GB, 5.0 GB and 1.2 GB are constructed; the 60%, 60 s, 1 s wait, largest-first order and "load anyway" are real.

### Next

Memory is one shared resource. The clipboard is the other one.

## Step 6 · One clipboard, two apps

> **In one line:** Each app writes a `pasting` flag in its own runtime file; in a normal run sister clears before 500 ms and voxt pastes, restores the old clipboard and clears its flag; in a timeout run voxt pastes anyway at 500 ms, the two writes and restores can overlap, and the final clipboard is not determined by this rule.

### On the stage

- The clipboard line uses `ActNow/runtime/voxt.json` and `ActNow/runtime/sister.json`; each app writes its own `pasting` flag there.
- `A · NORMAL RUN`: sister's `pasting` is `true`, so voxt reads sister's runtime file and waits up to 500 ms. Sister clears its flag before 500 ms; voxt writes its own `pasting: true`, writes temporary text to the clipboard, sends ⌘V, restores the old clipboard, and clears its flag. The normal result: clipboard restored, both flags false.
- `B · TIMEOUT RUN` (a separate run on the same two files): at 500 ms sister is still `pasting: true`; voxt writes its own `pasting: true` and pastes anyway. Both write and restore the clipboard, so the two pastes can overlap; the final clipboard and pasted text are not determined by this rule.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 500 ms | the longest wait for the other app's paste (`famruntime.PasteWait`) |
| one flag per app | `pasting` in `ActNow/runtime/voxt.json` and `sister.json` |
| three steps | write the clipboard, send ⌘V, restore the clipboard |
| two runs | A with sister clearing before 500 ms; B with the 500 ms timeout |

### In code

`Runtime.Paste` calls `famruntime.WaitPasting` with the family dir and bundle id, sets `pasting` to true and writes the runtime file, runs the paste function, then clears the flag and writes again (`Voxt/internal/actnow/runtime.go:240-254`). `WaitPasting` polls every 20 ms and returns `false` at `PasteWait` = 500 ms while the other flag is still set (`actnowkit@v0.9.1/runtime/runtime.go:259-286`); `Paste` ignores that answer and pastes anyway, so in run B two pastes can overlap after the timeout. The paste function is the usual route: write the clipboard, send ⌘V, and restore the clipboard when `textio.paste` returns (`Voxt/docs/behavior.md:76`). The stage's sister app and both runs are constructed; the per-app file path, the flag, the 500 ms bound and the three clipboard steps are real.

### Not on the stage

The stage does not draw the family's shortcut-conflict checks, shared language and proxy settings, model-folder moves or the downloaded-range locks between two apps; those stay in `Voxt/docs/behavior.md` §3.19–3.29 and the `actnow` package.

### Next

The shared library and clipboard appendix ends here. The next ready appendix chapter, Ch. 37, starts a separate track: how one tag builds Voxt, gets it signed and notarized, and fills a draft release.
