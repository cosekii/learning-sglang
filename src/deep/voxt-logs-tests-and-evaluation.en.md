## Step 1 · The route and three kinds of proof

> **In one line:** Chapter 15 closed by asking which of its claims carry evidence; this chapter answers by hanging three kinds of proof — code tests, fixed-sample evaluations and real-device checks — on the book's six-station route.

### On the stage

- The question bar quotes Ch. 15 Step 9's closing question: which claims have tests or evaluation evidence?
- The six-station route returns with the names from Ch. 1 Step 2: YOU PRESS → HELPER → SOUND → WORDS → TIDY WORDS → YOU SEE TEXT → SAVE TEXT.
- Three tag cards appear one at a time, each with its colour and a one-line gloss: **CODE TEST** (blue) — the app checks itself and can re-run any time; **SAMPLE EVAL** (amber) — fixed recordings, scored, the same ones every run; **REAL CHECK** (dark) — a person on a real Mac, which cannot be faked. As each card appears, its coloured dot lands on the question bar.
- The chapter map: tests (2), samples (3), a real Mac (4), the diary (5), the whole map (6), the release ladder (7).

### The map, in this book

Each kind gets one step, then the diary answers the chapter's other question — how logs help locate a problem — Step 6 tags the route, and Step 7 adds the release ladder. The tags are this chapter's legend, not a coverage audit: a tag on a station means this book showed pinned evidence there, not that everything at that station is proven.

Not expanded in this deep dive: the perf lineage (which change made which station faster) — the book tracks it separately, and every performance number quoted in earlier chapters carries its own sample, machine and status where it appears; the caliber itself (how to measure, how the layers stack) lives in Step 3.

### Next

The first kind: 515 test files, and one test's input, check and result.

## Step 2 · Code tests: 515 self-checks

> **In one line:** The pinned source tree holds 515 Go test files; each pins a behavior the app must keep, and SplitPCM shows one test's fixture, check and expected result without running it.

### On the stage

- The left panel counts test files by home: root package 258, session 53, meeting 36, asr 16, omni 13, llm 10, compose 8 and everywhere else 121.
- The sum panel adds the rows on stage: the formula 258 + 53 + 36 + 16 + 13 + 10 + 8 + 121 lands first, then the result = 515 test files, each pinning one behavior and re-run after each change.
- Then one pinned test, SplitPCM (Ch. 4 Step 4): input = a 10 s clip with a 0.3 s pause at 8.5 s, split into pieces of at most 9 s; check = 2 pieces, the cut lands in the pause, and joining both pieces gives the input back; expected result from the pinned function = 8.75 s + 1.25 s, join = input; NOT RUN HERE.

### The counts, in the tree

The count was taken with `git ls-tree` on the pinned revision: 515 `Voxt/**` files ending in `_test.go` — 258 in the root package, 256 under `internal/`, 1 under `scripts/`. The `internal/` breakdown includes session 53, meeting 36, asr 16, omni 13, llm 10, compose 8 and archtest 7. One file can hold many checks, so the count is of files, not of assertions.

### The worked test: SplitPCM

The fixture is `Voxt/internal/asr/split_test.go:13-21` on the pinned revision. It builds 10 s of sound (`320,000` bytes at 16 kHz mono PCM16: `16,000 × 2 = 32,000` bytes per second), clears `0.3 s` of it from `8.5 s` to `8.8 s`, and calls `SplitPCM(pcm, 0, 9*BytesPerSecond)`: pieces of at most `9 s`. `SplitPCM` (`Voxt/internal/asr/split.go:12-36`) looks for a quiet cut in the last quarter of the 9 s piece (from 6.75 s on): it scans 100 ms windows stepped by 50 ms from the 9 s end backwards, keeps the lowest energy, and on a tie keeps the first one seen. The pause is `[8.5 s, 8.8 s]`; the first all-quiet window is `[8.7 s, 8.8 s]`, so `cut = end − win / 2 = 8.8 s − 0.05 s = 8.75 s`. The two pieces are `8.75 s` (`280,000` bytes) and `1.25 s` (`40,000` bytes); joining them equals the 10 s input. The test fails unless there are 2 pieces, the first ends strictly inside the pause, and the join equals the input (`split_test.go:19-21`). The seconds on the stage come from applying the pinned function to that fixture; they are not a separate measurement. No test was run for this chapter, so the stage marks the expected result NOT RUN HERE.

The other two examples in this chapter's prose are real tests too: the supervisor tests drive a fake helper (`VOXTNEW_FAKE_HELPER`) through handshake, capture, cancel, crash and restart (`Voxt/internal/helper/supervisor_test.go`), and the log tests cover rotation, the dropped-line warning and redaction (`Voxt/internal/logs/logs_test.go`). This step draws only SplitPCM.

Not on the stage: the architecture guards (`internal/archtest`), which parse the Go sources to enforce import rules and file sizes — they check the code's shape, not a user-facing behavior.

### Next

The second kind: 31 fixed recordings, scored the same way every run.

## Step 3 · Sample evaluations: 31 fixed recordings

> **In one line:** The eval doc defines 31 synthetic-voice recordings that get scored on every run; one clip shows how the dictionary fixes a term, and the doc warns that real dictation scores worse.

### On the stage

- 29 short clips (169 s in all) and 2 long ones (95 s and 104 s): 29 + 2 = 31 fixed recordings, the same ones every run. The voices are synthetic — a model reading lines, not a person.
- One clip record, `dict-1`: its words are “VoxtNew 的新版本用 MLX 在本地跑语音模型。”; the check asks whether the dictionary term VoxtNew is written exactly as the dictionary spells it.
- Without the dictionary, `asr.accurate` writes “Vox Tunew” → VoxtNew ✗; with the dictionary it writes “VoxtNew” → VoxtNew ✓.
- Across the five dict clips' 10 terms on `asr.accurate`: 4 of 10 land without and 7 of 10 with (+3).
- Three warnings: the eval doc itself says real dictation scores worse; the speaker 11 / 11 was the old scoring (Ch. 14 Step 6); the cleanup evaluations are a kept record and no longer run.

### The clip record

`Voxt/testdata/eval/clips.json:75-79` defines `dict-1`: its `text` and `clean` are “VoxtNew 的新版本用 MLX 在本地跑语音模型。”, its `terms` are `VoxtNew` and `MLX`, and its `heard` field is “Vox Tunew的新版本用MLX在本地跑语音模型。”, the transcript a speech model wrote without the dictionary. The score counts a term when the text writes it exactly as the dictionary does (`Voxt/docs/eval.md:30`). On this clip the term VoxtNew is written “Vox Tunew” without the dictionary, and the doc's context-bias note says the bias fixes “VoxtNew” on `asr.accurate` (`eval.md:104`), so the same check passes with the dictionary. Across the five `dict` clips (10 terms), the same table gives `asr.accurate` 7 of 10 with the dictionary against 4 of 10 without (`eval.md:97-102`); `asr.fast` is 4 against 3. The stage follows one term and one model, not every clip.

### The set, in the doc

The set lives in `testdata/eval/`: 29 short clips plus 2 long, grouped zh-filler / zh-plain / en / mix / dict / dict2 / long, all Qwen3-TTS synthetic voices — "studio-clean synthetic speech: no noise, no accents, no real hesitation. Real dictation will score worse." (`Voxt/docs/eval.md`, eval-set section). Scores are normalised error rates (CER on Chinese, WER on English) plus term and fault checks. The runs are `TestEvalASR`, `TestEvalLongASR` and `TestEvalDictASR` behind `VOXTNEW_EVAL=1`; the dictionary number on the stage is the doc's context-bias result for asr.accurate: 7/10 terms with the dictionary against 4/10 without.

Two boundaries the stage states. The multi-speaker 11/11 was measured under the old scoring rule — majority-voice per label, last round only — and never re-run under the PR's 1:1 matching rule (`Voxt/docs/MTDEvaluation.zh-CN.md`, the 2026-11-17 note). And the doc's large LLM sections are marked history: those evals ran the retired `voxtnew-llm` and were removed with it (`eval.md`, running-it section), so a "cleanup score" from them is a record, not a current guarantee.

Not on the stage: the doc's other results (language hints, fillers, long-dictation decisions, cache limits). They share the same synthetic-voice boundary.

The book's public measurement rules, release layers and open items sit in this page's “What this chapter leaves out, and why”; this step stays on the 31 fixed recordings.

### Next

The third kind: what only a person on a real Mac can check.

## Step 4 · Real-Mac checks: a person's list

> **In one line:** The manual's required part is about 80 minutes (1 h 20, two 40-minute classes), not counting downloads; this book lists four examples but ran none.

### On the stage

- One record: a MANUAL CHECKLIST card with a dark NOT RUN badge, four examples from the manual, and the line required part ≈ 80 minutes (1 h 20) = two 40-minute classes, downloads excluded.
- Four named entries appear one at a time inside the same record: REAL MICROPHONE (your voice, your room), PERMISSION DIALOGS (the Mac asks, you answer), THE KEY LISTENER (a real finger presses), READING OTHER APPS (the real front window). They are examples; the manual covers more.
- The badge stays NOT RUN and no entry is ticked: the manual documents the checks, but this book did not run it.
- A legend says dark is the real check status and the red outline is the current focus.

### The list, in the doc

The public manual-test doc orders a full pass: first launch and model download, dictation, translation, rewrite, app enhance, the dictionary, then model processes, errors and offline behavior, and finally home, history and settings (`Voxt/docs/manual-test.md`). Its own header lists the checks: permissions, the event tap, real Accessibility, the browser, the floating panel's appearance and the local model under a real microphone. The required part is about 80 minutes (1 h 20, two 40-minute classes), excluding model downloads; the two recommended models are 2.5 + 3.3 = 5.8 GB. The four entries on stage are examples, not the full checklist.

Not on the stage: Section 10's unattended real-Mac scripts `mac-e2e.sh` and `mac-regress.sh`, which run parts of the list on a real Mac; this step's record is the manual checklist, not those scripts.

The same doc tells a reporter what to collect when something looks wrong: the step number, the time, an exported diagnostics bundle and a screenshot — which is Step 5.

### Next

Where the app writes down what it did — and what it never writes down.

## Step 5 · Logs: the app's diary

> **In one line:** The app keeps the newest 2,000 lines of what it did, rotated into capped files; keys, tokens and passwords are always redacted, and normal result lines carry recognized or generated text only when text logging is on — though a malformed text frame from a remote speech provider can still log up to 200 bytes. A diagnostics zip still is not word-free: its settings.json carries the saved settings, which can include text the user wrote.

### On the stage

- Three diary lines arrive, newest first: a session saved, a slow helper answer, a session started (constructed; the format is the code's).
- The newest 2,000 lines stay in memory; older ones roll off.
- Three files — `voxtnew.log`, `.1`, `.2` — each capped at 5 MB, two old ones kept.
- An Authorization line lands whole, and the strike then lands on it: keys, tokens and passwords never reach the diary; normal result lines carry recognized or generated text only when text logging is on. A malformed provider text frame can still log up to 200 bytes (see below).
- REPORT A BUG packs a diagnostics .zip: diagnostics.txt (no words you said) plus settings.json and the logs. The logs keep lengths and timings while text logging is off (the default), except the malformed-frame warning that can still carry up to 200 B; the last phase turns it on, and the logs can then carry your words. settings.json is the other path: it serializes the saved settings, which can include the speech context, dictionary notes or a recognition prompt, so the zip can hold user text even with logging off.

### The diary, in code

The log service is an in-memory ring of the newest 2,000 lines, written to `voxtnew.log` plus two rotated files by a dedicated goroutine so appending never blocks on the disk (`Voxt/internal/logs/logs.go:28-37,64-74`). Files rotate at 5 MB and two old ones are kept (`logs.go:32-33,67-70,224-230`); when the writer falls behind, lines miss the file but not the ring, and a later warning line says how many (`logs.go:85-88,200-201`). Every line passes a redaction filter before it reaches the panel, a file or a bundle — keys, tokens and proxy passwords never arrive (`logs.go:13,93-95`). Text is the switch's subject: `Privacy.LogText` (Settings' "Write text to the log", off by default) makes the session's `logText` helper return the quoted text; off, it logs only the character count (`Voxt/internal/settings/settings.go:107-110`, `Voxt/internal/session/run.go:170-176`). One path skips the switch: Doubao's stream decoder copies up to 200 bytes of any non-binary frame into `unexpected text message` without checking `Privacy.LogText` (`Voxt/internal/asr/doubao/stream.go:92-95`), and `run.endFailed` writes that error to the log (`Voxt/internal/session/run.go:432-437`); `redact.Text` removes keys, not this text, so with logging off a text frame such as `{"result":{"text":"private words"}}` can still put `private words` in a warning line. Levels are inferred from each line's text (`logs.go:267-276`), and the line format on the stage follows `logs.go:167`. Beside `voxtnew.log`, the same folder holds `helper.log` (the helper's side) and `crash.log` with Go panic stacks (manual-test.md, where-to-look table); the logs panel opens with ⇧⌘L.

The bundle zips `diagnostics.txt` — version, helper state, machine, self-check results, with a comment noting it holds nothing the user said or wrote — plus `settings.json` and every log file (`Voxt/settings_about_controller.go:61-92,174-216`). So `diagnostics.txt` itself holds no speech, and the log files inside the zip follow the text-logging switch: off, they carry lengths and timings; on, they can carry the user's words. `settings.json`, though, is the whole saved settings document: `Dictionary.SpeechContext` and `Dictionary.Notes` are user-written free text, and a provider's `RecognitionPrompt` is a hint template, so even with text logging off the zip can carry text the user wrote (`Voxt/internal/settings/settings.go:291-301`, `Voxt/internal/settings/providers.go:32-38`). Report bug opens a prefilled issue whose body truncates the diagnostics to 5,000 bytes (`settings_about_controller.go:265-304`). The About page also runs self-checks — library, helper, data folder, models, microphone and Accessibility permissions (`settings_about_controller.go:109-171`).

Not on the stage: the slow-call traces — the app logs helper calls slower than 500 ms, the helper its own slower than 250 ms, so two lines tell where a call waited (`Voxt/docs/helper-protocol.md`).

### Next

The whole map: which stations carry which tags, and what stays open.

## Step 6 · The whole book: what has evidence

> **In one line:** Every station carries code tests and recognition carries the sample evaluations; the manual documents the human parts but this book did not run them, and the open band keeps what none of these proves on the map.

### On the stage

- The six-station route. Blue TEST tags land on every station; an amber SAMPLE tag lands on SOUND → WORDS; dashed MANUAL tags land on YOU PRESS, HELPER and YOU SEE TEXT.
- A solid tag is evidence shown in this book; a dashed MANUAL tag is documented in the manual and not run here, so it is not evidence of passed behavior.
- The dashed STILL OPEN band: noisy rooms, real voices and accents (the eval doc's own not-measured list); meetings with more than 4 speakers (Ch. 14 Step 6); your Mac, your apps and your way of talking, together.
- The closing lines: code says what it does; samples say how well on those recordings; the manual lists the human parts but this book did not run them, so they stay open.

### The tags, station by station

A solid tag means this book showed pinned evidence at that station, not complete coverage; a dashed MANUAL tag means the manual documents the topic and this book did not run it. TEST sits on every station because each station's package holds test files at the pinned tree: hotkey (`internal/hotkey`), helper (`internal/helper`), recognition (`internal/asr`, `internal/omni`), tidy words (`internal/llm`, `internal/compose`), delivery (`internal/deliver`) and saving (`internal/store`, `internal/session`). SAMPLE sits on recognition: the ASR eval set (Step 3) and the multi-speaker samples (Ch. 14 Step 6) both score it; the tidy-words evaluations are the retired record from Step 3, so that station keeps no sample tag. MANUAL sits where the manual list is the only instrument: the key listener and permission dialogs (YOU PRESS, HELPER) and the real front window (YOU SEE TEXT). That list was not run for this book, so those tags stay dashed and the human parts stay in the open band.

The open band quotes sources, not guesses: the eval doc's not-measured list names noise, real voices, accents, microphone recordings and sessions through the helper's real capture (`Voxt/docs/eval.md`, last section); the multi-speaker doc leaves more than 4 speakers, real meeting audio, live paths and long audio unproven (`Voxt/docs/MTDEvaluation.zh-CN.md`). One layer the stage leaves for Step 7: merge, beta and stable are distribution states, not full evidence — Step 7 shows what each does and does not prove, and a merged change still owes its real-app acceptance, which is why every performance number in this book carries its measurement status where it appears; the public stable and beta states live in this page's “What this chapter leaves out, and why”.

### Next

Step 7 shows four independent distribution states — merged code, a beta, a stable release, a real Mac — and what each proves and does not prove.

## Step 7 · The release ladder: merged is not enough

> **In one line:** Four distribution states — merged code, a beta, a stable release, a real Mac — each prove only part of the case, and the examples are separate, not one change's history; a lower state says nothing about a higher one.

### On the stage

- Four cards appear one at a time, lowest first: **CODE MERGED** — example "a change lands", state "in source", proves "the code is in the source", does not prove "that it runs"; **BETA** — the tag `voxt-v2.1.5-beta.20261129.152`, state "in beta", proves "a signed prerelease was built", does not prove "stable quality"; **STABLE** — `voxt-v2.1.4 · 2026-11-26`, state "released", proves "it was offered to every user", does not prove "works on your Mac"; **YOUR MAC** — "your apps, your mic", a dashed card, state "not run", proves nothing yet. A label above the cards says they are separate examples, not one change's history.
- A verdict line under the cards changes as each card arrives: "nothing checked yet" → "in the source does not mean it runs" → "a beta does not mean stable quality" → "released does not mean it works on your Mac" → "the Mac check is not run — still open".
- A line under the verdict: a lower state proves nothing about a higher one.
- The final lines recap the chapter as four rules — 515 test files in total, with tests covering every station; 31 synthetic recordings and real voices score worse; the real-Mac manual is listed but not run; each distribution state needs its own proof — then ask the Chapter 17 question: what can Voxt do with text you already have?

### Why each rung is separate

The versions are examples of each state, not the history of one change. The chapter's pinned release read (2026-11-30T00:56Z) recorded stable `voxt-v2.1.4` (2026-11-26, release run head `5e0a40ff4823`) and the then-latest prerelease `voxt-v2.1.5-beta.20261129.152`, built from the merge of #4819. That beta is newer than that stable, so the ladder orders the distribution states, not one change's steps.

A stable release is a `voxt-vX.Y.Z` tag that the release workflow builds, signs and notarises and publishes to a GitHub Release (`Voxt/docs/release.md:3`). That Release is the update feed (`Voxt/docs/release.md:47,136`). Publishing changes what the next check can find; it does not install anything. The update plugin checks once a day in the background, installation is manual by default, and a restart finishes it (`Voxt/docs/release.md:404-410`); the app exposes these as `setAutoCheck`, `setAutoInstall` and `relaunch` (`Voxt/updates.go:218-224,252-256,290-300`).

Merged code with no release is not in the stable update feed. It can still reach users through the beta channel: the beta workflow builds a prerelease from each main merge that changes Voxt, the MLX runtime, or the listed CI/workflow files (`Voxt/docs/release.md:123`), and an app with the beta switch on installs it under the same check, install and restart rules. So "merged" means "not in a stable release", not "no user can get it".

The top card is the manual's real-Mac checks (Step 4): a person on their own Mac, with their own apps, permission dialogs, key listener and microphone. This book lists that checklist but did not run it, so the card is dashed and its state stays "not run".

Not on the stage: the release workflow's build and notarisation steps, the DMG and in-app-update artifacts, and the tag history between the examples. Also only in these notes, not on the slide: the pinned release read (2026-11-30T00:56Z, release run head `5e0a40ff4823`), the daily background check, the manual install and restart steps, and how a beta-enabled app installs a prerelease. The ladder is a drawn order, not one measurement; every date and tag on it is real.

### Next

Chapter 17 starts from the closing question: a selection already held in another app, sent as one request.
