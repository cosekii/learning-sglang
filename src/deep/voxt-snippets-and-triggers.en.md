## Step 1 · Save once, say the trigger

> **In one line:** A snippet is a trigger that stands for text you saved once; say the trigger — alone or inside a sentence — and Voxt types the saved text.

### On the stage

- The problem: you type the same address again and again (`ruiling@example.com`, the code's own test fixture).
- **Save it once**: one card holds the trigger `my email address` and the text it types, saved in Resources → Snippets.
- Two doors: **say it alone** → the saved text, as saved; **say it in a sentence** → replaced after the clean-up.
- The chapter map: alone (2), a match (3), three borders (4), through the model (5), the page and imports (6).
- The first question: what counts as saying "my email address"?

### In code

A snippet is a trigger and the text it stands for (`internal/snippet/snippet.go:48-53`), and the list lives in a store document of its own (`snippet.go:33-35`, `Key = "snippets:list"`). The page is Resources → Snippets, with a dialog to add or change one (`snippets_page.go:3-6`). What a save checks is `Check` (`snippet.go:79-97`): a trigger and a text, the trigger at most 80 characters and the text at most 10,000 (`snippet.go:42-44`), and no other snippet with the same trigger, compared the way matching compares them. This feature arrived in v2.1.4 (`CHANGELOG.md:44`, #4456).

### Next

Step 2 opens the first door: the whole dictation is only the trigger.

## Step 2 · The trigger alone

> **In one line:** When the whole dictation is one trigger, Voxt types the snippet as saved and sends no new clean-up request of its own, because the model would rewrite the address.

### On the stage

- You dictate one sentence: `My email address.`
- **The check**: the dictation is one sentence and exactly the trigger.
- **Delivered**: `ruiling@example.com`, as saved, with the ends trimmed.
- The greyed box: this delivery sends no new clean-up request. A dictation that streamed can already have an early clean-up running, and its answer is not used.
- History (Ch. 9) keeps what you said: `My email address.`

### In code

A Transcribe session first tries `insertSnippet` (`internal/session/run.go:302-312`): `Whole` accepts the text only when it is one sentence and, ignoring case, spaces and punctuation, exactly one trigger (`internal/snippet/snippet.go:124-141`). The delivered text is the snippet's own, trimmed at the ends (`snippet.go:115-121`, `Alone`), and `insertSnippet` finishes the session with it, so this delivery sends no new clean-up request (`internal/session/snippets.go:10-28`). The function's comment names the reason and the exception: the model would rewrite the address, though an early clean-up may already have asked it (`snippets.go:10-12`). An early clean-up runs while a streamed recording is still arriving, and whatever it answered is not used here — `finish` gets the snippet text only. The test covers the case with no streaming pieces: said `My email address.`, result `ruiling@example.com`, the model never asked, and the history entry keeps the recognised speech (`internal/session/snippets_test.go:16-52`).

### Next

Step 2 leaned on "exactly the trigger". Step 3 says what that match ignores.

## Step 3 · What counts as a match

> **In one line:** A trigger is matched by its letters and digits in lowercase, so case, spaces and punctuation fall away — and Traditional and Simplified Chinese count as the same.

### On the stage

- You say `My linked in.` — different case, spaces, a period.
- The rule: keep letters and digits, lowercase. Both sides become `mylinkedin`, so it fires.
- Chinese folds too: `資料 → 资料` — traditional and simplified count as the same.
- One line: the longest trigger at each place wins, left to right.

### In code

`normalize` folds a trigger to the characters matching keeps: letters and digits, lowercased (`internal/snippet/snippet.go:371-379`, `keep` at `snippet.go:423`). So "my LinkedIn" and "My linked in." are the same key. With Han characters present, `foldScript` first maps Traditional Chinese to Simplified one for one (`snippet.go:383-397`, `lang.CanonicalChinese`), because dictation may be written in either. The search itself takes the longest trigger at each position, left to right, never overlapping and never inside another replacement (`snippet.go:299-369`, and `Expand`'s contract at `snippet.go:144-155`). Numbers on the stage: none — this step is one rule and its fold.

### Next

Step 4 draws where even an equal key must not fire: the three borders.

## Step 4 · Three borders

> **In one line:** A Latin trigger matches whole words only; a Chinese trigger matches anywhere, so it takes at least 3 characters; and no trigger crosses the end of a sentence.

### On the stage

- **Border 1 · Latin, whole words**: the trigger `my email` does not fire inside `my emailed` — a match never cuts a word.
- **Border 2 · Chinese, anywhere**: `地址` would fire inside `收货地址`, so a Chinese-only trigger takes at least 3 characters — `我的邮箱` is fine.
- **Border 3 · never across a sentence**: `my. Email me` holds no `my email`; a sentence ends at 。！？, a line break, or `. ! ?` before a space.
- The recap strip: whole words · anywhere (CJK, ≥ 3) · never across a sentence.

### In code

A character is a `wordRune` — a letter or digit of a script that spaces its words, so not Han, Hiragana, Katakana or Hangul (`internal/snippet/snippet.go:428-433`). A trigger that starts or ends with one must not sit inside a longer word (`snippet.go:335-337`). A trigger with no wordRune at all matches anywhere, so `Check` refuses one shorter than `MinWordless = 3` characters (`snippet.go:42-44`, `tooShort` at `snippet.go:99-112`) — "地址" would go off in everyday speech like "收货地址" (the constant's own comment, `snippet.go:37-41`). And `sentenceEnd` — 。！？, a line break, or `. ! ?` followed by a space, so "v1.2" goes on — vetoes a match that spans it (`snippet.go:399-413`, applied at `snippet.go:338-340`).

### Next

The match rules answer the chapter's first question. Step 5 answers the second: why the language model cannot change the snippet's words.

## Step 5 · Through the model, unchanged

> **In one line:** Inside a dictation the trigger travels to the model wrapped in marks with a keep rule, and is replaced by the saved text after the clean-up; a trigger the model wrote itself stays as written.

### On the stage

- You say `send it to my email address please`.
- **Before the model**: the trigger is wrapped — `send it to ⟦my email address⟧ please` — with a rule to keep it exactly as written.
- The model cleans up around the marks: `Send it to ⟦my email address⟧, please.`
- **After clean-up**: the marked trigger becomes the saved text — `Send it to ruiling@example.com, please.`
- A trigger the model wrote stays: you said `my mail`, the model wrote `my email address`, and it stays.
- Placement: ends trimmed (line breaks kept); closing punctuation gives way (`Best,` + `.` → `Best.`); a space next to Chinese (`发到a@b.com → 发到 a@b.com`).

### In code

Before the clean-up, `Mark` wraps each said trigger in `⟦` and `⟧` and remembers the snippets it marked (`internal/snippet/snippet.go:229-252`); the prompt tells the model the marked text is a trigger for a saved snippet, to keep with its brackets exactly as written (`internal/compose/templates/en/snippets.txt`). After the clean-up, `Restore` puts the snippet's text where each mark stands — by what the marks hold, or by position when the model kept as many marks as it was given but changed the words inside (`snippet.go:254-297`; the "changed inside" case is a code test, `internal/session/snippets_test.go:34`). Only triggers the user said are in that list, so one the model wrote stays as written (`internal/session/snippets.go:31-44`, the "written by the model" test at `snippets_test.go:36`). Where a snippet meets the text, `place` trims its ends, fits its closing punctuation to the sentence's own, and adds a space where it meets Chinese with Latin text — Japanese excepted (`snippet.go:158-226`; `CHANGELOG.md:44`, #4638). A streaming draft shows the marks already replaced, so the card never shows them (`internal/session/snippets.go:46-60`).

### Next

The mechanism is complete. Step 6 shows where snippets live and how a file of them moves in.

## Step 6 · The page, imports, and what's next

> **In one line:** The Snippets page searches, sorts and checks each save; a JSON import merges by trigger with skips counted — and retrying a dictation applies snippets too.

### On the stage

- The page: search, sort, Add snippet; a save is checked (a trigger and a text, no twin, ≤ 80 / ≤ 10,000 characters).
- **Import a JSON file**: at most 3 MB and 1,000 items; the trigger is its "trigger", "keyword" or "name", the text its "text", "expansion", "content" or "snippet" — Wispr Flow's and Raycast's exports too; misfits are skipped and counted. The third row is skipped only because `地址` is two Chinese characters, under `MinWordless = 3`; a file that cannot be read imports nothing and leaves the list unchanged.
- **Merge**: a trigger you already have updates its text, the rest are added; the notice lasts 2 s, 3 s when it skipped some.
- Two lines: retrying a dictation from History applies the snippets too; Transcribe only for now.
- The closing question: a snippet lands as saved — is each Ch. 17 answer kept when the next one covers it?

### In code

The page's search, sort and dialogs are `snippets_page.go:3-6`, and the save check is `Check` again (`internal/snippet/snippet.go:79-97`). `Import` reads a list of objects, or Voxt's own `{"snippets": [...]}`, up to 3 MB and 1,000 items, mapping the field names Wispr Flow and Raycast use, and skips — counted — items without both fields, over the limits, or with a Chinese trigger under 3 characters (`internal/snippet/import.go:11-51`). `Merge` updates the text of a trigger the list already has and adds the rest with new IDs (`import.go:64-80`). The notice shows for 2 s, or 3 s when items were skipped (`snippets_import.go:99-100`), and a list that cannot be read is never overwritten (`CHANGELOG.md:44`). Retrying a dictation from History re-applies the snippets (`CHANGELOG.md:44`, the retry tests at `internal/session/snippets_test.go:96-130`), and snippets are Transcribe only for now (`CHANGELOG.md:44`).

### Next

The closing question belongs to Ch. 19: every Rewrite or Translate answer keeps a card of its own, and sessions keep the cards apart.
