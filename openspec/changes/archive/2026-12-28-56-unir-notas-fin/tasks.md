# Tasks

Group 1 is a gate: no app code before the user approves the mockup. Group 2 builds the data and the pure rules, group 3 joining, group 4 seeing and leaving a group, group 5 the Jar, group 6 integration. Read CLAUDE.md and the KB of each area first (`desk.md`, `storage.md`, `architecture.md`, `design-system.md`, `testing.md`). Tests are written with each task and verified by CI, not run locally. `api/` is not touched.

## 1. Mockup

- [x] 1.1 Write `design/mtf-mockup-clip.html` (local file, both themes, 320 / 360 / 390 / 1280 px frames) with the options of design D9: the clip button in the top pill or in the Dock, with the sync sign showing; the joining bar and the group bar with the Dock and a toast; the clip on a plain, pinned, finished and Purpose Card, near and far; the chosen mark; the naming and "which one" questions; the word options. Verify that it opens from disk with no network and that nothing overlaps at 320 and 360 px in the recommended option.
- [x] 1.2 (user) Review the mockup and choose. Verify that the choices are written into design D9, and into the specs where they change a behavior, and that `openspec validate 56-unir-notas-fin --strict` is valid.

## 2. Data and pure rules

- [x] 2.1 Add the optional `Card.purposeId` and `Card.clipColor` to `src/types/index.ts` and write `resolveJoins(cards)` in `src/desk/joins.ts` (design D1, D2). Verify that `joins.test.ts` covers a plain group, a missing target, a link to itself, a chain, a cycle with a third Card on it, the same answer whatever the order of `cards`, and no links at all. Write `clipColorOf` and `nextClipColor` (design D11), covering a free color, one no Area has, every color taken, and a Purpose with none.
- [x] 2.2 Write `joinPlan(cards, chosenIds)` in `src/desk/joins.ts` (design D3). Verify that `joins.test.ts` covers no Purpose, one Purpose chosen itself, one reached through a joined Card, two Purposes, everyone already together, and a Purpose in the Jar counting as none.
- [x] 2.3 Add `joinCards(ids, target)` and `unjoinCard(id)` to `appStore`, each one `data` replacement (design D3). Verify that `appStore.test.ts` covers: a named Purpose is created at the point with a `note` event; joining to an existing Card creates nothing and records no note; a Purpose not kept brings its Cards along, one in the Jar included; Cards already right keep their `updatedAt`; Area, position and Wins stay; `unjoinCard` leaves no `purposeId` key; deleting or emptying a Purpose leaves its Cards untouched and loose; a new group gets a color, and one that has it keeps it.
- [x] 2.4 Accept an optional `purposeId` in `src/backup/validate.ts`: a non-empty string, whether or not that Card is in the file. Verify that `validate.test.ts` and `backup.test.ts` cover valid, missing, dangling and wrongly typed values, a `clipColor` outside the known set, and an equal export → import round trip.
- [x] 2.5 Cover sync with tests only, no code change expected: `merge.test.ts` and `records.test.ts` show that a join travels, that two devices adding different Cards keep both, and that the chain, cycle and deleted-Purpose scenarios of the `joined-cards` spec resolve the same on both sides.
- [x] 2.6 Write `docs/adr/0015-joins-as-optional-links.md` (the field, resolving when read, the rejected alternatives of D1 and D2, the older-deploy behavior). Update `GLOSSARY.md` (Purpose, Joined Card, Group; Jar and Devolver mention the group) and `KB/frontend/storage.md` (entity shape and a "Joins (#56) need no schema bump" note). Verify that every new link resolves.

## 3. Joining

- [x] 3.1 Add `chosen` / `groupId` and their actions to `deskStore`, the exclusions of design D4, and `useDeskEscape`, taking `Esc` over from `SearchBox`. Verify that `deskStore.test.ts` covers the exclusions and `resetAfterImport`, and that component tests cover the `Esc` order: sheet, search, joining, highlight.
- [x] 3.2 Make presses choose while joining (design D5): `joining` in `nextIntent`, no hold timer, `toggleChosen` on a tap, no double-click Card. Verify that `intent.test.ts` covers mouse, pen and touch (never `drag`, `pan` past the limits, held or not) and that the existing cases are unchanged.
- [x] 3.3 Make `DeskCard` choosable: `data-chosen`, `inert` content, `role="checkbox"` with `aria-checked`, `Enter` and `Space`. Verify that `DeskCard.test.tsx` covers choosing with the keyboard, an Item's box that neither checks nor counts a Win, and the role going away outside joining.
- [x] 3.4 Add the clip button first in the Dock, and the joining bar (count or "Tocá las notas", Cancelar, Unir from two Cards on the Desk), with the toast above it. Hide "By Zynis" up to 340 px. Take away `+`, Tidy up, the Area edit buttons and the install note while joining. Verify with component tests: the pressed state, the count after a chosen Card disappears, Cancelar, and no accent class.
- [x] 3.5 Write the question sheet: name or pick one of the Cards, or which Purpose to keep. On confirm, call `joinCards`, leave joining, highlight the group and show the toast; when already together, only the toast. Verify with component tests: a blank name cannot be confirmed, `Enter` confirms, picking a Card creates none, and closing keeps the chosen Cards.
- [x] 3.6 Add every string of this group to `es.ts` and `en.ts`. Verify that `i18n.test.ts` covers the counts ("1 nota" / "3 notas", "1 note" / "3 notes") in both languages.
- [x] 3.7 Write `e2e/joining.spec.ts` for desktop and phone: choose Cards in two Areas flying with the Dock, name the Purpose, reload; a drag starting on a Card pans and moves nothing (mouse, and CDP touch with a hold); a pinch keeps the chosen Cards; a tap on an Item's box checks nothing; Cancelar and `Esc` write nothing; at 320 and 360 px no floating controls overlap. Verify that the spec is written with the helpers of `e2e/helpers.ts`.
- [x] 3.8 Update `KB/frontend/desk.md` (joining mode, the press rules, new files), `KB/frontend/architecture.md` (`joins.ts`, store actions, `deskStore` state, `useDeskEscape`) and `KB/frontend/design-system.md` (the bar, the chosen mark, ink and never the accent). Verify that every link resolves.

## 4. Seeing and leaving a group

- [x] 4.1 Resolve the joins once in `Desk` and show the clip on `DeskCard`, near (a button with the Purpose's name or the count) and far (a mark), passing primitives, in the group's color, with the Purpose as a stack of sheets (design D6, D11). Verify that `DeskCard.test.tsx` covers a joined Card, a Purpose counting a Card in the Jar, a Purpose with no title, a finished joined Card, and both looks.
- [x] 4.2 Highlight the group with `data-group`, and write `GroupBar` with names that fly, "N en el frasco" and the close button (design D7). Verify with component tests: outlined and dimmed Cards, the same clip ends it, opening search ends it, a name flies, and a deleted Purpose ends it.
- [x] 4.3 Add the row to `CardEditor`: the Purpose's name with "Quitar" on a joined Card, the count on a Purpose. Verify that `CardEditor.test.tsx` covers removing, and that an ordinary Card shows no row.
- [x] 4.4 Add the strings of this group in both languages, and extend `e2e/joining.spec.ts`: tap a clip on a phone, fly to a Card in another Area from the bar, close it, remove a Card in the editor, delete the Purpose and find the others loose. Verify that the cases exist for both projects.
- [x] 4.5 Update `KB/frontend/desk.md` and `KB/frontend/design-system.md` (the clip near and far, the highlight, the group bar). Verify that every link resolves.

## 5. The Jar

- [x] 5.1 Write `groupVerdict` in `src/wins/rules.ts` and use it in `jarCard` (design D8). Verify that `rules.test.ts` covers an ordinary Card equal to `jarVerdict`, Items left in the Purpose, in one Card and in several, and Cards already in the Jar ignored.
- [x] 5.2 Make `jarCard` take a Purpose's group and `returnCard` bring it back, each in one replacement (design D8). Verify that `appStore.test.ts` covers: one Card Win per Card and none extra; `areaId` changes only the Purpose; an earlier `jarredAt` stays; a refused group writes nothing; Devolver returns everyone to their own Area, still joined, with the Win rules of a single Card; a joined Card goes in and comes out alone; a Card whose Purpose is in the Jar is not returned alone.
- [x] 5.3 Use the group in the Desk's drop and in the editor's "Llevar al frasco": every Card shrinks into its Jar, one toast and one bump, refusals that say where the Items are, the other-Area question unchanged. Verify that `feedback.test.ts` and `CardEditor.test.tsx` cover the three refusal texts and the single toast, in both languages.
- [x] 5.4 Group the Jar list in `MisLogros`: a Purpose with its Cards under it and one Devolver, a clip on a Card that went in alone, groups whole under the Area filter, "Volvieron al escritorio". Verify that `MisLogros.test.tsx` covers each, and that the numbers under a filter do not change.
- [x] 5.5 Extend `e2e/jar.spec.ts` and `e2e/area-jars.spec.ts`: drop a Purpose with Cards in two Areas (mouse, and touch with a hold), a refusal with everything back in place, Devolver of the group, and Sí on another Area's Jar moving only the Purpose. Extend `e2e/backup.spec.ts` with a joined Desk. Verify that the cases exist for both projects.
- [x] 5.6 Update `KB/frontend/desk.md` (the Jar with groups), `KB/frontend/architecture.md` (`groupVerdict`, `jarCard`, `returnCard`) and `KB/frontend/testing.md` (`joining.spec.ts` and the new cases). Verify that every link resolves.

## 6. Integration and real devices

- [x] 6.1 Update `KB/roadmap.md` (#56) and `KB/developers/active.md` (modified files, status, and the "Lo nuevo" message for #58). Verify that every link in the edited files resolves and that `openspec validate 56-unir-notas-fin --strict` is valid.
- [x] 6.2 Run `command npm run lint`, `command npm run build` and `dotnet build api/Mtf.slnx --no-incremental`. Verify that all three finish with no warnings.
- [x] 6.3 (user) Phone and PC: join Cards from two Areas, highlight, fly between them, take the group to the Jar and back; the narrowest phone at hand; both themes; signed in on two devices, a join made on one shows on the other. Verify that the results are recorded in `KB/developers/active.md`. **Result (2026-12-28):** the user checked phone and PC, all good. **Not verified:** the two-device sync half, left for after the merge.
- [x] 6.4 Last, run `command npm audit` and `dotnet list api/Mtf.slnx package --vulnerable --include-transitive`. Verify that the list in `KB/frontend/stack.md` is current and that the user was told the result.

## Workflow follow-up

- No new tool is introduced, so no `aprendizaje/` note is due.
- `/opsx:archive` on the ticket branch, so the archive reaches `main` in the same PR. If the sync half of 6.3 cannot run on the preview (the API's CORS), run it after the merge and archive in a follow-up PR, as #57 did.
- After the merge, on an up-to-date `main`: `/close-ticket`.
