## Step 1 · Why a guide opens

> **In one line:** A fresh install cannot turn sound into words or clean up text yet, so Voxt opens one setup guide on the first start.

### On the stage

- Left card: a fresh Mac is missing three things. Permissions are **not asked yet**, the speech model is **not downloaded**, and the language model has **none chosen**. Without them neither a dictated sentence nor a clean-up can run.
- Right card: the setup guide opens on `Welcome`, step 1 of 7. The reason on the stage is `setup.done` being false, not a missing file (`onboarding.go:144-147`; `internal/settings/settings.go:309-311`).
- The dialog sits on the same window. It is at most `600 × 440` in an `800 × 520` window; the content scrolls and the step bar and footer stay visible (`onboarding_view.go:88-102`; `docs/behavior.md` §8.2).

### In the sources

`maybeOnboard` runs when the main window opens and calls `openOnboarding` only while `prefs.Setup.Done` is false (`onboarding.go:144-147`). `Setup.Done` is the one boolean the guide writes when it closes (`internal/settings/settings.go:309-311`). `onboardingDialogSize` keeps the width and height at most `obMaxW = 600` and `obMaxH = 440`, with a margin of at least 5 % of the window's width (32 px or more) and 7.5 % of its height (24 px or more); in the 800×520 window that is 600×440 (`onboarding_view.go:99-102`; `docs/behavior.md` §8.2). The three missing items are the guide's own permission, speech-model and language-model inputs; this step names them but draws no repair yet.

### Next

Step 2 shows the seven steps in order and how a reader leaves one.

## Step 2 · The seven steps

> **In one line:** The guide is a seven-step checklist — welcome, permissions, models, three tries and more — and every step can be skipped.

### On the stage

- The steps, in order: `1 Welcome`, `2 Permissions`, `3 Models`, `4 Transcribe`, `5 Translate`, `6 Rewrite`, `7 More` (`onboarding.go:3-9`, `:48-55`).
- Continue moves the blue marker one step and leaves a dark check on the step just passed. Back returns to any earlier step; `Skip step` moves on without passing.
- Step 1 is the privacy promise: audio stays on this Mac unless a remote service is chosen, history stays here and can be turned off, and a browser address only chooses which rules apply, never reaching the model (`onboarding_steps.go:38-58`).
- The three try steps are 4 Transcribe, 5 Translate and 6 Rewrite; step 7 More introduces App enhancement, the dictionary and the shortcut list (`onboarding.go:3-9`; `onboarding_steps.go:228-281`).

### In the sources

`onboarding.go:3-9` lists the seven steps, `0 Welcome … 6 App enhancement and the dictionary`, and says each can be skipped; the constants are `obWelcome … obMore` at `:48-55`. `obGo` clamps the requested step into range (`:232-240`). `buildOnboardingMore` fills step 7's shortcut rows and preset (`onboarding_steps_state.go:78-115`). The welcome rows are `obRow` calls in `onboarding_steps.go:38-58`; the privacy text is the string in the same file. The stage's seven labels are the seven step titles (`onboarding_view_state.go:262-265`).

### Next

Step 3 shows what makes one of the try steps actually pass.

## Step 3 · A try that counts

> **In one line:** A try is a real session that saves nothing, and the step passes only when that same session ends with a non-empty result.

### On the stage

- One try runs as a real `Transcribe` session: `Start`, then recording, then the model working, then done with the result `hello world` (`onboarding.go:168-182`; the result is the constructed sample from Ch. 1).
- The try keeps nothing: it is started with `Try: true`, so nothing is inserted and no history entry is written (`onboarding.go:168-177`; `session.StartRequest.Try`).
- Only when that session, by its own id, reaches `Done` with a non-empty result does the guide mark the step. The stage names three things that do not count: a key press, another feature's shortcut, and an older session's late result (`onboarding.go:207-217`).
- While a try runs, the footer cannot move to another step; closing the guide cancels the running try (`onboarding.go:220-230`, `:232-240`).

### In the sources

`obTry` builds `session.StartRequest{Kind: kind, Try: true}` and starts it, recording the session id under the current step (`onboarding.go:168-190`). `obSessionChanged` looks at each finished snapshot: it returns unless the state is `session.Done` and `strings.TrimSpace(s.Result)` is not empty, then marks the step whose stored id equals `s.ID` (`:207-217`). `obGo` returns early while `obBusy()` is true, so the footer cannot move during a try (`:232-240`); `obBusy` checks the live session's id against the stored try ids (`:159-165`). `closeOnboarding` cancels that session first (`:220-230`). The result text `hello world` is constructed.

### Next

Step 4 opens the models step, the one step that downloads.

## Step 4 · The models step

> **In one line:** The guide downloads the recommended speech pack in the background, offers models another ActNow app already put here, and sends the remote language model to Settings.

### On the stage

- The recommended pack is `Qwen3-ASR 1.7B (8bit)` plus `Silero VAD v6`. Their sizes add up: `2,467,856,503 + 1,238,323 = 2,469,094,826 B`, shown as `2.47 GB`, about `8.8×` the `280 MB` app (`internal/models/catalog.go:200-203`, `:349-354`; `release.md` app size 280 MB).
- The download runs in the background, so Continue can move on while the bar fills (`onboarding_models.go:37-46`; `docs/behavior.md` §8.2).
- A card first offers the models another ActNow app already put on this Mac. `Use them` claims them for Voxt; nothing downloads (`onboarding_models.go:3-9`, `:79-104`; `onboarding.go:294-315`).
- An alternative speech model on disk is offered only while the recommended one is missing, and the download stays the default because the alternative is a downgrade (`onboarding_models.go:3-9`, `:139-165`).
- The language model is remote: an API or a server such as Ollama on this Mac. The guide sends the reader to `Settings → Language models` and keeps a way back (`onboarding_models.go:48-77`; `onboarding_view.go` `obBackBar`).

### In the sources

`obPack` returns `[]string{a.obSpeech(), models.VADSilero}`, and `obSpeech` is `models.ASRAccurate` (`onboarding.go:250-253`). `catalog.go:200` names `ASRAccurate` `Qwen3-ASR 1.7B (8bit)` with `Needs: []string{VADSilero}`; `:349` names `VADSilero` `Silero VAD v6`. The byte counts are the files' sums in the same catalogue. `obSurvey` looks for the pack and its alternatives off the main thread (`:273-292`); `obUse` claims chosen models and then downloads only a missing dependency (`:294-315`). The reuse card, the alternative line and the language row are `onboarding_models.go:79-165` and `:48-77`. `docs/behavior.md` §8.2 says the models step can continue while downloading.

### Next

Step 5 shows the two ways out and what each writes.

## Step 5 · Closed or finished

> **In one line:** Closing or finishing both write `setup.done = true`, so the guide stays away next time; closing early still keeps the step you were on for the rest of this run.

### On the stage

- `× close` and `Finish` both write `setup { done: true }` into the settings document (`onboarding.go:220-230`; `internal/settings/settings.go:309-311`).
- With `done` true, the next start shows no guide by itself. It can still be opened from `Settings → General`, the Home page, or `⌘K` (`onboarding.go:108-121`; `docs/behavior.md` §8.2).
- A guide closed before the end reopens at the step it was left on, for the rest of this run: the in-memory try map and step survive until the app quits (`onboarding.go:110-118`).
- The welcome step may offer data from `Voxt 1.x` for import (Ch. 21); the one-time shortcut-conflict prompt waits until the guide closes (`onboarding_steps.go:76-100`; `settings_shortcuts_family.go`; `docs/voxt-migration.md:85`).
- Finishing also navigates to the page the reader chose on the last step; closing simply leaves the window (`onboarding.go:136-142`).

### In the sources

`closeOnboarding` cancels a running try, sets `ob.open = false`, and writes `Setup.Done = true` when it is not already set, then shows the shortcut prompt that waited (`onboarding.go:220-230`). `openOnboarding` keeps `a.ob.step` and `a.ob.tries` when the app already opened the guide this run, and resets them to the welcome step when not (`:110-121`). `finishOnboarding` closes and then navigates to the chosen path; `obMoreStep` calls it for App enhancement and Dictionary (`:136-142`; `onboarding_steps.go:247-259`). The welcome legacy card and the migration boundary are `onboarding_steps.go:76-100` and `docs/voxt-migration.md:85`. The shortcut-conflict prompt after the guide is `settings_shortcuts_family.go`. One deep message: the `done` flag is what stops the automatic open; it does not stop the reader from opening the guide again by hand.

### Next

The book ends here. The reader can now say what opens on a first start, which step downloads, what makes a try pass, and what closing writes.
