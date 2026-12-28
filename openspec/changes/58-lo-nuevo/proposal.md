# Proposal

## Why

MTF updates in silence: a new version downloads in the background and starts on a later launch, and nothing tells the user what changed (#58). Two changes they can notice are already out (#57, coming back to another device; #56, joining notes), and nobody who does not read the repository knows about them.

## What Changes

- **A short notice, "Lo nuevo en MTF"** (EN "What's new in MTF"), on the first launch of a version that brings something noticeable. One or two plain sentences per novelty, no version numbers, and one button: "Entendido" (EN "Got it").
  - It sits at the top, under the wordmark. The Desk keeps working around it.
  - Versions the user skipped are told together, newest first, in the same notice.
  - "Entendido" closes it for good on that device. Until then it returns on each launch.
  - A version with nothing to tell shows nothing.
- **A brand-new device never sees it**: it gets the Welcome Card. A device that already used MTF sees it.
- **The first notice tells two novelties**: joining notes (#56), to everyone, and coming back to another device (#57), only to a device with a signed-in Account, since it means nothing without one. The issue names only #57; #56 merged before this change and has its line ready. Confirmed with the user on 2026-12-28.
- **Settings gets a "Lo nuevo en MTF" section** with the last three messages, to read them again.
- **One notice at a time**: the install nudge waits while this one is showing, and an open sheet or dialog stays in front of it.
- **Workflow**: from now on every proposal states its "Lo nuevo" line, in Spanish and English, or says it has none.

The first two lines:

| | ES | EN |
|---|---|---|
| #57, signed in only | Volvés a tu otro dispositivo y lo que escribiste ya está ahí, sin tocar nada. | Go back to your other device and what you wrote is already there, with nothing to tap. |
| #56 | Ahora podés unir notas que van juntas, aunque estén en áreas distintas. Tocá el clip de abajo, elegí las notas y ponele un nombre. | You can now join notes that go together, even in different areas. Tap the clip below, choose the notes and give them a name. |

**This change's own "Lo nuevo" line**: none. The notice introduces itself by appearing.

Out of scope:
- Telling the user that a version is ready, or asking them to reload: updates stay silent.
- System notifications or mails.
- Novelties older than #57.
- Images, links or "show me" buttons in the notice.

Acceptance criteria of #58 → scope:

| Criterion | Where |
|---|---|
| The notice on the first launch of a version with something to tell; plain words, no version numbers | `whats-new`: "Notice after an update", "Plain and short" |
| It does not cover or block the Desk | `whats-new`: "The Desk stays usable" |
| "Entendido" closes it for good on that device | `whats-new`: "Closed once per device" |
| A version with nothing visible shows nothing | `whats-new`: "Notice after an update" |
| Skipped versions, all in one notice | `whats-new`: "Skipped versions together" |
| Not on the first ever launch | `whats-new`: "Not on a new device" |
| A device already in use sees the first message | `whats-new`: "Not on a new device" |
| A "Lo nuevo" row in Settings with the last messages | `whats-new`: "Read it again in Settings" |
| Works offline and with no Account, no request | `whats-new`: "No connection needed" |
| What was seen belongs to the device: not in the Backup or sync | `whats-new`: "What was seen stays on the device"; `sync`: "What travels" |
| Spanish and English | `whats-new`: "Plain and short" |
| Every proposal defines its line, written in CLAUDE.md and the OpenSpec configuration | Workflow, not app behavior: task 4.1 |

## Capabilities

### New Capabilities
- `whats-new`: how MTF tells the user, once per device and in plain words, what a new version brought, and where to read it again.

### Modified Capabilities
- `sync`: "What travels" adds what the device has already seen to the settings that stay on each device.

`backup` needs no change: "Export makes a Backup file" already leaves device settings and dismissed hints out. `pwa-offline` needs none either: "Silent updates" still holds, since the notice asks nothing and comes after the update.

## Impact

- **New module** `src/news/`: the list of novelties, what to show at launch, the notice and the Settings section.
- **Device setting**: a new key `mtf_news_seen` in `src/lib/storage.ts`. No `SCHEMA_VERSION` bump and no migration.
- **Wiring**: `src/main.tsx` (before the Welcome Card is placed) and `src/App.tsx`. New `es` / `en` strings.
- **Tests**: the Playwright helpers mark the novelties as seen, so no other test meets the notice.
- **Backend**: none. **Dependencies**: none.
- **Docs**: `CLAUDE.md`, `openspec/config.yaml`, `GLOSSARY.md` and the KBs `pwa.md`, `storage.md`, `architecture.md`, `design-system.md`, `testing.md` and `roadmap.md`.
