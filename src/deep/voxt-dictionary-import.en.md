## Step 1 · One list, one command

> **In one line:** `Voxt dictionary import` reads a file of terms and asks the running app to merge it, the same merge the Dictionary page offers.

### On the stage

- A small `terms.csv` holds names and terms the user keeps in a file: `Ascend NPU`, `PostgreSQL`, `Sam`. These are the constructed example from Ch. 8.
- The command is `Voxt dictionary import terms.csv`. The executable is the app itself, so Voxt must already be running (`docs/dictionary-import.md:7-12`).
- The command reads the file and sends its name and bytes to the running app (`dictionary_cli.go:30-37,82`).
- The app merges the terms, refreshes the Dictionary page and shows the same toast as Dictionary → Import…; the next dictation reads the new terms (`dictionary_socket.go:64-83`; `dictionary_import.go:36-79`; `docs/dictionary-import.md:24-26`).

### In the sources

`docs/dictionary-import.md:7-12` says the executable is the app and `Voxt` must be running. `dictionary_cli.go:23-37` defines the usage, opens the file itself and caps the read at `dictapi.MaxBytes+1`; `:82` sends it with `dictapi.Import`. `dictionary_socket.go:64-83` logs the counts, refreshes the page after a real run, and toasts the same message as the page import. The file name, the three terms and the terminal text are constructed.

### Next

The command accepts three file shapes. Step 2 shows how one record reads as the same fields.

## Step 2 · Three shapes of file

> **In one line:** The extension picks the reader: `.json` is a Voxt 1.x export, `.txt` is a text list, and everything else is CSV.

### On the stage

- The `Ascend NPU` record (alias `AscendVC`, note `a friend`) is written three ways: a CSV row `Ascend NPU, AscendVC, a friend`; a text line `Ascend NPU = AscendVC`; and a real Voxt 1.x export `{"version":3,"entries":[{"term":"Ascend NPU","replacementTerms":["AscendVC"]}]}`.
- The reader turns each into the same term and aliases, `Ascend NPU` / `AscendVC`. The CSV also carries the note `a friend`; text and this JSON export carry no note.
- This is one record from `terms.csv`; the file has more rows, and Step 3 merges the whole file.

### In the sources

`dictionary_import.go:92-101` routes `.json` to `parseLegacyExport` and everything else to `dict.Import` with `dict.FormatOf(name)`. `legacy_import.go:140-145` defines that export as `version` plus an `entries` array whose `term` and `replacementTerms` become the term and aliases; `:156-157` rejects an object with no `entries` as `dict.ErrFormat: no entries`. `dict.go:117-124` makes `.txt` text and everything else CSV. `dict.go:165-188` reads text: ` = ` separates aliases, a tab also works when there is no ` = `, and `#` and `//` lines are comments. `dict.go:232-252` maps English and Chinese header names (`词条`, `别名`, `备注`, `启用`) and falls back to the fixed column order when the first row has no `term` column. `dict.go:78-90` splits aliases on commas or semicolons, including the full-width `，` and `；`. A row whose term is empty or unusable is skipped and counted (`dict.go:165-175`). The sample rows are constructed.

### Next

The reader turns each record into fields. Step 3 merges the whole file, which also holds `PostgreSQL`, `Sam`, and a blank row.

## Step 3 · What the merge changes

> **In one line:** A missing spelling is added; a known spelling gains the aliases it lacked and a note only when it had none; nothing is removed or switched off.

### On the stage

- `Ascend NPU` already exists with alias `Ascend` and note "the team's accelerator". The file adds alias `AscendVC`; the old note stays and the file's note is ignored because the entry already had one.
- `PostgreSQL` is new and enters with alias `postgres`.
- `Sam` already exists, so it is unchanged.
- One blank row has no term, so it is skipped and counted.
- The counts are `added 1 · updated 1 · skipped 1`, the same numbers the toast shows (`docs/dictionary-import.md:24-26`).

### In the sources

`dict.go:267-306` is `Merge`. It matches spellings by `strings.ToLower(strings.TrimSpace(...))`; a miss appends the imported term; a hit appends the imported aliases and cleans them, and fills the note only when the existing note was empty. It never deletes or disables. `dict.go:165-175` increments `skipped` for a row that fails `Check`. `dictionary_import.go:106-125` counts without saving under `dryRun`, and `mergeImported` saves the changed terms with fresh ids and times otherwise. The example terms and counts are the constructed import example from Ch. 8.

### Next

The list is merged. Step 4 shows the path it travelled to get there.

## Step 4 · How it reaches Voxt

> **In one line:** The command reads the file itself and sends it over a 0600 local socket; the app merges it with the page's own code and answers only the counts.

### On the stage

- The command opens the file itself, so the app needs no access to the user's folders (`docs/dictionary-import.md:53-55`; `dictionary_cli.go:33-37`).
- The socket is a private pipe between two programs on the same Mac: `dictionary.sock` in `~/Library/Application Support/VoxtNew`, mode 0600, with no network port (`dictapi.go:20-21`; `historyapi/server.go:98-111`).
- The app merges on the socket's goroutine with `importData`, the same function the page import uses (`dictionary_socket.go:48-61`; `dictionary_import.go:106-126`).
- Limits: a file over 8 MB is refused on both sides (`dictapi.go:26-28,131-134`), more than 10,000 accepted terms in one import is a format error (`dict.go:26-28,189-191,223-224`), and one connection is answered at a time (`dictapi.go:62-89`). A term over 80 characters is skipped and counted like the blank row, and at most 10 cleaned aliases are kept: blanks, duplicates and the term itself are removed before the cap (`dict.go:41-58,64-75,165-175`). The per-term line is drawn only on the desktop stage; the phone stage omits it, so a phone reader finds it here.
- The log keeps the counts, and on failure only "failed": never the file name, the terms or the error (`dictionary_socket.go:64-83`).

### In the sources

`dictapi.Import` dials the Unix socket and writes one JSON line (`op`, base `name`, `bytes`, `dry_run`), then the file's bytes (`dictapi.go:131-159`). `Server.handle` reads that line, rejects a bad op and a file over `MaxBytes`, reads the body, calls the app's importer and writes one JSON reply (`:91-128`). `historyapi.Listen` makes the socket 0600 (`server.go:98-111`). `importForCommand` gives the merge 30 s and posts the log and refresh on the main thread (`dictionary_socket.go:52-61`). The command waits up to 2 minutes for the answer (`dictapi.go:30-35,144`). The 8 MB and 10,000-term limits are the code's, and the count is of accepted terms, not raw lines or aliases: a term counts once however many aliases it carries (`dict.go:165-175,189-191`); the file name is constructed.

### Not expanded in this deep dive

The socket file's creation and removal, malformed-CSV handling, where the app log is stored, transfer errors, duplicate file names, and a crash mid-merge are outside this step. Step 2 names the readers and Step 3 the skip path.

### Next

The answer is a few counts and, on failure, an exit code. Step 5 reads them.

## Step 5 · Count first, then run

> **In one line:** `--dry-run` counts and saves nothing, `--json` prints one object, and the exit code says what happened.

### On the stage

- `--dry-run` prints `Would import: 1 new, 1 updated, 1 rows skipped.` and saves nothing (`dictionary_cli.go:48-51,99-105`; `dictionary_import.go:106-125`).
- `--json` prints one object: `{"added":1,"updated":1,"skipped":1}`; `dry_run` appears only with `--dry-run` (`dictionary_cli.go:92-98`; `dictapi.go:46-52`).
- Exit codes: 0 done, 2 wrong arguments, 3 Voxt is not running, 4 the import stopped or its result could not be written, 5 the file does not exist or cannot be read (`docs/dictionary-import.md:30-38`; `history_cli.go:25-28`; `transcribe_cli.go:28`).
- Flags may come before or after `FILE`, because the command re-parses the remaining arguments (`dictionary_cli.go:53-63`).

### In the sources

`dictionary_cli.go:39-63` parses `--dry-run`, `--json` and exactly one `FILE`, and prints the usage with exit 2 on a bad call. `:65-80` maps an unreadable file to exit 5. `:82-96` maps `dictapi.ErrUnavailable` to exit 3 and any other import error to exit 4, and a failed JSON write also returns 4 (`:92-96`). `dictionary_import.go:106-125` counts with a read-only list under `dryRun`, so nothing is saved. `dictapi.Result` carries `added`, `updated`, `skipped` and `dry_run` (`dictapi.go:38-52`). The terminal text and the counts are constructed; the codes and limits are the code's.

### Next

The terms are in the dictionary, and the command answers with counts or an exit code. Chapter 39 Step 1 turns to a fresh Mac: what is missing at first start, and where the welcome guide says each piece goes.
