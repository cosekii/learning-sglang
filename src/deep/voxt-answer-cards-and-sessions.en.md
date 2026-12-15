## Step 1 · One card per answer

> **In one line:** Every Rewrite or Translate answer keeps a card of its own — the result or why it failed, what it worked on, the conversation's turns, and buttons to copy, insert, try again, follow up or close.

### On the stage

- The question from Ch. 18: a good Rewrite answer, then the next thing — where does the card go?
- **The card**: a Rewrite in Mail, holding the result, the paragraph it worked on, and turn 1 (the instruction and its answer). A failed session's card shows why instead.
- What it holds: result (or why) · input · turns.
- **Its buttons**: copy (the ✓ shows 2 s) · insert (back into the app it started in) · try again (another language) · follow-up (on this conversation) · close.
- Then the same card plays two of them: copy marks a ✓ for two seconds; insert hides the card while it pastes into Mail and brings it back when the paste is not confirmed.
- Then try again answers the same text in another language; follow-up starts turn 2, which is still writing; close clears this answer card and cancels that follow-up. This card is gone at the end; a different waiting card would still come back on its own (Step 2). A separate recap box keeps the chain.
- The chapter map: a covered card waits (2) · sessions (3) · switching (4) · titles (5) · restart and the history switch (6).

### In code

`openAnswer` fills the card from an ended session's snapshot: its result (or why it failed), what it worked on, and a Rewrite conversation's turns (`Voxt/session_answer.go:23-27`; a failure carries its problem, `session_answer.go:38-40`). The copy button's mark lasts `copyMark = 2 * time.Second` (`session_answer.go:307-308`). `insertAnswer` pastes into the app the session started in — or a text field in the app now in front — the card hiding while it pastes and coming back if that did not work (`session_answer.go:310-313`). `retryAnswer` starts the card's session again with the text it worked on, into another language when one is chosen (`session_answer.go:124-127`), and `redoAnswer` keeps the answer in the card until the new one comes (`session_answer.go:166-169`). A follow-up continues the card's conversation; a translation's card turns into a Rewrite conversation's first turn (`session_answer.go:50-53`, `243-246`). `closeAnswer` cancels a follow-up, another language, or the backgrounded answer on its way (`session_answer.go:254-257`), then clears this card's answer, follow-up and empty-card flags (`session_answer.go:262`); if a different card was waiting under it, the same call can bring that one back through `resurface` (`session_answer.go:269`, defined at `:289-296`, Step 2). A card can also be rebuilt from the history alone — the history is the only copy (`Voxt/session_restore.go:3-6`). Numbers on the stage: the 2 s copy mark, from `numbers.ts` (`VOXT_CARD_COPY_MARK_S`).

### Next

The card exists. Step 2 answers the opening question: a new task covers it — where does it go?

## Step 2 · A covered card waits

> **In one line:** At session start, a non-follow-up, non-Try Rewrite or Translate parks the current answer card untouched; an ordinary Transcribe leaves it visible at start. The card comes back on its own once that session leaves no card and no session runs — and only one card waits in this session.

### On the stage

- **Card A** (a fresh example; Step 1's card was closed): a rewrite answer, not inserted yet. You start a **Translate** that is not a follow-up, and the new session needs the screen.
- Card A steps aside into a dashed box: **waits underneath**, untouched — result, input, turns, no button lost.
- You cancel the Translate before it answers → it leaves no card → the way is clear → **card A comes back on its own**.
- The rule: **only one waits in this session** — a newer waiting card takes the older card's place.
- The same Card A shows the limit: while Card A waits, a newer card B arrives, takes that one waiting slot, and Card A is dropped.
- The final state keeps the chain: **card A waits → the covering Translate leaves no card → card A returns → a newer card replaces Card A in the slot**.
- The question: one waiter covers a detour — but two conversations at once, one in Mail, one in Slack?

### In code

`startSessionID` calls `setAside(req.Try)` only when `len(req.Previous) == 0 && (req.Kind != store.KindTranscribe || req.Try)` (`Voxt/session_control.go:121-125`). `setAside` parks the current answer card only in its `!try` branch (`Voxt/session_answer.go:277-288`, #4013): at session start, a non-follow-up, non-Try Rewrite or Translate parks the card. **Not drawn:** an ordinary Transcribe leaves the card visible at start; a settings Try (`Try: true`) skips the parking block and clears the current card instead — a Try is a page's Try area whose result stays there and nothing is kept (Chapter 1, `one-dictation`); and a Transcribe that later produces its own card T sets the old card aside and opens T (`Voxt/session_link.go:327,360-365`, giving `answer=T, under=A`). In this session one waits: a newer card that holds an answer overwrites the previous waiting card (`a.under = c`), and the old one is dropped (`setAside`, `Voxt/session_answer.go:277-288`). `resurface` brings the waiting card back once no card shows and no session runs — foreground or background (`session_answer.go:289-292`). This behaviour arrived in two steps: #4013 stopped a transcription from throwing the card away, and the streaming case keeps writing in the background (`Voxt/CHANGELOG.md:518`, `335`). Numbers on the stage: none — this step is one rule and its limit.

### Next

One waiting card covers a detour. Step 3 opens the answer to two conversations at once: sessions.

## Step 3 · Sessions: a row of chips

> **In one line:** Sessions are experimental and off by default; with them on, a Rewrite outside the card's app starts a new session once this one was used; a press in the card's own app may follow up, and a fresh session keeps the answer. Each session keeps its own card, waiting card and conversation.

> **Changed in #4862 (`39ec3071a0`, current `b8494adbe5`):** before it, the tutorial snapshot `ff251f7397` started a new session on a Rewrite press in the card's own app too. Now the in-card press follows up in that session when the card has an answer to continue (`session_hotkeys.go:192-200`; test `session_slots_test.go:577-595`), and an in-card press reaches `freshSession` only when the card has nothing to continue.

### On the stage

- **The switch**: Settings → Experimental → Sessions (experimental), off by default → one session, everything as before (Ch. 17).
- **On**: a Rewrite in another app (or with no card showing), or with nothing to continue, starts a new session once this one was used; a press in the card's own app may follow up in that session instead, and a session still new keeps the answer.
- **Not drawn**: the stage animates the elsewhere branch only — a press adds session 2. A press in the card's own app adding a second turn, and a fresh session taking the answer, are stated here, not drawn.
- **The session row** on the card: one chip per session — `1 Reply to Ann`, then a Rewrite press adds `2 New session ✕` and makes it current, `+` at the end; click to switch, ✕ deletes, + adds.
- **What runs where**: Rewrite · Translate · Transcribe run in the current session; each keeps its own card, waiting card and conversation.
- The recording pill says "Session 2" with two or more; the menu bar lists every session, the current one checked.

### In code

Sessions are the multi-session prototype (#4005), off by default; with the switch off there is one session and everything behaves as before (`Voxt/session_slots.go:3-13`, `Voxt/CHANGELOG.md:135`, `148`). `freshSession` gives a new Rewrite conversation a session of its own when the current one has been used — titled after its own instruction, the last one keeping its card (`session_slots.go:171-201`; also `CHANGELOG.md:30`, #4799). It returns early while the slot is still new — no title, no name, no conversation of a closed card (`conv`), no open card (`session_slots.go:182-184`) — so the conversation starts there. A Rewrite press in the card's own app does not reach it when the card can take a follow-up: it follows up in that session (`session_hotkeys.go:192-200`; `session_answer.go:249-257`; test `session_slots_test.go:577-595`). With nothing to continue — the card's answer failed, or it is not a Rewrite answer from an instruction or a translation — the check returns false, so the press reaches `freshSession` and can start a new session. A `parkedSlot` is a session: an id that never changes — its number on the card is its place in the list — its title, the name you gave it, its cards while another session is current, and the conversation of the card it last closed (`session_slots.go:36-50`). `sessionChips` draws one chip per session, the only one too; the current one stands out with the delete button, "+" adds a session, a click switches, a double click renames (`session_slots.go:238-262`, `Voxt/overlay_session_row.go:3-8`, `91-94`, `111-112`). `sessionNumber` puts the session's number on the recording pill with two or more (`session_slots.go:264-271`, `CHANGELOG.md:135`), and `sessionsMenu` lists them in the menu bar (`session_slots.go:283-298`). Numbers on the stage: none — this step names the parts.

### Next

Three features, one row of chips. Step 4 plays a switch: what parks, what restores, and what refuses to move.

## Step 4 · Switching sessions

> **In one line:** Option+Tab (or a chip, or the menu bar) parks the current session's cards and restores the chosen one's — never while recording, recognizing or pasting; a streaming answer finishes in the background in its own session.

### On the stage

- **The ways to switch**: Option+Tab — the default, cycles, rebindable · click a chip · the menu bar.
- **The switch**: session 1's card and waiting card park, untouched; session 2's own cards come back, unchanged. One current session at a time.
- **A session without a card** shows the empty card: the next Rewrite, Translate or Transcribe runs here.
- **No switch while**: recording · recognizing · a paste inserting.
- **An answer still streaming**: session 2's card says the answer is still arriving. You switch back to session 1 anyway → session 2 is parked but keeps writing in the background; the answer finishes while it is parked, and its card waits there for you.
- **✕ deletes the current session**, with its cards → the neighbour; deleting the only one makes a new empty one; its streaming answer is cancelled.

### In code

Option+Tab is the default next-session shortcut — a tap, cycling through the list, rebindable in Settings (`Voxt/internal/settings/features.go:216`, `Voxt/docs/settings.md:209`, `Voxt/CHANGELOG.md:54`). `switchSlot` parks the current session's cards — the answer card and the one waiting under it — and restores the chosen session's, and a session without a card shows the empty card so the session row stays in reach (`Voxt/session_slots.go:59-66`). While a session records or works it does nothing; an insert pasting holds the switch too, because its callback must find its card in place (`session_slots.go:59-60`, `68-69`). Only a streaming answer can keep going meanwhile: it finishes in the background in its own session (wall 116), its card waiting there until the session comes back (`session_slots.go:60-62`, `78-83`, `Voxt/session_background.go`). `deleteSession` removes a session with its cards; the current one leaves for its neighbour, the last one for a new empty session, and an answer of its own still streaming is cancelled (`session_slots.go:178-186`, `205`). A switch the user makes counts in Settings' use counts (`session_slots.go:124-133`). Numbers on the stage: none — this step is the switch's rules.

### Next

The switch restores each session's card. Step 5 shows how a session gets the title on its chip.

## Step 5 · A session gets a title

> **In one line:** A session is titled after its first instruction — the head shows at once, then Rewrite's language model sums it up in a few words; a name you give it yourself is never replaced.

### On the stage

- **The first instruction, at once**: `reply to Ann about Tuesday…` — its head is the title. The current chip shows at most 18 columns, the others 8; a Chinese character takes two.
- **Rewrite's model sums it up**: at most five words, in the message's language → "Tuesday reply" replaces the head; later instructions never change it.
- **The ask, bounded**: runs outside the session · only the instruction goes out, its first 1,000 characters · 15 s at most · a failure or no model leaves the head.
- **Double-click to rename**: the field starts empty, the automatic title `Tuesday reply` stays grey as its placeholder · at most 40 characters · an empty Return brings the automatic title back.
- A name you gave — `Ann reply` typed over that grey placeholder — is never replaced by the automatic title; a session without a title shows "New session".

### In code

`titleSession` names the session an ended session ran in after its first instruction — what you said or typed, else the text you selected; the head shows at once, one line, cut to 18 columns, a wide (CJK) character taking two (`Voxt/session_slots.go:292-297`, `265-283`). Beside that, `askSessionTitle` asks the language model Rewrite uses for a title of at most five words, in the language of the message — the message is not for it: not to answer, follow or summarise, only to name (`Voxt/session_title.go:3-9`, `27`). The request runs after the session's own ended and outside it: it never waits on or joins the session's conversation, and only the instruction goes out, cut to the first 1,000 runes, with a 15 s timeout (`session_title.go:21-25`, `41-42`, `45`). A failure, a timeout or no model leaves the head as the title (`session_title.go:8-9`), and only that instruction's own answer may replace it (`session_title.go:73-79`). A double click renames: the field starts empty over the automatic title as its placeholder, at most 40 characters, and an empty Return brings the automatic title back (`session_title.go:89-90`, `105-113`; `overlay_session_row.go:71-78`). A name the user gave shows instead of the title — the stage types `Ann reply` over the grey `Tuesday reply` placeholder — and nothing replaces it (`session_slots.go:30-33`). Numbers on the stage: 18 and 8 columns, 1,000 characters, 15 s, 40 characters — all from `numbers.ts`.

### Next

Sessions and their titles are in place. Step 6 asks what survives a restart — and what the history switch has to do with it.

## Step 6 · Restart and the history switch

> **In one line:** With Keep a history on, the session list and each card's conversation id are saved and the cards are rebuilt from the history; with it off, nothing is written and sessions end when Voxt quits.

### On the stage

- **Saved** (history on): the "sessions" document — the order of the sessions · titles and your names · which one is current · each card's conversation id.
- **Rebuilt**: a card's text is not saved again — history stays the only copy. Delete an entry while its card is open (not closing the card or deleting the session): the card stays on screen and a name you gave stays, while its automatic title goes only when that conversation has no history entries left. A turn left in the history still rebuilds the card after a restart — two turns deleting one leaves the other (`session_reopen_test.go:376-389`); with none left, it cannot come back.
- **At start**: no card pops up — it waits in its session until you call it; a half-written answer is not resumed.
- **History off** (or sessions off): nothing is written, saved sessions are deleted at once · sessions end when Voxt quits — Settings says so · Clear history ends the other sessions; the current one stays, untitled.
- The closing question: cards and history live on this Mac — move to another Mac, what travels, what stays?

### In code

`sessionsKept` is the sessions switch and Privacy's Keep a history together (`Voxt/session_keep.go:39-42`). When they are on, `keepSessions` saves the list — order, titles, names, the current session, and which conversation each session's card and waiting card hold — in the store's "sessions" document (`session_keep.go:22-37`, `44-47`); the cards themselves are rebuilt from the history at start, which stays the only copy of their text (`session_keep.go:3-8`, `loadSessions` at `88-93`). With history off, or sessions off, nothing is written and the document is deleted at once, so those sessions end when Voxt quits (`session_keep.go:3-8`, `39-42`), and Settings says so (`Voxt/CHANGELOG.md:54`, `66`). `restoreSessions` puts the saved sessions back unless you are already at work; no card comes on screen by itself — it waits in its session until called — and an answer that was still being written is not resumed (`session_keep.go:8`, `120-123`). `untitleSessions` clears the automatic `title` and `titled` only when the conversation has zero history entries left (`session_keep.go:198-203`, `223`, `227-239`); the open card stays and a user name stays. At the next start `restoreSessions` rebuilds a card from any remaining turn: two turns deleting one leaves the other restorable (`TestReopenCardWithoutDeletedTurn`, `session_reopen_test.go:376-389`; `docs/behavior.md:209`), and only with no entries left does it drop the title and fail to rebuild the card (`session_keep.go:120-123`, `137-139`). `endSessions` is Clear history's part: the other sessions' cards are history too, so only the current session stays, untitled (`session_keep.go:186-190`). The menu bar's "Reopen card" is the same history, listed without sessions: the newest 5 conversations whose current answer was not inserted and is under 24 hours old (`Voxt/session_restore.go:21-24`, `101-105`). Numbers on the stage: none — this step draws the save/rebuild boundary.

### Next

The closing question belongs to Ch. 20: one file carries settings, history, meetings, dictionary and snippets to another Mac — and what stays behind, and why.
