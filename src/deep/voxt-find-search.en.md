## Step 1 · The box that marks every match

> **In one line:** Type a word and every place it appears turns red; the one you are on is white on red, and the box counts them beside the field.

### On the stage

- `FIND EVERY MATCH` is the search field with the word `march` in it. It is one box, the same one the Dictionary, History, Meetings, Settings and Logs use.
- The three `TERMS` rows are a dictionary. Two of them hold `march`; both matches turn red and bold, on a faint red tint.
- The current match, the one Return has stopped on, is drawn white on a solid red block. A fresh search marks the matches and has no current one until Return is pressed.
- Beside the field the count reads `2 matches`, then `1 of 2` and `2 of 2` as Return steps between the two.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2 matches | every place the query appears, across the rows |
| 1 of 2 → 2 of 2 | the current match and the total, once Return has moved to one |
| 2 matches (no white block) | once typed, every match is marked; none is current until Return |

### In code

`findFolded` returns where the query sits in a text, as rune offsets (`Voxt/find_marks.go:81-99`). `markSpans` splits a text into pieces and paints each match the theme's danger red, bold, on a 16% red tint; the match whose index equals the current one is painted white on solid red (`find_marks.go:125-154`). `count` writes "Not found", "N matches", or "%d of %d" once `cur` is above zero (`find_marks.go:45-58`). The dictionary marks the term text, aliases and note and counts matches per term (`dictionary_page.go:248-304`); history picks one display line for each entry — the title, or the first line of the result, raw text or source text that holds your search — and counts matches in that line (`history_page.go:34`; `history_view_state.go:195-207`). The words and terms drawn here are a constructed example; the marking and the count are the code's.

### Next

Where exactly is a match found: does case matter, and does it have to be a whole word?

## Step 2 · Where a match is found

> **In one line:** A match ignores case and can sit inside a word, because Voxt looks for the whole query anywhere in the text.

### On the stage

- `CASE IS IGNORED`: the query `march` matches `March` with a capital M.
- `INSIDE A WORD`: the query `arch` matches inside `March`, because the whole query is searched anywhere, not only whole words.
- `NO MATCH`: `zzz` appears nowhere, so the field says "Not found".

### The numbers on the stage

| Value | Meaning |
|---|---|
| march = March | case is folded before comparing, so the capital M does not matter |
| arch ⊂ March | the whole query is searched anywhere, including inside a word |
| 0 matches | nothing contains the query, so the field says "Not found" |

### In code

`findFolded` folds each character with `unicode.ToLower` and slides the whole query over the text one rune at a time (`find_marks.go:81-99`). It compares the query as a whole, so a hit inside a longer word still counts, and an empty or all-space query matches nothing (`findFolded` returns nil). The examples drawn here are constructed; the folding and the anywhere match are the code's.

### Next

Chinese has no spaces between words. How does a match count there?

## Step 3 · Chinese counts characters

> **In one line:** A Chinese character is one match unit, whatever its byte length, so a query is matched one character at a time.

### On the stage

- `ONE CHARACTER`: the query `会` matches the first character of `会议记录`.
- `TWO CHARACTERS`: the query `记录` matches its last two characters, and the two are one match.
- A line notes that `会` takes 3 bytes in UTF-8 but is still one unit.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 character | `会` is one rune and one match unit |
| 2 characters | `记录` is two runes and one match |
| 3 bytes | the byte length of `会`; it does not change the match count |

### In code

`findFolded` works on `[]rune`, not bytes, so its offsets are characters (`find_marks.go:82-99`). A byte is one storage unit; `会` takes three of them, but a one-character query still matches one rune. A two-character query matches two. The byte length never enters the count. The examples are constructed; the rune offsets are the code's.

### Next

Once the matches are known, how does Return move between them?

## Step 4 · Stepping and wrapping

> **In one line:** Return steps forward and Shift+Return back, wrapping around at the ends, and the row with the current match scrolls into view.

### On the stage

- After typing, the count reads `3 matches` and no match is current.
- The first `Shift+Return` on a fresh search jumps to the last match, `3 of 3`; the list scrolls up so the third row is visible.
- `Shift+Return` again walks back: `3 of 3` → `2 of 3` → `1 of 3`.
- `Return` walks forward: `1 of 3` → `2 of 3` → `3 of 3` (scrolling again), and one more `Return` wraps to `1 of 3`.
- A line reads `key:` with the key pressed on this phase; the final state adds `rows: 1 budget · 2 meeting · 3 review` and `0 → 3 → 2 → 1 (Shift+Return)`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 matches | a fresh search has three matches and no current one |
| 0 → 3 | the first Shift+Return from a fresh search goes to the last match |
| 3 → 2 → 1 | Shift+Return walks backward |
| 3 → 1 | Return on the last match wraps to the first |

### In code

`advance` takes the Return step pressed since the last frame and moves the current match: `((from-1+step)%n+n)%n + 1`, so it wraps both ways; a first backward step from no current match starts at `n+1` and lands on `n` (`find_marks.go:33-42`). After a step it reports whether the match moved, and the page calls `rowOf` to find the row that holds it and scrolls it into view (`find_marks.go:116-123`; `dictionary_page.go:157-159`, `history_page.go:33-40`). The step resets to 0 after each frame, so a resting cursor does not keep moving. The three-row list and its counts are constructed; the wrapping and the row lookup are the code's.

### Next

The same box sits on more than one page. What does each page search?

## Step 5 · One box, several pages

> **In one line:** The same search box sits on the Dictionary, History, Meetings, Settings and Logs, and on Find in the prompt; each has its own text, and its filter scope is not always the same as what it marks and counts.

### On the stage

- One shared search field holds the query `meeting`; it is the field of whichever page is current, not one field filling the others.
- `Dictionary` marks a term's text, aliases and note; `meeting · weekly sync` holds one match, `1 of 1`.
- `History` shows one line for the record and marks the matches in it; `meeting transcript · 12:03` holds one match, `1 of 1`.
- `Meetings` marks and counts the row's title and snippet, labelled `title:` and `snippet:` on the stage (phones use `T:` and `S:`); `title: meeting weekly · snippet: ends at meeting time` holds two, `1 of 2`. It also draws the first transcript or translation line that has the query in grey, tagged `shown, not counted`.
- `Settings` filters by title, description and English name (`admits:` on the stage), and marks and counts only the displayed setting name (`counts only the shown name`): `Detect meetings` holds one match, `1 of 1`. The next row, `Start recording automatically`, has no `meeting` in its name; its description says a detected meeting is recorded, so the row shows with no mark and no count. The stage tags the second row `its description holds “meeting”`. The row's two inputs are its title and its description (`ui_rows.go:15`); `settingsTextMatches` appends each one's English source only in a localized UI, and `i18n.Source` returns empty for English (`settings_filter.go:55-80`). The stage keeps both English source labels: the Chinese UI shows 检测会议 and 自动开始记录, whose hidden English sources can admit the rows, but `settingsName(title)` marks and counts only the displayed title, and neither displayed name holds `meeting`, so nothing is marked or counted there. This constructed view has Detect meetings on, which is why the second row exists (`settings_meeting.go:36`).
- `Find in the prompt` searches the whole rules text; the drawn line holds three matches, `1 of 3`, and every match is red, the current one heavier and selected.
- The phone stage lists the same five page names in two rows above the line, with the current page highlighted; it draws no separate tabs.
- Snippets use a plain filter with no marks, count or Return, so they are not this box.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 of 1 / 1 of 2 / 1 of 3 | the current match's position, out of the total matches on that page |
| 2 (Meetings) | the row's title and snippet hold two `meeting` |
| 3 (prompt) | the drawn rules line holds three `meeting` |
| uncounted | a transcript line, or a row found by description or English, shows but adds no count |

### In code

The filter scope and the mark/count scope are not the same for every page. The Dictionary counts and marks a term's text, aliases and note (`dictionary_page.go:248-304`). History picks one display line for each record with `historyLineFor` — the title, or the first line of the result, raw text or source text that holds the query — and counts the matches in that line (`history_page.go:34`; `history_view_state.go:195-207`). The Logs count each line's source and message (`shell_logs.go:36`). Meetings count only `row.Title` and `row.Snippet` with `findHits` (`meetings_page.go:35-40`); separately the controller shows the first transcript or translation line that contains the query (`meetings_controller.go:121-122`), and that line is not part of the count. Settings filters rows with `settingsTextMatches`, which reads the title, description and English source (`settings_filter.go:55-80`), but `settingsName` counts and marks only the names it builds, so a row reached through a hidden tip or its English name has no count (`shell_settings.go:178`; `behavior.md` 6.15). The drawn rows are the Meetings page's `Detect meetings` and `Start recording automatically`, with Detect meetings on (`settings_meeting.go:30-42`; `ui_rows.go:15,30`); the stage keeps their English source labels. Find in the prompt uses `findFolded` over the whole rules text and `finder.advance`/`finder.count`, then paints each match as a danger-red `TextRange` at weight 700, the current one weight 900 and selected with `SetTextSelection`; it does not use `markSpans` (`feature_prompts.go:99-120`). Snippets call a plain `searchField` with no finder, marks, count or Return (`snippets_page.go:133`). The five lines drawn here are a constructed example; the filter scopes, mark scopes and counts are the code's.

### Next

The search story ends here.
