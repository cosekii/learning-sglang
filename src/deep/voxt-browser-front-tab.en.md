## Step 1 · The address behind the tab

> **In one line:** To tell whether a browser tab is a meeting page, Voxt reads the tab's address, but Chrome keeps that address in a page tree it builds only when asked; asking turns on a hidden switch that costs Chrome CPU and memory, so Voxt reads only what it needs and turns the switch back off.

### On the stage

- A browser window: its address bar fills with `meet.google.com`, and the page below is marked `page tree: a map, built when asked`.
- A card on the right says the address is used only to match a meeting page: compare the host, not kept, never sent to a model.
- A cost panel compares the browser with the switch off and on for the same 10,000-row page: CPU on one core `71% → 79%`, memory `1,592 → 1,599 MiB`, frame time `17.5 ms` both.

### The numbers on the stage

| Value | Meaning |
|---|---|
| `meet.google.com` | the host Voxt compares; only the host is used, not the path |
| up to 2 s | how long Chrome may take to build the page tree after being asked |
| 71% → 79% | CPU of one core, tree off → on, p95 of three samples |
| 1,592 → 1,599 MiB | Chrome's RSS sum, tree off → on, same samples |
| 17.5 ms | p95 frame time, unchanged |

### In code

A browser's front tab is read with Accessibility only, no AppleScript, so the user never grants per-browser Automation consent (`Voxt/docs/helper-protocol.md` §4; the decision is recorded in `Voxt/docs/behavior.md` §4.6). The address is used only to match a meeting's page: `meetdetect.Web` compares the host, and the URL is not kept and never sent to a model (`Voxt/docs/helper-protocol.md` §4). Chromium browsers build a page's accessibility tree only when a client asks, and only a moment later (`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:12-15`). The cost of leaving the enhanced tree on is measured in `Voxt/docs/chrome-accessibility-validation.md`: on a 10,000-row page, Chrome 158 read 71.21% of one core and a 1,592.3 MiB RSS sum with the tree off, and 79.18% and 1,598.7 MiB with it on; p95 frame time stayed 17.5 ms. One core is 100%, and the memory is an RSS sum that counts shared pages more than once. These are short synthetic samples, not a leak test.

### Next

The address exists only if Chrome has built the page tree. Step 2 shows how the helper asks for it, and why Chrome needs a second name.

## Step 2 · Ask for the page tree

> **In one line:** As a browser comes to the front, the helper asks for `AXManualAccessibility`; Chrome rejects that name and the helper asks for `AXEnhancedUserInterface` instead, once per process.

### On the stage

- The switch starts off, with no page tree.
- The helper asks `AXManualAccessibility`; Chrome rejects it.
- The helper asks `AXEnhancedUserInterface`; the tree is on and the address can be read.
- A side note says Electron apps accept the first ask, Chromium/Chrome need the second, and each process is asked once.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 0.3 s | the messaging timeout for each accessibility request |
| once per process | the helper claims the pid before asking, so a repeated activation does not ask again |

### In code

`FrontApps.activated` runs when `NSWorkspace` reports a new front app; `manual.wants` is true for an Electron app or one of the bundle ids the app sends with `app.configure`, and `manual.claim(pid:)` makes the ask happen once per process (`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:121-134`; `Voxt/helper/Sources/VoxtNewHelperKit/ManualAccessibility.swift:35-44`). `setManualAccessibility` first sets `AXManualAccessibility`; when the setter returns an error and the bundle is listed, it sets `AXEnhancedUserInterface` instead and records that it owns the attribute (`FrontApps.swift:70-97`). Chrome forwards to `NSApplication` after enabling accessibility and may still return an error, so the code logs the request but does not treat the error as a failure (`FrontApps.swift:93-96`). `app.configure` replaces the browser list; when the browser in front is one of them it is asked now, because it came to the front before the list arrived (`FrontApps.swift:57-67`). The `AXManualAccessibility`/`AXEnhancedUserInterface` split is also in `Voxt/docs/behavior.md` §4.4.

### Next

With the tree built, the helper still has to find the address inside it. Step 3 shows the three places it tries.

## Step 3 · Find the address

> **In one line:** The helper takes the address from the focused page box, else the focused window's document, else the first page box it finds breadth first; if none has one, it asks for the tree again, waits 150 ms and reads once more.

### On the stage

- Three probes in order: the focused page box's `AXURL` (`ax-focus`); the focused window's `AXDocument` (`ax-document`); the first page box found breadth first, up to 400 nodes (`ax-weburl`).
- For this tab all three miss.
- Then the helper sets the attribute, waits 150 ms, reads once more, and marks the result `retried: true`.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 400 | the most nodes the breadth-first search visits |
| 150 ms | the wait after asking again, so Chromium can build the tree |
| 0.3 s | the messaging timeout for one element |
| 2 s | the app's timeout when meeting detection asks for the address |

### In code

`Browser.read` takes the focused element's parent chain (up to 60 links), finds the outermost `AXWebArea`, and returns its `AXURL` (`Voxt/helper/Sources/VoxtNewHelper/Browser.swift:113-125`). Else it reads the focused window's `AXDocument` (`Browser.swift:129-133`). Else it walks the window breadth first, at most `maxNodes` = 400, and returns the first `AXWebArea`'s `AXURL` (`Browser.swift:33,135-150`). When none finds an address and the browser is an Electron app or listed, `Browser.url` sets the attribute (`front.setManualAccessibility`), sleeps `retryWaitMs` = 150 ms, reads once more, and sets `retried` (`Browser.swift:35-67,70`). The three `via` names and the 400-node bound are in `Voxt/docs/helper-protocol.md` §4 and `Voxt/docs/behavior.md` §4.6.

### Next

A tab that is not a meeting page still gets re-read while its browser records. Step 4 shows the spacing and how the switch goes back off.

## Step 4 · Space the reads, switch off

> **In one line:** A tab that is not a meeting page is re-read after 1 s, then 2 s, then every 5 s; bringing the browser to the front reads at once and resets that spacing, and when the browser leaves the list the helper sets the enhanced attribute back to false only if it read it false before.

### On the stage

- A retry timeline: the first read, then `+1 s`, `+2 s`, then every `5 s`.
- A red arrow back to the front: read now, reset the spacing.
- A restore panel: on leaving the list, set the switch back to false only if it was read false before; an already-on or unreadable attribute is left alone; a crash cannot restore it, so restoration is best effort.
- A closing line: the address is only for matching; the host is compared, not kept, never sent.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 1 s | `meetingTabAgain`, the first retry |
| 2 s | the second retry |
| 5 s | every later retry while the tab is not a meeting page |
| best effort | restoration can fail; a helper crash cannot restore the attribute |

### In code

`readMeetingTabNow` sends `browser.url` for a browser that records, with a 2 s timeout; a miss or an unreadable tab sets a `meetingTabRetry` whose delay is 1 s, then 2 s, then 5 s, and schedules the next read (`Voxt/meeting_detect.go:228-251`). `meetingTabFront` clears the retry entry when that browser comes to the front, so the backoff is bypassed and reset (`meeting_detect.go:277-286`). `releaseUnusedAccessibility` sets `AXEnhancedUserInterface` false for a pid that left the list, but only pids whose attribute was read false before the helper enabled it are recorded at all; an already-on or unreadable attribute is left alone (`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:100-113`). The documented boundary is the same: restoration is best effort, another accessibility client may own the tree, and a crash cannot restore it (`Voxt/docs/helper-protocol.md` §4). The URL is used only to match a meeting page and is never sent to a model (`helper-protocol.md` §4).
