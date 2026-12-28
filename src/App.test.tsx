import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { initialAccountState, useAccountStore } from './account/accountStore'
import { makeBackup } from './backup/backup'
import { useDeskStore } from './desk/deskStore'
import { HANDWRITING_KEY, LANGUAGE_KEY, THEME_KEY, emptySync, saveSession, saveSync } from './lib/storage'
import { NEWS } from './news/entries'
import { useNewsStore } from './news/newsStore'
import { createAppStore, useAppStore } from './store/appStore'
import { USER_AGENTS, restoreDevice, stubDevice } from './test/device'
import { makeArea, makeCard, makeData, rowOfAreas } from './test/fixtures'
import { resetStores } from './test/stores'
import { initSync, resetSyncEngine, syncNow } from './sync/engine'
import { pullRecords, pushRecords } from './sync/syncApi'
import { useSyncStore } from './sync/syncStore'

vi.mock('./sync/syncApi', () => ({ pullRecords: vi.fn(), pushRecords: vi.fn(), leaveSend: vi.fn() }))

function desk() {
  return screen.getByRole('region', { name: /Escritorio|Desk/ })
}

function areaLabels() {
  return within(desk())
    .getAllByRole('button')
    .filter((button) => button.hasAttribute('data-area-label'))
    .map((button) => button.getAttribute('aria-label'))
}

describe('App', () => {
  beforeEach(() => {
    resetStores()
  })

  afterEach(() => {
    restoreDevice()
    vi.restoreAllMocks()
    document.documentElement.removeAttribute('data-theme')
  })

  it('shows the wordmark and the Desk with its three Areas', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'MTF By Zynis' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Escritorio' })).toBeInTheDocument()
    expect(areaLabels()).toEqual(['Trabajo, 0 tarjetas', 'Vida, 0 tarjetas', 'Recordar, 0 tarjetas'])
    expect(document.documentElement.lang).toBe('es')
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
  })

  it('opens in a stored Dark theme', () => {
    useAppStore.setState({ theme: 'dark' })
    render(<App />)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('the tools pill holds search, the wins counter and settings, in that order', () => {
    render(<App />)
    const counter = screen.getByRole('button', { name: 'Mis logros: 0 cosas hechas en 7 días' })
    const pill = [...counter.parentElement!.querySelectorAll('button')].map((button) => button.getAttribute('aria-label'))
    expect(pill).toEqual(['Buscar', 'Mis logros: 0 cosas hechas en 7 días', 'Ajustes'])
  })

  it('the wins counter opens Mis logros, which Esc closes back to the counter', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: /^Mis logros/ }))
    expect(screen.getByRole('dialog', { name: 'Mis logros' })).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Mis logros/ })).toHaveFocus()
  })

  it('announces toasts in an always-mounted status region', () => {
    render(<App />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    act(() => useDeskStore.getState().showToast('Volvió al escritorio'))
    expect(screen.getByRole('status')).toHaveTextContent('Volvió al escritorio')
  })

  it('opens Settings with the language and theme selectors', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))

    expect(screen.getByRole('dialog', { name: 'Ajustes' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Idioma' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('group', { name: 'Tema' })).toBeInTheDocument()
  })

  it('switching to English changes every text but the brand, the Area names and the page language, and is remembered', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(screen.getByRole('heading', { name: 'MTF By Zynis' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Desk' })).toBeInTheDocument()
    expect(areaLabels()).toEqual(['Work, 0 cards', 'Life, 0 cards', 'Remember, 0 cards'])
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('en')
  })

  it('Settings has the theme selector, with Sistema active by default', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))

    const group = screen.getByRole('group', { name: 'Tema' })
    expect(within(group).getAllByRole('button').map((button) => button.textContent)).toEqual(['Sistema', 'Claro', 'Oscuro'])
    expect(within(group).getByRole('button', { name: 'Sistema' })).toHaveAttribute('aria-pressed', 'true')
    for (const button of within(group).getAllByRole('button')) expect(button.className).not.toMatch(/accent/)
  })

  it('choosing Oscuro marks the page dark and is remembered; Sistema removes the mark', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    const group = screen.getByRole('group', { name: 'Tema' })

    await userEvent.click(within(group).getByRole('button', { name: 'Oscuro' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    expect(within(group).getByRole('button', { name: 'Oscuro' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(within(group).getByRole('button', { name: 'Sistema' }))
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBe('system')
  })

  it('the theme selector reads Theme · System · Light · Dark in English', async () => {
    useAppStore.setState({ language: 'en' })
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }))

    const group = screen.getByRole('group', { name: 'Theme' })
    expect(within(group).getAllByRole('button').map((button) => button.textContent)).toEqual(['System', 'Light', 'Dark'])
  })

  it('the + button creates a Card in the Area at the middle of the view and opens it as new', async () => {
    render(<App />)
    await act(async () => {}) // let the Desk set its first view
    // jsdom's window is 1024 × 768: with this view its middle is Desk point (1500, 600), inside Vida.
    useDeskStore.getState().setView({ x: 512 - 1500, y: 384 - 600, s: 1 })

    await userEvent.click(screen.getByRole('button', { name: 'Nueva tarjeta' }))

    const [card] = useAppStore.getState().data.cards
    expect(card.areaId).toBe('a2')
    expect(useDeskStore.getState()).toMatchObject({ editingId: card.id, newCardId: card.id })
  })

  it('"Escritura a mano" is No on a fresh device; Sí is remembered, and the editor offers "A mano"', async () => {
    const { unmount } = render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    const group = screen.getByRole('group', { name: 'Escritura a mano' })
    expect(within(group).getAllByRole('button').map((button) => button.textContent)).toEqual(['No', 'Sí'])
    expect(within(group).getByRole('button', { name: 'No' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(within(group).getByRole('button', { name: 'Sí' }))
    expect(localStorage.getItem(HANDWRITING_KEY)).toBe('1')
    for (const button of within(group).getAllByRole('button')) expect(button.className).not.toMatch(/accent/)
    unmount()

    // A reload: the store reads the setting back from storage.
    useAppStore.setState({ handwriting: createAppStore().getState().handwriting })
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    expect(within(screen.getByRole('group', { name: 'Escritura a mano' })).getByRole('button', { name: 'Sí' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('Settings shows the account, the language, the theme, the Areas, the Backup, the install, the News and the introduction sections, in that order', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    const settings = screen.getByRole('dialog', { name: 'Ajustes' })

    const labels = [...settings.querySelectorAll('span.uppercase')].map((label) => label.textContent)
    expect(labels).toEqual(['Cuenta', 'Idioma', 'Tema', 'Escritura a mano', 'Áreas', 'Copia de seguridad', 'Instalar la app', 'Lo nuevo en MTF', 'Introducción'])
    expect(within(settings).getByRole('button', { name: 'Exportar copia' })).toBeInTheDocument()
    expect(within(settings).getByRole('button', { name: 'Importar copia' })).toBeInTheDocument()
  })

  it.each([
    ['with no account', null],
    ['signed in', 'gian@example.com'],
  ])('opening Settings %s makes no network request', async (_, email) => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    if (email) saveSession({ refreshToken: 'rt-1', email })
    useAccountStore.setState(initialAccountState(), true)
    render(<App />)

    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))

    const settings = screen.getByRole('dialog', { name: 'Ajustes' })
    expect(within(settings).getByRole('button', { name: email ? new RegExp(email) : /Entrar o crear una cuenta/ })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('the Account row closes Settings and opens the Account sheet', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Ajustes' })).getByRole('button', { name: /Entrar o crear una cuenta/ }))

    expect(screen.queryByRole('dialog', { name: 'Ajustes' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Cuenta' })).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('the Areas section lists every Area in Desk order, with "Nueva área"', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    const settings = screen.getByRole('dialog', { name: 'Ajustes' })

    // Only the Areas: the News section is a list too.
    const areas = within(settings).getByRole('button', { name: 'Trabajo' }).closest('ul')!
    const rows = within(areas).getAllByRole('listitem').map((row) => row.textContent)
    expect(rows).toEqual(['Trabajo', 'Vida', 'Recordar'])
    expect(within(settings).getByRole('button', { name: 'Nueva área' })).toBeInTheDocument()
  })

  it('an Area row closes Settings and opens that Area’s editor', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Ajustes' })).getByRole('button', { name: 'Vida' }))

    expect(screen.queryByRole('dialog', { name: 'Ajustes' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Área' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveValue('Vida')
  })

  it('"Nueva área" adds an Area to the Dock, flies to it and opens its editor with the name selected', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Nueva área' }))

    const created = useAppStore.getState().data.areas[3]
    expect(created).toMatchObject({ name: 'Área nueva', color: 'plum' })
    expect(screen.queryByRole('dialog', { name: 'Ajustes' })).not.toBeInTheDocument()
    expect(useDeskStore.getState()).toMatchObject({ areaEditor: { id: created.id, isNew: true }, flying: true })
    const name = screen.getByRole('textbox', { name: 'Nombre' }) as HTMLInputElement
    expect(name).toHaveFocus()
    expect([name.selectionStart, name.selectionEnd]).toEqual([0, 'Área nueva'.length])

    await userEvent.keyboard('Facu')
    await userEvent.keyboard('{Escape}')
    const dock = screen.getByRole('navigation', { name: 'Áreas' })
    expect(within(dock).getByRole('button', { name: 'Facu' })).toBeInTheDocument()
    expect(areaLabels()).toContain('Facu, 0 tarjetas')
  })

  it('Tabla closes Settings, puts four Areas in two rows of two with their Cards, and shows the whole Desk', async () => {
    resetStores({
      areas: [...rowOfAreas(), makeArea({ id: 'a4', name: 'Facu', color: 'plum', rect: { x: 3260, y: 120, w: 980, h: 1000 } })],
      cards: [makeCard({ id: 'c1', areaId: 'a3', title: 'Turno', position: { x: 2300, y: 400 } })],
    })
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Ajustes' })).getByRole('button', { name: 'Tabla' }))

    expect(screen.queryByRole('dialog', { name: 'Ajustes' })).not.toBeInTheDocument()
    expect(useAppStore.getState().data.areas.map((area) => [area.rect.x, area.rect.y])).toEqual([
      [80, 120],
      [1140, 120],
      [80, 1280],
      [1140, 1280],
    ])
    expect(useAppStore.getState().data.cards[0].position).toMatchObject({ x: 180, y: 1560 })
    expect(useDeskStore.getState()).toMatchObject({ tidying: true, flying: true })
    const dock = screen.getByRole('navigation', { name: 'Áreas' })
    for (const name of ['Trabajo', 'Vida', 'Recordar', 'Facu']) expect(within(dock).getByRole('button', { name })).toBeInTheDocument()
  })

  it('a confirmed Import closes Settings, shows the new Desk and says so', async () => {
    const imported = makeData({
      areas: rowOfAreas(),
      cards: [makeCard({ id: 't1', areaId: 'a2', title: 'De la copia' }), makeCard({ id: 't2', title: 'Otra', jarredAt: 3 })],
    })
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    const file = new File([makeBackup(imported, new Date())], 'mtf-backup-2026-10-11.json', { type: 'application/json' })
    await userEvent.upload(screen.getByLabelText('Importar copia'), file)
    await userEvent.click(await screen.findByRole('button', { name: 'Reemplazar mis datos' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(useAppStore.getState().data).toEqual(imported)
    expect(areaLabels()).toContain('Vida, 1 tarjeta')
    expect(screen.getByRole('status')).toHaveTextContent('Copia importada')
    expect(screen.getByRole('status')).toHaveTextContent('2 tarjetas')
  })

  it('the install nudge\'s "Cómo" opens Settings with the install section', async () => {
    stubDevice({ userAgent: USER_AGENTS.iphone, touchPoints: 5 })
    render(<App />)
    act(() => {
      const { data } = useAppStore.getState()
      useAppStore.setState({ data: { ...data, events: [{ id: 'n1', type: 'note', at: Date.now() }] } })
    })
    await userEvent.click(screen.getByRole('button', { name: 'Cómo' }))

    const settings = screen.getByRole('dialog', { name: 'Ajustes' })
    expect(within(settings).getByText('Elegí “Agregar a inicio”.')).toBeInTheDocument()
  })

  it('the install nudge waits for "Lo nuevo en MTF" to be closed (#58)', async () => {
    stubDevice({ userAgent: USER_AGENTS.iphone, touchPoints: 5 })
    useNewsStore.setState({ notice: NEWS })
    render(<App />)
    act(() => {
      const { data } = useAppStore.getState()
      useAppStore.setState({ data: { ...data, events: [{ id: 'n1', type: 'note', at: Date.now() }] } })
    })
    expect(screen.queryByRole('button', { name: 'Cómo' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Entendido' }))
    expect(screen.queryByRole('region', { name: 'Lo nuevo en MTF' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cómo' })).toBeInTheDocument()
  })

  it('"Ver introducción" closes Settings, places a Welcome Card on top in the first Area and flies to it', async () => {
    resetStores({ cards: [makeCard({ id: 'c1', areaId: 'a2', title: 'Viaje', position: { z: 5 } })] })
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ver introducción' }))

    expect(screen.queryByRole('dialog', { name: 'Ajustes' })).not.toBeInTheDocument()
    const { cards } = useAppStore.getState().data
    expect(cards).toHaveLength(2)
    const welcome = cards[1]
    expect(welcome).toMatchObject({ areaId: 'a1', title: '¡Hola! Esto es MTF', position: { z: 6 } })
    expect(welcome.items.map((item) => item.done)).toEqual([false, false, false])
    expect(useDeskStore.getState().flying).toBe(true)
  })

  it('"Ver introducción" adds a second Welcome Card and leaves the first one as it was', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ver introducción' }))
    const [first] = useAppStore.getState().data.cards
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ver introducción' }))

    const { cards } = useAppStore.getState().data
    expect(cards).toHaveLength(2)
    expect(cards[0]).toEqual(first)
    expect(cards[1].position.z).toBeGreaterThan(first.position.z)
  })

  it('"See the introduction" writes the new Welcome Card in English', async () => {
    useAppStore.setState({ language: 'en' })
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }))
    await userEvent.click(screen.getByRole('button', { name: 'See the introduction' }))

    const [card] = useAppStore.getState().data.cards
    expect(card.title).toBe('Hi! This is MTF')
    expect(card.items.map((item) => item.text)).toEqual([
      'Drag me somewhere else (on a phone, press and hold, then move)',
      'Check this item',
      'Check everything and drop me in the jar',
    ])
  })

  it('closes Settings with Esc', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ajustes' })).toHaveFocus()
  })

  it('keeps working when storage refuses to write', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    await userEvent.click(screen.getByRole('button', { name: 'English' }))
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))

    expect(areaLabels()).toContain('Work, 0 cards')
    expect(useAppStore.getState().language).toBe('en')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})

describe('App sync (#37)', () => {
  beforeEach(() => {
    resetStores()
    resetSyncEngine()
  })

  afterEach(() => {
    resetSyncEngine()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  const indicator = () => screen.queryByRole('img', { name: 'Sincronizando…' })

  it('a sync under 2 s shows nothing in the tools pill', () => {
    vi.useFakeTimers()
    render(<App />)
    act(() => useSyncStore.setState({ syncing: true }))
    act(() => vi.advanceTimersByTime(1900))
    act(() => useSyncStore.setState({ syncing: false }))
    act(() => vi.advanceTimersByTime(1000))
    expect(indicator()).not.toBeInTheDocument()
  })

  it('a slower sync shows the paper plane in ink, and a failed one removes it with no error', () => {
    vi.useFakeTimers()
    render(<App />)
    act(() => useSyncStore.setState({ syncing: true }))
    act(() => vi.advanceTimersByTime(2100))
    expect(indicator()).toBeInTheDocument()
    expect(indicator()!.className).not.toMatch(/accent|danger/)

    act(() => useSyncStore.setState({ syncing: false }))
    expect(indicator()).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows "Tu escritorio está al día" only when a sync brought changes', async () => {
    saveSync({ ...emptySync(), owner: 'ana@example.com', cursor: 10 })
    useAccountStore.setState({ email: 'ana@example.com', accessToken: 'jwt' })
    vi.mocked(pushRecords).mockImplementation(async (records) => ({ sent: [...records] }))
    vi.mocked(pullRecords).mockResolvedValue({ ok: true, data: { records: [], next: 10 } })
    initSync()
    render(<App />)

    await act(() => syncNow())
    expect(screen.queryByText('Tu escritorio está al día')).not.toBeInTheDocument()

    const card = makeCard({ id: 'remote', title: 'Del teléfono' })
    vi.mocked(pullRecords).mockResolvedValue({ ok: true, data: { records: [{ kind: 'card', id: 'remote', updatedAt: 5, deleted: false, data: card }], next: 11 } })
    await act(() => syncNow())
    expect(screen.getByText('Tu escritorio está al día')).toBeInTheDocument()
  })
})
