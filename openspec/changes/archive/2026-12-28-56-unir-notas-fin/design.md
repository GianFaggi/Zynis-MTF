# Design

## Context

See `proposal.md` for the why and `specs/` for the behavior. What shapes the approach:

- **Sync decides Card by Card.** Records are opaque and the newest change wins whole ([ADR 0012](../../../../docs/adr/0012-session-sync-of-opaque-records.md)). Rewriting a Card on one device can overwrite an edit made on another, so a join must touch as few Cards as possible. The API refuses an unknown record `kind`.
- **Older deploys stay alive.** A device whose PWA has not updated copies Cards with `{ ...card }` and its Backup check keeps unknown fields, so an unknown optional field on `Card` survives (the precedent is [ADR 0013](../../../../docs/adr/0013-handwriting-as-optional-ink.md)).
- **One gesture controller.** `Desk.tsx` turns a press into an intent (`intent.ts`). Presses that start on a button inside a Card are left to that button, so today a tap on an Item's box would check it and count a Win.
- **`DeskCard` is memoized** and gets its `card` and `color`; pan and drag never re-render React.
- **`jarVerdict` is asked before anything moves**, and `jarCard` / `returnCard` write a Card and its Wins in one `data` replacement.
- **Search already dims.** `data-search="hit | dim"` on a Card outlines or fades it.

## Goals / Non-Goals

**Goals:**
- One pure module answers every question about joins, so the Desk, the editor, the Jar, Mis logros and sync cannot disagree.
- No device ever has to repair joins after a merge.
- No new dependency, no schema bump, no API change.

**Non-Goals:**
- A general grouping entity, groups of groups, or an order of Cards inside a group.
- Animating a group's return from the Jar (a single Card has no such animation today).

## Decisions

### D1. A join is an optional field on the joined Card

```ts
interface Card { /* … */ purposeId?: string }  // the id of the Card this one is joined to; missing = none
```

- Nothing marks a Purpose: it is a Purpose while some Card resolves to it (D2). Its title is read from the Card, so a rename shows everywhere with no write.
- A join writes only the Cards that join, and its Purpose once for the clip color (D11). Two devices adding different Cards to one Purpose touch different records, so neither overwrites the other.
- Removing a join from a Card others are linked through (a synced chain) links those Cards to the Purpose directly, so only the Card the user chose leaves.
- Removing a join deletes the field instead of storing `undefined`, as `withoutInk` does, so the Card matches one that was never joined.
- **Alternatives.** *A list of ids on the Purpose*: two devices adding Cards overwrite each other's list. *A `Group` entity*: a new record kind the deployed API refuses, plus its own Backup section, for something the user sees as a Card. *A shared label on each Card*: rejected in the explore (the Purpose must be a Card that can be finished), and a rename would rewrite every Card.
- Recorded as **ADR 0015**, "Joins are an optional link on the joined Card, resolved when read": the field name and its meaning are hard to change once stored and synced.

### D2. Links are resolved when read, never repaired

`src/desk/joins.ts` (pure) has `resolveJoins(cards)`. It returns `purposeOf: Map<cardId, purposeId>` and `joinedTo: Map<purposeId, Card[]>`. For each Card it follows `purposeId` until it reaches a Card with no link to an existing Card:

| Stored | Reads as |
|---|---|
| Link to a Card that is gone, or to itself | No link |
| Chain `a → A → B` | `a` and `A` joined to `B` |
| Cycle `A → B → A`, with `a → A` | The smallest id of the cycle is the Purpose; the rest, `a` included, are joined to it |

- The app itself never writes a chain or a cycle (D3); they only come from two devices joining offline.
- **Why follow chains instead of ignoring them** (the explore's first idea was that a link counts only if its target has no Purpose). Ignoring them drops exactly the reminders the user made on one device. Following them gives what the user would have got by doing both steps on one device, and the smallest id makes every device pick the same Purpose with no write. The cost is a few more lines in one pure function.
- **Why not repair after a merge**, as `repairDesk` does: a repair bumps `updatedAt` and can beat a newer edit of the same Card still waiting on another device.
- Deleting a Purpose therefore writes nothing to its Cards: their links point nowhere and read as loose. If another device edited the Purpose later and it survives the merge, its Cards are joined again, which is right.
- Accepted edge: after a synced chain `a → A → B`, deleting `B` leaves `a` joined to `A`, not loose. That was the user's own join.

### D3. Joining is one plan and one write

- `joinPlan(cards, chosenIds)` in `joins.ts` returns `{ kind: 'name' }`, `{ kind: 'which', purposeIds }`, `{ kind: 'join', purposeId }` or `{ kind: 'together' }`. It looks only at Purposes on the Desk. A chosen Card whose Purpose is in the Jar counts as loose: the two are apart until Devolver, and only sync can cause it.
- `appStore.joinCards(ids, target)`, with `target` a Card id or `{ title, point }`, does everything in one `data` replacement. It creates the Purpose if needed, sets `purposeId` on each chosen Card but the Purpose, moves every Card of a chosen Purpose that is not kept (in the Jar included), and clears a leftover link on the Purpose. Cards already right are not touched, so their `updatedAt` stays. It returns the Purpose's id.
- A Purpose created here goes to the middle of the view, like the `+` button: the user sees it land, and no rule has to choose between the Areas of the chosen Cards. Its text comes from the user, so `noteWritten` records it as a note.
- `appStore.unjoinCard(id)` removes the field.

### D4. Joining mode and the highlight are view state

`deskStore`, never saved, gets `chosen: readonly string[] | null` (`null` = not joining) and `groupId: string | null` (the highlighted Purpose), with `startJoining`, `toggleChosen`, `stopJoining`, `showGroup` and `clearGroup`.

- Search, the highlight and joining: `showGroup` closes search and is only reachable outside joining; `toggleSearch` and `startJoining` clear the group. Search stays usable while joining, because finding a Card to choose it is useful.
- Chosen ids are filtered against the Cards on the Desk when read, so a merge that removes a Card needs no extra wiring. A `groupId` with no group left reads as none.
- `resetAfterImport` clears both.
- `Esc` follows one order in one place: an open sheet, then search, then joining, then the highlight. Today `SearchBox` owns its listener; a small `useDeskEscape` hook replaces it so two listeners never act on one key press.

### D5. A press while joining

- `nextIntent` gets `joining`. A `pending` press never becomes `drag`: past the usual distances it becomes `pan`, for mouse and touch, and the hold timer is not started. The resize handle also starts as `pending`, so an Area is neither moved nor resized. A tap on an Area label still flies there.
- `releaseOutcome` stays as it is; the Desk turns its `open` into `toggleChosen` while joining.
- **Item boxes and the clip:** while joining, the Card's content is `inert`. The press then lands on the Card itself, so the box is neither clicked nor reachable with the keyboard, without a special case per control. React 19 supports the attribute, and so do the browsers MTF targets. *Alternative:* checking for Cards before controls in `beginPress` and swallowing clicks. It needs a second rule for the keyboard.
- The Card itself becomes `role="checkbox"` with `aria-checked` while joining; `Enter` and `Space` toggle it.
- The `+` button, Tidy up and the Area edit buttons are not offered while joining, and a double-click on paper does nothing.

### D6. What a Card shows

- `Desk` resolves the joins once per `cards` change (`useMemo`) and passes each `DeskCard` primitives: `purposeName`, `joinedCount`, `clipColor` and `groupMark` (`'in' | 'dim' | undefined`). Primitives keep the memo working: renaming a Purpose re-renders only its group.
- The highlight has its own attribute, `data-group`, with the same look as `data-search` (3 px ink ring, 18% opacity). Search and the highlight never coexist, so they never fight.
- A chosen Card has `data-chosen`: an ink ring and an ink check mark, not dimmed by search. Ink, never the accent: choosing is not a Win.
- In the near look the clip is a button. In the far look it is only a mark: at 8–55% zoom it would be too small to tap, and a tap there opens the Card as always.
- The Purpose's name is `displayTitle`, falling back to "Escritura a mano" / "Tarjeta" as Mis logros does.

### D7. The group bar

On a phone the other Cards of a group are usually off screen, so outlining them alone would show nothing. `GroupBar` names the Purpose and its Cards on the Desk as buttons that fly with `cardView`, and has the close button. It scrolls sideways like the Dock. When some of the group is in the Jar, it says how many ("1 en el frasco").

*Alternative:* flying out until the whole group fits. On a phone three Areas fit at about 12%, where a title is 4 px tall.

### D8. The Jar takes and returns a group

- `groupVerdict(cards, id)` in `src/wins/rules.ts` builds on `jarVerdict`. For a Purpose it covers itself and its Cards on the Desk, and returns the Items left in total and the Cards that have them. For any other Card it equals `jarVerdict`. The drop, the editor and `jarCard` all ask it.
- `jarCard(id, { areaId })` on a Purpose puts the whole group in with one `jarredAt` and `cardJarred` per Card, in one replacement. `areaId` changes only the Purpose: the user answered about the Card in their hand, and the others were never over that Area. Cards already in the Jar keep their `jarredAt`.
- `returnCard(id)` on a Purpose returns it and every joined Card in the Jar, each by the current single-Card rules (its Area, `spotIn`, `syncWins`), the Purpose on top. Called on a Card whose Purpose is also in the Jar, it does nothing; the interface does not offer it.
- **Animation.** `intoJar` runs the current shrink on every Card of the group at once and writes once at the end. Dropped on the Desk's Jar, all go there. Dropped on an Area Jar, each goes to the small Jar of the Area it belongs to, because that is where its piece appears. Sparks, bump and toast happen once.
- **Refused.** Only the Purpose slides back; nothing else moved. The toast names the place: nothing extra when all is left in the Purpose itself, "en Valija" for one other Card (title cut at 30 characters), "en 2 notas" for more.
- **Mis logros** groups at render: a jarred Card whose Purpose is also in the Jar goes under it. Under the Area filter a group shows whole if any of its Cards matches. Showing part of it would make Devolver bring back Cards the list never named. The numbers still count by each Card's Area, so the Areas keep adding up to "Todas".

### D9. The look, as approved in the mockup

`design/mtf-mockup-clip.html`, approved by the user on 2026-12-28 with its recommended options:

1. **The clip button is the first thing in the Dock**, followed by a separator. *Alternative:* the top pill, beside search, this design's first idea. Measured with the real fonts, at 360 px it only fits by hiding "By Zynis", and at 320 px with the sync sign it covers "MTF". In the Dock it is under the thumb and next to the bar it opens; the Areas move one place to the right.
2. **The joining bar and the group bar sit above the Dock**, 84 px from the bottom, where the install note sits. While one shows, the toast goes up to 152 px and the `+` button is away only while joining. Nothing overlaps at 320, 360, 390 and 1280 px.
3. **The clip is a tag** at the foot of the Card: a pill in the Area's tint with the clip in a solid circle of the group's color, then the name or the count. Far, only the circle (and the number on a Purpose). *Alternatives:* a folder tab above the Card, which covers the Card over it, and a drawn paper clip on the edge, which meets the chosen mark. The chosen mark is an ink ring and an ink check on the top-left corner; the seal keeps the top-right one.
4. **No noun.** "¿Para qué van juntas?" / "What do they go together for?" to name, "¿Con cuál se quedan?" / "Which one do you keep?" to choose, "Va con" / "Goes with" in the editor.
5. **A clip color per group** (D11), asked for in the review.
   After trying it in the app, the user asked for a different outline on the Purpose: a 2 px border in the group's color (5 px in the far look, where 2 px would shrink to under 1). A finished Purpose keeps it instead of the accent border; its fill, title, seal and chip still say it is finished.
6. **"By Zynis" hides up to 340 px.** It already touches the tools pill there today, with no clip.

### D10. Terms

`GLOSSARY.md` gets **Purpose** (the Card others are joined to; the interface uses no noun for it, D9.4), **Joined Card** and **Group**. The code says `purposeId`, `joins.ts` and `joinCards`. "Goal" and "Project" are listed as words to avoid.

### D11. The clip color is stored on the Purpose

```ts
interface Card { /* … */ clipColor?: AreaColor }  // read only while the Card is a Purpose
```

- `joinCards` gives a color to a Card that becomes a Purpose, in the same replacement: `nextClipColor(cards, areas)` takes the color fewest groups on the Desk use, and among those one no Area uses. Ties follow an order of its own (`CLIP_COLORS`: plum, teal, rose, olive…) instead of the swatches' order, whose neighbours plum and rose are hard to tell apart in a small circle. A Card that already is one is not written, so joining more Cards never changes the color.
- A Purpose with no valid `clipColor` (only sync can cause it, for example when a cycle makes another Card the Purpose) reads a color derived from its id: every device agrees with no write (D2).
- A leftover color on a Card that is no longer a Purpose is ignored, and replaced if it becomes one again: another group may have taken that color.
- **Why the Area palette.** Its 12 colors are already tuned for both themes, and the accent stays out of it. The confusion with an Area's color is contained by where it shows: inside the clip's circle and on the Purpose's outline (D9.5), never as a Card's fill.
- **Alternatives.** *Derive it from the id alone*: with 3 groups, about one Desk in four would have two of the same color. *Derive it from the order of the groups*: deleting one group would recolor others. *Store it on every joined Card*: the same fact in many places, which sync could make disagree.
- **Cost.** Picking an existing Card as the Purpose writes that Card once, so an edit of it made offline on another device can lose to the join or win over it. If it wins, the color is the derived one; the joins themselves are never at risk, because they live on the other Cards.

## Risks / Trade-offs

- [An older deploy puts a Purpose in the Jar without its group, or returns it alone] → Every mix of Desk and Jar inside a group is a valid state with defined behavior (D3, D8); nothing is lost, and Devolver on the Purpose gathers it again.
- [A Purpose finished by its own Items shows "Llevala al frasco" while a joined Card still has Items left] → The drop is refused with a toast that says where they are. Hiding the chip would contradict what "finished" means everywhere else.
- [`inert` hides the content of a Card from assistive technology while joining] → The Card keeps its accessible name and gains its checked state, which is all that mode needs.
- [Putting a large group in the Jar animates many Cards] → Only `transform` and `opacity` move, as today, and off-screen Cards cost nothing visible. Reduced motion skips it.
- [Two bars, a toast and the install note share the space above the Dock] → Joining and the highlight never coexist; the mockup checks the toast; the install note hides while a bar shows.

## Migration Plan

Nothing to migrate: a missing `purposeId` reads as not joined. Rolling back leaves the field in place, ignored and carried along, and joins reappear on the next deploy. No server deploy is needed.
