## Step 1 · One library, many apps

> **In one line:** Several small apps on one Mac keep their shared records in one family folder, and the family's `models.root` can point them all at one model folder, so a 2.47 GB speech model sits on disk once instead of once per app.

### On the stage

- Two apps, `VOXT` and a `SISTER APP`, both want the same speech model.
- The family folder is `Application Support/ActNow/`. It holds `family.json`, the shared `settings.json`, each app's manifest under `apps/`, each app's claim under `models/claims/`, and `models/removed.json`.
- `settings.json` carries `models.root`, which points at one model folder. When it is set, the apps use that folder together; when it is not, Voxt keeps its own.
- The model folder uses the Hugging Face layout: `models--<owner>--<name>/` with `blobs/`, `snapshots/<commit>/` and `refs/main`. Both apps point at snapshot `313d8501`.
- One copy is 2.47 GB; two separate copies would be 4.94 GB.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2.47 GB | the catalogue job from Ch. 11 Step 3: the model's nine files plus the VAD's two |
| 4.94 GB | two separate copies, 2 × 2.47 (constructed from the same size) |
| 313d8501 | the short commit of the pinned Qwen3-ASR 0.6B 4bit snapshot |

### In code

The family directory defaults to `~/Library/Application Support/ActNow` (`Voxt/internal/actnow/actnow.go:89-92`); v1.x's old layout is not used. The files under it are listed in `Voxt/docs/architecture.md:346`: `family.json`, `apps/<bundle id>.json`, `models/claims/<bundle id>.json`, `models/removed.json`, `runtime/<bundle id>.json` and the shared `settings.json`. An app writes its manifest at every start and when its version, shortcuts, capabilities or model folder change (`Voxt/internal/actnow/manifest.go:1-5,108-117`). The shared keys Voxt participates in are `general.language`, `network.proxy`, `network.hfEndpoints` and `models.root` (`Voxt/internal/actnow/shared.go:15-21`). The model folder is `$HUB`, `~/Library/Application Support/SGLang Omni/models` by default, in the standard Hugging Face layout (`Voxt/internal/actnow/library.go:1-5`; `Voxt/docs/behavior.md:43,74`). Sharing is not automatic: Voxt 2.0.1 defaults to its own folder and shares only when the family's `models.root` names one folder for all apps (`Voxt/docs/behavior.md:74`). The stage's two-app example is constructed; the file names, the layout and the pointer are real.

### Next

If one app already downloaded the snapshot, how does the other one know it may use it?

## Step 2 · A claim says I use this

> **In one line:** A claim is a small record that says an app uses a model; when the same repo and commit are already on disk, the other app downloads 0 bytes, shows "installed by" the first app, and writes its own claim only when the user chooses to use it.

### On the stage

- The model folder already holds snapshot `313d8501`, 2.47 GB, downloaded once; the claims folder holds only the sister app's claim.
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

> **In one line:** Removing Voxt's claim leaves shared files while another claim holds them; deleting for all apps writes a tombstone into `models/removed.json`, the other app reads it and drops its claim, and only then do the files go.

### On the stage

- One model, two claims.
- The left path removes only the Voxt claim: the sister claim keeps the files, so nothing is deleted.
- The right path writes a delete note into `models/removed.json`; the code calls this note a tombstone. The sister app reads it and drops its claim; with no claim left, the files are removed and the card offers a new download.
- The failure strip: if the sister app is downloading the model and holds its repo lock, the delete fails at once with `BusyError`, and the claim and files are unchanged.

### The numbers on the stage

| Value | Meaning |
|---|---|
| two scopes | This App removes this app's claim; All Apps removes the files even in use |
| one tombstone | `models/removed.json` records a deletion for the other apps |
| 2.47 GB | the files that stay or go, depending on the scope |

### In code

`Manager.Decide` answers whether other apps claim or load the model before the dialog is shown (`Voxt/internal/models/claims.go:25-35`; `Voxt/docs/behavior.md:68`). `Manager.Delete` takes a scope: with This App it removes Voxt's claim and lets the store delete the files only when no other claim or loaded model needs them; with All Apps it deletes the files even when another app uses them and writes a tombstone (`claims.go:38-55`; `Voxt/docs/behavior.md:45,68`). Other apps apply tombstones on their next refresh (`Voxt/internal/models/manager.go:197-211`; `Voxt/docs/behavior.md:71`), so the sister card becomes "download again". A repo lock held by another app that is downloading the model returns a `*fammodels.BusyError`; `Busy` recovers that app's bundle id, and nothing is removed (`claims.go:36-38,328-336`; `Voxt/docs/behavior.md:45`). The stage's sister app and the 2.47 GB are constructed; the scopes, the tombstone and the failure are real.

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

> **In one line:** Each app writes a paste flag while it uses the clipboard; another app waits at most 500 ms for that flag to clear, then pastes anyway, so two voice apps never overwrite each other's clipboard and neither one hangs.

### On the stage

- Two runtime files, one per app.
- The sister app is pasting, so its `pasting` is `true`; Voxt waits.
- The sister clears its flag. Voxt sets its own `pasting: true`, writes the clipboard, sends ⌘V, restores the clipboard, then clears the flag.
- The rule under the bar: wait at most 500 ms, then paste anyway.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 500 ms | the longest wait for the other app's paste (`famruntime.PasteWait`) |
| one flag | each app's `pasting` in its runtime file |
| three steps | write the clipboard, send ⌘V, restore the clipboard |

### In code

`Runtime.Paste` calls `famruntime.WaitPasting` with the family dir and bundle id, sets `pasting` to true and writes the runtime file, runs the paste function, then clears the flag and writes again (`Voxt/internal/actnow/runtime.go:240-254`). The paste function is the usual route: write the clipboard, send ⌘V, and restore the clipboard when `textio.paste` returns; the wait is 500 ms and then the paste proceeds even if the other app is still pasting (`Voxt/docs/behavior.md:76`). The runtime file is the channel: the other app reads it and waits in turn (`Voxt/docs/architecture.md:247`). The stage's sister app and the timeline positions are constructed; the flag, the 500 ms bound and the three clipboard steps are real.

### Not on the stage

The stage does not draw the family's shortcut-conflict checks, shared language and proxy settings, model-folder moves or the downloaded-range locks between two apps; those stay in `Voxt/docs/behavior.md` §3.19–3.29 and the `actnow` package.

### Next

The appendix ends here. Earlier chapters cover the pieces this shared layer connects: Ch. 9 the history and recording files, Ch. 11 the model files and deletes, Ch. 30 the helper process, and Ch. 31 the speech servers that load the models.
