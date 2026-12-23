# Tasks

Group 1 fixes the bug, group 2 adds the setting and what an arrival does with it, group 3 shows it in Settings. Read CLAUDE.md, `KB/frontend/architecture.md` (Sync), `storage.md` and `testing.md` first. `command npm test` stays green throughout. `api/` is not touched. Task 4.2 needs the user.

## 1. Coming back counts as arriving

- [x] 1.1 In `src/sync/triggers.test.ts`, add the case of the bug: visible, signed in, nothing pending, more than 2.5 minutes with no input, then an input → `syncNow` is called; verify it **fails** on the current code, for that reason
- [x] 1.2 In `src/sync/triggers.ts`, replace the `idle` flag with `lastInput` and make the idle send one lazy timer that stops the keep-awake when it fires (design D1, D2, D4); verify 1.1 passes and the existing trigger tests stay green, plus new cases: an hour visible with no input and nothing pending makes no call; the send still comes 2.5 minutes after the last input; a failed idle send leaves no wake-up running and the next input arrives and starts it again; becoming visible followed by an input arrives once
- [x] 1.3 Add `pointermove` (ignored when the screen position did not change) and the window's own `focus` as inputs (design D3); verify tests: a move after idling arrives, a move with the same position does not, a window focus after idling arrives, a window focus after a short pause does not, an element's focus is not an input
- [x] 1.4 In `e2e/sync.spec.ts`, with Playwright's clock: MTF open and signed in with nothing pending, 3 minutes pass with no pull, another device's change is ready, then a mouse move (desktop) or a tap (phone) shows it on the Desk; verify `command npm run test:e2e -- sync` passes in both projects
- [x] 1.5 Update the Triggers bullet and the `triggers.ts` row in `KB/frontend/architecture.md`, the Sync section of `KB/frontend/testing.md`, and the header comment of `triggers.ts`; verify none of them still says that only `pointerdown`, `keydown` and `wheel` count, or that idleness needs something pending

## 2. The setting and the arrival

- [x] 2.1 Add `mtf_fetch_on_arrival` with `loadFetchOnArrival` / `saveFetchOnArrival` to `src/lib/storage.ts`, `fetchOnArrival` / `setFetchOnArrival` to `appStore`, and the default to `src/test/stores.ts` (design D6); verify `storage.test.ts` (on when missing, on for anything but `'0'`, on when storage refuses) and `appStore.test.ts` (kept, and unchanged by an Import)
- [x] 2.2 Export `arrive()` from `src/sync/engine.ts` following the option, rename the internal one, and call it from `triggers.ts` (design D5); verify `engine.test.ts` with the option off: a synced device pushes what is pending and never pulls; with nothing pending it makes no request; a device whose first sync is unfinished pulls and asks, again after the dialog was closed; a waiting claim completes; signing in pulls; `syncNow()` pulls. With the option on, the existing arrival tests pass through `arrive()`
- [x] 2.3 Update `KB/frontend/storage.md` (key, API rows, the list of settings outside the Backup), the engine row and the Arrive bullet in `KB/frontend/architecture.md`, the dated note in ADR 0012 point 1 (design D8) and **Sync** in `GLOSSARY.md`; verify the key name matches the code

## 3. The option in Settings

- [x] 3.1 Add the strings to `src/i18n/locales/es.ts` and `en.ts`, and the `Segmented` with its line to `src/account/AccountSection.tsx` (design D7); verify component tests: on by default, absent with no session, absent from the Account sheet, the line only while off, switching it is saved and makes no request, English texts
- [x] 3.2 In `e2e/sync.spec.ts`: set the option to No in Settings, reload → no pull and the Desk unchanged; Sincronizar ahora → the other device's change appears; verify `command npm run test:e2e -- sync` passes in both projects
- [x] 3.3 Add #57 to `KB/roadmap.md` (V2), the new e2e cases to `KB/frontend/testing.md`, and to the local `aprendizaje/sincronizacion.md` a short section in Spanish on noticing idleness by comparing times and on the option; verify the links resolve

## 4. Integration checks

- [x] 4.1 Run `command npm run lint`, `command npm test`, `command npm run build` and `command npm run test:e2e`; verify all pass, and `openspec validate 57-actualizar-al-volver --strict` too
- [x] 4.2 (user) On the PC, with the local API (`KB/backend/api.md`) and two browser profiles signed in to the same Account as two devices, both windows visible: write a Card in one, hide it, wait 2.5 minutes without touching the other, then move the mouse over it → the Card appears. Repeat with the option set to No → it appears only with Sincronizar ahora. Closed on 2026-12-23 without running these steps: the user chose to check it through daily use

## Workflow follow-up

- After the merge and the deploy, the user repeats 4.2 with the real phone and PC at `https://mtf.zynis.com.ar`: production's API accepts only that address, so it cannot be checked from a preview.
- Archive on the ticket branch, before the PR (`/opsx:archive`).
