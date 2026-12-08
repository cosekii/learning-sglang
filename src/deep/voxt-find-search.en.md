## Step 1 · The box that marks every match

> **In one line:** Type a word and every place it appears turns red; the one you are on is white on red, and the box counts them beside the field.

### On the stage

- `FIND EVERY MATCH` is the search field with the word `march` in it. It is one box, the same one the Dictionary, History, Meetings, Settings, Logs and the prompt find use.
- The three `TERMS` rows are a dictionary. Two of them hold `march`; both matches turn red and bold, on a faint red tint.
- The current match, the one Return has stopped on, is drawn white on a solid red block. A fresh search starts with no current match until Return is pressed.
- Beside the field the count reads `2 matches`, then `1 of 2` and `2 of 2` as Return steps between the two.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2 matches | every place the query appears, across the rows |
| 1 of 2 → 2 of 2 | the current match and the total, once Return has moved to one |
| 2 matches (no white block) | once typed, every match is marked; none is current until Return |

### In code

`findFolded` returns where the query sits in a text, as rune offsets (`Voxt/find_marks.go:81-99`). `markSpans` splits a text into pieces and paints each match the theme's danger red, bold, on a 16% red tint; the match whose index equals the current one is painted white on solid red (`find_marks.go:125-154`). `count` writes "Not found", "N matches", or "%d of %d" once `cur` is above zero (`find_marks.go:45-58`). The dictionary marks the term text, aliases and note and counts matches per term (`dictionary_page.go:248-304`); history shows the line of the entry that holds your search (`history_page.go:33-40`, chosen in `history_view_state.go:197-202`). The words and terms drawn here are a constructed example; the marking and the count are the code's.

### Next

What counts as a match: does case matter, and does it have to be a whole word?

## Step 2 · What counts as a match

> **In one line:** A match ignores case and can sit inside a word: the whole query is found wherever it appears, and Chinese is matched character by character.

### On the stage

- `CASE IS IGNORED`: the query `march` matches `March` with a capital M. Both are folded to the same case before comparing.
- `INSIDE A WORD`: the query `arch` matches inside `March`, because Voxt looks for the whole query anywhere, not for whole words only.
- `NO MATCH`: `zzz` appears nowhere, so the field says "Not found".
- `CHINESE BY CHARACTER`: the query `会` matches the first character of `会议记录`; a character is one unit, not three bytes.

### The numbers on the stage

| Value | Meaning |
|---|---|
| march = March | case is folded before comparing, so the capital M does not matter |
| arch ⊂ March | the whole query is searched anywhere, including inside a word |
| 1 character | a Chinese character is one rune, one match unit, whatever its byte length |

### In code

`findFolded` folds each character with `unicode.ToLower` and slides the whole query over the text one rune at a time (`find_marks.go:81-99`). It compares the query as a whole, so a hit inside a longer word still counts, and an empty or all-space query matches nothing (`findFolded` returns nil). Because it works on `[]rune`, offsets are characters: `会` in `会议记录` is at rune 0, not byte 0. The examples drawn here are constructed; the folding, the anywhere match and the rune offsets are the code's.

### Next

Once the matches are known, how does Return move between them?

## Step 3 · Stepping and wrapping

> **In one line:** Return steps forward and Shift+Return back, wrapping around at the ends, and the row with the current match scrolls into view.

### On the stage

- The dashed frame is the visible part of the list. Three rows hold a match each, so the count is "N of 3".
- Return walks the current match down the rows: `1 of 3`, `2 of 3`, `3 of 3`.
- The third row sits below the fold, so the list scrolls up to bring the current match into the visible part.
- One more Return wraps from the last match back to `1 of 3`. Shift+Return goes back, and the first Shift+Return from a fresh search jumps straight to the last match.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 of 3 → 3 of 3 | Return walks the matches in order |
| 3 → 1 | Return on the last match wraps to the first |
| 0 → 3 | the first Shift+Return from a fresh search goes to the last match |

### In code

`advance` takes the Return step pressed since the last frame and moves the current match: `((from-1+step)%n+n)%n + 1`, so it wraps both ways, and a current index above the match count is reset because the list can change under it (`find_marks.go:33-42`). After a step it reports whether the match moved, and the page calls `rowOf` to find the row that holds the current match and scrolls it into view (`find_marks.go:116-123`; `dictionary_page.go:157-159`, `history_page.go:33-40`). The step is reset to 0 after each frame (`advance` clears `f.step`), so holding the field still does not keep moving. The three-row list and its counts are constructed; the wrapping and the row lookup are the code's.

### Next

The same box sits on more than one page. What does each page search?

## Step 4 · One box, every page

> **In one line:** The same search box sits on several pages, each searching its own text; settings marks only names, and Find in the prompt uses the accent colour.

### On the stage

- `Dictionary` searches a term's text, aliases and note, and writes the count beside the field.
- `History` searches each record and shows the line that holds your search.
- `Settings` marks only the names of the settings it shows, not their descriptions or prompts.
- `Prompt` (Find in the prompt, ⌘F on a feature page) counts the matches in the whole rules text and marks them in the accent colour, not the danger red.
- A line notes that Meetings, logs and snippets use the same box.

### The numbers on the stage

| Value | Meaning |
|---|---|
| terms · aliases · notes | the three texts a dictionary term is searched on |
| names only | the settings search marks the setting names, not the descriptions |
| accent colour | Find in the prompt marks matches in the accent colour, not red |

### In code

The same `findFolded`, `findHits`, `rowOf`, `advance` and `markSpans` back every page (`find_marks.go`). The dictionary calls them over term text, aliases and note (`dictionary_page.go:157-159,248-304`); history and meetings over each record, showing the matching line (`history_page.go:33-40`, `meetings_page.go:35-46`); the logs over each line's source and message (`shell_logs.go:36`). The settings search filters by title, description and English keywords and marks the names it shows (`settings_filter.go:32`, `behavior.md` 6.15). Find in the prompt counts over the whole rules text and marks with the accent colour (`feature_prompt_view_state.go:116`, `feature_prompts.go:99`, `behavior.md` 4.x). Which text each page searches is the code's; the four cards drawn here are a constructed layout.
