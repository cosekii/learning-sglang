## Step 1 · Three things, not one

> **In one line:** Model files live on disk, the model server runs in memory, and the app is the program itself; the model arrives after install and is about nine times the 0.1.0-beta.1 app.

### On the stage

- Left blue panel: **model files**, 2.47 GB, the model's nine files in a Mac folder; that folder is the model library. The files are downloaded after install.
- Middle amber panel: **model server**, not started yet; the local model server from Ch. 4 Step 1 that turns recorded audio into text. It starts on first use and, after use, waits ten minutes with no use before a stop request. Step 4 shows it running and the Silero VAD server beside it.
- Right blue panel: **app**, 280 MB for the documented 0.1.0-beta.1 build, the app the user opened, installed separately from models.
- The top arithmetic is 2,467,856,503 ÷ 280,000,000 ≈ 8.8, shown as about 9×. The bottom arithmetic adds the largest file and the other eight.
- The legend says blue = a file on disk, amber = a program (not a file).
- Three consequence lines: an app update downloads no model; a server stop deletes no file; deleting a model requests removal of its files and updates no app. From the second phase the model card shows 2.47 GB and the lines add the surviving size: the 2.47 GB stays for the first two, the 280 MB app stays for the third. In the first phase the card reads 0 B and the lines omit those sizes.

### Formula

$$
\text{model bytes} = \sum_{f \in \text{files}} \text{size}(f)
$$

$$
\text{ratio} = \frac{\text{model bytes}}{\text{app bytes}}
$$

**In words:** the nine model files add up to 2,467,856,503 B, about 2.47 GB. The app is 280 MB, so the model is 2,467,856,503 ÷ 280,000,000 ≈ 8.8 times the app, shown as about 9×.

<div style="overflow-x:auto">

| Symbol | What it is | Size | Source |
|---|---|---|---|
| $f$ | one file of the default speech model | 9 files | `catalog.go:204-214` |
| $\text{size}(f)$ | that file's size | bytes | the catalogue's `File.Size` |
| model bytes | all nine files together | 2.47 GB | this step's sum |
| app bytes | the documented 0.1.0-beta.1 app | 280 MB | `docs/release.md` |
| ratio | the model against the app | 8.8 | this step |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Arithmetic | Result |
|---|---|---|
| other eight files | $1{,}161 + 7{,}188 + 142 + 1{,}671{,}853 + 78{,}968 + 330 + 12{,}487 + 2{,}776{,}833$ | 4,548,962 B |
| model bytes | $2{,}463{,}307{,}541 + 4{,}548{,}962$ | 2,467,856,503 B ≈ 2.47 GB |
| ratio | $2{,}467{,}856{,}503 \div 280{,}000{,}000$ | 8.8, shown as 9× |

</div>

### Why they are separate

The app ships the code that runs a model: the Go app, the Swift helper and the omni runtime binaries (`docs/release.md`). The omni runtime runs a downloaded model as a separate local server, and Voxt talks to that server (`internal/omni/doc.go:1-5`, `31-35`). The app does not ship the model weights. When the user chooses a speech model, Voxt downloads it into the model library, which defaults to `~/Library/Application Support/SGLang Omni/models` (`hub.go:106-119`). Other ActNow apps can share that library. The 280 MB measurement belongs to the documented 0.1.0-beta.1 build, not to every release.

That gives three different lifetimes. The files stay until someone deletes them. A server process outlives each use by its configured idle interval. An in-app update replaces the app. Chapters 4 and 10 already introduced the local model server and the model files; this step adds one idea, that their results differ. Mixing them up leads to wrong expectations: "updating the app will download the new model", "stopping the server deletes its files", or "deleting a model uninstalls the app".

### Next

Step 2 looks at what exactly is stored: one pinned commit and a file list with hashes.

## Step 2 · A pinned snapshot

> **In one line:** One new idea: a pinned snapshot. The catalogue names a repository, one commit and each file's size and ID; LFS uses SHA-256, other files use git blob IDs, and the folder uses the full commit.

### On the stage

- Left blue card: the model's online home, repo `mlx-community/Qwen3-ASR-1.7B-8bit`, and the commit label `a8379a2`, one saved version. A pinned snapshot is one exact version.
- Right file panel: nine files, with the 2.47 GB total summed in Step 1. `model.safetensors` is 2.46 GB; it is the big LFS file, so it uses SHA-256 `bf304b…`. `vocab.json` is 2.78 MB; it is an ordinary git file, so it uses its git blob ID (a byte ID). Seven more files follow.
- Below: the on-disk path <code>models--<wbr>mlx-community--<wbr>Qwen3-ASR-1.7B-8bit</code> / <code>snapshots/<wbr>a8379a2e2f9e313c9292<wbr>cdf1af4055ab56d50d55</code>. The folder uses the full commit, not the short label.
- Two lines: a repo can change, so the commit fixes the tested files; LFS files use SHA-256, other files use git blob IDs, and both check this commit's bytes.

### Formula

$$
\begin{aligned}
&\text{snapshot} =\\
&\operatorname{join}(\$HUB,\\
&\quad\texttt{models--}\langle owner\rangle\\
&\quad\texttt{--}\langle name\rangle,\\
&\quad\texttt{snapshots},\ \langle commit\rangle)
\end{aligned}
$$

$$
\begin{aligned}
&\text{LFS file: }\ \mathrm{SHA256}(\text{file}) = \text{listed hash},\\
&\text{other file: git blob ID matches}
\end{aligned}
$$

**In words:** the full commit names the one snapshot folder; each fingerprint then checks that the bytes in that folder are the bytes the catalogue tested, so a repo that changed later cannot slip new files in.

<div style="overflow-x:auto">

| Symbol | What it is | Size | Where it comes from |
|---|---|---|---|
| <code>$HUB</code> | the model library folder | — | `hub.go:106-119` |
| snapshot | the folder holding one commit's files | — | `hub.go:89-104` |
| file | one listed model file being checked | bytes | the catalogue |
| $\langle owner\rangle$ | the Hub owner | `mlx-community` | the catalogue's `Repo` |
| $\langle name\rangle$ | the Hub repo name | `Qwen3-ASR-1.7B-8bit` | the catalogue's `Repo` |
| $\langle commit\rangle$ | the pinned revision | `a8379a2e…` | `catalog.go:203` |
| hash | an LFS file's SHA-256 fingerprint | 64 hex digits | the catalogue's `File.SHA256` |
| git blob ID | a non-LFS file's content ID | git's blob ID | `hub.go:28-44` |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Arithmetic | Result |
|---|---|---|
| files | the catalogue lists them | 9 |
| weights | `model.safetensors` | 2,463,307,541 B ≈ 2.46 GB (rounded) |
| `vocab.json` | 2,776,833 B ÷ 1,000,000 | 2.78 MB |
| total | Step 1's nine-file sum | 2,467,856,503 B ≈ 2.47 GB |

</div>

### Why a commit, not a name

A Hugging Face repo can gain files or change them after a tag moves. The catalogue stores the commit ID, so the app asks for exactly the files it was tested with (`internal/models/catalog.go:105-114`). `Accept` adds other commits the runtimes were checked with: one of them on disk is used instead of downloading the pinned one (`catalog.go:108-111`). The step's one new idea is this pinned identity; the two checks below are how it is held, not a second lesson.

The integrity check is the second half. For a large weight file the Hub keeps the blob in Git Large File Storage (LFS), and its name is the SHA-256 (`catalog.go:84-94`). `Entry` copies the catalogue's SHA-256 only for an LFS file; the download checks that fingerprint, so a truncated or corrupted file produces an error instead of loading. Non-LFS files leave that SHA-256 field empty in the download entry and are checked by their git blob ID (`hub.go:28-44`, `internal/models/models_test.go:235-250`). A hash is only a content fingerprint: matching bytes produce the same ID.

### Next

Step 3 follows one download: what it carries, when it can stop, and what it checks.

## Step 3 · The download job

> **In one line:** One job downloads the model and the models it needs, keeps the bytes when the user cancels, checks each file, and leaves 2 GB free on the disk.

### On the stage

- Top panel: a download bar with the part already here. The red line is the cancel point; the text says the next start continues from there. The total is 2.47 GB.
- Under the formulas the stage reads this one job's chain: an earlier start canceled at 40%, the next start continues from 40% through 70%, then 11/11 checks pass. The 40% and 70% are teaching-example progress points on this bar, not measurements.
- Three cards: **reserve** 2 GB of free space, a download budget rather than model bytes, and hfhub's own default when the setting is zero (hfhub is the download helper); **check** every file, using SHA-256 for LFS and git blob IDs for the others, with an error on a mismatch; **VAD** the 1.24 MB Silero voice detector, a second small model the main model needs; it has its own two files and finds speech, and it rides in the same job.
- Formula: 2,467,856,503 B + 1,238,323 B = 2,469,094,826 B; 1,238,323 ÷ 2,469,094,826 × 100 ≈ 0.05%.
- **VAD** says the main model requires this second small model; cancelling keeps the partial files.
- On a fresh install the job is done only when all nine model files and the VAD's two files pass their checks: 9 + 2 = 11 files. Once the VAD is already on disk, a later job skips it and covers only the model's nine.

### Formula

$$
\text{job bytes} = \sum_{m \in \text{job}} \sum_{f \in m} \text{size}(f)
$$

$$
\text{VAD share} = \frac{\text{VAD bytes}}{\text{job bytes}} \times 100\%
$$

**In words:** a fresh-install job fetches two models, the main model and Silero VAD. Add every file: 2,467,856,503 + 1,238,323 = 2,469,094,826 B, about 2.47 GB; the VAD is 1,238,323 ÷ 2,469,094,826 ≈ 0.050% of it.

<div style="overflow-x:auto">

| Symbol | What it is | Size | Source |
|---|---|---|---|
| job (fresh install) | the model plus the models it needs | 2 models | `manager.go:269-281` |
| $m$ | one model in the job | — | the catalogue |
| $f$ | one file of $m$ | — | the catalogue |
| $\text{size}(f)$ | that file's byte count | bytes | the catalogue's `File.Size` |
| VAD bytes | Silero VAD's two files | 1.24 MB | `catalog.go:352-354` |
| job bytes | everything this fresh-install job fetches | 2.47 GB | this step |
| VAD share | VAD bytes divided by job bytes, times 100 | 0.050% | this step's arithmetic |

</div>

### The numbers on the stage

<div style="overflow-x:auto">

| Quantity | Arithmetic | Result |
|---|---|---|
| model | nine files | 2,467,856,503 B |
| VAD | $463 + 1{,}237{,}860$ | 1,238,323 B |
| job (fresh install) | $2{,}467{,}856{,}503 + 1{,}238{,}323$ | 2,469,094,826 B ≈ 2.47 GB |
| job files (fresh install) | 9 model + 2 VAD | 11 files |
| VAD share | $1{,}238{,}323 \div 2{,}469{,}094{,}826 \times 100$ | 0.050% |

</div>

### What cancel keeps

`Manager.Download` builds one job for the model and its missing needs, then starts that job on one goroutine. `run` fetches the models in sequence, not one goroutine per model (`manager.go:254-291`, `319-339`). `Cancel` stops the job while the bytes already written stay in the library (`manager.go:293-303`). A later download sees the partial blobs and continues instead of starting over (`internal/models/manager_test.go:458-482`). A stopped download's `Done` is what it kept (`manager.go:60-63`). A content mismatch is an error; the chapter does not claim an automatic second fetch. The stage's 40% and 70% are teaching-example progress points on that bar, not recorded measurements; the code fixes only that a cancel keeps what arrived and a later start continues.

Before it starts, the job leaves free space. `Options.ReserveBytes` is that room; zero means hfhub's 2 GB, and a negative value turns the reserve check off (`manager.go:33-35`). With the check on, a full disk fails the download before it fills the last bytes.

The job also carries the models the entry needs. The default speech model lists Silero VAD in `Needs`, so a fresh install downloads both (`catalog.go:201`, `manager.go:269-281`). After the first speech model, the VAD is already on disk and the next job skips it (`manager.go:270-272`). Silero is a small model that finds speech. It takes over the detection job from the energy detector in Ch. 3 Step 8, which found speech from loudness and remains the fallback (`internal/omni/doc.go:77-83`). Step 4 shows Silero's separate server.

### Next

Step 4 turns from the files to the process that reads them.

## Step 4 · The speech server

> **In one line:** Files stay on disk; using a model starts a separate server process, the first request waits for that server's ready signal and then gets its first text, and Automatic mode asks an idle server to stop after ten minutes.

### On the stage

- Left blue panel: **on disk**, the snapshot folder `Qwen3-ASR-1.7B-8bit`, 2.47 GB, stays after the server exits.
- Right amber panel: **in memory**, `qwen3_asr_server`, loads one ASR model from the folder, and Silero VAD has its own small server. Automatic mode uses ten idle minutes; the next use restarts a stopped server.
- The in-memory panel's last line is the first request: while the server is starting it waits for ready, then its first text comes back, and after that it is idle again. The cold and warm first-text times measured for this wait sit in the page's leaves-out record (#4497).
- One warning line states the start failure boundary: a start attempt that has not said it is ready within 180 s is killed, and if no attempt becomes ready the first request gets an error instead of text.
- On a phone the stage keeps the two model boxes; the 180 s start warning is in this deep dive instead, so the stage, caption and controls fit one screen.
- The idle timer only sends a stop request (`server.go:241-251`); the unload completes when the process exits (`process.go:188-205`).
- Footnote: Settings offers 5, 15, 30 or 60 minutes, or keep until quit.

### Formula

$$
\begin{gathered}
t_{\text{stop request}} = t_{\text{last use}} + T_{\text{idle}}\\
(T_{\text{idle}} \ge 0)\\
T_{\text{idle}} < 0 \Rightarrow \text{no idle stop}
\end{gathered}
$$

**In words:** an unused server is asked to stop 10 minutes after its last use; if the idle setting is negative, it is never stopped for being idle.

| Symbol | What it is | Size |
|---|---|---|
| $t_{\text{last use}}$ | when the last use of the server ends | — |
| $T_{\text{idle}}$ | the configured unused interval; a negative value disables idle unloading | 10 min in Automatic |
| $t_{\text{stop request}}$ | when an unused server is asked to stop | $t_{\text{last use}} + T_{\text{idle}}$ |

Sources: <code>server.go:<wbr>60-64</code>, <code>215-229</code>; <code>settings/<wbr>models.go:<wbr>105-135</code>, <code>server.go:<wbr>231-251</code>; <code>DefaultIdleTimeout</code>, <code>runtime.go:<wbr>31</code>.

### The numbers on the stage

| Setting or event | What the code does |
|---|---|
| Automatic | $T_{\text{idle}} = 10$ min |
| Settings | 5, 15, 30 or 60 min; keep until quit disables the idle timer |
| Next use after a stop | start the server again |

### The failure boundary

The stage's warning line shows the per-attempt readiness timeout and the error after the last attempt.

$$ \text{not ready in } 180\ \text{s} \Rightarrow \text{process killed} $$
$$ \text{no attempt ready} \Rightarrow \text{request errors} $$

| Rule | What it is | Where it comes from |
|---|---|---|
| 180 s | the timeout for each start attempt, not a promised loading time | <code>DefaultStartTimeout</code>, <code>runtime.go:<wbr>30</code>, <code>44-46</code> |
| final failure | when no attempt becomes ready, the last error reaches the caller | <code>server.go:<wbr>155-162</code>; <code>process.go:<wbr>140-164</code> |
| 180 s = 3 min | the same timeout, converted | not drawn |

**Not on the stage:** a start that used a saved draft is retried once without the draft before the failure becomes final (`server.go:155-162`). The stage says “no attempt” to cover that retry without drawing it.

### Why a process at all

The runtime binaries live inside the app bundle, but a loaded model is not the app. `Runtime` starts a server when a model is acquired and supervises it (`runtime.go:122-143`, `191-228`). The server reads the model from its snapshot folder; that is why the files must stay while the process runs. Silero VAD has its own `silero_vad_server`, started on first use beside the ASR server (`internal/omni/models.go:60-63`, `internal/omni/vad.go:23-44`).

Only one speech model runs at a time. Taking a speech model retires the other speech models' servers, and they stop once their uses end (`runtime.go:191-228`). Automatic leaves the runtime's ten-minute default. Settings passes `KeepLoaded` to `SetIdleTimeout`: 5, 15, 30 or 60 minutes, or a negative duration for keep until quit (`models_controller.go:280-306`, `settings/models.go:105-135`). The first load can compile Metal kernels; the 180-second timeout kills a start attempt that never becomes ready, and a draft-backed start is retried once without its draft before the error reaches the request (`runtime.go:29-30`, `44-46`, `server.go:155-162`).

### Next

Step 5 turns to deleting a model: four events in order, two scopes, and what a locked delete does.

### Sources

The public startup, readiness and UI records sit in this page's “What this chapter leaves out, and why”; this step stays on the speech server's lifetime.

## Step 5 · Deleting a model

> **In one line:** Deleting one model runs four events without waiting for the server to exit; This App keeps files another app still claims or loads, All Apps removes them and leaves a tombstone, and another app's repo lock makes the delete fail at once.

### On the stage

- The top row is labelled **SUCCESS RUN · four events · one scope**: `1 · REQUEST UNLOAD` only asks the speech server to stop, so the process may still run; `2 · STOP DOWNLOAD` cancels Voxt's own download; `3 · DROP CLAIM` removes Voxt's keep-this-model record; `4 · REQUEST DELETE` asks for file removal.
- As the phases pass, each card's last word changes from `waiting` to `asked`, `stopped`, `dropped` or `requested`, and the line under the row counts `event 1 of 4` to `event 4 of 4`. The focus ring moves card to card, so the picture shows the order rather than only the list.
- The delete request goes out at event 4 and does not wait for the server process to exit; the unload finishes on its own when the process exits (Ch. 11 Step 4's phase line).
- The next row is labelled **ONE SCOPE PER RUN · the two outcomes are alternatives**: **case A · This App** drops our claim and keeps the files another app still claims or loads; **case B · All Apps** drops our claim too, removes the files even while other apps use them, and writes a tombstone. A run has one scope, so A and B are two possible runs, not two results of one run.
- The dashed strip is **case C · lock held · a different run**: after `3 · DROP CLAIM` the delete enters `4 · REQUEST DELETE` and asks for an exclusive repo lock without waiting; another app downloading the model holds that lock, so the saved claim is restored and the delete returns `BusyError`, and `DeleteSnapshot` never runs, so no file is removed.
- Footnote: `claim` is the keep-this-model record, the `scope` is This App or All Apps, and a `tombstone` is the removal record the other apps read.
- On a phone the stage keeps the four cards, the count, the two one-line scope outcomes and the lock case, all with the same labels; the definitions are in this deep dive.

### Formula

$$
\begin{gathered}
\text{success with scope } s \iff \text{claim dropped} \land \text{scope } s \text{ applied}\\
\text{repo lock held} \Rightarrow \text{claim dropped} \to \text{lock fails} \to \text{claim restored} \land \text{no snapshot removed}
\end{gathered}
$$

**In words:** a delete succeeds when Voxt's claim is dropped and the run's one scope has been applied to the files; a repo lock held by another app is a failure, not a slower completion: the claim is put back and no snapshot is removed.

| Symbol | What it is | Value in this example |
|---|---|---|
| claim | Voxt's record saying it keeps this model | dropped at event 3 on every run; restored on case C |
| scope | This App or All Apps, chosen by the user | one per run: case A or case B |
| tombstone | a removal record other apps read | written only under All Apps |
| repo lock | the lock another app holds while downloading the model | absent in the success path |

Sources: <code>internal/<wbr>local/<wbr>library.go:<wbr>72-79</code>; <code>internal/<wbr>models/<wbr>claims.go:<wbr>33-55</code>, <code>328-336</code>; <code>internal/<wbr>models/<wbr>manager.go:<wbr>188-201</code>.

### The numbers on the stage

| Item | What the code does |
|---|---|
| events | 4, run once per successful delete, in the order drawn |
| count | event 1 of 4 → event 4 of 4, one card per phase |
| scopes | 2 alternatives: case A keeps shared files, case B removes them and writes a tombstone |
| unload | request only: the server process may still be running when the delete returns |
| failure | case C drops the claim, fails to take the lock, restores the claim, returns BusyError, and removes no snapshot |

### Why the delete does not wait

`Library.Delete` calls `Unload`, then immediately calls `models.Manager.Delete`; it does not wait on the server's `stopped` channel (`internal/local/library.go:72-79`, `runtime.go:249-266`). `Unload` retires the server: an idle process stops at once, a busy process stops after its uses end (`server.go:215-229`, `253-287`). `Manager.Delete` clears the download, then asks actnowkit to delete the entry (`internal/models/claims.go:40-55`); a partial download goes the same way. With scope ThisApp the call removes Voxt's claim and deletes the files only when no other app claims or loads them; with scope AllApps it deletes the files even when other apps use them and writes a tombstone that the other apps apply when they next refresh (`internal/models/manager.go:188-201`). The order inside the delete is fixed: Voxt's claim goes first, then an exclusive repo lock is taken without waiting, and only then does `DeleteSnapshot` run; when another app holds the lock, `Delete` restores the saved claim, returns a `*fammodels.BusyError` that names that app, and never calls `DeleteSnapshot` (`actnowkit@v0.9.1/models/decide.go:185-241`).

### Next

Step 6 turns to the third thing: the app bundle and its updater.

## Step 6 · The app updates on its own track

> **In one line:** With Voxt's update feed, the updater replaces the app and a restart finishes; feedless releases offer an external installer, and neither path touches the model folder.

### On the stage

- Left panel: the in-app route with the feed. Every phase keeps the line that names what a feed is: the list of new versions. The constructed example has `Voxt 2.0.0` running. From phase 1 the feed lists `Voxt 2.1.0`, labelled `listed in feed`; only from phase 3, when the bundle and its helper are the `2.1.0` files, does the card read `on disk`. The helper ships inside the app bundle, so a replaced on-disk `Voxt 2.1.0` is never shown beside an on-disk helper `2.0.0`.
- Right panel: a release build without a feed reads the newest release `voxt-v2.1.0`. An asset matches only when its name ends in `.dmg` and holds the new version string `2.1.0`, so `Voxt-2.1.0.dmg` matches and `Voxt-2.0.0.dmg` does not. A match downloads that DMG; only when none matches does it open the release page. The app does not replace itself. A development build has no updater.
- Middle strip: **the model folder**, `SGLang Omni/models`, 2.47 GB, untouched by both update routes.
- Bottom flow, **until restart**, with version cards: the running app and the helper on disk both start at `2.0.0`, so the versions match and the helper runs. After the bundle swap the app is still `2.0.0` while the helper on disk is `2.1.0`. The app's helper manager compares the two versions, sees `2.0.0 ≠ 2.1.0`, and refuses to start helper `2.1.0`. A restart puts app `2.1.0` in place, so app `2.1.0` and helper `2.1.0` match and the helper runs again. The helper is the companion program from Ch. 2 Step 1.

### Formula

$$
\begin{gathered}
\text{in-app update done}\\
\iff \text{bundle replaced}\\
\land \text{app restarted}
\end{gathered}
$$

**In words:** replacing the bundle only puts the new files on disk. The old app is still running, so the update is not done until the app restarts and the new version runs. Replacement alone does not finish it.

| Symbol | What it is | Where it comes from |
|---|---|---|
| in-app update done | the new version can take over | this step's completion condition |
| bundle replaced | `Voxt 2.1.0` has replaced `Voxt 2.0.0` on disk | the constructed example on the stage |
| app restarted | the new process has replaced the running old process | `updates.go:245-253` |

### The numbers on the stage

<div style="overflow-x:auto">

| Bundle replaced | App restarted | Result |
|---|---|---|
| Yes, `Voxt 2.1.0` is on disk | No, `Voxt 2.0.0` is still running | Not done; a card asks for a restart |
| Yes | Yes | The in-app update is done |

</div>

### The update's parts

<div style="overflow-x:auto">

| Part | What happens | Where it comes from |
|---|---|---|
| check | every 24 hours by default; the user can disable automatic checks | `Voxt/updates.go:68-74`, `179-209`; `updates_github.go:361-387` |
| install | manual by default; optional automatic installation can install without asking | `updates.go:4-6`, `179-209`; `docs/release.md:406-410` |
| replace with a feed | the updater replaces `Voxt.app` while the old version runs, using a delta when available | `updates.go:12-16` |
| fallback without a feed | a release build cannot update itself; an asset matches when its name ends `.dmg` and holds the new version string (`Voxt-2.1.0.dmg` yes, `Voxt-2.0.0.dmg` no); a match downloads that DMG, and the release page opens only when none matches | `updates_github.go:3-18`, `185-190`, `361-387` |
| mismatch | the helper on disk is the new version's; the supervisor does not start it | `updates.go:12-16` |
| restart | a card offers Restart Voxt; a restart finishes an in-app update | `updates.go:245-253` |
| watch | the running app looks for an installed update every minute | `updates.go:114-116`, `213-228` |
| source | update feed, GitHub fallback, or no updater | `internal/updates/updates.go:13-22`, `main.go:127-136` |

</div>

### In code

The feed the updater reads is the update manifest `update-darwin-arm64.json`: each entry gives the new version's archive url and size with a signature beside the archive. The signature covers the downloaded archive, not the JSON list; the private key signs the tar.gz and delta packages (`Voxt/docs/release.md:61`, `:136`).

### Why the restart

With the update feed, the updater replaces files on disk, but the running process keeps the code it started with. The helper is a separate program on disk, the companion from Ch. 2 Step 1, and after the swap it belongs to the new version. The supervisor is the app-side manager that starts the helper. It compares the helper with the running app and refuses to start a mismatched one (`updates.go:12-16`). In the constructed example the running app is `2.0.0` and the helper on disk is `2.1.0`; `2.0.0 ≠ 2.1.0`, so the supervisor does not start helper `2.1.0`. That is why transcription can stop working, or a card appears, until the app restarts as `2.1.0` and matches helper `2.1.0`.

Only release builds have update support, so a development build does not replace itself. A feedless release uses the GitHub fallback and gives the user an external installer instead (`updates_github.go:3-18`). The beta channel is a switch in Settings, defaulting to on while the running version is itself a beta (`updates.go:18-24`, `187-203`). Release-built beta versions and stable versions can both use this channel logic.

The model folder plays no part here. An app update replaces or downloads `Voxt.app`; it does not download, delete or move the model files. The other direction is also true: deleting a model does not change the app. The `2.0.0 → 2.1.0` labels are a constructed example, not a measured release update.

### Next

Step 7 puts the four actions into one table.

## Step 7 · Four actions, four endings

> **In one line:** A download ends when the checks pass and the files are in the library, a delete succeeds when Voxt's claim is dropped and the chosen scope is applied, an unload when the process exits, and an in-app update after the app restarts; the completion tests are distinct, and the delete also requests an unload but does not wait for the exit. A repo lock held by another app makes the delete fail with `BusyError`, not finish.

### On the stage

Each row names its three fields: `thing`, `action`, `done when`. A **claim** is Voxt's keep-this-model record; the **choice** is This App or All Apps; a **tombstone** is a deletion record the other apps read; a **repo lock** can mean another app is downloading the model.

| thing | action | done when |
|---|---|---|
| model files (fresh install) | download | every content check passes, files sit in the library |
| model files (delete) | delete; the request also asks for an unload but returns without waiting for the exit | success: the claim is dropped and the scope is applied: with This App the files go only when no other app claims or loads them, otherwise the shared files stay; with All Apps files are removed even in use and a tombstone is written |
| speech server | unload | the process exits, memory is freed |
| app bundle | in-app update | the bundle is replaced, the app restarts |

- Each row has a status chip that moves from in progress to done: this fresh-install download from `checking…` to `11/11 ✓` (nine model files plus two VAD files), the delete from `in library` to `done ✓`, the server from `running` to `exited ✓`, the app bundle from `old bundle` to `restarted ✓`. The four completion tests are distinct; the row order is presentational.
- Three boundary lines: updating the app downloads no model; stopping the server deletes no file; deleting a model updates no app.
- A dashed line separates a failed delete from the four completion tests: if another app holds the repo lock, `Manager.Delete` returns `BusyError`, the claim is not dropped and the files are unchanged.
- The closing panel shows a meeting with two candidate sound sources, the microphone and other apps, and asks which sounds Voxt records.

### Formula

$$
\begin{gathered}
\text{download done} \iff \text{checks pass}\\
\land \text{files in library}
\end{gathered}
$$
$$
\begin{gathered}
\text{delete done} \iff \text{claim dropped}\\
\land \text{scope outcome applied}
\end{gathered}
$$
$$
\begin{gathered}
\text{delete failed} \iff \text{repo lock}\\
\text{held by another app}\\
\Rightarrow \text{BusyError, nothing changed}
\end{gathered}
$$
$$
\text{unload done} \iff \text{server process exited}
$$
$$
\begin{gathered}
\text{in-app update done} \iff \text{bundle replaced}\\
\land \text{app restarted}
\end{gathered}
$$

**In words:** a download finishes when its checks pass and its files are in the library; a delete finishes when Voxt drops its claim and applies the chosen scope; an unload finishes when the server process exits; an in-app update finishes after the bundle is replaced and the app restarts. A delete that meets another app's repo lock has failed: the claim and the files stay.

| Symbol | What it is | Where it comes from |
|---|---|---|
| download done | the completion condition for this fresh-install job's files | Step 3 |
| checks pass | the nine model files and the two VAD files match their fingerprints (fresh install; a later job that already has the VAD checks only the nine) | Steps 2 and 3 |
| files in library | the files are in the model library on disk | Steps 1 and 2 |
| delete done | the completion condition for deleting a model from Voxt | Step 4 |
| claim dropped | Voxt stops claiming the model, so no other app is waiting on it | Step 4 |
| scope outcome applied | This App removes the files only when no other app claims or loads them, and keeps shared files otherwise; All Apps removes them even when another app uses them and leaves a tombstone | Step 4 |
| delete failed | another app holds the repo lock, so `Manager.Delete` returns `BusyError`; the claim and the files are unchanged | Step 4 |
| unload done | the completion condition for freeing the server's memory | Step 4 |
| server process exited | the program running the model has stopped | Step 4 |
| in-app update done | the new version can take over | Step 5 |
| bundle replaced | the new app bundle has replaced the old one on disk | Step 5 |
| app restarted | the new process has replaced the old process | Step 5 |

### The numbers on the stage

| Action | What the stage shows when it is done |
|---|---|
| download | the chip reads `11/11 ✓` on this fresh-install job: the nine model files and the two VAD files pass their checks, and the files are in the library; a later job that already has the VAD checks only the nine |
| delete (success) | the chip reads `done ✓`: Voxt drops its claim and the scope outcome is applied: This App removes the files only when no other app claims or loads them and keeps shared files otherwise; All Apps removes them even in use and writes a tombstone. The request returns before the speech server exits |
| delete (failure) | the dashed line, not the chip, says the outcome: another app holds the repo lock, `Manager.Delete` returns `BusyError`, and the claim and files are unchanged |
| unload | the chip reads `exited ✓`: the server process exits and frees its memory |
| in-app update | the chip reads `restarted ✓`: the bundle is replaced and the app has restarted |

### Why the boundaries matter

Each mechanism has its own trigger and success test. A download can fail from a bad network, a full disk or a content mismatch (`internal/models/manager.go:319-384`). An active use is not an unload failure: the server stops taking new work and waits for that use, with no fixed time bound (`runtime.go:249-266`, `server.go:215-229`). A delete request asks for an unload and then returns before the server process exits, so its completion is the claim being dropped and the scope outcome applied, not the process stopping (`internal/local/library.go:72-79`, `internal/models/claims.go:33-55`). A shared file can stay under This App. A repo lock held by another app is a failure, not a completion: `Manager.Delete` returns `BusyError`, the claim is not dropped and the files are unchanged. A feed-based update can leave a refused helper after the swap, which a restart fixes (`updates.go:12-16`). A feedless release takes the external-installer path instead.

Keeping them separate also explains the two expectations from Step 1. Updating the app cannot bring a new model, because the model is not in the bundle. Deleting a model cannot free the app's own disk space, because the app is not in the model library. The user sees different toasts and cards for these mechanisms.

This chapter covers the default local ASR snapshot, its Silero dependency and the two release-update paths. It does not measure download speed, run a real update or claim the 280 MB size for releases other than 0.1.0-beta.1.

### Next

The model, server and app now have separate lifetimes. With the app ready, chapter 12 asks what a meeting records.
