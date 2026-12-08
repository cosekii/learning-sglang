## Step 1 · A list on a server

> **In one line:** After an update, Voxt has no release notes of its own; it reads a short list from a server and keeps the note for the version you are running.

- The list lives at `https://voxt.actnow.dev/api/app/notifications`, the same server Voxt 1.x used.
- One entry carries `id`, `title`, `content`, `version` and `publishedAt`.
- `Fetch` sorts the usable entries newest first by `publishedAt`.

### What the stage shows

The running version, 2.0.4, sits in a card on the left with no release note inside it. A server card on the right holds three notes: 2.0.3, 2.0.4 and 2.0.5. The 2.0.4 row turns accent once the note for the running version is the one pulled out, and a `WHAT'S NEW · 2.0.4` card appears below the server list, joined to it by an arrow.

### Where the code does it

`announce.URL` is `https://voxt.actnow.dev/api/app/notifications` (`Voxt/internal/announce/announce.go:26`). The entry fields are the `Announcement` struct (`announce.go:36-42`), and `Fetch` keeps entries whose `ID` and `Title` are non-empty and sorts them with `PublishedAt.Compare` descending (`announce.go:74-76`). Voxt 2 ships no bundled release notes; the note for the running version comes from this list and is kept in the announcements document (Step 5).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| list address | `voxt.actnow.dev/api/app/notifications` | `announce.URL`, `announce.go:26` |
| entries in the constructed list | 3 | constructed (2.0.3, 2.0.4, 2.0.5) |
| running version | 2.0.4 | constructed |
| response bound | 1 MiB | `maxBody = 1 << 20`, `announce.go:32` |

### Not expanded in this deep dive

This does not cover how the server chooses what to publish, the cover image an entry may carry (Voxt ignores it), or the announcement dialog's body text (not drawn; see Step 6). It does not draw the dialog.

### Next

If the note is on a server, when does Voxt go and read it? Step 2 is the timing.

## Step 2 · When it checks

> **In one line:** It checks at startup and whenever it comes back to the front, at most once every ten minutes, and the request carries only a revision string.

- `OnDidBecomeActive` and startup both call `checkAnnouncements`.
- A check returns at once while another runs or while the last one began under ten minutes ago.
- Each check has a twelve-second timeout, uses the downloads' network client, and sends only a revision.

### What the stage shows

A timeline runs from `start` to `back to front`. The first dot lights at startup; the second lights when the app comes to the front at least ten minutes later. The last phase opens a card listing what the request carries. It names the revision as a short identifier for the list, and says there is no version, language or identity.

### Where the code does it

`checkAnnouncements` returns early when `a.announceBusy` is set or when `time.Since(a.announceAt) < announceEvery`, with `announceEvery = 10 * time.Minute` (`Voxt/shell_announcement_controller.go:25,87`). Startup calls it in `main.go:165`; `OnDidBecomeActive` calls it in `tray.go:322`. The context timeout is `announce.Timeout = 12 * time.Second` (`announce.go:29`), and the client is `a.networkFor(a.prefs).Client`, the same path downloads use (`shell_announcement_controller.go:92`). The requests are plain GETs of `<base>/manifest` and `<base>?revision=...`; neither adds a version, a language or an identifier (`announce.go:1-9,50-78`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| least time between checks | 10 minutes | `announceEvery`, `shell_announcement_controller.go:25,87` |
| timeout per check | 12 s | `announce.Timeout`, `announce.go:29` |
| checks in the timeline | 2 (startup, front) | `main.go:165`, `tray.go:322` |
| payload fields beyond the revision | 0 | constructed request, `announce.go:50-78` |

### Not expanded in this deep dive

This does not draw which proxy the download client resolves to, or other work that runs on `OnDidBecomeActive` (permission recheck, family files). It keeps only that the announcement check is one of them.

### Next

What does the first request actually fetch, and when does it stop before downloading the list? Step 3 is the manifest.

## Step 3 · Manifest first, list second

> **In one line:** It reads a small manifest that names the list's revision; the same revision and the same app version mean the list is skipped, and a changed app version reads the list anyway.

- `Fetch` GETs `<base>/manifest`, which must carry `schemaVersion` 1.
- When the manifest revision equals the one read last, it returns without reading the list.
- The controller clears that remembered revision when the running app version differs, so a version change re-reads the list.

### What the stage shows

The stored document on the left holds `revision · r7`. A manifest card on the right says it is a small card that names the list's revision, and shows `schemaVersion · 1 (the shape)` and `revision · r7`. When both revisions match and the version is unchanged, a dashed box reads `GET THE LIST · SKIPPED`. When the app version changed, a solid box reads `GET THE LIST · READ` with `GET /notifications?revision=r7`.

Two footnotes keep the two different revisions apart: a changed manifest revision reads the list, while a list whose own revision differs from the manifest's is dropped and retried next check.

### Where the code does it

`Fetch` decodes the manifest `{SchemaVersion, Revision}` and rejects a schema other than 1 (`Voxt/internal/announce/announce.go:50-60`); when `manifest.Revision == revision` it returns the same revision and no list (`announce.go:61-63`). The controller sets `requestRevision := seen.Revision` and blanks it when `seen.AppVersion != version`, then passes it to `Fetch` (`Voxt/shell_announcement_controller.go:117-121`). The list is a second GET, and a returned `list.Revision` different from `manifest.Revision` becomes `ErrChanged` (`announce.go:65-73`). The controller skips its own work when `Fetch` returns no list and both revision and app version still match (`shell_announcement_controller.go:126-128`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| supported manifest schema | 1 | `announce.go:52-60` |
| remembered revision in the example | `r7` | constructed |
| requests when the revision matches | 1 (manifest only) | `announce.go:61-63` |
| requests when the list is read | 2 (manifest, list) | `announce.go:50-78` |

### Not expanded in this deep dive

This does not cover HTTP caching headers; the revision string is the manifest-level cache key; a changed app version also forces a read. It does not draw the `ErrChanged` retry as a separate lap.

### Next

Once the list is read, which entries survive and which one becomes the card? Step 4 is the filter and the pick.

## Step 4 · Keep your version's note

> **In one line:** It drops notes for 1.x and, in English, notes written mostly in Chinese, then keeps the note whose version equals the running version as one card.

- `For` drops an announcement whose version major is below 2.
- Unless the locale is Chinese, it also drops a note written mostly in Chinese.
- The controller keeps the note whose trimmed `version` equals the running version and builds one card from it.

### What the stage shows

The server list holds five notes: 1.9.2, 2.0.3, 2.0.4, 2.0.5 and a mostly-Chinese 2.0.4 note, newest first. The 1.9.2 row is struck once the 1.x filter runs; in English the mostly-Chinese 2.0.4 row is struck next; the 2.0.4 row for the running version turns accent; and a `WHAT'S NEW · 2.0.4` card appears. The other versions stay in the list but do not become a card.

### Where the code does it

`For` removes a note whose version major, parsed after cutting at the first `.`, is below 2; it counts Han characters against Latin words and, when `chinese` is false, drops a note where Han outnumbers the Latin words; a version that does not parse is kept (`Voxt/internal/announce/announce.go:99-122`). The controller loops the surviving notes and keeps the one whose `strings.TrimSpace(n.Version) == version`, building an info notification with id `announcement/<id>`, link `action:announcement`, and the running version (`Voxt/shell_announcement_controller.go:132-137`). Whether it is actually shown is Step 5's condition, not a separate "once" rule here.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| notes in the constructed list | 5 | constructed |
| dropped as 1.x | 1 | `m < 2`, `announce.go:107` |
| dropped as mostly Chinese (English UI) | 1 | `han > words`, `announce.go:121` |
| kept as the running version | 1 (2.0.4) | controller pick, `shell_announcement_controller.go:134` |

### Not expanded in this deep dive

This does not cover how Voxt's Han-versus-Latin count decides a note near the boundary, or the dialog body. It leaves out the full announcement text and where it is kept; Step 5 shows the document field.

### Next

The card is built; when is it shown, and when does it stay away? Step 5 is the memory.

## Step 5 · Remembered, not once forever

> **In one line:** The document remembers only the version it last showed, so the same version reopening shows no second card, but going back to an earlier version can show that version's card again.

- The document stores `{revision, appVersion, shownVersion, current}`.
- A card is shown when `seen.ShownVersion != version` and the id was not already in the old `ids` list.
- `next` writes `ShownVersion` and `Current` but does not carry `seen.IDs` forward.

### What the stage shows

The announcements document lists `revision · r7`, `shownVersion`, and `current · 2.0.4`. The card appears first; then `shownVersion` becomes `2.0.4`; then reopening the same version draws a dashed `SAME VERSION · NO CARD` with `2.0.4 is the last shown version`. The final phase keeps the document and the no-second-card box together. A footnote says only the last shown version is kept, so going back to an earlier version can show its card again.

### Where the code does it

The document key is `announcements` (`Voxt/shell_announcement_controller.go:31`), and `announceSeen` holds `Revision`, `AppVersion`, `ShownVersion` and `Current` (`:73-79`). The controller writes `next := announceSeen{Revision, AppVersion, ShownVersion, Current}` without `IDs` (`:129`), sets `next.ShownVersion = version` when it finds the running version's note (`:138-139`), and shows the card only when `seen.ShownVersion != version && !slices.Contains(seen.IDs, n.ID)` (`:139`). The written document therefore remembers one shown version, not every version.

The counterexample: on one device the user goes 2.0.4 → 2.0.5 → 2.0.4. After 2.0.4 the document holds `shownVersion 2.0.4`; after 2.0.5 it holds `shownVersion 2.0.5` (the same single field is overwritten). Back on 2.0.4 the app version changed, so `requestRevision` is blank and the list is read again; the 2.0.4 note then passes `seen.ShownVersion != version` (2.0.5 ≠ 2.0.4) and the id check (the old `ids` list is empty because `next` never writes it), so the 2.0.4 card appears a second time. The stage does not draw this sequence; the footnote warns about it.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| document key | `announcements` | `announceDoc`, `shell_announcement_controller.go:31` |
| versions remembered | 1 (the last shown) | `ShownVersion` field, `:73-79,129,138` |
| cards when reopening the last shown version | 0 | `seen.ShownVersion == version`, `:139` |
| cards returning to an earlier version | 1 (after a newer one) | counterexample above, `:129,139` |

### Not expanded in this deep dive

This does not draw the 2.0.4 → 2.0.5 → 2.0.4 sequence on the stage; it is explained here only. It does not cover the dialog body, which this chapter does not draw (Step 6).

### Next

What happens when the check itself fails? Step 6 is the silent failure.

## Step 6 · Failures stay quiet

> **In one line:** A failed check writes a log line and posts no new card; the already-shown card stays and the announcements document is left unchanged.

- A fetch error is logged and returns before any card is posted.
- The dialog is not drawn in this chapter; its title, date and body come from `announcementViewState`.
- `current` keeps the running version's full notes for Settings → About → Updates.

### What the stage shows

The announcements document on the left keeps `revision · r7`, `shownVersion · 2.0.4` and `current · 2.0.4`. On the right the already-shown card stays through every phase; the new-card slot reads `NEW CARD · THE CHECK STARTS`, then `CHECK FAILED`, then a dashed `NO NEW CARD` with `log · announcements: …` and `the log keeps the line; the old card stays`. The final phase keeps the old card and adds no new one.

### Where the code does it

`checkAnnouncements` runs the fetch in the background; on error it calls `log.Printf("announcements: %v", err)` and returns, so no card is posted (`Voxt/shell_announcement_controller.go:122-125`). The dialog view state is built only when an announcement is opened: `buildAnnouncementViewState` sets `Sub` to the date plus `· Version X` when the note has a version (`Voxt/shell_announcement_view_state.go:22-28`). The full note stays in `current` for Settings → About → Updates (`shell_announcement_controller.go:129,148`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| new cards on a failed check | 0 | `:122-125` |
| log lines per failed check | 1 | `log.Printf("announcements: %v", err)`, `:123` |
| places the full note is kept | 2 (document, Settings) | `current`, `:129,148` |
| dialog drawn in this chapter | none | constructed; the view state is not rendered here |

### Not expanded in this deep dive

This does not draw the announcement dialog's title, date or body, or the Settings → About → Updates layout. It does not replay the ten-minute timing.

### Next

The failure path and the shown-version memory are the end of this drawer. The appendix closes here; the next update runs the same path for the new version.
