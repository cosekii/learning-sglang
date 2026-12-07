## Step 1 · One microphone, two PNGs

> **In one line:** The menu bar swaps one microphone image for another: the Recording PNG adds a solid dot, and the dot lights while a session is live or a meeting is active.

- At rest the icon is the `Idle` PNG. While a session listens or works it swaps to the `Recording` PNG, the same microphone with a dot.
- The first menu item reads `Start transcribing` while the session is not live and `Stop transcribing` while it is.
- A meeting shows the dot but leaves the label at `Start transcribing`, because the two questions are different.

### Two images and two questions

The package embeds two 36×36 template PNGs, `Idle` and `Recording`, and `trayicon.Icon` picks one (`Voxt/internal/trayicon/trayicon.go:32-38`; `Size` is at `:20-21`). MyGo shows the tray icon 18 points tall, so a Retina screen maps one image pixel to one device pixel. Both are template images; macOS tints them for the menu bar.

The dot state is `trayShowsRecording`, which returns `a.sess.State.Live() || a.meetingActive()` (`Voxt/tray.go:176-179`). The first menu item is chosen only from `a.sess.State.Live()` (`Voxt/tray.go:200-203`). A meeting alone therefore shows the `Recording` PNG and the dot while the item still reads `Start transcribing`; the stage draws that case beside the dictation case so the two inputs are not conflated.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| image size | 36 × 36 px | `trayicon.Size`, `trayicon.go:20-21` |
| shown height | 18 pt | MyGo's tray, `trayicon.go:4-7`, `tray.go:70` |
| icon PNGs | 2 (`Idle`, `Recording`) | `trayicon.go:32-38` |

### Not on the stage

The app can also start a meeting from the menu, and the menu changes while an update is waiting; neither is drawn. The stage shows the menu bar's top-right corner, not the whole screen.

### Next

The menu under the icon lists recent results and the microphones; Step 2 takes the recent results.

## Step 2 · The last three results

> **In one line:** The menu shows the three newest results that finished with text, each the same entry's result cut to 26 display units; clicking one copies the whole text and confirms with a Copied toast.

- The history list has four entries. Three are done and have text; one failed and has no text. Only the three done ones appear in the menu.
- The first history row and the first menu row are the same result: the menu shows that entry's `Result`, cut to 26 display units.
- The tooltip keeps the whole text up to 400 characters. A successful copy shows `Copied`; a failed write shows `Could not copy`.

### Which entries, and the same result

`RecentResults` walks the newest entries and keeps those with `StatusDone` and a non-empty `Result` (`Voxt/internal/uitext/history.go:154-167`). `trayItems` asks for `trayRecentN = 3` and labels each row `Copy: <TrayLabel(result)>` under the disabled `Recent results` heading (`Voxt/tray.go:46, 249-253`). The history panel and the menu therefore show one string, not two different sentences.

`TrayLabel` joins every run of whitespace into one space, cuts at `TrayRecentWidth = 26` display units, leaves room for the ellipsis, backs up to a space when the cut would fall inside a Latin word, trims trailing punctuation, and appends `…` (`Voxt/internal/uitext/format.go:121-153`). A CJK letter counts 2, a combining mark, U+200B or U+FE0F counts 0, and every other rune 1 (`runeWidth`, `format.go:168-176`; `WideRune`, `format.go:188-193`). `trayTip` cuts the tooltip at `trayTipRunes = 400` characters (`Voxt/tray.go:129-135`).

`copyRecent(text, true)` writes the whole text and, when the write succeeds, calls `a.toast(i18n.T("Copied"))` (`Voxt/tray.go:284-296`); `TestTrayRecent` expects two `Copied` toasts (`Voxt/tray_test.go:135`). A failed write calls `a.toast(i18n.T("Could not copy: %v", err))` and returns, so the success and failure toasts are separate branches.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| entries listed | 3 | `trayRecentN`, `tray.go:46` |
| label width | 26 display units | `TrayRecentWidth`, `format.go:126` |
| Han character | 2 units | `runeWidth`, `format.go:168-176` |
| combining mark, U+200B, U+FE0F | 0 units | `runeWidth`, `format.go:168-176` |
| tooltip | 400 characters | `trayTipRunes`, `tray.go:47` |
| success toast | `Copied` | `tray.go:294`, `tray_test.go:135` |

### Not on the stage

The stage does not draw the tooltip's text or the exact space-backup rule; the first row is one constructed result shown whole in history and cut in the menu.

### Next

A second list in the same menu is the microphones; Step 3 separates its check from the menu order.

## Step 3 · The microphone submenu

> **In one line:** The Microphone submenu keeps the order the helper last reported and only moves its check; clicking a device moves it to the front of the Settings preference list.

- The submenu lists the devices the helper read last, in that order, with a filled mark on the one a recording would use.
- Clicking AirPods Pro moves the check to that row; the submenu order does not change.
- Settings → Audio reorders its preference list to put AirPods Pro first, so the next recording uses it.

### The two lists

`trayMicrophones` builds the submenu from `a.audio.devices`, the inputs the helper listed last (`Voxt/tray.go:267-279`). Every row is a radio item checked when its id equals `deviceInUse(...)`. The submenu iterates `a.audio.devices` in its existing order; it does not sort by the preference list.

The click calls `useDevice`, which rewrites `settings.Audio.Devices` with the chosen id first and keeps its name (`Voxt/tray.go:226`; `Voxt/settings_audio_controller.go:130-135`). The Settings page reads that preference list, so it reorders. `TestTrayMicrophone` expects the submenu to stay `[MacBook Air Microphone, AirPods Pro ✓]` after the click while the saved `Devices` becomes `[AirPodsPro:input, BuiltInMicrophoneDevice]` (`Voxt/tray_test.go:171-186`).

With an empty `a.audio.devices`, the submenu is one disabled `No microphone available` row (`Voxt/tray.go:269-272`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| devices drawn | 3 | constructed example |
| disabled rows with no devices | 1 | `tray.go:269-272` |
| submenu order | last helper read | `tray.go:267-279` |
| Settings order | preference list, first first | `settings_audio_controller.go:130-135` |

### Not on the stage

The stage does not draw the helper's device read or the `Audio.devices` document. Device names are constructed.

### Next

The last menu items are Open Voxt, Settings and Quit; closing the window is a different question.

## Step 4 · Closing the window, or quitting

> **In one line:** With Keep running on, closing hides the window and the menu item Open Voxt shows it again; with Keep running off, the close quits the app and nothing brings it back.

- Both settings start on. Closing the window makes it disappear while the menu bar icon stays.
- `Open Voxt` in the menu shows the window again; the Dock icon does the same when the app is activated.
- A separate off case shows the same close with Keep running off: the app quits and no menu item is reached.

### The close, the reopen and the off case

`windowClosing` prevents the close and hides the window only when `a.prefs.General.CloseToTray` is true, no quit is in progress, and `a.tray != nil` (`Voxt/tray.go:337-344`). If any is false, the close proceeds and `OnClosed` quits the app (`Voxt/tray.go:313-315`). A meeting does not change this test: `windowClosing` reads only the setting, the quit flag and the tray.

The menu's `Open Voxt` item calls `a.showMainWindow` (`Voxt/tray.go:255-258`), whose body calls `a.life.Show()` when there is a window (`Voxt/tray.go:296-304`). The Dock icon uses a different path: `OnActivate` calls `reopenWindow`, which shows the window when it is not visible (`Voxt/tray.go:316, 354-359`). The stage uses the menu item, so it names `showMainWindow`.

The defaults are in the settings document: `general.menuBar` and `general.closeToTray` are both `true` (`Voxt/docs/settings.md:90-92`).

### The numbers on the stage

| setting | default | where it comes from |
| --- | --- | --- |
| `general.menuBar` | `true` | `settings.md:90` |
| `general.closeToTray` | `true` | `settings.md:92` |
| hide requires the tray | yes | `tray.go:340` |
| menu reopen | `showMainWindow` | `tray.go:255-258, 296-304` |

### Not on the stage

The stage does not draw the Dock menu's session list or the update items. It shows one window through visible, hidden and visible again, plus the separate Keep-running-off close.

### Next

The window can hide while the app keeps working. What runs behind it? The next appendix follows the helper process the app starts, greets with `helper.hello`, and restarts when it dies (Ch. 30).
