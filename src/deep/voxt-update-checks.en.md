## Step 1 · Two checks, one can only tell

> **In one line:** A build without an update feed cannot install a newer version; it can only read GitHub and tell you one exists.

### On the stage

- `THIS BUILD` is `Voxt 2.0.3` with `no update feed`. Because it has no feed, it `cannot install itself`: the stage says it `can only tell you`.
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

`releaseUpdates` is the update service of a release build without a feed (`Voxt/updates_github.go:214-224`). Its `Prefs` returns `Enabled: true, CheckOnly: true` (`:226-238`), and the view state turns `CheckOnly` into the sentence "Once a day. An Update button shows when a new version is out." (`Voxt/updates_view_state.go:53-58`). `CheckNow` opens the dialog (`updates_github.go:253`); `CheckBackground` runs the quiet one (`:255-259`). `downloadRelease` opens an address in the browser (`:393`). The `2.0.3` build is constructed; the no-feed limit is the code's.

### Next

What does the app read on GitHub, and what does it keep?

## Step 2 · Reading the list

> **In one line:** From GitHub's releases it keeps only real Voxt tags, drops drafts and betas, and takes the highest version.

### On the stage

- `GITHUB'S ANSWER` holds four releases: a draft `2.0.5`, a beta `2.0.4-beta.1`, a stable `2.0.4`, and an older `1.16.3`.
- The draft is dropped first: a draft is a release nobody published yet.
- The beta is dropped next, but only while Beta updates is off. Turn it on and betas count.
- `WHAT SURVIVES` keeps the stable entries and circles the highest number, `2.0.4`; an older release stays in the list, unused.
- A note sets the answer's size: at most 8 MB.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 4 releases | the constructed answer |
| 8 MB | the most of GitHub's answer the app reads |
| 1 winner | the highest version that survives the filter |

### In code

`fetchReleases` GETs the releases list (the address is `https://api.github.com/repos/sgl-project/sglang-omni/releases?per_page=30`), reading at most `maxReleases = 8 << 20` bytes (`Voxt/updates_github.go:44-46,61,134-165`). `newestRelease` skips a release whose tag does not match `^voxt-vX.Y.Z(-beta.N)?$` and skips drafts (`:80-81,174-177`). It skips a prerelease or beta version while `beta` is false (`:178-181`). It keeps the greatest version by tuple compare (`:182-193`). `parseVersion` reads a stable version as a beta with no numbers plus release flag 1 (`:84-105`). The four releases are constructed in the forms the code accepts.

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

> **In one line:** It looks a minute after launch, then a tick every hour decides, and it only looks when the last check is a day old.

### On the stage

- `LAUNCH` gives the first look one minute after the app starts.
- `EVERY HOUR` is a tick that reads the clock and decides whether to look.
- `EVERY 24 HOURS` is the rule: it looks only when the last successful check is a day old; otherwise it waits.
- `THE SAME LIST` explains the cheap look: GitHub answers 304 Not Modified through the saved ETag, so nothing is downloaded again.
- `GIVE UP` is a 10-second timeout; a missed look stays quiet.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 minute | the first look after launch |
| 1 hour | how often the tick checks the clock |
| 24 hours | the least time between two real looks |
| 10 seconds | the timeout for one look |

### In code

`releaseFirstWait = time.Minute`, `releaseTick = time.Hour`, `releaseEvery = 24 * time.Hour` (`Voxt/updates_github.go:51-56`). `watchReleases` sleeps the first wait, then posts a tick every hour (`:427-437`). `autoCheckReleases` returns without looking when the check is off or the last check is younger than 24 hours (`:397-406`). `releaseTimeout = 10 * time.Second` bounds one look (`:48-49`). `fetchReleases` sends `If-None-Match` with the saved ETag and treats a 304 as "no new list" (`:134-165`). The cadence is the code's; the clock picture is this chapter's.

### Next

What does a check show you?

## Step 5 · What you see

> **In one line:** A check you start opens a dialog with one of three answers; a background check only lights a button and a menu-bar item.

### On the stage

- `CHECK FOR UPDATES…`, the dialog, moves through four states: `Checking for updates…`; `You're up to date`; `Voxt 2.0.4 is available` with a short note and a `Download` button; and `Couldn't check for updates` with a reason.
- The failure reasons are concrete: GitHub's rate limit (wait an hour), a timeout, or another read error.
- `IN THE BACKGROUND`, a newer version shows as a sidebar footer button (`Update 2.0.4`) and one menu-bar item; it `never opens a window`.
- A failed background check only writes a log line.
- `Download` opens the dmg when the release has one, else the release page.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 4 dialog states | checking, up to date, newer, failed |
| 2 surfaces | the sidebar footer button and the menu-bar item |
| 0 windows | what a background check opens |

### In code

`buildReleaseViewState` picks the dialog title: "Checking for updates…", "Couldn't check for updates", "Voxt X is available", or "You're up to date" (`Voxt/updates_view_state.go:90-109`). `releaseErrTextFor` names the rate limit and the timeout (`:112-120`). The sidebar control is built by `buildSidebarUpdateViewState` (`:134-154`). `checkReleasesBackground` logs a failure and returns, and a newer version surfaces through `OnChange` (`Voxt/updates_github.go:408-425`). `downloadRelease` opens the address (`:393`); `newestRelease` prefers a matching `.dmg` asset, else the release page (`:185-191`). The versions are constructed; the states are the code's.

### Next

When does the app stop reminding you?

## Step 6 · When it stops nagging

> **In one line:** Dismissing remembers that one version, so it stays quiet until a newer version exists or you turn betas on.

### On the stage

- `DISMISSED` shows the Update button closed and the version remembered; the same version stays quiet after a restart.
- `COMES BACK WHEN` lists the two ways a notice returns: a newer version exists, or you turn Beta updates on.
- `A SAVED VERSION IS CLEARED WHEN` lists the guards: you already run that version or newer; the saved version is not actually newer; it is a beta while Beta updates is off. A restart also clears a stale saved version.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 remembered version | Dismissed holds one version, not every version |
| 2 ways back | a newer version, or betas turned on |
| 3 clears | not newer, beta while betas off, already running it |

### In code

`releaseCardGone` saves the dismissed version in `Updates.Dismissed` and clears the saved available version (`Voxt/updates_github.go:460-468`). The preferences live in `settings.Updates`: `Beta`, `NoAutoCheck`, `LastCheck`, `Available`, `Dismissed` (`Voxt/internal/settings/settings.go:354-370`). `Prefs` clears `Available` when it is not newer, is a beta while `BetaOn` is false, or equals `Dismissed` (`updates_github.go:226-238`). `BetaOn` is the user's choice, else whether the running version is a prerelease (`settings.go:373-381`). `keepReleaseCard` clears a saved version after a restart when it is not newer (`updates_github.go:442-457`). The version numbers on the stage are constructed.

### Next

This closes the appendix. The earlier chapters carry the request from a hotkey to your cursor; this one only tells you when a newer Voxt is out.
