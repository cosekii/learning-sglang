## Step 1 · Two checks, one can only tell

> **In one line:** A build without an update feed (the update manifest the updater reads) cannot install a newer version itself; it can only read GitHub and tell you, and you download the dmg or open the release page.

### On the stage

- `THIS BUILD` is `Voxt 2.0.3` with `no update feed`. The stage defines the feed as the update list the app reads to install; with none, it `cannot install itself`. On desktop and phone alike the card then reads `you download: yes` beside `app installs: no`, and the subtitle puts both halves together: `no feed: it can't install itself; you get the dmg`. The phone's result strip repeats it as `newer found: you download its dmg`. Downloading still works; only self-installing is missing.
- One arrow leaves the build for `GITHUB RELEASES`, the list of versions.
- Two ways reach that list: `YOU ASK`, through `Check for Updates…`, which opens a dialog, and `ONCE A DAY`, a quiet background check that opens no window.
- The closing strip says a newer version found is yours to install: you download its dmg.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 0 feeds | this build reads no update feed, so it cannot install |
| 2 ways | you ask, and a once-a-day background check |
| 1 dialog | the only place a manual check shows |

### In code

`releaseUpdates` is the update service of a release build without a feed (`Voxt/updates_github.go:214-224`). Its `Prefs` returns `Enabled: true, CheckOnly: true` (`:226-238`), and the view state turns `CheckOnly` into the sentence "Once a day. An Update button shows when a new version is out." (`Voxt/updates_view_state.go:53-58`). `CheckNow` opens the dialog (`updates_github.go:253`); `CheckBackground` runs the quiet one (`:255-259`). `downloadRelease` opens an address in the browser (`:393`). The `2.0.3` build is constructed; the no-feed limit is the code's. The feed itself is the update manifest `update-darwin-arm64.json`: each entry gives the new version's archive url and size with a signature beside the archive. That signature covers the downloaded archive, not the JSON list; the private key signs the tar.gz and delta packages (`Voxt/docs/release.md:61`, `:136`).

### Next

What does the app read on GitHub, and what does it keep?

## Step 2 · Reading the list

> **In one line:** Each release has a name, its tag; from GitHub's releases it keeps only tags shaped like `voxt-vX.Y.Z` (with the optional `-beta.N` or `-beta.YYYYMMDD.N`), so `voxt-vjunk` and `voxt-v2.0` do not survive; it drops drafts, drops betas while the Beta updates setting is off, and takes the highest version.

### On the stage

- `GITHUB'S ANSWER` holds four releases, each named by its tag: a draft `2.0.5`, a beta `2.0.4-beta.1`, a stable `2.0.4`, and an older `1.16.3`. A tag is the name GitHub gives a release; only a full `voxt-vX.Y.Z` shape counts (plus its two beta forms), so `voxt-vjunk` and `voxt-v2.0` start with `voxt-v` but still drop.
- The draft is dropped first: a draft is a release nobody published yet.
- The beta is dropped next, but only while the Beta updates setting is off. Turn it on and betas count. Both beta forms count: `-beta.N` and the merge beta `-beta.YYYYMMDD.N`.
- `WHAT SURVIVES` keeps the stable entries and circles the highest number, `2.0.4`; an older release stays in the list, unused.
- Below the box, the whole tag rule sits in the open: `tag = a release's name · keeps: voxt-vX.Y.Z`, then `with Beta on: voxt-vX.Y.Z-beta.N (N = 1 number) or voxt-vX.Y.Z-beta.YYYYMMDD.N (a date)`, then `three numbers: voxt-v2.0.4 ✓`, `two parts: voxt-v2.0 ✗   junk: voxt-vjunk ✗`. The placeholders are explained on the line itself: `X.Y.Z` is three numbers, `N` is one beta number, `YYYYMMDD` is a date. The rejected two-part and junk names sit beside the accepted ones because they decide what survives.
- The answer's size is capped: desktop shows a note `at most 8 MB`; the phone card title reads `GITHUB'S ANSWER · capped at 8 MB`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 4 releases | the constructed answer |
| 2 beta forms | `voxt-vX.Y.Z-beta.N` and `voxt-vX.Y.Z-beta.YYYYMMDD.N` |
| 8 MB | the most of GitHub's answer the app reads |
| 1 winner | the highest version that survives the filter |

### In code

`fetchReleases` GETs the releases list (the address is `https://api.github.com/repos/sgl-project/sglang-omni/releases?per_page=30`), reading at most `maxReleases = 8 << 20` bytes (`Voxt/updates_github.go:44-46,61,134-165`). `newestRelease` skips a release whose tag does not match `^voxt-vX.Y.Z(-beta.N)?$` and skips drafts (`:80-81,174-177`). `releaseTag` and `parseVersion` accept both `voxt-vX.Y.Z-beta.N` and the merge beta `voxt-vX.Y.Z-beta.YYYYMMDD.N` that Voxt Beta publishes (`:79-105`; `TestReleaseCheckMergeBetas` in `Voxt/updates_github_test.go:195-235`). It skips a prerelease or beta version while `beta` is false (`:178-181`). It keeps the greatest version by tuple compare (`:182-193`). `parseVersion` reads a stable version as a beta with no numbers plus release flag 1 (`:84-105`). The four releases are constructed in the forms the code accepts.

### Next

How does it decide one version is newer than another?

## Step 3 · Which is newer

> **In one line:** A version is three numbers compared left to right, and a beta sorts before the same three numbers without it.

### On the stage

- Two pills sit side by side: `YOU RUN` `2.0.3`, and `FOUND ON GITHUB` `2.0.4`.
- The comparison lights up one row at a time: major `2 = 2`, minor `0 = 0`, then patch `3 below 4`, so the found version is newer.
- A side note puts `2.0.4-beta.1` before `2.0.4`: a beta is an early build of the same numbers.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 numbers | major, minor, patch, read left to right |
| 2.0.3 → 2.0.4 | the patch number rises, so the found version is newer |
| beta before release | `2.0.4-beta.1` sorts before `2.0.4` |

### In code

A version is `[6]int`: major, minor, patch, then 1 for a release or 0 for a beta (a beta comes before its release), then the beta's numbers (`Voxt/updates_github.go:84-105`). `newer` compares the two tuples with `slices.Compare` (`:328-331`). The same `slices.Compare` picks the greatest release in the list (`:182-193`). `2.0.3`, `2.0.4` and `2.0.4-beta.1` are constructed; the ordering is the code's.

### Next

When does the app actually look?

## Step 4 · When it looks

> **In one line:** A timer wakes the app's own check (its scheduled background check) a minute after launch, then every hour; a wake only asks whether the last successful check is a day old, and only then does it look.

### On the stage

- The app's own check (its scheduled background check) is a pill on a timeline; the pill itself changes from `waiting` to `awake` to `skip` or `look`, and a `SO FAR` log keeps both wakes.
- At launch the timer wakes it one minute after the app starts. `since last good check` reads `23 h`, so the pill says `skip` and sends `no request`.
- An hour later the timer wakes it again. `since last good check` now reads `24 h`, so the pill says `look`: an arrow points to `GITHUB`.
- GitHub answers Not Modified (`304`): `same list`, `nothing new` (the saved ETag and the code are in the line below, not drawn).
- The `SO FAR` log keeps both wakes: `first wake · 23 h: skip, no request`, then `second wake · 24 h: look, then the same list`.
- The footnotes say a check you ask for through `Check for Updates…`, or a Beta change, looks at once, and a success resets the day.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 minute | when the timer first wakes the scheduled check, not a look |
| 1 hour | the time between two wakes |
| 23 h → 24 h | one more wake crosses a day (23 = 24 − 1), so the second one looks |

### In code

`releaseFirstWait = time.Minute`, `releaseTick = time.Hour`, `releaseEvery = 24 * time.Hour` (`Voxt/updates_github.go:51-56`). `watchReleases` sleeps the first wait, then posts a wake (the code calls it a tick) every hour (`:427-437`). A wake only reaches `autoCheckReleases`, which skips without a request while `time.Since(Updates.LastCheck) < releaseEvery`; the stage's 23 h wake skips and its 24 h wake looks (`:395-406`). Every successful manual or background `check` writes `LastCheck` (`:297-326`), so a restart within 24 hours gets woken but sends no request (`TestReleaseAutoCheck`, `Voxt/updates_github_test.go:367-383`). `CheckNow` runs a manual check at once (`:253`), and `setBeta` starts a background check immediately when Beta updates changes (`Voxt/updates.go:238-250`); their successes reset the same timer. `releaseTimeout = 10 * time.Second` bounds one look (`:48-49`); this timeout is not drawn on the stage. `fetchReleases` sends `If-None-Match` with the saved ETag and treats a 304 as "no new list" (`:134-165`). The cadence is the code's; the clock picture is this chapter's.

### Next

What does a check show you?

## Step 5 · What you see

> **In one line:** One check goes from checking to a newer version with Download; a separate up-to-date check shows no update, and a failed recheck keeps the saved Update button.

### On the stage

- Each check starts with its own saved available version. `CHECK 1 · YOU ASK` starts with none: `Checking for updates…`, then `Voxt 2.0.4 is available` with its short note and a `Download` button.
- `IN THE BACKGROUND` shows the sidebar footer button (`Update 2.0.4`) and one menu-bar item whenever a version is saved, so it appears for Check 1 and stays for the failed recheck. It `never opens a window`.
- `CHECK 2 · NO NEW VERSION` starts with no saved version: an up-to-date answer, `Voxt 2.0.3 is the newest version`, and no update to show.
- `CHECK 3 · RECHECK FAILED` starts with `2.0.4` already saved by an earlier check: the recheck fails (rate limit, timeout, or another read error), yet the saved `Update 2.0.4` stays in the sidebar. A manual check does not clear a saved version.
- `Download` opens the dmg when the release has one, else the release page.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 checks | each with its own starting saved version |
| 1 coexistence | a failed recheck beside an already-saved `2.0.4` |
| 0 windows | what a background check opens |

### In code

`buildReleaseViewState` picks one dialog title per check: "Checking for updates…", "Couldn't check for updates", "Voxt X is available", or "You're up to date" (`Voxt/updates_view_state.go:90-109`). `releaseErrTextFor` names the rate limit and the timeout (`:112-120`). The sidebar control is built by `buildSidebarUpdateViewState` from the saved `AvailableVersion` (`:134-154`). A manual check does not clear `Updates.Available`, and `releaseUpdates.check` saves only after a successful read (`Voxt/updates_github.go:297-326`), so `checking` or `error` can legitimately sit beside an older saved `Update 2.0.4`; the stage models that saved value per check. `downloadRelease` opens the address (`:393`); `newestRelease` prefers a matching `.dmg` asset, else the release page (`:185-191`). The notes come from `trimNotes`, which keeps up to 8,000 runes and then appends an ellipsis (`:196-204`).

### Next

When does the app stop reminding you?

## Step 6 · The saved version and the old card

> **In one line:** Among the update reminders, only the legacy card closes; three paths erase a saved version.

### On the stage

- `THE SIDEBAR BUTTON` shows `Update 2.0.4`. It has no close action: `buildSidebarUpdateViewState` returns a label and tooltip only. The update dialog also has its own close, but this is about the reminders.
- `THE OLD CARD (LEGACY)` is the `update/available` notification card. Dismissing it remembers that version and clears the saved version only if the saved one matches the dismissed card's version.
- `A SAVED VERSION` is hidden from the UI when it is not newer, is a beta while Beta updates is off, or was dismissed. `Prefs` blanks only the value it returns; the saved field in `settings.Updates.Available` is not erased.
- `WHAT ERASES IT` lists all three paths: a successful check writes or clears the saved field; `keepReleaseCard` clears a stale saved version on restart; dismissing the matching legacy card calls `clearAvailable`.
- `OFFLINE, BETA OFF` is the counterexample: here a saved beta is hidden at once, and only a successful check clears the saved value. Turning Beta on starts another background check at once, but a notice appears only if a newer eligible release exists.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2 places | the sidebar button (no close) and the legacy card (dismissable) |
| 1 hidden, not erased | `Prefs` hides a saved version; the saved field stays |
| 3 erasers | a successful check; `keepReleaseCard` on a stale restart; dismissing the matching legacy card |
| 1 counterexample | offline Beta-off hides the beta; only a successful check clears the value |
| 1 recheck | turning Beta on checks again; a notice needs a newer release |

### In code

`releaseCardGone(core.Notification)` handles the legacy `update/available` card: it saves the version in `Updates.Dismissed` and calls `clearAvailable(v)` (`Voxt/updates_github.go:460-468`). `clearAvailable` clears only when the saved version is empty or equals `v`, so dismissing a card of a different version leaves the saved one (`:261-267`). The sidebar control `buildSidebarUpdateViewState` has no close action, only a label and tooltip (`Voxt/updates_view_state.go:134-154`). The preferences live in `settings.Updates`: `Beta`, `NoAutoCheck`, `LastCheck`, `Available`, `Dismissed` (`Voxt/internal/settings/settings.go:354-370`). `Prefs` blanks its local `AvailableVersion` when the saved one is not newer, is a beta while `BetaOn` is false, or equals `Dismissed`, but it does not save that blank (`updates_github.go:226-238`). A successful `check` saves or clears `Updates.Available` (`:297-326`); `keepReleaseCard` clears a stale saved version after a restart (`:442-457`). So the saved field has three erasers, and the offline Beta-off example is the case where only a successful check can clear it. `setBeta` saves the choice, applies it, and starts a background check in both directions (`Voxt/updates.go:238-250`), but only a newer eligible release produces a notice. `TestReleaseAutoCheck` records the offline Beta-off case (`Voxt/updates_github_test.go:407-435`). The version numbers on the stage are constructed.

### Next

The update story ends here.
