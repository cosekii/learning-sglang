## Step 1 · A dictation needs one group

> **In one line:** Before Voxt can treat a dictation differently for each app, it first works out which group of apps and websites this one belongs to.

### On the stage

- `THIS SESSION` lists what the decision has: the app in front (`Chrome`), the feature (`Transcribe`), and the tab's address.
- The address is read in the background. While it is missing, the row shows `…` and `reading the address (≤ 800 ms)`.
- When it arrives, the row fills with `mail.google.com/mail/u/0` and the address line turns to `address in`.
- `RESOLVED GROUP` stays empty until the address is there, then shows `G-Mail`, matched by a URL rule. The last phase notes that the scene layer waits for this group.
- The footnote: with no address in 800 ms, the browser is matched as an app.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 800 ms | how long the app lets a browser address read run (`appenhance.go` `urlTimeout`) |
| 1 group | the decision ends in one group, or none |
| 3 inputs | the front app, its tab's address, and the feature |

### In code

A session records the app in front when the shortcut was pressed (`Voxt/internal/session/scene.go:55-79`). For a browser it starts reading the front tab's address at once, so the address is ready when the composer needs it (`scene.go:3-8,80-120`). The app caps that read at 800 ms (`Voxt/appenhance.go:32-33,190-194`). Without an address in time, the session matches the browser as an ordinary app (`scene.go:36-37,150-160`). The Chrome, mail tab and Transcribe feature are a constructed example, marked as such in the chapter's provenance.

### Next

All those groups have to live somewhere. Where are they kept, and who reads them?

## Step 2 · One document, read whole

> **In one line:** Every group sits in one document on disk; Voxt reads it once at startup into a running copy that sessions read, an edit swaps that copy at once, and a later save writes the whole document back.

### On the stage

- `ON DISK: appctx:rules` shows `G-Mail`, a disabled `G-Code`, and a group with no id.
- Opening `G-MAIL · FIELDS` lists the nine fields of one group.
- The no-id group is struck through, then the stage explains `id = the group's unique key`, `no id → cannot tell it apart`, and `so it is dropped`; a second line says duplicates are removed too.
- The last phase draws the lifecycle as boxes: `ON DISK`, the `RUNNING COPY` in the app's memory that sessions read, and a `SESSION` that asks it for a group. One arrow is `startup: read once` into the running copy; a reverse arrow is `save: whole doc` back to disk. The running copy itself says an edit swaps it whole.

### The numbers on the stage

| Value | Meaning |
|---|---|
| version 1 | the document's `Version` |
| 9 fields | id, name, enabled, prompt, apps, urls, autoKey, features, transcribeCleanup |
| 1 startup read | the document is read once; an edit swaps the running copy, and a later save writes the whole document |

### In code

The document is one store entry named `appctx:rules` (`Voxt/internal/appctx/appctx.go:33`), written at `Version` 1 (`:36`), with groups in the user's order (`:69-72`). A group carries the nine fields above (`:75-93`). `id` is the group's key: `Normalized` drops a group with an empty id and also drops a second group with an id it has already seen (`:160-200`), so without an id a group cannot be told apart. The same pass trims fields and removes duplicate apps and URL rules, comparing rules after canonicalization. The app reads the document once while it starts (`Voxt/appenhance.go:117-136`) into a `ruleBook` the sessions read. `setRules` swaps that running copy at once with `a.aeBook.set(a.aeRules)` (`:138-164`, the set at `:141`), then schedules a save; `ruleBook.save` only marshals the newest whole document and writes it to the store (`:57-64`), with no swap. So sessions see the new copy before the disk write, and never see half an edit.

### Next

A group can list websites. How does a tab's address decide between two rules?

## Step 3 · Cutting an address to host and path

> **In one line:** A tab's address is reduced to a lower-case host and path, and the rule that fixes the most characters wins.

### On the stage

- `RAW URL` shows the address as it arrives, with scheme, `www.`, query and fragment.
- `CANONICAL ADDRESS` shows `mail.google.com/mail/u/0` and names what was dropped: scheme, `www.`, port, `?query`, `#fragment`.
- `CANDIDATE RULES (ALL GROUPS)` first lists the rules for this host, `mail.google.com/*` with 16 fixed characters and `mail.google.com/mail/*` with 21, then a rule for another host, `*.notion.so`, marked `no match`.
- `WINNER: MOST FIXED` shows the longer rule, `21 > 16`, and notes that a tie goes to the earlier group.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 21 | fixed characters in `mail.google.com/mail/*` (everything but `*`) |
| 16 | fixed characters in `mail.google.com/*` |
| 2 rules | the two rules that compete on this host |

### In code

`ParseAddress` keeps only addresses with a host: it drops the scheme, `www.`, the port, the query and the fragment, lower-cases host and path, and gives an empty path `/` (`Voxt/internal/appctx/url.go:25-56`). `CanonicalPattern` turns a rule without a path into the whole site and a rule ending in `/` into the rest of the path; `*` matches any run, including `/` (`:73-141`). A rule only competes for a host it can match: `MatchPattern` compares host and path, so `*.notion.so` never matches `mail.google.com` (`:97-141`). `MatchPattern` also lets a host starting `*.` match the domain itself, so `*.notion.so` matches `notion.so` (`:152-167`). `specificity` counts a canonical pattern's characters other than `*` (`:169-173`). The address and the two mail rules are a constructed example; the counts follow from the rule text, not from a browser.

### Next

A page can match no rule. What happens to the browser, and to an app that is not a browser at all?

## Step 4 · The fallback ladder

> **In one line:** A URL rule comes first; with none, the group the front app belongs to; with no group at all, the feature's global rules.

### On the stage

- `MATCH ORDER` lists three stops: 1 a URL rule matches the tab, 2 the group the front app is in, 3 no group, global rules.
- It also says a browser's own group is this same lookup, not a second row.
- Four examples play in turn, and the example box names each one `EXAMPLE 1 OF 4` through `EXAMPLE 4 OF 4`, so they are not one session changing apps.
- Example 1: Chrome on `mail.google.com`; a URL rule matches, so stop 1 wins even though Chrome also sits in `G-Browse`.
- Example 2: Chrome on `github.com`; no URL rule, so stop 2 takes the browser's own group, `G-Browse`.
- Example 3: `Terminal`; not a browser, so the same stop 2 takes its own group, `G-Code`.
- Example 4: `Notes`, in no group, so stop 3 leaves the feature its global rules. The footnote: disabled groups and groups not enabled for this feature are skipped.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 stops | the match order, tried in this order |
| 4 examples | separate sessions, shown one at a time, not one session changing apps |
| 1 hit | the first stop that matches wins; later stops are not tried |

### In code

`Resolve` first takes the most specific matching URL rule, and on a tie the earlier group (`Voxt/internal/appctx/match.go:92-101`). With no rule it takes the first group that contains the front app's bundle id (`:103-114`). The package comment names the browser's own group and the front app's group as separate lines (`Voxt/internal/appctx/appctx.go:10-18`), but the code checks both with the same pass over `HasApp(ctx.App.BundleID)`: when the front app is a browser, its browser group and its app group are one lookup, and only the source label differs (`SourceBrowserApp` or `SourceApp`). Before all that, it keeps only enabled groups whose features include the current feature (`match.go:76-81`). The Chrome, Terminal and Notes examples are constructed. A missing address skips stop 1 by the 800 ms rule from Step 1.

### Next

Once a group wins, what does it actually change in the request?

## Step 5 · A layer, not a replacement

> **In one line:** A matched group changes three things: it adds a scene layer to the prompt, can override the Transcribe clean-up, and sets which features and post-insert key apply.

### On the stage

- `SYSTEM PROMPT` keeps `Role · Input`, `Cleanup`, `Task · Dictionary` and `Output contract`.
- `1 · SCENE LAYER`: when the scene arrives, `Scene: Slack` and `“rules for this app”` are inserted between `Task · Dictionary` and `Output contract`, and the box says `added; the base stays`.
- `2 · TRANSCRIBE CLEAN-UP`: the group choice is `off here`, or `on`, or `default`, which follows the global setting. The base `Cleanup` line dims to `off here`.
- `3 · FEATURES AND KEY`: the legend spells the abbreviations out, `T=Transcribe  Tr=Translate  Rw=Rewrite`, then `T on · Tr off · Rw on` and `after insert: Return`. The footnote gives the scene template, `The text goes into {{APP_NAME}}. The user's rules: …`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 changes | one scene layer, a clean-up override, and the features and key |
| 3 features | `T` Transcribe, `Tr` Translate, `Rw` Rewrite; a group can apply to any of them |
| 3 clean-up states | on, off, default (follow the global setting) |
| 1 key | the optional key pressed after an insert |

### In code

The composer builds the system prompt from layers in a fixed order: Role, Input, Cleanup, Task, Dictionary, Scene, Glossary, Output (`Voxt/internal/compose/compose.go:9-16`). The Scene layer adds `The text goes into {{APP_NAME}}` and the group's prompt (`:363-365`); the earlier layers stay, so this is an addition, not a replacement. `Cleanup.Enabled` resolves a group's `transcribeCleanup` against the global Transcribe setting (`Voxt/internal/appctx/appctx.go:44-62,91-92`). `Features` and `Has` map the three switches, `Transcribe`, `Translate` and `Rewrite` (`:44-46,105-112`); `DefaultFeatures` turns on Transcribe and Rewrite and leaves Translate off (`:115-128`). The auto key is pressed after a Transcribe insert, and after a Rewrite that wrote new text at the cursor; never after a translation or a replacement (`Voxt/internal/session/scene.go:186-224`). The Slack scene and the Return key are constructed.

