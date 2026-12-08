## Step 1 · A list on a server

> **In one line:** After an update, Voxt has no release notes of its own; it reads a short list from a server and keeps the note for the version you are running.

- The list lives at `https://voxt.actnow.dev/api/app/notifications`, the same server Voxt 1.x used.
- One entry carries `id`, `title`, `content`, `version` and `publishedAt`.
- `Fetch` sorts the usable entries newest first by `publishedAt`.

### What the stage shows

The running version, 2.0.4, sits in a card on the left with no release note inside it. A server card on the right holds three notes: 2.0.3, 2.0.4 and 2.0.5. The 2.0.4 row turns accent once the note for the running version is the one pulled out, and a `WHAT'S NEW · 2.0.4` card appears below the version card.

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

This does not cover how the server chooses what to publish, or the cover image an entry may carry (Voxt ignores it). It does not draw the dialog yet; Step 5 does.

### Next

If the note is on a server, when does Voxt go and read it? Step 2 is the timing.

## Step 2 · When it checks

> **In one line:** It checks at startup and whenever it comes back to the front, at most once every ten minutes, and the request carries only a revision string.

- `OnDidBecomeActive` and startup both call `checkAnnouncements`.
- A check returns at once while another runs or while the last one began under ten minutes ago.
- Each check has a twelve-second timeout, uses the downloads' network client, and sends only a revision.

### What the stage shows

A timeline runs from `start` to `back to front`. The first dot lights at startup; the second lights when the app comes to the front at least ten minutes later. The last phase opens a card listing what the request carries: a revision, and no version, language or identity.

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

> **In one line:** It reads a manifest with a revision; the same revision and the same app version mean the list is skipped, and a changed app version reads the list anyway.

- `Fetch` GETs `<base>/manifest`, which must carry `schemaVersion` 1.
- When the manifest revision equals the one read last, it returns without reading the list.
- The controller clears that remembered revision when the running app version differs, so a version change re-reads the list.

### What the stage shows

The stored document on the left holds `revision · r7`. A manifest card on the right arrives with `schemaVersion · 1` and the same `revision · r7`. When both revisions match and the version is unchanged, a dashed box reads `GET THE LIST · SKIPPED`. When the app version changed, a solid box reads `GET THE LIST · READ` with `GET /notifications?revision=r7`.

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

This does not cover HTTP caching headers; the revision string is the whole cache key. It does not draw the `ErrChanged` retry as a separate lap.

### Next

Once the list is read, which entries survive and which one becomes the card? Step 4 is the filter and the pick.

## Step 4 · Keep your version's note

> **In one line:** It drops notes for 1.x and, in English, notes written mostly in Chinese, then keeps the note whose version equals the running version as one card.

- `For` drops an announcement whose version major is below 2.
- Unless the locale is Chinese, it also drops a note written mostly in Chinese.
- The controller keeps the note whose trimmed `version` equals the running version and shows it once.

### What the stage shows

The server list holds five notes: 1.9.2, 2.0.3, 2.0.4, 2.0.5 and a mostly-Chinese 2.0.4 note, newest first. The 1.9.2 row is struck once the 1.x filter runs; in English the mostly-Chinese 2.0.4 row is struck next; the 2.0.4 row for the running version turns accent; and a `WHAT'S NEW · 2.0.4` card appears. The other versions stay in the list but do not become a card.

### Where the code does it

`For` removes a note whose version major, parsed after cutting at the first `.`, is below 2; it counts Han characters against Latin words and, when `chinese` is false, drops a note where Han outnumbers the Latin words; a version that does not parse is kept (`Voxt/internal/announce/announce.go:99-122`). The controller loops the surviving notes and keeps the one whose `strings.TrimSpace(n.Version) == version`, building an info notification with id `announcement/<id>`, link `action:announcement`, and the running version (`Voxt/shell_announcement_controller.go:132-137`). It shows a card only when `seen.ShownVersion != version` and the id is not in the old `ids` list (`:139`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| notes in the constructed list | 5 | constructed |
| dropped as 1.x | 1 | `m < 2`, `announce.go:107` |
| dropped as mostly Chinese (English UI) | 1 | `han > words`, `announce.go:121` |
| kept as the running version | 1 (2.0.4) | controller pick, `shell_announcement_controller.go:134` |

### Not expanded in this deep dive

This does not cover how the server's Han-versus-Latin count decides a note near the boundary, or the old `ids` list beyond its use in the once-only check. It leaves out the full announcement body; Step 5 shows where it is kept.

### Next

The card shows; does it come back every time, and what happens when the check fails? Step 5 is the memory and the failure.

## Step 5 · Shown once; failures stay quiet

> **In one line:** The announcements document remembers the revision and the shown version, so the card appears once; a failed check shows no card and only writes a log line.

- The document stores `{revision, appVersion, shownVersion, current}`.
- The full notes for the running version stay in `current`, shown in Settings → About → Updates.
- A fetch error logs and returns without a card.

### What the stage shows

The announcements document lists `revision · r7`, `shownVersion`, and `current · 2.0.4`. The card appears first; then `shownVersion` becomes `2.0.4`; reopening the same version draws a dashed `SAME VERSION · NO CARD`; and a failed check draws `CHECK FAILED · NO CARD` with a log line and no card.

### Where the code does it

The document key is `announcements` (`Voxt/shell_announcement_controller.go:31`), and `announceSeen` holds `Revision`, `AppVersion`, `ShownVersion` and `Current` (`:79-84`). The controller writes `next` after the fetch and posts the card only when `show` is set (`:129,145,153`). A document that does not decode is read as nothing seen (`:101-104`). A failure logs `announcements: %v` and returns (`:122-125`). The dialog shows `Title`, a `Sub` of the date plus `· Version X` when the note has a version, and the body (`Voxt/shell_announcement_view_state.go:22-28`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| document key | `announcements` | `announceDoc`, `shell_announcement_controller.go:31` |
| times the card shows per version | 1 | `seen.ShownVersion != version`, `:139` |
| cards on a failed check | 0 | `:122-125` |
| places the full note is kept | 2 (document, Settings) | `current`, `:129,148` |

### Not expanded in this deep dive

This does not cover the document store's own failures beyond "keeps what it had", or the Settings → About → Updates page layout. It does not replay the ten-minute timing again.

### Next

The card and its notes are the end of this drawer. The appendix closes here; the next time an update lands, this same path runs again for the new version.
