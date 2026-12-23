# Proposal

## Why

An Account promises the same Desk on every device, but a PC left open and visible with nothing waiting to be sent never fetches again: the user comes back to it and does not see what they wrote on the phone until they switch tabs, reload or activate Sincronizar ahora (#57). The `sync` spec already asks for this fetch ("Idle counts as leaving", scenario "Coming back to the PC"); the code only notices idleness while something is pending. The user also wants to decide, per device, whether MTF fetches by itself.

## What Changes

- **Coming back always counts as arriving.** After 2.5 minutes with no input, the next input fetches the Account's changes, whether or not something was pending here.
- **Moving the mouse counts as input**, and so does MTF's window getting the focus back. Both matter on a PC, where MTF can stay visible on a second monitor.
- **An option in Settings → Cuenta**, only while signed in: "Traer lo nuevo al entrar" (EN "Get what's new on opening"), Sí / No, **on by default**.
  - On: MTF fetches when it opens, when it becomes visible again and on the first input after 2.5 idle minutes.
  - Off: an arrival only sends what is pending; "Sincronizar ahora" fetches when the user wants. A line under the option says so.
  - The first sync with an Account always runs, with the option on or off, and asks when both sides have notes, as today.
  - It is a device setting, like the theme: not in the data, the Backup or sync.
- **No request while nobody is there.** The server wake-up that repeats while something is pending stops once the user is idle. Today it goes on every 10 minutes if the idle send failed.

When changes are **sent** does not change: on leaving, on closing or after 2.5 idle minutes, never while the user writes ([ADR 0012](../../../docs/adr/0012-session-sync-of-opaque-records.md)).

Out of scope:
- Saving to the Account while the user writes.
- Live sync or polling.
- Changing the first sign-in rule or its dialog.
- Merging two edits of the same Card field by field.

Acceptance criteria of #57 → scope:

| Criterion | Where |
|---|---|
| A test that fails on today's code: visible, signed in, nothing pending, more than 2.5 idle minutes; the next input fetches | `sync`: "Idle counts as leaving"; task 1.1 |
| PC open and visible, a note written on the phone, back to the PC after 2.5 minutes: the note is there | `sync`: "Idle counts as leaving"; tasks 1.4 and 4.2 |
| Moving the mouse counts | `sync`: "Idle counts as leaving" |
| No request while nobody uses MTF, nor while it is used without a pause and nothing changes | `sync`: "No polling" |
| Changes are sent on leaving, closing or 2.5 idle minutes, not while writing | `sync`: "Leaving sends the Desk" (unchanged), "Idle counts as leaving" |
| The option in Settings → Cuenta, only with a session, on by default | `sync`: "Fetching on arrival is a choice" |
| On: fetches on opening, on returning and after idling | `sync`: "Arriving fetches the Desk" |
| Off: no fetch by itself, Sincronizar ahora fetches, changes still go up, older pending ones included | `sync`: "With the option off, arriving only sends", "Sync now" |
| The first sync with an Account always runs and asks as today | `sync`: "With the option off, arriving only sends" |
| A device setting, not in the Backup or sync | `sync`: "Fetching on arrival is a choice", "What travels" |
| Spanish and English | `sync`: "Sync in both languages" |

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `sync`: adds the option and what an arrival does with it off. Changes "Arriving fetches the Desk" (while the option is on), "Idle counts as leaving" (with or without pending changes; mouse movement and window focus count), "Sync now" (whatever the option says), "No polling" (no request while nobody is there), "What travels" and "Sync in both languages" (the option).

`backup` needs no change: "Export makes a Backup file" already leaves every device setting out.

## Impact

- **Sync**: `src/sync/triggers.ts` (idleness by time of the last input, new inputs) and `src/sync/engine.ts` (an arrival that follows the option).
- **Device setting**: a new key `mtf_fetch_on_arrival` in `src/lib/storage.ts` and `appStore.fetchOnArrival`. No `SCHEMA_VERSION` bump and no migration.
- **UI**: one `Segmented` in `src/account/AccountSection.tsx`; new `es` / `en` strings.
- **Backend**: none. **Dependencies**: none.
- **Docs**: a note in ADR 0012, `GLOSSARY.md` (Sync), KBs `architecture.md`, `storage.md`, `testing.md`, `roadmap.md`, and the local `aprendizaje/sincronizacion.md`.
