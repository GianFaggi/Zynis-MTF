---
area: testing
description: Frontend test stack, what goes in Vitest vs Playwright, conventions, and both CI jobs (front end and backend) with the merge gate for Zynis MTF
---

# Testing

Set up in change 1. Conventions follow Zynis Pulse, plus Playwright for gestures.

## Two layers

| | Vitest + Testing Library (jsdom) | Playwright (real browser) |
|---|---|---|
| What | rules, storage, store actions, components | real flows with gestures |
| Examples | finishing a Card when the last Item is checked; Jar refuses a Card with pending Items; win counts for the last 7 days; Backup round trip and every refusal; install mode per device; ES/EN strings | drag a Card to another Area; press-and-hold drag on a phone viewport; pinch/wheel zoom and far-zoom titles; drop a finished Card in the Jar; export → import a real file, also offline |
| How many | many, fast | few, slower |
| Command | `npm test` | `npm run test:e2e` |

jsdom has no layout and no real pointer gestures: never try to test dragging or zooming there. Test the pure functions behind them instead (screen ↔ world conversion, nearest Area, Jar hit test, tidy layout).

## Who runs the tests

Every change writes or updates its tests, and **CI verifies them** on the PR (`check`, and `check-api` when `api/` changes); both are required to merge ([Merge gate](#merge-gate)). Claude does not run the suites locally unless the user asks (decided 2026-12-23). Locally it runs only lint and both builds (web and API), which also check the types of the test files, and fixes or reports any warning (CLAUDE.md, Rules).

What follows from it:
- A test is "written, not run" until the PR's CI is green; nobody reports it as passing before that.
- The OpenSpec change is archived before the PR, so before CI has run. If CI fails, the fix goes on the same branch, and the archived specs only change if the behavior does.
- The local commands below still work, for whoever wants to run them.

## Conventions

- **Co-located tests**: `foo.ts` → `foo.test.ts`, `Foo.tsx` → `Foo.test.tsx`
- **Global setup** in `src/test/setup.ts`: jest-dom matchers; unmount and clear `localStorage` after every test
- **Explicit imports** (`import { describe, it, expect } from 'vitest'`), no globals
- **Storage tests** hit the real `src/lib/storage.ts` against jsdom's `localStorage`, no mocking
- **Dates** (in use since change 3): pin today with `vi.useFakeTimers({ toFake: ['Date'] })` + `vi.setSystemTime(...)` for "last 7 days" logic (`stats.test.ts`, `MisLogros.test.tsx`, `WinsCounter.test.tsx`). Faking only `Date` keeps real timers, so `userEvent` still works. Build event times from calendar dates (`new Date(y, m, d - n, 12)`), never `now - n * 86 400 000`. To cross midnight (`useWinStats.test.ts`), fake all timers and `advanceTimersByTime`.
- **Waits** (#35): `vi.useFakeTimers()` (all timers, `Date` included) and move time with `act(() => vi.advanceTimersByTime(ms))`. When a component schedules its next timeout from a render (`useWaitStage`), move time **in small steps, each in its own `act`** (`PlaneWait.test.tsx` uses 100 ms): a browser renders between two timers, but a test renders only when an `act` ends, so one big step skips the timers the render would have scheduled. A throttled background tab is `vi.setSystemTime(Date.now() + 40_000)` before the pending timer fires. After `unmount()`, `expect(vi.getTimerCount()).toBe(0)` proves nothing keeps running.
- **Time zones**: a DST test stubs the zone with `vi.stubEnv('TZ', 'Europe/Madrid')` (Node reads `TZ` on every date calculation; `vi.unstubAllEnvs()` restores it) and first asserts that the UTC offset really changes that week, so it cannot pass by accident in a zone without DST (CI runs in UTC)
- **Query by role and visible text**, not class names or test ids
- **Playwright** specs in `e2e/`, projects for desktop Chrome and a phone viewport (Pixel / iPhone); start the Vite preview server via `webServer`
- **Test data builders** in `src/test/fixtures.ts` (`makeArea`, `rowOfAreas`, `makeCard`, `makeItem`, `makeData`, `sequence`): readable ids (`a1`–`a3`, `c1`) so a failing assertion says which entity it is about. `sequence(...)` is a fixed `random` for layouts.
- **App stores are singletons**: component tests call `resetStores(data?)` from `src/test/stores.ts` first (Spanish, the three default Areas, a fresh `deskStore`). `installStore` is reset with `useInstallStore.setState(useInstallStore.getInitialState(), true)`.
- **Browser APIs jsdom lacks** (change 4) are put in place per test and removed in `afterEach`, never in the global setup, so a test that forgets one fails instead of passing on a fake:
  - `matchMedia`: `vi.stubGlobal('matchMedia', (query) => ({ matches: … }))`, removed by `vi.unstubAllGlobals()`
  - `navigator.share` / `canShare` / `storage` / `maxTouchPoints` / `standalone`: `Object.defineProperty(navigator, name, { value, configurable: true })`, removed with `Reflect.deleteProperty(navigator, name)`; `userAgent` with `vi.spyOn(navigator, 'userAgent', 'get')`
  - `URL.createObjectURL` / `revokeObjectURL`: assigned on `URL` and deleted after; the download link's `click()` is spied on `HTMLAnchorElement.prototype`, so jsdom never tries to navigate
  - `src/test/device.ts`: `stubDevice({ userAgent, touchPoints, displayStandalone, iosStandalone })` and `restoreDevice()` for the install tests, with real user agents in `USER_AGENTS` (iPhone, iPad, iPadOS-as-Mac, Android, Windows)
  - **Pointer capture and layout** (#47): jsdom has no `setPointerCapture` / `hasPointerCapture` / `releasePointerCapture` and lays nothing out, so a test that presses on the Desk or draws calls `stubPointerCapture()` / `restorePointerCapture()` from `src/test/pointerCapture.ts`. `userEvent.click` on anything inside the Desk's surface (a Card, its clip) needs it when the whole `App` is rendered (`GroupBar.test.tsx`, #56): without it every assertion passes and Vitest still fails the run with uncaught errors. `InkBox.test.tsx` and the handwriting cases of `CardEditor.test.tsx` also spy `HTMLElement.prototype.getBoundingClientRect` to a 500 px box at (0, 0) (one screen px = 2 ink units), in `beforeEach`, restored after. Strokes are `fireEvent.pointerDown/Move/Up` with `pointerType`, `pointerId`, `pressure`, `buttons` and client coordinates; jsdom has no `getCoalescedEvents`, so the box falls back to the event itself. A write is counted by subscribing to `useAppStore` (a spy on `getState().setInk` would be lost: every `set` makes a new state object). The rules themselves are tested without a DOM in `src/ink/*.test.ts` (`geometry`, `style`, `input`, `erase`, `render`, where `perfect-freehand` is spied with `vi.mock(…, { spy: true })` to prove the outline cache per stroke and width). The pens (#51) have `PenTray.test.tsx` and `PenEditor.test.tsx` (the width slider is set with `fireEvent.change` on `getByRole('slider')`; in Playwright it is moved with `press('ArrowRight')`, the slider's own keys); `InkBox.test.tsx` checks the wiring (the chosen pen's style committed, an erase keeping each remaining stroke's style, Esc closing only the pen editor inside a `Sheet`, focus back on the pen), choosing pens with `act(() => useAppStore.getState().choosePen(…))` where the tray itself is not under test
- **Module mocks** only at a seam the test is about: `vi.mock('./syncApi')` for the sync engine (#37: `engine.test.ts`, `App.test.tsx`, `BackupSection.test.tsx`), `vi.mock('./engine')` for the sync components and triggers (`SyncStatus`, `SyncChoice`, `triggers.test.ts`), `vi.mock('./deliver')` in `BackupSection.test.tsx` (the share sheet / download is tested on its own), `requestPersistentStorage` in `usePersistentStorage.test.ts`, and `upgradeDocument` in `backup.test.ts` to inject a migration step (at schema version 1 there is no older version to import).
- **File picking**: `userEvent.upload(screen.getByLabelText('Importar copia'), file)` with `new File([text], name, { type: 'application/json' })`. `upload` honors the input's `accept`, so test files are `.json`.
- **Real stores in component tests**: render the component, act through Testing Library, assert on `useAppStore.getState()` / `useDeskStore.getState()`. A 4-Area data set proves the Dock and Place are generic.

## E2E conventions (change 2)

Shared helpers live in `e2e/helpers.ts`:

| Helper | What |
|---|---|
| `openApp(page, { welcome, news })` | Opens MTF and waits for the Desk's first view (after `document.fonts.ready`). A blank Desk unless `welcome: true` (a first launch, with its Welcome Card) |
| `seedDesk(page, data, { welcome, news })` | Writes `mtf_data` (default Areas `a1`–`a3` unless given) with `page.evaluate`, reloads, waits. Not `addInitScript` for the data: that would overwrite it on every reload and break "survives a reload" tests. With `welcome: true` it also removes `mtf_welcome_placed` before the reload, so the seeded Desk is a device in use that never had its Welcome Card |
| `skipNews(page)` | Marks all the News as seen, today's and later (#58); `openApp` and `seedDesk` call it unless `news: true` |
| `overlaps(locators)` | The pairs of boxes that overlap by more than a pixel, once their animations end |
| `waitForDesk(page)` | Waits for an Area label, the fonts and two frames, so the first view has reached the DOM; for a test's own `reload()` |
| `card(...)`, `AREAS` | Builders for seeded data |
| `areaLabel`, `deskCard`, `storedData`, `center`, `deskScale`, `cardColor`, `cssColor`, `emptyPaper` | Locators and reads (scale from the world's computed transform; `--b` resolved to a color; a screen point on empty paper, asserted free of Cards, labels and buttons) |
| `Touch` | Real touch input through CDP `Input.dispatchTouchEvent`: `drag(from, to, { holdMs })` for hold-then-drag or a quick swipe, `pinch(at, startGap, endGap)`, and `send(type, points)` for custom sequences (a second finger during a drag) |
| `Pen` | A pen through CDP `Input.dispatchMouseEvent` with `pointerType: 'pen'` (#47): `stroke(points, { pressure })` |
| `exportBackup(page)`, `importBackup(page, path)` | Export through Settings and wait for the download (returns its name and path), and Import a file with the replace confirmation. Desktop only: on the phone project Export opens the share sheet. Moved out of `backup.spec.ts` in #51, shared with `handwriting.spec.ts` |

- **The Welcome Card is marked as placed by default** in `openApp` / `seedDesk` (#20), so every other spec keeps exactly the Desk it seeds. The flag `mtf_welcome_placed = '1'` is written with `page.addInitScript` **before the first `goto`**: written after the first load (as the old hint flag was) it would come too late, because that load already placed a Welcome Card and saved it in `mtf_data`. `addInitScript` is safe here, unlike for `mtf_data`, because it writes only the flag, on every load. Only `e2e/welcome.spec.ts` passes `welcome: true`. Specs that call `page.goto` themselves (`offline.spec.ts`) get a Welcome Card; their locators must not trip over it (the wordmark is `getByRole('heading', { name: 'MTF By Zynis', exact: true })`, since "¡Hola! Esto es MTF" also contains "MTF"; every spec uses that locator).
- **Touch only through CDP.** Playwright has no touch drag or pinch API. Both projects are Chromium and the phone project emulates a touch screen, so Chrome turns CDP touches into touch and pointer events, which is what use-gesture listens to. Mouse and wheel tests skip the phone project, touch tests skip the desktop one (`test.skip(({ isMobile }) => …)`).
- **Desktop opens zoomed out**: on Playwright's 1280 × 720 window the whole Desk, Jar included, fits at ~37%, below the 55% far threshold, where Cards show only their title (their `h3` and Item boxes are `display: none`, with no bounding box). Tests that need a Card's checklist zoom in first with `Ctrl` + wheel (`zoomToNearLook` in `jar.spec.ts`).
- After a wheel, fly (0.55 s) or Tidy up (0.5 s), wait a little before measuring: use-gesture ends a wheel gesture after a short pause.
- Locators that could match both an Area label and its Dock button are scoped (`getByRole('navigation', { name: 'Áreas' })`).
- iOS Safari gestures (`gesture*` pinch, long-press callout, double-tap zoom) cannot run in Playwright; they are checked by hand on a real iPhone.

### The Jar (`e2e/jar.spec.ts`, change 3)

- **Dropping on the Jar**: `towardJar(page, id)` is the pointer movement that puts the Card's center on the Jar's center (the same point the app tests). Cards are grabbed with `grip(page, id)`, a point near their top edge, so the press never lands on an Item box (which never starts a drag) and works in both the near and the far look.
- Mouse drops run on desktop; the phone test flies to the Jar with the Dock's "Frasco" first, then holds 450 ms and drags with `Touch.drag`.
- **Toasts** are read through their always-mounted region: `getByRole('status')`, whose text is the title and the detail run together.
- The Jar is a button named "Frasco: N tarjetas…", so the Dock's "Frasco" needs `exact: true` or the Dock's `navigation` scope.
- A finished Card seeded **without** events (a document from before change 3) gets its Card Win from the Jar, so the counter goes 0 → 1: that is how the "counted once" rule shows in e2e.
- A test on a 360 px viewport (`page.setViewportSize`) checks that the Dock scrolls sideways and still reaches "Frasco".
- The Desk Jar is located by value, `[data-jar=""]`: a bare `[data-jar]` would find the first Area Jar once "Frasco por área" is on (#19).

### Area Jars (`e2e/area-jars.spec.ts`, #19)

- Only the first test turns "Frasco por área" on through Settings; the others seed it (`seedWithAreaJars`: `mtf_area_jars = '1'`, then reload). An Area Jar is `[data-jar="<areaId>"]`, all of them `[data-jar]:not([data-jar=""])`.
- **Area Jars hide in the far look**, where the desktop window opens. `zoomInAround(page, point)` zooms with `Ctrl` + wheel around a **Desk** point (converted with `toScreen`, from the world transform) until the near look; `NEAR_VIDA_JAR` keeps a Card at Trabajo's right edge and Vida's Jar both on screen. A hidden Area Jar has no accessible name: after a reload (far look again) its label is checked with `toHaveAttribute('aria-label', …)`.
- The far-look test drops a Card on the spot where Vida's Jar would be (`toScreen` of its center): no question, the Card is just placed.
- The question is a dialog named by it ("¿Pasarla a Vida y llevarla al frasco?"); while it is open the Card keeps `data-lifted`. No and `Esc` are checked against the stored document (nothing written), Sí against the Mis logros row ("Vida · hoy") and a reload.
- **Phone**: the opening view is the first Area's top-left corner, so the phone tests seed a 520 px wide Trabajo, whose Jar is then on screen; the drop holds 450 ms and drags with `Touch.drag`, and the Jar is tapped with `tap()`.

### Joined Cards (`e2e/joining.spec.ts`, #56)

- Every Card of the seeds is on screen on a phone once the Dock flew to its Area (`flyTo`), so nothing has to be scrolled into view.
- **While joining, an Item's box is tapped by coordinates** (`page.mouse.click`): the Card's content is `inert`, so the Card itself covers the box and Playwright's own click would wait for it forever. That is the behavior under test. jsdom ignores `inert`, so the component test only checks the attribute.
- The clip is a button only in the near look: `near(page, id)` zooms in on desktop and does nothing on a phone. To open a Card in a group, `openCard` clicks near its title, because its middle may be the clip.
- **Nothing overlaps** at 320 and 360 px: `overlaps(locators)` compares the boxes of the wordmark, the tools pill, the Dock, the bar, the toast and `+`, first joining, then with a group highlighted. It waits for their animations first: a toast starts 24 px lower and rises into its place. The sync sign is not in this test (it needs an Account): it was measured in the mockup.
- **A pan that starts on a Card** begins where the press stopped being a tap (over 4 px with a mouse), so the Desk moves one mouse step less than the pointer.
- The first test joins offline and checks that no request leaves the origin.
- The Jar with a group is in `jar.spec.ts` (accepted, refused, Devolver, and a phone drop with the other Cards off screen) and `area-jars.spec.ts` (Sí moves only the Purpose); a joined Desk through Export and Import is in `backup.spec.ts`.
- Two devices are covered in Vitest: `merge.test.ts` merges each device's change into the other and compares what `resolveJoins` reads on both.

### The Welcome Card (`e2e/welcome.spec.ts`, #20)

- Its id is a fresh uuid, so the spec finds it in `storedData(page)` by its Spanish title ("¡Hola! Esto es MTF") and then uses `deskCard(page, id)`.
- **Readable on the first launch**, on both projects: the world has no `data-far` and the Card is fully in the viewport (`toBeInViewport({ ratio: 1 })`), with its three Item boxes `aria-pressed="false"`. After a reload the desktop window is back to the far look (the usual whole-Desk view), and the same single Card is still there.
- **The Jar on desktop**: "Ver todo" first, so the Card and the Jar are both on screen (far look), then a mouse drop grabbed near the Card's top edge (`grip`). Unchecked: "Todavía no" + "Te faltan 3 elementos". After checking the three Items at the first view (near look) the counter reads 4 (3 Item Wins + 1 Card Win); the drop puts it in and the counter stays 4.
- **Phone**: press and hold 450 ms on the title, then `Touch.drag`; it moves, and no Item becomes checked.
- Delete through the editor and reload: nothing comes back. Settings → "Ver introducción" on a blank Desk places one and shows it in the near look.

### Lo nuevo (`e2e/whats-new.spec.ts`, #58)

- **Every other spec has the News marked as seen**: `openApp` and `seedDesk` call `skipNews`, which writes `mtf_news_seen = '999999'` before any page script, so News added later touches no test. It is needed because a device with `mtf_welcome_placed` counts as in use and would get the notice. A spec that sets that key itself calls `skipNews` too (`sync.spec.ts`). `news: true` leaves it out.
- The expected texts are read from `NEWS`, never copied, so the file needs no change when News is added.
- A session is only the `mtf_session` key, with the API's address aborted: the notice never needs an answer.
- The seeded Card sits at y 760, clear of the notice in the first view of both projects.
- **Nothing overlaps** at 320 and 360 px uses `overlaps(locators)`, now in `e2e/helpers.ts`, with the toast of a Card that goes into the Jar.
- Unit tests pass their own list to `startNews(entries)`, `closeNews(entries)` and `NewsSection`; only `entries.test.ts` checks the real one.

### Backup (`e2e/backup.spec.ts`, change 4)

- **Desktop project only** (`test.skip(({ isMobile }) => isMobile, …)` at file level): the phone project emulates a coarse pointer, where Export opens the system share sheet, which Chromium cannot drive. The share path is covered by `deliver.test.ts` and by hand on real phones.
- **Export**: `page.waitForEvent('download')` before the click; the file name is compared with the page's own local date, and the file is read from `download.path()`.
- **Import**: `page.locator('input[type="file"]').setInputFiles(path)` (the input is hidden; Playwright sets files on it directly), then "Reemplazar mis datos". A refused file is given as a `{ name, mimeType, buffer }`.
- The round trip compares `storedData(page)` with the seeded document with `toEqual`, before and after a reload.
- **Offline**: wait for `navigator.serviceWorker.controller`, `context.setOffline(true)`, reload, then export and import, collecting every request whose origin is not the app's (none expected).

The Backup unit tests: `backup.test.ts` (file name at 23:30 in `America/Argentina/Buenos_Aires`, round trip, every refusal, migration), `validate.test.ts` (one test per entity rule), `deliver.test.ts`, `BackupSection.test.tsx`, plus `upgradeDocument`, `requestPersistentStorage` and the nudge flag in `storage.test.ts`.

### Handwriting (`e2e/handwriting.spec.ts`, #47, #51)

- **Mouse on desktop**: turn "Escritura a mano" on in Settings, "A mano", draw, Guardar, reload, see the handwriting on the Card (zoomed in) and in the editor; undo and "Borrar todo" (two taps, then Deshacer brings it back); a new Card with only handwriting is kept with one `note`, shows its handwriting in the far look (desktop opens zoomed out), is named "Escritura a mano" and goes to the Jar from the editor; a stroke released over the scrim keeps the editor open and ends clamped at the box's edge.
- **A pen through CDP** (`Pen` in `e2e/helpers.ts`): Playwright has no pen API, so `Pen.stroke(points, { pressure })` sends `Input.dispatchMouseEvent` with `pointerType: 'pen'` and `force`, which Chrome delivers as pointer events with `pointerType` "pen" and that `pressure`. Used on desktop (pressure 0.9 is stored as 90; a pen on the Desk moves a Card like the mouse) and on the phone project, where it also works under touch emulation.
- **Touch on the phone**: the finger writes, a pen writes, then the finger draws nothing (the palm rule) and the editor stays; a new editor lets the finger write again.
- **Desk gestures with the setting on and a handwritten Card**: a mouse and a pen drag it to another Area and back with its `ink` intact, it drops into the Jar, a press and hold moves it on the phone, and a pinch on empty paper still zooms. `emptyPaper(page)` moved to `e2e/helpers.ts` for this, shared with `desk.spec.ts`. The setting is seeded with `addInitScript` writing only `mtf_handwriting`, like the Welcome flag, so reloads stay safe.
- **Pens on desktop** (#51): one tap on Lápiz 2 chooses it and opens nothing, a second tap opens "Editar Lápiz 2"; its color is set to `#8a2be2` and its width to Grueso; a mouse stroke then has `fill="#8a2be2"` in the box; after Guardar and a reload, `ink.styles` is `[{ color: '#8a2be2', size: 12 }]`, the Card on the Desk and the editor draw that `fill`, and Lápiz 2 is still chosen, named "Lápiz 2, Grueso", with its dot in that color; a Tinta stroke then draws with no `fill`. A second test writes with Lápiz 3 and the CDP `Pen` (pressure 90 kept with the style), turns the eraser on, taps Lápiz 4 (the eraser goes off, no editor opens) and draws; then it exports a Backup and imports it in a fresh `browser.newContext({ baseURL, locale })`, where the Card comes back with the same `ink` and its colored paths, and `mtf_pens` is still unset (the pens are not in the Backup).
- **Pens on the phone** (#51): Lápiz 3 chosen with a tap, a finger stroke and a CDP pen stroke both get its style, then Borrador, a tap on Tinta, and the next pen stroke draws in Tinta.
- **Setting an `<input type="color">`**: `locator.fill('#8a2be2')` works on a color input: Playwright sets its value and fires `input` and `change`, and React's `onChange` sees it (checked in #51, no native picker opens). The value must be lowercase `#rrggbb`, the only form the input accepts. In Vitest, `fireEvent.change(input, { target: { value } })` does the same. Strokes are compared through their `fill` attribute (`path[d^="M"]`, which skips the box's empty live path), never through computed colors, so the check does not depend on the theme.

### Account (`e2e/account.spec.ts`, #36)

- **Both projects.** The API is never reached: `mockApi(page, answers)` routes `https://api.mtf.zynis.com.ar/**` (the address the production build calls) with `page.route`, answers preflights and adds CORS headers, answers `/health` itself, and records every request so a test can assert that **none** was made.
- Covered: sign in and see the email, still there after a reload; relaunch offline with a session (the Desk works, Settings shows the email); opening Settings makes no request; a signed-in launch syncs in the background (#37: the renewal is attempted, never answers, and the Desk and Settings work anyway); opening the Account sheet wakes only `/health`; `#reset=` opens its step, leaves the address at once and posts the token; Google with `window.open` stubbed by `addInitScript`, the exchange answering 202 then tokens, checking the window opened MTF's own address with only the hash and the secret travelled only in the POST; Google's window itself (`/#google=…&lang=en` with a `/health` that answers after 4 s, routed by hand): the plane in English with no Desk and no saved language, then a request to `google/login` with the hash.
- A session is seeded with `addInitScript` writing `mtf_session` before the app loads.

The Account unit tests stub the network one layer down: `api.test.ts` stubs `fetch` with fake timers (wake retries, the 10-minute skip, 90 s timeout, sent exactly once); `accountStore.test.ts`, `google.test.ts` and `AccountSheet.test.tsx` mock `apiRequest` by path. `GoogleWait.test.tsx` stubs `fetch` and `location` (`vi.stubGlobal`, because jsdom's `location.replace` cannot be spied on) and moves fake timers in small `act` steps, as `PlaneWait.test.tsx` does. `AccountSheet.test.tsx` renders inside `StrictMode`, so the verify-once guard is tested the way development runs it. `google.test.ts` and the backend's `SecretTokenTests` both assert the same SHA-256 vector, so the app and the API hash a hand-off secret identically.

The real flow against the real local API (register, verification link from the API log, sign in, sign out, recovery) is checked by hand, or scripted, with `command npm run dev` and `dotnet run --project api/Mtf.Api`; in Development the API logs each mail's link instead of sending it ([KB/backend/api.md](../backend/api.md#running-it-locally)).

## Setup

**Vitest** — `test` block in `vite.config.ts` (one config for app and tests; `/// <reference types="vitest/config" />` types it):

| Option | Value |
|---|---|
| `environment` | `jsdom` |
| `setupFiles` | `src/test/setup.ts` — imports `@testing-library/jest-dom/vitest`, then `cleanup()` + `localStorage.clear()` in `afterEach` |
| `include` | `src/**/*.test.{ts,tsx}` |

Test files live in `src/`, so `tsc -b` typechecks them in the build too.

**Playwright** — `playwright.config.ts`:

| Option | Value |
|---|---|
| `testDir` | `e2e` (typechecked through `tsconfig.node.json`, which includes the `DOM` lib for `page.evaluate` callbacks) |
| `projects` | `desktop` = `devices['Desktop Chrome']`, `phone` = `devices['Pixel 7']` — both Chromium, one browser to install |
| `webServer` | `npm run build && npm run preview -- --port 4173 --strictPort`, `baseURL` `http://localhost:4173`; reuses a running server locally, never in CI |
| CI only | `forbidOnly`, 1 retry, trace on first retry, HTML report in `playwright-report/` |

E2E runs against the **production build**, not the dev server, because the service worker (offline tests) only exists in the build.

## Commands

```bash
command npm test                        # Vitest, once
command npm run test:watch              # Vitest, re-runs on save
command npm run test:e2e                # Playwright (builds first)
command npx playwright install chromium # once per machine, after installing deps
```

## CI

Two workflows, two jobs, both required by the merge gate. They run in parallel, so a front-end failure and a back-end failure read apart.

**Each job runs only when its side changed** (#36, the same split as Zynis Cal, built differently). Cal filters with `paths:` on the trigger, but there a whole workflow is skipped, and a required check whose workflow is skipped never reports: the PR would wait for it forever. So each workflow always starts, a small `changes` job lists the files the PR changes (`git diff` of the PR's merge commit against its first parent, `main`), and the test job carries an `if:`. A job skipped by its `if:` reports as passed, so the gate stays satisfied:

| The PR changes | `check` | `check-api` |
|---|---|---|
| `src/`, `e2e/`, `public/`, a root config (`package.json`, `vercel.json`, …), `ci-frontend.yml` | runs | skipped |
| `api/`, `ci-backend.yml` | skipped | runs |
| only docs: `KB/`, `docs/`, `openspec/`, `design/`, `.claude/`, a root `*.md` | skipped | skipped |

- The front-end side is "everything that is not on the list", so a new file at the root is never missed; the backend side is just `api/` and its workflow.
- It fails toward running: the test job is skipped only on an explicit `false`, so if `changes` itself breaks, the tests run anyway.
- A **push to `main`** (the merge) always runs both: nobody waits on it, and it catches two green PRs that break together.
- Render deploys only when `api/` changes (its Root Directory); Vercel still builds a preview for an API-only PR, which costs nothing.

### `check` (front end)

`.github/workflows/ci-frontend.yml` (created in change 1). Triggers on push and PR to `main`; after `changes`, one job on `ubuntu-latest`, 15-minute timeout:

1. `actions/checkout@v4`
2. `actions/setup-node@v4` — Node 22, `cache: npm`
3. `npm ci`
4. `npm run lint`
5. `npm test`
6. `npm run build`
7. `npx playwright install --with-deps chromium` (Chromium only: both projects use it)
8. `npm run test:e2e` (its `webServer` builds again and serves on 4173; `CI` is set, so no server reuse, 1 retry, HTML report)
9. On failure: upload `playwright-report/` as the `playwright-report` artifact (7 days)

### Sync (`e2e/sync.spec.ts`, #37)

- **Both projects.** `mockSyncApi(page, pull)` routes the API like `mockApi` (preflights, CORS, `/health`), answers the renewal, every push with `{}`, and each pull with `pull(after)`, which may await a **gate** the test opens, to hold the pull back. `openSignedIn(page, data, sync)` seeds `mtf_data`, `mtf_session` and `mtf_sync` (a device that already synced, unless given) and reloads.
- Covered: a signed-in launch shows the Desk at once while the pull is held, and the paper plane appears after 2 s and goes when it answers; a pull answered while a Card is lifted (mouse on desktop, press and hold through `Touch.send` on the phone, so the finger stays down while the gate opens) changes neither Card until the drop, with the lifted Card still under the pointer, then both apply; the first sign-in dialog with neither button focused nor styled apart, closing it pushes nothing and it comes back on the next launch, Usar el de la cuenta replaces the Desk and Settings then recovers the previous one.
- **Coming back after idling** (#57), in both projects: signed in with nothing pending, `page.clock.install()` before the first `goto` and `page.clock.runFor('03:00')` make 3 minutes pass with no request; then a mouse move (desktop) or a tap on empty paper (phone) brings the other device's change.
- **"Traer lo nuevo al entrar" off** (#57), in both projects: set to No in Settings, a reload makes no pull and leaves the Desk as it was; Sincronizar ahora then brings the other device's change.
- `e2e/offline.spec.ts` adds the request checks with and without a session (hiding and showing by redefining `document.visibilityState`).

The sync unit tests: the pure modules (`records`, `outbox`, `merge`, `normalize`, `firstSignIn`, `relativeTime`) take plain data; `syncApi.test.ts` stubs `fetch` (chunks under 512 KB, `keepalive` up to 60 KB, pages until `more` is false, one renewal on a 401); `engine.test.ts` drives the real stores with `syncApi` mocked and fake timers for the backoff, and calls `resetSyncEngine()` before each test, since the engine keeps module state; `triggers.test.ts` mocks the engine and `wakeApi`, with fake timers for the clock that tells idleness, the idle send and the keep-awake; a pointer move is a `MouseEvent('pointermove', { screenX, screenY })`, and `vi.getTimerCount()` checks that nothing runs with nothing pending (#57). `resetStores()` also resets `syncStore`. Backend: `SyncTests`, `SyncRateLimitTests` and the preflight age in `CorsTests` ([KB/backend/api.md](../backend/api.md#sync)).

### `check-api` (backend, #36)

`.github/workflows/ci-backend.yml`. Same triggers, `ubuntu-latest`, 20-minute timeout, `TESTCONTAINERS_RYUK_DISABLED=true` (the runner is thrown away anyway, and the reaper's Docker Hub pull is the flaky step, as in Zynis Cal):

1. `actions/checkout@v4`, `actions/setup-dotnet@v4` (.NET 10)
2. `dotnet restore api/Mtf.slnx`, then `dotnet build … --configuration Release`
3. Pre-pull `postgres:17-alpine` and `postgres:17`, 5 attempts 15 s apart
4. `dotnet test api/Mtf.slnx` — xUnit integration tests against Postgres 17 in Testcontainers, plus unit tests ([KB/backend/api.md](../backend/api.md))
5. `sh api/smoke-test.sh` — builds the image, runs it in Production on `PORT=8123` against a plain `postgres:17`, curls `/health`, checks `__EFMigrationsHistory` has rows, stops the database and curls `/health` again. The same script runs locally, from the repo root, with Docker Desktop running.

It runs only when the PR changes `api/` or this workflow (see the table above).

### Merge gate

A GitHub ruleset, **`main: CI must pass`** (Settings → Rules → Rulesets, active since 2026-10-11), protects the default branch:

- **Required status checks `check` and `check-api`** (the two jobs above, source GitHub Actions; `check-api` added by hand once it first reported on #36's PR). A PR cannot be merged until both are green, and a commit cannot reach `main` unless it already passed on another ref, so direct pushes to `main` are rejected.
- Branches do **not** have to be up to date with `main` before merging (one developer; re-running CI on every `main` move buys nothing).
- **Block force pushes** and **restrict deletions** on `main`.
- **No bypass list**: nobody, the repo admin included, pushes straight to `main`. The OpenSpec archive (archived change + synced specs) is done on the ticket branch before the PR, so it reaches `main` with the code (decided 2026-10-12, after a direct archive push for change 4 was rejected). Change 4's archive went through its own PR as a one-off.

If a job is renamed in `ci-frontend.yml` or `ci-backend.yml`, update the required check in the ruleset too, or every PR stays blocked waiting for a check that never reports. For the same reason, never add a `paths:` filter to their triggers; skip with the `changes` job instead.

To reproduce CI locally: `CI=1` and the same commands, starting from `command npm ci` (`--with-deps` is Linux-only; locally `command npx playwright install chromium`). For `check-api`: `dotnet test api/Mtf.slnx` and `sh api/smoke-test.sh`, with Docker Desktop running.
