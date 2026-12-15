## Step 1 · The destination is the focus's owner

> **In one line:** The text goes to the process that owns the focused element; that can be the start app, another app, or a floating window that is not in front.

### On the stage

- The stage builds in order: the start app, the switch arrow, the focus owner with an empty focused field, then that same field filling in two beats to `send the deck to Priya`, then the two bottom lines. This is a new constructed example, not a continuation of Ch. 6 Step 9's `Good morning, all.`
- Left box: the **start app**, the app in front when you pressed the shortcut. It is the request's target app.
- Right box: the **focus owner**, the process that owns the focused element. That owner is the destination.
- `focus` is the field where typing goes. A floating window can keep the focus while another app is in front.
- The bottom lines say the owner can be the start app, another app, or a floating window, and that the start app is not automatically the destination.

### The rule

`Request.Target`, the returned PID and `deliver` are off the stage; the stage labels the boxes in plain words and shows `PasteCheck.targetReached` in its footnote.

`textio.focus` returns the focused element's own process PID, not the frontmost app's. `deliver` pastes into that process. `PasteCheck.targetReached` accepts a target that is either the app in front or the owner of the focused element, which is how a non-activating panel receives text.

| Symbol | Meaning |
|---|---|
| start app | app in front at the shortcut; `Request.Target` |
| focus owner | PID of the focused element's own process |
| frontmost app | not always the focus owner |
| `targetReached` | target in front, or target owns the focus |

Sources: <code>Voxt/<wbr>internal/<wbr>deliver/<wbr>deliver.go:97-98</code>; <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>TextIO.swift:63-82</code>; <code>TextIO.swift:63-65,<wbr>78-79</code>; <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PasteCheck.swift:84-88</code>.

### Why it matters

If the destination were only the frontmost app, a floating panel with the focus would receive nothing. Reading the element's own process lets the text follow the focus, not the window order.

### Boundaries

The start app still controls three things: the benefit of the doubt, a selection replace, and the auto key. Steps 2 and 3 add the checks.

## Step 2 · A password field stops everything

> **In one line:** Before typing, the helper reads the focused element; a password field stops the insert.

### On the stage

- The stage builds in order: the password field, its verdict changing from reading to secure stop, the STOP with reason secure, then the two exits one at a time: card on with its clipboard line still `grocery list`, then card off with its clipboard line holding the copied result `send the deck to Priya`.
- The focus owner's focused field is drawn as password dots, with the subrole `AXSecureTextField` beside them. The verdict line under the field is the object that changes across the phases.
- The orange result is STOP: nothing is typed.
- Nothing is typed. With that feature's card on, the answer card opens and its clipboard line still holds `grocery list`: the helper returned before its own clipboard write. With the card off, the app's exit copies the result and shows a one-line notice, so that line shows `send the deck to Priya`.

### The check

`Secure(f)` is true when the focused element's subrole is `AXSecureTextField`. In `check()`, the secure test runs before any editable test:

$$\text{secure} \Rightarrow \text{ReasonSecure} \Rightarrow \text{no paste}$$

| Symbol | Meaning |
|---|---|
| `AXSecureTextField` | the password-field subrole |
| `ReasonSecure` | why nothing was typed |
| secure before editable | order in `check()` |

Source for each symbol:
- `AXSecureTextField` → <code>deliver.go:206</code>
- `ReasonSecure` → <code>deliver.go:68</code>
- secure before editable → <code>deliver.go:311-312</code>

### Why stop

A password field is built to keep typed content away from other programs. Posting ⌘V into it can either do nothing or expose text the user did not want typed there. Stopping is the safe answer.

### Boundaries

The card is not a universal exit. The session opens it only when that feature's `ShowCard` is on; `session/deliver_test.go` `TestCardSwitch` checks both settings. With the card off, `session_link.go:375-379` copies the result and shows "Not inserted. Copied: press ⌘V to paste." A `CopyResult` setting can also copy a carded result (`session_link.go:321-323`), and the card's Copy writes the answer text itself (`session_overlay_actions.go:20-25`). So application code can change the clipboard after a secure or not-editable exit, even though the helper stops before its own clipboard write.

A secure field is not the only secure case. The helper also notices when another app holds **secure event input** on, which can keep posted keys from arriving; that case is reported after a paste, in Step 4.

## Step 3 · Can the focused element take text?

> **In one line:** The start app gets the benefit of the doubt, another app must say it is editable, and a selection can only be replaced in the start app.

### On the stage

- The stage builds in order: a focused `AXWebArea` element whose verdict changes from start-app writable to another-app must-be-editable, then the three rule cards one at a time, then the ordinary-delivery and card Insert lines, then the not-writable exit line.
- The verdict line on the element is the object that changes across the phases; it then ends on not writable, so nothing is pasted.
- Three rules: same as the start app, another app, and a selection replace (or Voxt's own window).
- For ordinary delivery, a button or a list is not writable. In the start app a web area still counts as writable; in another app a page being read is not enough.
- When the rule fails, nothing is typed and the exit is Step 2's: card when on, copy and notice when off.

### The rules

`Writable(f)` says whether the start app's element takes text: an editable one, an element Accessibility could not read, or any role not in the non-text table. `Editable` is tested first, so an element Accessibility marks editable passes even if its role is a button. For another app, the element must report `Editable`.

$$\text{Writable} = f.\text{Editable} \lor f.\text{Error} \ne "" \lor f.\text{Role} \notin \text{nonText}$$

| Symbol | Meaning |
|---|---|
| `f.Editable` | Accessibility says the element edits text |
| `f.Error` | Accessibility gave no answer |
| `f.Role` | the element's role; `AXWebArea` is not in `nonText` |
| `nonText` | roles that never take text |
| `Writable` | start-app rule |

Source for each symbol:
- `f.Editable` → <code>deliver.go:196</code>
- `f.Error` → <code>deliver.go:196</code>
- `f.Role` → <code>deliver.go:199-202</code>
- `nonText` → <code>deliver.go:184-189</code>
- `Writable` → <code>deliver.go:195-203</code>

### Why the asymmetry

You pressed the shortcut in the start app, so an element there it cannot read still gets the benefit of the doubt. In another app you did not press anything; the element must say it edits text, or a read-only page could receive a paste.

### Boundaries

The answer card's Insert is a user choice: `AnyEditable` skips the start-app `Writable` check, so a chosen button can receive the paste (`deliver.go:319-326`; `deliver_test.go:68` tests an `AXButton` that is inserted after that choice). It does not skip the password check, and in another app the element must still report `Editable` (`deliver_test.go:62`).

A selection is replaced only in the start app and only in an element Accessibility calls editable; replacing text selected in a web page with a paste that goes nowhere would lose it. VoxtNew's own window also requires `Editable`, because the session may have started there. In the start app, a web area's role is `AXWebArea`, which is absent from `nonText`, so `Writable` returns true; the rule that a page being read is not enough applies only to another app.

## Step 4 · Paste, then read the field again

> **In one line:** The helper reads the focused element before and after ⌘V. A change is evidence the text landed; a same readable ordinary field leaves it unconfirmed, or `secureInput` when another app holds secure input on.

### On the stage

- The stage builds in order: one focused field shows `send the deck to` with its cursor at the end, the `⌘V posted` mark, then the same field types the rest so the text becomes `send the deck to Priya` and the cursor moves, then the before reading (16 chars) and the after reading (22 chars) sit in separate cards on the desktop and share one readings line on the phone, the compare card shows text 16 → 22 and cursor 16 → 22, the exit lines, then the wait line.
- The field is the object that changes: its text grows from 16 to 22 characters and the cursor moves to the new end. The before and after readings hold what the helper read of that same field; the compare card shows text 16 → 22 and cursor 16 → 22.
- The exits: different → inserted; a same ordinary field → unconfirmed with secure input off, or `secureInput` with it on; the helper path for a same web area, with secure input off or on, reports unknown and `insert()` counts it as inserted; a visible scope label marks the next two lines as Go only, a direct input the current helper cannot reach; there a same web area inserts with secure input off and returns `secureInput` with it on; cannot read → inserted.
- The helper path and the Go unchanged branch are different layers, and the stage shows a scope label above the two Go lines saying so. The current helper turns a same web area into unknown before returning, so it never sends `CheckUnchanged` for one; the Go branch is reached by a direct check that reports unchanged, as the fake helper in `deliver_test.go` does. The Go branch is not current helper-to-Go behavior.
- `secure input` means another app is guarding its own typing (a password field, Terminal's Secure Keyboard Entry), so Voxt's ⌘V may not arrive.
- The wait is `DefaultVerifyMS`, 1000 ms.

### The comparison

`PasteCheck.compare` reports:

$$\text{compare} = \begin{cases}\text{changed} & \text{any comparable part differs}\\[2pt] \text{same} & \text{parts compared and equal}\\[2pt] \text{unreadable} & \text{nothing comparable}\end{cases}$$

Internally the reading compares the value's length, a digest of the value, the selection range, and the text marker (a caret for web editors). A changed reading is evidence the paste landed; another edit could also change it. A same readable **ordinary** field stays unchanged: `ReasonUnconfirmed`, or `ReasonSecureInput` when another app holds secure event input on (`deliver.go:269-271`).

A same readable `AXWebArea` or editable web region takes a different path. `TextIO.swift` changes that unchanged result to unknown before it returns, and `insert()` counts unknown as inserted. So on the current helper path a same web area is inserted, even when secure input is on; the conversion does not look at secure input. The Go side has a second, unchanged branch (`p.Check == CheckUnchanged`): there a web area is trusted only when `p.SecureInput == nil`; with secure input on it returns `ReasonSecureInput` (`deliver.go:264,<wbr>269-271`). That branch is not reached by the current helper, because its unknown conversion runs first. A direct check that returns unchanged does reach it; `deliver_test.go`'s unchanged web area is that Go-level fixture, and its inserted result is not evidence about the current end-to-end helper path.

| Symbol | Meaning |
|---|---|
| `DefaultVerifyMS` | wait before giving up |
| `compare` | changed / same / unreadable |
| `outcome` | inserted / unknown / unchanged |
| secure input | another app guards its keys; `kCGSSessionSecureInputPID` or `IsSecureEventInputEnabled()` |
| helper path | a same web area → unknown → inserted |
| Go unchanged branch | direct `CheckUnchanged` input; a web area is trusted only with secure input off |

Source for each symbol:
- `DefaultVerifyMS` → <code>Voxt/<wbr>internal/<wbr>deliver/<wbr>deliver.go:92</code>
- `compare` → <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>PasteCheck.swift:46-66</code>
- `outcome` → <code>PasteCheck.swift:71-75</code>
- secure input → <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>TextIO.swift:308,<wbr>382,<wbr>465-474</code>
- helper path → <code>TextIO.swift:336-340</code>
- Go unchanged branch → <code>deliver.go:263-271</code>

### Why re-read

Posting ⌘V only puts a key event in the system. The app may ignore it (wrong focus, a secure field, a busy page) and nothing types. Reading the field again is how the caller tells "sent" from "landed".

### Boundaries

Some elements tell nothing; a web area container often does not update its value after ⌘V, so the current helper reports unknown and the paste is trusted without proof. That trust belongs to the helper path and does not check secure input: a same web area with another app's secure input on still ends as inserted on the current path. The Go unchanged branch would return `ReasonSecureInput` for that case, but only a helper that reports unchanged reaches it. The secure-input case in the tests is a Go-level unit fixture: `deliver_test.go` builds a fake helper and calls `Insert` directly with an AXTextArea and Terminal's secure input on, and that Go call returns `ReasonSecureInput`; it is not current-helper-plus-Go coverage.

## Step 5 · Snapshot the clipboard and put it back

> **In one line:** The old clipboard is saved before ⌘V and put back on a 150 ms budget counted from ⌘V, unless another program wrote to it meanwhile.

### On the stage

- The stage builds two labelled runs. The normal run: one clipboard box holds `grocery list`, a snapshot chip records it, the box changes to `send the deck to Priya`, then back to `grocery list`, with the timing lines under it. The other-writer run: a second clipboard box starts at `send the deck to Priya`, changes to `someone else's note`, and says the restore is skipped. Then the unconfirmed exit, the answer text and the closing question.
- The clipboard boxes show each value at each beat: blue for the old or restored value, orange for the prepared text, red for the other app's write that stays. A snapshot chip sits under each box so the restore's source is visible.
- In the other-writer run, `changeCount` differs from the snapshot, so the restore is skipped and that newer write stays; this box never passes through the restored state.
- The stage says the 150 ms budget starts at ⌘V and checking time is subtracted; the unknown case waits 500 ms after the check.

### The timing

The confirmed restore counts from the moment ⌘V is posted, not from the moment a change is seen. Time already spent verifying and sending post-paste keys is subtracted; if the budget is gone, the restore happens immediately. The unknown case waits the default `RestoreDelayMS` after the check.

$$t_{\text{restore}}=\begin{cases}\max(0,\;150\text{ ms}-(\text{now}-\text{posted})) & \text{confirmed}\\[2pt] 500\text{ ms} & \text{unknown}\end{cases}$$

| Symbol | Meaning |
|---|---|
| $t_{\text{restore}}$ | time left before the restore runs |
| `posted` | when ⌘V was posted |
| `now` | when the restore runs |
| 150 ms | confirmed budget counted from `posted` |
| 500 ms | default `RestoreDelayMS`, unknown, after the check |
| `changeCount` | did someone else write meanwhile |

Source for each symbol:
- $t_{\text{restore}}$ → the two cases below: 150 ms and 500 ms
- `posted` → <code>Voxt/<wbr>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>TextIO.swift:309-310</code>
- `now` → <code>TextIO.swift:367-378</code>
- 150 ms → <code>TextIO.swift:367</code>
- 500 ms → <code>TextIO.swift:367</code>
- `changeCount` → <code>TextIO.swift:365-372</code>

### Why restore

The clipboard is shared by every app. Leaving the transcribed text there quietly replaces whatever the user copied earlier. Restoring returns the user's clipboard. The helper reports the text as kept only when the result is unchanged and `changeCount` is still ours (`TextIO.swift:364-365`); another program's newer write stays instead. The card's Copy does not depend on that paste: it writes the answer text itself (`session_overlay_actions.go:20-25`). When the card is off, the app copies the result and shows the notice (`session_link.go:375-379`); `CopyResult` can copy a carded result too (`session_link.go:321-323`). `KeepClipboard` is the separate switch that leaves the text there on purpose.

### Boundaries

This step does not recover a clipboard that another app changed between the snapshot and the restore; it only avoids overwriting that newer change. Application code can still copy the result after a secure or not-editable exit, so the helper's "stops before the clipboard write" is not a whole-app guarantee. The next chapter asks where names and terms come from as references.
