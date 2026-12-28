# Design

## Context

See proposal.md for the motivation. What shapes the approach:

- `src/sync/triggers.ts` decides **when** sync runs. Its idle timer is armed only while `pending() && visible() && signedIn()`, and only that timer sets `idle = true`. With nothing pending, `onInput` never sees `idle` and never arrives. The existing test "makes no request in an hour with nothing pending" sends an input every minute, so it does not cover the case.
- With something pending, every input clears and re-arms the timer. That is fine for clicks and keys, not for `pointermove`, which fires on every frame.
- `src/sync/engine.ts` decides **what** a sync does. `syncNow()` (a full arrival: claim or first sign-in or pull + merge + push) is called by the triggers, by Sincronizar ahora, by the sign-in subscriber and by `claimDesk`. `pushPending()` only sends, and its `send()` does nothing while `owner` is not the signed-in email or a claim is waiting.
- Device settings live in `appStore` with a `load…` / `save…` pair in `src/lib/storage.ts`; `mtf_handwriting` is the precedent.

## Goals / Non-Goals

**Goals:**
- No timer that runs just to notice idleness, and no request caused by one.
- The engine stays the only place that knows whether a first sync is unfinished.

**Non-Goals:**
- Detecting that another device sent something. MTF asks only on arrival.
- Cancelling a sync already under way, or waiting for a retry, when the option is switched off.

## Decisions

### D1. Idleness is measured, not timed
`triggers.ts` keeps `lastInput` (epoch ms, set at start-up). `onInput` compares: `Date.now() - lastInput >= IDLE_AFTER` means the user was gone, so it arrives; then `lastInput = Date.now()`. Becoming visible also resets it, so the first input after a tab switch does not arrive twice. The `idle` flag goes away.

Why: it needs nothing running while MTF is just open, and it is right after the PC sleeps, when timers stop but the clock does not.
Alternative: arm the idle timer always. Rejected: a timer restarted on every input for the life of the page, only to learn what one subtraction says.

### D2. The idle send uses one lazy timer
The timer that sends on idle is still armed only while something is pending, MTF is visible and there is a session. An input no longer re-arms it. When it fires it looks at `lastInput`: if the user was active meanwhile, it re-arms for the time that is left; otherwise it calls `leave()`. The send still happens 2.5 minutes after the last input.

Why: an input then costs one comparison and one assignment, so `pointermove` can be an input.
Alternative: throttle `pointermove`. Rejected: more state for the same result.

### D3. What counts as input
- `pointermove` joins `pointerdown`, `keydown` and `wheel`, all capture and passive. A move whose `screenX` / `screenY` equal the last ones seen is ignored: browsers can fire a pointer event when the page changes under a still mouse, and that must not cause a request with nobody there. Coordinates are compared, not `movementX`, whose support and units differ between browsers.
- The window's own `focus` counts, listened to **without** capture, so an element getting the focus inside the page does not. It follows the same rule as any input: it arrives only after 2.5 idle minutes. With two monitors MTF stays visible and `visibilitychange` never fires, so an Alt+Tab back to read is the one return that has no other input.

Alternative: every `focus` arrives at once, like `visibilitychange`. Rejected: switching between two windows side by side would make a request each time.

### D4. The keep-awake stops with the idle send
When D2's timer decides the user is gone it also stops the `/health` interval. The next input arms both again if something is still pending. The keep-awake exists so that the leave send finds Render awake; after that send it has no purpose, and today it repeats forever if the send failed.

### D5. The option is read in the engine
A new exported `arrive()` is what the triggers call:

| State | Option on | Option off |
|---|---|---|
| `owner` is not the signed-in email, or a claim is waiting | full sync | full sync |
| Synced before, no claim | full sync | `pushPending()` |

`syncNow()` stays the full sync, so Sincronizar ahora, signing in, an Import and a recovery need no change. The internal `arrive(me)` is renamed (`fetchAndSend`) to free the name.

Why there: "is the first sync finished?" is engine state (`owner`, `claim`). Deciding in `triggers.ts` would leak it.

Signing in always does a full sync, also when the same Account signs in again: it is an explicit act, and today's behavior.

### D6. The setting
- `mtf_fetch_on_arrival`: `'0'` is off; missing, anything else or a storage that refuses to read is **on**. This is the reverse of `mtf_handwriting`, because the default is on.
- `appStore.fetchOnArrival` + `setFetchOnArrival`. Import leaves it alone, since `replaceData` only touches `data`. Signing out leaves it too: it belongs to the device.
- Switching it makes no request: Sincronizar ahora is right above it.

### D7. Where it shows
In `AccountSection` (Settings → Cuenta), under `SyncStatus`, only with a session. It is not in `SyncStatus` itself, which the Account sheet also shows: one setting, one place. It uses `Segmented` with No / Sí, like Escritura a mano. While off, a `text-pencil` line follows.

| | Spanish | English |
|---|---|---|
| Label | Traer lo nuevo al entrar | Get what's new on opening |
| Line while off | Lo de tus otros dispositivos llega cuando tocás «Sincronizar ahora». Lo que escribís acá se sigue subiendo. | Changes from your other devices arrive when you tap "Sync now". What you write here still goes up. |

"Actualizar" is avoided on purpose: MTF already uses that word for updating the app itself.

### D8. A note in ADR 0012, not a new ADR
Per session, newest wins and no polling all stand. The option and the "coming back" rule refine point 1 and are easy to reverse, so the ADR gets a short dated note.

## Risks / Trade-offs

- [With the option off, the user edits a Card on this device without having seen a newer edit from another one: the later edit wins whole and the earlier one is lost, as ADR 0012 accepts for offline edits] → On by default; the line under the option names Sincronizar ahora.
- [With the option off, "Última sincronización" also moves when MTF only sent, so it does not say when it last fetched] → Accepted: it already works that way for a leave send, and the line under the option says how changes arrive.
- [With the option off for more than 30 days, the server may have removed deletions this device never saw] → Same rule as today at the next fetch: `cursor_expired` runs the first sign-in rule. Meanwhile sends carry only what was edited here, and an edit made after a deletion already wins.
- [Reading for more than 2.5 minutes with no input and then scrolling makes one fetch] → That is an arrival by the spec: one small request per pause.
- [The clock is set back while MTF is open: idleness is noticed late once] → Harmless; the next input resets `lastInput`.

## Migration Plan

Front end only. Devices with no `mtf_fetch_on_arrival` read it as on. A rollback leaves an unused key.
