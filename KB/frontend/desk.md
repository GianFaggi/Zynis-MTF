---
area: desk
description: Desk mechanics for Zynis MTF — coordinates, pan/zoom, drag, press-and-hold, Areas, far zoom, Tidy up and the Jar
---

# Desk

Reference implementation: [design/mtf-mockup-desk.html](../../design/mtf-mockup-desk.html) (vanilla JS mockup; the React version uses `@use-gesture/react` instead of hand-written pointer code). Why a DOM desk → [ADR 0003](../../docs/adr/0003-dom-desk-with-use-gesture.md). Built in change 2.

## Files (`src/desk/`)

Pure modules (no React, no DOM; each has a co-located `*.test.ts`):

| File | What |
|---|---|
| `geometry.ts` | View math: `toWorld`, `toScreen`, `clampScale`, `zoomAt`, `fitScale`, `fitRect`, `areaView`, `cardRect`, `cardView`, `welcomeView`, `deskBounds`, `boundingBox`, `initialView`; `randomTilt`, `between`; constants `MIN_SCALE`, `MAX_SCALE`, `FAR_SCALE`, `CARD_WIDTH`, `FALLBACK_CARD_HEIGHT` |
| `areas.ts` | `defaultAreas(now)`, `areaForPoint(areas, point)`, `areaName(area, t)`, `spotIn(area, random)`; the Area rules of #7: `AREA_COLORS`, `nextColor`, `freeSlot`, `overlaps`, `overlapsAny`, `grown`, `sameRect`, `resizedRect`, `nearestArea`, `cleanName`, `MIN_AREA_SIZE`, `AREA_NAME_MAX`; the layout constants `ROW_ORIGIN`, `AREA_GAP`, `ROW_GAP` ([Areas](#areas)) |
| `arrange.ts` | Arranging the Areas (#18): `rowArrangement`, `gridArrangement`, `starArrangement`, `savedArrangement(areas, rects)`, `canRestore(areas, saved)`, `isRecoverable(areas, saved)`; type `Arrangement` ([Arranging the Areas](#arranging-the-areas-18)) |
| `tidy.ts` | `tidyLayout(areas, cards, heights, random)`, `columnCount(width)` |
| `search.ts` | `normalize(text)`, `matchesQuery(card, query)` |
| `cardText.ts` | `usableItems(card)`, `isEmptyCard(card)`, `isFinished(card)`, `pendingItems(card)`, `displayTitle(card)`, `cardName(card, t)` (what the interface calls a Card, also with no text) |
| `joins.ts` | Which Cards go together (#56): `resolveJoins(cards)`, `chosenOnDesk`, `joinPlan(cards, chosenIds)`, `withJoined`, `withUnjoined`, `nextClipColor`, `clipColorOf` ([Joined Cards](#joined-cards-56)) |
| `intent.ts` | `nextIntent({ intent, pointerType, distance, held, joining? })`, `releaseOutcome({ intent, distance, onLabel, onJar })`, `HOLD_MS`. Intents: `pending`, `pan`, `drag`, `resize` |

State and components:

| File | What |
|---|---|
| `deskStore.ts` | Unsaved Desk UI state ([architecture.md](architecture.md)): view, `flying`, `tidying`, `editingId`, `newCardId`, `areaEditor`, `searchOpen`, `query`, `toast`, `winsOpen`, `winsAreaId`, `winsBump`, `focusCardId`, `chosen`, `groupId` (#56); actions `setView`, `flyTo`, `animateTidy`, `openEditor`, `closeEditor`, `openAreaEditor`, `closeAreaEditor`, `setFocusCard`, `toggleSearch`, `setQuery`, `showToast`, `openWins(areaId?)`, `setWinsArea`, `closeWins`, `bumpWins`, `startJoining`, `toggleChosen`, `stopJoining`, `showGroup`, `clearGroup`, `resetAfterImport` |
| `view.ts` | `viewCenter()` (where a Card written from a button goes) and the view moves shared by more than one control: `showWholeDesk()` (See all, after an Import) and `welcomeCardView(id, heights?)` (the first view, "Ver introducción") |
| `dom.ts` | `measureCardHeights()`, `viewport()` and `prefersReducedMotion()` — the only place that reads sizes and media settings from the DOM — and `jarElement(areaId?)` / `highlightJar(target)`, the only `data-jar` lookups ([Area Jars](#area-jars-19)) |
| `Desk.tsx` | The surface: world `div`, grain, gestures, Card drag, the Jar drop, Area move and resize, double-click to create |
| `AreaRegion.tsx` | One Area, in one wrapper at its rect's top-left: the soft tinted region, its label with the Card count, the edit button, the resize handle and, while "Frasco por área" is on, its Area Jar ([Area Jars](#area-jars-19)) |
| `AreaEditor.tsx` | The Area editor sheet: name, 12 color swatches, Borrar área with the destination of its Cards |
| `AreasSection.tsx` | The Areas group of Settings: one row per Area (opens its editor), Nueva área, Acomodar áreas with its in-place confirmation, and the "Frasco por área" No / Sí option (#19) |
| `DeskCard.tsx` | One Card on the Desk (memoized); a finished Card wears `card-won`, the filled "Llevala al frasco" chip and a ✓ seal, and plays a one-time pop + stamp when `data-celebrate` is set ([design-system.md](design-system.md)). Shows its handwriting under the text with `InkView` ([Handwriting](#handwriting-47)) |
| `groups.ts` | What the Desk shows of the joins (#56): `useClips()`, `useActiveGroup()`, `useBarShown()` |
| `CardClip.tsx` | A Card's clip, near (`CardClip`, a button) and far (`FarCardClip`, a mark) |
| `JoinButton.tsx`, `JoiningBar.tsx`, `JoinSheet.tsx` | Joining: the Dock's clip button, the bar with the count, Cancelar and Unir, and the question it may ask |
| `GroupBar.tsx`, `JoinRow.tsx` | The highlighted group by name; the editor's row with Quitar, or how many go with the Card |
| `jarFlight.ts` | `shrinkIntoJars(flights)`: each Card of an accepted drop shrinks into its Jar; returns what undoes it |
| `useDeskEscape.ts` | `Esc` on the Desk, one thing per press ([Joined Cards](#joined-cards-56)) |
| `ItemCheck.tsx` | An Item's box, shared by `DeskCard` and `CardEditor`; `onToggle` gets the box element so sparks start from it |
| `CardEditor.tsx` | The editor sheet, with "Llevar al frasco", and the handwriting box (`InkBox`) with "A mano" while the setting is on ([Handwriting](#handwriting-47)) |
| `Dock.tsx` | The clip button, Area buttons, Frasco, See all, Tidy up |
| `SearchBox.tsx` | The search field |

Functions that random numbers feed (`spotIn`, `tidyLayout`, `randomTilt`) take a `random: () => number`, so tests pass a fixed sequence.

## Coordinates

- **Desk coordinates** (world): where Cards, Areas and the Jar live. Stored in data. Independent of zoom and screen size.
- **Screen coordinates**: pixels on the device.
- View transform: `screen = world * s + (x, y)`; `world = (screen - (x, y)) / s`.
- The world `div` gets `transform: translate(x, y) scale(s)` with `transform-origin: 0 0`.
- Zoom range: `s` in `[0.08, 1.8]`. Zooming keeps the point under the cursor or the fingers' midpoint fixed (`zoomAt`).
- Cards are 236 px wide. Their height is whatever their content needs; when a rule needs it (drop, Tidy up, See all) it is measured from the DOM at that moment, in the near look, and 160 px is used if a Card is not rendered.

## Gestures

| Action | Touch | Mouse / trackpad |
|---|---|---|
| Pan the Desk | one finger on empty paper | drag empty paper; two-finger scroll or wheel without modifier |
| Zoom | pinch (around the fingers' midpoint) | `Ctrl`/`Cmd` + wheel, trackpad pinch (around the cursor) |
| Move a Card | **press and hold 320 ms**, then drag | drag after moving > 4 px |
| Open a Card | tap (< 9 px) | click; `Enter` on a focused Card |
| Check an Item | tap its box (never starts a drag) | click |
| New Card | `+` button (center of view) | `+` button, or double-click empty paper |
| Fly to an Area | tap its label (< 9 px) | click its label |
| Move an Area (with its Cards) | **press and hold its label 320 ms**, then drag | drag its label after moving > 4 px |
| Resize an Area | drag the handle in its bottom-right corner (no hold) | drag the handle |
| Edit an Area (name, color, delete) | the pencil next to its label, or its row in Settings → Áreas | the same |
| Put a Card in the Jar | press and hold, drag it onto the Jar or an Area Jar | drag it onto the Jar or an Area Jar |
| Choose a Card, while joining (#56) | tap it, anywhere | click it; `Enter` or `Space` on the focused Card |
| Open Mis logros | tap the Jar (< 6 px), or an Area Jar for that Area | click the Jar or an Area Jar; `Enter` on the focused Jar |

- One `useGesture` controller on the Desk handles drag, pinch and wheel. `beginPress` sorts each press by what it started on, in this order: an Area's resize handle (`resize`), an Area label (`pending`), a Jar, the Desk's or an Area's (`pan`, a tap opens Mis logros; `jarAreaId` records which), a control inside `button, input, textarea, select, a` (ignored, so an Item's box or the Area edit button never starts a drag), a Card (`pending`), empty paper (`pan`). `nextIntent()` decides each move of a `pending` press, the same for a Card and an Area label:
  - mouse/pen + `pending` + > 4 px → `drag`
  - touch + `pending` + > 9 px before the hold → `pan` (a quick swipe over a Card pans)
  - touch + `pending` + the 320 ms timer fired → `drag`, plus `navigator.vibrate(12)` where supported
- **While joining Cards (#56)** a `pending` press never becomes `drag`: past the same 4 or 9 px it becomes `pan`, and no hold timer starts. The resize handle and the double-click do nothing, and `open` on release becomes `toggleChosen` ([Joined Cards](#joined-cards-56)).
- The hold is a timer started on the press, **not** use-gesture's `delay`: `delay` starts the drag as soon as the pointer moves, and MTF needs movement before the hold to mean pan.
- While lifted: no tilt, scale 1.04, `shadow-lift`, drawn above everything. The Card is moved by writing its `transform` straight to the DOM; the store is written once, on drop (`dropCard`), which sets the position, the Area, a new tilt and `z = max(z) + 1` so the last moved Card stays on top after a reload.
- A drag interrupted by the system (`pointercancel`) or by a second finger (a pinch starts) is cancelled: the Card goes back to where it started and keeps its Area. The same goes for an Area move or resize.
- `releaseOutcome()`: a released `drag` drops (a Card or an Area), a `resize` ends the resize, a `pending` press that moved < 9 px opens the Card or, on a label, flies to the Area.
- The Desk has `touch-action: none`, no text selection, no iOS long-press callout, and no context menu.
- **A pen acts like the mouse on the Desk** (`nextIntent` treats `pen` as `mouse`: drag after 4 px). Handwriting (#47) happens only in the editor's box, never on the Desk, so no Desk gesture changed for it ([Handwriting](#handwriting-47)).

## Areas

- Regions of the Desk read from `data.areas`, whatever their number. On a first launch with no Areas, `ensureDefaultAreas` stores Trabajo, Vida and Recordar (sage, sand, sky) as a row of 980 × 1000 rects from (80, 120), 80 px apart. The Jar sits centered below them ([The Jar](#the-jar)).
- Drawn as a soft radial tint (`area-tint`, 60 px wider and 40 px taller than the rect on each side) with a large italic label and the Card count. Not containers: no borders, no clipping, no layout.
- Names always go through `areaName(area, t)` = `area.name ?? t(area.key)`.
- **Area for a point** (`areaForPoint`): the Area whose rect contains the point; otherwise the Area with the smallest distance from the point to its rect; ties go to the first Area in the list. On drop, the point is the Card's center (`x + 118`, `y + height / 2`). This replaces the mockup's "nearest horizontal center": it gives the same answer for the default row and stays right for any layout custom Areas may use.
- While dragging, the Card already shows the color of the Area it would join.
- Tapping an Area label flies the view to that Area.

### Areas the user shapes (#7)

Why Areas became movable and resizable, and why their Cards travel with them → [ADR 0007](../../docs/adr/0007-areas-the-user-shapes.md). The rules are pure functions in `areas.ts`; the store actions are in [architecture.md](architecture.md#two-stores).

- **Area editor** (`AreaEditor.tsx`, `deskStore.areaEditor`): a sheet tinted with the Area color, opened from the pencil next to the label (near look only) or from the Area's row in **Settings → Áreas** (Settings closes first: two sheets are never open at once). It holds:
  - **Name**: a local draft. Each non-empty change calls `renameArea`, so the label updates live; `cleanName` trims it and cuts it at 40 characters (`maxLength` too). On close, an empty name brings a default Area back to its translated name, and a custom Area back to the name it had when the editor opened. A custom name reads the same in Spanish and English.
  - **Color**: 12 swatches (`AREA_COLORS`) as native radios in a `radiogroup`, each named by its translated color, the current one ringed in ink. The tint, label, Cards, Jar pieces and Dock dot follow at once, because they all read the color through the Area.
  - **Borrar área**: an inline confirmation. With Cards (on the Desk or in the Jar) it reads "Sus N tarjetas pasan a [Area]", a `<select>` with the nearest Area (`nearestArea`, edge to edge) listed first and chosen; without Cards just "¿Borrar el área?". Then Borrar or Cancelar. `deleteArea` puts the Desk Cards inside the destination with `spotIn`, on top, and gives the Jar Cards its `areaId`; no Win is touched. Toast "Área borrada" + "N tarjetas pasaron a X". With one Area left the button is disabled and a line says the Desk needs at least one Area.
- **Create** (Settings → **Nueva área**): `createArea(t('newAreaName'))` adds "Área nueva" in `nextColor` (the first color no Area uses; the first one when all 12 are taken), at `freeSlot`, then Settings closes, the view flies to it (`areaView`) and its editor opens with the name selected. `freeSlot` continues the default row as a grid of 3 per row (origin (80, 120), 980 × 1000, 80 px apart across, rows 1160 px apart, so a second row starts at y = 1280 and its label stands clear of the first row's Cards) and takes the first slot, row by row, with 40 px of paper free around it. A slot freed by a deleted Area is reused. The Jar follows by itself (`jarRect` is derived from the Areas).
- **Move**: drag the label (see the gestures above). The Desk lifts the Area (`data-lifted` on the wrapper: a stronger tint, `cursor: grabbing`, no tilt, no scale) and collects the elements of its Cards on the Desk once. Each frame writes the same `translate` on the wrapper and on those Cards, the property a Card drag uses. On release, `moveArea` shifts the rect and those Cards by the rounded distance, in one write. Cards of other Areas never move, even when the moved Area ends up under them: Areas are not containers.
- **Resize**: the handle is 56 Desk px (31 screen px at the far-zoom threshold, where it hides), centered on the bottom-right corner, with a quiet pencil corner mark. A press there is `resize` at once: no hold on touch, because the handle exists only to be dragged. Each frame writes `--live-w` / `--live-h` on the wrapper, which win over React's `--rect-w` / `--rect-h`; `resizedRect` keeps the top-left and floors at 520 × 520 (`MIN_AREA_SIZE`, about two Card columns). On release `resizeArea` writes the rect. No Card moves or changes Area.
- **No overlap**: while moving or resizing, `overlapsAny` (strict intersection; shared edges are fine) toggles `data-blocked` on the wrapper: a dashed `pencil` outline on the tint and the label at 50%. Released blocked: `data-returning` on the wrapper and the carried Cards (0.35 s `translate`, and `width` / `height` on the tint for a resize), the written values are cleared so everything slides back, `settle` runs after 380 ms (at once under reduced motion), nothing is written, and the toast says "Ahí hay otra área". The Desk checks overlap before calling `moveArea` / `resizeArea`, the way it calls `jarVerdict` before `jarCard`; the store does not repeat the check.
- Long names are never clipped: a 40-character label at 68 px is wider than a 520 px Area and simply runs onto the paper.

### Arranging the Areas (#18)

**Settings → Áreas → Acomodar áreas** lays every Area out in one tap. It is an action, not a mode: afterwards Areas move and resize by hand as before, and a new Area still takes `freeSlot`. Named "Acomodar" (Arrange) because "Ordenar" is already Tidy up, which arranges Cards, not Areas. Each choice is a pure function in `arrange.ts` returning a `Map` from Area id to its target rect: sizes kept, integers, no overlap (unit-tested with Areas of mixed sizes).

- **Fila** (`rowArrangement`): side by side in Settings order, tops at `ROW_ORIGIN.y`, `AREA_GAP` (80 px) apart. The three default Areas in their original places are already a Fila.
- **Tabla** (`gridArrangement`): `ceil(sqrt(n))` columns (2 for 2–4 Areas, 3 for 5–9), filled row by row in Settings order; a column is as wide as its widest Area and a row as tall as its tallest, `AREA_GAP` across and `ROW_GAP` (160 px) down, each Area at the top-left of its cell. Not `freeSlot`'s 3 per row: with 3 columns Tabla would equal Fila up to 3 Areas.
- **Estrella** (`starArrangement`): Area centers on a ring, the first at the top (−90°) and the rest clockwise, evenly spread; two Areas stand left and right; one Area is a Fila. The radius grows from 0 in 20 px steps until no two Areas are closer than `AREA_GAP` and `centeredJar` finds room for the Jar and its caption in the middle (the rule `jarRect` uses, so the hole is exactly where the Jar goes). Then the whole ring is shifted so its bounding box starts at `ROW_ORIGIN`. For an odd count the hole is at the bounding box's center, not the ring's.
- **Mi disposición** (`savedArrangement`): every Area in the saved arrangement (`appStore.arrangement`, device key `mtf_arrangement`, [storage.md](storage.md#keys)) goes back to its saved rect, size included; an Area created since takes `freeSlot` among the rects already placed; saved ids of deleted Areas are ignored. The button is disabled while `canRestore` is false (nothing saved, or no saved id is a current Area, e.g. after an Import). **Guardar esta disposición** saves every Area's rect (one slot, replaced by each save), shows the toast "Disposición guardada" and keeps Settings open.
- **Confirmation**: when `isRecoverable` is false (the current rects are not what Fila, Tabla, Estrella or Mi disposición would produce), the group swaps its buttons for "Tu disposición actual no está guardada. ¿Acomodar igual?" with Cancelar / Acomodar, the way "Borrar área" asks. The question is `AreasSection` state, gone when Settings closes. Rects are integers everywhere, so the exact comparison is reliable: a 1 px hand move makes it ask. A Desk with Areas created by Nueva área is also asked about unless `freeSlot` happens to match a shape (it does for 5–9 Areas of the default size: that is Tabla).
- **Applying** (`App.tsx`): Settings closes, `animateTidy()`, `arrangeAreas(targets)` (Areas and their Desk Cards in one write, [architecture.md](architecture.md#two-stores)), `showWholeDesk()`. While the world is `data-tidying` the Area wrapper transitions `left` / `top` and the Cards their `transform`, both 0.5 s on Tidy up's easing, so each Area slides with its Cards while the view flies to the whole Desk. Under reduced motion the global CSS drops both transitions and everything is in place at once. The Jar is not animated: it jumps to its new derived place.

## Far zoom (semantic zoom)

- Below `s < 0.55` Cards collapse to their **title only** (34 px Literata, at most 3 lines), so a zoomed-out Desk reads like a map.
- A Card without a title shows `displayTitle(card)`: its first text line, or its Items joined.
- A Card with none of them but with handwriting (#47) shows its handwriting instead of an empty title: an `InkView` filling the Card's width, cut at 260 px with a fade. A Card with a title, text or Items shows only that, like any other Card.
- The Desk writes `data-far` on the world `div`; Cards switch look with `group-data-[far]:` utilities, so the flip re-renders no React.
- The Area edit button, the resize handle and the Area Jars (#19) hide in the far look (`group-data-far:hidden`). The Desk Jar always shows.

## Joined Cards (#56)

Cards that serve one purpose can be joined, whatever Area each sits in. The **Purpose** is an ordinary Card; the others link to it ([ADR 0015](../../docs/adr/0015-joins-as-optional-links.md), terms in [GLOSSARY.md](../../GLOSSARY.md)). Joining moves nothing: each Card keeps its Area, place and Wins.

```
clip in the Dock → tap Cards → Unir → name it (only if asked) → the group is highlighted
```

- **One reader.** `resolveJoins(cards)` answers every question about links: the clips, the editor, the Jar, Mis logros and sync tests all use it. It ignores links to a missing Card and follows chains and cycles to one Purpose. Nothing reads `purposeId` directly.
- **Joining** is view state: `deskStore.chosen`, the chosen ids in order, or `null`. Ids that left the Desk (a sync) are dropped on read by `chosenOnDesk`. Pan, zoom, search and the Dock's fly buttons keep working; what writes on the Desk is away: `+`, Tidy up, the Area edit buttons and resize handles.
- **A Card while joining** is a `role="checkbox"` with `aria-checked`, and its content is `inert`. So a press on an Item's box or on the clip lands on the Card and chooses it, with the pointer and the keyboard alike, and no control needs a rule of its own. Search never dims a chosen Card.
- **Unir** needs two Cards. `joinPlan` decides from the Purposes on the Desk among the chosen Cards and their groups: none → ask for a name or one of the Cards; one → join with no question; several → ask which to keep; everyone already together → only a toast. A Purpose that is not kept brings its Cards along. A named Purpose is written at `viewCenter()`, like the `+` button, and counts as a note written.
- **The clip** (`CardClip`): on a joined Card the Purpose's name, on the Purpose how many Cards go with it, those in the Jar included. A button in the near look; in the far look only a mark, too small to tap. Its circle has the group's color ([design-system.md](design-system.md#area-paint)). `useClips` passes `DeskCard` primitives, so renaming a Purpose re-renders only its group.
- **The highlight** (`deskStore.groupId`): `data-group="in | dim"`, the look of a search hit and miss. Search and the highlight never coexist: each ends the other. `GroupBar` names the Purpose and its Cards on the Desk, because on a phone they are usually off screen; a name flies with `cardView`. It ends with its close button, `Esc`, the clip of one of its Cards, search or joining, and by itself when the Purpose or its last Card is gone.
- **`Esc`** has one order in one place, `useDeskEscape`: an open sheet owns it; then search, joining, the highlight.
- **Leaving**: "Quitar" in the editor (`JoinRow`). Deleting a Purpose, or closing it empty, writes nothing to the others: they read as loose.
- **The bars and the toast.** The joining bar and `GroupBar` share the `FloatingBar` place above the Dock (84 px). While one shows (`useBarShown`), the toast goes up and the install nudge waits.
- **The Jar** takes a whole group ([below](#a-group-in-the-jar-56)).

## Handwriting (#47)

A Card can hold Handwriting: ink written with a pen, a mouse or a finger in a box inside the editor, kept as drawn and never turned into text ([ADR 0013](../../docs/adr/0013-handwriting-as-optional-ink.md), `src/ink/`).

- **In the editor, never on the Desk.** With a graphics tablet the pen *is* the pointer, so a pen press on the Desk could not mean both "move this Card" and "write". The box (`InkBox`) sits in `EditorBody` between the text and the Items. "A mano" beside "Añadir elemento" opens an empty box while the device setting **Escritura a mano** is on (`appStore.handwriting`, off by default); the box exists only in the editor until its first stroke writes `ink`. Handwriting a Card already has always shows, setting or not.
- **Box coordinates.** Points are stored in a box 1000 units wide (`INK_WIDTH`) and `height` tall (400 new, +250 when a stroke ends within 120 of the bottom, at most 2500). Screen points are scaled by the box's on-screen width, rounded and clamped to the box. So the same handwriting has the same layout in a 600 px editor, a phone sheet and a 236 px Card.
- **Which pointer draws** (`input.ts`): the pen and the mouse always; the finger until the box sees a pen (`penSeen`, per editor: the body is keyed by Card, so it resets when the editor closes). A pen landing during a finger stroke discards that stroke (the palm lands first). A finger after a pen is ignored without `preventDefault`. A right click does not draw.
- **One stroke.** `pointerdown` → `preventDefault()` and `setPointerCapture`, so the stroke keeps its moves after leaving the box and nothing under it reacts (the Sheet closes only on a press that starts and ends on its scrim). `pointermove` appends `getCoalescedEvents()` points to a ref (skipping moves under 2 units) and redraws the live path in one `requestAnimationFrame`; no store write per move. `pointerup` simplifies the stroke (RDP, 0.8 units), checks the 12 000-point limit (`addStroke`), grows the box, and calls `setInk` once. `pointercancel` drops it.
- **Pressure.** A pen's `pressure` becomes 1–100; the mouse, the finger and a pen reporting 0 get 50 (even width). perfect-freehand turns the points into a filled outline at the stroke's width (`render.ts`, cached per stroke array and width), so pressure thickens a stroke within its pen's width.
- **Pens (#51).** The tool row starts with four pens (`PenTray`): Tinta and Lápiz 2–4, each a color and a width (Fino 4, Medio 7, Grueso 12), kept on the device in `appStore.pens` (`mtf_pens`). A stroke is drawn live and committed with the chosen pen (`addStroke(ink, raw, style)`), and keeps that style in `ink.styles` ([ADR 0014](../../docs/adr/0014-stroke-styles-parallel-list.md)). A tap on another pen chooses it and turns the eraser off; a tap on the chosen pen opens `PenEditor` (color, not for Tinta, and width), which closes on Listo, Esc, a press outside it or a stroke. An erase maps the strokes left back to their own styles; undo restores whole `Ink` values, styles included; choosing or editing a pen is not an undo step.
- **Tools.** Deshacer (undo stack of previous `Ink` values, max 50, this editor session only; Ctrl+Z / ⌘Z does the same while the box is shown, unless the focus is in a text input, textarea or contenteditable, which keep the browser's own undo, #51), Borrador (a toggle; a pen's eraser end, `buttons & 32`, erases without it), Borrar todo (second tap). The eraser removes whole strokes within 14 units of its path, live, and commits once on `pointerup`. "Esta escritura está completa" shows when a stroke would pass the limit, until something is erased, cleared or undone.
- **On the Desk.** `DeskCard` shows `InkView` after the text and before the Items, each stroke in its own color and width (a Tinta stroke has no `fill` and follows the theme), cut at 180 px with a fade; the far look shows it only for a Card with nothing else ([Far zoom](#far-zoom-semantic-zoom)). Tidy up needs no rule: it measures the rendered Card, handwriting included. Search never matches handwriting. A handwriting-only Card is named "Escritura a mano" (its `aria-label`, the Jar list in Mis logros) and is not empty: it is kept when its editor closes, counts as a note written and can go to the Jar.

## Navigation helpers

- **Fly**: `areaView(area)` on a viewport ≥ 640 px fits the Area (`fitRect`); narrower, it shows the Area's top-left corner at `clamp(vw / 560, 0.62, 1)`. Flying animates the world transform for 0.55 s, skipped with reduced motion.
- `fitRect(rect, viewport)` keeps 70 px free on top (wordmark, tools) and 90 px at the bottom (Dock), with 60 / 40 px margins, capped at 100%.
- **See all** fits `deskBounds`: every Area, every Card on the Desk and the Jar with its caption. The 8% zoom floor wins: on a phone, a Desk wider than ~5,000 px (a Card dropped very far out) cannot fit entirely, and See all shows its middle at 8%.
- **Tidy up** (`tidyLayout`), per Area: its Cards on the Desk sorted pinned first, then `createdAt` newest first; `cols = max(1, floor((w + 52) / (236 + 52)))` columns, centered in the Area, starting 140 px below its top; each Card goes into the shortest column with x jitter ±14 px, y jitter −8…+10 px and a new tilt (±2.2°); 40 px between Cards in a column. Positions only: no Card changes Area. Animated for 560 ms unless reduced motion.
- **Search**: matches (`matchesQuery`: title, text and Items, ignoring case and accents) get a 3 px **ink** ring and the rest drop to 18% opacity. `Enter` flies to the first match in Desk order (highest `z` first) with `cardView`. `Esc` ([`useDeskEscape`](#joined-cards-56)) or the search button closes and clears it. An empty query dims nothing.
- **Initial view**, after `document.fonts.ready` (`firstView()` in `Desk.tsx`): when `deskStore.focusCardId` names a Card on the Desk (the Welcome Card placed at this launch, [below](#the-welcome-card-20)), `welcomeView` for it, and `focusCardId` is cleared, so a reload gets the usual view. Otherwise `initialView`: the whole Desk if it fits at `s ≥ 0.34`, otherwise the first Area with `areaView`.
- **`welcomeView(area, card, height, viewport)`**: narrower than 640 px it is `areaView(area)`, whose top-left corner is where the Welcome Card sits; wider it is `cardView(card, height)`. Fitting a whole 980 × 1000 Area on Playwright's 1280 × 720 window gives ≈ 0.56, right at the far threshold, where one small resize would hide the Card's Items; framing the Card gives close to 100% there.
- `Esc` closes the open sheet first.

## The Jar

Built in change 3. Code in `src/wins/` ([files below](#files-srcwins)); the Win rules behind it → [architecture.md](architecture.md#wins-as-events).

- **Place, derived, never stored** (`jarRect(areas)`): 260 × 300. First `centeredJar(rects)` tries the Jar with its caption (`jarBounds`) centered on the Areas' bounding box; when that block, grown by `JAR_GAP` (50 px), overlaps no Area, the Jar sits there, in the middle of the Areas (Estrella, or any hand-made Desk with an empty middle, #18). Otherwise it is centered under the horizontal middle of the bounding box, 50 px below the lowest Area. For the default row, Fila and Tabla an Area or a too-narrow gap is at the center, so the Jar stays below: (1500, 1170) for the default row, the mockup's place. No Areas → `null`, no Jar. It follows custom Areas (#7) and arrangements for free, and moves only when an Area's rect is written (on release, not during a drag). `captionRect` puts "Tu frasco" + "N esta semana · tocalo para ver más" (360 px wide, 14 px below); `jarBounds` is the Jar plus its caption, and `deskBounds` includes it, so See all and the initial view show the Jar. On a 1440 × 900 window the fit stays width-limited (3100 px wide either way), so the Jar costs no zoom; on Playwright's 1280 × 720 it becomes height-limited (≈ 0.375 instead of 0.405), still above the 34% floor.
- **Drawn** by `Jar.tsx` in the world `div`, after the Areas and before the Cards: a `<button data-jar="">` with `aria-label` "Frasco: N tarjetas. Abrir Mis logros", the mockup's SVG, `JarGlass` (shared with the Area Jars; its `<clipPath>` id comes from `useId()`, so several Jars never collide) (lid in `color-mix(accent 70%, ink)`, glass and neck in `--color-glass`, a shine, a label with "Logros" and the count in `accent-ink` Literata), and the caption as a `pointer-events: none` paragraph.
- **Fill** (`jarPieces(colors)`): one 21 × 13 paper piece per jarred Card, in its Area color, oldest at the bottom: 7 per row, every other row shifted 11 px, with the mockup's deterministic jitter from the index (±5 px x, ±4 px y, ±38°), clipped to the glass. `JAR_CAPACITY` = 77 (11 rows); beyond it the Jar looks full and the label still counts every Card. A piece whose Card is new since the previous render gets `animate-drop` (tracked in state with React's "previous render" pattern; nothing drops on the first render).
- **Press rule**: `beginPress` recognizes `[data-jar]` (any Jar) like an Area label, **before** the control rule, so a press on the Jar can still pan. `releaseOutcome` returns `'jar'` for a pan that moved < 6 px from the Jar, which opens Mis logros. The button's own `onClick` only handles the keyboard (`event.detail === 0`), so `Enter`/`Space` open Mis logros too.
- **While dragging**: the point is the Card's center (the same point `areaForPoint` uses). `jarTarget` decides which Jar it is over ([Area Jars](#area-jars-19)); for the Desk Jar, `isOverJar` grows it by 50 px left and right, 60 px on top and 30 px at the bottom. Over it, the Jar gets `data-over` (`highlightJar`) (glass stroke in `accent`, 4 px, SVG scaled 1.05) and the Card drops its `--b-preview`, so it shows no other Area's color.
- **Drop over a Jar** (`dropOnJar` in `Desk.tsx`), decided by `groupVerdict(cards, id)` before anything moves, whichever Jar it is:
  - **Refused** (unchecked Items), `slideBack`: `data-returning` on the Card (0.35 s `translate` transition), `style.translate` cleared so it slides back to its stored place, `settle` after 380 ms, toast "Todavía no" + "Te falta(n) N elemento(s)", and where they are for a group. Nothing is written.
  - **Accepted** (finished, or no Items) by the Desk Jar or its own Area's, `intoJar`: `data-into-jar` (pointer events off, 0.45 s to that Jar's center with `rotate(24deg) scale(.12)` and `opacity: 0`). After 460 ms: `jarCard(id)`, `settle`, then `useWinFeedback().jarred(areaId?)` (sparks over the Jar that took it, counter bump, toast "¡Al frasco!" with the week's count). React unmounts the Card once `jarredAt` is set.
  - Under reduced motion both waits are 0: the outcome comes at once and only the toast shows.
  - Elsewhere: `dropCard`, as before. A drag cancelled by `pointercancel` or a pinch goes through `settle` and never reaches the Jar.
  - The store is written 460 ms after an accepted drop; a reload in that window leaves the Card on the Desk, which is harmless.
- **Dock "Frasco"** (`JarIcon`, after the Area buttons, before See all) flies to `fitRect(jarBounds` + 200 px sideways / 60 px vertical`, { maxScale: 1 })`.
- **Editor "Llevar al frasco"** is the non-drag way, with the same accept / refuse rules (refused → toast, the editor stays open; accepted → `closeCard`, `closeEditor`, `jarCard`, `jarred()`). Disabled while the Card is empty.
- Cards in the Jar leave the Desk (not drawn, not counted in their Area, not searched, not tidied) but are kept. Mis logros lists them newest first with **Devolver** → `returnCard`: back inside their Area (`spotIn`), on top.

### Area Jars (#19)

**Settings → Áreas → Frasco por área** (No / Sí, off by default) gives each Area its own small Jar. A device setting (`appStore.areaJars`, key `mtf_area_jars`, [storage.md](storage.md#keys)), not part of the Backup. An Area Jar is a **view** of the same Jar, never a second store: it shows the Cards with `jarredAt !== null && areaId === area.id`, and the Desk Jar still holds every Card. The Dock's "Frasco" still flies to the Desk Jar.

- **Place** (`areaJarRect(rect)`): 104 × 120 (40% of the Desk Jar), 24 px from the Area's right edge and 16 px from its top. Top-right because the label and its pencil hold the top-left and the resize handle the bottom-right; it ends at 136 px, above the 140 px where Tidy up starts placing Cards, so a tidied Card never covers it.
- **Drawn** by `AreaJar.tsx` inside `AreaRegion`'s wrapper, at `left: calc(var(--w) - 128px)`, so it follows a live move (`translate`) and a live resize (`--live-w`) with no Desk code; `areaJarRect` uses the same numbers for the drop, which only runs when no Area is moving. A `<button data-jar={area.id}>` named "Frasco de Vida: 2 tarjetas. Abrir Mis logros", with `JarGlass` in its `compact` look: the count alone, larger, and thicker strokes ("Logros" would be about 4 Desk px). The Desk passes each Area its Jar Cards only while the option is on; without them no Area Jar is drawn. Hidden in the far look (`group-data-far:hidden`).
- **`data-jar` values**: `""` on the Desk Jar, the Area id on an Area Jar. Every DOM lookup goes by value through `jarElement(areaId?)` / `highlightJar(target)` in `dom.ts`: a bare `[data-jar]` would find the first Area Jar, since the Areas come before the Desk Jar in the DOM.
- **Which Jar** (`jarTarget(areas, point, { areaJars, far })`): an Area Jar first, only while the option is on and the view is not in the far look (`view.s < FAR_SCALE`), using `isOverAreaJar` (the Jar grown by 30 px on every side); then the Desk Jar. Returns `{ areaId }`, `{ areaId: null }` (Desk Jar) or `null`. `follow()` and `drop()` both call it (through `jarAt`), so the highlight and the drop always agree, and a hidden Area Jar never catches a Card: released there in the far look, the Card is just placed. Over an Area Jar the Card shows that Area's color (`areaForPoint`), a hint that it would change Area; over the Desk Jar, none.
- **Dropping on its own Area's Jar**: exactly the Desk Jar's rules and feedback (refused slides back with "Todavía no"; accepted shrinks into that Area Jar, then sparks burst from it). Both Jars play the piece's drop animation: the Card is in both views.
- **Dropping on another Area's Jar**: a refused Card is refused as above, with no question. Otherwise the Desk keeps the drop in React state (`asking: { press, card, areaId }`) and the Card waits where it was released, still `data-lifted` (with the other Area's color). `JarMoveSheet` asks "¿Pasarla a Vida y llevarla al frasco?", tinted in that Area's color, with **No** and **Sí** (`primary`). It is rendered outside the Desk's `<section>`, so its React events never reach the Desk's handlers, and its scrim blocks any other gesture meanwhile.
  - **Sí** → `intoJar` toward that Area Jar, then `jarCard(id, { areaId })`: the Card changes Area and goes into the Jar in one write ([architecture.md](architecture.md#two-stores)), and its Wins follow it in Mis logros.
  - **No**, `Esc`, the close button or the scrim → `slideBack` without a toast: back where the drag started, in its own Area, nothing written. A reload while asking also writes nothing.
- **Tapping an Area Jar** (or `Enter` on it) opens Mis logros already filtered to that Area (`openWins(areaId)`); the Desk Jar and the wins counter open it on "Todas". Mis logros shows its Area filter only while the option is on ([architecture.md](architecture.md#wins-as-events)).
- A long name in a narrow (520 px) Area can run under its Area Jar, which is drawn after the label and stays on top; the pencil is still reachable from Settings → Áreas.

### A group in the Jar (#56)

- **All or none.** For a Purpose, `groupVerdict` covers it and every Card joined to it on the Desk; for any other Card it equals `jarVerdict`. The drop, the editor's button and `jarCard` ask the same function.
- **Refused**: only the Purpose slides back, since nothing else moved. The toast says where the Items are: nothing extra when they are all in the Purpose, "en Hotel" for one other Card (its name cut at 30 characters), "en 2 notas" for more.
- **Accepted**: `shrinkIntoJars` shrinks every Card at once, then one write, one burst of sparks, one toast and one bump. On the Desk Jar all go there. On an Area Jar, each goes to the small Jar of its own Area, where its piece appears.
- **Another Area's Jar**: the question is unchanged, and Sí moves only the Purpose. The user answered about the Card in their hand.
- **A Joined Card** goes in and comes out alone while its Purpose is on the Desk, and stays joined.
- **Mis logros** (`jarEntries`): a Card whose Purpose is also in the Jar goes under it, and only the Purpose has Devolver, which brings everyone back ("Volvieron al escritorio"). A Card that went in alone says "Va con …". Under the Area filter a group shows whole if any of its Cards matches, because Devolver returns all of it; the numbers still count each Card in its own Area.

### Files (`src/wins/`)

| File | What |
|---|---|
| `rules.ts` (pure) | `jarVerdict`, `groupVerdict` (#56), `hasCardWin`, `itemToggled`, `syncCardWin`, `itemsRemoved`, `cardDeleted`, `cardJarred`, `noteWritten` ([architecture.md](architecture.md#wins-as-events)) |
| `stats.ts` (pure) | `winStats(events, now)`, `eventsOfArea(events, cards, areaId)`, `totalDone`, `dayStart`, `daysAgo` |
| `jarLayout.ts` (pure) | `jarRect`, `centeredJar`, `captionRect`, `jarBounds`, `isOverJar`, `areaJarRect`, `isOverAreaJar`, `jarTarget`, `jarPieces`, `JAR_CAPACITY`. Not `jar.ts`: next to `Jar.tsx`, `./Jar` would resolve to it on case-insensitive file systems |
| `jarEntries.ts` (pure) | `jarEntries(cards, areaId)`: the Jar list of Mis logros, each Purpose with its Cards (#56) |
| `useWinStats.ts` | `useWinStats(areaId?)`: `winStats` over the stored events (one Area's with `eventsOfArea`), for a "now" taken once and refreshed at each local midnight |
| `feedback.ts` | `useWinFeedback()`: `itemToggled(outcome, element)`, `jarred(areaId?)`, `refused(pending, elsewhere?)` → toast, sparks (from the Jar that took the Card), bump |
| `sparks.ts` | `burst(rect)`: 16 sparks; the only DOM side effect, skipped under reduced motion |
| `Jar.tsx`, `JarIcon.ts` | The Jar on the Desk; the jar icon made with lucide's `createLucideIcon` |
| `JarGlass.tsx` | The Jar's SVG (lid, glass, pieces, label), shared by `Jar` and `AreaJar`; `compact` for an Area Jar |
| `AreaJar.tsx`, `JarMoveSheet.tsx` | An Area's small Jar (#19); the "¿Pasarla a…?" question |
| `WinsCounter.tsx`, `MisLogros.tsx`, `WinsChart.tsx` | The counter in the tools pill, the Mis logros sheet (with its Area filter while "Frasco por área" is on), its 7-day bar chart |

## The Welcome Card (#20)

The introduction is a Card, not a tour: its checklist makes the user drag it, check an Item, and finish it into the Jar. It replaced the first-run hint above the Dock.

- **An ordinary Card.** `welcomeCard(area, content, { z, now, newId })` (`src/welcome/welcomeCard.ts`) builds a plain `Card`: title, one line of text, three unchecked Items, `tilt: 0` (the first thing a new user reads sits straight; the first drag tilts it like any Card), at `(area.x + 70, area.y + 150)`, the top-left of where `spotIn` places Cards. Nothing marks it in the data, so drag, check, the Jar, Wins, search and Tidy up have no special case for it, and MTF never checks its Items for the user. Dropped on the Jar with Items unchecked, the Jar refuses it with "Todavía no", which also teaches.
- **Copy** (`welcomeTitle`, `welcomeBody`, `welcomeDrag`, `welcomeCheck`, `welcomeJar`), built by `welcomeContent(language)` in the UI language at the moment it is placed. Once placed it is the user's Card: switching the language does not translate it.
- **Wins.** `appStore.placeWelcomeCard(content)` writes no event, and its editor never counts it as a note (`closeCard` without `isNew`): MTF wrote it. Its Items and its finish count as Item and Card Wins as usual. Because there is no `note`, it never triggers the install nudge.
- **Once per device.** `placeWelcomeOnce()` (`src/welcome/welcome.ts`), called from `main.tsx` before the first render, places it with `placeWelcome()` (in the first Area, on top) when `mtf_welcome_placed` is not `'1'`, then writes the key and sets `deskStore.focusCardId` so the first view frames it. A device already in use gets it once too, on top of its own Cards; deleting it or putting it in the Jar never brings it back, and an Import does not touch the key ([storage.md](storage.md#keys)). Outside React on purpose: an effect would run twice under StrictMode and in every `App` test.
- **Settings → Introducción → "Ver introducción"** (`WelcomeSection`, last in Settings): closes Settings, places a **new** Welcome Card with the same `placeWelcome()`, in the current language (even when an earlier one is still on the Desk) and flies to it with `welcomeCardView`. It does not touch `mtf_welcome_placed`.

## Accessibility

- Cards are focusable `article`s; `Enter` opens the editor. The editor's **Place** selector moves a Card to another Area without dragging; this is the non-gesture path and must always exist. Its **Llevar al frasco** button is the non-gesture way to the Jar; the Jar itself is a button (`Enter` opens Mis logros). Keyboard users navigate with the Dock, See all and search. Joining (#56) works the same way: `Enter` or `Space` on a Card chooses it, the clip is a button, and Quitar is in the editor.
- The **Area editor** is the non-gesture path for Areas: it is reached from the label's edit button or from Settings → Áreas, and creates, renames, recolors and deletes without a drag. Moving and resizing an Area have **no keyboard path** on purpose: they only change the layout, and every Card stays reachable through the Place selector, the Dock and search. The resize handle is `aria-hidden`.
- `prefers-reduced-motion` turns off fly-to, Tidy up and arranging the Areas, an Area sliding back after a refused move or resize, and every Win animation: sparks, a finished Card's pop and seal stamp, a Card shrinking into the Jar or sliding back from it, a piece dropping in, the counter bump. CSS drops them (`animation: none`, `transition: none`); the JS-timed parts (`burst`, `data-celebrate`, the Jar drop waits) check `prefersReducedMotion()`. The result of each action is the same.
