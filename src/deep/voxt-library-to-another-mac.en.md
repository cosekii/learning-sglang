## Step 1 · Two Macs, one library

> **In one line:** Everything you taught Voxt — settings, history, meetings, dictionary, snippets, and the cards and sessions inside them — lives in one database on this Mac, and Settings → Storage → Another Mac has the two rows that move it.

### On the stage

- The question from Ch. 19: cards and sessions live on this Mac — a new Mac: what travels, what stays?
- **This Mac · A**: your library lives here. One database `voxtnew.db` holds five things: settings · history · meetings · dictionary · snippets.
- Cards and sessions ride inside (Ch. 19): the cards are rebuilt from the history, the sessions are a document in the same store.
- **The new Mac · B**: nothing of yours yet (dashed, waiting).
- **Settings → Storage → Another Mac**: Export library · the five things in one file — recordings, models, API keys stay; Import library · replaces this Mac's library with the file's, then restarts.
- The chapter map: one file out (2) · what stays, and why (3) · staged and checked (4) · the swap at the next start (5) · the new Mac, and the whole book (6).

### In code

The storage settings page has an "Another Mac" section with exactly these two rows and these two sentences (`Voxt/settings_storage.go:59-69`); the feature arrived in 2.1.4 as #4651 (`Voxt/CHANGELOG.md:50`, zh `:109`). The library is the SQLite store `voxtnew.db` in the data folder — by default `~/Library/Application Support/VoxtNew/` (<code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>sqlitestore.<wbr>go:<wbr>46</code>, `Voxt/docs/settings.md:15`). The store holds the settings, the history, the meetings and the dictionary as tables, and the snippets and sessions as documents — which is why Ch. 19's cards and sessions travel inside the same file: cards are rebuilt from the history (`Voxt/session_restore.go:3-6`) and sessions are the store's "sessions" document (`Voxt/session_keep.go:3-8`). Numbers on the stage: none — this step names the parts.

### Next

The two rows exist. Step 2 presses Export…: how five things become one file while Voxt keeps working.

## Step 2 · Export: five things, one file

> **In one line:** Export… snapshots the database with macOS's own sqlite3 while Voxt keeps writing, rewrites the paths inside to a stand-in root, checks the snapshot, and copies it out byte-for-byte checked.

### On the stage

- **Mac A · Settings → Another Mac → Export…**: the save panel suggests a name with today's date: `Voxt-2026-11-28.voxtlibrary`.
- **1 · A consistent snapshot**: macOS's own sqlite3 `.backup` copies the database while Voxt keeps writing — you can keep dictating · a 5-minute budget.
- **2 · Paths rewritten**: the database remembers where its files live; A's folder becomes the stand-in `/voxt-exported-library`, so the file works wherever it lands.
- **3 · Checked, then copied**: the snapshot is opened and read through (integrity ok); the copy to your chosen place is checked byte for byte (SHA-256); a note says "Exported the library to Voxt-2026-11-28.voxtlibrary".
- **The file**: one `.voxtlibrary` whose database arrives whole in the first snapshot — settings · history · meetings · dictionary · snippets, and the cards and sessions inside are all there from that point; the later steps only change the same file's state: snapshot → paths rewritten → verified export.

### In code

`exportLibrary` builds the suggested name from the date — `Voxt-` + `2006-01-02` + `.voxtlibrary` — and runs the export with a 5-minute timeout (`Voxt/settings_storage_library.go:28-32`); success toasts the file's base name, failure toasts "Could not export" (`settings_storage_library.go:35-41`). `ExportLibrary` first runs macOS's `/usr/bin/sqlite3` with `.backup` into a temporary snapshot — a consistent copy while the app keeps writing, which is why it is used instead of `VACUUM INTO` (`Voxt/internal/datadir/library.go:33-35`, `38-46`). `RewritePaths` then replaces the data folder's path with the stand-in `/voxt-exported-library` in every text column, plain and inside JSON strings (`library.go:28-30`, `49`; <code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>maintenance.<wbr>go:<wbr>78-104</code>). `CheckFile` opens the snapshot, runs SQLite's integrity check and confirms the first migration's tables (`library.go:52`; `maintenance.go:41-74`). Finally `copyVerified` copies the snapshot to the chosen place and checks the copy against the original's SHA-256 (`library.go:55`; `Voxt/internal/datadir/datadir.go:182-186`). Numbers on the stage: the 5-minute budget, from `numbers.ts` (`VOXT_LIBRARY_EXPORT_TIMEOUT_MIN`); the file name's date is the chapter's example day.

### Next

The file holds the database and nothing else. Step 3 draws the line: what stays on this Mac, and why.

## Step 3 · What stays on this Mac

> **In one line:** The file is one database — recordings are audio files beside it, models live in a separate folder, and API keys live in the Keychain, so all three stay on each Mac.

### On the stage

- **Into the file** (blue): `voxtnew.db` — settings · history · meetings · dictionary · snippets, cards and sessions riding inside (Ch. 19), exported as one `.voxtlibrary`.
- **Stays on this Mac** (dashed), one box at a time:
  - **Recordings**: audio files beside the database · two retention clocks (Ch. 9).
  - **Models**: a separate model folder · each Mac downloads its own (Ch. 11).
  - **API keys**: in the Keychain, not the database (Ch. 5) · each Mac unlocks its own accounts.
- **Why this line**: the file is one database; recordings and models are files, keys are in the Keychain.

### In code

The export writes the database and only the database (`Voxt/internal/datadir/library.go:38-56`), and the feature note states the boundary directly: "Recordings, models and API keys stay on each Mac" (`Voxt/CHANGELOG.md:50`; the code's own comment says the same, `library.go:6-7`). Recordings are files: the history's audio lives in `audio/` in the data folder by default (`Voxt/docs/settings.md:134`), on the two retention clocks of Ch. 9. Models are not in the data folder at all: they live in the family's model library folder, shown in Settings → Storage as its own section (`Voxt/settings_storage_erase.go:12-16`, Ch. 11). API keys live in the Keychain (Ch. 5), so a copied database carries no secret. The history rows that mention a recording's path travel — the path is rewritten to the new Mac's folder — but the audio file itself does not; what a history entry shows when its recording never came over is not covered by a source this chapter pins, so the stage does not draw it. Numbers on the stage: none — this step is one boundary and its three boxes.

### Next

The file is on Mac B. Step 4 stages the import: a copy into the data folder, three checks, one marker, then a restart.

## Step 4 · Import: staged, then checked

> **In one line:** Import… asks first, copies the file into the data folder as `import.voxtlibrary`, checks it three ways, writes the marker `import.json`, and restarts — a failed check deletes the staged copy and nothing changes.

### On the stage

- **Mac B · Import… → "Import a library?"**: the file's library replaces this Mac's; Voxt then restarts. This Mac's library is kept as `voxtnew.db.before-import`. Buttons: Cancel · Choose file….
- **1 · Staged, then checked**: the file is copied into B's data folder as `import.voxtlibrary`, checked byte for byte; then three checks land on that same file, one at a time — it opens and reads clean (integrity) · it is a Voxt library (its first tables) · a schema (the database's layout version) this Voxt reads: 1–13.
- **2 · Marked, then restart**: `import.json` asks the next start to swap the library in → Voxt restarts. A failed check deletes the staged copy — nothing changes.

### In code

Import… opens a confirmation first: "Import a library? Voxt restarts with the file's settings, history, meetings, dictionary and snippets in place of this Mac's. This Mac's library is kept in the data folder as %s." — the name filled in is `voxtnew.db.before-import` (`Voxt/settings_storage.go:129-141`, `Voxt/settings_storage_view_state.go:88`), and only "Choose file…" opens the picker, filtered to `.voxtlibrary` (`Voxt/settings_storage_library.go:16-24`). `StageImport` copies the chosen file into the data folder as `import.voxtlibrary` with the same SHA-256-verified copy as the export (`Voxt/internal/datadir/library.go:62-65`). The checks are `CheckFile` — SQLite's `PRAGMA integrity_check` plus the first migration's tables `documents`, `history`, `dictionary_terms` — and a schema version between 1 and this build's migration count, 13 at this revision (<code>Voxt/<wbr>internal/<wbr>store/<wbr>sqlitestore/<wbr>maintenance.<wbr>go:<wbr>41-74</code>, `sqlitestore.go:113`, migrations `001`–`013`; the version error is `library.go:68-69`). Only a fully checked file gets the marker `import.json` (`library.go:22-24`, `72`); any failure removes the staged copy (`library.go:74-76`) and toasts "Could not import" (`settings_storage_library.go:53`). Then Voxt relaunches — the swap itself happens at the next start (`settings_storage_library.go:56`). Numbers on the stage: the schema range 1–13, from `numbers.ts` (`VOXT_LIBRARY_SCHEMA_MAX`).

### Next

The marker is down and Voxt restarts. Step 5 watches the swap: what happens while the database is closed.

## Step 5 · The swap at the next start

> **In one line:** At the next start, before the database opens, the staged file's paths are rewritten to this Mac's folder, it is checked again, and two renames swap it in — the replaced library stays beside it, and any failure keeps the current one.

### On the stage

- **Mac B · the data folder, before the start**: `voxtnew.db` (B's library) · `import.voxtlibrary` (A's, staged) · `import.json` (the marker).
- **1 · Paths, again**: the stand-in `/voxt-exported-library` becomes B's own folder — the file now points at B's files.
- **2 · Checked again**: the same three checks as the import.
- **3 · Two renames**: `voxtnew.db` → `voxtnew.db.before-import`; `import.voxtlibrary` → `voxtnew.db`. B's old library stays in the data folder.
- **Any failure keeps the current library** · Voxt opens with A's library; B's old one stays beside it.

### In code

`Resolve` runs at every start: a present `import.json` calls `finishImport` before the data folder is opened (`Voxt/internal/datadir/datadir.go:114-115`). `finishImport` removes the marker, rewrites the staged file's paths from the stand-in `/voxt-exported-library` to this Mac's data folder, and runs `CheckFile` again (`Voxt/internal/datadir/library.go:85-95`). Then the swap: the current `voxtnew.db` is renamed to `voxtnew.db.before-import` — write-ahead log included — and the staged `import.voxtlibrary` is renamed to `voxtnew.db` (`library.go:99-108`, the rename helper at `115-123`). Each rename has its rollback: a failure puts the current database back and keeps it (`library.go:101-108`), and the whole step's contract is "any failure keeps the current database" (`library.go:82-83`). The replaced library is kept on purpose: `BeforeImport` is `voxtnew.db.before-import` (`library.go:26-27`). Numbers on the stage: none — the mechanism is two renames and their order.

### Next

The swap is done and Mac B opens with A's library. Step 6 lands there: what comes over, what each Mac does itself — and where that leaves the book.

## Step 6 · The new Mac, and the whole book

> **In one line:** Mac B opens with A's settings, history, meetings, dictionary and snippets — cards and sessions too; B pastes its own API keys and downloads its own models, the recordings stay on A, and nothing on either Mac is lost.

### On the stage

- **Mac B opens with A's library**: settings · history · meetings · dictionary · snippets · cards and sessions too (Ch. 19); recordings stay on A (Ch. 9).
- **B's own to-dos**: paste the API keys into B's Keychain (Ch. 5) · download B's models (Ch. 11).
- **Nothing lost**: A's library is untouched · B's old one kept as `voxtnew.db.before-import`.
- **The whole book**: 1–6 one dictation · 7–11 the desktop around it · 12–16 meetings and evidence · 17–22 beyond dictation — rewrite, snippets, cards, these moves.
- Closing: Ch. 1 followed one sentence from a hotkey to finished text; one more move brings an older Voxt's data over (Ch. 21).

### In code

After the swap, the opened database is A's (`Voxt/internal/datadir/library.go:99-108`), so everything in it — settings, history, meetings, dictionary, snippets, and the sessions document with its cards — is simply there. What is not in it asks for one action each: API keys are pasted again into B's Keychain (Ch. 5; keys never left either Mac's Keychain, `Voxt/CHANGELOG.md:50`), and models download as usual into B's model folder (Ch. 11). A's own library is never touched by the export — the snapshot is a copy — and B's replaced library stays in the data folder as `voxtnew.db.before-import` (`library.go:26-27`). The whole transfer has a smoke test in the app binary: `Voxt/scripts/library-e2e.sh` runs Mac A export, Mac B import and restart, then checks that B's library is A's — one of the code tests Ch. 16's magnifying glass counts. Numbers on the stage: none — this step is the boundary's bill, one line per item.

### Next

The library reaches Mac B. The next chapter makes one more move: it brings an older Voxt's own dictionary, history and models over (Ch. 21).
