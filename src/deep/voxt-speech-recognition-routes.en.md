## Step 1 · One recording takes one recognition route

> **In one line:** The selected speech service turns Chapter 3's processed sound into text; the other two candidate routes do not also receive the recording.

### On the stage

- The blue box is the same processed recording. This constructed one-second example uses Chapter 3's 16 kHz, mono, PCM16 LE format and contains 32,000 bytes.
- `ASR` means automatic speech recognition: sound goes in and text comes out.
- The three routes are alternatives, not three consecutive stations: local Omni, macOS system dictation and a configured ASR API.
- This example selects route 1: its card is marked `selected in this example`, and the other two cards are marked `receives nothing`, because a session hands the recording to exactly one provider. On desktop the two unselected route links turn dashed and lose their arrowhead, so only route 1 keeps a delivery arrow; the phone layout draws no route arrows and marks the selection with the card labels only.
- Local Omni starts a model server on this Mac and talks to it through `127.0.0.1`, an address that refers to this machine.
- System dictation uses macOS's built-in `SFSpeechRecognizer` through Chapter 2's helper. It is not another download in Voxt's model catalogue.
- A configured ASR API can be remote. This example places it outside the Mac; an API at `127.0.0.1` is local too.

### Formula

$$
B=R\times C\times T
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $B$ | Bytes in this PCM recording | Calculated in this step |
| $R$ | Samples per second | Chapter 3 and `asr.SampleRate`, 16,000 |
| $C$ | Bytes per sample | Chapter 3's PCM16 LE, 2 bytes |
| $T$ | Recording duration | This step's constructed 1 second |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| PCM bytes per second | $16{,}000\times2$ | 32,000 bytes |
| One-second recording | $32{,}000\times1$ | 32,000 bytes |

The 32,000 bytes exclude a WAV header. They show how much sound data must move, not measured recognition time or network traffic.

### Selection and data boundaries

After the session resolves the selected ASR provider, it gives this recording only to that provider. Local Omni and system dictation use a model server on this Mac and the helper respectively. A remote service uses its configured endpoint, model and authorization. Remote endpoints require `https://` or `wss://`; loopback is the exception.

This step does not compare recognition quality or claim system dictation supports every language. Opening a stream fails when macOS lacks an on-device model for the language or Speech Recognition permission.

Starting on demand means the first recognition waits for the model server to become ready; the public startup lineage and its measured numbers live in the deep dive of Chapter 11 Step 4.

### Next

The route decides who receives the sound. Next, a service that only accepts a whole recording receives one WAV after speaking stops and returns final text.

### Sources

Public baseline: <code>sglang-omni@0e641996a0<wbr>c269601d03f1cb29<wbr>d3f46d7cb345a6</code>; paths are relative to that repository.

- ASR input format and local or remote providers: `Voxt/internal/asr/asr.go:1-20,31-76`.
- Local Omni's loopback server and startup: `Voxt/internal/omni/doc.go:1-5,29-48`.
- System dictation and language or permission failures: `Voxt/internal/dictation/dictation.go:1-12,31-58`.
- Remote service setups and presets: `Voxt/internal/providers/speech.go:27-75,158-193`.

## Step 2 · File recognition waits for the stop

> **In one line:** A file transcriber receives the whole recording after the stop; this OpenAI-compatible example wraps PCM as WAV, uploads it and returns final text.

### On the stage

- The blue bars are a constructed speech waveform from 0 to 3 seconds. The orange line at 3 seconds is the stop; no final text appears before it.
- The stage keeps one card. After the stop, that card's waveform gains a 44-byte header and becomes the WAV file; after the single upload, the same card shows the final text instead of three unrelated boxes.
- A `FileTranscriber` receives one complete recording and returns a `Result`, rather than emitting drafts while the speaker talks.
- The WAV example contains PCM sound and a 44-byte header. The header describes the format; it is not 44 extra bytes of sound.
- `final` is the text that counts as the recognition result. Orange marks the stop and final result.
- This example makes one upload and returns “Good morning.” The model determines real text; this sentence is constructed.

### Formula

$$
W=T\times R\times C+H
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $W$ | Total WAV bytes | Calculated in this step |
| $T$ | Recording seconds | This step's constructed 3 seconds |
| $R$ | Samples per second | Step 1, 16,000 |
| $C$ | Bytes per sample | Step 1, 2 |
| $H$ | WAV header | `asr.WAV`, 44 bytes |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| PCM sound | $3\times16{,}000\times2$ | 96,000 bytes |
| Total WAV size | $96{,}000+44$ | 96,044 bytes |

The 96,044 bytes cover only the WAV file. The actual upload also contains multipart boundaries and fields such as the model name, so the file size is not the whole HTTP request size.

### Selection rule and scope

The session first checks whether the selected provider implements `Streamer` with `Caps().Stream`. If not, it uses this step's `FileTranscriber` branch. `prepare` supplies processed PCM; the request also carries the language, dictionary hints, context and upload limit.

The OpenAI-compatible client wraps PCM with `asr.WAV`, then makes one multipart upload to `/audio/transcriptions`. Other file providers can use their own formats; the 44-byte calculation applies only to this WAV example. Steps 4 and 5 cover recordings above an upload limit.

### Next

A whole-file upload is simple but produces no text until the stop. Next, a streaming service supplies changeable drafts during speech and a final result afterwards.

### Sources

Public baseline: same as Step 1.

- File interface and request: `Voxt/internal/asr/asr.go:59-76,101-105`.
- Session's streaming-first and file-fallback branches: `Voxt/internal/session/run_audio.go:18-22`; `Voxt/internal/session/run_listen.go:399-418`.
- WAV's 44-byte header and PCM wrapping: `Voxt/internal/asr/audio.go:27-49`.
- OpenAI-compatible upload and PCM-to-WAV conversion: `Voxt/internal/asr/openai/openai.go:1-5,101-129`.

## Step 3 · Streaming drafts are replaced

> **In one line:** A streaming recogniser supplies the whole current draft during recording; each draft replaces the last, and final text is the result that counts.

### On the stage

- A `Streamer` accepts sound and returns text before recording has finished.
- The one live-draft box holds this example's three `Send` calls. After some audio, the recogniser can emit `EventPartial`, shortened to “draft” on the stage; each new draft replaces the whole text in that same box.
- “Good” → “Good mor” → “Good morning” are three successive whole drafts, not three parts to concatenate. Each contains or revises the previous hypothesis.
- This example only adds characters; a real model can also change words already shown, so a draft is not final.
- `Finish` follows the stop. `EventFinal` supplies the result in orange, replacing the draft inside that same box; no second draft or result box appears.

### Formula

$$
N=S+1
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $N$ | Calls to the stream in this example | Calculated in this step |
| $S$ | `Send` calls during recording | This step's constructed 3 |
| $1$ | One `Finish` at the stop | The ending branch in `run_audio.go` |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Total calls in this example | $3+1$ | 4 calls |
| Drafts in this example | One after each `Send` | 3 drafts |

Real send counts depend on recording length and frame size, and a provider need not emit a draft after every send. Three fixed sends make replacement visible; they are not a performance measurement.

### Protocol and scope

The session uses this route only when the provider implements `Streamer` and declares `Caps().Stream`. Its writer sends audio during recording and calls `Finish` afterwards. Its event reader stores each `EventPartial` in the current snapshot; `EventFinal` or `EventError` terminates the stream.

A partial is the whole current hypothesis, not a delta. Draft timing and content vary by provider. This step explains the shared protocol, not a one-second cadence or every local Omni detail.

### Next

Streaming can revise drafts while listening. An oversized file upload must first be split; the next step shows how the cut avoids the middle of a word.

### Sources

Public baseline: same as Step 1.

- Streaming capability check: `Voxt/internal/session/run_audio.go:18-22`.
- `Finish` and partial, final or error events: `Voxt/internal/session/run_audio.go:176-225`.
- Stream interface and event contract: `Voxt/internal/asr/asr.go:107-177`.

## Step 4 · Split oversized audio at a quiet place

> **In one line:** When a file upload exceeds its limit, `SplitPCM` finds the quietest 100 ms in the current piece's last quarter and cuts inside a pause.

**Version bridge.** This chapter pins `sglang-omni@0e641996a0c2`, and the stage keeps that snapshot: `SplitPCM` walks its 100 ms windows on a 50 ms grid from the limit backward and compares with a strict `<`, so the first window scanned wins a tie — 8.7 s at energy 9 beats 8.6 s at 9 — and the cut is the winner's middle, 8.75 s. Current `origin/main` cuts with `vad.Quietest` instead (`Voxt/internal/vad/cut.go:29-47`, since `8d752b6622`, 2026-12-08): it slides the same 100 ms window forward one sample at a time from the search range's start (`cut.go:39-45`), keeps the first window on a tie with the same strict `<`, and cuts at that window's middle (`Voxt/internal/asr/split.go:26-33`). On the public ten-second fixture that first fully quiet window starts at 8.5 s, so the current cut is 8.55 s, not the pinned 8.75 s; the six representative probes drawn above sit on the pinned 50 ms grid and say nothing about the sample offsets between them. The stage, caption and numbers below keep the snapshot's 8.7 s and 8.75 s; 8.55 s is what current code cuts and is not drawn.

### On the stage

- This example comes from a public test: ten seconds of sound, a nine-second per-piece limit and a 300 ms pause at 8.5 seconds.
- The blue region is the last quarter of the nine-second budget, from 6.75 through 9 seconds. Restricting the search to this region prevents a very short first piece.
- The lower chart shows six representative 100 ms probes, not every real window. The real scan advances by `win/2` = 50 ms, so after 8.9 s the next window starts at 8.85 s; the stage picks six probes to make the scan visible. Energy is a loudness score (the code sums squared PCM samples), so a lower number is quieter. The probe positions and their energies are constructed.
- The stage reveals one probe per phase, right to left. The first is `8.9` s (energy 26), the best so far; `8.7` s (energy 9) is lower and becomes the new best; `8.6` s ties at 9, but it was scanned later, so the tie keeps `8.7`; `8.2` s (18), `7.6` s (33) and `6.9` s (61) are all higher, so the best stays `8.7`.
- The cut is the winning window's middle, `8.7 + 0.1/2 = 8.75` s, inside the 8.5–8.8 s pause. Orange marks the chosen window and the cut.
- The final phase drops the chart but keeps the chain `best 8.7–8.8 s → cut 8.75 s → 2 pieces` and the two competing energies above the rows: `8.7` s with energy 9 wins, and `8.6` s also scores 9 but was scanned later, so the tie keeps `8.7`.
- Two pieces result. The remainder starts at the cut, so no sound is copied or lost; both pieces fit the nine-second limit.
- At the cut the same waveform bars move into two rows: the bars before the cut become piece one and the bars after it become piece two. The dashed line is the one cut both rows share.

### Formula

$$
L=\frac{M}{4},\qquad S=M-L=\frac{3M}{4}
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $L$ | Search-range duration | Last quarter of the current piece's limit |
| $M$ | Maximum current-piece duration | Test's nine-second PCM allowance |
| $S$ | Search-range start | $M-L$ |

The implementation works in bytes, not seconds. This test's PCM has a fixed byte rate, so the stage shows equivalent times. Its quiet window is $R/10\times2$ bytes; at 16 kHz and PCM16, that is exactly 100 ms.

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Search-range length | $9/4$ | 2.25 seconds |
| Search-range start | $9-2.25$ | 6.75 seconds |
| Pause range | $8.5$ through $8.5+0.3$ | 8.5–8.8 seconds |
| Representative probes | six 100 ms windows; real step is 50 ms | 6 probes |
| Best start time | lowest energy in the chart | 8.7 s |
| Best window | $8.7$ through $8.7+0.1$ | 8.7–8.8 s |
| Cut | $8.7+0.1/2$ | 8.75 s |
| Tie at energy 9 | 8.6 s and 8.7 s both 9 | keep 8.7 s (scanned first) |
| Resulting pieces | Public test assertion | 2 pieces |

The six probe positions and energies are constructed to make the scan and the tie visible; the 100 ms window, the 50 ms step (`end -= win/2`), the last-quarter restriction, the strict `<` comparison and the scan direction are pinned in `SplitPCM`.

Without a pause, the code still cuts at an allowed boundary rather than extending a piece indefinitely. Once the remainder fits, the loop stops and that remainder becomes the final piece.

### Actual uploads and scope

`TranscribeInPieces` compares the 44-byte WAV header plus PCM against the upload limit. When splitting is needed, it subtracts those 44 bytes from the PCM allowance. A smaller user limit wins. Step 2's WAV calculation therefore affects how much sound fits here.

These are file-upload pieces created after the stop, not the streaming frames in Step 3 or a universal provider policy. Other formats and recordings already within the limit go through as one request.

### Next

The split preserves all sound and makes each piece uploadable. Next, the pieces are recognised in order and their text is joined in the same order.

### Sources

Public baseline: same as Step 1. The version bridge above names both sides: pinned `0e641996a0c2` and the current cut's commit `8d752b6622`.

- Last-quarter search, 100 ms quiet window and split loop at the pin: `Voxt/internal/asr/split.go:12-45`.
- Current per-sample forward scan (`off` advances one sample) and its strict `<` tie rule: `Voxt/internal/vad/cut.go:29-47`, loop at `:39-45`; current call site: `Voxt/internal/asr/split.go:26-33`. The 8.55 s result was measured by running the current `SplitPCM` and `vad.Quietest` on the public fixture (same code at `origin/main@44ce1393c9`).
- Ten-second, nine-second-limit and 8.5-second-pause test: `Voxt/internal/asr/split_test.go:13-33`.
- WAV-header allowance and piece-transcription entry: `Voxt/internal/asr/split.go:47-65`.

## Step 5 · Join piece text in recording order

> **In one line:** Pieces are recognised one at a time and non-empty results go to `JoinText` in order; English receives a space, while scripts such as Chinese do not gain a forced space.

### On the stage

- Piece one returns “Good” before piece two returns “morning.” The code waits for each result before starting the next, so recognition cannot reorder them.
- The same two waveform rows from Step 4, split at the same cut into the same two bar sets, are the two pieces; each row's bars turn into its own text in place; both texts then move into the join bar below, which repeats them as `Good` plus one inserted space plus `morning.`, then shows the joined text `Good morning.` The final frame keeps each piece labelled in its row (`PIECE 1 · 0 s → pause · “Good”`, `PIECE 2 · pause → 10 s · “morning.”`), so the two source texts stay readable after the move. The space between them is the one inserted space.
- `JoinText` combines non-empty text in recording order. It does not reorder the words or recognise the audio again.
- English uses spaces between words, so this boundary receives one space and becomes “Good morning.”
- Orange marks the joined text. It is the file recognition's final text, not a replaceable streaming draft from Step 3.

### Formula

$$
J=p_1\mathbin{\oplus_s}p_2
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $J$ | Joined text | `JoinText`'s return value |
| $p_1$ | First piece's non-empty text | This example's “Good” |
| $p_2$ | Second piece's non-empty text | This example's “morning.” |
| $\oplus_s$ | Concatenate with a boundary-dependent separator | `JoinText`; here $s$ is one space |

The separator is not always a space. No extra space is inserted next to Chinese, Japanese, Korean or other listed scripts written without spaces, or full-width punctuation. Existing whitespace is not duplicated.

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Non-empty text parts | Step 4's two pieces each return one | 2 parts |
| English boundaries | $2-1$ | 1 boundary |
| Inserted spaces | One at this English boundary | 1 space |
| Joined text | $\text{Good}+\text{space}+\text{morning.}$ | Good morning. |

A piece whose trimmed result is empty never enters `texts`, so it creates no extra separator. The remaining non-empty results stay in recording order.

### Errors and scope

If any piece returns an error, `TranscribeInPieces` returns that error immediately rather than presenting earlier pieces as a complete success. On success it also accumulates duration and keeps language and model information; the stage only shows text joining.

This is the file-upload `TranscribeInPieces` route. Local Omni has separate `joinParts` and live-piece behavior, so this English-space example is not a universal text-processing rule.

The pieces exist because recognizing a long recording in one pass is slow and memory-heavy. Step 6's deep dive keeps the public segmented-recognition lineage and its measured numbers.

### Next

The file route has now split and rejoined its recording. Next, return to local Omni from Step 1 and see why a full Final follows its live drafts.

### Sources

Public baseline: same as Step 1.

- Ordered recognition, blank omission, error return and joining: `Voxt/internal/asr/split.go:47-80`.
- English spaces and scripts without spaces: `Voxt/internal/asr/split.go:83-107`.

## Step 6 · Local Omni follows drafts with a Final

> **In one line:** Local Qwen3-ASR previews about every second; with `LiveResult` off, the stop runs a Final over the whole recording. A three-second clip completes no 8-second encoder window, so the Final still decodes its audio and only takes the preview text as a guess to check; on 93 clips of 2–38 s, guess plus window reuse cut the Final mean from 535 to 290 ms on an M4 with Qwen3-ASR 1.7B 8-bit and DFlash, no dictionary.

### On the stage

- This step covers only local Omni from Step 1, using Qwen3-ASR's default `LiveResult: false` route. It does not apply these details to every ASR provider.
- The first decode starts about 100 ms after audible sound, then updates about once per second. The starting point is detected audible sound, not the hotkey press.
- This constructed recording again says “Good morning” for three seconds. Its three drafts appear at 0.1, 1.1 and 2.1 seconds; they are previews, not three final results. One text box holds them: each preview replaces the text in that same box.
- At the three-second stop, orange Final recognises the complete recording and supplies the result in the same box, now the finished sentence “Good morning.” (the preview had no closing period). Step 3 established that drafts can change; the new fact here is the default local route's final full listen.
- The last two phases show what the preview can and cannot save. The default Final re-reads all three seconds. A three-second clip completes no 8-second encoder window, so no encoded audio or KV is reused: the Final decodes the audio again and only takes the preview text as a guess it checks token by token. The 535 to 290 ms pair is a separate public measurement on an M4 MacBook Air with Qwen3-ASR 1.7B 8-bit and DFlash, 93 clips of 2–38 s, no dictionary; 290 ms is guess plus window reuse, not window reuse alone (guess only was 15% faster, window reuse only 30% faster).

### Formula

$$
t_i=t_0+0.1+i\times1\quad(i=0,1,2)
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $t_i$ | Time of preview $i+1$ in this example | Constructed from the public cadence |
| $t_0$ | First audible-sound time | Set to zero in this example |
| $0.1$ | Initial decode delay in seconds | `FirstDecode = 100 ms` |
| $1$ | Later decode interval in seconds | `DecodeInterval = 1 s` |
| $i$ | Zero-based preview index | This example's 0, 1 and 2 |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| First draft | $0+0.1+0\times1$ | About 0.1 seconds |
| Second draft | $0+0.1+1\times1$ | About 1.1 seconds |
| Third draft | $0+0.1+2\times1$ | About 2.1 seconds |
| Final input, no reuse | Stop time minus recording start | The whole 3 seconds |
| Final mean, no dictionary, before | public #4589, 93 clips of 2–38 s, mean | 535 ms |
| Guess only, no dictionary | $535 \times 0.85$, from the PR's guess-only 15% cut | about 455 ms |
| Window reuse only, no dictionary | $535 \times 0.70$, from the PR's reuse-only 30% cut | about 375 ms |
| Guess + window reuse, no dictionary | public #4589, 93 clips of 2–38 s, mean | 290 ms |
| Guess + window reuse speedup | $535\div290$ | about 1.8× |

These times describe scheduling, not measured recognition latency. Audible-sound detection, server queues and model speed all affect when real drafts appear. The 535 and 290 ms rows are the public mean over 93 clips of 2–38 s on the same M4 setup, not this three-second example; 290 ms is the guess-plus-reuse row.

### Why preview failure need not lose Final

`Send` queues audio for the preview and also appends PCM to `s.audio`. A late or failed preview can stop while the audio needed by Final remains. Default `Finish` starts `finalPass`, whose success emits `EventFinal` last.

For long recordings with pieces already finalised in the background, Final recognises only the remaining tail and joins it with those pieces. This short example has no such pieces, so its input is the whole three seconds. With `LiveResult` enabled, eligible realtime text can become the result directly, with fallback after failure; the main stage does not expand that optional switch.

Listening to the whole recording again is exactly the repeated work that chapter's public prefill-and-reuse record attacks; those PRs, measurement setups and boundaries sit in this page's “What this chapter leaves out, and why”.

### Why reuse removes that work

Only a completed 8-second encoder window can be reused; a three-second clip completes none, so the Final re-decodes its audio. What a short clip still offers is the preview text as a guess the Final checks (#4650) and, with a dictionary, the dictionary prefill; neither is a saved encode. #4707 reuses encoder and KV caches only during realtime segment finalization; the default authoritative HTTP Final is unchanged. On the public #4589 run — an M4 MacBook Air, Qwen3-ASR 1.7B 8-bit with DFlash, 93 clips of 2–38 s, no dictionary — Final 535 → 290 ms without a dictionary is the guess-plus-window-reuse row; 643 → 304 ms with 30 prompt terms and 2769 → 382 ms with 463 terms are background-prefill-plus-guess rows. Guess alone cut 15% and window reuse alone cut 30%, so the 290 ms row needs both. #4593 measured 8 long segments at 1262 → 716 ms (1.76×) without a dictionary and 3618 → 879 ms (4.12×) with 463 terms. On the stage, 535 and 290 ms are the no-dictionary guess-plus-reuse row.

These are public measurements, not the pinned baseline. #4589's 290 ms row is guess plus window reuse over 93 clips of 2–38 s on an M4 MacBook Air with Qwen3-ASR 1.7B 8-bit and DFlash, no dictionary; the measurement head is not listed separately and two rounds are mixed. A real long-recording app and repeated loudness changes were not tested; #4650 still says `Performance validation is pending`. The stage draws one three-second example and one no-dictionary guess-plus-reuse row, not the whole record.

### Next

Step 6 said the Final checks the preview text as a guess; the next step opens that check: one prompt pass compares the target's own picks with the guesses, keeps the matching prefix, trims the first miss and continues from its own pick.

### Sources

Public baseline: same as Step 1.

- 100 ms first decode and one-second interval: `Voxt/internal/omni/models.go:157-166`.
- `Send` stores Final audio and queues the preview: `Voxt/internal/omni/live.go:221-265`.
- Default `Finish` starts Final: `Voxt/internal/omni/live.go:368-393`.
- Final tail, joining, final event, and the preview text hint: `Voxt/internal/omni/live_final.go:11-18,39-56,80-82`.
- `LiveResult` switch: `Voxt/internal/settings/settings.go:163-167`.
- Reuse needs a complete encoder window and checks preview text as guesses: `sglang_omni_mlx/native/src/qwen3_asr/qwen3_asr_transcriber.cpp:335-468,534-629`; window size `sglang_omni_mlx/native/src/qwen3_asr/qwen3_asr_model.cpp:274-278` at 10 ms per frame (`sglang_omni_mlx/native/src/common/audio.h:15`).

The public segmented-recognition, prefill and reuse records, with their negative results, sit in this page's “What this chapter leaves out, and why”; this step stays on preview and Final.

Public reuse lineage and measurements: #3780 → #4182 (realtime refresh reuse) → #4589 (Final reuse measurement) → #4650 (verified guesses) → #4707 (encoder and KV reuse in realtime segment finalization), with their kept open items in this page's “What this chapter leaves out, and why”.

## Step 7 · One prompt pass checks guessed tokens

> **In one line:** A short list of guessed tokens rides with the prompt in one forward pass; the target model compares its own next-token picks with the guesses from left to right, commits each guess as soon as it matches, trims the unmatched suffix, and continues from its own pick at the first mismatch.

### On the stage

- This step stays on local Qwen3-ASR and expands Step 6's sentence that the Final checks the preview text as a guess token by token. The stage's constructed example runs **without DFlash** (`qwen3_asr_transcriber.cpp:360-404`): the target checks the guesses directly. To keep the two ideas apart: `draft` in Steps 3 and 6 means the changeable streaming preview text; DFlash is a separate helper model that proposes token blocks for the target to verify. The same prompt-pass check also runs on the DFlash path when guesses ride in the prompt (`dflash_draft.cpp:246-284`), and when a refresh carries retained text as guesses the realtime setup assigns `guessed_token_ids` before a refresh decode (`realtime.cpp:194-216`); after that check, DFlash proposes and verifies blocks (`dflash_draft.cpp:297-351`), which the stage does not draw.
- The example is constructed: one prompt, then three guessed tokens `Good`, `morning`, `.`. Every word is one token in this example. Blue marks the prompt and guesses; orange marks the target's own picks and the committed guesses; red marks the first miss and the dropped guess.
- The target model is the one that writes the Final text. A guess is a token it is asked to check before selecting the guess itself. In one `prompt pass` the prompt and all three guesses go through the model together.
- The target picks its own next token at each of those positions: after the prompt it picks `Good`, after guess 1 it picks `morning`, and after guess 2 it picks `!`. These three picks are the three checks shown under the guesses; the code also computes one more pick after the last guess, used only when every guess matches.
- The compare loop runs left to right. When pick 1 matches guess 1 (`Good`), the loop commits `Good` inside the loop body and then increments `accepted_count` to 1; when pick 2 matches guess 2 (`morning`), it commits `morning` and increments `accepted_count` to 2; pick 3 (`!`) does not match guess 3 (`.`), so the loop stops at the first miss without committing anything for it. Guesses after a miss are never accepted or committed. On the stage, phase 2 shows `Good` committed, phase 3 shows `morning` committed, and both commits stay visible through phase 4.
- After the loop, phase 5 on the stage trims the saved model positions for the unmatched suffix: 3 guessed slots minus 2 accepted = 1 slot removed. The saved positions now hold only the prompt and the two committed guesses; the unmatched `.` is dropped. Phase 5 does no commit; the two commits already happened during phases 2 and 3.
- In the path without DFlash shown on the stage, the target's own pick at that index, `predicted[accepted_count]` = `!`, becomes the next token. If it is a stop token, the decode finishes; otherwise plain decoding continues from `!`. The DFlash path uses the same prompt-pass check but then enters block proposal and verification, which the stage does not draw.

### Formula

$$
a=\max\{k\in[0,n]:P_i=g_i\ (i<k)\}
$$

$$
\text{trim}=n-a,\qquad \text{next}=P_a
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $n$ | Number of guessed tokens | This example's 3 guesses; `guessed_count` |
| $g_i$ | Guess $i$, counting from 0 | This example's `Good`, `morning`, `.` |
| $P_i$ | Target's own next-token pick at the position that checks guess $i$: after the prompt for $i=0$, after guess $i-1$ for $i\ge1$ | `predicted` from the prompt pass; code slices logits from `length - guessed_count - 1` |
| $a$ | `accepted_count`: how many guesses matched from the start | The loop's `accepted_count` |
| $\text{trim}$ | Saved positions removed | `cache.Trim(guessed_count - accepted_count)` |
| $\text{next}$ | Next token after the accepted prefix | `predicted[accepted_count]` |

The prompt pass concatenates the prompt embeddings and the guess embeddings (`qwen3_asr_transcriber.cpp:372-377`), runs one forward pass, and takes `argmax` over the logits from the last prompt position through the last guess (`:379-384`). The compare loop commits each matching guess inside the loop and increments `accepted_count` (`:386-392`); the trim follows the loop (`:393-395`). `next_token` is `:396-397`, followed by plain decoding at `:400-403` in this path without DFlash.

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Guesses | Constructed: `Good`, `morning`, `.` | 3 |
| Target picks after prompt, guess 1, guess 2 | Constructed: `Good`, `morning`, `!` | 3 picks |
| Matches | `Good = Good`; `morning = morning`; `! ≠ .` | 2 matches, then first miss |
| `accepted_count` | $a$ | 2 |
| Trimmed slots | $3-2$ | 1 slot |
| Remaining saved positions | 1 prompt + 2 kept guesses | prompt + 2 |
| Next token | $P_2$ | `!` |

The prompt, tokens, picks and counts are constructed. The single prompt pass, left-to-right comparison, commits as each guess matches, and trim are the pinned code's; the plain-decoding continuation drawn on the stage is the path without DFlash (`qwen3_asr_transcriber.cpp:400-403`), while the DFlash continuation is the block loop below. No measured DFlash latency is drawn on the stage.

### DFlash and the public numbers

The DFlash path is separate from the streaming preview draft: DFlash is a helper model that proposes token blocks for the target to verify. When guesses ride in the prompt, DFlashDraft::Decode checks them with the same prompt-pass check (`dflash_draft.cpp:246-284`). In this path the target's next pick becomes the anchor, and the loop then proposes a block and verifies it the same way: compare the target's predictions with the proposed tokens in order, commit the matching prefix plus the target's next prediction, and trim the cache to the accepted positions (`dflash_draft.cpp:297-351`). The stage labels its example as running without DFlash so its plain-decoding line is not read onto DFlash; in the pinned transcriber, the path without DFlash runs these guessed-token checks when a refresh supplies guesses (`qwen3_asr_transcriber.cpp:360-404`).

The public #3285 DFlash measurements are in this chapter's notes (the "What this chapter leaves out, and why" panel). They are two separate samples: a 392-clip decode-throughput table, and a kept negative on a different 18-minute single chunk where the draft was slower. The benchmark tables are not bound to an exact measurement SHA, and the two samples do not merge into a universal speedup; the stage does not draw either number.

### Next

The guessed-token check can still fail later. The next step shows a Final that fails after the stop and how the session keeps the preview it already had.

### Sources

- Guessed-token prompt pass, compare, trim and next token: `sglang_omni_mlx/native/src/qwen3_asr/qwen3_asr_transcriber.cpp:360-404` at public `sglang-omni@42b5b8cc1a`.
- Retained text as guessed tokens on a refresh: `sglang_omni_mlx/native/src/qwen3_asr/realtime.cpp:194-216`.
- DFlash prompt pass checking the same guesses and block verification: `sglang_omni_mlx/native/src/common/dflash_draft.cpp:246-284,303-351`.
- Public DFlash measurement record and its separate kept negative: PR #3285 in this chapter's notes.

## Step 8 · A failed Final keeps the preview text

> **In one line:** The same 3-second recording, but its Final fails after the stop. The session keeps the last preview, shows a warning, and sends that text on to cleanup instead of dropping it.

### On the stage

- The recording has stopped, and the same live text box still holds its last preview, `Good morning`, from Step 6.
- The stop starts a Final pass, and that Final fails (`final error`). The session does not clear the box: the preview stays, and its label ends at `PREVIEW KEPT · FINAL FAILED`.
- The box keeps the preview and shows a `WARNING`; the text goes on to cleanup. Nothing is dropped and nothing is silently passed off as a clean result.

### In code · not drawn

- The kept text is the stream's `Salvage()` when it reports one, else the last snapshot partial (`salvage`, current `run_listen.go:556-565`).
- A kept result ends `Done` with a degraded ASR problem: `degraded` is the code's word for "the Final failed, so the older preview is used under a warning" (`asrDegraded`, current `run_listen.go:538-540`).
- A break while the recording is still running is a different path: it ends `Failed` with nothing pasted (current `run_listen.go:270-275`; public test `TestFailures`, "stream breaks while recording", current `session_test.go:387`).

### Derived · not drawn

| Case | Calculation | Result |
|---|---|---:|
| Kept text | `Salvage()` if the stream reports it, else the last snapshot partial | `Good morning` |
| Kept result | Non-empty kept text plus a degraded ASR problem | `Done`, warned, cleaned and inserted |
| Empty kept text | `Salvage()` and the partial are both blank | `Failed`, nothing pasted |
| Stream reader will not stop | `stopStreamReader` fails after salvage | `Failed` (`ProblemInternal`), nothing pasted |

The public test `TestASRFallback` covers a failed Final, a timeout, and a stream that salvages its own pieces (current `recovery_test.go:39-49`).

### Pinned baseline and current source

The chapter's other steps stay pinned at `sglang-omni@0e641996…`. On that revision the same behavior held: the recording loop ended failed on a stream error (`run_listen.go:235-240`), salvage ran only after the stop (`run_listen.go:342-385`), and the degraded result formed only when the kept text was non-empty (`run_listen.go:426-436`). Current `origin/main@150d01265e9b` keeps that rule and adds one more failure boundary: after salvage, a stream reader that will not stop also ends `Failed` before the degraded result (`run_listen.go:482-485`).

### Next

On this degraded path, the kept preview goes on to cleanup. The next step starts a new constructed successful run to show the raw text the next chapter receives; that run's Final succeeds, so its text keeps the closing period the kept preview lacked.

### Sources

Pinned baseline `sglang-omni@0e641996a0c269601d03f1cb29d3f46d7cb345a6`; re-verified against current `origin/main@150d01265e9ba1b2e2b39b748a2f77b86a28950d`.

- Current recording-loop failure: `Voxt/internal/session/run_listen.go:270-275`.
- Current salvage call and `salvage`: `Voxt/internal/session/run_listen.go:479-480,556-565`.
- Current stream-reader failure after salvage: `Voxt/internal/session/run_listen.go:482-485`.
- Current degraded-or-failed result: `Voxt/internal/session/run_listen.go:533-540`.
- Current public tests: `Voxt/internal/session/session_test.go:387`; `Voxt/internal/session/recovery_test.go:39-49`.
- `Salvager` interface: `Voxt/internal/asr/asr.go`.
- Pinned baseline lines: `run_listen.go:235-240,342-385,426-436`.

## Step 9 · Recognition hands over raw text

> **In one line:** The selected ASR route returns one recognized result, which the session stores in `Snapshot.Raw`; language-model connection and credentials are questions for the next chapter.

### On the stage

- This step starts a new constructed successful run, separate from Step 8's failed Final. Orange contains the recognition result cleanup receives: this run's Final text, “Good morning.” (Step 8's kept preview had no closing period). It is not three drafts added together or two file pieces left separate.
- “Raw text” means recognized wording before language-model cleanup. It does not mean raw PCM audio.
- `Snapshot.Raw` is the session field that stores this text. The code also trims surrounding whitespace and removes a configured end word; this sentence has neither, so it remains unchanged.
- The dashed blue box asks the next chapter's questions: what else the language model receives and where its API key lives. A language model organises the wording; this chapter has not performed that cleanup.

### Formula

$$
R=\operatorname{withoutEndWord}(\operatorname{trim}(F),w)
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $R$ | Raw recognized text passed onward | `raw` in <code>run_<wbr>listen.go</code> |
| $F$ | Provider's final text on the successful path | This example's “Good morning.” |
| $w$ | Configured end word | Session settings; absent in this example |
| `trim` | Remove surrounding whitespace | <code>strings.<wbr>TrimSpace</code> |
| <code>without<wbr>End<wbr>Word</code> | Remove the configured end word | The same call in <code>run_<wbr>listen.go</code> |

The actual code first applies `inScript` for text direction, then performs this pipeline. That representation handling does not call a language model to polish the text.

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Candidate routes in Step 1 | Local, system and configured API | 3 routes |
| Active recognition route | Choose one per recording | 1 route |
| Raw-text result | One result for this recognition | 1 result |
| This example's raw text | $F$ has no extra whitespace and no $w$ | Good morning. |

If processing leaves `raw` empty, the session does not pass blank text onward as valid speech; ordinary dictation ends with the no-speech problem. This example is non-empty, so it stores `Raw` and continues.

### Chapter boundary

The chapter has now answered: choose one of three routes; file recognition waits for the whole recording while streaming supplies replaceable drafts; oversized files split at quiet places and join in order; default local Omni follows previews with a Final; one prompt pass checks guessed tokens, keeps the matching prefix, trims the first miss and continues from its own pick; a Final that fails after the stop keeps the preview text as degraded when salvaged text is non-empty and the stream reader stops, while a break during recording still fails.

It has not covered language-model requests, wording cleanup, API-key storage or insertion into another app. The last stage deliberately stops at visible raw text rather than claiming that cleanup has already happened.

### Next

The next chapter starts from `Raw` and examines the context sent to the language-model service, plus its endpoint, model and API-key configuration.

### Sources

Public baseline: same as Step 1.

- Raw-text trimming, end-word removal and `Snapshot.Raw`: `Voxt/internal/session/run_listen.go:438-449`.
- Authorization in ASR requests belongs to the recognition connection: `Voxt/internal/asr/asr.go:9-20,59-76`.
