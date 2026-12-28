# Zynis MTF

MTF (Más Tareas Fáciles) is a personal notepad shaped like a desk: the user writes Cards, places them freely, and drops the finished ones into a Jar that shows how much they got done.

## The desk

**Desk**:
The single, endless surface where every Card lives. The user pans and zooms it. There is one Desk per user.
_Avoid_: Board, canvas (in UI copy), workspace, page

**Area**:
A named, colored region of the Desk. Three default Areas (Trabajo, Vida, Recordar) are created on first launch; the user can create their own, rename and recolor any Area (12 colors, which may repeat), and delete one by choosing the Area that receives its Cards (the last Area stays). The user moves an Area by dragging its label, and its Cards on the Desk come along; resizing it from its corner moves no Card. Areas never overlap. An Area groups Cards by where they sit; it is not a container, a tab or a list. A Card belongs to the Area it was dropped in, or to the nearest Area when dropped outside all of them, and takes its color. A renamed default Area shows its custom name in every language ([ADR 0007](docs/adr/0007-areas-the-user-shapes.md)).
_Avoid_: Board, table, tab, list, category, folder, zone

**Area editor** (ES "editor del área"):
The sheet where the user renames an Area, picks its color and deletes it. It opens from the pencil next to the Area's label on the Desk, or from the Area's row in Settings → Áreas. It is the way to change an Area without a gesture.
_Avoid_: Area settings, properties

**Place**:
The editor's way to move a Card to another Area without dragging it (the "Lugar" selector). The Card lands somewhere inside the chosen Area and takes its color.
_Avoid_: Move to, category, folder

**Position**:
Where a Card sits on the Desk, in Desk coordinates (independent of zoom), plus a small tilt so it looks like paper.
_Avoid_: Coordinates (in UI copy), layout

**Tidy up** (ES "Ordenar"):
The action that rearranges the Cards of each Area into loose columns. It only moves Cards; it never changes their Area and never moves an Area.
_Avoid_: Sort, auto-layout, Arrange

**Arrange** (ES "Acomodar"):
The one-tap action, in Settings → Áreas, that moves every Area into an **Arrangement**: Fila (Row), Tabla (Grid), Estrella (Star) or **My arrangement**. Each Area keeps its size and no two overlap; the Cards of each Area on the Desk travel with it, as in a hand move. It is an action, not a mode: Areas still move and resize by hand afterwards. When the current Arrangement could not be chosen again, MTF asks first.
_Avoid_: Ordenar (that is Tidy up, for Cards), sort, layout mode, auto-layout

**Arrangement** (ES "disposición"):
Where every Area sits on the Desk. Fila puts them side by side; Tabla in the smallest square grid; Estrella in a ring around the Jar.
_Avoid_: Layout, template, view

**My arrangement** (ES "Mi disposición"):
The one Arrangement the user saved with "Guardar esta disposición" (Save this arrangement), to come back to later. Each save replaces it. Returning to it puts the saved Areas back in their places and sizes; Areas created since go to the first free slot. It belongs to the device, like the theme: it is not in a Backup.
_Avoid_: Preset, saved layout, favorite

## Cards

**Card**:
One note on the Desk: an optional title, optional free text, optional Handwriting and an optional checklist. There is no type to choose; a Card with Items or Handwriting is still just a Card.
_Avoid_: Note (as a type), task, post-it, ticket

**Item**:
One line of a Card's checklist, which can be checked or unchecked.
_Avoid_: Task, subtask, todo, checkbox

**Handwriting** (ES: **Escritura a mano**):
Ink the user writes by hand, with a pen, a mouse or a finger, in a Card's handwriting box in the editor. It is kept exactly as drawn, pressure included, each stroke with the color and width of the Pen it was drawn with: strokes in Tinta follow the theme, strokes in another Pen keep their color in both themes. It is never turned into text nor searched. A Card with only Handwriting is not empty. The box is offered by the device setting **Escritura a mano** (EN: **Handwriting**, in Settings, off by default, not in the Backup); Handwriting a Card already has always shows. In the box the finger draws until a pen touches it; from then on, while the editor is open, the finger is ignored so a resting palm leaves no marks. The code calls it `ink` ([ADR 0013](docs/adr/0013-handwriting-as-optional-ink.md)).
_Avoid_: Drawing, sketch, canvas, ink (in UI copy)

**Pen** (ES: **Lápiz**):
One of the four styles of the handwriting box, each a color and a width (Fino / Medio / Grueso; EN Fine / Medium / Bold). The first is **Tinta** (EN **Ink**), whose color follows the theme and cannot be changed; the other three, **Lápiz 2–4** (EN **Pen 2–4**), take any color. One Pen is chosen; tapping it again opens its editor. The Pens and the chosen one are a device setting, never in the Backup or sync. Editing a Pen never changes strokes already drawn ([ADR 0014](docs/adr/0014-stroke-styles-parallel-list.md)).
_Avoid_: Brush, marker, color picker (in UI copy)

**Finished Card**:
A Card whose Items with text are all checked (it has at least one). A Card without Items is never finished, but it can still go into the Jar. Adding an unchecked Item makes a finished Card unfinished again, and it loses its Card Win until it is finished again. On the Desk, a finished Card shows the "Llevala al frasco" chip.
_Avoid_: Completed, closed, done card

**Welcome Card** (ES: **Tarjeta de bienvenida**):
The Card MTF places in the first Area, on top, on a device's first launch (once per device, also on a device already in use), in the current language. Its three Items teach by doing: drag it, check an Item, check everything and drop it in the Jar. It is an ordinary Card: the user checks its Items by hand, they count as Wins, and it is not a note written. Settings → **Ver introducción** (EN: **See the introduction**) places a new one.
_Avoid_: Tutorial, onboarding, hint, sample card

**Pinned Card**:
A Card the user marked to stay on top of others in its Area when tidying up.
_Avoid_: Favorite, starred

**Purpose** (the interface uses no noun for it: ES "¿Para qué van juntas?", EN "What do they go together for?"):
A Card that other Cards are joined to, because they all serve it ("Viaje a Chile"). It is an ordinary Card in everything else: it can have text and Items, be finished, and go in the Jar, which takes its whole Group. It looks like a small stack of sheets outlined in its Group's color, and its clip shows how many Cards go with it. It stops being one when its last Card leaves, and deleting it leaves the others loose. A Purpose is never joined to another ([ADR 0015](docs/adr/0015-joins-as-optional-links.md)).
_Avoid_: Goal, objective, project, parent, header, fin (in UI copy)

**Joined Card** (ES: **nota unida**; the action: **Unir** / **Join**):
A Card linked to one Purpose, whatever Area each sits in. It shows a clip with the Purpose's name. Joining moves nothing and changes no Win; "Quitar" (EN "Remove") in its editor ends it. A Card has at most one Purpose.
_Avoid_: Child, linked note, subcard, attached

**Group** (ES: **las notas que van juntas**):
A Purpose and the Cards joined to it. Tapping a clip highlights it. All its clips share one color, which says nothing about Areas. It is not a place: Areas group by where a Card sits, a Group by what it is for.
_Avoid_: Area, folder, stack, collection

## Wins

**Jar**:
The place on the Desk where the user puts Cards they are done with: in the middle of the Areas when that space is free of them (as in Estrella), otherwise centered below them. The user does not move it; it follows the Areas. Cards go in by dropping them on it or with "Llevar al frasco" in the editor. It fills up with one piece of paper per Card, in the Card's Area color. A Card with unchecked Items is refused and slides back. A Purpose goes in with every Card joined to it, or not at all when any of them has unchecked Items; a Joined Card can go in alone. Cards in the Jar leave the Desk but are kept. It always holds every Card in the Jar, from every Area, even when each Area also shows its Area Jar.
_Avoid_: Archive, trash, done list

**Area Jar** (ES: **frasco del área**):
A small Jar in an Area's top-right corner, shown in every Area while the device option **Frasco por área** (EN: **A jar per area**, in Settings → Áreas, off by default, not in the Backup) is on. It shows that Area's Cards in the Jar: a view of the same Jar, not a second one, so a Card in it is also in the Jar. Dropping a Card on its own Area's Jar follows the Jar's rules. Dropping it on another Area's Jar first asks "¿Pasarla a Vida y llevarla al frasco?": Sí moves the Card to that Area and puts it in the Jar; No puts it back where it was. Tapping it opens Mis logros on that Area. Hidden when zoomed out to the far look.
_Avoid_: Area archive, second jar, sub-jar

**Win**:
Something the user did that counts toward Mis logros: checking an Item (an Item Win) or finishing a Card (a Card Win). A Card has one Card Win exactly while it is finished (in the Jar it always has one, so a Card without Items gets it there). A half-done Card counts only its checked Items. A Win goes away with what it counts: unchecking or removing an Item, unfinishing or deleting a Card. The passing of time never removes one ([ADR 0005](docs/adr/0005-win-events-with-removals.md)).
_Avoid_: Point, score, achievement, streak

**Things done** (ES: **cosas hechas**):
The number of Wins (Item Wins plus Card Wins) in a period. The wins counter and the main number in Mis logros show the things done in the last 7 days: today plus the six previous calendar days.
_Avoid_: Score, total points, productivity

**Note written** (ES: **nota escrita**):
A newly created Card that the user kept (it was not empty when its editor closed). It is counted on its own, more quietly, and is not a Win. A Welcome Card is not one: MTF wrote it. Deleting the Card removes it.
_Avoid_: Post, entry

**Mis logros** (EN: **My wins**):
The view that shows the user's Wins: things done in the last 7 days, a bar per day, notes written, the total since you started, and the Cards in the Jar (which can be taken back out). It only counts; it never punishes quiet days. While Frasco por área is on it can be filtered to one Area ("Todas" shows them all): each Win then counts in the Area its Card belongs to now, not the one it was in when it happened, so the Areas always add up to "Todas". The wins counter always counts every Area.
_Avoid_: Stats, dashboard, streak, progress report

**Devolver** (EN: **Take out**):
Taking a Card out of the Jar from Mis logros. The Card goes back on the Desk inside its Area, on top of the others. A Purpose comes back with its whole Group, each Card to its own Area; while a Purpose is in the Jar, only it has Devolver.
_Avoid_: Restore, undo, unarchive

## Updates

**News** (ES: **Lo nuevo**, on screen **Lo nuevo en MTF** / **What's new in MTF**):
What a version of MTF brought, told in one or two plain sentences with no version numbers. A single one is "a piece of News". After an update a small notice shows the News that device has not seen, until the user activates **Entendido** (EN: **Got it**); Settings keeps the last three. A new device never sees the notice: it gets the Welcome Card. Some News needs an Account and is shown only while signed in. Not to be confused with **Traer lo nuevo al entrar** (Sync), where "lo nuevo" is the notes from another device.
_Avoid_: Changelog, release notes, item (that is a line of a Card), update notice

## Data

**Backup** (ES: **copia de seguridad**, **copia**):
A file (`mtf-backup-YYYY-MM-DD.json`) with all of the user's Areas, Cards (on the Desk and in the Jar) and Wins, made by Export and loaded by Import. It does not carry device settings such as the language or the theme, nor any Sync state. In the MVP it was how data moved between phone and PC; with an Account, Sync does that and the Backup stays as the user's own copy ([ADR 0006](docs/adr/0006-backup-file-format.md)). It is also the only way notes reach MTF at a new address, which the browser treats as a new app with empty storage ([ADR 0008](docs/adr/0008-own-address.md)).
_Avoid_: Sync, save file, archive

**Export** (ES: **Exportar copia**):
Making a Backup of everything on this device. On a phone it opens the share menu with the file; on a PC it downloads it.
_Avoid_: Save, sync, download (as the name of the action)

**Import** (ES: **Importar copia**):
Loading a Backup on this device. MTF checks the file first and, after the user confirms, **replaces** everything on the device with it; it never merges. A file that is not a valid Backup changes nothing. With a Session, the imported Desk also becomes the Account's on the next Sync, as if the user had chosen "Subir este": the Account's other devices follow, and the confirmation says so.
_Avoid_: Restore, sync, merge, open

## Accounts

**Account** (ES: **cuenta**):
Who a Desk belongs to across devices: an email, with a password, Google, or both. It has no name and no photo. It is always optional: MTF opens and works with no account and no connection. Signing out changes nothing on the Desk; signing in changes it only through the first sign-in rule of Sync. It is reached from Settings → Cuenta.
_Avoid_: User (in UI copy), profile, login (as a noun), member

**Session** (ES: **sesión**):
This device being signed in to an Account. It stays on the device, like the theme, and is not in a Backup. It never ends because of time spent offline, and it never blocks the Desk; only the server can end it. Signing out ends it and leaves every note on the device.
_Avoid_: Login, connection, token (in UI copy)

## Sync

**Sync** (ES: **sincronización**; the action: **Sincronizar ahora** / **Sync now**):
The Desk (Areas, Cards with their Items, and Wins) travelling between the devices of one Account, **per session**: fetched when MTF opens or comes back (from another app, or after 2.5 idle minutes), sent when it is hidden, closed or left idle, never during use and never by polling. **Traer lo nuevo al entrar** / **Get what's new on opening** (Settings → Cuenta, on by default) turns that fetch off on one device: it then only sends by itself, and Sincronizar ahora fetches. It runs only with a Session, in the background, and never blocks the Desk. Device settings stay on each device. The first time a device meets an Account, the **first sign-in rule** decides: an empty Account receives this Desk, a new device takes the Account's, and when both have notes MTF asks ("Usar el de la cuenta" / "Subir este"). When two devices changed the same thing, the newest change wins whole ([ADR 0012](docs/adr/0012-session-sync-of-opaque-records.md)).
_Avoid_: Backup, upload, save, live sync, merge (in UI copy)

**Previous desk** (ES: **escritorio anterior**):
The copy of this device's Desk that MTF keeps before the Account's Desk replaces it ("Usar el de la cuenta"). Settings → Cuenta offers **Recuperar el escritorio anterior** / **Recover the previous desk** for 30 days; recovering puts it back and makes it the Account's Desk. It stays on the device and is not in a Backup.
_Avoid_: Undo, restore point, old version

**Paper plane** (ES: **avión de papel**):
The sign that the Desk is travelling between devices, or that MTF is waiting for its server. It is drawn in ink and paper, never the accent, because travelling is not a Win. While waiting it loops along a soft arc over a dotted pencil trail, with calm messages instead of a progress bar; in the tools pill it is a small swaying icon.
_Avoid_: Spinner, loader, progress bar
