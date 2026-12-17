## Step 1 · One selected sentence, there and back

> **In one line:** Another app owns both the selected text and the place the answer goes; Voxt's small answer card is the middle stop. One selected sentence goes from that app to the card, into one request, back to the card, and after the Ch. 7 checks is pasted where the selection was.

### On the stage

- One constructed example runs the whole success route. The left panel is **another app on your screen**: it holds the selected sentence `i might be able to come friday, not sure yet` and owns two things — the selection (the text you marked) and the insertion point (where text goes).
- On the desktop a reading arrow leads to the answer card, **Voxt's small window**: the selected text lands in it. The phone layout stacks the same two panels.
- The card adds the typed text `add the time` and the spoken instruction `make it sound sure`, then sends one request. On the desktop a line below adds the shared language-model connection from Ch. 5 and says Rewrite and Translate both use it.
- The answer appears in the card: `I can come Friday, at 3 pm.` On the desktop a return arrow leads to the same app that gave the selection. After the Ch. 7 checks pass, that app shows the answer pasted at the insertion point.
- The chapter map lists the seven steps: mainline (1) · read succeeds (2) · card (3) · request (4) · answer + checked insert (5) · empty read + copy fallback (6) · Translate (7). The closing question asks how Voxt reads the selection, which Step 2 answers.

### In code

Rewrite and Translate are session kinds of their own (`internal/session/write.go:35`, `write.go:46`). The card the Rewrite shortcut opens is documented at the top of `rewrite_box.go:3-15`: the shortcut starts the microphone and opens the card together, the selected text shows in it as the input, and the answer goes back into the app the user was in. An insert activates the app the user came from first (`rewrite_box.go:17-25`), and the deliver checks from Ch. 7 run before it pastes (`write.go:199-208`). Translate's input is the selection when there is one and the spoken text when there is none (`write.go:41-45`), so it can begin from either; it uses the same route with a language as the instruction (Step 7). Both features compose their request through the same language-model connection Ch. 5 draws (`internal/compose/compose.go`).

### Next

The route in outline is clear. Step 2 starts it from the first move: reading the selected text.

## Step 2 · Reading the selection

> **In one line:** Voxt asks the system's Accessibility read for the text you marked; when the read returns usable text, Voxt uses it without ⌘C and without changing the clipboard.

### On the stage

- One constructed example: another app window holds the selected sentence `i might be able to come friday, not sure yet`.
- The **Accessibility read** (the permission from Ch. 2) returns it, so Voxt uses that text. This selection read uses no ⌘C and changes nothing on the clipboard.
- A line points to the other case: an empty or unusable read takes the copy fallback, shown in Step 6. The fallback and its budgets stay in that step, after the success route.

### In code

`readSelection` reads the selected text of the app in front and puts it in the session's snapshot, returning "" for none or when it could not be read (`internal/session/run_selection.go:32-104`). A returned sentence stops there: it is used without copying. A genuine editable caret or an app with `allowCopy` off returns none before copying (`helper/Sources/VoxtNewHelper/TextIO.swift:165-170`). Rewrite also reads the clipboard's picture before the selection when `Privacy.SendClipboardImage` is on (`internal/session/run.go:275-285`; `internal/session/window.go:44-62`), so the stage's no-clipboard claim covers the selection read, not the whole Rewrite flow. An empty non-editable range (`emptyRead`, `TextIO.swift:141-147`) and a missing focus (`focus=nil`, `TextIO.swift:148-160`) reach the copy gate shown in Step 6.

### Next

The selection is read. Step 3 opens the card it lands in.

## Step 3 · The card

> **In one line:** One press of the Rewrite shortcut starts the microphone and opens the card together; the selection lands as a block, you can type more and paste up to 4 pictures, and Esc closes without sending.

### On the stage

- Two boxes appear from one press: **you press the Rewrite shortcut**, and **the microphone starts**.
- The card panel: the selection lands as a labelled block, `SELECTED TEXT`.
- Below it: a `TYPED` line you can add to, and a row of picture slots — paste or drop up to 4. The `TYPED` line grows as you type: `add`, then `add the time`.
- The send strip: the shortcut again or Enter sends; Esc closes without sending.
- The failure strip: a send that fails comes back with the error, everything kept; Enter sends again.

### In code

The card's behaviour is the header comment of `rewrite_box.go:3-15`: the Rewrite shortcut starts the microphone and opens the card together, the selected text shows in it as the input, and while the card records the user can type more text and paste or drop up to `boxMaxImages` = 4 pictures (`rewrite_box.go:49-51`). The shortcut again (or Enter) finishes the recording and sends; Esc closes the card without sending (`rewrite_box.go:12-15`). A send that fails brings the card back with the error and everything kept, so Enter sends the same instruction again (`rewrite_box.go:28-30`). Not drawn: a clipboard picture or a window screenshot can ride along as an automatic image, with privacy switches and per-app rules (`write.go:105-160`).

### Next

Step 4 packs what the card holds into one text message.

## Step 4 · One request, one text message

> **In one line:** Rewrite sends the model one text message. Each part is wrapped in an exact label — `<selected_text>` for the writing to rewrite, `<typed_text>` for extra writing, `<instruction>` for what to do — always in that order, and a part with no text is left out.

### On the stage

- The box labelled **USER MESSAGE SENT TO THE MODEL** shows the complete message for the constructed example. The subtitle says the labels are the exact ones the model gets and a slash closes a part. Inside the box the three tagged parts appear one at a time: `<selected_text>` around `i might be able to come friday, not sure yet`, then `<typed_text>` around `add the time`, then `<instruction>` around `make it sound sure`. On the desktop a panel beside the box defines the three roles: `<selected_text>` is the writing to rewrite, `<typed_text>` is extra writing, and `<instruction>` says what to do; the phone puts the same three definition lines inside the box. The new part is outlined as it appears; on the phone the outline moves onto the instruction line when it appears.
- Two no-selection examples follow. With typed text and speech, the typed text becomes the writing to rewrite: `<selected_text>` around `add the time`, no `<typed_text>` block, then `<instruction>` around `make it sound sure`. With typed text only and no speech, the typed text becomes what to do: the message is `<instruction>` around `add the time` and nothing else.
- A formula then fixes the tag order — `selected_text → typed_text → instruction · an empty part is left out` on the desktop, and `selected_text → typed_text → instruction` on the phone. The phone leaves the empty-part phrase off the formula; the two examples show a missing part.
- The last lines give the rest: nothing selected or typed sends the spoken instruction alone; no typed or spoken instruction sends nothing.

### In code

Rewrite's compose input keeps the fixed order — the source, the typed text, the spoken instruction. Before it, a Rewrite with no speech and typed text moves the typed text into the instruction and clears the typed field (`internal/session/write.go:156-161`), so typed text alone is not a source. With speech, `writeInput` keeps the selection as the source and, when it is empty, lets the typed text take its place (`write.go:48-55`), so typed text with speech and no selection fills the `<selected_text>` tag. `RewriteMessage` wraps each non-empty part and joins the parts with a blank line (`internal/compose/compose.go:421-441`): `wrap` emits `<tag>`, the trimmed text on the next line, and `</tag>`, so the slash in `</tag>` closes that part. A part whose text is blank is left out; the instruction is always present because `compose.Build` rejects a Rewrite with an empty instruction (`compose.go:271`), even when text is selected or the card holds an earlier turn (a previous request and reply in the same card). If a glossary exists, `withGlossary` prepends it to the user message (`compose.go:412-418`); this constructed example has none, so the message is the three tags alone. With an instruction and nothing selected or typed, the request is the speech alone (`rewrite_box.go:12-15`).

**Not drawn on this step.** When the request is sent, the box's latest text and pictures are read. Voxt may also take a picture from the clipboard or capture the app window as an image, and the box's own text and pictures win over those; a window is only captured at that moment, so a window that will not be sent is never captured (`write.go:71-140`).

### Next

The request is away. Step 5 brings the answer back into the card, then pastes it into the same app after the Ch. 7 checks.

## Step 5 · The answer, then the checked insert

> **In one line:** The answer streams into the card; once it is complete, Voxt activates the original app, runs the Ch. 7 checks, and pastes the answer at the insertion point in that same app.

### On the stage

- The card on the left shows the constructed answer `I can come Friday, at 3 pm.` arriving piece by piece: `I`, `I can come`, `I can come Friday,`, then the whole sentence. In the client, updates are published at most every 40 ms (`draftEvery`); the stage does not claim that cadence.
- The right panel is **the same app** that gave the selection; it still shows `i might be able to come friday, not sure yet` while the answer is arriving.
- Once the answer is complete, the insert strip appears: **INSERT · the answer is complete**. It says to activate the original app first and run the Ch. 7 checks, then paste. While it waits, the app panel says `activate the app first → the Ch. 7 checks run`.
- In the final phase the same app shows `I can come Friday, at 3 pm.` in place of the selection, with `✓ Ch. 7 checks passed` and `pasted at the insertion point` (the phone combines them into `✓ Ch. 7 checks passed · pasted`); the strip turns green and reads `✓ CHECKS PASSED · ANSWER PASTED` on desktop, or `✓ CHECKS PASSED` with `pasted at the insertion point` on the phone.
- On the desktop two lines after the mainline add: a refused insert keeps the answer in the card; a failed request stays in the card, to try again. The phone layout leaves those two notes out.

### In code

A streaming answer is published at most every 40 ms (`internal/session/write.go:17-18`, `draftEvery`), carried by the Ch. 5 transport: `[DONE]` or a finish reason ends the reply, and a stream cut before either fails (Ch. 5 Step 10). Before inserting, the deliver checks from Ch. 7 run with Replace; a refused insert sends the answer to the card with the reason (`write.go:199-208`). An insert activates the app the user was in first (`rewrite_box.go:17-25`). Over another app's full screen, where macOS shows no ordinary window, the card is a panel (`rewrite_box.go:22-25`). A failed request ends the session in the card, to try again (`write.go:62-66`; the card's buttons — reopen, retry, follow-up, copy, insert, close — are `session_answer.go:3-5`).

### Other input shapes (not drawn on this step)

The stage follows one success example. The same code decides the answer's shape for other inputs. First `compose.Build` rejects a Rewrite whose instruction is empty (`compose.go:271`), even when a selection or earlier turn is present: nothing typed or spoken sends nothing, including selection only or an earlier turn only. Only past that check is the titled JSON asked for when the source is empty and there are no earlier turns (`in.Answer = source == "" && len(in.Previous) == 0`, `write.go:48-59`). Before `writeInput`, a Rewrite with no speech and typed text moves the typed text into the instruction and clears the typed field (`write.go:156-161`): typed text alone therefore leaves the source empty only when there is also no selection, and gets the titled card `{title, content}` (`write.go:20-25`, `write.go:53-56`) only when there is also no earlier turn. Typed text with speech stays; with no selection it becomes the source (`write.go:48-55`) and gets plain text. With a selection, the selection stays the source and the typed text remains its own field, so the answer is plain. A follow-up replays the earlier turns as user/assistant history (`internal/compose/compose.go:395-400`) and gets plain text.

### Next

The success route assumed the read returned a sentence. Step 6 shows the empty-read fallback and its timing.

## Step 6 · An empty read and the ⌘C fallback

> **In one line:** An empty or unusable Accessibility read can use ⌘C only when the app allows it; the copy waits for held keys to lift, snapshots the clipboard, waits up to 300 ms for a change, reads the text and puts the snapshot back.

### On the stage

- Case B is the generic empty or unusable read: blank selected text, one `U+FFFC` placeholder, or no text at all — `""`, `"   "`, or `U+FFFC`, the marker editors put in a selection to stand for a picture. The stage shows `app allows ⌘C → copy`; an editable caret or an app with copying off returns none.
- Only such an empty read, in an app that allows ⌘C, goes on to **copy with ⌘C**, in four beats: held shortcut keys lift first (up to 800 ms), the clipboard is snapshotted, ⌘C waits up to 300 ms for a change, the text is read and the snapshot is put back. The four beats light one at a time in order: a passed beat turns amber, the current one takes the blue border, and at the end all four are amber. A clipboard line under them reports the value at each step: the old text `Dear Ann,`, the copied selection `i might be able to come friday…`, then the old text put back, with a check once the snapshot is restored.
- A strip waits out a settle — 600 ms, checking every 60 ms — because a selection made with ⌘A in the shortcut's same motion can lag.
- Two lines: while the shortcut's keys stay down the helper skips ⌘C and Voxt reads again every 100 ms, the last time when the recording ends; a long selection's copy gets 1,500 ms.

### In code

`readSelection` reads the selected text of the app in front and returns "" for none or when it could not be read (`internal/session/run_selection.go:32-104`). Only an empty or unusable Accessibility read reaches the helper's ⌘C copy, and only when the app allows it; an editable caret or `allowCopy` off returns none (`helper/Sources/VoxtNewHelper/TextIO.swift:165-170`). **Not drawn on this step:** an empty non-editable range (`emptyRead`, `TextIO.swift:141-147`) settles and then reaches that copy path; a missing focus (`focus=nil`, `TextIO.swift:148-160`) skips the settle but reaches the same `allowCopy` gate. The PDF view that settles and copies is tested in `CaretSettleTests.swift:92-117`; fixture c23 (an AXGroup with a nil range) returns `via:"copy"` (`Fixtures/textio.jsonl:11-12`); `CaretSettleTests.swift:140-156` shows `focus=nil` takes one read with no polling. The budgets are constants: 600 ms settle at 60 ms polls, 800 ms modifier wait, 300 ms copy budget (`run_selection.go:15-27`); Rewrite replaces the copy budget with 1,500 ms for long selections (`internal/session/session.go:366-370`). While the shortcut's keys stay down the helper reports `copy: skipped`, and Voxt re-reads every 100 ms until they lift, the last time once the recording ends (`run_selection.go:47-66`, `run_selection.go:107-109`). The helper's side — the U+FFFC and all-whitespace guard, the clipboard snapshot and restore — is the documented protocol (`docs/helper-protocol.md:125`) and its implementation (`helper/Sources/VoxtNewHelperKit/SelectionRead.swift:15-19`). Whether ⌘C is allowed at all depends on the app (`AllowCopy`, `run_selection.go:41`; an app that copies a whole line on an empty selection forbids it).

### Next

The whole Rewrite route is now shown. Step 7 keeps the same route and changes the instruction to a language.

## Step 7 · Translate

> **In one line:** Translate sends speech or a selection with a target language; an answer that looks untranslated is asked again, more firmly. A retry that returns a translation is accepted; a returned echo, or a failed request that keeps the first answer, both reach the same final echo-and-script check, which for this Chinese target ends Failed.

### On the stage

- Two entries: you speak → translate what you said (`明天见 → See you tomorrow.`); you select → the selection translates directly, no speech needed. On the right entry the stage shows the selected source `see you tomorrow`; the first answer is the same line, so it looks untranslated — the equality check rejects it (the answer and status turn red), the Strict retry asks again, and a translation back is accepted. Below, the same retry has two failure branches: if its request fails, the first answer is kept; if it returns the same echo, that echo comes back. Both then reach the same final echo-and-script check, and for `see you tomorrow` into Chinese that check ends `Failed` with no insert. Keeping the first answer is not a separate terminal delivery.
- The rule: no language picked for this text — the answer comes back in your main language (`see you tomorrow → 明天见`).
- **Looks untranslated? Three signs**: the answer is the source again; the whole source sits unbracketed beside its translation — a name kept in brackets, such as 谷歌（Google）, is fine; it is mostly in the wrong script. 〈指令〉tags are not a sign: a normal translation inside is accepted, an echo still retries.
- These signs are for a source in another script: a source already in the target's script, such as Chinese into Chinese, is never judged (`translate.go:46-50`).
- The retry: ask again, more firmly (Strict). One branch returns a translation and is accepted. The other two — the request fails and keeps the first answer, or it returns the same echo — converge on the same final check: a still-echo answer with wrong-script evidence ends `Failed` and nothing is inserted. Only a retained answer the final check does not flag would be accepted; that Latin case is not drawn.
- A desktop recap lists the rules the reader can now use: read the selection first · ⌘C only for an empty read the app allows · nothing typed or spoken sends nothing · the answer comes back to the card · the Ch. 7 checks run before the paste · one Strict retry handles an echo. The phone recap keeps the first and third rules and the Strict retry. The closing question asks how one spoken trigger types a whole saved passage.

### In code

Translate's compose input carries the target language; with none picked for this text, the back language is the user's main language (`internal/session/write.go:35-44`). A selection translates directly — the text is the material, not speech (`internal/compose/compose.go:139-141`). After the answer, `Untranslated` judges three signs: the source again ignoring case, spaces and punctuation; the whole source unparenthesized beside its translation; or mostly outside the target's script while the source is too — with 〈指令〉tags stripped first (`internal/compose/translate.go:40-75`). Such an answer is asked again with the Strict layer (`write.go:222-230`). A retry that fails as a request leaves `res` as the first answer; a retry that succeeds replaces it. Either way the loop ends and the final check runs: `Untranslated && LanguageMismatch` ends `Failed` with no insert (`write.go:262-266`). For `see you tomorrow` into Chinese, `ScriptMismatch` supplies the positive evidence, so both a returned echo and a retained first answer fail. A retained first answer the check does not flag would be accepted; that case is not on the stage. A source already in the target's script is not flagged by the script sign; with a non-Latin target (Chinese into Chinese) it is never judged untranslated, while two Latin-script languages can still be flagged when the answer repeats the source or keeps it whole (`translate.go:46-50`).

**Not expanded in this deep dive.** The stage names the three signs but not the exact script-share thresholds behind them: the third sign needs both the answer and the source mostly outside the target's script (`resShare < 0.5` and `srcShare < 0.5`), while a quarter of the answer in that script (`resShare ≥ 0.25`) is enough to allow preserved names unless the answer is a whole-source echo, and a source mostly in a non-Latin target's script (`srcShare ≥ 0.5`) returns early. The Latin-language evidence path also stays off the stage: `LanguageMismatch` scores common words, treats ties and a single capitalized name (`neutralName`) as no evidence, and only then separates two Latin-script languages; `TranslateInto` uses the same test to choose the back language. This step shows only the three signs the answer is judged by, not those underlying tests.

### Next

The closing question belongs to Ch. 18: snippets — a spoken trigger that types a whole saved passage, and why the language model never changes its words.
