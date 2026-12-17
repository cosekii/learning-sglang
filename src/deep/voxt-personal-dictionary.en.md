## Step 1 · The word recognition heard wrong

> **In one line:** One dictation walks through six stages from audio to final text, and one dictionary row swaps the alias `Preeya` to the term `Priya` at the local swap stage, outside the language model.

### On the stage

- On desktop, six boxes across the top are one dictation, read left to right: **audio** (your voice saying “call Priya”), **speech model** (writes words), **recognized text** (orange, `call Preeya.`), **local swap** (blue, `Preeya → Priya`), **language-model cleanup** (receives `call Priya.`), and **final text** (`call Priya.`). On phones the same six stages stack top to bottom in six rows, each row with the stage name on the left and its text on the right.
- The highlight moves through those stages one stage at a time and the text appears as it goes: recognized text first shows `call Preeya.`, local swap writes `call Priya.`, language-model cleanup gets the corrected sentence, and final text shows `call Priya.`. On desktop a moving red outline frames the current box; on phones the current row gets a thicker blue border.
- **local swap** is marked `outside model`: Voxt runs it on the recognized text before any cleanup. **language-model cleanup** is marked `inside model`: this is the stage where the language model runs.
- The blue box below is one dictionary row: term `Priya`, alias `Preeya`, row note "on the design team". The row note belongs to this row, is private and is not sent anywhere; it is not the dictionary-wide notes of Step 6.
- The stage also says fixing by hand takes `6 deletes + 5 keys = 11 keystrokes`. On desktop, a line under the row adds that the local swap runs before the language-model cleanup, so it works even when the model is off.

### The three parts

| Part | Meaning | Example |
|---|---|---|
| term | the correct spelling you want | `Priya` |
| alias | what recognition tends to write instead; one term can have several | `Preeya` |
| row note | free text on this row, optional and private; never sent | on the design team |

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

### Why the swap is local

The local swap runs in Voxt on the recognized text, before the language-model cleanup (`session/cleanup.go` `spoken()`, called before `transcribe()` in `session/run.go`). The chain marks that stage outside the model and the cleanup stage inside the model; Step 4 shows the matching rules and why the swap still runs with the model off or failing.

### Why the cost comes first

When recognition does not know this person's name, it writes the name wrong and you fix it by hand each time. The dictionary does that work once: fill one row, and every later dictation uses it. Step 2 shows the row's three routes and separate dictionary-wide notes.

### Next

One row has three parts. The next step shows where the term and aliases go, and why the row note stays behind.

## Step 2 · Three row routes and one settings route

> **In one line:** On the same six-stage dictation chain, the term goes to the speech model as hints, the alias goes to local transcript replacement, and only the term and aliases enter the glossary; those two routes run outside the language model, while the glossary and separate dictionary-wide `settings.Dictionary.Notes` ride inside the language-model request. The row note stays private.

### On the stage

- On desktop, the same six-stage chain runs left to right across the top: **audio**, **speech model**, **recognized text**, **local swap**, **language-model cleanup**, **final text**. On phones the same six stages stack top to bottom in six short rows. On both layouts the moving highlight marks which stage the current route reaches: the speech model for hints, the local swap for transcript replacement, and the language-model cleanup for glossary and notes.
- The blue box below the chain is the dictionary row: term `Priya`, alias `Preeya`, row note "on the design team". The row note is private and is not sent anywhere.
- On desktop, four cards below the row sit in two labelled group panels. **OUTSIDE THE LANGUAGE MODEL** holds route 1, speech-model hints, and route 2, transcript local swap before cleanup. **INSIDE THE LANGUAGE MODEL · its request** holds route 3, the glossary of term + aliases, and route 4, dictionary-wide `settings.Dictionary.Notes`. On phones there are no group panels: the subtitle reads `outside the model: 1–2 · inside the model: 3–4`, and the four routes stack below the row as condensed rows, each with its title and one line for its payload and switches. Route 1 only goes outside the language model: the speech model may be a remote ASR service, so its hints can leave the Mac. Only route 2 is a local swap.
- Once highlighted, each desktop card shows the payload it sends (`sent: Priya`, `replace: Preeya → Priya`, `sent: Priya + Preeya`, `sent: notes text`) and its switches; each phone route row puts that payload and its switches on the second line.
- The fourth route comes from separate `settings.Dictionary.Notes`, not from the row's own note.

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

The two left routes run outside the language model: the recognizer reads a word list (the speech model may be a remote ASR service), and local replacement reads aliases before cleanup. The two right routes ride inside the request sent to the language model: the glossary copies only terms and aliases, and dictionary-wide notes come from separate settings. The row note belongs to none of these sending routes. The chain keeps the order visible: hints reach the speech model, the local swap happens before cleanup, and glossary and notes go inside the cleanup request.

### Next

The next four steps walk this map one destination at a time, each marked "k of 4".

## Step 3 · Terms become speech hints

> **In one line:** Hints are words to favour: enabled terms are sent most-recently-changed first, a service with fewer hint spots (slots) drops them from the end, and aliases stay out because sending one would favour the wrong spelling.

### On the stage

- The blue box on the left lists two enabled terms: `Priya` (changed most recently, so it comes first) and `MOSS-Transcribe` (the dictionary's second term; the first two steps drew only `Priya`). Its heading reads `enabled terms · Use this term ✓`; below the count `2 terms → 2 hints` it names the two switches (`Settings: Use the dictionary + Speech hints`) and how a row arrives (`Dictionary page: Add term → Use this term ✓`). The subtitle calls hints words the speech model leans toward. The box and arrow stay the same through all three phases.
- Only the speech-model card on the right changes from phase to phase; the source card, the arrow and the why-hints lines keep the same colour and text.
- Phase 0: the speech model says `waiting for hints`.
- Phase 1: the speech model lists `1 · Priya` and `2 · MOSS-Transcribe`, with `2 hints · newest first · no aliases`.
- Phase 2: the speech model changes to a constructed `service with 1 slot = 1 hint spot (constructed)`: `slot 1: Priya ✓` stays and `MOSS-Transcribe` is `dropped from the end`; the model adds `newest-changed stay at the front`. The stage thus defines a slot as one hint spot.
- The `WHY HINTS HELP` box below reuses the sentence from Step 1. The sound is “call Priya”; without a hint the speech model guesses a similar spelling, `call Preeya.`; with `Priya` in the hint list it leans toward `Priya`, so the right name is more likely. A line defines `favour = more likely to pick, not forced`.
- The green box holds `Preeya ✗`: an alias is not sent, because sending it would tell the speech model to favour the wrong spelling it already writes.
- On phones the same cards stack top to bottom. The source card keeps the heading `enabled terms · Use this term ✓` and shows one terms line `1 · Priya · 2 · MOSS-Transcribe`, then `Settings: Use the dictionary + Speech hints` and `Dictionary page: Add term → Use this term ✓`. The phone card omits the separate `2 terms → 2 hints` count line and the right-side `changed most recently` / `second term` details; the two terms on that line, the speech model's `2 hints · newest first · no aliases`, and the caption carry those facts. The subtitle is shortened to `Hints are words the speech model leans toward.`, the `newest-changed stay at the front` line is dropped there, the why-hints lines use shorter wording, and the green alias warning is shortened to `sending it would favour the wrong spelling`. Both footnotes are present on phones: `Voxt limits: Aliyun 500 terms · Doubao duplex 100 tokens` at the second-to-last line and `dict.Hints · asr.go: words to favour` at the bottom.
- The desktop footnote gives Voxt's own send limits: at most 500 terms to Aliyun and 100 tokens of hot words to Doubao duplex. The Aliyun service itself accepts 500 to 2000 hot words depending on the model; 500 is Voxt's `maxVocabulary` bound (see Boundary).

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
| slot (hint spot) | one hint position a service accepts | this step |

### Why hints help

Recognition picks among similar-sounding spellings, and a rare name can lose to a common spelling; Step 1's dictation came out `call Preeya.`. A hint is a hot word the speech model is told to favour. Voxt's ASR layer defines hints as “words to favour” and folds them into the prompt for speech models without a separate hints slot (`Voxt/internal/asr/asr.go:68-70`). Voxt's Aliyun client puts each hint in the inline hot-word map at the documented weight 4 and sends at most 500 terms (`maxVocabulary = 500`); the Aliyun service itself accepts 500 to 2000 depending on the model (`Voxt/internal/asr/aliyun/inference.go:33-38,120-131`). Voxt's Doubao client allows 100 tokens of hot words on the duplex endpoints (`streamHintTokens = 100`, `Voxt/internal/asr/doubao/payload.go:50-54`). A hint biases the choice; it does not force the spelling, and the public code promises no accuracy number.

### Why the alias stays out

An alias is exactly what recognition gets wrong. Sending it as a hint tells the speech model to lean toward that spelling, which makes the wrong spelling more likely; it does not force it. The hint list carries correct terms only.

### The interface: the dictionary switch, Speech hints and Add term

The stage's `Use the dictionary`, `Speech hints`, and `Add term` names are the pinned app's own labels:

- **Two switches gate hints.** The Dictionary page's settings dialog holds `Use the dictionary` (`Voxt/dictionary_settings.go:20-25`) and `Speech hints`, with the help text “Terms go to the speech model as words to expect.” (`:27-32`); the same items also sit in the page's ⋯ menu (`Voxt/dictionary_page.go:96-108`). While `Use the dictionary` is off, `Speech hints` is disabled (`Disabled(off)`, `dictionary_settings.go:29`), and `SpeechHints` returns `nil` unless both `Dictionary.Enabled` and `Dictionary.ASRHints` are true (`Voxt/internal/session/run_audio.go:36-40`). So a hint needs the master switch, the hints switch and the row's own switch all on.
- **A row is added with `Add term`.** The header's `Add term` button (`Voxt/dictionary_page.go:137-139`) opens a dialog titled `Add term` (`:310-355`) with `Term` (help “As it should be written: Voxt, Kubernetes, 豆包.”), `Heard as` (wrong spellings, comma-separated, stored as aliases), `Note` (“Only for you, never sent.”), and the checkbox `Use this term`, which is the row's `Enabled`; Save writes the row. `dict.Hints` keeps only rows whose `Enabled` is true (`dict.go:100-103`), so a row saved with `Use this term` unticked never becomes a hint.

The interface details above come from the pinned public source `sglang-omni@3a31bd72`, not from running the Voxt app; no real click-through or screenshot of the Dictionary page was made.

### Boundary

The 1-slot service is a constructed example so the cut from the end is visible with the same two terms. Real services take far more hints, though the numbers are Voxt's own send limits: Voxt sends at most 500 terms to Aliyun in its inline hot-word map (`maxVocabulary = 500`; the Aliyun service itself accepts 500 to 2000 depending on the model, `Voxt/internal/asr/aliyun/inference.go:33-38`), and at most 100 tokens of hot words to Doubao duplex (`streamHintTokens = 100`, `Voxt/internal/asr/doubao/payload.go:51-56`). Both Voxt limits are far above the two terms on stage. The `dict.Hints` comment says a service that takes fewer cuts the list from the end. Truncating the tail keeps the front of the list, so newest-changed terms survive. The switch and Add term evidence is source-level at the pinned revision; the real app was not run.

### Next

The next step takes the recognized text and swaps the alias back to the term.

### Sources

Public performance evidence (kept with its PR, measurement head, setup and boundary; not part of the pinned code baseline):

- [PR #4589](https://github.com/sgl-project/sglang-omni/pull/4589): reusing ASR Final across realtime refreshes, fanless M4 MacBook Air, Qwen3-ASR 1.7B 8-bit + DFlash, greedy, 93 clips of 2–38 s, one Final per clip, mean. Without a dictionary 535 → 290 ms; with 30 terms 643 → 304 ms; with 463 terms 2769 → 382 ms. The measurement head is not listed and mixes two rounds; a separate 10-clip 31.5–59.5 s sample cannot be merged into these numbers.

## Step 4 · Aliases become the term before cleanup

> **In one line:** The recognized sentence `call Preeya.` goes into the local swap outside the language model and comes out as `call Priya.` before any cleanup, so in this one-sentence example the swap still runs when the model is off or fails.

### On the stage

- The top row is the swap on one sentence, left to right: **recognized original** (`call Preeya.`, from the speech model), **local swap · outside the model**, **after the swap** (`call Priya.`), and **language-model cleanup** (receives `call Priya.`).
- The highlight moves across one box at a time while only that box's content appears: first the recognized original; then `Preeya → Priya` in the local swap box; then the result `call Priya.` with `only Preeya changed`; then cleanup receives `call Priya.`. On desktop a moving red outline frames the current box; on phones the four rows stack top to bottom and the active row gets a thicker blue border.
- The lower-left box lists the matching rules. The lower-right box, headed `MODEL OFF OR FAILING · THIS SENTENCE`, is the model-off branch for this one-sentence example: before its phase it asks what the final text is when cleanup is skipped or errors; in its phase it answers `final text: call Priya.`, `not the raw call Preeya.`, `the swap already ran before cleanup`, `this one sentence: the swapped text stays whole`, with the code order `run.go:301 spoken(raw) → :312 transcribe(text)` and `cleanup.go:88 result := text`.
- On phones the top sentence, local swap, result and cleanup stack as four rows; the matching rules and the model-off panel follow below, and the footnote keeps `dict.Replace` and the order `spoken()` before `transcribe()`.

### The corresponding example: one sentence in, one sentence out

| Recognized original | Local swap | After the swap | Cleanup receives (model on) | Final text (this one sentence: model off or failing) |
|---|---|---|---|---|
| `call Preeya.` | `Preeya → Priya` | `call Priya.` | `call Priya.` | `call Priya.` |

Only the alias word changes; `call ` and the final `.` stay. A sentence that already says `call Priya.` has nothing to swap and stays `call Priya.` (`alias.go:90`). The recognized original is not overwritten: the snapshot's `Raw` and the history keep the recognized text (`session/cleanup.go:64-67`).

### Formula

$$
\begin{gathered}
\text{replace}(\text{Preeya}) = \text{Priya}, \qquad \text{replace}(\text{Priya}) = \text{Priya}\\
\text{final text (this one sentence)} = \begin{cases}
\text{cleanup}(\text{replace}(\text{raw})), & \text{model on and cleanup succeeds}\\
\text{replace}(\text{raw}), & \text{model off, skipped, or failing}
\end{cases}\\
\text{long dictation split into parts: } \text{cleaned parts keep } \text{cleanup}(\text{replace}(\text{part})),\\
\text{a failed part keeps } \text{replace}(\text{part})
\end{gathered}
$$

| Symbol | Meaning | Source |
|---|---|---|
| recognized raw | what the speech model wrote | the speech model from Step 3 |
| alias | the spelling being replaced | Step 1 |
| term | the correct spelling it becomes | Step 1 |
| `replace` | whole-word, case-insensitive alias swap | this step's matching rules |
| final text | the text Voxt uses for the result | `cleanup.go:224` |

Substitution: $\text{raw}$ is `call Preeya.`, the alias is `Preeya`, the term is `Priya`. Then $\text{replace}(\text{raw}) = \text{call Priya.}$. With cleanup off, skipped or failing, in this one-sentence example the final text is still `call Priya.`. For a dictation split into several parts, `cleanParts` keeps the cleaned answers of parts that succeeded and uses `p.Text` (that part after the swap) for a part that failed (`cleanup.go:399-431`), so a model failure can return partially cleaned text, not always the whole `replace(raw)`.

### Matching rules

`dict.Replace` looks only at enabled terms (`Voxt/internal/dict/alias.go:25`):

- A Latin alias is checked at each end only when that end of the alias is itself a letter or digit outside Han, Hiragana, Katakana and Hangul (`wordRune`, `alias.go:140-147`, `190-197`). `Preeya` starts and ends with letters, so neither side may touch another letter or digit outside those four scripts; a Han, Hiragana, Katakana or Hangul character next to it does not block the match. An alias that ends in punctuation skips the check on that side, so `Priya!` can match inside `Priya!next`.
- Han, Hiragana, Katakana and Hangul are not word runes, so aliases written in those scripts match anywhere.
- When several patterns match at one place, the **longest** wins (patterns are sorted by size descending, `alias.go:73`).
- A term already written as itself is left alone, so running this twice does not break it (`alias.go:90`).

### Why this does not depend on the model

Three facts in order show the swap runs before cleanup and survives its absence:

1. `session/run.go:301` sets `text := r.spoken(raw)`, and `run.go:312` passes that `text` to `r.transcribe(text)`. `spoken()` returns `raw` unchanged when the dictionary is off; otherwise it returns `dict.Replace(raw, r.terms)` (`session/cleanup.go:68-77`). Its comment says the swap happens "before the clean-up, so it holds without a language model too" (`cleanup.go:64-67`).
2. `transcribe(text)` starts with `result := text` (`cleanup.go:88`). Cleanup is requested only when the cleanup feature is on and a model is ready (`cleanupRequested := cleanupEnabled && r.svc.LLM != nil`, `cleanup.go:90-91`). With cleanup off or no model ready, that block is skipped and `r.finish(Done, problem, r.expandSnippets(text, result), ...)` delivers the swapped `text` (`cleanup.go:224`).
3. When cleanup is skipped or runs over its soft deadline, `result = text` (`cleanup.go:206-210`). When the model fails, `result = output.text` (`:204`); `output.err != nil` is handled at `:214-216` and keeps that result while logging the warning "the text goes on as recognised". For this one-part sentence, a failed request gives back the input `text`: `cleanTranscribe` starts with `cleanupOutput{text: text}` (`:236-237`) and returns that input when the request cannot be built or the model is unavailable (`:339`, `:384`); `cleanParts` also appends `p.Text` for the failed part (`:414-422`) and `JoinParts` returns the single part (`:431`), so the final text is still the already-swapped `call Priya.`, not the raw `call Preeya.`. For a long dictation split into parts, successful parts keep their cleaned answers (`answers` is not reset) and only failed parts fall back to `p.Text` (`:414-422`, `:431`), so a model failure there can deliver partially cleaned text, not always the whole swapped input. What holds in every case is the order: the swap ran before cleanup.

Note on the log wording: inside `transcribe(text)` the parameter `text` is already the swapped text; "as recognised" there means the input `transcribe` received, not the raw recognition output.

### Next

Replacement only fixes aliases. If recognition writes a wrong form that is neither the term nor any alias, the next step's glossary reminds the language model.

### Sources

Public performance evidence (kept with its PR and boundary; not part of the pinned code baseline):

- [PR #3795](https://github.com/sgl-project/sglang-omni/pull/3795) (closed; landed through [PR #3826](https://github.com/sgl-project/sglang-omni/pull/3826)): builds an alias index so dictation with a large dictionary no longer waits on alias replacement. A fact without published timing numbers.

## Step 5 · Which message holds the glossary

> **In one line:** A small dictionary puts the whole glossary in system; a large one puts only the matched terms at the start of user, in store order, within 60 lines and 2,000 bytes, and cleanup reads those lines to write each term exactly as listed.

### On the stage

- On desktop, the left top panel holds at most 30 distinct enabled terms. Its system box (`system · fixed rules, same every dictation`) lists `- MOSS-Transcribe` and `- Priya (heard as: Preeya)` and says cleanup reads it to write these terms exactly, even when the recognizer heard them differently. Its user box (`user · this dictation’s text`) holds `call Priya.`.
- The glossary lists terms in the store’s order (`term COLLATE NOCASE, id`), so `MOSS-Transcribe` comes before `Priya`. That is a different sort from the speech hints in Step 3, which go newest-changed first; in this example the two routes show the same two terms in opposite order.
- On desktop, the right panel holds more than 30 distinct terms. Its system box holds only the generic rule: write the `<glossary>` terms exactly and never output the block. Each example has a labelled compose box (the input and its candidates) and a separate labelled user message box (the rendered glossary when it is non-empty, then the request input).
- Example A names `Priya`: its compose box lists `Priya` as a candidate, then its user message box opens with `<glossary>`, `- Priya (heard as: Preeya)`, `</glossary>`, then `call Priya.`. Example B uses the input `call Sam.`, which names no term: its compose box has no candidate, so its user message box is only `call Sam.`, with no `<glossary>` block.
- The lower-left worked panel substitutes the 30-term boundary: with `n = 30` distinct enabled terms, all 30 become candidates; with `n = 31`, only named terms do. It also gives an order example: if the text names `Priya` and then `MOSS-Transcribe`, the glossary still lists `MOSS-Transcribe` then `Priya`, because candidates keep store order, not mention order.
- On phones the same facts stack in compact lines: the small-dictionary system box with `call Priya.` as the user text, the large-dictionary box with the boundary and examples A and B, and two cap lines.
- The glossary example uses `call Priya.` because Step 4 has already replaced `Preeya` with `Priya`; the language model receives the replaced text (`session/run.go:301-312`).
- The bottom lines give the caps (60 lines, 2,000 UTF-8 bytes, counted as line bytes plus newline separators) and the constructed 3×900-byte example: 900 kept, 1,801 kept, then 2,702 > 2,000 stops and later lines are not taken. They also state that the glossary shapes cleanup only and is never sent to the speech model or local swap.

### System and user roles, and what cleanup does with the glossary

`system` is the fixed instruction layer. It carries Voxt’s role, input policy, cleanup rules, task, dictionary notes, scene, the glossary layer (or the generic `<glossary>` rule), the output contract and the Transcribe example. For the small dictionary the rendered glossary is one more system layer. For the large dictionary system carries only the generic rule, and the user message opens with a `<glossary>` block when matched terms exist.

`user` holds this dictation’s text: after Step 4’s alias replacement, the request input is `call Priya.`, placed inside the user message, followed by no history in this example. The final message order is system, then history, then user (`compose.go:253-258`). Voxt keeps dictated text out of system so speech cannot pose as rules, and so the system prompt stays unchanged across dictations for the provider’s prompt cache (`compose.go:20-25`). For the same reason the glossary that depends on the text goes in user when the dictionary is large.

Cleanup reads the glossary to spell terms. The system template for a small dictionary says: “Glossary: write these terms exactly as below, also when the recognizer heard them differently.” (`templates/en/glossary.txt`; Chinese template at `templates/zh-Hans/glossary.txt`). For a large dictionary the system template says the user message may open with a `<glossary>` block of the terms the text mentions; write those terms exactly as listed, even when the recognizer heard them differently, and never output the block (`templates/en/glossary-user.txt`). The `heard as:` aliases name the misspellings that map to that term. In this Transcribe request the glossary is read from enabled rows only when `Dictionary.Enabled && Dictionary.Glossary` (`run_transcribe.go:110-120`); it never goes to the speech model or `dict.Replace`. It shapes the cleanup output only: it does not change recognition, does not force the model to comply, and when cleanup or the model is off no cleanup request is built, so the glossary is not sent at all.

### Candidates and message placement

`compose.Build` de-duplicates terms, then selects candidates by the distinct-term count (`Voxt/internal/compose/compose.go:366-377`, `585-599`):

| Distinct enabled terms | Candidates | System | User |
|---|---|---|---|
| $n \le 30$ | all distinct terms in store order (`term COLLATE NOCASE, id`) | generic rules + the rendered glossary | the replaced input |
| $n > 30$ | only terms the text names, or whose alias it names | generic rules only | <code>&lt;<wbr>glossary&gt;</code> first when it is non-empty, then the replaced input |

If no term matches from a large dictionary, or no matched term’s line fits the caps, the rendered glossary is empty, so user has no `<glossary>` block while system’s generic instruction remains (`compose.go:411-416`, `576-582`).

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
| $n$ | number of enabled terms after trimming, dropping empty terms and case-insensitive de-duplication | <code>distinct<wbr>Terms</code>, <code>compose.<wbr>go:<wbr>585-599</code> |
| $C$ | candidate terms in store order; when $n > 30$, a term enters when normalized text contains its term or any alias | this step’s selection rule |
| $G$ | the consecutive prefix actually sent | <code>compose.<wbr>go:<wbr>576-580</code> |
| $\lvert G\rvert$ | number of complete lines sent | this step |
| $g \in G$ | one complete glossary line in $G$ | <code>- Term<wbr> (heard as:<wbr> alias)</code> |
| $\sum_{g \in G}$ | add the byte count of every line in $G$ | this step |
| $\operatorname{bytes}(g)$ | the line’s UTF-8 byte count, including `- `, the alias list and parentheses | Go’s <code>len(<wbr>string)</code> |
| $\max(\lvert G\rvert-1, 0)$ | newline separators between lines, or 0 for no lines | <code>strings.<wbr>Join(<wbr>lines,<wbr> "\n")</code> |
| $B(G)$ | line bytes plus newline separators, excluding `<glossary>` tags | <code>compose.<wbr>go:<wbr>576-582</code> |
| 30 / 60 / 2000 | all-candidates threshold / line cap / byte cap | <code>compose.<wbr>go:<wbr>244-250</code> |

The loop breaks at the first line that does not fit. It does not skip that line to seek a shorter later one, and it never truncates a line. Newlines appear only between lines, so $N$ lines have $N-1$ separators. The code accumulates `size += len(line) + 1` after each kept line and checks `size+len(line) > 2000` before the next, which is the same quantity $B(G)$ including the separator before the candidate line.

The “longest prefix” here is just the first N candidate lines, kept in order. 2000 bytes is about one page of plain text; a common Chinese character usually takes 3 bytes, and some take 4, so the same cap holds fewer Chinese characters than ASCII letters.

### The 30-term boundary and order, worked

This constructed table substitutes the threshold and the two orders. The dictionary holds terms alphabetically in the store; the example large dictionary includes `Priya` and `MOSS-Transcribe`.

| Distinct enabled terms $n$ | Replaced text | Candidates $C$ | What changes |
|---|---|---|---|
| 30 | `call Priya.` | all 30 terms, store order (`MOSS-Transcribe` before `Priya`) | text does not filter the list |
| 31 | `call Priya about MOSS-Transcribe.` | `MOSS-Transcribe`, `Priya` | only the two named terms; still store order even though `Priya` is mentioned first |
| 31 | `call Sam.` | none | no `<glossary>` block in user; generic rule stays in system |

The comparison uses `Glossary`’s normalization: remove spaces, hyphens and underscores, then lowercase; a term matches when normalized `Instruction + "\n" + Text + "\n" + Typed` contains its normalized term or any alias (`compose.go:366`, `523-543`). For a Transcribe request `Text` is the replaced dictation, so the replacement rules from Step 4 already ran. The candidate slice keeps the order returned by the store (`ORDER BY term COLLATE NOCASE, id`, `sqlitestore/dictionary.go:95`); the loop over `all` filters matches in that order, so mention order never reorders lines. After selection, both cases still pass through the 60-line and 2,000-byte cap: a small dictionary with very long lines can stop before it writes all 30.

### The 900-byte example on the stage

The stage’s bottom line uses this constructed example, with three candidate lines of 900 bytes each:

| Candidate | Output bytes if added | Result |
|---|---|---|
| line 1 | $900$ | kept |
| line 2 | $900 + 1 + 900 = 1801$ | kept |
| line 3 | $1801 + 1 + 900 = 2702$ | over 2000, stop |

So $G$ contains only the first two complete lines. If line 61 crosses the line cap instead, output stops after line 60.

### What the cache can promise

For a small dictionary, the glossary lives in system, and system does not vary with this dictation’s text. With other settings unchanged, the provider **may** reuse the prompt cache for that unchanged prefix; the tests prove only that the system string is independent of the input (`compose_test.go:574-577`, `595-630`). In plain terms, the model service may already hold that unchanged opening text and skip re-reading it, which could save time and tokens; nothing here promises it.

### Boundary

The glossary only shapes the language model’s output; it does not change recognition and does not force the model to comply. With the glossary switch off, `glossary()` returns empty (`run_transcribe.go:110-112`); with cleanup off or the model unavailable, no cleanup request is built and no glossary is sent.

### Next

Terms and aliases are covered. The next step covers separate dictionary-wide notes and the full system, history, user sequence.

## Step 6 · Dictionary notes and the complete message order

> **In one line:** Dictionary-wide `settings.Dictionary.Notes` enters system as its own layer; this request's input sits only in user, and each row note stays private.

### On the stage

- The blue box on the left is **dictionary-wide notes**, sourced from `settings.Dictionary.Notes`, such as "Write MOSS-Transcribe in full; never shorten it to MT." It is a shared Markdown field, not the row note "on the design team".
- An arrow points to the notes layer in system on the right, which explicitly says this request's input is not in system.
- The orange box below lists the two places the notes **never** go: the speech model and transcript replacement.
- The bottom lines give `system → history → user`, then say notes-off keeps dictionary notes out of the prompt. The last line names a row note `store.Term.Note`: it stays on its row, private, never sent.

### The two kinds of note

A row's `store.Term.Note` is private; the source says “not sent anywhere” (`internal/store/store.go:215-230`). This step concerns separate `settings.Dictionary.Notes`: one Markdown passage shared by the whole dictionary and shown only to the language model.

| | row note | dictionary-wide notes |
|---|---|---|
| Stored as | `store.Term.Note`, a field on one row | `settings.Dictionary.Notes`, one Markdown passage for the whole dictionary |
| Follows the active profile? | yes, it moves with its row | no, shared by every profile (`Voxt/docs/dictionary-profiles.md:9`) |
| Edited where | the row dialog's `Note on the term` field (`Voxt/dictionary_page.go:334`) | the Personal dictionary Markdown view, with its own `Add to the language model prompt` switch (`Voxt/dictionary_notes.go:36-42`) |
| Saved by | adding or editing that row; autosave of the Markdown field (`Voxt/dictionary_notes_controller.go:9-35`) | the Markdown field's autosave only; import and export do not read it |
| Sent where | nowhere; never sent | language-model system prompt only, when `Dictionary.Enabled && !NotesOff` (`session/text.go:120-126`) |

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

- **dictionary notes** are `settings.Dictionary.Notes`, the personal-dictionary Markdown from Step 6: Markdown the user writes once, going only to the language-model system prompt and never to speech recognition (`Voxt/internal/settings/settings.go:296-300`). A row note is not shared: it is part of a row and moves with that row when the active profile switches.
- **speech context** is `settings.Dictionary.SpeechContext`, free text about the speech (who speaks, about what) that the speech model gets before the hints, with the dictionary on or off; a service that takes no prompt ignores it (`Voxt/internal/settings/settings.go:291-295`).

| Thing | Follows the active profile? | Source |
|---|---|---|
| terms, aliases, row notes (`store.Term.Note`), switches | yes; a row note moves with its row | `Voxt/internal/store/store.go:250-262` |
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

The picker is hidden while only one profile exists. Creating a profile is always inactive. The URL switch changes no page and needs no new permission. Old data migrates into one active profile named Default, keeping each entry's term, aliases, row notes, switch and timestamps (`Voxt/docs/dictionary-profiles.md:5`; the migration test is `sqlitestore_test.go:492-530`).

### Next

The profiles are set. The next step imports a whole file of terms and shows how it merges.

## Step 8 · Importing a file merges, it does not overwrite

> **In one line:** With Work active, an import matches each row to the active profile by term, ignoring case. A new term is added, a known term only gains the aliases it lacked, and a row note the user already wrote is kept; dictionary-wide notes are not part of the file.

### On the stage

- The active profile is **Work**, the one Step 7 ended on; imports read and write the active profile (`Voxt/dictionary_profiles.go:3-7`; `Voxt/docs/dictionary-profiles.md:3`).
- The left card is the file being imported: a known row `Ascend NPU · AscendVC · row note: a friend`, a new row `PostgreSQL · postgres`, and a row whose term field is empty (`CSV row: , , , true`).
- The right card is the Work dictionary after the import. `Ascend NPU` gains the alias `AscendVC` next to `Ascend` and keeps its row note `the team's accelerator`; `PostgreSQL` is added.
- The empty-term row is skipped, and the bottom strip counts `added 1 · updated 1 · skipped 1`.
- `Sam`, the other Work row, is not in the file and stays unchanged; the panel keeps him and marks him unchanged.
- **import** is the new word here: a file of rows joined into the active profile.
- The existing row note `the team's accelerator` and the file's row note `a friend` are constructed for this example; the merge rule they show is from `dict.go`. A separate line states that dictionary notes are a different setting and are not in the file.

### What Import and Merge do

`Import` reads CSV or text and runs each row through `Clean` before `Check`; `Clean` collapses whitespace with `oneLine`, so a term containing a newline becomes one line and is not rejected for the newline (`dict.go:38-42`, `170-177`). A row is skipped only when the cleaned term is empty or longer than `MaxTermChars = 80` runes. A blank line in text input is skipped without counting; the skipped row here is a CSV record whose term field is empty. Before that it trims the UTF-8 BOM and refuses a file that is not UTF-8 (`dict.go:166-169`). Text reads one term per line as `Term = alias, alias`, with `#` and `//` comments and a tab fallback; CSV reads `term, aliases, note, enabled`, by a header naming those columns or in that order (`dict.go:178-227`, `230-251`). A file with more than `MaxImportRows = 10000` **valid** rows is an error, not a silent cut; the check counts the rows that passed `Check`, not every input line (`dict.go:170-177`, `189-190`, `223-224`).

`Merge` builds a map from the active profile's existing terms, keyed by the lower-cased, trimmed term string (`dict.go:267-272`). A row whose key is absent is appended as a new term and counted in `added`. A row whose key is present goes through `Clean` with the existing aliases plus the imported ones, so it gains only the aliases it lacked; the row note is filled only when the existing row note is empty (`dict.go:284-297`). The existing row note and switch are never overwritten, and a row that changes nothing is not counted as updated. Import does not delete the other rows: `Merge` starts from `slices.Clone(have)`, so every existing row is in the result, and `mergeImported` calls `repo.Put` only for the changed rows (`dict.go:267-269`; `dictionary_import.go:130-148`).

| File row | Work before | Work after | Count |
|---|---|---|---|
| `Ascend NPU, AscendVC, a friend, true` | `Ascend NPU`, alias `Ascend`, row note `the team's accelerator` | adds `AscendVC`; keeps the row note | updated |
| `PostgreSQL, postgres, , true` | absent | `PostgreSQL`, alias `postgres` | added |
| `, , , true` | — | dropped by `Check` (empty term) | skipped |

$$\text{added} = 1,\qquad \text{updated} = 1,\qquad \text{skipped} = 1$$

| Symbol | Meaning | Source |
|---|---|---|
| added | rows whose term was absent and got appended | `dict.go:277-282` |
| updated | known rows that gained an alias or a row note | `dict.go:284-297` |
| skipped | rows that failed `Check` inside `Import` | `dict.go:170-177` |

### Export

`Export` writes CSV with a UTF-8 BOM and the header `term, aliases, note, enabled`, aliases joined by `; ` (`dict.go:148-155`); CSV keeps all four fields. The text format writes `Term = alias, alias` per line and drops the row note, and it writes a disabled term as a `#` comment (`dict.go:134-147`); `Import` treats `#` lines as comments (`dict.go:180-182`), so a text export does not round-trip a row note or a disabled row. Export is not animated here; the stage says CSV keeps all four fields while text keeps only the term and its aliases.

### Row notes, not dictionary notes

The CSV `note` column, the existing note that `Merge` keeps, and the text format that drops it all mean `store.Term.Note`, the row note. The same field is edited in the row dialog under `Note on the term` (`Voxt/dictionary_page.go:334`) and saved with the row in the active profile. It is not `settings.Dictionary.Notes`, the dictionary-wide Markdown from Step 6: no import or export reads or writes that field.

### Next

The import is merged. The next step shows how one word you fix by hand turns into a suggestion.

## Step 9 · A word you fix by hand becomes a suggestion

> **In one line:** After a Transcribe result is pasted into another app's text field, Voxt can watch that field for up to 30 seconds and turn one whole term you fix into a suggestion; the field text is not saved or sent, the suggestion itself is saved in `dict:suggestions`, and no dictionary row is written until Add or Save succeeds.

### On the stage

- Top left is the other app's text field for this constructed example: before your fix it reads `call Preeya.`, after your fix `call Priya.` (the alias and the term from Step 1).
- The watcher box names its target: it watches that other app's field, not Voxt's window. It reads for up to 30 seconds, the first read 0.9 seconds after the paste, then one read every second, 300 UTF-16 units on each side of the insertion (the helper's fixed code units for reading a field); the field text it reads is not saved or sent (`internal/learn/watch.go:15,21,24,28,31-35,37-40,178-186`; `dictionary_page.go:135`).
- The local-rules box says no model is called and marks the two arithmetic examples as constructed. The rule is `edits ÷ whole pasted text ≤ 80%`. The accepted example is the field fix above, `call Preeya.` → `call Priya.`: 12 pasted characters, 2 edits, `2 ÷ 12 ≈ 16.7% ≤ 80% ✓ kept`. The separate rejected example is `Priya` → `Kubernetes`: 5 pasted characters, 9 edits, `9 ÷ 5 = 180% > 80% ✗ dropped`. The changed piece must be one whole term of up to four words, and number-only changes are skipped.
- At phase 3 the suggestion card shows what `Book.Propose` already saved: `saved suggestion · dict:suggestions` (the saved-suggestions store), term `Priya`, `heard as: Preeya`, `from your correction`, with Add, Edit… and Ignore; the line under it says `no dictionary row until Add or Save`.
- The bottom area then shows two **alternatives**, not two steps: the heading says `pick one branch · each has its own suggestion copy`. Each branch starts from its own copy of the saved suggestion and reaches its own terminal state. **ADD branch**: its own suggestion copy `Priya` is removed, and clicking Add writes a new dictionary row with term `Priya`, enabled ✓, aliases — and row note —, with no dialog. **EDIT… branch**: its own suggestion copy `Priya` is removed, and clicking Edit… opens the term dialog with `Priya`, enabled ✓, aliases — and note —; the constructed change sets alias `Preeya` and row note `on the design team`, then Save writes the row `Priya · alias Preeya · note on the design team · ✓`. `heard as: Preeya` is shown and never filled into aliases by itself. Neither branch touches dictionary-wide `settings.Dictionary.Notes`.
- **suggestion** is the new word here: a word Voxt offers and saves in `dict:suggestions`, not a dictionary row.

### Where the word comes from

`suggestionFromEdit` judges the edit and applies the term rules (`internal/learn/propose.go:45-61`). `editRatio` is the Levenshtein distance between the field before and after the fix, divided by the number of characters in the whole pasted result, not in the changed word (`propose.go:147-155`); the change is kept only when that ratio is at most `maxEditRatio = 0.8`, 80% (`propose.go:15,124-128`). In the constructed accepted example, pasting `call Preeya.` (12 characters) and fixing it to `call Priya.` costs 2 edits (change one `e` to `i` and delete the other `e`), so 2 ÷ 12 ≈ 16.7%, at most 80%, kept. In the constructed rejected example, pasting `Priya` (5 characters) and rewriting it to `Kubernetes` costs 9 edits, so 9 ÷ 5 = 1.8 = 180%, over 80%, and the change is dropped as a rewrite. Both texts are lower-cased and trimmed before counting. If either the baseline or the final text is longer than `maxExactLength = 2000`, `editRatio` returns 1, which is over the limit, so the change is dropped. The changed piece must look like a term: 2–48 characters on one line and at most four words, or one Han word of at most eight characters; number-only changes are dropped (`propose.go:15-19,45-61,273-289`). One edit yields at most one suggestion, with the term as the user wrote it and `Heard` the words recognition wrote instead (`propose.go:61`). Both the accepted and rejected inputs above are constructed examples, not measurements.

| Symbol | Meaning | Source |
|---|---|---|
| edits | Levenshtein changes from the field before the fix to after | `propose.go:149-155` |
| pasted characters | characters in the whole pasted result, lower-cased and trimmed | `propose.go:149-155` |

Not expanded in this deep dive: how a multi-line field is cut to the line the insertion is in (`propose_scope.go`), and the watch's retry and idle end conditions (`watch.go:21-27,159-176`).

### In code

`learnFromSession` starts a watch only for a Transcribe result that landed at a known point with no automatic key press, and only when both `Dictionary.Enabled` and `Dictionary.Learn` are on (`learn_link.go:42-54`). The default of `Learn` changed. At this chapter's pinned `3a31bd72` (settings Version 6) it was off by default (`internal/settings/settings.go:303-306`). The current `origin/main@2748ec0b` (Version 7) turns it on for a fresh install (`Defaults` sets `Learn: true`, `settings.go:398`) and `Migrate` keeps the saved value for a pre-version-7 document (`settings.go:435-445`). So a fresh install now watches corrections by default; an upgraded document keeps whatever switch it had. `Learner.Learn` reads the field and `suggestionFromEdit` decides (`internal/learn/watch.go:134`); the field text read stays in memory and is not saved or sent (`watch.go:37-40`; `dictionary_page.go:135`). When an edit is kept, `Book.Propose` puts the suggestion in the book document and calls `b.save`, which writes it under `dict:suggestions` (the saved-suggestions store) before any button is clicked (`book.go:19,81-87,117-151`). A suggestion holds only `Term`, `Heard` and `Source` (`learn.go:25-29`), not the field text or the app. The watched target is that other app's field: an `Insertion` is a Transcribe result pasted into another app's field (`watch.go:31-35`), and `follow` reads it through the helper's textio read for that app's process ID, taking a range that starts 300 UTF-16 units before the insertion and extends past the pasted text plus 300 units after (`watch.go:178-186`); a watch skips an unknown position, keys pressed after the insertion, or empty text (`watch.go:159-169`). `Book.Propose` drops a term already in the dictionary as a term or an alias, drops one dismissed in 90 days, merges a repeat's `Heard`, and keeps at most 200 (`internal/learn/book.go:19-22,113-151`).

No dictionary row is written until Add or Save succeeds. The two buttons are alternatives: they are separate branches from the same saved suggestion, not two steps in one run, so the stage gives each branch its own copy of the saved suggestion and its own terminal state. Add calls `acceptDictionarySuggestion`, which passes `suggestion.AsTerm()` to `acceptSuggestion` with `fromDialog` false (`dictionary_suggest_controller.go:42-49`). `AsTerm` is `{Term: s.Term, Enabled: true}`: the term only, enabled, no aliases and an empty row note (`internal/learn/learn.go:34-35`). `acceptSuggestion` calls `Book.Accept`, which cleans the row, merges it with `dict.Merge` (the import merge rule), puts the changed row, and then removes the suggestion key; if writing the row fails after the merge step, the comment on `Accept` says the suggestion stays and accepting again merges (`dictionary_suggest_controller.go:62-68`; `book.go:153-188`). Edit… calls `editDictionarySuggestion`, opens the term dialog with `openTerm(suggestion.AsTerm())`, and records `edit.suggestion = key` (`dictionary_suggest_controller.go:51-60`; `dictionary_controller.go:290-296`). The dialog is titled `Add term` because the row has no id yet; its fields are Term, Heard as / Aliases of the term, `Note on the term` (the row note) and `Use this term` (enabled) (`Voxt/dictionary_page.go:315-337`). Because `AsTerm` has no aliases, the dialog opens with aliases and note empty; `Heard` is shown on the suggestion card and never added as an alias (`learn.go:25-29`). Save calls `submitTerm`, which cleans the edited fields and, because `edit.suggestion` is set, calls `acceptSuggestion(key, term, true)`: the same `Book.Accept` merges the edited row and removes the suggestion (`dictionary_controller.go:298-311`; `dictionary_suggest_controller.go:62-84`). Neither button touches the dictionary-wide `settings.Dictionary.Notes`. Ignore calls `Book.Dismiss`, which removes the suggestion and hides the folded spelling for 90 days (`dictionary_suggest_controller.go:86-100`; `book.go:190-215`). The constructed Edit branch's `Preeya` alias and `on the design team` note are what the user types in the dialog; they are not prefilled from `Heard`.

### Next

The other road reads old transcriptions instead of the field. Step 10 follows one scan.

## Step 10 · Scanning old transcriptions for names

> **In one line:** Scan history sends the finished Transcribe results it has not read yet, 12 at a time and each cut to 320 characters, to the model Transcribe uses; a local filter keeps the names, which become suggestions.

### On the stage

- The top bar is the Transcribe history: part already read, 30 results not read, and a dashed mark where reading stopped. After one successful batch the unread part shrinks to `30 − 12 = 18` and the mark moves right.
- The batch box takes 12 unread results, each cut to its first 320 characters. The line under the model box says the dictionary is not sent.
- The model box is the language model Transcribe uses, asked by a fixed prompt for names and terms.
- The filter box drops generic words, reference phrases, route and transport numbers, and names the model made up; it keeps 3 names.
- The bottom box holds those 3 suggestions. The note under the history shows the post-batch count and the moved mark.

### What one scan does

The scanner lists finished Transcribe entries past the mark, oldest first, and takes them `scanBatchEntries = 12` at a time (`internal/learn/scan.go:18,57-80,96-143`). Each record uses its `Result`, or its `RawText` when there is none, trimmed and cut to `scanRecordChars = 320` runes (`scan.go:19,42-51`). The model returns a `terms` array (`scan.go:24-30`); `keep` drops a term that is not in the records, a generic word or reference phrase, a pure number, or a route and transport number (`internal/learn/keep.go:50-106`). After a successful batch the mark moves to the last entry's `(CreatedAt, ID)` (`scan.go:139-141`). A failed or stopped scan keeps the suggestions already found and leaves the mark at the end of the last finished batch (`dictionary_scan_controller.go:87-100`).

| Value | Meaning | Source |
|---|---|---|
| 12 | entries per batch | `scan.go:18` |
| 320 | characters kept per entry | `scan.go:19` |
| 30 → 18 | unread before and after one successful batch | constructed example |
| 3 | names the filter keeps | constructed example |

Not expanded in this deep dive: the batch prompt's exact wording and the model's JSON schema (`scan.go:24-30`); the stage shows only the returned terms.

### The suggestion book

Both roads write the same document, `dict:suggestions` (`book.go:19`). It holds the pending suggestions, the dismissed spellings with their day, and the scan mark (`book.go:24-33`). The Dictionary page shows up to five, then `All (N)`, and the sidebar shows the waiting count (`dictionary_suggest.go:24-35`; `behavior.md:262`). Add, Edit and Ignore behave as in Step 9; accepted suggestions apply to the active profile (`docs/dictionary-profiles.md:9`). The scan is in the Dictionary page's menu; without a model the item is disabled and the page says why, and the dialog says how many results go to which model before anything is sent (`behavior.md:263`; `CHANGELOG.md:767`).

### In code

`startScan` passes the scanner the model Transcribe uses, the open function for that model, and the languages, then reloads the suggestions when it ends (`dictionary_scan_controller.go:79-100`). The scanner refuses a model other than the requested one (`scan.go:82-95`). The batch prompt is `compose.Scan`; the dictionary is never part of the request (`scan.go:96-131`).

### Next

Both roads end in the suggestion box. Step 11 returns to the chapter's four routes and asks what survives when the language model is away.

## Step 11 · What survives without the language model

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
