## Step 1 · One page, every switch

> **In one line:** Every switch on Voxt's settings pages is one slot on one settings page, the copied cleanup prompt lives on the same page, and that page sits in the database as the row `settings:app`.

### On the stage

- **The Settings window** lists five rows: Keep history (off), Keep audio (on), Interface size (110%), Opening (3 s) and Language (中文), plus a Shortcuts row. These are this chapter's constructed choices.
- **One page** shows the same choices as named slots: `keepHistory: false`, `keepAudio: true`, `scale: 1.1`, `openingMillis: 3000`, `mainLanguage: "zh"`.
- **The database** holds one row under `documents` with the key `settings:app`; that row's text is the page.
- **The copied prompt** sits on the same page: the line `+ the copied prompt lives here too` marks that the transcribe prompt the benchmark zip copies is one more slot here, not a separate store.
- The point of the step: the switches are slots on one page, not hundreds of separate preferences.

### In code

The document's key is `settings:app` (`Voxt/internal/settings/service.go:16`), and it is one JSON document in the store's `documents` table (`Voxt/docs/settings.md:9`). The document shape is `Settings` (`Voxt/internal/settings/settings.go`), with `Privacy.KeepHistory` and `Privacy.KeepAudio` at `:106-107` and the appearance fields beside them. The cleanup prompt is a field of the same document (`Features.Transcribe.Prompt`), so it lives in this row too, which is why the collection script can read it back into `manifest.json` (Ch. 25 Step 4).

### Next

If the page lives in the database, when does Voxt read it, and what does a change write back? Step 2 shows the read and the write.

## Step 2 · Read once, write the whole page

> **In one line:** Voxt reads the page once at start and keeps it in memory; every change writes the whole page back, so a database edit made meanwhile is overwritten.

### On the stage

- **The database page** `settings:app` shows its five values and is read once into a copy in memory.
- **A switch changes** in memory: `keepAudio: true → false`.
- **The whole page** is written back, every field, not just the one that changed; the database's `keepAudio` turns `false` with the rest.
- **An external edit** sets the database `mainLanguage` to `"en"` while Voxt runs. Voxt does not see it, and the next save writes `"zh"` back over it, so the database matches memory again.

### In code

`Open` reads the document once at start into `Store.cur` (`Voxt/internal/settings/service.go:78-97`). `Update` takes a copy, applies the change, normalizes it, marshals the whole document and writes it with `docs.Put` (`service.go:112-141`). The docs state the consequence: a change made while Voxt runs is not seen, and the next change from the app overwrites it (`Voxt/docs/settings.md:19`).

### Next

The page is read as a whole. What happens when one value does not fit the page's shape? Step 3 shows the type rule.

## Step 3 · Read as a whole, one bad type

> **In one line:** One value of the wrong type makes Voxt drop the whole page and start from the defaults, and the next change saves those defaults.

### On the stage

- **The page** has six typed slots: a boolean for each switch, a number for scale, integers for transparency and opening, a string for the language.
- **One bad edit** puts the string `"false"` where a boolean belongs; the slot turns red.
- **The decoder** reads the page as one unit; the bad slot fails the whole read.
- **A fresh page of defaults** replaces the user's page. The defaults are: Keep history on, Keep audio off, scale 1, transparency 8, opening 2000 ms, language empty.
- **The next save** writes those defaults back. The model setups and the finished setup guide are lost; their keys stay in the Keychain.

### In code

`Migrate` starts from `Defaults()`, then `json.Unmarshal`s the stored bytes into it; on error it returns `Defaults()` for the whole document (`Voxt/internal/settings/settings.go:404-411`). The docs give the rule and its cost: a known field with the wrong type (a string `"true"` for a boolean, `1.5` for an integer) makes Voxt load the defaults for all settings, and the next update persists them, losing every setting, the language-model setups and the finished setup guide; invalid JSON is treated the same (`Voxt/docs/settings.md:46`). The constructed example uses `keepHistory: "false"`; the defaults are `Privacy{KeepHistory: true}` (`settings.go:384`). The keys stay in the Keychain (`docs/settings.md:56`).

### Next

A page can keep its types and still have wrong names. Step 4 shows unknown, missing and misspelled names.

## Step 4 · Unknown, missing, misspelled names

> **In one line:** An unknown name drops at the next save, a missing one takes its default, and a misspelled one makes a second slot whose read is unclear.

### On the stage

- **Unknown:** `colour: "red"` is crossed out and dropped at the next save.
- **Missing:** `keepAudio` is absent, so it takes its default, `false`, shown in grey.
- **Misspelled:** `keephistory` sits beside `keepHistory`; the page now has two slots, and which one Voxt reads is not reliable. A question mark marks the doubt.
- The three names and values are constructed.

### In code

The rules are in `Voxt/docs/settings.md:47-49`: a field Voxt does not know is dropped at the next save; write names exactly, because `json_set` with `keephistory` adds a second field beside `keepHistory` and which of the two is read is not something to rely on; a missing field takes its default. The Go document uses exact JSON tags such as `json:"keepHistory"` (`Voxt/internal/settings/settings.go:106`).

### Next

Names and types can be right while a value is out of range. Step 5 shows what Voxt clamps and snaps at start.

## Step 5 · Values put back in range

> **In one line:** At start Voxt clamps, snaps or defaults a few values back into range; most other values it does not check.

### On the stage

- **Window transparency** is how see-through the window is in the transparent theme, in percent from 5 to 15. The constructed input 20 is clamped to 15, the nearest bound.
- **Interface size** is how big text and controls are, with offered sizes 0.9, 1, 1.1 and 1.25. The constructed input 0.97 snaps to the nearest offered size, 1.
- **Opening** is the start-up mark animation Voxt plays when the app starts; its length is offered as 3000, 2000 or 1000 ms (the slider runs from the turtle, 3 s, to the rabbit, 1 s). The constructed input 1400 is nearer 1000 than 2000, yet it becomes the default 2000. The opening slider offers only 3000, 2000 or 1000, so 1400 can only come from an edited document; when Voxt starts it reads the document and replaces 1400 with the default. Unlike interface size, opening length is not snapped: a value that is not 3000, 2000 or 1000 is replaced by the default 2000.
- **A dashed box** says most other values are not checked.
  - A **shortcut** is the keys you press, for example `RightOption`. Keys like `Option+Banana` cannot be parsed, so that feature has no working shortcut.
  - A **service id** is the id of a model service you set up, for example the language model id `openai`. If no service with that id is set up, that feature has no working model.
  - The red line shows both results (`⌘⌥? → no shortcut · unknown service id → no model`); the feature stays broken until you fix it on its page.
- The inputs 20, 0.97 and 1400 are constructed; the bad chord `Option+Banana` and the missing `openai` setup are constructed examples.
- On phones the same three cards keep their purpose and numbers in shorter labels (`TRANSPARENCY · window see-through · 5–15%`, `SIZE · text/controls scale · 0.9/1/1.1/1.25`, `OPENING · start-up animation · 3000/2000/1000`); the dashed box shows the same shortcut and service-id definitions and examples in three compact lines (`shortcut = keys pressed; Option+Banana fails`, `service id = set-up service, e.g. openai`, `unknown id → no model · fix on its page`). The final line is `at start, not when you type` on both.

### In code

`normalize` clamps `WindowTransparency` to `MinWindowTransparency`–`MaxWindowTransparency` (5–15), snaps `Scale` to the nearest of `Scales` (0.9, 1, 1.1, 1.25), replaces an `OpeningMillis` that is not in `OpeningLengths` (3000, 2000, 1000) with `DefaultOpeningMillis` (2000), and bounds the sidebar and history-detail widths (`Voxt/internal/settings/service.go:167-195`, constants at `:25-59`). `WindowTransparency` is used by the transparent theme (`Voxt/internal/settings/settings.go:81`; `Voxt/docs/settings.md:102`). `Opening` plays Voxt's mark at each start and `OpeningMillis` is one of `OpeningLengths` (`settings.go:84-87`; `service.go:28-34`); the docs describe the slider as turtle 3 s to rabbit 1 s and say the row shows only while `appearance.opening` is on and Reduce motion is off (`Voxt/docs/settings.md:105-106`).

`hotkey.Parse` reads a shortcut's `keys`: modifiers from `Fn`, `Control`, `Option`, `Shift`, `Command` and a key from the key table, joined with `+` (`Voxt/internal/hotkey/hotkey.go:58-96,137-166`). `Option+Banana` fails because `Banana` is not in the table. The docs give valid shortcuts (`RightOption`, `RightOption+Shift`, …) and the object shape `{"keys": "...", "trigger": "..."}`, and say a shortcut Voxt cannot parse leaves that feature without a working shortcut (`Voxt/docs/settings.md:51,77`).

A feature names a service in `features.<feature>.llm` or `.asr` (`Voxt/internal/settings/features.go:108-118`). A provider's `id` is its preset id such as `openai`, `deepseek` or `doubao`, and “a service nobody set up has no entry” (`Voxt/internal/settings/providers.go:8-24`; `Voxt/docs/settings.md:79-80,284-292`). The constructed example sets `features.translate.llm` to `"openai"` while `providers.llm` has no `openai` entry: Translate then has no working model until the user fixes it on its page (`Voxt/docs/settings.md:51`).

### Next

So far everything is on the one page. Step 6 shows the two other places settings-like values live.

## Step 6 · Two places that are not the page

> **In one line:** API keys live in the Keychain, and four values can follow a file shared with other apps on this Mac; a per-key switch inside Voxt's own page decides which value Voxt uses.

### On the stage

- **The page** holds Voxt's own `general.language: "en"` and its own per-key switch `family.follow["general.language"]`, under `settings:app` in `voxtnew.db`.
- **The Keychain** service `VoxtNew` holds the keys under `llm.<id>` and `asr.<id>`; they are never on the page or in the log.
- **The shared file** `ActNow/settings.json` belongs to the other apps on this Mac, not people. It holds `general.language: "zh-Hans"` and the other three shared values (proxy, Hub endpoints, model folder).
- **The switch** lives on the page, not in the shared file. `true` means use the shared `"zh-Hans"`; `false` means use the page's own `"en"`.
- **The comparison:** input is own `"en"`, shared `"zh-Hans"`, `follow: true`; the operation flips the page's `follow` to `false`; the output is `VOXT USES` changing from `"zh-Hans"` to `"en"` on the same key. Both key values are constructed.

### In code

The whole settings document is one JSON document, `settings:app` (`Voxt/docs/settings.md:9`), and `family.follow` is a field of that same document (`docs/settings.md:354`); the pinned example updates it with `json_set(doc, '$.family.follow."general.language"', json('false'), '$.general.language', 'zh-Hans')` (`docs/settings.md:69`). In Go, `Family.Follow` is VoxtNew's map and `Follows` returns true for a missing key (`Voxt/internal/settings/family.go:21-50`). API keys and the ChatGPT sign-in live in the login Keychain, service `VoxtNew`, accounts `llm.<provider>` and `asr.<provider>`, never in the settings, database or logs (`Voxt/internal/secrets/secrets.go:3-6,46-47`; `docs/settings.md:10`). The shared file is read by the other apps on this Mac that use the model library (`docs/settings.md:60`), and `general.language` maps to Voxt's own `general.language` (`docs/settings.md:64`); `en` and `zh-Hans` are valid language codes (`docs/settings.md:78`).

Not expanded in this deep dive: the shared file's own format (the pinned doc says this page does not cover it) and the settings tables beyond this one key.

### Next

The page can be lost and restored. Step 7 shows the three ways back.

## Step 7 · Getting the page back

> **In one line:** A backup returns the page as it was, model setups and all; a reset or deleting the row start fresh and forget them; the keys stay in the Keychain in every case.

### On the stage

- The stage shows one `settings:app` record per way, each a separate page, and the count of saved model setups (`modelSetups`) changes on that same record:
  - **Restore a backup:** the page starts gone; the count goes `— → 2` because the backup held 2 setups. The count is constructed.
  - **Reset all settings** (Settings → Storage): the count goes `2 → 0`, because the page becomes the defaults.
  - **Delete the `settings:app` row:** the same record's row goes `present → removed` and is struck out; the count goes `2 → 0`, and the setup guide makes a fresh page.
- **The Keychain record does not change:** `keys: 2` and `llm.openai · asr.whisper` stay the same in all three, because the keys were never on the page.
- Both desktop and phone draw the same three records and the same Keychain record; the phone only compresses the spacing.
- The closing line says this is the one page behind every switch the book met. No question is left open for another chapter.

### In code

The rollback paths are in `Voxt/docs/settings.md:53-56`: copy the backup back (quit first), use Settings → Storage → Reset all settings, or delete the row and let the setup guide run again. The doc's "either way the language model setups are forgotten" covers the two no-backup paths, a reset or a deleted row; restoring a backup brings back whatever setups the backup held. In every case the keys stay in the Keychain. The finished-guide flag is `setup.done` in the same document (`docs/settings.md:343`).

### Next

The page and its keys are in place. Chapter 30 Step 1 starts behind the app with the helper program it launches: one small process that owns the microphone and keyboard, talking in one JSON line per request or answer.
