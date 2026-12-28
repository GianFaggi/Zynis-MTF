# CLAUDE.md — Zynis MTF

> Project context for Claude Code. Read this file before touching anything.

---

## What is this project?

**MTF — Más Tareas Fáciles** is a Progressive Web App (PWA) under the Zynis brand.
It is a personal notepad shaped like a **desk**: the user writes Cards (text and/or a checklist) and places them freely on one big surface, grouped in soft Areas (Trabajo, Vida, Recordar). Finished Cards go into the **Jar**, which fills up and shows the user how much they got done.

It is built for its author first; other people may use it later.
**The MVP is finished and V2 has started**: #36 added optional accounts on a .NET backend in `api/`; #37 syncs the Desk between an account's devices, per session.
It is **not a calendar and not a to-do app**. It is a notepad that celebrates what you finish.

The approved direction is the clickable mockup [design/mtf-mockup-desk.html](design/mtf-mockup-desk.html). The rejected tabs + grid version, [design/mtf-mockup.html](design/mtf-mockup.html), is kept for reference ([ADR 0001](docs/adr/0001-desk-instead-of-tabs.md)).

---

## Core Rules

- **The Desk never needs a server.** Notes live in the browser (localStorage) behind a storage layer. The **.NET backend** in `api/` (Render + Neon, [ADR 0009](docs/adr/0009-v2-backend-hosting.md)) holds accounts and the synced Desk (#37, [ADR 0012](docs/adr/0012-session-sync-of-opaque-records.md)), but an account is always **optional**: MTF opens and works fully with no account and no connection. With no account MTF makes no request at all except from the Account sheet; with one, sync runs in the background (on arrival, on leaving, never by polling) and never blocks or waits in front of the Desk ([KB/backend/api.md](KB/backend/api.md), [KB/frontend/architecture.md](KB/frontend/architecture.md#sync-37)).
- **Offline first.** Unlike Zynis Pulse, the service worker precaches the whole app: MTF must open with no signal. Fonts are bundled, never loaded from Google Fonts.
- **Sync-ready data.** Every entity has a `uuid` id and `createdAt` / `updatedAt` timestamps from day one, so V2 sync is an addition, not a rewrite.
- **The desk is free.** No tabs, columns or grids that decide where Cards go. Areas are regions of one surface, not containers ([ADR 0001](docs/adr/0001-desk-instead-of-tabs.md)).
- **Positive only.** Wins are counted, never punished: no broken streaks, no guilt messages.
- **Mobile-first, PC equally.** Every gesture must work with touch (press and hold to drag, pinch to zoom) and with mouse/trackpad.
- **No unnecessary libraries.** The stack is defined in [KB/frontend/stack.md](KB/frontend/stack.md). Justify before adding anything new.

## Collaboration Rules

- **Always explain the why.** Before asking the user to make a change, explain the reason behind it: what problem it solves, why it's needed, and what breaks if it's skipped. The user is learning this stack; explain new tools in plain words and point to `aprendizaje/`.
- **Always reference KBs before touching any area.** Before working on any specific area (stack, architecture, backend, desk, design system, storage, PWA, testing, roadmap), read CLAUDE.md first and then the corresponding KB. This is mandatory, not optional.
- **Always keep KBs up to date.** When any decision, pattern, or context changes, update the relevant KB immediately. KBs are always written in English.
- **Mockups are local HTML files** in `design/`, opened in the browser. They are not published as artifacts.

---

## Quick Reference — Knowledge Bases

| Area | File | What it covers |
|------|------|----------------|
| Tech stack | [KB/frontend/stack.md](KB/frontend/stack.md) | All libraries, tools and deployment targets with rationale |
| Architecture | [KB/frontend/architecture.md](KB/frontend/architecture.md) | Data flow, state store, storage layer, V2 sync path |
| Backend API | [KB/backend/api.md](KB/backend/api.md) | .NET 10 API in `api/`: Controllers → Services → DAOs, settings, running it locally, data model, sessions, Google, rate limits |
| Desk | [KB/frontend/desk.md](KB/frontend/desk.md) | World coordinates, pan/zoom, drag, long-press, Areas, the Jar |
| Design system | [KB/frontend/design-system.md](KB/frontend/design-system.md) | Paper tokens, fonts, Area colors, accent reserved for wins |
| Storage | [KB/frontend/storage.md](KB/frontend/storage.md) | localStorage schema, entity shapes, Export / Import backup |
| PWA | [KB/frontend/pwa.md](KB/frontend/pwa.md) | Manifest, full offline precache, install, iOS specifics |
| Testing | [KB/frontend/testing.md](KB/frontend/testing.md) | Vitest + Testing Library vs Playwright, conventions, CI |
| Roadmap | [KB/roadmap.md](KB/roadmap.md) | MVP changes 1–4 (done), V2 (#36 accounts, #37 sync) and the backlog |
| Domain glossary | [GLOSSARY.md](GLOSSARY.md) | Canonical domain terms (Desk, Area, Card, Item, Jar, Win…), updated during `/opsx:propose` when a term appears or sharpens |
| Decisions | [docs/adr/](docs/adr/) | Hard-to-reverse decisions and why they were made |
| Specs | [openspec/specs/](openspec/specs/) | Living behavior specs per capability; changes in progress live in [openspec/changes/](openspec/changes/) |
| Active ticket | [KB/developers/active.md](KB/developers/active.md) | Ticket in progress + postponed ones; closed tickets in [KB/developers/done/](KB/developers/done/) |
| Learning notes | [aprendizaje/index.md](aprendizaje/index.md) | Spanish study guides for each tool in the stack (local only, not in git) |

---

## Development Workflow

Every change follows the same flow as the other Zynis projects:

1. **Ticket** — `/crear-ticket <idea>` (new GitHub issue) or `/select-ticket <n>` (existing one). `/crear-ticket` first explores the idea in the `/opsx:explore` stance (reads KBs, specs and code, asks one focused question at a time, writes nothing), then shows the drafted ticket for a yes/no. Once confirmed it creates the issue in `GianFaggi/Zynis-MTF`, the branch `{type}/{number}-{slug}` from an up-to-date `main`, and fills `KB/developers/active.md`, including an **Exploración** section with the decisions, the out-of-scope items and the open questions.
2. **Propose** — `/opsx:propose`: creates an OpenSpec change named like the branch slug (e.g. `1-fundacion-pwa`) with `proposal.md` (why + scope), delta `specs/`, `design.md` and `tasks.md` in `openspec/changes/<name>/`, starting from the Exploración section in `active.md`. `/opsx:explore` can still be used on its own at any point when the rules are fuzzy. New or sharpened domain terms go to `GLOSSARY.md`, hard-to-reverse decisions to `docs/adr/`. Every proposal states its **"Lo nuevo" line** (ES and EN, plain words, at most 160 characters each), or says it has none and why; `/opsx:apply` adds it to `src/news/entries.ts`, and MTF shows it once after the update ([KB/frontend/pwa.md](KB/frontend/pwa.md#lo-nuevo-58)). The user reviews the artifacts before any code is written.
3. **Implement** — `/opsx:apply`: works through `tasks.md`. Read the relevant KB first; write or update the tests of every change, but do not run them: CI does (see Rules). Locally, only lint and both builds, web and API, with no warnings left unattended; the last step is the security check of the packages (see Rules).
4. **Archive** — on the ticket branch, once every task is done (manual phone checks included): `/opsx:archive` merges the delta specs into `openspec/specs/` and moves the change to `openspec/changes/archive/`. The archive travels with the code, so `main` gets it through the same PR: no direct push, no archive-only PR.
5. **Merge** — the user commits, pushes the ticket branch and opens the PR; it merges once CI is green. The PR carries the code, tests, docs and the archived change with its synced specs.
6. **Close** — after the merge, on an up-to-date `main` (`git checkout main`, `git pull`): `/close-ticket` closes the issue, archives the ticket to `KB/developers/done/NNN-type-slug.md`, empties `active.md`. `/postpone-ticket` parks it under Postponed instead.

Other commands: `/active` (current ticket summary), `/daily-summary`, `/sync-kb`.

**Rules:**
- **The user commits, pushes and opens PRs — never Claude.** Claude may only run `git checkout`, `git pull` and `git branch`.
- **`main` only moves through green PRs.** A GitHub ruleset requires the CI job `check` to pass before merging, with no bypass ([KB/frontend/testing.md](KB/frontend/testing.md#merge-gate)). Code, tests, docs, chores and the OpenSpec archive all go through a PR; never suggest a direct push to `main`.
- **Tests are written here and verified in CI.** Every change adds or updates its tests (Vitest, Playwright, xUnit), but Claude does not run the suites locally unless the user asks; the PR's `check` and `check-api` jobs run them ([KB/frontend/testing.md](KB/frontend/testing.md#who-runs-the-tests)). Never report tests as passing before CI says so: say "written, not run". If CI fails, the fix goes on the same branch.
- **No warnings.** Before handing over any change, run `command npm run lint`, `command npm run build` and `dotnet build api/Mtf.slnx --no-incremental` (both sides always, whichever one changed; without `--no-incremental` an up-to-date project hides its warnings). Fix a warning directly when the fix is simple, whether or not this change caused it. When it is complex (a major version, a behavior change, a risky refactor), do not start it: tell the user what it is, what it risks and what fixing it takes. Fix the cause; never silence a warning (`NoWarn`, `#pragma`, `eslint-disable`) without the user's OK.
- **Security check at the end of every apply.** Run `command npm audit` and `dotnet list api/Mtf.slnx package --vulnerable --include-transitive`, whichever side changed, and tell the user the result, also when it is clean. Apply directly what `command npm audit fix` or a patch / minor version solves, then lint and build again. Never use `--force`: a major version, a downgrade or an `overrides` entry is reported first, with its real risk (does it reach the published app, or only a development tool?). What stays open is listed in [KB/frontend/stack.md](KB/frontend/stack.md#known-vulnerabilities); re-check that list each time.
- **No AI attribution.** Never add `Co-Authored-By: Claude …` trailers or "Generated with Claude Code" footers to commit messages, PR descriptions, or any commit/PR text suggested to the user.
- GitHub issues are written in **Spanish**. Their bodies always go through a temp file with `--body-file` (never `\n` inside the string). Template: `## Objetivo` + `## Criterios de Aceptación` with checkboxes.
- KBs, ADRs, OpenSpec artifacts and code comments are written in **English**. The UI is **Spanish + English**.
- gh executable: `"C:/Program Files/GitHub CLI/gh.exe"`.
- OpenSpec is a global CLI, not a project dependency: `command npm install -g @fission-ai/openspec@latest`. After upgrading it, run `openspec update` to refresh `.claude/commands/opsx/` and `.claude/skills/openspec-*`. Project context for its artifacts lives in [openspec/config.yaml](openspec/config.yaml).
- Package manager is **npm** (`package-lock.json`). The user's shell aliases `npm` to `pnpm` — use `command npm …` so the lockfile stays in sync with CI's `npm ci`.

---

## MVP Goal (done)

The user can:
- Write Cards with a title, free text and an optional checklist
- Place Cards anywhere on the Desk, move them between Areas, pan and zoom, on phone and PC
- Check Items and see a Card become finished
- Drop finished Cards into the Jar and watch it fill up; see **Mis logros** (items checked, cards finished, notes written)
- Use the app in Spanish or English
- Use it fully offline, installed as a PWA
- Export / Import a backup file (the bridge between devices until V2 sync)

## V2

- **#36 Accounts** (optional): email + password with verification and recovery by mail, and Google; sessions that never expire offline and never block the Desk ([ADR 0010](docs/adr/0010-account-sessions.md), [ADR 0011](docs/adr/0011-google-sign-in-handoff.md))
- **#37 Sync**: the Desk between phone and PC, on top of the account, per session: fetched on arrival, sent on leaving, never by polling ([ADR 0012](docs/adr/0012-session-sync-of-opaque-records.md))

---

## Stack Summary

React + TypeScript + Vite · Tailwind CSS v4 · @use-gesture/react · Zustand · vite-plugin-pwa · localStorage · lucide-react · @fontsource
Dev: Vitest + Testing Library + jsdom · Playwright · ESLint · GitHub Actions CI · Vercel (production at `https://mtf.zynis.com.ar`, [ADR 0008](docs/adr/0008-own-address.md))
Backend (`api/`): .NET 10 Web API · EF Core + Npgsql on Postgres 17 · JWT bearer · BCrypt.Net-Next · Google.Apis.Auth · Resend · Docker · xUnit + Testcontainers · Render Free + Neon Free at `https://api.mtf.zynis.com.ar` ([ADR 0009](docs/adr/0009-v2-backend-hosting.md), [KB/backend/api.md](KB/backend/api.md))

Full details → [KB/frontend/stack.md](KB/frontend/stack.md)
