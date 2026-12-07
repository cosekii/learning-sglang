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

> **In one line:** Every group sits in a single document that Voxt reads once at startup and swaps in as one copy.

### On the stage

- `THE DOCUMENT` shows `G-Mail`, a disabled `G-Code`, and a group with no id.
- Opening `G-MAIL · FIELDS` lists the nine fields of one group.
- The no-id group is struck through and the stage says `dropped: no id`; a second line says `duplicate app/URL removed`.
- The last phase draws the swap: sessions read a copy that is replaced whole on every save.

### The numbers on the stage

| Value | Meaning |
|---|---|
| version 1 | the document's `Version` |
| 9 fields | id, name, enabled, prompt, apps, urls, autoKey, features, transcribeCleanup |

### In code

The document is one store entry named `appctx:rules` (`Voxt/internal/appctx/appctx.go:33`), written at `Version` 1 (`:36`), with groups in the user's order (`:69-72`). A group carries the nine fields above (`:75-93`). Parsing drops a group with no id; `Normalized` trims fields and removes duplicate apps and URL rules, comparing rules after canonicalization (`:160-200`). The app reads the document once while it starts (`Voxt/appenhance.go:117-136`). Each save writes the newest whole document (`:57-64`), and sessions read a copy swapped whole (`:35-55`), so a session never sees half an edit.

### Next

A group can list websites. How does a tab's address decide between two rules?

## Step 3 · Cutting an address to host and path

> **In one line:** A tab's address is reduced to a lower-case host and path, and the rule that fixes the most characters wins.

### On the stage

- `RAW URL` shows the address as it arrives, with scheme, `www.`, query and fragment.
- `CANONICAL ADDRESS` shows `mail.google.com/mail/u/0` and names what was dropped: scheme, `www.`, port, `?query`, `#fragment`.
- `RULES THAT MATCH THE HOST` lists `*.notion.so` and the two mail rules, each with its fixed-character count: `mail.google.com/*` has 16 and `mail.google.com/mail/*` has 21.
- `WINNER: MOST FIXED CHARACTERS` shows the longer rule, `21 > 16`, and notes that a tie goes to the earlier group.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 21 | fixed characters in `mail.google.com/mail/*` (everything but `*`) |
| 16 | fixed characters in `mail.google.com/*` |
| 2 rules | the two candidate rules on this host |

### In code

`ParseAddress` keeps only addresses with a host: it drops the scheme, `www.`, the port, the query and the fragment, lower-cases host and path, and gives an empty path `/` (`Voxt/internal/appctx/url.go:25-56`). `CanonicalPattern` turns a rule without a path into the whole site and a rule ending in `/` into the rest of the path; `*` matches any run, including `/` (`:73-141`). `MatchPattern` also lets a host starting `*.` match the domain itself, so `*.notion.so` matches `notion.so` (`:152-167`). `specificity` counts a canonical pattern's characters other than `*` (`:169-173`). The address and the two mail rules are a constructed example; the counts follow from the rule text, not from a browser.

### Next

A page can match no rule. What happens to the browser, and to an app that is not a browser at all?

## Step 4 · The fallback ladder

> **In one line:** A URL rule comes first; then the browser's own group, then the front app's group, and finally no group at all.

### On the stage

- `MATCH ORDER` lists four rows: 1 a URL rule matches the tab, 2 the browser's own group, 3 the front app's group, 4 no group, global rules.
- Phase 0: Chrome is on `github.com`, no URL rule matches, so no row lights up.
- Phase 1: the browser itself belongs to `G-Browse`, so row 2 lights and `hit by: browser app` appears.
- Phase 2: the front app is now `Terminal`, in `G-Code`, so row 3 lights and `hit by: front app` appears.
- Phase 3: `Notes` is in no group, so row 4 lights; the feature keeps its own rules. The footnote: disabled groups and groups not enabled for this feature are skipped.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 4 rows | the match order, tried in this order |
| 1 hit | the first row that matches wins; later rows are not tried |

### In code

`Resolve` first takes the most specific matching URL rule, and on a tie the earlier group (`Voxt/internal/appctx/match.go:92-101`). With no rule it takes the first group that contains the front app's bundle id, browser or not (`:103-114`). Before all that, it keeps only enabled groups whose features include the current feature (`:76-81`). The four-level order is the package comment's (`Voxt/internal/appctx/appctx.go:10-18`). The Chrome, Terminal and Notes examples are constructed. A missing address skips row 1 by the 800 ms rule from Step 1.

### Next

Once a group wins, what does it actually change in the request?

## Step 5 · A layer, not a replacement

> **In one line:** A matched group adds one scene layer to the prompt and can change the clean-up, scope and post-insert key, without deleting the base rules.

### On the stage

- `SYSTEM PROMPT` keeps `Role · Input`, `Cleanup`, `Task · Dictionary` and `Output contract`.
- When the scene arrives, `Scene: Slack` and `“rules for this app”` are inserted between `Task · Dictionary` and `Output contract`.
- `TRANSCRIBE CLEAN-UP` shows the group choice: `off` here, or `on`, or `default`, which follows the global setting. The base `Cleanup` line dims to `off here`.
- `SCOPE AND KEY` shows the three features (`T: on  Tr: off  Rw: on`) and `after insert: Return`. The footnote gives the scene template, `The text goes into {{APP_NAME}}. The user's rules: …`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 features | Transcribe, Translate, Rewrite; a group can apply to any of them |
| 3 clean-up states | on, off, default (follow the global setting) |
| 1 key | the optional key pressed after an insert |

### In code

The composer builds the system prompt from layers in a fixed order: Role, Input, Cleanup, Task, Dictionary, Scene, Glossary, Output (`Voxt/internal/compose/compose.go:9-16`). The Scene layer adds `The text goes into {{APP_NAME}}` and the group's prompt (`:363-365`); the earlier layers stay, so this is an addition, not a replacement. `Cleanup.Enabled` resolves a group's `transcribeCleanup` against the global Transcribe setting (`Voxt/internal/appctx/appctx.go:44-62,91-92`). `DefaultFeatures` turns on Transcribe and Rewrite and leaves Translate off (`:115-128`). The auto key is pressed after a Transcribe insert, and after a Rewrite that wrote new text at the cursor; never after a translation or a replacement (`Voxt/internal/session/scene.go:186-224`). The Slack scene and the Return key are constructed.

