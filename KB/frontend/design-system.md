---
area: design-system
description: Paper design tokens, fonts, Area colors and component rules for Zynis MTF
---

# Design system — Paper

The look is a calm paper desk: warm paper ground, soft serif titles, one quiet color per Area, and an accent color **reserved for wins** (checked Items, finished Cards, the Jar, Mis logros). Reference: [design/mtf-mockup-desk.html](../../design/mtf-mockup-desk.html).

It is deliberately different from Zynis Pulse's neon look: Pulse should feel energetic, MTF should feel calm.

## Tokens

Live in the `@theme static` block of `src/index.css` (Tailwind v4). TypeScript never holds a hex value; components use Tailwind utilities (`bg-paper`, `text-pencil`, `shadow-paper`) or `var(--color-*)`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-paper` | `#F5F1EA` | `#1C1A18` | Desk ground |
| `--color-sheet` | `#FCFAF6` | `#272421` | Cards, sheets |
| `--color-ink` | `#2A2724` | `#ECE6DE` | Main text, primary button, FAB, focus ring |
| `--color-ink-2` | `#4A4540` | `#CFC7BD` | Card body text, icon buttons |
| `--color-pencil` | `#766E66` | `#A39A90` | Secondary text, counts |
| `--color-rule` | `#E3DCD1` | `#3A3530` | Hairlines, borders |
| `--color-accent` | `#B85A3A` | `#E07B57` | Wins only: checks, chip, jar lid, chart today |
| `--color-accent-ink` | `#9C4527` | `#EE9677` | Accent used as text |
| `--color-on-accent` | `#FFFFFF` | `#1C1A18` | Text/icon on an accent fill |
| `--color-accent-soft` | `color-mix(in oklab, accent 14%, paper)` | (follows) | Soft accent fill: wins counter, finished-Card chip |
| `--color-bar` | `color-mix(in oklab, accent 30%, rule)` | (follows) | Past days in the Mis logros chart |
| `--color-glass` | `rgb(255 255 255 / .45)` | `rgb(255 255 255 / .05)` | The Jar's glass and neck |
| `--color-sage` | `#5F9460` | `#8FC289` | Area color; Trabajo by default |
| `--color-sand` | `#C29236` | `#E2B55A` | Area color; Vida by default |
| `--color-sky` | `#4C84C2` | `#7DB0E6` | Area color; Recordar by default |
| `--color-plum`, `--color-rose` | `#8F5CAB`, `#C45A82` | `#BB88D6`, `#EC88A8` | Area colors |
| `--color-teal`, `--color-olive`, `--color-slate` | `#2F8F86`, `#858C32`, `#5D7193` | `#5CC3B7`, `#BFC866`, `#92A8CC` | Area colors (added in #7) |
| `--color-indigo`, `--color-turquoise`, `--color-pine`, `--color-berry` | `#5B62C7`, `#2595B3`, `#34875A`, `#AD4688` | `#979CF2`, `#5BC6E2`, `#6CC690`, `#E477BD` | Area colors (added in #7) |
| `--color-float` | `rgb(252 250 246 / .86)` | `rgb(39 36 33 / .86)` | Floating pills (with backdrop blur) |
| `--color-scrim` | `rgb(40 30 20 / .32)` | `rgb(0 0 0 / .5)` | Behind sheets |
| `--color-hover` | `rgb(70 50 30 / .07)` | `rgb(255 255 255 / .07)` | Hover, quiet fills, segmented track |
| `--color-danger` | `#B3261E` | `#F2948C` | Destructive actions |
| `--shadow-paper` | warm 2-layer | dark 2-layer | Cards, floating pills (`shadow-paper`) |
| `--shadow-lift` | warm, deep | dark, deep | A lifted (dragged) Card |
| `--animate-rise` | `rise .22s ease` | — | Sheets and toasts entering |
| `--animate-drop` | `drop .6s` (from `translateY(-190px)`) | — | A paper piece falling into the Jar |
| `--animate-bump` | `bump .5s ease` (scale 1.14 at 30%) | — | The wins counter on each new Win |
| `--animate-spark` | `spark .75s … forwards` (to `translate(var(--dx), var(--dy)) scale(.4)`, opacity 0) | — | One spark of a celebration (`src/wins/sparks.ts`) |
| `--animate-pop` | `pop .6s` (scale 1.06 at 35%, a fading accent glow) | — | A Card just finished by checking its last Item (`data-celebrate`); uses `scale`, not `transform`, so it never fights the tilt or a drag |
| `--animate-stamp` | `stamp .45s`, 0.12 s delay (from `scale(2.2)`, faded, `rotate(-30deg)`) | — | The finished Card's seal landing on its corner |
| `--animate-fly` | `fly 3.2s linear infinite` (11 `translate` + `rotate` stops in scene units, 0–88 %, then off-screen) | — | The paper plane looping along its arc while MTF waits for the server (`src/sync/PaperPlane.tsx`, #35) |
| `--animate-trail` | `trail 3.2s linear infinite` (`clip-path: inset(0 R% 0 0)` at the same stops, fading out 88–96 %) | — | The plane's dotted pencil trail drawing itself behind it |
| `--animate-sway` | `sway 1.6s ease-in-out infinite alternate` (±1 px, ±8°) | — | The sync indicator's `Send` icon in the tools pill |

**Area colors.** There are 12, listed in swatch order by `AREA_COLORS` in `src/desk/areas.ts` (sage, sand, sky, plum, rose, teal, olive, slate, indigo, turquoise, pine, berry); `AreaColor` in `src/types` is the same union. The user picks one per Area in the Area editor, and two Areas may share one. None of them is the accent, which stays reserved for wins: there is no orange, and rose and berry lean pink and magenta, away from the terracotta. During #7, after seeing the Desk, the user asked for **more colors and stronger ones**: the palette went from 8 to 12 (indigo, turquoise, pine and berry fill the empty parts of the hue wheel) and every Area color, the original five included, got more saturated in both themes, together with stronger `--card-tint` and `--area-tint`. Checked on a Desk with 12 Areas in light and dark (tint, label, Card, Jar piece, swatch). Hex values live only in `src/index.css`, never in TypeScript.

`--color-accent-soft` and `--color-bar` are built with `var()` from other tokens, so the dark block needs no lines for them: they follow the dark `accent`, `paper` and `rule` on their own. Lightning CSS adds a static light fallback before each one for browsers without `color-mix`.

An animation restarts when its element remounts: the wins counter keys its number by `deskStore.winsBump`, so each bump is a new element and the keyframe plays again, with no timers. The global reduced-motion rule (`animation: none`, `transition: none`) covers every keyframe above; JS-timed effects (sparks, the Jar drop waits) check `prefersReducedMotion()` from `src/desk/dom.ts`.

### How the theme switches

The user picks **Sistema · Claro · Oscuro** in Settings (change 5); System is the default. The choice is the device setting `mtf_theme` ([storage.md](storage.md#keys)), held in `appStore.theme`.

- Tokens are declared once in `@theme static`. One block in `@layer base`, `:root { @variant dark { … } }`, redefines the **same** `--color-*` / `--shadow-*` variables and the strength variables, and sets `color-scheme: dark`. Utilities read `var(--color-*)`, so the whole UI switches with **no `dark:` variants** anywhere.
- **The `dark` custom variant.** `src/index.css` redefines Tailwind's `dark` variant with two branches:
  - `:root:where([data-theme='dark'])` — the user chose Dark;
  - `@media (prefers-color-scheme: dark)` + `:root:where(:not([data-theme='light']))` — the device prefers dark and the user did not choose Light.

  Tailwind emits the block's lines under both branches, so the dark values are written **once** in the source and cannot drift between two copies. `:where()` adds no specificity, so the dark rules win over the light `:root` by order. Redefining the built-in name (not a new one) means even a stray `dark:` utility would follow the user's choice; the rule against `dark:` utilities stays.
- **`data-theme` only for a manual choice.** Under System `<html>` has no attribute: the media query alone decides, before any script runs, and switches live with the device. So a phone in dark mode never gets a light first paint. Light and Dark set `data-theme="light"` / `"dark"`.
- **`applyTheme(theme)`** in `src/lib/theme.ts` holds the only DOM writes. `main.tsx` calls it before React renders (a stored Light or Dark is in place before the first commit), and an `App` effect calls it on every change. A deferred module can still let the browser paint one frame of the system palette first; if that shows on a phone, the fix is an inline head script (a storage-layer exception), not done yet.
- **Status bar.** `index.html` has two `theme-color` metas (light `#F5F1EA`, dark `#1C1A18`), each with a `media` query, so under System the status bar follows the device on its own. `applyTheme` saves each meta's original `content` in `data-system-content` the first time; under Light or Dark it sets **both** metas to the computed `--color-paper` (so whichever `media` matches shows the chosen paper); under System it puts the originals back. No hex value lives in TypeScript. An empty computed value (jsdom, no CSS) leaves the metas alone.
- The install splash and the manifest's `theme_color` / `background_color` stay light paper: browsers read them at install time only ([pwa.md](pwa.md#manifest)).
- **Not `@theme inline`**: `inline` writes the literal hex into each utility, so the dark override would have nothing to override.
- **`static`**: Tailwind normally emits only the variables it finds used in source. Area colors are picked at runtime from data (`var(--color-${area.color})`), which the scanner cannot see, so every token is always emitted.
- **`--color-*: initial`** removes Tailwind's default palette: `bg-red-500` does not exist, only Paper colors do.
- *Rejected*: copying the dark block under a `[data-theme='dark']` selector (two lists of ~30 values kept equal by hand); CSS `light-dark()` per token (colors only, so the shadows and strength percentages would still need a block, and it needs Safari 17.5).

### Area paint

Components set the Area color as the custom property `--b` (`var(--color-sage)`, built from data) and paint with four `@utility` rules in `src/index.css`. They are named utilities because the gradients, the SVG and the halo read too poorly as arbitrary values.

| Utility | What | Strength variable (light / dark) |
|---|---|---|
| `card-tint` | Card and editor fill: `color-mix(in oklab, var(--b) var(--card-tint), var(--color-sheet))` | `--card-tint` 10% / 14% (8% / 11% before #7) |
| `area-tint` | Area region: soft, slightly irregular radial gradient of `--b`, no border | `--area-tint` 17% / 14% (13% / 10% before #7); `--tint-boost` 1.7 while lifted |
| `paper-grain` | Faint SVG noise, 220 px tiles. Painted once on its own layer, one tile larger than the screen; the Desk moves it with a `transform` by the pan modulo 220 px, so panning never repaints it. It does not scale with the zoom: resizing the SVG noise every frame was ~85% of the paint work while moving (measured in change 2) | `--paper-grain-opacity` 0.05 / 0.07 |
| `card-shadow` | Every Card's `box-shadow`, in layers that never replace each other: `--card-ring` (the ink ring of a search hit, a highlighted group or a chosen Card), `--card-sheets` (a Purpose) and `--card-drop` (`--shadow-paper`, or `--shadow-lift` while lifted) (#56) | — |
| `card-stack` | A Purpose (#56): a 2 px border in its group's clip color (`--clip`; 5 px in the far look) and two more sheets showing 5 and 10 px down and right, edged with 60% of it. A finished Purpose keeps this border over `card-won`'s; the fill, title, seal and chip still wear the accent | — |
| `card-won` | A finished Card (`data-finished:card-won`): the Area tint warmed with 10% accent, a 1.5 px border at 70% accent, and a 4 px halo at 12% accent drawn as `::after` (inset −5.5 px, radius 18 px), so it never fights the Card's own shadows (lifted, search hit) or the ink focus ring | — |

The strength variables live on `:root` in `@layer base` (they are not theme colors, so not in `@theme`) and the dark block redefines them.

Other Desk paint, as arbitrary values in the components: Card border `color-mix(in oklab, var(--b) 18%, transparent)`; Area label `color-mix(in oklab, var(--b) 75%, var(--color-ink))`. A dragged Card previews its new Area through `--b-preview` (the Card's `--b` is `var(--b-preview, var(--color-…))`), so the drag code never touches a style React owns.

**Search** outlines matching Cards with a 3 px **ink** ring and dims the rest to 18%. The mockup used the accent there; the app does not, because the accent is reserved for wins.

**Joining is ink, never the accent** (#56): choosing or joining a Card is not a Win. Approved in [design/mtf-mockup-clip.html](../../design/mtf-mockup-clip.html).

- **The clip button** is first in the Dock, before a divider: 38 px round, `Paperclip`; pressed, an `ink` fill with a `paper` icon.
- **A chosen Card** has a 4 px ink ring and a 34 px ink check on its top-left corner (60 px in the far look); the seal keeps the top-right one.
- **The highlighted group** has the search look: a 3 px ink ring, the rest at 18%.
- **The clip** is a 28 px pill at the foot of the Card (24% of the Area color over `sheet`) with a `Paperclip` in a solid 20 px circle, then the Purpose's name or the count. The far look keeps the circle (46 px) and the count.
- **One color per group**, only in that circle and on the Purpose's outline (`card-stack`): `nextClipColor` takes the Area color fewest groups use, preferring one no Area has, in an order of its own (`CLIP_COLORS` in `src/desk/joins.ts`: plum, teal, rose, olive…) so the first groups look clearly different. The Card keeps its Area's color.
- **The joining bar and the group bar** are `FloatingBar`s: `sheet` fill, `rule` border, 84 px above the bottom. The toast goes from 92 to 152 px while one shows.

### Lo nuevo (#58)

- **The notice** (`src/news/NewsNotice.tsx`) is a sheet of paper under the wordmark: `sheet` fill, `rule` border, `shadow-paper`, `z-10`, 64 px from the top and 14 px from the left, at most 360 px wide. At the top because the place above the Dock already belongs to the nudge, the bars and the toast.
- **Title and "Entendido" share the first row**, so the button never scrolls away. The whole notice is at most 45% of the height and always leaves 224 px free (the top 64 px, plus the Dock and the toast); the list scrolls inside, fading in its last 12 px.
- **On a screen up to 480 px tall** (a phone held sideways) it is up to 560 px wide, so the messages take fewer lines.
- It is not modal, takes no focus, is not a live region (`role="status"` is the toast's) and ignores `Esc`. It hides while the search field is open, which uses the same place on a phone.

**Where the accent is allowed** (change 3) — only on things the user did:

| Place | How |
|---|---|
| A checked Item's box | `accent` fill, `on-accent` check |
| A finished Card | `card-won` (warm fill, accent border and halo); its title, near and far, in `accent-ink`; the "Llevala al frasco" chip filled (`accent` fill, `on-accent` text, `JarIcon`) in place of `n/m`; a 34 px `accent` seal with a check, tilted −12°, on its top-right corner (also when zoomed out). Nothing on it fades: the mockup's 62% fade read as "switched off" on a real phone (change 3, decision 12) |
| The Jar | lid `color-mix(in oklab, accent 70%, ink)`; the label number in `accent-ink`; `data-over` outline in `accent` while a Card is over it |
| The wins counter | `accent-soft` pill, `accent-ink` star and number |
| Mis logros | the big number in `accent-ink`; today's bar in `accent` (past bars `bar`); today's weekday initial in `accent-ink` |

Everything else stays ink, pencil and paper: the Dock (its "Frasco" button included), the editor's "Llevar al frasco" button, toasts and the rest of Mis logros.

**The paper plane is the sign of sync: ink and paper, never the accent** (#35). Travelling between devices is not a Win. The plane (`PaperPlane`) has an `ink` outline, a `sheet` wing and a `paper` keel, and its dotted trail is `pencil`. The sync indicator's `Send` icon is `ink-2`. It lives in a 320 × 72 scene (`viewBox`) whose edges fade with a `mask-image`, so the plane leaves on the right and comes back in from the left. At rest (reduced motion, or a wait that gave up at 90 s) it sits mid-arc on the whole trail. Approved in [design/mtf-mockup-avion.html](../../design/mtf-mockup-avion.html).

**Handwriting's own UI is ink, never the accent** (#47, #51). Strokes are SVG paths. A stroke drawn with **Tinta** has no `fill` and inherits `currentColor`; both the box and the Card set `text-ink`, so it is `--color-ink` and switches with the theme with no stored color ([ADR 0013](../../docs/adr/0013-handwriting-as-optional-ink.md)). A stroke drawn with another **pen** has its own `fill`, a hex the user picked, and it is the same in both themes: MTF never adjusts it ([ADR 0014](../../docs/adr/0014-stroke-styles-parallel-list.md)). The user's colors are content, like the words they write, so the accent rule does not apply to them: a pen may even be terracotta. MTF's own handwriting UI (tray, ring, badge, editor, tools) still never uses the accent. There is no highlighter.

- **The box** (`InkBox`) sits in the editor between the text and the Items: full width, `rounded-xl`, a `sheet` fill at 60% over the Card tint, and a 1 px `rule` ring (a ring, not a border, so the box on screen is exactly the drawing area). Its aspect ratio is the handwriting's (`1000 / height`), so it grows taller as the user writes near its bottom. Crosshair cursor; cell cursor in eraser mode. `touch-none`, `select-none` and no iOS callout.
- **The pen tray** (`PenTray`, #51) comes first in the tool row: four round 40 px buttons (`sheet` fill, 1 px inset `rule` ring) in a `hover`-filled pill. Each shows a dot in the pen's color (Tinta's is `bg-current`, so ink in either theme), 8 px + 1.3 × its width (13 / 17 / 24 px for Fino / Medio / Grueso). The chosen pen gets a 2 px ink ring, a 2 px `sheet` gap and a 2 px ink outer ring, plus an 18 px ink badge with a paper `Pencil` icon on its bottom-right corner: the hint that a second tap edits it. While the eraser is on, no pen shows as chosen. Each button has `aria-pressed` and a name with the pen and its width ("Lápiz 2, Fino"). Approved as variant A of [design/mtf-mockup-lapices.html](../../design/mtf-mockup-lapices.html). The default colors of Lápiz 2–4 (`DEFAULT_PENS` in `src/ink/constants.ts`: `#3a78c2`, `#d0443a`, `#2f9a5e`, mid-lightness so they read on both papers) are the only hex values in TypeScript: they are the starting value of user content, not theme paint.
- **The pen editor** (`PenEditor`, #51) is a small panel anchored 10 px above the tool row, over the bottom of the box: `sheet` fill, `shadow-lift`, `rounded-2xl`, up to 320 px wide, `role="dialog"` named "Editar Lápiz 2". It holds the browser's own `<input type="color">` labelled "Color" (52 × 40 px, its swatch rounded with a `rule` border; left out for Tinta), "Grosor" as the kit `Segmented` (Fino / Medio / Grueso) with the current size on the right of its caption, a native `<input type="range">` "Grosor exacto" under it (2–20 in steps of 1, `INK_SIZE_SLIDER`; a step between presets leaves no preset pressed and names the pen button by its number, "Lápiz 2, Grosor 9"), and "Listo" as a `primary` `Button`. The slider is tinted ink with the `slider-ink` utility in `src/index.css`: `accent-color` is only the CSS property's name, and browsers default it to their blue. Changes apply live. It closes on Listo, Esc, a press outside it or a stroke.
- **Its tool row** is the pen tray and three kit `Button`s under the box: Deshacer (`Undo2`, quiet, disabled with nothing to undo), Borrador (`Eraser`, a quiet toggle: `pressed` turns it ink-filled, never accent) and Borrar todo (`Trash2`, `danger`, with the editor's second-tap pattern). "Esta escritura está completa" shows below the box in 13 px `pencil` (`role="status"`), not as an error.
- **"A mano"** sits beside "Añadir elemento" with the same quiet look: 15 px `pencil` text and the 19 px dashed box, here with a `PenLine` icon.
- **On the Card** (`InkView`) handwriting keeps each stroke's color and width, scaled to the Card's width under its text, cut at 180 px with a 36 px fade (`mask-image` with absolute stops, so shorter handwriting is never faded). In the far look a Card with only handwriting shows it filling the Card instead of an empty title.

## Typography

- **Literata** (serif) — Card titles, Area labels (italic), wordmark `MTF` (26 px semibold italic; the capitals read heavier than the old lowercase `mtf` at 28 px), big numbers in Mis logros
- **Figtree** (sans) — everything else, including the wordmark's **By Zynis** (12.5 px medium, `pencil`, upright) on the same baseline as `MTF`. It sits inside the `<h1>`, so the heading is named "MTF By Zynis", and it is the brand: a literal, never translated (#27). On screens wider than 520 px a `·` (`aria-hidden`) and the translated tagline follow, in `pencil`. No accent: the wordmark is not a Win. Up to 340 px wide "By Zynis" is `sr-only`, because it touched the tools pill (#56); the heading keeps its name
- Both bundled via `@fontsource` (offline). Tabular numbers wherever digits line up.
- Packages: `@fontsource-variable/literata` (normal + `wght-italic.css`) and `@fontsource-variable/figtree` (normal), imported in `src/main.tsx`. Variable fonts: one file per style covers every weight.
- Family names: `"Literata Variable"` and `"Figtree Variable"`.
  - `--font-display: 'Literata Variable', Georgia, 'Times New Roman', serif` → `font-display`
  - `--font-ui: 'Figtree Variable', system-ui, -apple-system, 'Segoe UI', sans-serif` → `font-ui` (also the `body` default)
- Only the `latin` and `latin-ext` files are precached for offline ([pwa.md](pwa.md)); other subsets fall back to Georgia / system-ui offline.

## UI components (`src/components/ui/`)

Closed API: typed props, no `className`, no accent color.

| Component | Props | Notes |
|---|---|---|
| `Button` | `children`, `onClick?`, `variant?: 'primary' \| 'quiet' \| 'danger'` (default `quiet`), `type?`, `disabled?`, `pressed?` | `primary` = ink fill, `quiet` = `hover` fill (ink fill when `pressed`), `danger` = danger text, no fill. `pressed` → `aria-pressed`, for toggles such as the editor's Pin. `danger` and `pressed` were added in change 2; a pressed toggle uses ink, never the accent |
| `Callout` | `message`, `actions: { label, onClick }[]` | The ink note above the Dock (bottom 84 px + safe area): ink fill, paper text, small buttons with a 16% paper fill. `role="note"`. Used by the install nudge only since #20 removed the first-run hint (it was moved out of `FirstRunHint` in change 4 so both could share it) |
| `ChoiceRow` | `label`, `detail?`, `chosen`, `onClick` | One option of a short list as a full-width toggle (`aria-pressed`), at least 44 px tall; chosen = a 2 px ink outline. Used by the joining question (#56) |
| `FloatingBar` | `label`, `children` | A small bar of controls above the Dock (bottom 84 px + safe area), at most as wide as the screen; `role="group"`. Used by joining and the highlighted group (#56) |
| `IconButton` | `label` (required), `icon: LucideIcon`, `onClick?`, `pressed?` | 38px round; `label` → `aria-label`; `pressed` → `aria-pressed` |
| `Segmented<T>` | `label`, `options: { value, label, dot? }[]`, `value`, `onChange` | `role="group"`; active option has `aria-pressed="true"`. `dot` (an `AreaColor`) draws a 7 px color dot before the label, as in the Dock (the Mis logros Area filter, #19). As wide as its options, wrapping onto more lines when they do not fit (12 Areas on a phone) |
| `Sheet` | `open`, `onClose`, `title`, `closeLabel`, `children`, `tint?: AreaColor`, `actions?: ReactNode`, `hideTitle?: boolean`, `wide?: boolean` | `div role="dialog" aria-modal` over a scrim (not `<dialog>`: jsdom lacks `showModal()`); bottom sheet on phones, centered from 720px; closes on Esc, close button and scrim press; focus moves in on open and back to the trigger on close. `tint` fills the panel with `card-tint` in that Area color; `actions` render in the header before the close button; `hideTitle` keeps the `h2` for screen readers only (`sr-only`), so the dialog is still named. Change 2 added `tint`, `actions` and `hideTitle` for the Card editor; change 3 added `wide` (panel `min(880px, 100%)`) for Mis logros |
| `Toast` | `message: { id, title, detail? } \| null`, `raised?` | Fixed pill above the Dock (bottom 92 px + safe area; 152 px when `raised`, over a `FloatingBar`), ink fill and paper text, title in Literata 16 px, detail 13 px; enters with `animate-rise`, keyed by `id`. A `role="status" aria-live="polite"` region that is **always mounted** (empty when `null`) so screen readers announce each message; `pointer-events: none`. Added in change 3; `App` renders it from `deskStore.toast` |

UI components receive their texts as props (e.g. `closeLabel`); they do not read the i18n store.

Feature pieces that use the accent live outside the kit, which never does: `ItemCheck` in `src/desk/` (an Item's 19 px box with a widened touch target; checked = accent fill), shared by `DeskCard` and `CardEditor`; and the Win components in `src/wins/` (`Jar`, `WinsCounter`, `WinsChart`, `MisLogros`, `JarIcon`).

## Rules

- **Color is information.** Area colors identify Areas; the accent means "you did something". Never use the accent for decoration or navigation — not even the focus ring (the mockup used accent there; the app uses ink).
- **Handwriting's own UI is ink, never the accent.** Tinta follows the theme; other pens keep the color the user picked, which is content and not the accent rule's concern. The tray, editor and tools are ink and paper ([Handwriting](#tokens)).
- **The paper plane is the sign of sync: ink and paper, never the accent.** Waiting for the server shows the plane and calm messages, never a spinner, a progress bar or a countdown ([Where the accent is allowed](#tokens)).
- **Third-party marks keep their own colors, and only there.** The one today is Google's "G" (`GoogleMark` in `src/account/`, #36) on the quiet "Continuar con Google" button: 18 px, decorative (`aria-hidden`), in Google's four colors as its sign-in branding asks, inline in the SVG (they are not MTF tokens, so they do not go in `src/index.css`). The button around it stays MTF's own `Button`, never Google's white or blue one, and it uses no logo upload on the consent screen (that would require Google's verification).
- **No chrome bars.** Controls float on the paper (pill groups, dock, FAB); there is no header bar and no tab bar.
- **Positive copy only.** Celebrate, never scold ("Los días tranquilos también cuentan").
- Light and dark themes both designed; dark is warm charcoal, not pure black. The user can follow the system or pick one in Settings.
- Closed-API UI components in `src/components/ui/`: typed props and `children`, no free `className`, so screens can't override styles one by one (the same approach Zynis Pulse uses for its design system). Defined in change 1.
