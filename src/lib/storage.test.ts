import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PENS } from '../ink/constants'
import type { MtfData, Pens, SyncState } from '../types'
import {
  AREA_JARS_KEY,
  ARRANGEMENT_KEY,
  DATA_KEY,
  FETCH_ON_ARRIVAL_KEY,
  HANDWRITING_KEY,
  PENS_KEY,
  INSTALL_NUDGE_SEEN_KEY,
  LANGUAGE_KEY,
  RECOVERY_KEY_PREFIX,
  REPLACED_KEY_PREFIX,
  SYNC_KEY,
  clearReplaced,
  emptySync,
  loadReplaced,
  loadSync,
  saveReplaced,
  saveSync,
  SCHEMA_VERSION,
  SESSION_KEY,
  THEME_KEY,
  NEWS_SEEN_KEY,
  WELCOME_PLACED_KEY,
  emptyData,
  loadAreaJars,
  loadArrangement,
  loadData,
  clearSession,
  loadFetchOnArrival,
  loadHandwriting,
  loadPens,
  loadInstallNudgeSeen,
  loadLanguage,
  loadNewsSeen,
  loadSession,
  loadTheme,
  loadWelcomePlaced,
  migrate,
  requestPersistentStorage,
  saveAreaJars,
  saveArrangement,
  saveData,
  saveFetchOnArrival,
  saveHandwriting,
  savePens,
  saveInstallNudgeSeen,
  saveLanguage,
  saveNewsSeen,
  saveSession,
  saveTheme,
  saveWelcomePlaced,
  upgradeDocument,
} from './storage'

const sample: MtfData = {
  schemaVersion: SCHEMA_VERSION,
  areas: [
    {
      id: 'a1',
      key: 'work',
      color: 'sage',
      rect: { x: 80, y: 120, w: 980, h: 1000 },
      createdAt: 1,
      updatedAt: 2,
    },
  ],
  cards: [
    {
      id: 'c1',
      areaId: 'a1',
      title: 'Viaje a Córdoba',
      body: 'Llevar abrigo',
      items: [{ id: 'i1', text: 'Pasajes', done: true, createdAt: 1, updatedAt: 3 }],
      pinned: false,
      position: { x: 100, y: 200, tilt: -1.5, z: 1 },
      jarredAt: null,
      createdAt: 1,
      updatedAt: 3,
    },
  ],
  events: [{ id: 'e1', type: 'item', at: 3, cardId: 'c1', itemId: 'i1', title: 'Pasajes', areaId: 'a1' }],
}

function recoveryEntries() {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(RECOVERY_KEY_PREFIX))
    .map((key) => ({ key, value: localStorage.getItem(key) }))
}

describe('storage', () => {
  let warn: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('starts from an empty current-version document when nothing is stored', () => {
    expect(loadData()).toEqual({ schemaVersion: SCHEMA_VERSION, areas: [], cards: [], events: [] })
    expect(warn).not.toHaveBeenCalled()
  })

  it('reads back exactly what it saved', () => {
    saveData(sample)
    expect(JSON.parse(localStorage.getItem(DATA_KEY)!)).toEqual(sample)
    expect(loadData()).toEqual(sample)
  })

  it('loads a current-version document unchanged and makes no recovery copy', () => {
    localStorage.setItem(DATA_KEY, JSON.stringify(sample))
    expect(loadData()).toEqual(sample)
    expect(recoveryEntries()).toEqual([])
  })

  it('keeps invalid JSON in a recovery key and starts empty', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(1_760_000_000_000)
    localStorage.setItem(DATA_KEY, '{not json')

    expect(loadData()).toEqual(emptyData())
    expect(recoveryEntries()).toEqual([{ key: 'mtf_data_recovery_1760000000000', value: '{not json' }])
    expect(localStorage.getItem(DATA_KEY)).toBe('{not json')
    vi.useRealTimers()
  })

  it.each([
    ['an array', '[]'],
    ['a string', '"hola"'],
    ['null', 'null'],
    ['no schemaVersion', JSON.stringify({ areas: [], cards: [], events: [] })],
    ['a non-number schemaVersion', JSON.stringify({ ...sample, schemaVersion: '1' })],
    ['cards not a list', JSON.stringify({ ...sample, cards: {} })],
    ['events missing', JSON.stringify({ schemaVersion: 1, areas: [], cards: [] })],
  ])('keeps a document with the wrong shape (%s) in a recovery key', (_, raw) => {
    localStorage.setItem(DATA_KEY, raw)
    expect(loadData()).toEqual(emptyData())
    expect(recoveryEntries().map((entry) => entry.value)).toEqual([raw])
  })

  it('keeps a document from a newer schema version in a recovery key', () => {
    const raw = JSON.stringify({ ...sample, schemaVersion: SCHEMA_VERSION + 1 })
    localStorage.setItem(DATA_KEY, raw)
    expect(loadData()).toEqual(emptyData())
    expect(recoveryEntries().map((entry) => entry.value)).toEqual([raw])
  })

  it('does not throw when localStorage refuses to read or write', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(loadData()).toEqual(emptyData())
    expect(loadLanguage()).toBeNull()
    expect(loadTheme()).toBeNull()
    expect(loadWelcomePlaced()).toBe(false)
    expect(loadArrangement()).toBeNull()
    expect(() => saveData(sample)).not.toThrow()
    expect(() => saveArrangement({ rects: {}, savedAt: 1 })).not.toThrow()
    expect(() => saveLanguage('en')).not.toThrow()
    expect(() => saveTheme('dark')).not.toThrow()
    expect(() => saveWelcomePlaced()).not.toThrow()
    expect(warn).toHaveBeenCalled()
  })

  it("remembers that the Welcome Card was placed, and reads anything but '1' as not placed", () => {
    expect(loadWelcomePlaced()).toBe(false)
    saveWelcomePlaced()
    expect(localStorage.getItem(WELCOME_PLACED_KEY)).toBe('1')
    expect(loadWelcomePlaced()).toBe(true)
    localStorage.setItem(WELCOME_PLACED_KEY, 'true')
    expect(loadWelcomePlaced()).toBe(false)
  })

  it('reads the Welcome Card as not placed when storage refuses to read', () => {
    localStorage.setItem(WELCOME_PLACED_KEY, '1')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(loadWelcomePlaced()).toBe(false)
  })

  it('stores and reads the language', () => {
    expect(loadLanguage()).toBeNull()
    saveLanguage('en')
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('en')
    expect(loadLanguage()).toBe('en')
  })

  it('ignores an unknown stored language', () => {
    localStorage.setItem(LANGUAGE_KEY, 'fr')
    expect(loadLanguage()).toBeNull()
  })

  it.each(['system', 'light', 'dark'] as const)('stores and reads the theme %s', (theme) => {
    saveTheme(theme)
    expect(localStorage.getItem(THEME_KEY)).toBe(theme)
    expect(loadTheme()).toBe(theme)
  })

  it('reads no theme when unset or unknown', () => {
    expect(loadTheme()).toBeNull()
    localStorage.setItem(THEME_KEY, 'sepia')
    expect(loadTheme()).toBeNull()
  })
})

describe('migrate', () => {
  const steps = {
    1: (doc: Record<string, unknown>) => ({ ...doc, renamed: doc.old, old: undefined }),
    2: (doc: Record<string, unknown>) => ({ ...doc, added: true }),
  }

  it('runs every step from the stored version up to the target, in order', () => {
    const result = migrate({ schemaVersion: 1, old: 'x', areas: [], cards: [], events: [] }, steps, 3)
    expect(result).toMatchObject({ schemaVersion: 3, renamed: 'x', added: true })
  })

  it('leaves a document already at the target untouched', () => {
    const doc = { schemaVersion: 3, areas: [] }
    expect(migrate(doc, steps, 3)).toBe(doc)
  })

  it('throws when a step is missing, so loadData can keep a recovery copy', () => {
    expect(() => migrate({ schemaVersion: 1 }, {}, 2)).toThrow(/no migration from schema version 1/)
  })
})

describe('saved arrangement', () => {
  const arrangement = {
    rects: { a1: { x: 80, y: 120, w: 980, h: 1000 }, a2: { x: 1140, y: 120, w: 600, h: 700 } },
    savedAt: 1_760_000_000_000,
  }

  it('reads back what it saved, under its own device key', () => {
    expect(loadArrangement()).toBeNull()
    saveArrangement(arrangement)
    expect(JSON.parse(localStorage.getItem(ARRANGEMENT_KEY)!)).toEqual(arrangement)
    expect(loadArrangement()).toEqual(arrangement)
  })

  it.each([
    ['invalid JSON', '{not json'],
    ['an array', '[]'],
    ['a string', '"Fila"'],
    ['null', 'null'],
    ['no rects', JSON.stringify({ savedAt: 1 })],
    ['rects as a list', JSON.stringify({ rects: [], savedAt: 1 })],
    ['no savedAt', JSON.stringify({ rects: arrangement.rects })],
    ['a rect that is not an object', JSON.stringify({ rects: { a1: 7 }, savedAt: 1 })],
    ['a rect with a missing side', JSON.stringify({ rects: { a1: { x: 80, y: 120, w: 980 } }, savedAt: 1 })],
    ['a rect with a non-finite number', JSON.stringify({ rects: { a1: { x: 80, y: 120, w: 980, h: null } }, savedAt: 1 })],
    ['a rect with a string', JSON.stringify({ rects: { a1: { x: '80', y: 120, w: 980, h: 1000 } }, savedAt: 1 })],
  ])('reads nothing saved from a damaged value (%s), without throwing', (_, raw) => {
    localStorage.setItem(ARRANGEMENT_KEY, raw)
    expect(loadArrangement()).toBeNull()
  })
})

describe('install nudge flag', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('remembers that the install nudge was seen', () => {
    expect(loadInstallNudgeSeen()).toBe(false)
    saveInstallNudgeSeen()
    expect(localStorage.getItem(INSTALL_NUDGE_SEEN_KEY)).toBe('1')
    expect(loadInstallNudgeSeen()).toBe(true)
  })

  it('reads as not seen when storage refuses to read', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem(INSTALL_NUDGE_SEEN_KEY, '1')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(loadInstallNudgeSeen()).toBe(false)
  })
})

describe('News marker (#58)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('is null until saved, then reads back', () => {
    expect(loadNewsSeen()).toBeNull()
    saveNewsSeen(2)
    expect(localStorage.getItem(NEWS_SEEN_KEY)).toBe('2')
    expect(loadNewsSeen()).toBe(2)
  })

  it('goes up and never down', () => {
    saveNewsSeen(5)
    saveNewsSeen(3)
    expect(loadNewsSeen()).toBe(5)
    saveNewsSeen(6)
    expect(loadNewsSeen()).toBe(6)
  })

  it.each(['', 'abc', '-1', '1.5', '2 '])('reads a damaged value (%j) as null, and a save replaces it', (stored) => {
    localStorage.setItem(NEWS_SEEN_KEY, stored)
    expect(loadNewsSeen()).toBeNull()
    saveNewsSeen(1)
    expect(loadNewsSeen()).toBe(1)
  })

  it('reads as null when storage refuses to read', () => {
    localStorage.setItem(NEWS_SEEN_KEY, '2')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(loadNewsSeen()).toBeNull()
  })
})

describe('requestPersistentStorage', () => {
  /** jsdom has no `navigator.storage`: each test puts its own in place. */
  function stubStorage(storage: Partial<StorageManager> | undefined) {
    Object.defineProperty(navigator, 'storage', { value: storage, configurable: true })
  }

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'storage')
    vi.restoreAllMocks()
  })

  it('does nothing without the API', async () => {
    stubStorage(undefined)
    await expect(requestPersistentStorage()).resolves.toBeUndefined()
  })

  it('does not ask when the storage is already persistent', async () => {
    const persist = vi.fn(async () => true)
    stubStorage({ persisted: async () => true, persist })
    await requestPersistentStorage()
    expect(persist).not.toHaveBeenCalled()
  })

  it('asks once when the storage is not persistent yet', async () => {
    const persist = vi.fn(async () => false)
    stubStorage({ persisted: async () => false, persist })
    await requestPersistentStorage()
    expect(persist).toHaveBeenCalledTimes(1)
  })

  it('does not throw when the request fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    stubStorage({ persisted: async () => false, persist: () => Promise.reject(new Error('denied')) })
    await expect(requestPersistentStorage()).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalled()
  })
})

describe('upgradeDocument', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns a current-version document as it is', () => {
    expect(upgradeDocument(sample)).toEqual({ ok: true, data: sample })
  })

  it.each([
    ['not an object', 'hola'],
    ['null', null],
    ['no schemaVersion', { areas: [], cards: [], events: [] }],
    ['cards not a list', { ...sample, cards: {} }],
  ])('refuses the wrong shape (%s)', (_, doc) => {
    expect(upgradeDocument(doc)).toEqual({ ok: false, reason: 'shape' })
  })

  it('refuses a document from a newer schema version', () => {
    expect(upgradeDocument({ ...sample, schemaVersion: SCHEMA_VERSION + 1 })).toEqual({ ok: false, reason: 'newer' })
  })

  it('upgrades an older version through the migration steps', () => {
    const steps = { 1: (doc: Record<string, unknown>) => ({ ...doc, upgraded: true }) }
    expect(upgradeDocument(sample, steps, 2)).toEqual({ ok: true, data: { ...sample, schemaVersion: 2, upgraded: true } })
  })

  it('reports a missing or failing step, or one that breaks the shape, as a migration failure', () => {
    const failing = {
      1: () => {
        throw new Error('boom')
      },
    }
    const breaking = { 1: (doc: Record<string, unknown>) => ({ ...doc, cards: null }) }
    expect(upgradeDocument(sample, {}, 2)).toEqual({ ok: false, reason: 'migration' })
    expect(upgradeDocument(sample, failing, 2)).toEqual({ ok: false, reason: 'migration' })
    expect(upgradeDocument(sample, breaking, 2)).toEqual({ ok: false, reason: 'migration' })
  })
})

describe('Area Jars setting', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("is on only when '1' is stored", () => {
    expect(loadAreaJars()).toBe(false)
    saveAreaJars(true)
    expect(localStorage.getItem(AREA_JARS_KEY)).toBe('1')
    expect(loadAreaJars()).toBe(true)
    saveAreaJars(false)
    expect(localStorage.getItem(AREA_JARS_KEY)).toBe('0')
    expect(loadAreaJars()).toBe(false)
    localStorage.setItem(AREA_JARS_KEY, 'yes')
    expect(loadAreaJars()).toBe(false)
  })

  it('reads as off when storage refuses to read', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem(AREA_JARS_KEY, '1')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(loadAreaJars()).toBe(false)
  })
})

describe('Handwriting setting', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("is on only when '1' is stored", () => {
    expect(loadHandwriting()).toBe(false)
    saveHandwriting(true)
    expect(localStorage.getItem(HANDWRITING_KEY)).toBe('1')
    expect(loadHandwriting()).toBe(true)
    saveHandwriting(false)
    expect(localStorage.getItem(HANDWRITING_KEY)).toBe('0')
    expect(loadHandwriting()).toBe(false)
    localStorage.setItem(HANDWRITING_KEY, 'true')
    expect(loadHandwriting()).toBe(false)
  })

  it('reads as off when storage refuses to read, without throwing', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem(HANDWRITING_KEY, '1')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(() => loadHandwriting()).not.toThrow()
    expect(loadHandwriting()).toBe(false)
  })
})

describe('Fetch on arrival setting (#57)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("is on unless '0' is stored", () => {
    expect(loadFetchOnArrival()).toBe(true)
    saveFetchOnArrival(false)
    expect(localStorage.getItem(FETCH_ON_ARRIVAL_KEY)).toBe('0')
    expect(loadFetchOnArrival()).toBe(false)
    saveFetchOnArrival(true)
    expect(localStorage.getItem(FETCH_ON_ARRIVAL_KEY)).toBe('1')
    expect(loadFetchOnArrival()).toBe(true)
    localStorage.setItem(FETCH_ON_ARRIVAL_KEY, 'false')
    expect(loadFetchOnArrival()).toBe(true)
  })

  it('reads as on when storage refuses to read, without throwing', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem(FETCH_ON_ARRIVAL_KEY, '0')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(loadFetchOnArrival()).toBe(true)
  })
})

describe('pens (#51)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const edited: Pens = {
    chosen: 2,
    pens: [
      { color: null, size: 12 },
      { color: '#123456', size: 4 },
      { color: '#d0443a', size: 7 },
      { color: '#2f9a5e', size: 12 },
    ],
  }

  it('are the defaults until saved, then read back as saved', () => {
    expect(loadPens()).toEqual(DEFAULT_PENS)
    savePens(edited)
    expect(JSON.parse(localStorage.getItem(PENS_KEY)!)).toEqual(edited)
    expect(loadPens()).toEqual(edited)
  })

  it('ignores a stored Tinta color: Tinta always follows the theme', () => {
    localStorage.setItem(PENS_KEY, JSON.stringify({ ...edited, pens: [{ color: '#ff0000', size: 4 }, ...edited.pens.slice(1)] }))
    expect(loadPens().pens[0]).toEqual({ color: null, size: 4 })
  })

  it('reads a color in capitals as lowercase', () => {
    localStorage.setItem(PENS_KEY, JSON.stringify({ ...edited, pens: [edited.pens[0], { color: '#ABCDEF', size: 4 }, ...edited.pens.slice(2)] }))
    expect(loadPens().pens[1].color).toBe('#abcdef')
  })

  it.each([
    ['unparseable', '{pens'],
    ['not an object', '[1,2,3,4]'],
    ['three pens', JSON.stringify({ ...edited, pens: edited.pens.slice(1) })],
    ['five pens', JSON.stringify({ ...edited, pens: [...edited.pens, edited.pens[1]] })],
    ['a color name', JSON.stringify({ ...edited, pens: [edited.pens[0], { color: 'red', size: 7 }, ...edited.pens.slice(2)] })],
    ['a pen 2 without a color', JSON.stringify({ ...edited, pens: [edited.pens[0], { color: null, size: 7 }, ...edited.pens.slice(2)] })],
    ['a width of 0', JSON.stringify({ ...edited, pens: [edited.pens[0], { color: '#123456', size: 0 }, ...edited.pens.slice(2)] })],
    ['a width that is not whole', JSON.stringify({ ...edited, pens: [{ color: null, size: 7.5 }, ...edited.pens.slice(1)] })],
    ['chosen out of range', JSON.stringify({ ...edited, chosen: 4 })],
    ['chosen missing', JSON.stringify({ pens: edited.pens })],
  ])('reads the defaults from a damaged value (%s), without throwing', (_, raw) => {
    localStorage.setItem(PENS_KEY, raw)
    expect(() => loadPens()).not.toThrow()
    expect(loadPens()).toEqual(DEFAULT_PENS)
  })

  it('reads the defaults when storage refuses to read, without throwing', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    savePens(edited)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(() => loadPens()).not.toThrow()
    expect(loadPens()).toEqual(DEFAULT_PENS)
  })
})

describe('session', () => {
  const session = { refreshToken: 'rt-abc_123', email: 'gian@example.com' }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reads back what it saved, under its own device key', () => {
    expect(loadSession()).toBeNull()
    saveSession(session)
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)!)).toEqual(session)
    expect(loadSession()).toEqual(session)
  })

  it('forgets the session when cleared', () => {
    saveSession(session)
    clearSession()
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
    expect(loadSession()).toBeNull()
  })

  it('is never part of the data document', () => {
    saveData(sample)
    saveSession(session)
    expect(localStorage.getItem(DATA_KEY)).not.toContain(session.refreshToken)
    expect(loadData()).toEqual(sample)
  })

  it.each([
    ['invalid JSON', '{not json'],
    ['an array', '[]'],
    ['null', 'null'],
    ['no refresh token', JSON.stringify({ email: 'gian@example.com' })],
    ['an empty refresh token', JSON.stringify({ refreshToken: '', email: 'gian@example.com' })],
    ['no email', JSON.stringify({ refreshToken: 'rt' })],
    ['a number for the email', JSON.stringify({ refreshToken: 'rt', email: 7 })],
  ])('reads no session from a damaged value (%s), without throwing', (_, raw) => {
    localStorage.setItem(SESSION_KEY, raw)
    expect(loadSession()).toBeNull()
  })

  it('reads no session, and does not throw, when storage refuses', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    saveSession(session)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(loadSession()).toBeNull()
    expect(() => saveSession(session)).not.toThrow()
    expect(() => clearSession()).not.toThrow()
  })
})

describe('sync state (#37)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const state: SyncState = {
    owner: 'ana@example.com',
    cursor: 42,
    pending: { 'card:c1': { at: 5 }, 'win:e1': { at: 6, deleted: true } },
    held: [],
    claim: null,
    lastSyncAt: 7,
  }

  it('reads as never synced when nothing is stored', () => {
    expect(loadSync()).toEqual(emptySync())
  })

  it('reads back what it saved, in its own key', () => {
    saveSync(state)
    expect(JSON.parse(localStorage.getItem(SYNC_KEY)!)).toEqual(state)
    expect(loadSync()).toEqual(state)
  })

  it.each([
    ['not JSON', '{oops'],
    ['an array', '[]'],
    ['a negative cursor', JSON.stringify({ ...state, cursor: -1 })],
    ['a pending entry with no time', JSON.stringify({ ...state, pending: { 'card:c1': {} } })],
    ['no held list', JSON.stringify({ ...state, held: undefined })],
  ])('reads a damaged value (%s) as never synced', (_, raw) => {
    localStorage.setItem(SYNC_KEY, raw)
    expect(loadSync()).toEqual(emptySync())
  })

  it('never throws when storage refuses', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    expect(loadSync()).toEqual(emptySync())
    expect(() => saveSync(state)).not.toThrow()
  })
})

describe('replaced desk (#37)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps a copy under a dated key and reads it back', () => {
    expect(saveReplaced(sample, 1000)).toBe(true)
    expect(localStorage.getItem(`${REPLACED_KEY_PREFIX}1000`)).not.toBeNull()
    expect(loadReplaced()).toEqual({ at: 1000, data: sample })
  })

  it('keeps only the newest copy', () => {
    saveReplaced({ ...sample, cards: [] }, 1000)
    saveReplaced(sample, 2000)
    expect(localStorage.getItem(`${REPLACED_KEY_PREFIX}1000`)).toBeNull()
    expect(loadReplaced()).toEqual({ at: 2000, data: sample })
  })

  it('reports when the copy does not fit, without throwing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    expect(saveReplaced(sample, 1000)).toBe(false)
    expect(loadReplaced()).toBeNull()
  })

  it('removes an older copy to make room for the new one', () => {
    saveReplaced(sample, 1000)
    const setItem = Storage.prototype.setItem
    let refused = false
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (!refused && key === `${REPLACED_KEY_PREFIX}2000`) {
        refused = true
        throw new DOMException('full', 'QuotaExceededError')
      }
      setItem.call(this, key, value)
    })
    expect(saveReplaced(sample, 2000)).toBe(true)
    expect(localStorage.getItem(`${REPLACED_KEY_PREFIX}1000`)).toBeNull()
    expect(loadReplaced()?.at).toBe(2000)
  })

  it('clears every copy', () => {
    saveReplaced(sample, 1000)
    clearReplaced()
    expect(loadReplaced()).toBeNull()
  })

  it('reads a damaged copy as none', () => {
    localStorage.setItem(`${REPLACED_KEY_PREFIX}1000`, '{oops')
    expect(loadReplaced()).toBeNull()
  })
})
