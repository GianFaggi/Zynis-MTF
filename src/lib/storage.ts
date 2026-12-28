import { DEFAULT_PENS, INK_MAX_SIZE, INK_MIN_SIZE } from '../ink/constants'
import type { InkStyle, Language, MtfData, Pens, SavedArrangement, StoredSession, SyncState, Theme } from '../types'

// The only module that touches localStorage (KB/frontend/storage.md, ADR 0004).
// Every access is wrapped: if the browser refuses storage (blocked, private mode,
// quota), MTF logs a warning and keeps working with its in-memory state.

export const SCHEMA_VERSION = 1

export const DATA_KEY = 'mtf_data'
export const LANGUAGE_KEY = 'mtf_language'
export const THEME_KEY = 'mtf_theme'
export const WELCOME_PLACED_KEY = 'mtf_welcome_placed'
export const INSTALL_NUDGE_SEEN_KEY = 'mtf_install_nudge_seen'
export const NEWS_SEEN_KEY = 'mtf_news_seen'
export const ARRANGEMENT_KEY = 'mtf_arrangement'
export const AREA_JARS_KEY = 'mtf_area_jars'
export const HANDWRITING_KEY = 'mtf_handwriting'
export const PENS_KEY = 'mtf_pens'
export const FETCH_ON_ARRIVAL_KEY = 'mtf_fetch_on_arrival'
export const SESSION_KEY = 'mtf_session'
export const RECOVERY_KEY_PREFIX = 'mtf_data_recovery_'
export const SYNC_KEY = 'mtf_sync'
export const REPLACED_KEY_PREFIX = 'mtf_data_replaced_'

type Migration = (doc: Record<string, unknown>) => Record<string, unknown>

/** A parsed `mtf_data` whose shape has been checked (see `isDocument`). */
type StoredDocument = Record<string, unknown> & { schemaVersion: number }

/**
 * `migrations[v]` turns a version `v` document into a version `v + 1` one.
 * Empty at v1; the first schema change adds `1: (doc) => ...` and bumps SCHEMA_VERSION.
 */
const migrations: Record<number, Migration> = {}

export function emptyData(): MtfData {
  return { schemaVersion: SCHEMA_VERSION, areas: [], cards: [], events: [] }
}

export type UpgradeResult = { ok: true; data: MtfData } | { ok: false; reason: 'shape' | 'newer' | 'migration' }

/**
 * Checks a parsed document's outer shape and migrates it to the current version: the
 * one migration path, shared by `loadData()` and Import (ADR 0006), so a stored document
 * and a Backup can never be upgraded differently. The entities inside the lists are not
 * checked here. `steps` and `target` are only passed by tests.
 */
export function upgradeDocument(doc: unknown, steps = migrations, target = SCHEMA_VERSION): UpgradeResult {
  if (!isDocument(doc)) return { ok: false, reason: 'shape' }
  if (doc.schemaVersion > target) return { ok: false, reason: 'newer' }
  try {
    const migrated = migrate(doc, steps, target)
    if (!isDocument(migrated)) return { ok: false, reason: 'migration' }
    return { ok: true, data: migrated as unknown as MtfData }
  } catch (error) {
    console.warn('[storage] migration failed:', error)
    return { ok: false, reason: 'migration' }
  }
}

const recoveryReasons: Record<Extract<UpgradeResult, { ok: false }>['reason'], string> = {
  shape: 'stored data has the wrong shape',
  newer: `stored data has a schema version newer than ${SCHEMA_VERSION}`,
  migration: 'stored data could not be migrated',
}

export function loadData(): MtfData {
  const raw = read(DATA_KEY)
  if (raw === null) return emptyData()

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return recover(raw, 'stored data is not valid JSON')
  }

  const result = upgradeDocument(parsed)
  // The document and its lists are checked; the entities inside were written by MTF itself.
  return result.ok ? result.data : recover(raw, recoveryReasons[result.reason])
}

export function saveData(data: MtfData): void {
  write(DATA_KEY, JSON.stringify(data))
}

export function loadLanguage(): Language | null {
  const value = read(LANGUAGE_KEY)
  return value === 'es' || value === 'en' ? value : null
}

export function saveLanguage(language: Language): void {
  write(LANGUAGE_KEY, language)
}

export function loadTheme(): Theme | null {
  const value = read(THEME_KEY)
  return value === 'system' || value === 'light' || value === 'dark' ? value : null
}

export function saveTheme(theme: Theme): void {
  write(THEME_KEY, theme)
}

/** "Mi disposición" on this device; `null` when nothing was saved or the stored value is damaged. */
export function loadArrangement(): SavedArrangement | null {
  const raw = read(ARRANGEMENT_KEY)
  if (raw === null) return null
  try {
    const value: unknown = JSON.parse(raw)
    return isArrangement(value) ? value : null
  } catch {
    return null
  }
}

export function saveArrangement(arrangement: SavedArrangement): void {
  write(ARRANGEMENT_KEY, JSON.stringify(arrangement))
}

/** Whether "Frasco por área" is on on this device (#19); off unless `'1'` was stored. */
export function loadAreaJars(): boolean {
  return read(AREA_JARS_KEY) === '1'
}

export function saveAreaJars(on: boolean): void {
  write(AREA_JARS_KEY, on ? '1' : '0')
}

/** Whether "Escritura a mano" is on on this device (#47); off unless `'1'` was stored. */
export function loadHandwriting(): boolean {
  return read(HANDWRITING_KEY) === '1'
}

export function saveHandwriting(on: boolean): void {
  write(HANDWRITING_KEY, on ? '1' : '0')
}

/**
 * The handwriting box's four pens and the chosen one (#51). Missing, unparseable, refused or
 * malformed in any part reads as `DEFAULT_PENS`, never throwing. Tinta's color is always `null`,
 * whatever is stored: it follows the theme.
 */
export function loadPens(): Pens {
  const raw = read(PENS_KEY)
  if (raw === null) return DEFAULT_PENS
  try {
    const value: unknown = JSON.parse(raw)
    if (!isPens(value)) return DEFAULT_PENS
    const [ink, second, third, fourth] = value.pens
    const own = (pen: InkStyle): InkStyle => ({ color: pen.color!.toLowerCase(), size: pen.size })
    return { chosen: value.chosen, pens: [{ color: null, size: ink.size }, own(second), own(third), own(fourth)] }
  } catch {
    return DEFAULT_PENS
  }
}

export function savePens(pens: Pens): void {
  write(PENS_KEY, JSON.stringify(pens))
}

/** Whether "Traer lo nuevo al entrar" is on on this device (#57); on unless `'0'` was stored. */
export function loadFetchOnArrival(): boolean {
  return read(FETCH_ON_ARRIVAL_KEY) !== '0'
}

export function saveFetchOnArrival(on: boolean): void {
  write(FETCH_ON_ARRIVAL_KEY, on ? '1' : '0')
}

/** Whether MTF already placed this device's Welcome Card (#20). A device setting, like the theme: never in the Backup. */
export function loadWelcomePlaced(): boolean {
  return read(WELCOME_PLACED_KEY) === '1'
}

export function saveWelcomePlaced(): void {
  write(WELCOME_PLACED_KEY, '1')
}

/** Whether the install nudge was shown and answered (or MTF was installed) on this device. */
export function loadInstallNudgeSeen(): boolean {
  return read(INSTALL_NUDGE_SEEN_KEY) === '1'
}

export function saveInstallNudgeSeen(): void {
  write(INSTALL_NUDGE_SEEN_KEY, '1')
}

/** The highest News id this device has seen (#58); `null` when unset, damaged or refused. */
export function loadNewsSeen(): number | null {
  const raw = read(NEWS_SEEN_KEY)
  return raw !== null && /^\d+$/.test(raw) ? Number(raw) : null
}

/** Never lowers the stored id, so going back to an earlier deploy cannot make old News return. */
export function saveNewsSeen(id: number): void {
  const seen = loadNewsSeen()
  if (seen === null || id > seen) write(NEWS_SEEN_KEY, String(id))
}

/**
 * The account signed in on this device (#36); `null` when signed out, or when the stored value
 * is damaged or storage refuses to read. Read at each use, never cached, so tabs share one session.
 */
export function loadSession(): StoredSession | null {
  const raw = read(SESSION_KEY)
  if (raw === null) return null
  try {
    const value: unknown = JSON.parse(raw)
    return isSession(value) ? { refreshToken: value.refreshToken, email: value.email } : null
  } catch {
    return null
  }
}

export function saveSession(session: StoredSession): void {
  write(SESSION_KEY, JSON.stringify({ refreshToken: session.refreshToken, email: session.email }))
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch (error) {
    console.warn(`[storage] could not remove "${SESSION_KEY}":`, error)
  }
}

/** A device that never synced: no owner, so nothing is recorded until a first sign-in. */
export function emptySync(): SyncState {
  return { owner: null, cursor: 0, pending: {}, held: [], claim: null, lastSyncAt: null }
}

/**
 * This device's sync state (#37). Missing, damaged or unreadable reads as never synced, so the next
 * sync runs the first sign-in rule instead of trusting a broken cursor.
 */
export function loadSync(): SyncState {
  const raw = read(SYNC_KEY)
  if (raw === null) return emptySync()
  try {
    const value: unknown = JSON.parse(raw)
    return isSyncState(value) ? value : emptySync()
  } catch {
    return emptySync()
  }
}

/** Never throws: a refused write is logged, and the next push still reads the current `data`. */
export function saveSync(state: SyncState): void {
  write(SYNC_KEY, JSON.stringify(state))
}

/**
 * Keeps this device's Desk before the Account's replaces it (#37, "Recuperar el escritorio anterior").
 * One copy is enough: older ones are removed. False when it does not fit, even after removing them,
 * so the caller can ask for an Export first.
 */
export function saveReplaced(data: MtfData, now: number): boolean {
  const key = `${REPLACED_KEY_PREFIX}${now}`
  const value = JSON.stringify(data)
  let saved = tryWrite(key, value)
  if (!saved) {
    // An older copy may be what fills the quota; it is replaced anyway.
    removeReplaced((other) => other !== key)
    saved = tryWrite(key, value)
  }
  if (saved) removeReplaced((other) => other !== key)
  return saved
}

/** The newest replaced Desk and when it was kept; `null` when there is none or it cannot be read. */
export function loadReplaced(): { at: number; data: MtfData } | null {
  const newest = replacedKeys().sort((a, b) => b.at - a.at)[0]
  if (!newest) return null
  const raw = read(newest.key)
  if (raw === null) return null
  try {
    const result = upgradeDocument(JSON.parse(raw))
    return result.ok ? { at: newest.at, data: result.data } : null
  } catch {
    return null
  }
}

export function clearReplaced(): void {
  removeReplaced(() => true)
}

function replacedKeys(): { key: string; at: number }[] {
  const found: { key: string; at: number }[] = []
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index)
      if (!key?.startsWith(REPLACED_KEY_PREFIX)) continue
      const at = Number(key.slice(REPLACED_KEY_PREFIX.length))
      if (Number.isFinite(at)) found.push({ key, at })
    }
  } catch (error) {
    console.warn('[storage] could not list the replaced desks:', error)
  }
  return found
}

function removeReplaced(which: (key: string) => boolean): void {
  for (const { key } of replacedKeys()) {
    if (!which(key)) continue
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.warn(`[storage] could not remove "${key}":`, error)
    }
  }
}

/**
 * Asks the browser not to evict MTF's storage under pressure. Silent: does nothing
 * without the API or when already persistent, and only logs a refusal or a failure.
 */
export async function requestPersistentStorage(): Promise<void> {
  try {
    const storage = navigator.storage
    if (!storage?.persist || !storage.persisted) return
    if (await storage.persisted()) return
    await storage.persist()
  } catch (error) {
    console.warn('[storage] could not ask for persistent storage:', error)
  }
}

/** Runs `steps[v]` from the document's version up to `target`, one version at a time. */
export function migrate(
  doc: StoredDocument,
  steps: Record<number, Migration>,
  target: number,
): Record<string, unknown> {
  let current: Record<string, unknown> = doc
  for (let version = doc.schemaVersion; version < target; version++) {
    const step = steps[version]
    if (!step) throw new Error(`no migration from schema version ${version}`)
    current = { ...step(current), schemaVersion: version + 1 }
  }
  return current
}

function isDocument(value: unknown): value is StoredDocument {
  return (
    isRecord(value) &&
    typeof value.schemaVersion === 'number' &&
    Number.isInteger(value.schemaVersion) &&
    value.schemaVersion >= 1 &&
    Array.isArray(value.areas) &&
    Array.isArray(value.cards) &&
    Array.isArray(value.events)
  )
}

function isArrangement(value: unknown): value is SavedArrangement {
  if (!isRecord(value) || !isRecord(value.rects) || !Number.isFinite(value.savedAt)) return false
  return Object.values(value.rects).every(
    (rect) => isRecord(rect) && (['x', 'y', 'w', 'h'] as const).every((side) => Number.isFinite(rect[side])),
  )
}

/** A pen width: a whole number within the stroke bounds. */
function isPenSize(size: unknown): boolean {
  return Number.isInteger(size) && (size as number) >= INK_MIN_SIZE && (size as number) <= INK_MAX_SIZE
}

/** Four pens with valid widths, pens 2–4 with a `#rrggbb` color, and `chosen` one of them. Tinta's stored color is not checked: it is ignored. */
function isPens(value: unknown): value is Pens {
  if (!isRecord(value) || !Array.isArray(value.pens) || value.pens.length !== 4) return false
  if (!(Number.isInteger(value.chosen) && (value.chosen as number) >= 0 && (value.chosen as number) <= 3)) return false
  return value.pens.every(
    (pen, index) =>
      isRecord(pen) &&
      isPenSize(pen.size) &&
      (index === 0 || (typeof pen.color === 'string' && /^#[0-9a-f]{6}$/i.test(pen.color))),
  )
}

function isSession(value: unknown): value is StoredSession {
  return (
    isRecord(value) &&
    typeof value.refreshToken === 'string' &&
    value.refreshToken !== '' &&
    typeof value.email === 'string' &&
    value.email !== ''
  )
}

function isSyncState(value: unknown): value is SyncState {
  return (
    isRecord(value) &&
    (value.owner === null || (typeof value.owner === 'string' && value.owner !== '')) &&
    Number.isInteger(value.cursor) &&
    (value.cursor as number) >= 0 &&
    isRecord(value.pending) &&
    Object.values(value.pending).every((entry) => isRecord(entry) && Number.isFinite(entry.at)) &&
    Array.isArray(value.held) &&
    (value.claim === null || Number.isFinite(value.claim)) &&
    (value.lastSyncAt === null || Number.isFinite(value.lastSyncAt))
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Keeps the unreadable text under its own key, then starts from an empty document. */
function recover(raw: string, reason: string): MtfData {
  const key = `${RECOVERY_KEY_PREFIX}${Date.now()}`
  console.warn(`[storage] ${reason}; kept a copy in "${key}" and started empty.`)
  write(key, raw)
  return emptyData()
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch (error) {
    console.warn(`[storage] could not read "${key}":`, error)
    return null
  }
}

function write(key: string, value: string): void {
  tryWrite(key, value)
}

function tryWrite(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch (error) {
    console.warn(`[storage] could not write "${key}":`, error)
    return false
  }
}
