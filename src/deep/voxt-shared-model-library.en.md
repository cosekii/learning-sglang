## Step 1 · One library, many apps

> **In one line:** Several small apps on one Mac keep their shared records in one family folder; at startup, with `models.root` unset, Voxt gathers the other apps' models into `~/Library/Application Support/SGLang Omni/models` and writes `models.root`, so a 2.47 GB speech model sits on disk once instead of once per app.

### On the stage

- Two apps, `VOXT` and a `SISTER APP`, both want the same speech model. Both are constructed as apps that follow `models.root`; each reads it at its own startup, so a setting written now is used when the other app next starts.
- At each startup Voxt opens `~/Library/Application Support/ActNow/` (creating it if missing) and reads `settings.json`. That folder holds `family.json`, the shared `settings.json`, `apps/`, `models/claims/` and `models/removed.json`. On the phone, the folder line compresses this to `family.json · settings.json · claims/`; `apps/` and `models/removed.json` are not drawn there.
- When the check passes (`models.root` unset, Voxt follows the family, the family folder is in a supported format), Voxt runs Gather. It hard-links the other apps' claimed models from libraries on the same disk into `~/Library/Application Support/SGLang Omni/models/`; nothing is downloaded (`0 B`). Other-volume libraries are skipped and do not block the root write. A model installed in an accepted source library but missing from the hub blocks the write; a claimed model absent from every source library does not.
- A hard link is another name for the same file on the same disk, so nothing is copied or downloaded. Gather calls `Import`, then `notBrought`, then writes `models.root` into `settings.json` with that folder. `notBrought` fails only when an accepted source library has the model installed and the hub does not; a claim absent from every source library returns `ImportAbsent` without an error and does not block the write. If an accepted same-disk model exists in a source but cannot come over (busy or an error), nothing is written and the next start retries. A chosen root, a newer family format, or `follow=false` (Voxt uses its own setting instead of the family's) skips Gather. Other-volume libraries are left to their own app and never hold back `models.root`.
- The model folder uses the Hugging Face layout: `models--<owner>--<name>/` with `blobs/`, `snapshots/<commit>/` and `refs/main`. Once `models.root` names it, apps that follow `models.root` read that library when they start and point at snapshot `a8379a2`: one 2.47 GB copy is stored; two 2.47 GB copies would total 4.94 GB. An app that does not follow `models.root` keeps its own folder.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2.47 GB | the catalogue job from Ch. 11 Step 3: the model's nine files plus the VAD's two |
| 4.94 GB | two 2.47 GB copies total 4.94 GB (constructed from the same size) |
| a8379a2 | the short commit of the pinned Qwen3-ASR 1.7B 8bit snapshot, the 2.47 GB model |
| 0 B | downloaded by Gather: other apps' models come over by hard links on the same disk |

### In code

The family directory defaults to `~/Library/Application Support/ActNow` (`Voxt/internal/actnow/actnow.go:83-92`); v1.x's old layout is not used. The files under it are listed in `Voxt/docs/architecture.md:346`: `family.json`, `apps/<bundle id>.json`, `models/claims/<bundle id>.json`, `models/removed.json`, `runtime/<bundle id>.json` and the shared `settings.json`. An app writes its manifest at every start and when its version, shortcuts, capabilities or model folder change (`Voxt/internal/actnow/manifest.go:1-5,108-117`). The shared keys Voxt participates in are `general.language`, `network.proxy`, `network.hfEndpoints` and `models.root` (`Voxt/internal/actnow/shared.go:19-25`).

At start `openFamily` calls `actnow.Open`, which ensures the family folder and `family.json`, reads `settings.json`, and resolves `$HUB`: the family's `models.root` when Voxt follows it and it is set, else Voxt's own `~/Library/Application Support/SGLang Omni/models` (`Voxt/internal/actnow/actnow.go:83-92,142-152`; `Voxt/internal/models/hub.go:106-114`). Then `startFamily` runs in the background; after the first-start migration it calls `gatherModels` (`Voxt/family.go:77-108`). `gatherModels` returns without doing anything when `models.root` is already set, the family folder is in a newer format than this Voxt knows (its `ReadOnly` flag is set when `family.json`'s spec version is newer, and Voxt writes nothing there; `Voxt/internal/actnow/actnow.go:103-110`), or Voxt does not follow `models.root` (`Voxt/family.go:60-72`); the follow flag for `models.root` is `false` when the user chose a different setting for Voxt, and a missing flag counts as following (`Voxt/internal/settings/family.go:46-50`; `Voxt/internal/actnow/actnow.go:142-152`).

Otherwise `models.Manager.Gather` ensures the hub, hard-links the other apps' claimed models from the library each keeps them in (an empty claim root means the family's old default, `ActNow/models/hub`) into `SGLang Omni/models`, and accepts only libraries on the same disk (`sameDisk` calls `models.SameVolume`; `Voxt/family.go:70`; `Voxt/internal/models/claims.go:162-191,193-204`). `want` contains only claims from accepted same-disk libraries: `others` drops a library when `keep(root)` is false (`claims.go:180,196-209`), so other-volume models are never brought, never fail `notBrought`, and do not block `commit`. `Gather` then calls `Import`, `notBrought`, and `commit`, which writes `settings.json: models.root = <Voxt hub>` (`Voxt/family.go:71`; `Voxt/internal/models/claims.go:175-190`). `notBrought` (`claims.go:230-240`) only marks a repo missing when some source has it installed (`there == true`) and the hub does not; if every source lacks the installed snapshot, `Import` returns `ImportAbsent` without an error (`actnowkit@v0.9.1/models/import.go:228-237`; the absent wanted case is tested in `actnowkit@v0.9.1/models/v08_test.go:134-144`), `notBrought` adds nothing, and `commit` still writes `models.root`. An accepted same-disk model that exists in a source but cannot be brought (busy or an error) returns before `commit`: `models.root` stays unset and the next start tries again; a library on another disk is skipped and its app brings its models over itself (`claims.go:169-174`). Once `models.root` names that folder, an app that follows `models.root` reads that folder and uses it at its next start; claims still decide which app uses which model (Step 2). This is a format check, not a Unix write-permission check: on a supported folder where writing is denied, `ReadOnly` stays false, Gather attempts the work and fails, which also writes no root and retries next start. So sharing is automatic only under those conditions: a user-chosen root stays, and a newer family format or `follow=false` skips the write. The stage's two-app example is constructed; the paths, defaults, order and 2.47 GB job size are real.

### Next

If one app already downloaded the snapshot, how does the other one know it may use it?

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

So a claim decides whether the model counts as installed. What happens when someone wants the files gone?

## Step 3 · Who gets to delete it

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

The same Mac also has one pool of memory and one clipboard. How do two apps share them?

## Step 4 · Make room before loading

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

## Step 5 · One clipboard, two apps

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
