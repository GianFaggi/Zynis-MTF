---
area: roadmap
description: MVP changes 1–4 and the V2 backlog for Zynis MTF
---

# Roadmap

The MVP is split into four changes, each a ticket + OpenSpec change. After change 2, MTF is already usable as a free notepad; after change 3 it counts and celebrates what you finish.

## Phase 0 — Exploration ✅
- [x] Product direction: Desk + Areas + Jar ([ADR 0001](../docs/adr/0001-desk-instead-of-tabs.md))
- [x] Mockups: [design/mtf-mockup.html](../design/mtf-mockup.html) (rejected), [design/mtf-mockup-desk.html](../design/mtf-mockup-desk.html) (approved)
- [x] Stack ([KB/frontend/stack.md](frontend/stack.md)), storage ([ADR 0002](../docs/adr/0002-local-first-storage.md)), desk approach ([ADR 0003](../docs/adr/0003-dom-desk-with-use-gesture.md))
- [x] Project structure: CLAUDE.md, KBs, OpenSpec, commands, glossary
- [x] GitHub repo `GianFaggi/Zynis-MTF` (public, MIT) + first push; issues #1–#4 created

## Change 1 — Foundation ([#1](https://github.com/GianFaggi/Zynis-MTF/issues/1))
- [x] Vite + React + TypeScript project, ESLint
- [x] Tailwind v4 with the Paper tokens; Literata + Figtree via @fontsource; light + dark
- [x] Closed-API UI kit basics (`src/components/ui/`)
- [x] vite-plugin-pwa: manifest, icons, full offline precache
- [x] Storage layer (`src/lib/storage.ts`) + Zustand store skeleton + types
- [x] i18n ES · EN
- [x] Vitest + Testing Library + Playwright set up; GitHub Actions CI (workflow written; first green run after the PR is pushed)
- [x] First deploy to Vercel (now served at `https://mtf.zynis.com.ar`, [#28](https://github.com/GianFaggi/Zynis-MTF/issues/28))

## Change 2 — Desk ([#2](https://github.com/GianFaggi/Zynis-MTF/issues/2))
- [x] Desk with pan / zoom (@use-gesture/react), world coordinates, far zoom
- [x] Areas Trabajo / Vida / Recordar
- [x] Create, edit, delete Cards (title, text, checklist, pin); editor sheet with Place selector
- [x] Drag Cards (mouse + press-and-hold), Area decided on drop
- [x] Dock: jump to Area, See all, Tidy up; search
- [x] First-run hint (replaced by the Welcome Card in [#20](https://github.com/GianFaggi/Zynis-MTF/issues/20))
- [x] Manual check on a real Android phone and an iPhone (task 9.5)

## Change 3 — Wins ([#3](https://github.com/GianFaggi/Zynis-MTF/issues/3))
- [x] Win events (item, card, note), with removals that follow the Desk ([ADR 0005](../docs/adr/0005-win-events-with-removals.md))
- [x] Finished Cards; the Jar (accept / refuse, fill animation); "Llevar al frasco" in the editor; Dock "Frasco"
- [x] Mis logros: last 7 days, per-day bars, notes written, since you started, take out of the Jar
- [x] Wins counter in the floating UI; toasts and sparks
- [x] Manual check on a real Android phone and an iPhone (task 7.6)

## Change 4 — Backup ([#4](https://github.com/GianFaggi/Zynis-MTF/issues/4))
- [x] Export / Import backup file with validation and confirmation ([ADR 0006](../docs/adr/0006-backup-file-format.md)); Export shares on phones, downloads on PCs; Import always replaces
- [x] Persistent storage request; install guidance (Settings section per device + one-time nudge)
- [x] Manual check on a real Android phone and an iPhone (task 8.4)

## Small tickets
- [x] Theme choice in Settings: System · Light · Dark ([#5](https://github.com/GianFaggi/Zynis-MTF/issues/5), change 5); a device setting (`mtf_theme`), not in the Backup
- [x] Custom Areas ("Áreas propias", [#7](https://github.com/GianFaggi/Zynis-MTF/issues/7), change 7): create (first free slot, first unused color), rename (default ones too), recolor (12 colors), delete choosing where its Cards go (the last Area stays), all from the Area editor (label pencil or Settings → Áreas). Moved from the V2 backlog during change 2: it needs no server, and change 2 built every Desk behavior over the list of Areas. **Moving and resizing were brought in** at the user's request: drag the label to move an Area with its Cards, drag the corner handle to resize it, and Areas never overlap ([ADR 0007](../docs/adr/0007-areas-the-user-shapes.md))
- [x] Arrange the Areas ("Ordenar áreas", [#18](https://github.com/GianFaggi/Zynis-MTF/issues/18), change 18): Settings → Áreas → **Acomodar áreas** with Fila, Tabla and Estrella (a ring with the Jar in the middle; the Jar now sits in the middle of the Areas whenever that space is free), plus one saved **Mi disposición** to return to, kept on the device (`mtf_arrangement`, not in the Backup). Cards travel with their Area; it asks before losing an arrangement that cannot be chosen again. Named "Acomodar" because "Ordenar" is already Tidy up
- [x] A jar per Area ("Un frasco por Área", [#19](https://github.com/GianFaggi/Zynis-MTF/issues/19), change 19): the device option **Frasco por área** (Settings → Áreas, off by default, `mtf_area_jars`, not in the Backup) gives each Area a small Jar in its top-right corner, a view of the same Jar. Dropping a Card on its own Area's Jar follows the Jar's rules; on another Area's Jar it asks first, and Sí moves the Card there and into the Jar in one write. Area Jars hide in the far look. Mis logros gets an Area filter, counting each Win in its Card's current Area. No schema change
- [x] Welcome Card ("Tarjeta de bienvenida", [#20](https://github.com/GianFaggi/Zynis-MTF/issues/20), change 20): replaces the first-run hint. On a device's first launch (also one already in use) MTF places an ordinary Card in the first Area, on top, in the current language, whose three Items teach by doing: drag it, check an Item, check everything and drop it in the Jar. The first view frames it so its Items are readable. Its Items count as Wins; it is not a note written. Settings → **Ver introducción** places a new one. Once per device (`mtf_welcome_placed`, not in the Backup); no schema change
- [x] Own address ("Dominio propio", [#28](https://github.com/GianFaggi/Zynis-MTF/issues/28), change 28): MTF is served at `https://mtf.zynis.com.ar` (`CNAME mtf` at Don Web → the Vercel project), and `vercel.json` redirects every path of the old `zynis-mtf.vercel.app` there (308); previews are not redirected. Each device's notes moved with Export → Import **before** the redirect went live, since a new origin starts with empty storage. The address is chosen once ([ADR 0008](../docs/adr/0008-own-address.md))
- [x] Redirect the root ("Redirigir la raíz", [#31](https://github.com/GianFaggi/Zynis-MTF/issues/31), change 31): #28's after-merge check found the root `/` of `zynis-mtf.vercel.app` still answering 200, since Vercel does not match `/:path*` against it. A second rule in `vercel.json` (`"source": "/"`, same host condition) now redirects the root too, query string kept
- [x] Paper plane ("Avión de papel", [#35](https://github.com/GianFaggi/Zynis-MTF/issues/35), change 35): the sign for waiting on the V2 server, built front-end only before #36 and #37 need it. `PlaneWait` shows calm messages at 0 / 1.5 / 8 / 30 / 90 s (no progress bar; the plane takes off at 1.5 s, so an awake server never flickers, and rests at 90 s with a positive message); `SyncIndicator` is a swaying `Send` icon for the tools pill after 2 s. Ink and paper, never the accent; still with reduced motion. Approved in [design/mtf-mockup-avion.html](../design/mtf-mockup-avion.html); watch it in the app with `npm run dev` at `/?avion` (dev only). Nothing changes in production yet
- ~~Put Cards in the Jar at any zoom on a phone ([#10](https://github.com/GianFaggi/Zynis-MTF/issues/10)): a floating Jar drop target that appears while dragging; edge auto-pan and a larger default phone zoom to be evaluated.~~ **Dropped** (2026-10-12, #10 closed as not planned): the Card editor's **Llevar al frasco** button already puts a Card in the Jar at any zoom, with no drag and the same accept / refuse rules, so a floating drop target adds nothing the user needs. Found during change 3's phone check: on a phone you must zoom in to read lists, and the Jar is far from the Cards.

---

## V2

The MVP is finished. V2 runs a .NET backend on Render Free (API) + Neon Free (Postgres), built to move to a VM ([ADR 0009](../docs/adr/0009-v2-backend-hosting.md), [#34](https://github.com/GianFaggi/Zynis-MTF/issues/34)); [KB/backend/api.md](backend/api.md).

- [x] Accounts ([#36](https://github.com/GianFaggi/Zynis-MTF/issues/36), change `36-cuentas-login-email-google`): the .NET 10 API in `api/` (Controllers → Services → DAOs behind interfaces); register with email + password, verify by mail, resend with a 60-second wait, recover by mail, sign in with Google by hand-off ([ADR 0011](../docs/adr/0011-google-sign-in-handoff.md)), linking by email; rate limits; sessions with a 15-minute access token in memory and a rotating 180-day renewal token on the device that never expire offline ([ADR 0010](../docs/adr/0010-account-sessions.md)); Settings → Cuenta and the Account sheet in Spanish and English, waiting with the paper plane; a Content Security Policy; the `check-api` CI job. An account is optional and the Desk never waits for it
- [x] Phone ↔ PC sync and offline queue ([#37](https://github.com/GianFaggi/Zynis-MTF/issues/37), change `37-sync-por-sesion`): the Desk (Areas, Cards with their Items, Wins) travels **per session** ([ADR 0012](../docs/adr/0012-session-sync-of-opaque-records.md)): fetched on arrival (launch, visible again, after idle), sent on leaving (hidden, closing with `keepalive`, 2.5 idle minutes) and when the connection returns, never by polling; the only repeat is a `/health` wake every 10 minutes while changes wait. The server keeps opaque records (`records`, newest change wins, pull by cursor, deletions kept 30 days then an expired cursor); the client keeps an outbox diffed from `appStore` in `mtf_sync`, merges record by record, normalizes Wins the same way on every device, holds changes during a drag or for the open Card, and runs the first sign-in rule (upload / take / ask, with Recuperar el escritorio anterior for 30 days). Sincronizar ahora and the status in Settings → Cuenta; the paper plane after 2 s and "Tu escritorio está al día" only when something arrived. No `MtfData`, `SCHEMA_VERSION` or Backup change; an Import while signed in becomes the Account's Desk. ADR 0009's nightly database backup was dropped: the devices refill the Account. Checked on production on the PC and Android (2026-11-20); the installed iPhone and a second PC browser are not checked yet
- [x] Handwriting in a Card ([#47](https://github.com/GianFaggi/Zynis-MTF/issues/47), change `47-lapiz-tactil`): an optional handwriting box in the Card editor, written with an Apple Pencil, a graphics tablet pen, the mouse or a finger, kept as strokes with their pressure and never turned into text ([ADR 0013](../docs/adr/0013-handwriting-as-optional-ink.md)). Offered by the device setting "Escritura a mano" (off by default, `mtf_handwriting`); handwriting a Card already has always shows. The finger draws until the box sees a pen (palm rejection); undo, a whole-stroke eraser (also a tablet pen's eraser end) and "Borrar todo"; the box grows as you write, up to a 12 000-point limit per Card. On the Desk the Card shows it scaled down under its text, and a Card with only handwriting shows it zoomed out, is not empty, counts as a note and can go to the Jar. Stored as an optional `Card.ink` in box coordinates: no `SCHEMA_VERSION` bump, and Backup and sync carry it with no new code path. Rendered as SVG with `perfect-freehand`; the Desk's gestures did not change (the pen still acts like the mouse there). Covered by unit and Playwright tests (the pen simulated through CDP). Checked on production (2026-11-24) with a graphics tablet on Windows + Chrome (arrives as a pen: pressure and the eraser end work), a phone with a finger (Desk gestures unchanged), and sync and Export/Import between two devices. Not checked on a real iPad with an Apple Pencil (pressure in Safari, palm rejection, Scribble) nor with a tablet on macOS
- [x] Pens with color and width in handwriting ([#51](https://github.com/GianFaggi/Zynis-MTF/issues/51), change `51-lapices-color-grosor`): the handwriting box gets four pens, Tinta (first, the default, follows the theme; only its width can change) and Lápiz 2–4 (any color, picked with the browser's own `<input type="color">`, no new dependency), each Fino / Medio / Grueso (sizes 4 / 7 / 12) or any step between 2 and 20 on a slider (a follow-up PR on `feat/51-grosor-tramos`, after the first one merged). One tap chooses a pen (and leaves eraser mode); a tap on the chosen pen opens its editor, which applies changes live and closes on Listo, Esc, a press outside it or a stroke. The pens are a device setting (`mtf_pens`), not in the Backup or sync. Each stroke keeps the color and width it was drawn with in an optional `ink.styles` list parallel to `strokes`, left out when all are Tinta Medio, so older handwriting and older Backups are unchanged; a list whose length no longer matches (left by a version without pens) reads as all Tinta, so a color never lands on the wrong stroke ([ADR 0014](../docs/adr/0014-stroke-styles-parallel-list.md), amends 0013). No `SCHEMA_VERSION` bump; Backup and sync carry the styles with the Card, and the Backup check validates them. A chosen color is the same in both themes. Ctrl+Z / ⌘Z does "Deshacer" in the box, except while typing in a text field (PR #54). Covered by unit and Playwright tests (color input, width slider, CDP pen, touch, Ctrl+Z, Backup into a fresh context), and checked on a phone, a graphics tablet and two signed-in devices
- [x] Coming back always fetches, and the user can turn it off ([#57](https://github.com/GianFaggi/Zynis-MTF/issues/57), change `57-actualizar-al-volver`): a PC left open and visible with nothing pending fetches on the first input after 2.5 idle minutes, a mouse move or the window getting the focus back included; before, idleness was noticed only while something waited to be sent. It is told by comparing the clock with the last input, so nothing runs meanwhile, and the `/health` wake stops once the user is idle. The device setting "Traer lo nuevo al entrar" (Settings → Cuenta, on by default, `mtf_fetch_on_arrival`) turned off makes arrivals only send, and Sincronizar ahora fetches ([ADR 0012](../docs/adr/0012-session-sync-of-opaque-records.md))
- [x] Joining Cards that serve one purpose ([#56](https://github.com/GianFaggi/Zynis-MTF/issues/56), change `56-unir-notas-fin`): a clip button in the Dock, choose Cards in any Area, and name what they go together for or pick one of them. Each joined Card shows a clip with the Purpose's name; tapping it highlights the group, with a bar that flies to each Card. The Jar takes the whole group and Devolver brings it back. One color per group. Two optional fields on `Card`, resolved when read ([ADR 0015](../docs/adr/0015-joins-as-optional-links.md)); no schema bump, no API change ([desk.md](frontend/desk.md#joined-cards-56))
- [x] A short "Lo nuevo en MTF" after an update ([#58](https://github.com/GianFaggi/Zynis-MTF/issues/58), change `58-lo-nuevo`): a small notice at the top with what the version brought, in plain words, once per device; skipped versions together; never on a new device. The first one tells #56 to everyone and #57 to whoever is signed in. Settings keeps the last three. A numbered list in the code and one device key, `mtf_news_seen`; no request, no schema bump ([pwa.md](frontend/pwa.md#lo-nuevo-58)). Every proposal now defines its line or says it has none

Portability rules, worded and explained in ADR 0009, each checked by a test or in CI since #36 (rule 8, the nightly database backup, was dropped by #37: the devices refill the Account, [ADR 0012](../docs/adr/0012-session-sync-of-opaque-records.md)):
- [x] `Dockerfile` listening on `${PORT}`
- [x] Connection string only from `ConnectionStrings__DefaultConnection`
- [x] Migrations at start-up
- [x] `/health` never touches the database
- [x] Standard Postgres 17, no Neon-only features
- [x] Own address `api.mtf.zynis.com.ar`, low TTL
- [x] A Neon project of its own, never shared with Zynis Cal

## V2 Backlog

- Deleting an account
- Changing the email of an account
- Changing the password while signed in (recovery by mail covers a forgotten one)
- Before opening MTF to other people: the hand-off phishing guard of ADR 0011. The per-IP limits read `CF-Connecting-IP` on Render since #36 (10.7), because `X-Forwarded-For` never gave the real client there ([KB/backend/api.md](backend/api.md#rate-limits))
- A list of a user's devices or sessions, two-factor sign-in, other sign-in providers
- Sharing a Card or an Area with someone
- Reminders on a Card
- Export wins to a Sheet / CSV
- Motion library for spring physics, if CSS animations fall short
