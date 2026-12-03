## Step 1 · The word recognition heard wrong

> **In one line:** Recognition writes Priya as Preeya, and one dictionary row pairs the wanted term with the alias recognition writes.

### On the stage

- The grey box on the left is **your voice**, saying "call Priya".
- The **speech model** turns sound into words; the orange box keeps what it wrote, `call Preeya.`
- A separate box after it shows the text after the dictionary replaces the alias, `call Priya.`
- Below, you meant `call Priya.`, and the stage says you fix the name by hand every time.
- The blue box at the bottom is one dictionary row: term `Priya`, alias `Preeya`, note "on the design team".

### The three parts

| Part | Meaning | Example |
|---|---|---|
| term | the correct spelling you want | `Priya` |
| alias | what recognition tends to write instead; one term can have several | `Preeya` |
| note | free text you write once, optional | on the design team |

`store.Term` also has `Enabled` and two timestamps. `Enabled` controls whether the row is active, while `UpdatedAt` controls hint order in Step 3 (`Voxt/internal/dict/dict.go`). `Check` refuses an empty term, a newline, or more than `MaxTermChars = 80` runes (`dict.go:70`); `Clean` keeps at most `MaxAliases = 10` aliases (`dict.go:50`).

### Formula

`replace(word)` returns the term when the whole word matches an alias, and keeps the word otherwise. This row has one alias:

$$\text{replace}(\text{Preeya}) = \text{Priya}, \qquad \text{replace}(\text{Priya}) = \text{Priya}$$

| Symbol | Meaning | This row |
|---|---|---|
| $T$ | term, the spelling you want | `Priya` (5 runes) |
| $A$ | alias, what recognition writes | `Preeya` (6 runes) |
| $\text{replace}$ | whole-word, case-insensitive alias swap; the boundary rules are Step 4 | `call Preeya.` → `call Priya.` |
| $\lvert T\rvert \le 80$ | term length limit | `dict.go:70` |
| $\lvert \text{Aliases}\rvert \le 10$ | alias count limit | `dict.go:50` |

Substitution: $T$ is `Priya`, $A$ is `Preeya`. The spoken `call Priya` reaches the model as `call Preeya.`, and `replace` turns it back into `call Priya.`.

### Why the cost comes first

When recognition does not know this person's name, it writes the name wrong and you fix it by hand each time. The dictionary does that work once: fill one row, and every later dictation uses it. Step 2 shows the row's three routes and separate dictionary-wide notes.

### Next

One row has three parts. The next step shows where the term and aliases go, and why the row note stays behind.

## Step 2 · Three row routes and one settings route

> **In one line:** The term goes to the speech model, the alias goes into transcript replacement, and only the term and aliases enter the glossary; the row note stays private, while separate dictionary-wide `settings.Dictionary.Notes` enters the language-model prompt.

### On the stage

- The blue box on the left is the dictionary row: term, alias and row note. The row note is marked private and is not sent.
- The four boxes on the right are the destinations, each with its switches. The fourth comes from separate `settings.Dictionary.Notes`.
- Three thin lines run from the term and aliases to the first three boxes; the row note has no arrow.

### The four destinations and their switches

| Destination | Gets | Switch |
|---|---|---|
| speech model · hints | only enabled terms | dictionary on + speech hints on |
| transcript · replace | aliases become the term | dictionary on |
| language model · glossary | copies only terms + aliases, never row notes | dictionary on + glossary on |
| language model · dictionary notes | separate <code>settings.<wbr>Dictionary.<wbr>Notes</code> | dictionary on, notes not off |

Sources: `run_audio.go:36`, `cleanup.go:69`, `run_transcribe.go:110-120`, `text.go:120-126`.

The source marks a row's `store.Term.Note` as “not sent anywhere” (`internal/store/store.go:215-230`). `glossary()` constructs each `compose.Term` with only `Term` and `Aliases`, so a row note cannot ride along in the glossary either.

The switches live in `settings.Dictionary`: `Enabled`, `ASRHints`, `Glossary`, `NotesOff` (`Voxt/internal/settings/settings.go:285-306`). By default `Enabled`, `ASRHints` and `Glossary` are on (`settings.go:393`).

### Why the split

The four places take different input. The recognizer reads a word list, replacement reads aliases, the glossary copies only terms and aliases, and dictionary-wide notes come from separate settings. The row note belongs to none of these sending routes.

### Next

The next four steps walk this map one destination at a time, each marked "k of 4".

## Step 3 · Terms become speech hints

> **In one line:** Enabled terms are ordered most-recently-changed first and sent to the speech model as hints; aliases stay out.

### On the stage

- The blue box on the left lists two enabled terms: `Priya` and `MOSS-Transcribe`. `MOSS-Transcribe` is the dictionary's other term; the first two steps drew only `Priya`.
- An arrow points to the speech model on the right, which lists the same two words.
- The orange box below, `Preeya ✗`, says the alias is not sent.
- The bottom line says a service with fewer hint slots drops hints from the end, so the newest-changed terms stay at the front.

### How the list is ordered

`dict.Hints` clones the terms and sorts them stably by `UpdatedAt`, newest first (`Voxt/internal/dict/dict.go:95`). It then keeps them in order when they are enabled, non-empty, and not seen before ignoring case (`dict.go:100-103`). So two terms in give two hints out.

$$
\begin{gathered}
\text{hints} = [\text{enabled terms},\\
\text{sorted by } UpdatedAt\\
\text{newest first}]
\end{gathered}
$$

| Symbol | Meaning | Source |
|---|---|---|
| term `Priya` | the spelling the user wants | Step 1 |
| alias `Preeya` | what recognition tends to write | Step 1 |
| `UpdatedAt` | when the term last changed | this step, `dict.go:95` |
| `ASRHints` | whether terms go to the speech model | dictionary settings |

### Why the alias stays out

An alias is exactly what recognition gets wrong. Sending it as a hint tells the recognizer to lean toward that spelling and pins the error in place. The hint list carries correct terms only.

### Boundary

Some recognition services accept a limited number of hints; the `dict.Hints` comment says they cut the list from the end. Truncating the tail keeps the front of the list, so newest-changed terms survive.

### Next

The next step takes the recognized text and swaps the alias back to the term.

### Sources

Public performance evidence (kept with its PR, measurement head, setup and boundary; not part of the pinned code baseline):

- [PR #4589](https://github.com/sgl-project/sglang-omni/pull/4589): reusing ASR Final across realtime refreshes, fanless M4 MacBook Air, Qwen3-ASR 1.7B 8-bit + DFlash, greedy, 93 clips of 2–38 s, one Final per clip, mean. Without a dictionary 535 → 290 ms; with 30 terms 643 → 304 ms; with 463 terms 2769 → 382 ms. The measurement head is not listed and mixes two rounds; a separate 10-clip 31.5–59.5 s sample cannot be merged into these numbers.

## Step 4 · Aliases become the term before cleanup

> **In one line:** After recognition, enabled aliases are replaced by their term before any cleanup, so this path does not need the language model.

### On the stage

- The orange box is the recognized text `call Preeya.`
- An arrow points to the blue box with `call Priya.` after replacement.
- Further right is the **language-model cleanup**: the text it receives is already right.
- Two lower boxes: matching rules on the left; a dashed box on the right says with the model off or failing, the result is still `call Priya.`

### Matching rules

`dict.Replace` looks only at enabled terms (`Voxt/internal/dict/alias.go:25`):

- A Latin alias is checked at each end only when that end of the alias is itself a letter or digit outside Han, Hiragana, Katakana and Hangul (`wordRune`, `alias.go:140-147`, `190-197`). `Preeya` starts and ends with letters, so neither side may touch another letter or digit outside those four scripts; a Han, Hiragana, Katakana or Hangul character next to it does not block the match. An alias that ends in punctuation skips the check on that side, so `Priya!` can match inside `Priya!next`.
- Han, Hiragana, Katakana and Hangul are not word runes, so aliases written in those scripts match anywhere.
- When several patterns match at one place, the **longest** wins (patterns are sorted by size descending, `alias.go:73`).
- A term already written as itself is left alone, so running this twice does not break it (`alias.go:90`).

$$
\begin{gathered}
\text{replace}(\text{Preeya}) = \text{Priya}\\
\text{when the dictionary}\\
\text{and the term are enabled}
\end{gathered}
$$

| Symbol | Meaning | Source |
|---|---|---|
| recognized text | what the speech model wrote | the speech model from Step 3 |
| alias | the spelling being replaced | Step 1 |
| term | the correct spelling it becomes | Step 1 |

### Why this does not depend on the model

This replacement still works when the language model is missing or errors. `spoken()` calls `dict.Replace(raw, r.terms)` at `session/cleanup.go:68`; `session/run.go:301` hands it the recognized text first, and `run.go:312` enters cleanup only after that. The order is what guarantees it.

### Next

Replacement only fixes aliases. If recognition writes a wrong form that is neither the term nor any alias, the next step's glossary reminds the language model.

### Sources

Public performance evidence (kept with its PR and boundary; not part of the pinned code baseline):

- [PR #3795](https://github.com/sgl-project/sglang-omni/pull/3795) (closed; landed through [PR #3826](https://github.com/sgl-project/sglang-omni/pull/3826)): builds an alias index so dictation with a large dictionary no longer waits on alias replacement. A fact without published timing numbers.

## Step 5 · Which message holds the glossary

> **In one line:** A small dictionary puts the glossary in system; a large one puts matched terms at the start of user, before this request's input, only when the rendered glossary is not empty.

### On the stage

- Left panel, at most 30 distinct terms: system holds general rules, `- MOSS-Transcribe` and `- Priya (heard as: Preeya)`, while user holds `call Priya.`. Both terms from Step 3 are here.
- The glossary lists terms in the store's alphabetical order (`term COLLATE NOCASE, id`), so `MOSS-Transcribe` comes before `Priya`. That is a different sort from the speech hints in Step 3, which go newest-changed first; in this example the two routes show the same two terms in opposite order.
- Right panel, more than 30 distinct terms: system holds only generic rules. Each example has a labelled compose box (the input and its candidates) and a separate labelled user message box (the rendered glossary when it is non-empty, plus the request input).
- Example A names a term: its compose box lists `Priya` as a candidate, then its user message box opens with `<glossary>` and contains `call Priya.`.
- Example B uses the input `call Sam.`, which names no term. Its compose box has no candidate, so its user message box is only `call Sam.`, with no `<glossary>` block.
- The glossary example uses `call Priya.` because Step 4 has already replaced `Preeya` with `Priya`; the language model receives the replaced text (`session/run.go:301-312`).
- The bottom line states the selection rule: at most 30 terms puts all of them in; more than 30 keeps only the terms the text mentions by name or alias. The 60-line and 2000-byte caps belong to the formula below.

### Candidates and message placement

`compose.Build` de-duplicates terms, then selects candidates by the distinct-term count (`Voxt/internal/compose/compose.go:366-377`, `585-599`):

| Distinct terms | Candidates | System | User |
|---|---|---|---|
| $n \le 30$ | all distinct terms in store order (`term COLLATE NOCASE, id`) | generic rules + the rendered glossary | the replaced input |
| $n > 30$ | only terms the text names, or whose alias it names | generic rules only | <code>&lt;<wbr>glossary&gt;</code> first when it is non-empty, then the replaced input |

If no term matches from a large dictionary, or no matched term's line fits the caps, the rendered glossary is empty, so user has no `<glossary>` block while system's generic instruction remains (`compose.go:411-416`, `576-582`).

### Formula

$$
C = \begin{cases}
\text{all distinct terms}, & n \le 30\\
\text{term or alias matches}, & n > 30
\end{cases}
$$

$$
\begin{gathered}
G = \text{the longest prefix of } C\\
\text{with } |G| \le 60\\
\text{and } B(G) \le 2000
\end{gathered}
$$

$$B(G) = \sum_{g \in G}\operatorname{bytes}(g) + \max(|G| - 1, 0)$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | number of enabled terms after de-duplication | <code>distinct<wbr>Terms</code>, <code>compose.<wbr>go:<wbr>585-599</code> |
| $C$ | candidate terms in dictionary order; a term enters when the text contains its term or any alias | this step's selection rule |
| $G$ | the consecutive prefix actually sent | <code>compose.<wbr>go:<wbr>576-580</code> |
| $\lvert G\rvert$ | number of complete lines sent | this step |
| $g \in G$ | one complete glossary line in $G$ | <code>- Term<wbr> (heard as:<wbr> alias)</code> |
| $\sum_{g \in G}$ | add the byte count of every line in $G$ | this step |
| $\operatorname{bytes}(g)$ | the line's UTF-8 byte count | Go's <code>len(<wbr>string)</code> |
| $\max(\lvert G\rvert-1, 0)$ | newline separators between lines, or 0 for no lines | <code>strings.<wbr>Join(<wbr>lines,<wbr> "\n")</code> |
| $B(G)$ | line bytes plus newline separators, excluding `<glossary>` tags | <code>compose.<wbr>go:<wbr>576-582</code> |
| 30 / 60 / 2000 | all-candidates threshold / line cap / byte cap | <code>compose.<wbr>go:<wbr>244-250</code> |

The loop breaks at the first line that does not fit. It does not skip that line to seek a shorter later one, and it never truncates a line. Newlines appear only between lines, so $N$ lines have $N-1$ separators.

The “longest prefix” here is just the first N candidate lines, kept in order. 2000 bytes is about one page of plain text; a common Chinese character usually takes 3 bytes, and some take 4, so the same cap holds fewer Chinese characters than ASCII letters.

### A constructed example (not drawn on the stage)

This example is not on the stage; it has three candidate lines of 900 bytes each:

| Candidate | Output bytes if added | Result |
|---|---|---|
| line 1 | $900$ | kept |
| line 2 | $900 + 1 + 900 = 1801$ | kept |
| line 3 | $1801 + 1 + 900 = 2702$ | over 2000, stop |

So $G$ contains only the first two complete lines. If line 61 crosses the line cap instead, output stops after line 60.

### What the cache can promise

For a small dictionary, the glossary lives in system, and system does not vary with this dictation's text. With other settings unchanged, the provider **may** reuse the prompt cache for that unchanged prefix; the tests prove only that the system string is independent of the input (`compose_test.go:574-577`, `595-630`). In plain terms, the model service may already hold that unchanged opening text and skip re-reading it, which could save time and tokens; nothing here promises it.

### Boundary

The glossary only shapes the language model's output; it does not change recognition and does not force the model to comply. With the glossary switch off, `glossary()` returns empty (`run_transcribe.go:110-112`).

### Next

Terms and aliases are covered. The next step covers separate dictionary-wide notes and the full system, history, user sequence.

## Step 6 · Dictionary notes and the complete message order

> **In one line:** Dictionary-wide `settings.Dictionary.Notes` enters system as its own layer; this request's input sits only in user, and each row note stays private.

### On the stage

- The blue box on the left is **dictionary-wide notes**, sourced from `settings.Dictionary.Notes`, such as "Priya is on the design team; heard as Preeya".
- An arrow points to the notes layer in system on the right, which explicitly says this request's input is not in system.
- The orange box below lists the two places the notes **never** go: the speech model and transcript replacement.
- The bottom lines give `system → history → user`, then say notes-off keeps dictionary notes out of the prompt.

### The two kinds of note

A row's `store.Term.Note` is private; the source says “not sent anywhere” (`internal/store/store.go:215-230`). This step concerns separate `settings.Dictionary.Notes`: one Markdown passage shared by the whole dictionary and shown only to the language model.

`PromptDictionary` returns those dictionary notes only when `Dictionary.Enabled && !NotesOff` (`Voxt/internal/session/text.go:120-126`). `addDictionary` trims them and adds the `dictionary` layer after the task instructions and before scene and glossary (`Voxt/internal/compose/dictionary.go:11-17`). Layers are joined with a blank line.

### Formula

$$
\begin{gathered}
\text{system} = [\text{task layers},\\
\text{dictionary notes},\ \text{scene},\\
\text{small-dictionary glossary}\\
\text{(if any)},\ \text{output rules},\\
\text{cleanup example (if any)}]
\end{gathered}
$$

$$\text{messages} = [\text{system},\ \ldots\text{history},\ \text{user}]$$

$$\text{user} = [\text{large-dictionary } \langle glossary\rangle\text{ (if any)}] \oplus [\langle input\rangle\text{call Priya.}\langle /input\rangle]$$

| Symbol | Meaning | Source |
|---|---|---|
| dictionary notes | <code>settings.<wbr>Dictionary.<wbr>Notes</code> shared by the dictionary | <code>session/<wbr>text.<wbr>go:<wbr>120-126</code> |
| scene | the other context layer for this task | placement in <code>compose/<wbr>dictionary.<wbr>go:<wbr>11-17</code> |
| small-dictionary glossary | Step 5's system content with at most 30 terms | Step 5 |
| output rules | the layer that tells the model how to write its answer | <code>compose.<wbr>go:<wbr>379-392</code> |
| cleanup example | Transcribe's example in system; other tasks can omit it | <code>compose.<wbr>go:<wbr>387-392</code> |
| $\oplus$ | join two parts in order | this step |
| messages | the complete sequence sent to the language model | <code>compose.<wbr>go:<wbr>253-258</code> |
| history | messages between system and user; empty in this Transcribe example | <code>compose.<wbr>go:<wbr>253-258</code>, <code>387-392</code> |
| user | the final user message | <code>compose.<wbr>go:<wbr>253-258</code> |
| $\langle input\rangle$ | tags around this request's replaced input | <code>compose/<wbr>before.<wbr>go:<wbr>13-17</code> |
| `call Priya.` | the request input after Step 4's replacement | Steps 4 and 5 |

### Why dictionary notes differ from the glossary

The glossary is structured term-to-alias data selected by rules; dictionary notes are free text, and the model reads whatever you write. Notes can carry what the glossary cannot, such as "Priya may be recognized as Preeya; do not change this team's wording". They are shown only to the language model, so they change neither recognition nor transcript replacement.

### Boundary

Turning notes off only keeps the notes out of the prompt; it does not delete the text you wrote. Empty dictionary notes add no layer, so system matches one with no notes. Other tasks can have history; this Transcribe example has none, and its cleanup example lives in system rather than history (`compose.go:387-392`).

### Next

The four destinations are covered. The next step groups the rows into named profiles and shows which rows they use.

## Step 7 · Named profiles pick which rows apply

> **In one line:** A dictionary holds named profiles; one profile is active, and only its rows feed speech hints, alias replacement and the glossary, while the personal-dictionary Markdown and the speech context stay shared.

### On the stage

- Two cards are named **Default** and **Work**. Default starts active with three rows (`Preeya → Priya`, `MOSS-Transcribe`, and `Kubernetes` switched off); Work holds two rows (`Ascend → Ascend NPU`, `Sam`).
- The blue arrows feed the active profile's enabled rows into the three routes on the right: speech hints, alias replacement and the glossary.
- A switch arrow points at Work; after the switch the same three routes read Work's rows, and Default's rows wait untouched.
- The orange strip at the bottom is shared by both profiles: **dictionary notes**, the personal-dictionary Markdown from Step 6, and **speech context**, which says who is speaking and about what.
- The picker itself is hidden until there is more than one profile (`dictionary_profiles.go:22-25`), so this step starts with two.

### What follows the active profile, and what does not

Voxt's dictionary repository reads and writes the active profile, so the page, sessions, meetings, imports and learning all follow the same choice (`Voxt/dictionary_profiles.go:3-7`). Transcribe, Translate and Rewrite use only the active profile's entries for speech hints, alias replacement and the language-model glossary (`Voxt/docs/dictionary-profiles.md:3`). Imports, exports, selected-text additions and accepted suggestions apply to the active profile too.

The two shared items are not rows, so they stay the same when the active profile switches (`Voxt/docs/dictionary-profiles.md:9`):

- **dictionary notes** are `settings.Dictionary.Notes`, the personal-dictionary Markdown from Step 6: Markdown the user writes once, going only to the language-model system prompt and never to speech recognition (`Voxt/internal/settings/settings.go:296-300`).
- **speech context** is `settings.Dictionary.SpeechContext`, free text about the speech (who speaks, about what) that the speech model gets before the hints, with the dictionary on or off; a service that takes no prompt ignores it (`Voxt/internal/settings/settings.go:291-295`).

| Thing | Follows the active profile? | Source |
|---|---|---|
| terms, aliases, notes, switches | yes | `Voxt/internal/store/store.go:250-262` |
| speech hints, alias replacement, glossary | yes | `Voxt/docs/dictionary-profiles.md:3` |
| imports, exports, selected-text additions, suggestions | yes | `Voxt/docs/dictionary-profiles.md:9` |
| dictionary notes (Step 6’s Markdown, `settings.Dictionary.Notes`) | no, shared | `Voxt/internal/settings/settings.go:296-300` |
| speech context (`settings.Dictionary.SpeechContext`) | no, shared | `Voxt/internal/settings/settings.go:291-295` |

$$\text{active profiles} = 1,\qquad \text{routes fed} = 3,\qquad \text{shared} = 2$$

| Symbol | Meaning | Source |
|---|---|---|
| active profiles | the one profile whose rows are read | `Voxt/docs/dictionary-profiles.md:3` |
| routes fed | speech hints, alias replacement and the glossary | `Voxt/docs/dictionary-profiles.md:3` |
| shared | dictionary notes and speech context | `Voxt/docs/dictionary-profiles.md:9` |

On the stage, Default has $3$ rows with $2$ switched on and Work has $2$; only one profile is active, so each of the $3$ routes reads only the active profile's enabled rows, never both. Default's hints show `Priya, MOSS-Transcribe` (newest change first, Step 3) while its glossary shows `MOSS-Transcribe, Priya` (store order, `term COLLATE NOCASE, id`); the two lists hold the same terms in opposite order because the routes sort differently. Its third row `Kubernetes` is switched off. Work's hints and glossary both show `Ascend NPU, Sam`. The alias route shows only the mappings: `Preeya → Priya` for Default, `Ascend → Ascend NPU` for Work. The $2$ shared items never switch.

### Creating, switching and deleting

A new profile is created **inactive**: `CreateProfile` adds it with the active flag off (`store.go:256`), so creating Work does not switch to it, and the old terms stay active. A switch runs one transaction that clears the old `active` flag and sets the new one (`sqlitestore/dictionary_profiles.go:76-92`); an unknown id returns `ErrNotFound`.

Deleting the active profile picks a remaining one, and the last profile cannot be deleted: `DeleteProfile` refuses with `core.ErrInvalid` when one is left (`sqlitestore/dictionary_profiles.go:52-74`; `store.go:259-262`). Deleting a profile deletes its rows; the dialog says so (`dictionary_profiles.go:92-93`).

### External switch

Other programs switch the profile with `voxtnew://dictionary/profile?name=Work` (`Voxt/docs/dictionary-profiles.md:17-35`). The entry point trims the name and matches the profile's own name or the translated `Default` label (`dictionary_profiles_controller.go:83-105`). An unknown name leaves the active profile unchanged and shows “No dictionary profile named …”. The `open` command only reports whether macOS accepted the URL, not whether Voxt found the profile.

### Boundary

The picker is hidden while only one profile exists. Creating a profile is always inactive. The URL switch changes no page and needs no new permission. Old data migrates into one active profile named Default, keeping each entry's term, aliases, notes, switch and timestamps (`Voxt/docs/dictionary-profiles.md:5`; the migration test is `sqlitestore_test.go:492-530`).

### Next

The profiles are set. The next step imports a whole file of terms and shows how it merges.

## Step 8 · Importing a file merges, it does not overwrite

> **In one line:** With Work active, an import matches each row to the active profile by term, ignoring case. A new term is added, a known term only gains the aliases it lacked, and a note the user already wrote is kept.

### On the stage

- The active profile is **Work**, the one Step 7 ended on; imports read and write the active profile (`Voxt/dictionary_profiles.go:3-7`; `Voxt/docs/dictionary-profiles.md:3`).
- The left card is the file being imported: a known row `Ascend NPU · AscendVC · note: a friend`, a new row `PostgreSQL · postgres`, and a row whose term field is empty (`CSV row: , , , true`).
- The right card is the Work dictionary after the import. `Ascend NPU` gains the alias `AscendVC` next to `Ascend` and keeps its note `the team's accelerator`; `PostgreSQL` is added.
- The empty-term row is skipped, and the bottom strip counts `added 1 · updated 1 · skipped 1`.
- `Sam`, the other Work row, is not in the file and stays unchanged; the panel keeps him and marks him unchanged.
- **import** is the new word here: a file of rows joined into the active profile.
- The existing note `the team's accelerator` and the file's note `a friend` are constructed for this example; the merge rule they show is from `dict.go`.

### What Import and Merge do

`Import` reads CSV or text and runs each row through `Clean` before `Check`; `Clean` collapses whitespace with `oneLine`, so a term containing a newline becomes one line and is not rejected for the newline (`dict.go:38-42`, `170-177`). A row is skipped only when the cleaned term is empty or longer than `MaxTermChars = 80` runes. A blank line in text input is skipped without counting; the skipped row here is a CSV record whose term field is empty. Before that it trims the UTF-8 BOM and refuses a file that is not UTF-8 (`dict.go:166-169`). Text reads one term per line as `Term = alias, alias`, with `#` and `//` comments and a tab fallback; CSV reads `term, aliases, note, enabled`, by a header naming those columns or in that order (`dict.go:178-227`, `230-251`). A file with more than `MaxImportRows = 10000` **valid** rows is an error, not a silent cut; the check counts the rows that passed `Check`, not every input line (`dict.go:170-177`, `189-190`, `223-224`).

`Merge` builds a map from the active profile's existing terms, keyed by the lower-cased, trimmed term string (`dict.go:267-272`). A row whose key is absent is appended as a new term and counted in `added`. A row whose key is present goes through `Clean` with the existing aliases plus the imported ones, so it gains only the aliases it lacked; the note is filled only when the existing note is empty (`dict.go:284-297`). The existing note and switch are never overwritten, and a row that changes nothing is not counted as updated. Import does not delete the other rows: `Merge` starts from `slices.Clone(have)`, so every existing row is in the result, and `mergeImported` calls `repo.Put` only for the changed rows (`dict.go:267-269`; `dictionary_import.go:130-148`).

| File row | Work before | Work after | Count |
|---|---|---|---|
| `Ascend NPU, AscendVC, a friend, true` | `Ascend NPU`, alias `Ascend`, note `the team's accelerator` | adds `AscendVC`; keeps the note | updated |
| `PostgreSQL, postgres, , true` | absent | `PostgreSQL`, alias `postgres` | added |
| `, , , true` | — | dropped by `Check` (empty term) | skipped |

$$\text{added} = 1,\qquad \text{updated} = 1,\qquad \text{skipped} = 1$$

| Symbol | Meaning | Source |
|---|---|---|
| added | rows whose term was absent and got appended | `dict.go:277-282` |
| updated | known rows that gained an alias or a note | `dict.go:284-297` |
| skipped | rows that failed `Check` inside `Import` | `dict.go:170-177` |

### Export

`Export` writes CSV with a UTF-8 BOM and the header `term, aliases, note, enabled`, aliases joined by `; ` (`dict.go:148-155`); CSV keeps all four fields. The text format writes `Term = alias, alias` per line and drops the note, and it writes a disabled term as a `#` comment (`dict.go:134-147`); `Import` treats `#` lines as comments (`dict.go:180-182`), so a text export does not round-trip a note or a disabled row. Export is not animated here; the stage says CSV keeps all four fields while text keeps only the term and its aliases.

### Next

The import is merged. The final step asks what survives when the language model is away.

## Step 9 · What survives without the language model

> **In one line:** Speech hints and alias replacement run outside the language model and survive its failure; the glossary and dictionary notes vanish with it.

### On the stage

- Four rows list speech hints, alias replacement, glossary and dictionary notes, each with where it goes.
- The orange column on the right is the model-off state: the first two are ✓, the last two are ✗.
- The two lower lines say the first two run outside the language model, and the master dictionary switch turns all four off.
- The dashed box at the bottom hands the topic to the next chapter: how long the recording and its history last.

### Why the first two survive

`SpeechHints` calls `dict.Hints` only when a recognition request is sent (`session/run_audio.go:36`); `spoken()` calls `dict.Replace` only right before cleanup (`session/cleanup.go:68`). Neither needs the language model. The glossary is assembled by `glossary()` and dictionary notes are added by `addDictionary`, both only while a cleanup request is built; without the model there is no such request.

| Destination | With model off | Reason |
|---|---|---|
| speech hints | still works | sent to the recognizer, not through the language model |
| alias replacement | still works | runs right after recognition, before cleanup |
| glossary | gone | sent with the language-model prompt |
| dictionary notes | gone | sent with the language-model messages |

### The master switch

With `Dictionary.Enabled` off, `SpeechHints`, `spoken()`, `glossary()` and `PromptDictionary` all return empty, so all four stop together. The other three switches (speech hints, glossary, notes off) each control one destination.

### Next

The dictionary only fixes the words. The recording and its history are still there; the next chapter asks how long they last and how they expire.
