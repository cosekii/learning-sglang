## Step 1 · One model folder, two apps

> **In one line:** At startup Voxt reads the shared ActNow folder's settings; if `models.root` is unset and Voxt uses that shared setting, it brings the sister app's model into its own folder as a hard link and writes `models.root` — so one 2.47 GB model is stored once instead of two 2.47 GB copies totaling 4.94 GB.

### On the stage

- Two apps, `VOXT` and a `SISTER APP`, both want the same speech model.
- At startup Voxt opens the shared `ActNow` folder (`~/Library/Application Support/ActNow/`, created if missing) and reads `settings.json`. `settings.json` holds shared settings; `models.root` is the setting that says which folder holds the models.
- With `models.root` not set, Voxt using this shared setting, and the folder format supported (not a newer format), Voxt runs Gather: the sister's model is brought into Voxt's own folder, `~/Library/Application Support/SGLang Omni/models/`, as a hard link — another name for the same file on the same disk, no second copy, 0 bytes downloaded.
- When everything has come over, Voxt writes `models.root` with that folder. An already-set path, a newer folder format, or Voxt keeping its own setting skips Gather.
- Once `models.root` names the folder, apps that use this setting share it: one 2.47 GB copy is stored; two 2.47 GB copies total 4.94 GB.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2.47 GB | the catalogue job from Ch. 11 Step 3: the model's nine files plus the VAD's two |
| 4.94 GB | two 2.47 GB copies total 4.94 GB (constructed from the same size) |
| 0 B | downloaded by Gather: sister's model comes over as a hard link on the same disk |

### In code

The family directory defaults to `~/Library/Application Support/ActNow` (`Voxt/internal/actnow/actnow.go:83-92`); v1.x's old layout is not used. The files under it are listed in `Voxt/docs/architecture.md:346`: `family.json`, `apps/<bundle id>.json`, `models/claims/<bundle id>.json`, `models/removed.json`, `runtime/<bundle id>.json` and the shared `settings.json`. Not drawn on this stage: those other files, and the Hugging Face layout inside the model folder (`models--<owner>--<name>/`, `snapshots/<commit>/`, `blobs/`, `refs/main`, `a8379a2`). The claim term is defined in Step 2. An app writes its manifest at every start and when its version, shortcuts, capabilities or model folder change (`Voxt/internal/actnow/manifest.go:1-5,108-117`). The shared keys Voxt participates in are `general.language`, `network.proxy`, `network.hfEndpoints` and `models.root` (`Voxt/internal/actnow/shared.go:19-25`); the model folder `$HUB` defaults to `~/Library/Application Support/SGLang Omni/models` (`Voxt/internal/models/hub.go:106-114`; `Voxt/internal/actnow/library.go:1-5`).

At start `openFamily` calls `actnow.Open`, which ensures the family folder and `family.json`, reads `settings.json`, and resolves `$HUB`: the family's `models.root` when Voxt follows it and it is set, else Voxt's own `~/Library/Application Support/SGLang Omni/models` (`Voxt/internal/actnow/actnow.go:83-92,142-152`; `Voxt/internal/models/hub.go:106-114`). Then `startFamily` runs in the background; after the first-start migration it calls `gatherModels` (`Voxt/family.go:77-108`). `gatherModels` returns without doing anything when `models.root` is already set, the family folder is in a newer format than this Voxt knows (its `ReadOnly` flag is set when `family.json`'s spec version is newer, and Voxt writes nothing there; `Voxt/internal/actnow/actnow.go:103-110`), or Voxt does not follow `models.root` (`Voxt/family.go:60-72`); the follow flag for `models.root` is `false` when the user chose a different setting for Voxt, and a missing flag counts as following (`Voxt/internal/settings/family.go:46-50`; `Voxt/internal/actnow/actnow.go:142-152`).

Otherwise `models.Manager.Gather` ensures the hub, hard-links the other apps' claimed models from the library each keeps them in (an empty claim root means the family's old default, `ActNow/models/hub`) into `SGLang Omni/models`, and accepts only libraries on the same disk (`sameDisk` calls `models.SameVolume`; `Voxt/family.go:70`; `Voxt/internal/models/claims.go:162-191,193-204`). It then writes `settings.json: models.root = <Voxt hub>` via `commit` (`Voxt/family.go:71`). Which inputs write `models.root`, which still write it with no claims, and which block it are the five rows of Step 3. Once `models.root` names that folder, an app that follows it reads that folder at its next start; claims still decide which app uses which model (Step 2). This is a format check, not a Unix write-permission check: on a supported folder where writing is denied, `ReadOnly` stays false, Gather attempts the work and fails, which also writes no root and retries next start. The stage's two-app example is constructed; the paths, defaults, format rule and 2.47 GB job size are real.

### Next

If one app already claims the model, how does the other app see it on disk without downloading?

## Step 2 · A claim says I use this

> **In one line:** A claim is a small record that says an app uses a model; when the same repo and commit are already on disk, the other app downloads 0 bytes, shows "installed by" the first app, and writes its own claim only when the user chooses to use it.

### On the stage

- The model folder already holds snapshot `a8379a2`, 2.47 GB, downloaded once; the claims folder holds only the sister app's claim.
- Voxt checks the same `repo@commit`, finds it on disk, and downloads `0 B`.
- Its card says the sister app installed it. Clicking "use directly" writes `voxt.json` with origin `reused`.
- Removing the Voxt claim leaves the sister claim and the files; the shared files stay.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 0 B | nothing is downloaded when the same repo and commit are on disk |
| 2.47 GB | the bytes already there; the second app adds no copy |
| two claims | sister and Voxt both want the same snapshot |

### In code

Claims live in the family's model store; `Use` claims installed models with origin `reused`, and `Migrate` claims with origin `migrated` (`Voxt/internal/models/claims.go:57-78`). The claim call writes a `Claim` with the model's revision and the origin (`claims.go:262-283`). Voxt's model manager reads the catalogue, the tombstone list and all claims on every refresh, then keeps only what applies to Voxt (`Voxt/internal/models/manager.go:197-211`). A model another app declared shows as installed by that app; choosing "use directly" is what makes it Voxt's (`Voxt/docs/behavior.md:43,67`). A delete with scope This App removes Voxt's claim and deletes files only when no other app claims or loads them (`Voxt/docs/behavior.md:68,71`; `claims.go:25-55`). The stage's card wording and the 0 B are the real branch outcomes; the app names are constructed.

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

> **In one line:** This App drops Voxt's claim and leaves the files while another claim holds them; All Apps drops the claim, deletes the files even while the other app claims them, and then writes a delete note that the other app reads and acts on later.

### On the stage

- `START` shows the shared state: both claims, files 2.47 GB.
- The left card is `THIS APP · KEEP THE FILES`: Voxt drops its claim; the sister claim still wants the model, so the files stay and nothing is deleted.
- The right card is `ALL APPS · DELETE THE FILES`, in order: Voxt drops its claim; the files are deleted even in use; a delete note goes into `models/removed.json`; the sister app reads it later and drops its claim.
- The failure strip: if the sister app is downloading the model and holds its repo lock, the delete fails at once with `BusyError`; the claim is restored and the files are unchanged.

### The numbers on the stage

| Value | Meaning |
|---|---|
| two scopes | This App removes this app's claim; All Apps deletes the files even in use |
| 2.47 GB | the files that stay or go, depending on the scope |
| one delete note | `models/removed.json` records the deletion for the other apps |

### In code

`Store.Delete` follows spec §7.6 step 1 (`actnowkit@v0.9.1/models/decide.go:185-241`): Voxt's claim goes first; an exclusive repo lock is taken without waiting; with This App and another app still using the model it returns and leaves the files; otherwise `DeleteSnapshot` removes the files; only then, with All Apps and other users present, `AddTombstone` writes the note (`decide.go:228,234-238`). A repo lock held by another app that is downloading the model returns a `*fammodels.BusyError`, and the claim is restored (`Voxt/internal/models/claims.go:36-38,328-336`; `Voxt/docs/behavior.md:45,68`). The other app applies the tombstone on its next refresh (`actnowkit@v0.9.1/models/removed.go:119-142`; `Voxt/internal/models/manager.go:197-211`), so it drops its claim later (`Voxt/docs/behavior.md:71`). The stage's sister app, 2.47 GB and file count are constructed; the order, the scopes, the note and the failure are real.

### Next

The same Mac also has one pool of memory. How do two apps share it?

## Step 5 · Make room before loading

> **In one line:** An app's model budget is 60% of the Mac's memory minus what the other apps hold; when a load does not fit, the app drops its own models idle for 60 s first, largest first, then asks the others and loads anyway after a short wait.

### On the stage

- A 16 GB Mac; the family cap is 60%, 9.6 GB. The sister app holds 2.5 GB, so Voxt's budget is 9.6 − 2.5 = 7.1 GB.
- Voxt holds 5.0 GB and wants the 2.47 GB model: 5.00 + 2.47 = 7.47, which is 0.37 GB over the budget.
- Voxt drops its own idle model of 1.20 GB (largest first): 7.47 − 1.20 = 6.27, now under 7.1.
- If it were still short, Voxt sends a memory request to the other apps, waits 1 second, and loads anyway; a model counts as idle only after 60 s with no use.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 60% | the family's share of physical memory (`famruntime.FamilyCap`) |
| 9.6 GB | 60% of the constructed 16 GB Mac |
| 2.5 GB | the sister app's loaded models (constructed) |
| 7.1 GB | Voxt's budget: the cap minus the sister's bytes |
| 2.47 GB | the model Voxt wants, from Ch. 11 Step 3 |
| 0.37 GB | how far 5.00 + 2.47 goes past 7.1 |
| 1.20 GB, 60 s | the constructed idle model Voxt drops, and the idle threshold |

### In code

Each running app writes a runtime file, `runtime/<bundle id>.json`, with its pid, budget, loaded models (repo, revision, worker, bytes, and `idleSince` when idle) and its paste flag; every change rewrites it, and quitting removes it (`Voxt/internal/actnow/runtime.go:1-13,256-297`; `Voxt/docs/architecture.md:247`). `Budget` is `famruntime.Budget(0, famruntime.FamilyCap(physical), famruntime.OthersLoadedBytes(dir, bundleID))` (`runtime.go:122-124`), and the family's cap and idle rule are the spec's: 60% of physical memory and 60 s of idle (`Voxt/docs/behavior.md:76`). `Reserve` computes `need = bytes - (Budget() - othersOf(id))`; if it is positive, it sorts Voxt's own models idle for `UnloadIdleAfter` by bytes, largest first, unloads them and waits up to 3 s for them to leave; if still short, it sends `famruntime.RequestMemory` and waits 1 s, then loads anyway (`runtime.go:130-177`). `OnMemory` answers another app's request by unloading only models idle for 60 s; a model in use stays (`runtime.go:202-238`; `Voxt/docs/behavior.md:76`). The stage's 16 GB, 2.5 GB, 5.0 GB and 1.2 GB are constructed; the 60%, 60 s, 1 s wait, largest-first order and "load anyway" are real.

### Next

Memory is one shared resource. The clipboard is the other one.

## Step 6 · One clipboard, two apps

> **In one line:** Each app writes a paste flag while it uses the clipboard; another app waits at most 500 ms for that flag, then pastes anyway, so a paste never waits longer than 500 ms and two pastes can overlap after that.

### On the stage

- Two runtime files, one per app.
- The sister app is pasting, so its `pasting` is `true`; Voxt waits.
- If the sister clears its flag in time, Voxt sets its own `pasting: true`, writes the clipboard, sends ⌘V, restores the clipboard, then clears the flag.
- The red line states the timeout branch: at 500 ms Voxt pastes anyway, even if the sister flag is still `true`.
- The status line is derived from the same phase state, so it never says "voxt pasting" after both flags are false.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 500 ms | the longest wait for the other app's paste (`famruntime.PasteWait`) |
| one flag | each app's `pasting` in its runtime file |
| three steps | write the clipboard, send ⌘V, restore the clipboard |

### In code

`Runtime.Paste` calls `famruntime.WaitPasting` with the family dir and bundle id, sets `pasting` to true and writes the runtime file, runs the paste function, then clears the flag and writes again (`Voxt/internal/actnow/runtime.go:240-254`). `WaitPasting` polls every 20 ms and returns `false` at `PasteWait` = 500 ms while the other flag is still set (`actnowkit@v0.9.1/runtime/runtime.go:259-286`); `Paste` ignores that answer and pastes anyway, so two pastes can overlap after the timeout. The paste function is the usual route: write the clipboard, send ⌘V, and restore the clipboard when `textio.paste` returns (`Voxt/docs/behavior.md:76`). The stage's sister app and timeline are constructed; the flag, the 500 ms bound and the three clipboard steps are real.

### Not on the stage

The stage does not draw the family's shortcut-conflict checks, shared language and proxy settings, model-folder moves or the downloaded-range locks between two apps; those stay in `Voxt/docs/behavior.md` §3.19–3.29 and the `actnow` package.

### Next

The shared library and clipboard track ends here. Chapter 33 Step 1 opens the door a script uses to read the history: one local pipe, mode 0600, no network, with the switch off by default and the command exiting 3 without it.
