## Step 1 · The address behind the tab

> **In one line:** Meeting detection needs to know whether a browser tab is a meeting page, and Chrome keeps the address in a page tree it builds only when asked. The same address also matches app-enhancement rules, which compare host and path; the meeting check compares the host alone.

### On the stage

- A browser window: its address bar fills with `meet.google.com`, and the page below is marked `page tree: a map, built when asked`; asking may take about 2 s, an observation, not a bound.
- A card on the right: app rules compare host and path; the meeting check compares the host only; the address is not kept and never sent to a model.
- A cost panel compares the browser with the tree off and then `ON + URL RETRIES`: CPU on one core `71% → 79%` and memory `1,592 → 1,599 MiB`, both the median of three samples; 19 of 20 frames at or under `17.5 ms`. The difference covers the tree and the URL reads together.

### The numbers on the stage

| Value | Meaning |
|---|---|
| `meet.google.com` | the host; the meeting check compares only the host |
| about 2 s | how long Chrome may take to build the page tree after being asked (observed, not a bound) |
| 71% → 79% | CPU of one core, tree off → on + URL retries, median of three samples |
| 1,592 → 1,599 MiB | Chrome's RSS sum, same two cells, median of three samples |
| 17.5 ms | p95 frame time: 19 of 20 frames at or under it, unchanged |

### In code

A browser's front tab is read with Accessibility only, no AppleScript, so the user never grants per-browser Automation consent (`Voxt/docs/helper-protocol.md` §4; the decision is recorded in `Voxt/docs/behavior.md` §4.6). The address serves two readers. App-enhancement rules match `host + path`: `Address` keeps both and `MatchPattern` globs the joined string (`Voxt/internal/appctx/url.go:11-20,152-164`). Meeting detection uses `meetdetect.Web`, which compares the host alone. The address is not kept and never sent to a model (`helper-protocol.md` §4). Chromium builds a page's accessibility tree only when a client asks, and Chrome may take two seconds to build it (`helper-protocol.md:132`; `FrontApps.swift:12-15`). The cost is measured in `Voxt/docs/chrome-accessibility-validation.md`: each cell is p95 frame ms / CPU % of one core / RSS sum MiB, using the median of three samples (line 19), and the on column is `On + URL retries` (line 21). On a 10,000-row page, Chrome 158 read 71.21% of one core and a 1,592.3 MiB RSS sum with the tree off, and 79.18% and 1,598.7 MiB with it on plus URL retries; p95 frame time stayed 17.5 ms (19 of 20 frames at or under it). One core is 100%, the memory is an RSS sum that counts shared pages more than once, and the samples are short and synthetic, not a leak test.

### Next

The address exists only if Chrome has built the page tree. Step 2 shows how the helper asks for it.

## Step 2 · Ask for the page tree

> **In one line:** As a browser comes to the front the helper sets `AXManualAccessibility`; Chrome rejects that name and the helper sets `AXEnhancedUserInterface` instead, claiming activation once and a retry once per process.

### On the stage

- The switch starts off, with no page tree.
- The helper asks `AXManualAccessibility`; Chrome rejects it.
- The helper asks `AXEnhancedUserInterface`; the tree is on and the address can be read.
- A side note says Electron apps accept the first ask, Chromium/Chrome need the second, and the helper activates once and retries once per process.

### The numbers on the stage

| Value | Meaning |
|---|---|
| activate once, retry once | the helper claims `.activation` and `.retry` separately for each pid |

### Derived · not drawn

Each accessibility request uses a 0.3 s messaging timeout (`FrontApps.swift:76`); this step does not draw that timeout.

### In code

`FrontApps.activated` runs when `NSWorkspace` reports a new front app; `manual.wants` is true for an Electron app or one of the bundle ids the app sends with `app.configure`, and `manual.claim(pid:, .activation)` makes the activation ask happen once per process (`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:121-134`; `Voxt/helper/Sources/VoxtNewHelperKit/ManualAccessibility.swift:35-44`). `setManualAccessibility` first sets `AXManualAccessibility`; when the setter returns an error and the bundle is listed, it sets `AXEnhancedUserInterface` instead and records that it owns the attribute (`FrontApps.swift:70-97`). The retry from Step 3 is a separate claim: `Browser.url` calls `claim(pid:, .retry)` before setting the attribute again (`Browser.swift:57-60`; `ManualAccessibility.swift:13-18,39-44`), so per process there are two asks at most, one on activation and one on a retry. Chrome forwards to `NSApplication` after enabling accessibility and may still return an error, so the code logs the request but does not treat the error as a failure (`FrontApps.swift:93-96`). `app.configure` replaces the browser list; when the browser in front is one of them it is asked now, because it came to the front before the list arrived (`FrontApps.swift:57-67`). The split is also in `Voxt/docs/behavior.md` §4.4.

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

### Derived · not drawn

One element answers within a 0.3 s messaging timeout, and meeting detection gives the whole `browser.url` call a 2 s timeout (`Browser.swift:110`; `meeting_detect.go:229`). Neither timeout is drawn in this step.

### In code

`Browser.read` takes the focused element's parent chain (up to 60 links), finds the outermost `AXWebArea`, and returns its `AXURL` (`Voxt/helper/Sources/VoxtNewHelper/Browser.swift:113-125`). Else it reads the focused window's `AXDocument` (`Browser.swift:129-133`). Else it walks the window breadth first, at most `maxNodes` = 400, and returns the first `AXWebArea`'s `AXURL` (`Browser.swift:33,135-150`). When none finds an address and the browser is an Electron app or listed, `Browser.url` sets the attribute (`front.setManualAccessibility`), sleeps `retryWaitMs` = 150 ms, reads once more, and sets `retried` (`Browser.swift:35-67,70`). The three `via` names and the 400-node bound are in `Voxt/docs/helper-protocol.md` §4 and `Voxt/docs/behavior.md` §4.6.

### Next

A browser that records a non-meeting tab still gets re-read. Step 4 shows the spacing and how the switch goes back off.

## Step 4 · Space the reads, switch off

> **In one line:** While a browser records and its tab is unreadable or not a meeting page, it is re-read after 1 s, then 2 s, then every 5 s; bringing it to the front reads at once and resets that spacing, and when it leaves the list the helper sets the enhanced attribute back to false only if it read it false before.

### On the stage

- A retry timeline on one cumulative scale, 0, 1, 3, 8 and 13 seconds: the first read, then `+1 s`, `+2 s`, then every `5 s`.
- A red arrow back to the front: read now, reset the spacing.
- A restore panel appears at the end: on leaving the list, set the switch back to false only if it was read false before; an already-on or unreadable attribute is left alone; a crash cannot restore it, so restoration is best effort.
- A closing line scopes the address: the meeting check compares the host only, app rules compare host and path, it is not kept and never sent.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 0, 1, 3, 8, 13 s | one cumulative time scale: first read, +1 s, +2 s, +5 s, +5 s |
| 1 s | `meetingTabAgain`, the first retry |
| 2 s | the second retry |
| 5 s | every later retry while it records a non-meeting tab |
| best effort | restoration can fail; a helper crash cannot restore the attribute |

### In code

`readMeetingTabNow` sends `browser.url` for a browser that records, with a 2 s timeout. If the browser has let go of the microphone it drops the entry; otherwise, when the tab is unreadable or not a meeting page, it sets a `meetingTabRetry` whose delay is 1 s, then 2 s, then 5 s, and schedules the next read (`Voxt/meeting_detect.go:228-251`). `meetingTabFront` clears the retry entry when that browser comes to the front, so the backoff is bypassed and reset (`meeting_detect.go:277-286`). `releaseUnusedAccessibility` sets `AXEnhancedUserInterface` false for a pid that left the list, but only pids whose attribute was read false before the helper enabled it are recorded at all; an already-on or unreadable attribute is left alone (`Voxt/helper/Sources/VoxtNewHelper/FrontApps.swift:100-113`). The retry ask is its own `.retry` claim, separate from activation (`Browser.swift:57-60`). The documented boundary is the same: restoration is best effort, another accessibility client may own the tree, and a crash cannot restore it (`Voxt/docs/helper-protocol.md` §4). The address is used for app rules (host and path) and the meeting check (host only); it is not kept and never sent to a model (`helper-protocol.md:132`).

### Next

The browser reads stop when no browser records and the stored switch goes back off. Chapter 28 Step 1 follows the voice command that stops a recording: say the chosen word last, pause, and the recording stops as if you pressed Stop.
