## Step 1 · Two routes, one connection

> **In one line:** Transcribe starts from your voice; Rewrite starts from text you point at on the screen, and Translate can start from either — all three plug into the language-model connection from Ch. 5.

### On the stage

- The left panel is the route from Ch. 1–6: you speak, the microphone, recognition and clean-up run, and text lands at the cursor.
- The right panel appears: you select text in any app, an answer card opens, and text goes back into that app. This chapter opens it. A note on it says Translate can also start from your voice — with no selection, its input is what you said. This page draws the selection route; Step 6 shows the spoken one.
- The shared box below: both routes send their requests through one language-model connection (Ch. 5). Its arrows draw in and its line changes as it fills: first the connection itself, then both routes send here, then Rewrite and Translate both use it.
- Two pills say what each feature does: **REWRITE** changes what you wrote; **TRANSLATE** says it in another language.
- The chapter map: the map (1), reading the selection (2), the card (3), one request (4), the answer back (5), Translate (6).

### In code

Rewrite and Translate are session kinds of their own, next to Transcribe (`internal/session/write.go:35`, `write.go:46`, with `store.KindRewrite` and `store.KindTranslate`). Translate's input is the selection when there is one; with none it is the raw speech (`write.go:41-45`), so it can begin from either. The card that the Rewrite shortcut opens is documented at the top of `rewrite_box.go:3-15`: the shortcut starts the microphone and opens the card together, the text selected at the press shows in it as the input, and an insert activates the app the user was in first (`rewrite_box.go:17-25`). Both features build their requests with the same compose pipeline (`internal/compose/compose.go`) and the same configured model connection Ch. 5 draws.

### Next

Before any request can be sent, Voxt needs the text you pointed at. Step 2 shows the two ways it reads the selection.

## Step 2 · Reading the selection

> **In one line:** Voxt asks the system for the selected text first; an empty or unusable Accessibility read can use the ⌘C fallback when the app allows it, while a genuine editable caret and `allowCopy=false` return before copying.

### On the stage

- Two independent examples. Case A, an app window with the selected sentence (constructed): `i might be able to come friday, not sure yet`. The **Accessibility read** (the permission from Ch. 2) returns it, so Voxt uses that text. This selection read uses no ⌘C and changes nothing on the clipboard; Rewrite may still read a clipboard picture for its own input before the read when `Privacy.SendClipboardImage` is on (`run.go:275-285`).
- Case B is the generic empty or unusable read the stage draws: blank selected text, one `U+FFFC` placeholder, or no text at all — `""`, `"   "`, or `U+FFFC`, the marker editors put in a selection to stand for a picture. The stage then shows `app allows ⌘C → copy` and `editable caret or copy off → none`.
- Only such an empty read, in an app that allows ⌘C, goes on to **copy with ⌘C**, in four beats: held shortcut keys lift first (up to 800 ms), the clipboard is snapshotted, ⌘C waits up to 300 ms for a change, the text is read and the snapshot is put back. The four beats light one at a time left to right: a passed beat turns amber, the current one takes the blue border, and at the end all four are amber. A clipboard line under them reports the value at each step: the old text `Dear Ann,`, the copied selection `i might be able to come friday…`, then the old text put back, with a check once the snapshot is restored.
- A caret-only read after ⌘A waits out a settle — 600 ms, checking every 60 ms — because a selection made in the shortcut's same motion can lag.
- Two lines: while the shortcut's keys stay down the helper skips ⌘C and Voxt reads again every 100 ms, the last time when the recording ends; a long selection's copy gets 1,500 ms.

### In code

`readSelection` reads the selected text of the app in front and puts it in the session's snapshot, returning "" for none or when it could not be read (<code>internal/<wbr>session/<wbr>run_selection.<wbr>go:<wbr>32-104</code>). Only an empty or unusable Accessibility read reaches the helper's ⌘C copy, and only when the app allows it; a returned sentence stops there, while a genuine editable caret or `allowCopy` off returns none (<code>helper/<wbr>Sources/<wbr>VoxtNewHelper/<wbr>TextIO.<wbr>swift:<wbr>165-170</code>). **Not drawn:** an empty non-editable range (<code>emptyRead</code>, <code>TextIO.<wbr>swift:<wbr>141-147</code>) settles and then reaches that copy path; a missing focus (<code>focus=nil</code>, <code>TextIO.<wbr>swift:<wbr>148-160</code>) skips the settle but reaches the same `allowCopy` gate. The PDF view that settles and copies is tested in `CaretSettleTests.swift:92-117`; fixture c23 (an AXGroup with a nil range) returns `via:"copy"` (`Fixtures/textio.jsonl:11-12`); `CaretSettleTests.swift:140-156` shows `focus=nil` takes one read with no polling. The budgets are constants: 600 ms settle at 60 ms polls, 800 ms modifier wait, 300 ms copy budget (`run_selection.go:15-27`); Rewrite replaces the copy budget with 1,500 ms for long selections (<code>internal/<wbr>session/<wbr>session.<wbr>go:<wbr>366-370</code>). While the shortcut's keys stay down the helper reports `copy: skipped`, and Voxt re-reads every 100 ms until they lift, the last time once the recording ends (`run_selection.go:47-66`, `run_selection.go:107-109`). The helper's side — the U+FFFC and all-whitespace guard, the clipboard snapshot and restore — is the documented protocol (<code>docs/<wbr>helper-protocol.<wbr>md:<wbr>125</code>) and its implementation (<code>helper/<wbr>Sources/<wbr>VoxtNewHelperKit/<wbr>SelectionRead.<wbr>swift:<wbr>15-19</code>). Whether ⌘C is allowed at all depends on the app (`AllowCopy`, `run_selection.go:41`; an app that copies a whole line on an empty selection forbids it). Rewrite also reads the clipboard's picture before the selection when `Privacy.SendClipboardImage` is on (<code>internal/<wbr>session/<wbr>run.<wbr>go:<wbr>275-285</code>; <code>internal/<wbr>session/<wbr>window.<wbr>go:<wbr>44-62</code>), so Case A's no-clipboard claim covers the selection read, not the whole Rewrite flow.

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

Step 4 packs what the card holds into one request.

## Step 4 · One request, a fixed order

> **In one line:** The selection, the typed text and the spoken instruction travel in one request, always in that order; typed text with speech takes the source's place when nothing is selected, typed text alone becomes the instruction, and with neither, the request is the speech alone; with no typed or spoken instruction, even a selection or earlier turn is rejected (`compose.go:271`).

### On the stage

- Three tagged blocks: `<selected_text>` (the sentence), `<typed_text>` (what you added), `<instruction>` (what you said).
- They merge into **ONE REQUEST** to the language model; the formula fixes the order: selection → typed → instruction. The request's second line is filled in the same order: to the language model, selection + typed, selection + typed + instruction, sent in that order.
- Two cases: nothing selected — with speech the typed text is the source, alone it becomes the instruction, and the order stays; nothing selected or typed — the request is the speech alone; with no typed or spoken instruction, even a selection or earlier turn is rejected (`compose.go:271`).
- Two lines: the card's latest text and pictures are read when the answer is asked for, and they win over the clipboard's picture; a window that will not be sent is never shot.

### In code

Rewrite's compose input keeps the fixed order — the source, the typed text, the spoken instruction. Before it, a Rewrite with no speech and typed text moves the typed text into the instruction and clears the typed field (`internal/session/write.go:162-167`), so typed text alone is not a source. With speech, `writeInput` keeps the selection as the source and, when it is empty, lets the typed text take its place (`write.go:48-53`). The user message wraps the parts in that order: `<selected_text>`, then `<typed_text>`, then `<instruction>` (`internal/compose/compose.go:419-436`, `RewriteMessage`). The box's own text and pictures are read when the answer is asked for, as they are at that moment, and win over the clipboard's picture and the window's; the window is shot only now, so one that will not be sent is never taken (`write.go:71-140`). A Rewrite with no typed or spoken instruction is rejected (`compose.go:271`), even when a selection or earlier turn is present; with an instruction and nothing selected or typed, the request is the speech alone (`rewrite_box.go:12-15`).

### Next

The request is away. Step 5 brings the answer back — into the card first, then into the app you came from.

## Step 5 · The answer comes back

> **In one line:** The answer streams into the card; a request with no typed or spoken instruction is rejected even with a selection or earlier turn. Otherwise the answer is plain text, except when you gave only an instruction with no text to rewrite — typed only or spoke only, nothing selected, no earlier turn — which gets a titled JSON card.

### On the stage

- The card with the answer (constructed): `I can come Friday, at 3 pm.` The step shows it arriving in pieces, word by word from `I` to the whole sentence, and the answer is complete before the INSERT panel appears. In the client, updates are published at most every 40 ms (`draftEvery`); the stage does not claim that cadence.
- Answer shapes: the panel is a table of what you gave and the answer the card shows. Nothing typed or spoken sends nothing; a selection only sends nothing; an earlier turn only sends nothing. A selection (with typed or spoken text), typed text plus speech with no selection, or an earlier turn with typed or spoken text gets plain text. A title (a JSON `{title, content}` card) needs no text to rewrite: typed only or spoke only, nothing selected, and no earlier turn.
- A follow-up replays the earlier turns as the conversation: user → assistant → user.
- **INSERT**: activate the original app first (the Ch. 7 checks), then paste the answer there.
- Three lines: over a full-screen app the card is a panel; the checks run again before inserting, and a refused insert keeps the answer in the card; a failed request stays in the card, to try again.

### In code

A streaming answer is published at most every 40 ms (`internal/session/write.go:17-18`, `draftEvery`), carried by the Chapter 5 transport: `[DONE]` or a finish reason ends the reply, and a stream cut before either fails (Ch. 5 Step 10). First `compose.Build` rejects a Rewrite whose instruction is empty (`compose.go:271`), even when a selection or earlier turn is present. Only past that check is the titled JSON asked for when the source is empty and there are no earlier turns (`in.Answer = source == "" && len(in.Previous) == 0`, `write.go:48-59`). Before `writeInput`, a Rewrite with no speech and typed text moves the typed text into the instruction and clears the typed field (`write.go:162-167`): typed text alone therefore leaves the source empty only when there is also no selection, and gets the titled card only when there is also no earlier turn. Typed text with speech stays; with no selection it becomes the source (`write.go:48-53`) and gets plain text. With a selection, the selection stays the source and the typed text remains its own field, so the answer is plain. The titled request asks for a JSON answer `{title, content}` (`write.go:20-25`, `write.go:53-56`); a source or a follow-up answers in plain text, and a follow-up replays the earlier turns as user/assistant history (`internal/compose/compose.go:395-400`). Before inserting, the deliver checks run with Replace; a refused insert sends the answer to the card with the reason (`write.go:199-208`). An insert activates the app the user was in first (`rewrite_box.go:17-25`). Over another app's full screen, where macOS shows no ordinary window, the card is a panel (`rewrite_box.go:22-25`). A failed request ends the session in the card, to try again (`write.go:62-66`; the card's buttons — reopen, retry, follow-up, copy, insert, close — are `session_answer.go:3-5`).

### Next

Step 6 walks the same route with one word changed: the instruction is a language.

## Step 6 · Translate

> **In one line:** Translate sends speech or a selection with a target language; an answer that looks untranslated is asked again, more firmly. A retry that returns a translation is accepted; a returned echo, or a failed request that keeps the first answer, both reach the same final echo-and-script check, which for this Chinese target ends Failed.

### On the stage

- Two entries: you speak → translate what you said (`明天见 → See you tomorrow.`); you select → the selection translates directly, no speech needed. On the right entry the stage shows the selected source `see you tomorrow`; the first answer is the same line, so it looks untranslated — the equality check rejects it (the answer and status turn red), the Strict retry asks again, and a translation back is accepted. Below, the same retry has two failure branches: if its request fails, the first answer is kept; if it returns the same echo, that echo comes back. Both then reach the same final echo-and-script check, and for `see you tomorrow` into Chinese that check ends `Failed` with no insert. Keeping the first answer is not a separate terminal delivery.
- The rule: no language picked for this text — the answer comes back in your main language (`see you tomorrow → 明天见`).
- **Looks untranslated? Three signs**: the answer is the source again; the whole source sits unbracketed beside its translation — a name kept in brackets, such as 谷歌（Google）, is fine; it is mostly in the wrong script. 〈指令〉tags are not a sign: a normal translation inside is accepted, an echo still retries.
- These signs are for a source in another script: a source already in the target's script, such as Chinese into Chinese, is never judged (`translate.go:46-50`).
- The retry: ask again, more firmly (Strict). One branch returns a translation and is accepted. The other two — the request fails and keeps the first answer, or it returns the same echo — converge on the same final check: a still-echo answer with wrong-script evidence ends `Failed` and nothing is inserted. Only a retained answer the final check does not flag would be accepted; that Latin case is not drawn.
- The closing question: text can be rewritten and translated — how does one spoken trigger type a whole saved passage?

### In code

Translate's compose input carries the target language; with none picked for this text, the back language is the user's main language (`internal/session/write.go:35-44`). A selection translates directly — the text is the material, not speech (`internal/compose/compose.go:139-141`). After the answer, `Untranslated` judges three signs: the source again ignoring case, spaces and punctuation; the whole source unparenthesized beside its translation; or mostly outside the target's script while the source is too — with 〈指令〉tags stripped first (`internal/compose/translate.go:40-75`). Such an answer is asked again with the Strict layer (`write.go:222-230`). A retry that fails as a request leaves `res` as the first answer; a retry that succeeds replaces it. Either way the loop ends and the final check runs: `Untranslated && LanguageMismatch` ends `Failed` with no insert (`write.go:262-266`). For `see you tomorrow` into Chinese, `ScriptMismatch` supplies the positive evidence, so both a returned echo and a retained first answer fail. A retained first answer the check does not flag would be accepted; that case is not on the stage. A source already in the target's script is not flagged by the script sign; with a non-Latin target (Chinese into Chinese) it is never judged untranslated, while two Latin-script languages can still be flagged when the answer repeats the source or keeps it whole (`translate.go:46-50`).

**Not expanded in this deep dive.** The stage names the three signs but not the exact script-share thresholds behind them: the third sign needs both the answer and the source mostly outside the target's script (`resShare < 0.5` and `srcShare < 0.5`), while a quarter of the answer in that script (`resShare ≥ 0.25`) is enough to allow preserved names unless the answer is a whole-source echo, and a source mostly in a non-Latin target's script (`srcShare ≥ 0.5`) returns early. The Latin-language evidence path also stays off the stage: `LanguageMismatch` scores common words, treats ties and a single capitalized name (`neutralName`) as no evidence, and only then separates two Latin-script languages; `TranslateInto` uses the same test to choose the back language. This step shows only the three signs the answer is judged by, not those underlying tests.

### Next

The closing question belongs to Ch. 18: snippets — a spoken trigger that types a whole saved passage, and why the language model never changes its words.
