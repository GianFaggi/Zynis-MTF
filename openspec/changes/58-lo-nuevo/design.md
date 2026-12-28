# Design

## Context

See `proposal.md` for the why and `specs/` for the behavior. What shapes the approach:

- **There are no version numbers.** `package.json` stays at `0.0.0`, and an update is only a new build that the service worker swaps in ([pwa.md](../../../KB/frontend/pwa.md#update-flow-decided-in-change-1-silent-no-toast)). The page that is open is not reloaded, so new code always starts at a launch.
- **`mtf_welcome_placed` already tells a used device from a new one.** It is written on the first launch of every device since #20, and the live address (#28) is newer than #20, so every device in use there has it. `mtf_data` cannot tell them apart: the store writes the default Areas as soon as it is created.
- **The space above the Dock is taken**: the install nudge and the joining and group bars at 84 px, the toast at 92 or 152 px. "Tu escritorio está al día" shows right after a launch, exactly when this notice appears.
- **`role="status"` belongs to the toast**, and many tests find it by that role.
- **The session is read synchronously** from storage when `accountStore` is created, so it is known before the first render.

## Goals / Non-Goals

**Goals:**
- Adding News is one entry in one file, with both languages side by side.
- What to show is a pure function of the list, the marker and the session.
- No new dependency, no schema bump, no request.

**Non-Goals:**
- A changelog page, dates, or a history longer than three messages in the interface.
- Reacting to a version that arrives while MTF is open.

## Decisions

### D1. News is a numbered list in the code

`src/news/entries.ts`, oldest first:

```ts
interface NewsEntry {
  id: number                       // 1, 2, 3… in the order they reach main
  text: Record<Language, string>   // at most 160 characters each
  needsAccount?: true
}
```

- #57 is `1` (`needsAccount`), #56 is `2`.
- Ids are never reused, and entries are only appended. An entry whose feature was removed can be deleted; its number stays unused.
- **Why a plain counter.** The marker is then one number and "unseen" is `id > seen`. Going back to an earlier deploy and deleting old entries both work with no extra rule. *Named ids*, the first idea of the exploration, need a rule for an unknown id. *Ticket numbers* do not work: #57 reached `main` before #56. *A version number* would have to be raised by hand, and most versions have nothing to tell.
- **Why the text is here and not in `locales/`.** The type already forces both languages, and adding News touches one file. The notice's own strings (title and button) stay in `locales/`.
- A unit test checks that ids go up, both texts exist and none is over 160 characters, so a long message fails in CI.

### D2. One marker per device

`mtf_news_seen` holds the highest id seen. `loadNewsSeen(): number | null` returns `null` when the key is missing, is not a whole number of 0 or more, or cannot be read. `saveNewsSeen(id)` never lowers a stored value, so an earlier deploy cannot make old News come back.

It is a device key like the others: outside `mtf_data`, the Backup and sync, and untouched by an Import or a sign-out. No ADR: it is easy to replace.

### D3. Decided once, at launch, before the Welcome Card

`startNews()` in `src/news/news.ts` runs in `main.tsx`, in the branch that opens the Desk, **just before `placeWelcomeOnce()`**, which writes the key it reads:

| Marker | `mtf_welcome_placed` | Result |
|---|---|---|
| missing | missing | New device, or storage refused: nothing shown, everything taken as seen |
| missing | `'1'` | In use before #58: seen = 0, so all the News is unseen |
| a number | any | Unseen = `id > marker` |

Then `unseenNews(entries, seen, signedIn)` leaves out the Account News when there is no session. If something is left it goes to `newsStore.notice`; if nothing is left, the newest id is saved.

- **Why a snapshot**: a session that starts or ends later must not make a notice pop up while the user works.
- **Why take it as seen when only Account News is left**: otherwise someone who signs in months later would be told old News as new. It is still in Settings.
- Outside React, like `placeWelcomeOnce()`, so StrictMode cannot run it twice. The Google window and the plane preview never call it.

### D4. The notice goes at the top

`src/news/NewsNotice.tsx`: fixed at 64 px from the top plus the safe area, 14 px from the left, `min(360px, 100vw - 28px)` wide. It is a sheet of paper: `sheet` fill, `rule` border, `shadow-paper`, `z-10`, like `FloatingBar`.

```
 MTF By Zynis              (search · wins · settings)
 ┌──────────────────────────────────┐
 │ Lo nuevo en MTF      [Entendido] │   header row, always visible
 │ Ahora podés unir notas que van…  │   list, scrolls when too tall
 │ Volvés a tu otro dispositivo y…  │
 └──────────────────────────────────┘
              the Desk, free
 ( Dock )                       (+)
```

- **Why the top**: below, it would share its place with four other things, and the toast after the launch sync would land on it. At the top it only meets the search field, which covers the same place on a phone, so the notice hides while `searchOpen`.
- **Why the button is in the header**: it stays visible when the list scrolls, and it saves a row. The list's height is limited to what is left above the toast (`min(45dvh, 100dvh - 224px)` for the whole notice, safe areas aside).
- **On a low screen** (up to 480 px tall) it is up to 560 px wide, and the foot of the list always fades. Found while building it: at 740 × 360 the cut fell exactly between two messages, and nothing showed that there was a second one.
- **Why not `Callout`**: that one is a single line of ink with small buttons, made for a nudge. Three or four sentences need a title and a list.
- A `section` with `role="region"` named by its title. It takes no focus and is not a live region: it is reached in reading order, before the Dock. `Esc` does not close it, since `Esc` already closes search, joining and the highlight.
- Sheets are `z-20` with a scrim and `aria-modal`, so they cover it with no extra code.

### D5. The install nudge waits

`InstallNudge` already has a `waiting` prop (#56). `App` passes `barShown || newsShown`. The nudge remembers that it is due, so it appears after "Entendido".

### D6. The Settings section

`src/news/NewsSection.tsx`, above the introduction section: the title and a list with `lastNews(entries, signedIn)`, the three newest. Here the session is read live, so signing in shows the Account News. No button and no second sheet: three short messages fit in place.

The title is "Lo nuevo en MTF" and not just "Lo nuevo", because Cuenta has "Traer lo nuevo al entrar" (#57), where "lo nuevo" means the notes from another device.

### D7. Tests skip the notice by default

The Playwright helpers mark the Welcome Card as placed, which now means "a device in use", so every test would meet the notice. `skipWelcome` also writes `mtf_news_seen` with a very high number, and `e2e/sync.spec.ts`, which sets its own keys, does the same. `openApp` and `seedDesk` get a `news` option to leave it out. Being a high number, the next News will not touch any test.

The tests of the notice read the texts from `entries.ts` instead of copying them.

### D8. The rule lives where proposals are written

`openspec/config.yaml` gets one rule for proposals (state the "Lo nuevo" line in both languages, at most 160 characters each, or say there is none and why) and one for tasks (add the entry to `src/news/entries.ts`). `CLAUDE.md` says it in the Propose step. OpenSpec feeds those rules into every proposal, so nobody has to remember them.

`GLOSSARY.md` gets **News** (ES: **Lo nuevo**). A single one is "a piece of News", never an "item": Item is a line of a Card's checklist.

## Risks / Trade-offs

- [The notice covers part of the first Area on a phone] → It is at most 45% of the height, the Desk pans under it, and one tap closes it.
- [Storage readable but full, so "Entendido" is not saved] → It closes for the session and returns on the next launch, like every other device key.
- [Two tabs open: closing it in one leaves it in the other] → Accepted; the other one closes with a tap and nothing comes back.
- [A phone held sideways, joining Cards, with a toast showing: the toast can touch the notice for 2.8 s] → Accepted; the toast ignores the pointer.
- [Two branches take the same id] → The test on ids fails in CI once the second one is up to date with `main`.
- [Someone turned "Traer lo nuevo al entrar" off, so the #57 message is not true for them] → Accepted: it is on by default, and whoever turned it off knows what it does.

## Migration Plan

Nothing to migrate: a missing key is the normal start. Rolling back leaves `mtf_news_seen` unread and harmless.
