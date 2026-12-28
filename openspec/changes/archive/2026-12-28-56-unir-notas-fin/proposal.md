# Proposal

## Why

Several Cards often serve one purpose ("Viaje a Chile": Pasajes, Valija, Hotel) while sitting in different Areas, and nothing on the Desk says they go together. The Area is the only grouping today, and it groups by place. The user wants to see one Card and remember that it goes with others (#56).

## What Changes

- **A mockup comes first.** A local mockup in `design/` settles where the clip button goes on a narrow phone, how the clip looks on a Card (far look included) and the word the interface uses. The user approves it before the app is touched.
- **Joining Cards.** A clip button in the Desk's controls turns on joining: tapping Cards chooses them, then Unir. Panning, zooming and the Dock keep working, so Cards far apart can be chosen. Nothing is dragged.
- **The Purpose is an ordinary Card.** The others are joined to it. With no Purpose among the chosen Cards, MTF asks what they go together for: a name (MTF writes that Card) or one of the chosen Cards. With one, the rest join it. With several, MTF asks which, and the Purposes not kept join it with all their Cards. One Purpose per Card, and never a Purpose inside another.
- **Seeing the group.** Each joined Card shows a clip with its Purpose's name, and the Purpose shows how many Cards it has. Tapping the clip highlights the group and dims the rest. Because a phone rarely shows several Areas at once, a small bar also names the group's Cards, and tapping a name flies to it.
- **Telling groups apart.** Each group has its own clip color, on every one of its Cards and also in the far look, and the Purpose looks like a small stack of sheets outlined in that color. (Added when the mockup was reviewed: with several groups, a name alone was not enough.)
- **Leaving a group.** The editor removes a Card from its Purpose. Deleting the Purpose leaves its Cards loose.
- **The Jar takes the whole group.** Putting the Purpose in the Jar takes every Card joined to it, or none if any has unchecked Items, and the toast says where they are. A joined Card can still go in alone. In Mis logros a Purpose in the Jar is one entry with its Cards under it, and its Devolver brings all of them back, still joined.
- **Kept everywhere.** Joins survive a reload, Export / Import and sync. Older data and Backups open unchanged: there is no schema bump and no API change.

Out of scope:
- Threads drawn between Cards, and joining by dragging a Card or a thread.
- Progress such as "2 de 3": a Card without Items is never finished, so the number would mislead.
- A new Win for finishing a Purpose: each Card's own Wins count.
- Searching by the Purpose's name, and any change to Tidy up or to how Areas arrange Cards.

"Lo nuevo" message (for #58): ES "Ahora podés unir notas que van juntas: tocá el clip y elegilas." EN "You can now join notes that go together: tap the clip and choose them."

Acceptance criteria of #56 → scope:

| Criterion | Where |
|---|---|
| Local mockup approved before the app is touched: clip placement on a narrow phone, clip on Cards and in the far look, the word | `tasks.md` group 1, a gate for every later group; its results go into `design.md` D9 |
| Clip button, number chosen, Cancelar and Unir, at least two | `joined-cards`: "Joining mode", "Unir needs two Cards" |
| Tapping chooses, never opens nor checks Items; pan and zoom work; Cancelar changes nothing | `joined-cards`: "Choosing Cards", "The Desk stays put while joining", "Leaving joining mode" + `cards` |
| No Purpose among them: type a name or pick a Card | `joined-cards`: "Naming a new Purpose" |
| One Purpose: the rest join it; more than one: MTF asks | `joined-cards`: "Joining to an existing Purpose", "Choosing between Purposes" |
| One Purpose per Card, never nested | `joined-cards`: "One Purpose per Card" |
| Clip with the Purpose's name, count on the Purpose, follows the title | `joined-cards`: "The clip on a Card" + `desk` (far zoom) |
| Telling several groups apart (added at the mockup review) | `joined-cards`: "A clip color per group" |
| Tapping the clip highlights the group; back to normal | `joined-cards`: "Highlighting a group", "Ending the highlight" |
| Remove a Card from its Purpose in the editor | `joined-cards`: "Removing a Card from its Purpose" |
| Deleting the Purpose leaves the Cards loose | `joined-cards`: "Deleting a Purpose" |
| The Purpose takes its group into the Jar, dragged or from the editor, each with its Win | `jar`: "A Purpose takes its group into the Jar" |
| Any unchecked Item: "Todavía no", none goes in | `jar`: "A group goes in whole or not at all" |
| A joined Card goes in alone while its Purpose is on the Desk | `jar`: "A joined Card goes into the Jar alone" |
| Mis logros: one entry, only the Purpose has Devolver, the whole group returns | `jar`: "Take a Card out of the Jar", "Devolver on a Purpose" |
| A Card that went in alone is returned alone, still joined | `jar`: "A joined Card goes into the Jar alone" |
| Kept on reload, in Export / Import and sync; older data opens unchanged | `joined-cards`: "Joins are kept", "Joins agree after a sync" + `backup` + `sync` |
| Touch, mouse and keyboard, offline, no account, ES and EN | `joined-cards`: "Joining with the keyboard", "Joining works offline", "Joining in both languages" |

## Capabilities

### New Capabilities
- `joined-cards`: joining Cards that serve one Purpose, the clip and the group highlight, leaving a group, and how joins are kept and read.

### Modified Capabilities
- `cards`: creating, opening, checking and dragging Cards give way to choosing while joining; a Card on the Desk also shows its clip.
- `desk`: the far look also shows the clip.
- `jar`: a Purpose goes in and comes out with its group; the list in Mis logros nests a group under its Purpose.
- `wins`: a Purpose named while joining counts as a note written; the Area filter's Jar list shows a group whole.
- `backup`: a valid Backup may hold joins.
- `sync`: joins travel with their Cards.

## Impact

- **Data**: `Card` gains two optional fields: the id of its Purpose Card, resolved at read time, and, on a Purpose, its clip color. No `SCHEMA_VERSION` bump, no migration. Recorded in a new ADR (0015).
- **Code**: a pure module for the join rules; `src/store/appStore.ts` (join, remove, group into and out of the Jar), `src/desk/` (`Desk`, `DeskCard`, `deskStore`, `intent`, `CardEditor`, `SearchBox`, the joining bar, the group bar, the naming sheet), `src/App.tsx`, `src/wins/` (`MisLogros`, `feedback`), `src/backup/validate.ts`, both locales.
- **Sync / backend**: no code change. Card records are opaque, and the API is untouched.
- **Dependencies**: none new. The clip is `Paperclip` from `lucide-react`, already in the stack.
- **Docs**: `GLOSSARY.md` (Purpose, Joined Card, Group), ADR 0015, KBs `desk.md`, `storage.md`, `architecture.md`, `design-system.md`, `testing.md`, `roadmap.md`.
