## Step 1 · Say the word last, then pause

> **In one line:** Choose a word on the Transcribe page; say it last and pause, and the recording stops as if you pressed Stop. A streaming model's text drops the word; a model that reads only after the stop keeps it (Step 4).

- The row `End with a word` moves from `Off` to `over`.
- The same recorded line, `hello world over`, has two endings. `PRESS STOP` ends the recording; `SAY over, PAUSE 1 s` ends it on its own. For the streaming model this step draws, both leave `hello world`: the Final strips the end word whichever path stopped the recording. Step 4 draws the batch case, where the word stays.
- The bar under the right panel is the one-second pause, `DefaultEndWordPause`.

### What sets the word

The setting is `settings.Features.EndWord`: an empty string is off, anything else is the word (`Voxt/internal/settings/features.go:46-49`). The Transcribe page offers `Off`, the presets `over`, `end`, `完毕`, `好了`, and `Custom…` (`Voxt/feature_view_state.go:230-276`; the row and its help text are in `Voxt/feature_endword.go:25`). A custom word is whitespace-normalized with `strings.Fields`, so `that's  all` is stored as `that's all` (`normalizeFeatureEndWord`, `Voxt/feature_view_state.go:272-275`).

Both stops reach the same place. `Manager.Stop` calls `r.stopRecording()` (`Voxt/internal/session/manager.go:278-284`), and the end-word timer calls the same method (`Voxt/internal/session/run_listen.go:305-308`). The streaming session binds `word = r.endWord()` when the stream opens (`run_listen.go:104`), and the Final always runs `withoutEndWord` with that word (`run_listen.go:542`). So pressing Stop does not keep the end word for a streaming model; only a model that does not stream has an empty word there (`Voxt/internal/session/endword.go:14-21`), and Step 4 draws that case.

The row is shown only when the speech model chosen for Transcribe streams. `buildFeatureEndWordViewState` returns nil when `input.Streaming` is false, and the session's `endWord()` returns `""` for a model that does not stream (`Voxt/internal/session/endword.go:14-21`). The next steps show why: the word is heard in the live text, and a model that reads only after the stop has none.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| the pause | 1,000 ms | `DefaultEndWordPause`, `Voxt/internal/session/session.go:381` |
| presets | `over`, `end`, `完毕`, `好了` | `endWordPresets`, `Voxt/feature_view_state.go:230` |
| example line | `hello world over` | the public `TestEndWordStops` input, `Voxt/internal/session/endword_test.go:45-75` |

### Not on the stage

The setting applies to Transcribe, Translate and Rewrite because they share one session loop (`Voxt/docs/behavior.md` §5.34); the stage draws a Transcribe recording. `end` is not a word you say in this example; it is only one preset option.

### Next

The word stops the recording only when it is the last thing said, and only when it stands on its own.

## Step 2 · Only the last word, standing alone

> **In one line:** The end word counts at the very end of the live text, after a space, a punctuation mark or a symbol, and ignoring case; inside another word or not last, it does not count.

- Five lines resolve in order. `hello world over` and `Hello world, Over.` stop. `pushover`, `over and out` and `我准备好了` do not.
- The note under each line says why: inside a longer word, not the last word, or no separator before the word.

### The rule, from the public test

`withoutEndWord` trims spaces, punctuation and symbols from the right, then asks whether the remaining text ends with the word, ignoring case (`strings.EqualFold`). If the word starts later than position zero, the character just before it must be a delimiter: `unicode.IsSpace`, `unicode.IsPunct` or `unicode.IsSymbol`. The returned text also drops the delimiters before the word (`Voxt/internal/session/endword.go:48-63`).

The public table in `TestWithoutEndWord` is the source for every row (`Voxt/internal/session/endword_test.go:17-43`):

| line | verdict | result | why |
| --- | --- | --- | --- |
| `hello world over` | stops | `hello world` | the word is last, after a space |
| `Hello world, Over.` | stops | `Hello world` | case is ignored; the comma before goes with the word |
| `pushover` | no | `pushover` | `over` is inside a longer word |
| `over and out` | no | `over and out` | `over` is not the last word |
| `我准备好了` | no | `我准备好了` | `备` is not a space, punctuation or symbol |

A Han character such as `备` is not a delimiter, so `好了` at the end of `我准备好了` does not count; `我准备好了。好了` does, and `。` goes with it (`endword_test.go:33-35`).

### Not on the stage

A multi-word custom word is matched as a whole suffix after whitespace normalization: the test has `ok, that's all.` with the word `that's  all` stop and return `ok` (`endword_test.go:32`). The right-side trim runs before the match, so trailing `!`, `.` or `。` never blocks a real end word.

### Next

Even a word at the very end is not enough on one partial: the live text has to stay that way.

## Step 3 · One second without new live text

> **In one line:** The end word at the end starts a one-second timer; any new live text clears it, and the timer firing stops the recording like the shortcut does.

- The live line changes: `hello world over` (`armed`), the same text at `0.5 s` (`armed · 0.5 s`), `hello world over there` (`cleared`), `hello world over` (`armed again`), then `1 s → stop`.
- The timeline under it marks `0 s`, `0.7 s`, `1.3 s` and `2.3 s`. The last wait is drawn as a one-second bracket and ends in `STOP`.

### The watch

The recording loop receives each live partial. When the text changes, it clears any running end-word timer and, if the new text ends with the word, arms a new timer for `cfg.EndWordPause`. Any later partial that differs clears that timer; if the timer fires first, `r.stopRecording()` runs, the same path as pressing Stop (`Voxt/internal/session/run_listen.go:280-308`). Only real live text is watched: `update.candidate` partials are skipped on arrival (`run_listen.go:277-280`).

The pause is measured by the live text standing still, not by the microphone going quiet. That is why a noisy room cannot hold the timer open, and why the public `TestEndWordLaterPartialClearsStopTimer` sends `hello again` after `hello over` and expects no stop (`Voxt/internal/session/endword_test.go:117-152`).

### The numbers on the stage

| marker | meaning |
| --- | --- |
| `0 s` | `hello world over` arrives; the wait starts |
| `0.7 s` | `hello world over there` arrives; the wait is cleared |
| `1.3 s` | `hello world over` arrives again; a fresh wait starts |
| `2.3 s` | one second with no change; the recording stops |
| `1,000 ms` | `DefaultEndWordPause` (`session.go:381`) |

The timeline is a constructed example; the rule and the 1-second default are public. The real timer uses `Config.AfterFunc`, which the test swaps for a fake clock (`endword_test.go:83-90`).

### Not on the stage

The early result and any head start are not drawn. The step is only about stopping; the next step shows what happens to the word.

### Next

The recording stops; in a streaming model's text the word itself does not appear. A batch model keeps it (Step 4).

## Step 4 · Gone from the result and Retry; live models only

> **In one line:** A streaming session removes the end word and the punctuation before it from the final text and from Retry; a model that reads only after the stop has no live text, so its setting is hidden and the word stays.

- The streaming panel shows `hello world, over.` going to `hello world` in both the result and Retry.
- The batch panel shows the word row as `hidden: no live text`, and the same input stays `hello world, over.` in the result.

### Where the removal happens

The session strips the word when it takes the Final (`Voxt/internal/session/run_listen.go:542`), the Retry path strips it again with the same `withoutEndWord` (`Voxt/internal/session/retry.go:184`), and the early head start strips it before reuse (`Voxt/internal/session/headstart.go:214`). Because `endWord()` is empty for a model that does not stream, those strips do nothing there and the settings row is not built (`Voxt/internal/session/endword.go:14-21`, `Voxt/feature_view_state.go:246-248`).

The removal takes the word and any delimiter before it, so `hello world, over.` becomes `hello world`, not `hello world,` or `hello world ` (`withoutEndWord`, `endword.go:48-63`).

### Not on the stage

The stage draws Transcribe only. The same session loop serves Translate and Rewrite (`Voxt/docs/behavior.md` §5.34); the appendix does not redraw their flows. Streamed live text on the stage is a constructed line; the removal rules are the public tests' inputs.

### Next

The streaming result and Retry now drop the word; a batch model keeps it. Chapter 29 Step 1 follows what the menu bar shows while a session runs: the microphone icon gains a Recording dot and Start turns into Stop.
