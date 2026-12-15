## Step 1 · The switch is the door

> **In one line:** With the history switch off there is no socket and `Voxt history` exits 3; turning it on creates one 0600 Unix socket in the VoxtNew folder, with no network port, and the command reads through it.

### On the stage

- The Settings → Privacy row says "Let programs on this Mac read the history"; it is off by default, and turning it on asks once.
- Off: nothing listens. The command shows `exit 3: no answer`.
- On: one local pipe appears, `VoxtNew/history.sock`, mode 0600, inside your home folder, with no network port.
- With the pipe there, `Voxt history export --day 2026-11-08` reads one row and prints it on stdout; a person-facing message would go to stderr.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 3 | the exit code when the command gets no answer: Voxt is not running, or the switch is off |
| 0600 | the socket's mode: only your account can open it |
| 1 row | the finished entry on 2026-11-08 in the example history |
| 2026-11-08 | a calendar day; `--day` covers 00:00 to the next 00:00 |

### In code

The switch is `privacy.historyAccess`, off by default (`Voxt/internal/settings/settings.go:112-115`; the default document leaves it false). `syncHistoryAccess` watches it: when it is off it calls `stopHistoryAccess`; when it is on and no listener exists it calls `historyapi.Listen` and starts a `Server` (`Voxt/history_access_controller.go:78-118`). `Listen` removes a stale socket left by a crash, binds a Unix socket, and chmods it to 0600 (`Voxt/internal/historyapi/server.go:101-115`). The socket's name is `history.sock` (`server.go:18-19`) and it sits in the folder `nameApp` uses for user data, `~/Library/Application Support/VoxtNew` (`history_cli.go:43-48`). There is no TCP port anywhere in the server: it is a Unix listener only (`server.go:101-115`). The command's exit 3 comes from `historyFailed`, which treats `ErrUnavailable` as "not running or switch off" and prints that one sentence (`Voxt/history_cli.go:149-156`).

### Next

The socket is the documented way in. What does the switch not protect?

## Step 2 · A door, not a wall

> **In one line:** The switch makes the command and its socket opt-in and logged; it does not stop a program running under your account from opening `voxtnew.db` directly, and that read is not logged.

### On the stage

- `THE DOCUMENTED DOOR` is the switch plus the command and its socket: opt-in; each accepted export or status through it is logged; exit 3 when off.
- `THE FILE ON DISK` is `VoxtNew/voxtnew.db`: any non-sandboxed program running under your account opens it directly, with no socket, and that read is not logged.
- `OTHER MACOS ACCOUNTS` cannot enter your home folder; the socket is inside it, mode 0600, with no network port.
- The closing line: a visible door, not a security boundary.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 0600 | the socket's mode; other accounts cannot open it |
| no network port | web pages, other devices and your network cannot reach it |
| on or off | the direct file read happens under either setting |

### In code

The switch's scope is stated in `Voxt/docs/history-access.md`: it governs the command and its socket, nothing more. The data file lives in the same `VoxtNew` folder (`history_cli.go:43-48` names the folder; `history-access.md` names `voxtnew.db`), and macOS permissions let any program running as you open it. The server itself has no path to the file except `store.History` inside the app, and its rows never include files (`Voxt/internal/historyapi/row.go:37-54`). The 0600 mode and the missing network port are in `Listen` (`Voxt/internal/historyapi/server.go:101-115`). The docs say plainly that this is not a boundary against software on your own account, and that where a program sends the text afterwards is up to that program.

### Next

With the door open, how does a script say which entries it wants?

## Step 3 · Say which entries

> **In one line:** A range includes its start and excludes its end, rows come oldest first, and an export refuses to run without `--day` or `--since`; `status` needs neither.

### On the stage

- No range for an export: it refuses with exit 2; `status` needs no range.
- `--since 2026-11-01 --until 2026-11-08` covers Nov 1 through 7 and returns 2 rows; the end tick is dashed because Nov 8 is not included.
- `--day 2026-11-08` covers 00:00 to the next 00:00 and returns 1 row.
- Three finished entries: Nov 1 09:14 Mail transcribe, Nov 4 11:02 Slack translate, Nov 8 14:37 Notes rewrite; oldest first.
- `status` prints one JSON line: schema 1, keep_history true, keep_days 90, entries 3, oldest 2026-11-01T09:14:00+08:00.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2 rows | Nov 1 and Nov 4; Nov 8 is the exclusive end of the `--since` range |
| 1 row | the entry inside `--day 2026-11-08` |
| 3 | all finished entries in the example history |
| 90 | the default history retention in days (`keep_days`) |

### In code

`historyRange` turns the flags into a half-open `[from, to)` pair: `--day` is parsed in local time and the end is the next local midnight, which keeps 23- and 25-hour days right; `--since`/`--until` accept RFC 3339 or a date meaning local midnight; `--day` cannot be combined with either (`Voxt/history_cli.go:116-147`). No range for an export is a usage error with exit 2; `status` takes no range (`history_cli.go:52-75,88-91,149-156`). The request carries the bounds as Unix milliseconds, the kind and the `--as` name (`Voxt/internal/historyapi/server.go:43-49`), and the server maps them to `HistoryQuery.After`/`Before` (`server.go:179-195`). `Walk` sets `Finished: true, Oldest: true` and pages by the last row, so a concurrent cleanup cannot make it skip one (`Voxt/internal/historyapi/row.go:56-75`). `status` counts finished entries and asks for the oldest one (`server.go:198-219`); `keep_days` is `DefaultKeepDays = 90` unless the user changed it, and 0 means no age cleanup (`Voxt/internal/settings/history.go:27-45`).

### Not on the stage

A clock-change day is 23 or 25 hours long, but the stage does not draw that; `--day` still means local 00:00 to the next local 00:00.

### Next

The range picks the rows. What shape do they come out in?

## Step 4 · One row, two shapes

> **In one line:** The same finished entry is one JSON object a line or one Markdown line under its day, with a fixed set of fields and several things never exported.

### On the stage

- JSONL (the default) writes one object a line; the stage wraps it to fit: `kind`, `app`, `text`, `heard`, `instruction` for the Nov 8 rewrite.
- `heard` is empty on that row because it is a rewrite that carried an instruction.
- Markdown writes `## 2026-11-08`, then `- 14:37 · Notes: Send the report.`
- The fields card: always `id`, `created_at`, `kind`, `text`, `heard`; when present `app`, `instruction`, `target_lang`; only with "Also include the text you selected": `selection`, and `typed` for a rewrite with an instruction.
- Finished rows only; never recordings, the URL host, error messages, rule names, model names or timings.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 5 fields | the always-present fields: id, created_at, kind, text, heard |
| 3 fields | the conditional fields: app, instruction, target_lang |
| 2 fields | selection and typed, only with the selected-text setting |
| 14:37 | the row's local time in the Markdown line |
| 2026-11-08 | the section day; a row stays on the day it was said |

### In code

`Row` lists the exported fields and nothing else; a new field in `store.Entry` does not come along by itself (`Voxt/internal/historyapi/row.go:22-35`). `FromEntry` fills `heard` from the recognised text, keeps it empty for a rewrite with an instruction, and adds `selection` only when the setting says so; `typed` is added only for a rewrite with an instruction and the setting on (`row.go:37-54`). The selected-text setting is `privacy.historySelection`, off by default (`Voxt/internal/settings/settings.go:115-116`), and the server reads it through `Policy.Selection` on every row (`server.go:179-195`). JSONL is the default format; Markdown groups rows by the day of the row's own time and writes `- HH:MM · App: text`, replacing a newline in the text with a two-space continuation (`Voxt/internal/historyapi/render.go:15-70`). The never-exported list is stated in `Voxt/docs/history-access.md`.

### Next

The script has its rows. What does the read leave behind?

## Step 5 · Each accepted request leaves a record

> **In one line:** Each accepted export or status request writes a log line with the time, op, row count, program and the client's own name; there is no dedicated history-text field, but the `--as` name is free text, so a history sentence can land there.

### On the stage

- The history row carries `Send the report.`; the script exports with `--day …` and `--as "Send the report."`, the name being any one line up to 64 runes.
- The server answers one connection at a time, pages the database 500 rows a page, and sends the row back on stdout.
- The log line: at 07:00, export, 1 row, program `zsh` (the program that ran the command), name `Send the report.`; no dedicated history-text field.
- The same sentence is now in the name, so the log holds it.
- A new name raises a notice: "Send the report. (zsh) read the history"; the read list lives in Settings → Privacy.
- Names are best effort and can be forged.
- The server gives each reply line back to the command 30 seconds; the command opens no database and leaves Voxt windows alone.
- Exports list no failed or cancelled entries.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 row | the Nov 8 entry the script exports |
| 500 | entries per store page; paging by the last row |
| 30 s | the deadline for one reply line the server writes back |
| 07:00 | the constructed time the script runs |

### In code

The server answers one connection at a time (`Voxt/internal/historyapi/server.go:98-140`), sets a 30-second deadline for each line it writes (`server.go:21-23,251-263`), and pages with `PageSize = 500` (`Voxt/internal/historyapi/row.go:16-19`). After a request whose op and kind are valid it calls `Audit` with `{At, Op, Count, Program, As}`, where `Program` comes from the process tree and `As` is cleaned to one line of at most 64 runes (`server.go:28-29,142-170`; `cleanName` at `:230-240`). `historyAudit` stores the read log as the `history:reads` document in the same `voxtnew.db` store, keeping the latest 20 reads and 50 seen names (`Voxt/history_access_controller.go:25-29,157-183`), and on a new name posts an info notice card to the app's notification centre, shown in the sidebar with a dot on Settings (`Voxt/internal/notify/notify.go:1-5`; `Voxt/shell_notices_controller.go:53-64`), titled "<name> read the history", whose action button opens Settings → Privacy (`Voxt/history_access_controller.go:188-194`; `Voxt/shell_notices.go:100-110`). The `Read` type has no dedicated history-text field (`server.go:62-70`). It does have an `As` field for the client's own name, so a script can put any words in that name: `cleanName` only drops control characters, trims the ends and keeps at most 64 runes (`server.go:28-29,228-240`). The notice title is `As` plus `Program` in parentheses when both are set (`history_access_controller.go:49-57`), so the same words show there. The docs' history-access note about the log describes these fields; it does not claim a filter on the name. The command opens no database and does not touch windows: it only talks to the socket (`Voxt/history_cli.go:1-8`).

### Not on the stage

A request with an unknown op or kind is rejected before any log line (`server.go:154-160`). The notice is a card in the sidebar notification centre, with a dot on Settings (`Voxt/internal/notify/notify.go:1-5`; `Voxt/shell_notices_controller.go:53-64`); its action button reads "Open" and opens Settings → Privacy (`Voxt/shell_notices_view_state.go:47-60,107-130`; `Voxt/shell_notices_controller.go:193-243`; `Voxt/shell_commands_controller.go:305-335`; `Voxt/shell_notices.go:100-110`). The read record is the `history:reads` document in the same `voxtnew.db` store: the latest 20 reads and 50 seen names (`Voxt/history_access_controller.go:25-29,157-183`). The 64 KiB request cap (`server.go:25-26`), the 64-rune client-name limit (`server.go:28-29,230-240`; it bounds the name, not the request), the 2-second shutdown wait (`history_access_controller.go:130-140`), the launchd daily script and the 90-day retention cleanup are not drawn. The deep dive keeps the scope to the door, the range, the shapes and the record.

### Next

The appendix ends here. The switch is the door, the command is the knock, and the log is the list of who came in.
