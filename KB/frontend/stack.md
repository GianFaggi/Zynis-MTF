---
area: stack
description: Technology stack decisions and rationale for Zynis MTF
---

# Stack

## Versions

Scaffolded in change 1 with `npm create vite@latest` (`react-ts` template). `package.json` uses caret ranges; `package-lock.json` pins the exact versions below, and CI installs them with `npm ci`.

| Package | Version | Notes |
|---|---|---|
| react, react-dom | 19.3.0 | |
| typescript | 6.0.3 | `~6.0.2` range; `strict` is on by default since TS 6 |
| vite | 8.4.5 | newest major; vite-plugin-pwa 2.x supports `^8` |
| @vitejs/plugin-react | 6.1.2 | |
| eslint | 10.17.0 | flat config in `eslint.config.js` |
| typescript-eslint | 8.77.0 | supports TS `<6.1` |
| eslint-plugin-react-hooks | 7.1.1 | |
| eslint-plugin-react-refresh | 0.5.7 | |
| tailwindcss, @tailwindcss/vite | 4.3.3 | |
| @fontsource-variable/literata, @fontsource-variable/figtree | 5.3.0 | variable fonts, one file per style |
| lucide-react | 1.55.0 | |
| zustand | 5.0.15 | |
| @use-gesture/react | 10.3.1 | added in change 2 with its first use, the Desk ([desk.md](desk.md)) |
| perfect-freehand | 1.2.3 | added in #47 with its first use, the handwriting box ([Handwriting](#handwriting-47)) |
| vite-plugin-pwa | 2.0.0 | Workbox 7.4 |
| @vite-pwa/assets-generator | 2.0.0 | dev; `npm run generate-pwa-assets` ([pwa.md](pwa.md)) |
| vitest | 5.0.3 | |
| jsdom | 29.1.1 | |
| @testing-library/react · dom · user-event · jest-dom | 16.3.3 · 10.4.2 · 14.6.7 · 7.0.1 | |
| @playwright/test | 1.64.0 | Chromium only |

Node: 24 locally, 22 in CI.

## Frontend
- **React** — UI library (components, hooks)
- **TypeScript** — static types everywhere, including tests
- **Vite** — build tool and dev server. MTF is a static, client-only app, which is exactly Vite's case; no SSR framework (Next.js) because there is no server. Same as Zynis Pulse.

## Styling
- **Tailwind CSS v4** — utility-first CSS; no `tailwind.config.js`, design tokens live in the `@theme` block of `src/index.css` → [design-system.md](design-system.md)
- **Fonts via @fontsource** — Literata (titles) and Figtree (UI) bundled with the app, because an offline PWA can't rely on Google Fonts
- **lucide-react** — line icons; only the icons imported get shipped

## Desk (canvas)
- **Hand-made DOM desk** — Cards are real HTML elements placed in a "world" `div` moved with a CSS `transform` (translate + scale). Text editing, checkboxes, accessibility and Tailwind all work normally → [desk.md](desk.md), [ADR 0003](../../docs/adr/0003-dom-desk-with-use-gesture.md)
- **@use-gesture/react** — drag, pinch, wheel and press-and-hold handling across touch, mouse and trackpad. It replaces the hand-written pointer code of the mockup, where the cross-device edge cases live.
- Rejected: React Flow (diagram-oriented look and API), tldraw (whiteboard, own look, production license), Konva/PixiJS (pixel canvas, loses HTML text editing and accessibility)
- Animations: CSS transitions/keyframes in the MVP. **Motion** can be added later if spring physics are needed.

## Handwriting (#47)
- **perfect-freehand** — turns a stroke's `[x, y, pressure]` points into the outline of a pressure-sensitive line; MTF fills that outline as an SVG `<path>` in the ink color ([desk.md](desk.md), [ADR 0013](../../docs/adr/0013-handwriting-as-optional-ink.md)). Why a library, against the rule below: MIT, zero dependencies, about 2 KB gzipped, a pure function (no DOM, easy to unit test), and the standard answer for pen ink (tldraw and Excalidraw use it). Rejected: a constant-width SVG polyline (no library, but loses the pressure that is the point of a Pencil); writing the outline geometry ourselves (~200 lines to maintain for no gain); a Canvas 2D (pixels, so it needs redrawing on every zoom and theme change, while SVG scales for free inside the Desk's CSS transform).
- **Pointer Events by hand, not @use-gesture** — the box needs one pointer with its `pointerType`, `pressure`, `buttons` (a tablet pen's eraser end) and `getCoalescedEvents()`; @use-gesture is built for dragging and pinching elements. No handwriting recognition library: none works offline, for free, in the browser (the iPad's Scribble already turns Pencil writing into text in the text fields).

## State
- **Zustand** — one small store for the Desk, Cards and Wins. Dragging updates state many times per second; Zustand lets components subscribe to only the slice they need, and persistence goes through one place (the storage layer) → [architecture.md](architecture.md)

## PWA
- **vite-plugin-pwa** — manifest + service worker. Unlike Pulse, MTF **precaches the full app shell** so it opens offline → [pwa.md](pwa.md)

## Utilities
- **No `uuid` package** — ids come from the browser's built-in `crypto.randomUUID()` (Chrome 92+, Safari 15.4+, Firefox 95+) through `newId()` in `src/lib/id.ts`, with a `crypto.getRandomValues()` fallback for insecure contexts (phone testing over plain `http://192.168.x.x`). Same v4 UUIDs the V2 sync expects, without a dependency for ~10 lines of code (decided in change 1).

## i18n
- **Custom lightweight solution** — no library; strings in `src/i18n/locales/es.ts` + `en.ts`, language toggle ES · EN (same approach as Pulse)

## Storage
- **localStorage** behind `src/lib/storage.ts` — the only module that touches browser storage → [storage.md](storage.md), [ADR 0002](../../docs/adr/0002-local-first-storage.md)
- **IndexedDB** — only if localStorage proves insufficient

## Testing (dev only)
- **Vitest** — test runner, reuses the Vite config
- **Testing Library** (`@testing-library/react`, `user-event`, `jest-dom`) + **jsdom** — rules, storage and components
- **Playwright** — a few real-browser tests for drag, pan, zoom and the Jar (desktop + phone viewports)
- Conventions → [testing.md](testing.md)

## Code quality
- **ESLint** with `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` (same as Pulse)
- The current Vite template ships **oxlint** instead; MTF keeps ESLint (decided in change 1) to match Pulse and the most mature React Hooks rules. `eslint.config.js` is the standard Vite React flat config, written by hand.

## CI
- **GitHub Actions** — `.github/workflows/ci-frontend.yml`: `npm ci`, lint, `npm test`, Playwright (created in change 1)

## Package manager
- **npm** — `package-lock.json` is the only lockfile; CI uses `npm ci`. The user's shell aliases `npm` to `pnpm`, so always run `command npm …`. Do not commit `pnpm-lock.yaml` or `yarn.lock`.

### Known vulnerabilities

Checked at the end of every `/opsx:apply` (CLAUDE.md, Rules). `npm audit fix` updates only `package-lock.json`, within the ranges of `package.json`. The API's packages are clean; its build also warns about them (`NU1901`–`NU1904`, [KB/backend/api.md](../backend/api.md#running-it-locally)).

Open since 2026-12-23, 4 moderate entries with one cause:

| Package | Comes from | Why it stays |
|---|---|---|
| `glob` 11.1.0, `minimatch` 10.2.6 | `vite-plugin-pwa` 2.0.0 (the latest) → `workbox-build` 7.4.1 (the latest), which asks for `glob ^11` | They run only during the build, over MTF's own file patterns, and are not shipped to the browser. `npm audit fix --force` would **downgrade** `vite-plugin-pwa` to 1.1.0, and an `overrides` to newer majors could break the precache list, which is what makes MTF open offline. Goes away when `workbox-build` updates `glob` |

## Deployment
- **MVP: Vercel** — static hosting, zero-config deploy for Vite (Vercel project `zynis-mtf`, production branch `main`, a preview per PR)
- **Production address: `https://mtf.zynis.com.ar`** (#28) — a production domain of the Vercel project, pointed at it by a `CNAME mtf` record in the Don Web DNS of `zynis.com.ar` (like `cal.zynis.com.ar`); Vercel issues the HTTPS certificate. The address is chosen once, because the notes live on it ([ADR 0008](../../docs/adr/0008-own-address.md), [pwa.md](pwa.md#address))
- **`vercel.json`** holds two redirects and one header. The redirects both go from the old alias `zynis-mtf.vercel.app` to `https://mtf.zynis.com.ar` (308) and conditioned on that host so preview deployments and the new domain are untouched: the root `/` → `/` (#31), and every other path (`/:path*`) → the same path (#28). The root needs its own rule because Vercel does not match `/:path*` against the bare `/`; the query string is kept by Vercel on both. Vite detection, `dist/` and the default headers (`sw.js` with `max-age=0, must-revalidate`) stay as Vercel sets them
- **Content Security Policy** (#36), a `headers` entry on every path: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.mtf.zynis.com.ar; worker-src 'self'; manifest-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'`. It is the counterweight to keeping the renewal token in localStorage ([ADR 0010](../../docs/adr/0010-account-sessions.md)): an injected script could not run, and could not send a token anywhere but MTF's own API. It holds because `index.html` has no inline script (`registerSW.js` is a file), fonts are bundled, and nothing loads from a third party. Playwright runs on `vite preview`, which does not read `vercel.json`, so the policy is checked by hand on a preview deployment with the console open. Adding any outside resource, or another API address, means editing this policy
- **`.vercelignore`** lists `api/` (#36): Vercel treats a root `api/` folder as serverless functions, and the .NET backend deploys to Render
- **V2: .NET backend** — accounts, phone ↔ PC sync. The API runs on **Render Free** (a Docker web service) and Postgres on **Neon Free**, both in US East with no card on file, behind the own address `api.mtf.zynis.com.ar`; the backend follows portability rules so it can move to a VM without code changes ([ADR 0009](../../docs/adr/0009-v2-backend-hosting.md)). Running since #36, which created the API, both services and the record; the [Backend](#backend-v2-36) section lists what it is built with

## Backend (V2, #36)

The API in `api/`, documented in [KB/backend/api.md](../backend/api.md). The front end added **no** dependency for it: `fetch`, `crypto.subtle` and the existing UI kit cover the Account sheet. The backend starts with the set Zynis Cal already runs, minus OpenAPI and Scalar (the API has one client), on the patch versions current at #36 (the ones Cal pins carried known vulnerabilities in transitive packages):

| Package | Why, and why not less |
|---|---|
| .NET 10, ASP.NET Core Web API (controllers) | The stack the user knows from Zynis Cal; low CPU need on Render's 0.1 CPU |
| `Npgsql.EntityFrameworkCore.PostgreSQL`, `Microsoft.EntityFrameworkCore.Design` (+ `.Relational` pinned to the same patch) | Postgres 17 and migrations applied at start-up (ADR 0009, rule 3) |
| `Microsoft.AspNetCore.Authentication.JwtBearer` | The framework's own access-token check |
| `BCrypt.Net-Next` | The ticket names bcrypt; .NET has none built in |
| `Google.Apis.Auth` | Validating Google's ID token (keys, signature, audience) must not be hand-written |
| `Resend` | Mail over HTTPS: Render blocks SMTP |
| `xunit`, `Microsoft.AspNetCore.Mvc.Testing`, `Testcontainers.PostgreSql`, `Microsoft.Extensions.TimeProvider.Testing` | Dev only: integration tests against Postgres 17 in a container, moving the clock |
| Docker (`sdk:10.0-alpine` → `aspnet:10.0-alpine`) | One image for Render and any VM (ADR 0009, rule 1) |

## Rules
- Do not add libraries outside this stack without explicit justification
- The stack is intentionally minimal for the MVP; resist scope creep
