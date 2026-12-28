# Tasks

Group 1 decides what to show, group 2 shows it, group 3 adds the Settings section, group 4 makes the rule permanent. Read CLAUDE.md, `KB/frontend/pwa.md`, `storage.md`, `design-system.md` and `testing.md` first. Tests are written here and run in CI. `api/` is not touched. Task 5.3 needs the user.

## 1. What to show

- [x] 1.1 Add `mtf_news_seen` with `loadNewsSeen` and `saveNewsSeen` to `src/lib/storage.ts` (design D2). Verify that `storage.test.ts` covers: missing, damaged and refused read as `null`; a saved number comes back; a lower number does not replace a higher one.
- [x] 1.2 Create `src/news/entries.ts` with the type and the two first entries, worded as in `proposal.md` (design D1). Verify that `entries.test.ts` checks that ids go up, both languages have text and none is over 160 characters.
- [x] 1.3 Create `src/news/news.ts` (`unseenNews`, `lastNews`, `startNews`, closing the notice) and `src/news/newsStore.ts`, and reset the store in `src/test/stores.ts` (design D3). Verify that `news.test.ts` covers every row of the D3 table, newest first, with and without a session, only Account News left, a marker above the newest id, and closing it.
- [x] 1.4 Call `startNews()` in `src/main.tsx` just before `placeWelcomeOnce()`. Verify that `news.test.ts` runs both in that order on a new device and finds no notice, then again as a second launch.
- [x] 1.5 Update `KB/frontend/storage.md` (the key, the two functions, the list of settings outside the Backup) and add **News** to `GLOSSARY.md`. Verify that the names match the code.

## 2. The notice

- [x] 2.1 Add the title and button strings to `src/i18n/locales/es.ts` and `en.ts`, and create `src/news/NewsNotice.tsx` (design D4). Verify that `NewsNotice.test.tsx` covers: nothing with no News; the News in order; "Entendido" closes it and saves the marker; English, and a language switch while it shows; hidden while search is open; it does not take the focus.
- [x] 2.2 Render it in `src/App.tsx` and make the install nudge wait for it (design D5). Verify that `App.test.tsx` covers the nudge waiting and then appearing after "Entendido".
- [x] 2.3 Make the Playwright helpers and `e2e/sync.spec.ts` mark the News as seen, with a `news` option in `openApp` and `seedDesk` (design D7). Verify by search that no test sets `mtf_welcome_placed` without `mtf_news_seen`.
- [x] 2.4 Write `e2e/whats-new.spec.ts`, for desktop and phone: a device in use sees the notice, "Entendido", and it is gone after a reload; left open, it returns; a new device sees only the Welcome Card, also after a reload; with a session it shows both pieces of News and without one only #56; offline it appears and closes. Verify that each case exists.
- [x] 2.5 In the same file: with the notice showing, pan the Desk, write a Card and drag it (mouse, and touch with a hold); at 320 and 360 px it overlaps neither the wordmark, the tools, the Dock, `+` nor a toast; on a low, wide screen "Entendido" is visible and the News scrolls. Verify that each case exists.
- [x] 2.6 Update `KB/frontend/design-system.md` (the notice and its place), `KB/frontend/pwa.md` (Update flow: silent, then one notice at launch; the nudge waits), `KB/frontend/architecture.md` (`src/news/`, `App.tsx`, `main.tsx`) and `KB/frontend/testing.md` (the helpers and the new file). Verify that every link resolves.

## 3. Settings

- [x] 3.1 Create `src/news/NewsSection.tsx` and add it to Settings above the introduction (design D6). Verify that `NewsSection.test.tsx` covers: the three newest of five; Account News only with a session, live; opening it does not touch the marker; English.
- [x] 3.2 Extend `e2e/whats-new.spec.ts`: after "Entendido", Settings shows the same News; an Import leaves the marker as it was. Verify that both cases exist.

## 4. The rule for every change

- [x] 4.1 Add the "Lo nuevo" rules for proposals and tasks to `openspec/config.yaml`, and say it in the Propose step of `CLAUDE.md`, with `src/news/` in the text (design D8). Verify that `openspec instructions proposal --change 58-lo-nuevo --json` lists the new rule.

## 5. Integration and real devices

- [x] 5.1 Add #58 to `KB/roadmap.md` and bring `KB/developers/active.md` up to date (modified files, status). Verify that `openspec validate 58-lo-nuevo --strict` is valid and every link in the edited files resolves.
- [x] 5.2 Run `command npm run lint`, `command npm run build` and `dotnet build api/Mtf.slnx --no-incremental`. Verify that all three finish with no warnings.
- [ ] 5.3 (user) On the phone and the PC, with a preview or the local build, in both themes: the notice reads well and is comfortable to close, the Desk moves under it, and Settings shows the messages. Verify that the result is recorded in `KB/developers/active.md`.
- [x] 5.4 Last, run `command npm audit` and `dotnet list api/Mtf.slnx package --vulnerable --include-transitive`. Verify that the list in `KB/frontend/stack.md` is current and that the user was told the result.

## Workflow follow-up

- No new tool is introduced, so no `aprendizaje/` note is due.
- `/opsx:archive` on the ticket branch, before the PR.
- After the merge and the deploy, the user's own phone and PC show the first notice at `https://mtf.zynis.com.ar`. Then, on an up-to-date `main`: `/close-ticket`.
