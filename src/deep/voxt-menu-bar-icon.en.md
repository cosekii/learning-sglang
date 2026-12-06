## Step 1 · One microphone, one dot

> **In one line:** The menu bar shows one microphone; while a session listens or works, the same image grows a solid dot at its top right.

- The bar at rest holds only the microphone. When a session starts, the drawing adds one dot; nothing else on the icon changes.
- The first menu item is `Start transcribing` at rest and `Stop transcribing` while a session runs. The item and the icon describe the same state.
- A meeting also lights the dot, not only a dictation, because the tray asks whether a session is live or a meeting is active.

### The two images

`trayShowsRecording` returns true when the session state is live or a meeting is active (`Voxt/tray.go:176-179`). The tray is created with `trayicon.Icon(live)` and `IconIsTemplate: true` (`Voxt/tray.go:69-77`). The package has exactly two embedded PNGs, `Idle` and `Recording` (`Voxt/internal/trayicon/trayicon.go:34-47`). Both are 36×36 pixels and MyGo shows a tray icon 18 points tall, one image pixel per device pixel on a Retina screen.

The icon is a template image: macOS tints it for a light or dark menu bar, so the drawing is only the shape. The recording image is the same microphone with a solid dot at its top right and a transparent gap around the dot; the dot is part of the image, not a second icon.

### The menu label

`trayItems` builds the first item as `Start transcribing`, and replaces it with `Stop transcribing` while `a.sess.State.Live()` (`Voxt/tray.go:200-203`). Both changes come from the same state, so a reader can check one against the other.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| image size | 36 × 36 px | `trayicon.Size`, `trayicon.go:29-30` |
| shown height | 18 pt | MyGo's tray, noted in `trayicon.go:3-8` and `tray.go:70` |
| icon states | 2 (`Idle`, `Recording`) | `trayicon.go:34-47` |

### Not on the stage

The app can also start a meeting from the menu, and the menu changes while an update is waiting; neither is drawn. The stage shows the menu bar's top-right corner, not the whole screen.

### Next

The menu under the icon is more than Start and Stop: it also lists recent results and the microphones.

## Step 2 · The last three results

> **In one line:** The menu shows the three newest results that finished with text; each line is cut to 26 display units, and clicking one copies the whole text.

- The history list has four entries. Three are done and have text; one failed and has no text. Only the three done ones appear in the menu.
- A long result is cut with an ellipsis at 26 display units. A Han character counts two units, so the line is about 13 Han characters or 26 Latin letters.
- The tooltip keeps the whole text up to 400 characters. A copy shows no toast when it works and a toast when it fails.

### Which entries and how wide

`RecentResults` walks the newest entries and keeps those with `StatusDone` and a non-empty `Result` (`Voxt/internal/uitext/history.go:156-170`). `trayItems` asks for `trayRecentN = 3` and puts them under the disabled `Recent results` heading (`Voxt/tray.go:46, 249-253`).

`TrayLabel` first joins every run of whitespace into one space. If the line is no wider than `TrayRecentWidth = 26` display units it is unchanged; otherwise it cuts at 25 units, leaves room for the ellipsis, backs up to a space when the cut would fall inside a Latin word, trims trailing punctuation, and appends `…` (`Voxt/internal/uitext/format.go:121-160`). A CJK letter counts 2, every other rune 1 (`DisplayWidth`).

`trayTip` trims the text and cuts it at `trayTipRunes = 400` characters for the menu item's tooltip (`Voxt/tray.go:129-135`). `copyRecent(text, true)` writes the full text to the clipboard and calls a toast only when the write fails (`Voxt/tray.go:286-300`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| entries listed | 3 | `trayRecentN`, `tray.go:46` |
| label width | 26 display units | `TrayRecentWidth`, `format.go:126` |
| Han character | 2 units | `runeWidth`, `format.go:178-190` |
| tooltip | 400 characters | `trayTipRunes`, `tray.go:47` |

### Not on the stage

The stage does not draw the tooltip's text, the exact space-backup rule, or the toast's wording. The example lines are constructed; the limit, the width and the tooltip size are the public constants.

### Next

A second list in the same menu is the microphones, and clicking one changes what the next recording uses.

## Step 3 · The microphone submenu

> **In one line:** The Microphone submenu checks the input a recording would use; clicking a device moves it to the front of the ordered list, and the Settings list follows.

- The menu lists the devices the helper read last, with a filled mark on the one a recording would use.
- Clicking a device moves it to the front of `Audio.devices`; if it was not in the list, it is added and its name is remembered.
- With no devices, the submenu has one disabled row, `No microphone available`.

### The ordered list

`trayMicrophones` reads `a.audio.devices`, the inputs the helper listed last. With an empty list it returns one disabled item (`Voxt/tray.go:267-275`). Otherwise every device is a radio item, checked when its id equals `deviceInUse(a.prefs.Audio.Devices, a.audio.devices)` (`Voxt/tray.go:275-284`).

A click calls `useDevice`, which moves the chosen device to the front of the preference list and adds it when it was absent (`Voxt/tray.go:226`; `Voxt/docs/behavior.md` §9.1). Settings → Audio reads the same ordered list, so the next recording follows the click.

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| devices drawn | 3 | constructed example |
| disabled rows with no devices | 1 | `tray.go:269-272` |
| order | preference list, first first | `behavior.md` §9.1 |

### Not on the stage

The stage does not draw the helper's device read, the `Audio.devices` document, or the auto-switch rule for plugged-in devices. Device names are constructed.

### Next

The last item on the menu is Quit; the window's close button is a different question.

## Step 4 · Closing the window, or quitting

> **In one line:** With both settings on, closing the window only hides it and the app keeps running in the menu bar; turning Keep running off makes the close quit.

- Two settings sit beside the window: `Show in the menu bar` and `Keep running when the window closes`. Both default to on.
- Closing while both are on hides the window. The menu bar icon stays, and the shortcuts keep working.
- Turning Keep running off makes the close quit the app. The Dock icon or the menu reopens the window; with the menu bar icon off, the Dock menu still lists the actions.

### The close path

`windowClosing` prevents the close and hides the window only when `a.prefs.General.CloseToTray` is true, no quit is in progress, and `a.tray != nil` (`Voxt/tray.go:337-344`). If any of those is false, the close proceeds and `OnClosed` quits the app (`Voxt/tray.go:313-315`).

`reopenWindow` shows the window again; both the Dock icon's activation and the menu call it (`Voxt/tray.go:316, 354-359`). `applyTray` builds the Dock menu even when `general.menuBar` is off, using the conversations already read (`Voxt/tray.go:55-60`).

The defaults are in the settings document: `general.menuBar` and `general.closeToTray` are both `true` (`Voxt/docs/settings.md:90-92`).

### The numbers on the stage

| setting | default | where it comes from |
| --- | --- | --- |
| `general.menuBar` | `true` | `settings.md:90` |
| `general.closeToTray` | `true` | `settings.md:92` |
| tray must exist to hide | yes | `tray.go:340` |

### Not on the stage

The stage does not draw the Dock menu's session list, the update items, or the Quit path's cleanup. It shows one window and the two settings that decide hide or quit.

### Next

The appendix ends here. Earlier chapters cover what the icon and menu operate: Ch. 1 the session, Ch. 9 the history the recent results come from, and Ch. 23 the pill that shows while you speak.
