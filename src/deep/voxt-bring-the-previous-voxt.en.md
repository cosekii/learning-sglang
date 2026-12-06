## Step 1 · Two apps, two homes

> **In one line:** Voxt 2 and Voxt 1.x are two different apps, so replacing the app leaves the old data in its own container, and Voxt 2 never writes to it.

### On the stage

- **In Applications** holds two bundles, `Voxt 1.x · com.voxt.Voxt` and `Voxt 2 · dev.hehehai.voxtnew`, signed by the same team.
- **Voxt 1.x · its own container**: `…/Containers/com.voxt.Voxt`, with `voxt.sqlite`, the dictionary and history, and the recordings beside it. Once Replace is shown, it is marked "stays untouched".
- **Voxt 2 · its own data folder**: empty until an import. The old container is closed to other apps, but a same-team build reads it directly and other builds get one pick.
- **What Replace does**: swaps the `.app` only — the old data is not moved, copied or written.
- Closing question: does Voxt 2 read that folder directly, or pick it once?

### In code

The bundle ids are `dev.hehehai.voxtnew` for Voxt 2 and `com.voxt.Voxt` for Voxt 1.x, and both are signed by the team RY2TQTYSKQ (`Voxt/docs/voxt-migration.md`). The import only reads the previous app: its header says "Nothing in the old app's data is changed" (`Voxt/legacy_import.go:1-11`), and `legacyLibrary` finds the container at `~/Library/Containers/com.voxt.Voxt` without any permission (`Voxt/legacy_import.go:44-55`). `legacyDatabase` looks for `voxt.sqlite` under the container's `Application Support/Voxt`, `Voxt`, or `Data/Library` (`Voxt/legacy_import.go:58-71`). Replacing the app in Finder only replaces the `.app`; the container named after the old bundle id stays where macOS put it (`Voxt/docs/voxt-migration.md`). Numbers on the stage: none — this step names the two apps and their two homes.

### Next

The old data is in a container macOS keeps closed to other apps. Step 2 shows where the import reads it directly and where it needs one folder pick, read-only either way.

## Step 2 · Read without asking, else one pick

> **In one line:** A same-team build opens the old database without asking; any other build gets one folder pick as the consent macOS wants. Either way the database opens read-only with its `-wal` and `-shm`, so nothing in the old app changes.

### On the stage

- **Setup guide · the card**: "The previous Voxt is on this Mac", with the button "Import from Voxt 1.x".
- **Main path · same team**: `legacyReadable` opens `voxt.sqlite` and reads one byte; it comes back readable, so the import opens it read-only with no panel.
- **Other signature / EPERM**: `legacyReadable` cannot read; macOS opens a folder panel already preset on the container's `Data/Library`, and that pick is the consent.
- **Both end the same · read-only**: `voxt.sqlite` opens with its `-wal` and `-shm`, and nothing in the old app changes.
- Closing question: what comes over, and under what names?

### In code

The setup guide shows the card with a button that runs the import (`Voxt/onboarding_steps.go:42-57`). `legacyReadable` opens the old database and reads one byte to learn whether this build can read the container without a prompt; a same-team build can, an ad-hoc one gets `EPERM`, and the import then asks with an open panel preset on the container's `Data/Library` (`Voxt/legacy_import.go:77-89`). The import says this in its own header: macOS keeps other apps out of a container until the user picks the folder, and the import reads the database there read-only, with its `-wal` and `-shm` (`Voxt/legacy_import.go:1-11`). The whole import runs with a 10-minute budget, for hashing the large model files (`Voxt/legacy_import.go:294-295`). Numbers on the stage: none — this step is the consent and the read mode.

### Next

The old database is open for reading. Step 3 follows what comes out of it: the dictionary, the history and the meetings.

## Step 3 · Names that do not double

> **In one line:** Dictionary terms keep their replacement terms as aliases and are merged by spelling; history and meeting entries get the ID `legacy-` plus the old id. A second import adds or merges dictionary terms, replaces history, and leaves an existing meeting unchanged.

### On the stage

- **Dictionary** reads three shelves at once. Each term keeps its replacement terms as aliases, at most 10; a term over 80 characters or empty is left out; an active term comes over enabled.
- **History**: `normal` becomes Transcribe, `translation` becomes Translate and `rewrite` becomes Rewrite; each entry's id is `legacy-<old id>`; empty text is skipped.
- **Meetings**: sessions get the same `legacy-` ids; a meeting's audio copies only when its archive file is still there, and file-import transcripts stay in the previous Voxt.
- **The second import**: a dictionary term is merged by its spelling (a known term gains the aliases it lacked, a new one is added); a history entry is replaced because its `legacy-` id is stable; a meeting whose `legacy-` id is already there is left unchanged.
- Closing question: what is outside these three shelves?

### In code

`readLegacyTerms` reads each entry's term, its replacement terms and its status, then runs the dictionary's own `Clean` and `Check`: at most 10 aliases and a term of at most 80 characters, and a term that is empty or too long counts as skipped (`Voxt/legacy_import.go:96-145`; `Voxt/internal/dict/dict.go:26-55`). `readLegacyHistory` maps the old kinds to `KindTranscribe`, `KindTranslate` and `KindRewrite`, sets each ID to `legacy-` plus the old id, skips empty text, and leaves the recordings with the previous Voxt (`Voxt/legacy_import.go:174-220`). `mergeLegacyMeetings` gives meetings the same stable ids, copies a meeting's audio only when its archive file is still there, and leaves file-import transcripts behind (`Voxt/legacy_import_meetings.go`; `Voxt/docs/voxt-migration.md`). A second import follows each shelf's own rule: `dict.Merge` keys terms by their spelling, so a known term gains the aliases it lacked and a new one is added (`Voxt/internal/dict/dict.go:267-306`); a history entry is replaced because its `legacy-` id is stable (`Voxt/legacy_import.go:174-177`, `351-357`); and `mergeLegacyMeetings` returns as soon as it finds the meeting by its `legacy-` id, leaving it unchanged (`Voxt/legacy_import_meetings.go:76`, `110-111`). Numbers on the stage: the 10 aliases and 80 characters are the dictionary's real limits, from `numbers.ts`.

### Next

Terms, history and meetings are in. Step 4 turns to the models, which are files, not rows.

## Step 4 · A link, or a copy across volumes

> **In one line:** A speech model whose every file matches the catalogue's pinned size, and whose large files match their SHA-256, is hard-linked into Voxt 2's model library (copied across volumes), so nothing downloads; a mismatch downloads the model again.

### On the stage

- **The old model folder**: `model-storage/mlx-audio/<owner>_<name>`, one model in several files.
- **Check each file**: size equals the pinned size; the large files also match their SHA-256.
- **The link**: all match — the files are hard-linked into Voxt 2's model library: on the same volume, one data block with two names (old folder and new library), no download and no second copy. When `os.Link` fails, as across volumes, `copyFile` copies the file instead: still no download, but a second block.
- **A file that does not match**: anything differs, by size or a large file's SHA-256, and the model is left alone and downloaded again; the old folder is not changed.
- Closing question: what about the keys, the permissions and going back?

### In code

`reuseLegacyModels` looks for each catalogue model under the previous Voxt's `model-storage` (or the folder its Settings chose), checks every pinned file at its size and the large ones at their SHA-256, then hard-links the files into Voxt 2's `$HUB/models--<owner>--<name>/snapshots/<commit>` (`Voxt/legacy_models.go:59-60`, `70-116`). On the same volume `linkModelFiles` makes one data block with two names, so nothing is downloaded and no space is used twice; when `os.Link` fails, as it does across volumes, it calls `copyFile` instead, which still downloads nothing but writes a second block of the same size (`Voxt/legacy_models.go:182-197`). A model whose files do not match is skipped and downloaded again (`Voxt/legacy_models.go:1-6`, `70-116`). The import's 10-minute budget exists because hashing the large model files can take a while (`Voxt/legacy_import.go:294-295`). Numbers on the stage: none beyond the size and SHA-256 match rule; this is a link, not a byte count.

### Next

The models' files came over without a download. Step 5 covers what stays behind — keys and permissions — and the two ways to move the data anyway.

## Step 5 · Keys, permissions, and the way back

> **In one line:** API keys stay in Voxt 1.x's Keychain and each service asks to complete, macOS keeps permissions per app so they are granted again, and because the old data was read only a reinstall brings Voxt 1.x back; another Mac imports the dictionary JSON, but not into Voxt 2.0.0.

### On the stage

- **API keys**: they stay in Voxt 1.x's Keychain; each service that needs one asks to complete, and language-model addresses come over with fixes to check.
- **Permissions**: macOS keeps them per app, so the microphone and Accessibility are allowed again.
- **Going back**: the old data was read only, so reinstalling 1.16.3 opens Voxt 1.x as it was.
- **Another Mac · the dictionary file**: Voxt 1.x's Dictionary → Export is `Voxt-Dictionary.json` (version 3), which Voxt 2 imports.
- **The one-file trap**: Voxt 2.0.0 read that file as plain text and added lines like a brace; do not import it there.
- The result card lists what was imported, skipped and left to do.

### In code

The import's report has three lists — imported, skipped and to-do — and the keys stay where they were: each language-model service that needs a key, or had one in the old Keychain, is added to the to-do unless the key is already saved, and a model address that may not work as before is listed to check (`Voxt/legacy_import.go:408-446`). macOS keeps permissions per app, so the microphone and Accessibility are granted again after the update (`Voxt/docs/voxt-migration.md`; `Voxt/CHANGELOG.md`, "Voxt 1.x on Apple silicon updates to Voxt 2 by itself"). The old database was opened read-only, so reinstalling the previous release brings the app back with its data as it was (`Voxt/docs/voxt-migration.md`). On another Mac, the previous Voxt's Dictionary → Export is `Voxt-Dictionary.json` version 3, read by `parseLegacyExport` as terms and aliases (`Voxt/legacy_import.go:148-171`); the migration guide warns that Voxt 2.0.0 read that file as plain text and added each line as a term, so it must not be imported there (`Voxt/docs/voxt-migration.md`). Numbers on the stage: the version 3 and 1.16.3 names are real, from `numbers.ts`.

### Next

Everything a person keeps around one sentence can now move in. Step 6 steps back and maps the whole book.

## Step 6 · The whole book

> **In one line:** The book followed one sentence and everything kept around it; the library and an older Voxt's data can both travel, and the last question is what the sentences added up to.

### On the stage

- **The four parts**: 1–6 one dictation · 7–11 the desktop around it: delivery, dictionary, history, files, models · 12–16 meetings and evidence · 17–22 beyond dictation: rewrite, snippets, cards, the moves, the next chapter's counts.
- Closing: Ch. 1 followed one sentence from a hotkey to finished text; the next question is what all those sentences added up to (Ch. 22).

### In code

The four parts are the roster's `voxtParts` and `voxtChapters` (`src/voxt/chapters.ts`); no app was run for this step. This chapter's facts come from `Voxt/docs/voxt-migration.md` and the import's own code (`Voxt/legacy_import.go`, `legacy_models.go`, `legacy_import_meetings.go`). Numbers on the stage: none — this step is the map.

### Next

Ch. 22 answers the closing question: it counts the finished results Looking back keeps, one square a day, and what clears them.
