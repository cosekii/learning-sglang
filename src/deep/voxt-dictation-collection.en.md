## Step 1 · What the benchmark wants

> **In one line:** One benchmark item is three parts that history has fields for: the recording, the recognised text and the delivered text; a successful entry's recording fills only once Keep recordings is on, and a failed or cancelled one may keep temporary retry audio before that. Nothing leaves the Mac until you pack a zip and hand it in.

### On the stage

- One item card with three slots that fill in place: `RECORDING`, `RAW TEXT`, `DELIVERED TEXT`.
- The recording slot shows a waveform and `1 s = 32,000 B`.
- The raw text slot fills with `Good morning`; in this constructed example it is the `final` pass over the whole recording.
- The delivered text slot fills with `Good morning.`; in this example the language model is `applied`, so it is the cleaned text.
- A counter goes `0 / 3` to `3 / 3`; the outer card groups the three parts into one item.
- A line under the card says cleanup is 90 days by default or by count, and can be turned off.
- A dashed box marks that the item stays on this Mac; a small zip box says you send it yourself.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 16 kHz, mono, 16-bit PCM | the recording format, 32,000 bytes per second |
| 32,000 B | one constructed second: 16,000 samples × 2 B |
| 90 days | default cleanup age; `KeepCount` can remove entries sooner, and cleanup can be off |

### In code

The benchmark wants each dictation as a recording, `raw_text` and `result`; history has fields for all three. A successful entry's recording fills only after Keep recordings is on; a failed or cancelled dictation may keep a temporary retry recording before that (`run.go:588-596`: `keepsRecording` is true for `Privacy.KeepAudio`, a recognition failure or a cancellation). The entry keeps `RawText`, `Result` and the recording's file name `Audio` (`Voxt/internal/store/store.go:69-138`). The session writes the recognised text and the delivered text into the same entry (`Voxt/internal/session/run.go:523`). This example is `final`/`applied`; `statuses` also returns `salvaged` when the final pass failed and the recording-time text was kept, and `failed`/`off` when the language model errored or did not run, so the delivered text need not be fully cleaned (`collect-dictations.py:158-172`). Default cleanup deletes the entry with its recording after 90 days; `CleanupOff` disables it and `KeepCount` can remove entries independently of age (`Voxt/internal/settings/history.go:6-37,41-52`). The export is local: the page never uploads, and the person hands in the zip (`Voxt/scripts/collect-dictations.py:1-16`).

### Next

The three parts only exist if recordings were kept. Step 2 turns them on and shows how long an entry lives.

## Step 2 · Turn on the recordings

> **In one line:** History keeps the text of every dictation but no recording of a successful one by default; the Keep recordings switch saves them from that moment on, while a failed or cancelled dictation may keep temporary retry audio even before. Default cleanup removes an entry after 90 days.

### On the stage

- Settings → Privacy: the `Keep recordings` switch moves from off to on.
- The history entry's audio slot changes from `—` to `32,044 bytes (WAV)`: 44 B header + 32,000 B PCM.
- A default-cleanup bar fills from day 0 to a marker at 90 days; a line says other Keep-days or count limits change it.
- A closing line says only Transcribe is collected; Translate and Rewrite stay out.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 32,044 B | one constructed second as a WAV: 44 B header + 32,000 B PCM |
| 90 days | default automatic cleanup (`DefaultKeepDays`); other Keep-days or count limits change it |
| 0 permanent recordings | before the switch, for successful entries and for Voxt 1.x imports; a failed or cancelled dictation may still keep temporary retry audio |

### In code

`Privacy.KeepAudio` decides whether the recording goes with the entry; without it, a failed or cancelled recognition still keeps a temporary recording for Retry, and `AudioUntil` records when that copy expires (`Voxt/internal/session/run.go:561-596`, `Voxt/internal/store/store.go:131-138`). The recording is captured as 16 kHz mono 16-bit PCM, before the high-pass, gain and silence trimming applied to the model's copy (`Voxt/docs/dictation-collection.md`; `Voxt/internal/session/run_audio.go`). Automatic cleanup is on by default: it deletes entries older than `DefaultKeepDays` = 90 days and those past the newest `KeepCount` of their feature (`Voxt/internal/settings/history.go:6-37,41-52`); `CleanupOff` keeps everything, and `KeepDays` can be 365, 180, 90, 30 or 7. Export before an entry and its recording expire. Translate and Rewrite entries are left out of the benchmark (`Voxt/docs/dictation-collection.md`).

### Next

Saved recordings decide which rows are exportable; the script can read the database regardless. Step 3 shows what it reads and which rows it leaves out.

## Step 3 · The script reads, then filters

> **In one line:** The script copies the database into memory without writing to it, keeps only finished Transcribe entries with text and a kept recording, and counts every row it leaves out.

### On the stage

- The database `voxtnew.db` with a read-only lock; it may be open in Voxt while the script runs.
- Five rows queue up, each resolving to `IN` or `skip` with its reason: not Transcribe, imported from Voxt 1.x, not done, no saved recording.
- Counters show `in · 1` and `left out · 4`; the footer says all seven reasons are counted.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 7 | the skip reasons, counted in the order they are tested |

### Derived · not drawn

`asr_status` and `llm_status` are computed by `statuses` and written into `entries.jsonl`; this step does not draw them. `asr_status` is `final` or `salvaged`; `llm_status` is `applied`, `failed`, `off` or `unknown` (`collect-dictations.py:158-172`).

### In code

`snapshot_db` opens the database read-only and copies it into memory through SQLite's backup API; while Voxt runs the WAL is read through its `-shm` index, and after Voxt quits the database is opened immutable (`Voxt/scripts/collect-dictations.py:123-145`). `load_entries` reads `settings:app` for the audio folder and asks `skip_reason` for each row in order: not Transcribe, a `legacy-` id, not `done`, empty `raw_text` or `result`, no audio, a retry-only `audio_until`, a missing audio file (`collect-dictations.py:216-290`). `statuses` turns the ASR and language-model outcome into `final`/`salvaged` and `applied`/`failed`/`off`/`unknown` (`collect-dictations.py:158-172`). Only nonzero reasons print in the summary, and every skipped row is still counted, so no row is silently dropped (`collect-dictations.py:487-491`).

### Next

The kept rows are shown on a page you review. Step 4 covers that page and the zip.

## Step 4 · Pick, pack, send

> **In one line:** A page on `127.0.0.1` lists the entries; you untick what you do not want, type an alias, tick consent to share the recording, text and app info, and press Pack. One zip lands in Downloads for you to send.

### On the stage

- The subtitle stays up from the first phase, before the consent box is ticked: `a prompt you typed is copied as-is: "Preeya", a URL, a key all go`. A prompt is the extra instruction saved in Settings; the settings snapshot copies it word for word, so a name, a web address or a key written in it reaches the zip even though the dedicated fields stay out. `127.0.0.1` is the local address from Ch. 5 Step 2 (the request stays on this Mac), and a `prompt` is the complete instructions and input defined in Ch. 6 Step 3.
- A local page with three entries, each ticked; one is unticked and its row reads `left out · not packed`.
- An alias field (`ljx`) and a consent box (`I agree: recording · text · app info`) are filled; the Pack button reads `Pack · 3 selected` before the untick and `Pack · 2 selected` after it.
- The zip shows `audio/<id>.wav`, `entries.jsonl` and `manifest.json`; the manifest line reads `consent · counts · settings`, the hash line `SHA-256: recordings + entries.jsonl`, the entries line `entries: app · tab · rule · models · timings`, and the settings lines `settings: switches · languages · models`, `custom prompt · scene prompts` and `prompts may differ from an old entry`.
- A last line says the zip leaves out these dedicated fields: selected text, Translate/Rewrite, notes, meetings, the dictionary list, provider addresses, API keys and errors. It then asks where those switches and the copied prompts live, which the next chapter's first step answers.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 to 32 | alias length; letters, digits, `-` and `_` only |
| 3 | zip parts: the recordings, `entries.jsonl`, `manifest.json` |
| SHA-256 | one digest per recording and for `entries.jsonl`, recorded in the manifest |
| 16 kHz mono PCM | the recording inside `audio/<id>.wav` |

### In code

The review server binds `127.0.0.1` on a random port and only answers requests whose `Host` matches, so a DNS-rebound name cannot read it (`Voxt/scripts/collect-dictations.py:368-430,531-532`). `write_bundle` checks the alias with `[A-Za-z0-9_-]{1,32}`, writes each chosen recording as `audio/<id>.wav` (stored, not recompressed), and adds its SHA-256 to `files`; it writes `entries.jsonl` with the exported columns plus `asr_status`, `llm_status` and the audio hash, and adds that file's SHA-256 to `files` too. `manifest.json` carries the schema and collector versions, the Voxt version, the alias, the export time, the consent text, the counts, the `files` map and the settings snapshot; `manifest.json` itself is not in `files` and is not hashed (`collect-dictations.py:322-365`). The exported columns are `id`, `app_bundle`, `app_name`, `url_host`, `rule_id`, `rule_name`, `rule_source`, `raw_text`, `result`, the ASR and language-model provider and model ids, `audio_ms`, `sent_ms`, `asr_ms`, `llm_ms`, `total_ms`, `dsp` and `gain_db` (`collect-dictations.py:71-100`). `record()` adds `created_at` as ISO time, `delivery`, the archive path in `audio`, and `audio_sha256` (`collect-dictations.py:310-319`). The settings snapshot is taken now, not from the entry: Voxt keeps no per-entry prompt or complete cleanup-settings snapshot, so the snapshot may differ from what shaped an old entry; history itself still keeps the provider/model ids, rule data, `dsp` and `gain_db` (`collect-dictations.py:175-215`). It holds the transcribe switches (including the custom prompt), the languages, the dictionary switches, the app-enhancement enabled flag, each provider's id and model, and the scene id, name and prompt of the matched groups; endpoints, dictionary terms and notes stay out (`collect-dictations.py:175-215`). The consent text names four things: the recording, the recognised text, the delivered text and app information (`collect-dictations.py:33`). The doc lists the fields the zip never holds: selected text, Translate or Rewrite entries, entries imported from Voxt 1.x, notes, meetings, dictionary terms, provider addresses, API keys, error messages, and the app a result was pasted into (`Voxt/docs/dictation-collection.md`). Those names mean the dedicated structured fields: the settings snapshot still copies the custom prompt and the matched scene prompts verbatim, so a term, a web address or a key written inside one of those prompts does reach the zip (`collect-dictations.py:175-215,70`). For example, a custom prompt `Use https://api.example.com with key sk-demo` is copied as-is, so both that address and that key land in `manifest.json` even though the provider-address and API-key fields stay out.

### Next

The manifest's settings snapshot is taken now; it may differ from what shaped an old entry. The appendix returns to the settings page, where those switches live.
