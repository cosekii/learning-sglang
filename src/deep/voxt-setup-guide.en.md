## Step 1 · Why a guide opens

> **In one line:** A fresh install cannot turn sound into words or clean up text yet, so Voxt opens one setup guide on the first start.

### On the stage

- Left card: a fresh Mac is missing three things. Permissions are **not asked yet**, the speech model is **not downloaded**, and the language model has **none chosen**. Without them neither a dictated sentence nor a clean-up can run.
- Right card: the setup guide opens on `Welcome`, step 1 of 7. The reason on the stage is the saved “finished” switch still being no: in Settings that switch is `setup.done`, and it is false until the guide closes, not a missing file (`onboarding.go:144-147`; `internal/settings/settings.go:309-311`).
- The dialog sits on the same window. The desktop footnote gives the guide's size: at most 600 wide and 440 tall; the 800 × 520 window it sits in is in the sources (`onboarding_view.go:88-102`; `docs/behavior.md` §8.2). The phone stage omits that footnote and keeps the guide card.
- The welcome step also carries the privacy promise, and the destination decides where each piece goes. Audio to words stays on this Mac unless the reader picks a remote speech service; text goes to the address of the language model the reader set up, so `127.0.0.1` keeps it on this Mac and another host receives it (Ch. 4 Step 1; Ch. 5 Steps 1 and 2). History and recordings, if kept, stay only here, and the reader can turn that off in Settings → Privacy. Browser addresses only pick which rules apply; the language model never sees them. Voxt has no server of its own, no account and no analytics (`onboarding_steps.go:33-45`); the phone stage keeps the audio, text and history rows with the Settings → Privacy control, splits history and the control onto two lines, and omits the browser-address row and the chapter footnote; both are here.

### In the sources

`maybeOnboard` runs when the main window opens and calls `openOnboarding` only while `prefs.Setup.Done` is false (`onboarding.go:144-147`). `Setup.Done` is the one boolean the guide writes when it closes (`internal/settings/settings.go:309-311`). `onboardingDialogSize` keeps the width and height at most `obMaxW = 600` and `obMaxH = 440`, with a margin of at least 5 % of the window's width (32 px or more) and 7.5 % of its height (24 px or more); in the 800×520 window that is 600×440 (`onboarding_view.go:99-102`; `docs/behavior.md` §8.2). The content scrolls and the step bar and footer stay visible while it does (`docs/behavior.md` §8.2); the stage states the size but does not draw the scroll. The three missing items are the guide's own permission, speech-model and language-model inputs; this step names them but draws no repair yet.

`obWelcomeStep`'s first row is the promise in the source's words: `Speech is recognised on this Mac unless you choose a remote speech service. Text goes only to the language model you set up. Voxt has no server of its own, no account and no analytics.` (`onboarding_steps.go:34-35`). The second row keeps results and recordings here unless the reader turns it off in Settings → Privacy (`:36-37`); the third keeps the browser address out of the language model (`:38-39`). The address decides: Ch. 4 Step 1's API route at `127.0.0.1` stays on this Mac, and Ch. 5 Steps 1 and 2 keep text on this Mac while the configured address is `127.0.0.1`; only an off-Mac address receives the audio or text. The stage carries the earlier chapters' rule rather than inventing a second split.

### Next

Step 2 shows the seven steps in order and how a reader leaves one.

## Step 2 · The seven steps

> **In one line:** The guide is a seven-step checklist — welcome, permissions, models, three tries and more — and every step can be skipped; a try is a real session that inserts no text and writes no history, and it passes only when the session ends with a result.

### On the stage

- The steps, in order: `1 Welcome`, `2 Permissions`, `3 Models`, `4 Transcribe`, `5 Translate`, `6 Rewrite`, `7 More` (`onboarding.go:3-7`, `:48-54`).
- The seven steps are listed in order from Welcome to More, with a blue ring on the current one. On desktop they sit in one row; on phones they stack in a column. In the app, Continue moves the ring forward one step; Back returns to an earlier step, even one skipped; `Skip step` moves on and leaves that step unchecked. The last animation phase presses Back: the ring returns to the skipped Permissions step, which stays struck through as skipped and still has no check. The ring shows where the reader is, not what is done.
- No step has a check yet, because no try has ended with a result. Step 3 shows the first check.
- The three try steps are 4 Transcribe, 5 Translate and 6 Rewrite; step 7 More adds rules for each app (what Voxt does in a named app), the dictionary and the shortcut list (`onboarding.go:3-7`; `onboarding_steps.go:228-281`). The step labels 4–6 name those tries. The desktop rows under the map write the glosses: Back returns to an earlier step even one skipped, Skip leaves that step unchecked, a try passes only when its session ends with a result (✓), and step 7 More adds rules for each app, the dictionary and shortcuts. The phone adds three short lines under the controls: `4–6 are tries: pass with a result ✓`, `Skip leaves that step unchecked · Back can return to it`, and `7: rules for each app, dictionary, shortcuts`.

### In the sources

`onboarding.go:3-7` lists the seven steps, `0 Welcome … 6 App enhancement and the dictionary`, and says each can be skipped; the constants are `obWelcome … obMore` at `:48-54`. `obGo` clamps the requested step into range (`:233-240`). `obSessionChanged` is the only writer of `a.ob.passed`, and it sets an entry only when a stored try id ends `session.Done` with a non-empty result (`:207-217`); nothing here has run a try, so `obHeader` draws no check yet (`onboarding_view.go:114-137`). `buildOnboardingMore` fills step 7's shortcut rows and preset (`onboarding_steps_state.go:78-115`). The welcome rows are `obRow` calls in `onboarding_steps.go:33-45`. The stage's seven labels are the seven step titles (`onboarding_view_state.go:262-265`).

### Next

Step 3 shows a try and the check it earns.

## Step 3 · A try that counts

> **In one line:** A try is a real session that saves nothing, and the step passes only when that same session ends with a non-empty result.

### On the stage

- One try runs as a real `Transcribe` session: `Start`, then recording, then the model working, then done with the result `hello world` (`onboarding.go:168-182`; the result is the constructed sample from Ch. 1).
- The try keeps nothing: it is started with `Try: true`, so nothing is inserted and no history entry is written (`onboarding.go:168-177`; `session.StartRequest.Try`).
- Only when this try's own session reaches `Done` with a non-empty result does the guide mark the step. `Start` and this step's own feature shortcut both begin that session; another feature's shortcut does not. The stage names three things that do not count: a key press, another feature's shortcut, and an older session's late result (`onboarding.go:207-217`).
- While a try runs, the step controls cannot move to another step; closing the guide cancels the running try (`onboarding.go:220-240`; the stage says both).

### In the sources

`obTry` builds `session.StartRequest{Kind: kind, Try: true}` and starts it, recording the session id under the current step (`onboarding.go:168-190`). `obSessionChanged` looks at each finished snapshot: it returns unless the state is `session.Done` and `strings.TrimSpace(s.Result)` is not empty, then marks the step whose stored id equals `s.ID` (`:207-217`). `obGo` returns early while `obBusy()` is true, so the footer cannot move during a try (`:233-240`); `obBusy` checks the live session's id against the stored try ids (`:159-165`). `closeOnboarding` cancels that session first (`:220-230`). The result text `hello world` is constructed.

### Next

Step 4 opens the models step, the one step that downloads.

## Step 4 · The models step

> **In one line:** The guide downloads a 3.19 GB pack — the speech model, its DFlash draft and the VAD — offering models another ActNow app already put here first, and sends the remote language model to Settings.

### On the stage

- The recommended pack is `Qwen3-ASR 1.7B (8bit)`, its `Qwen3-ASR 1.7B DFlash draft`, and `Silero VAD v6`. Their sizes add up: `2,467,856,503 + 725,686,194 + 1,238,323 = 3,194,781,020 B`, shown as `3.19 GB` in `13 files`, about `11.4×` the `280 MB` app (`onboarding.go:253-279`; `internal/models/catalog.go:200-203`, `:357-363`, `:349-354`; `release.md` app size 280 MB). The phone stage keeps the three names, the `3.19 GB · 13 files` total, the app ratio and the per-model glosses, but omits the byte sum and the bits footnote; they are here.
- The bar is partial while the download runs and fills only at ready. The label changes from `not on this Mac yet` to `downloading in the background` to `ready on this Mac`; Continue can move on during the download (`onboarding_models.go:37-46`; `docs/behavior.md` §8.2).
- A card first offers the models another ActNow app already put on this Mac. `Use them` claims those existing files for Voxt, so they are not downloaded again; a dependency the claimed model still lacks, such as the VAD, is downloaded then (`onboarding_models.go:3-9`; `onboarding.go:327-346`). The phone card says only `ALREADY ON THIS MAC`; the caption names the other app.
- An alternative speech model on disk is offered only while the recommended pack is missing, and the download stays the default because the alternative is a downgrade. The line is on the desktop card; the phone stage omits it (`onboarding_models.go:139-165`).
- The language model is remote: an API or a server such as Ollama on this Mac. The guide sends the reader to `Settings → Language models` and keeps a way back (`onboarding_models.go:48-77`; `onboarding_view.go` `obBackBar`). The phone card condenses this to `remote, set in Settings → Language models`; the API/server detail and the way back are here.

### In the sources

`obPack` starts with `a.obSpeech()`, appends `obDraft()` when the catalogue names a draft, then appends `models.VADSilero` (`onboarding.go:253-263`). `obDraft` returns the speech model's `Model.Draft` (`:265-270`). `obDownload` downloads the speech model and the draft (`:273-279`). `catalog.go:200` names `ASRAccurate` `Qwen3-ASR 1.7B (8bit)` with `Draft: ASRAccurateDraft`; `:357-363` names the draft `Qwen3-ASR 1.7B DFlash draft` with `config.json` `1,858 B` and `model.safetensors` `725,684,336 B`; `:349-354` names `VADSilero` `Silero VAD v6`. The byte counts are the files' sums in the same catalogue. `obSurvey` looks for the pack and its alternatives off the main thread (`:281-302`); `obUse` claims chosen models, then downloads a missing dependency such as the VAD (`:327-346`). The reuse card, the alternative line and the language row are `onboarding_models.go:79-165` and `:48-77`. `docs/behavior.md` §8.2 says the models step can continue while downloading. Ch. 11's `2.47 GB` job is the speech model plus VAD, 11 files; this guide's pack adds the two draft files, so it is 13 files and `3.19 GB`. The draft is a smaller model that proposes tokens for the speech model to check, so decoding is faster; the VAD finds where the speech is.

### Next

Step 5 shows the two ways out and what each writes.

## Step 5 · Closed or finished

> **In one line:** Closing or finishing both write `setup.done = true`, so the guide stays away next time; closing early still keeps the step you were on for the rest of this run.

### On the stage

- `× close` and `Finish` both set the saved switch to yes; the stage shows `finished: yes` in the Settings card (`onboarding.go:220-230`; `internal/settings/settings.go:309-311`).
- With `done` true, the next start shows no guide by itself. It can still be opened from `Settings → General`, the Home page, or `⌘K`, the command search (`onboarding.go:108-121`; `docs/behavior.md` §8.2). The phone card condenses this to `open it from Settings / Home`; `⌘K` stays in this drawer, not on the picture.
- A guide closed before the end reopens at the step it was left on, for the rest of this run: the in-memory try map and step survive until the app quits (`onboarding.go:110-118`). A Finish clears the try map, so opening the guide again in the same run starts at Welcome. The phone stage keeps the early-close text and omits the seven-dot strip.
- The welcome step may offer data from `Voxt 1.x`, the previous major version of the app, for import (Ch. 21); the one-time shortcut-conflict prompt waits until the guide closes: another app uses the same keys, so pressing them would trigger both apps (`onboarding_steps.go:52-70`; `settings_shortcuts_family.go`; `docs/voxt-migration.md:85`). The desktop stage shows the import line but omits the prompt; the phone stage omits both; both are explained here.
- Finishing navigates to the page the reader chose and clears the try list (the session links, `ob.tries`) and the pass checks (`ob.passed`); closing simply leaves the window, so a passed try survives (`onboarding.go:127-132`). The phone footnote states this in one line.
- The final phase adds an example of the branch where the reader chose Dictionary: Finish opens that page, and the stage shows that page's own search (`search: meeting`), so the handoff question has a visible object. The `⌘K` command search that reopens the guide is a different box; this example shows the Dictionary page's search, not the command search.

### In the sources

`closeOnboarding` cancels a running try, sets `ob.open = false`, and writes `Setup.Done = true` when it is not already set, then shows the shortcut prompt that waited (`onboarding.go:220-231`). `openOnboarding` keeps `a.ob.step` and `a.ob.tries` when the app already opened the guide this run, and resets them to the welcome step when not (`:110-121`); a Finish sets the tries to nil, so opening it again after a Finish starts at Welcome. `finishOnboarding` closes, clears the tries and passed checks, and navigates to the chosen path (`:127-132`); `obMoreStep` calls it for App enhancement and Dictionary (`onboarding_steps.go:247-259`). The welcome legacy card and the migration boundary are `onboarding_steps.go:52-70` and `docs/voxt-migration.md:85`. The shortcut-conflict prompt after the guide is `settings_shortcuts_family.go`. One deep message: the `done` flag is what stops the automatic open; it does not stop the reader from opening the guide again by hand.

### Next

The guide is done; Finish can open the Dictionary page. That page has its own search field, not the ⌘K command search. When you type a word there, what does it mark?
