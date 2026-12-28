import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TOAST_MS, useDeskStore } from './deskStore'

describe('deskStore feedback', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useDeskStore.setState(useDeskStore.getInitialState(), true)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('a new toast replaces the current one and gets a new id', () => {
    useDeskStore.getState().showToast('¡Tarjeta completa!', 'Arrastrala al frasco cuando quieras')
    const first = useDeskStore.getState().toast!
    useDeskStore.getState().showToast('¡Al frasco!')
    const second = useDeskStore.getState().toast!

    expect(second).toMatchObject({ title: '¡Al frasco!', detail: undefined })
    expect(second.id).not.toBe(first.id)
  })

  it('hides the toast after 2.8 s, counted from the last one', () => {
    useDeskStore.getState().showToast('Uno')
    vi.advanceTimersByTime(2000)
    useDeskStore.getState().showToast('Dos')
    vi.advanceTimersByTime(TOAST_MS - 1)
    expect(useDeskStore.getState().toast?.title).toBe('Dos')
    vi.advanceTimersByTime(1)
    expect(useDeskStore.getState().toast).toBeNull()
  })

  it('opens and closes Mis logros, and counts bumps', () => {
    useDeskStore.getState().openWins()
    expect(useDeskStore.getState().winsOpen).toBe(true)
    useDeskStore.getState().closeWins()
    expect(useDeskStore.getState().winsOpen).toBe(false)

    useDeskStore.getState().bumpWins()
    useDeskStore.getState().bumpWins()
    expect(useDeskStore.getState().winsBump).toBe(2)
  })

  it('opens Mis logros on all Areas or on one, and switches the Area', () => {
    useDeskStore.getState().openWins('a2')
    expect(useDeskStore.getState()).toMatchObject({ winsOpen: true, winsAreaId: 'a2' })
    useDeskStore.getState().setWinsArea('a3')
    expect(useDeskStore.getState().winsAreaId).toBe('a3')
    useDeskStore.getState().setWinsArea(null)
    expect(useDeskStore.getState().winsAreaId).toBeNull()

    useDeskStore.getState().closeWins()
    useDeskStore.getState().openWins('a1')
    useDeskStore.getState().closeWins()
    useDeskStore.getState().openWins()
    expect(useDeskStore.getState()).toMatchObject({ winsOpen: true, winsAreaId: null })
  })
})

describe('deskStore Area editor', () => {
  beforeEach(() => {
    useDeskStore.setState(useDeskStore.getInitialState(), true)
  })

  it('opens for one Area, as new or not, and closes', () => {
    expect(useDeskStore.getState().areaEditor).toBeNull()
    useDeskStore.getState().openAreaEditor('a2')
    expect(useDeskStore.getState().areaEditor).toEqual({ id: 'a2', isNew: false })
    useDeskStore.getState().openAreaEditor('a4', { isNew: true })
    expect(useDeskStore.getState().areaEditor).toEqual({ id: 'a4', isNew: true })
    useDeskStore.getState().closeAreaEditor()
    expect(useDeskStore.getState().areaEditor).toBeNull()
  })
})

describe('deskStore after an Import', () => {
  it('closes the editors, search and Mis logros, and leaves the view alone', () => {
    const view = { x: -300, y: -120, s: 0.6 }
    useDeskStore.setState({
      view,
      editingId: 'c1',
      newCardId: 'c1',
      areaEditor: { id: 'a4', isNew: true },
      searchOpen: true,
      query: 'pan',
      winsOpen: true,
      chosen: ['c1'],
      groupId: 'c1',
    })

    useDeskStore.getState().resetAfterImport()

    expect(useDeskStore.getState()).toMatchObject({
      view,
      editingId: null,
      newCardId: null,
      areaEditor: null,
      searchOpen: false,
      query: '',
      winsOpen: false,
      chosen: null,
      groupId: null,
    })
  })
})

describe('deskStore joining and highlight (#56)', () => {
  const state = () => useDeskStore.getState()

  beforeEach(() => {
    useDeskStore.setState(useDeskStore.getInitialState(), true)
  })

  it('chooses Cards in order, leaves one out when chosen again, and forgets them on stop', () => {
    state().startJoining()
    expect(state().chosen).toEqual([])
    for (const id of ['c1', 'c2', 'c3', 'c1']) state().toggleChosen(id)
    expect(state().chosen).toEqual(['c2', 'c3'])
    state().stopJoining()
    expect(state().chosen).toBeNull()
  })

  it('chooses nothing outside joining', () => {
    state().toggleChosen('c1')
    expect(state().chosen).toBeNull()
  })

  it('joining and search each end the highlight', () => {
    state().showGroup('p')
    state().startJoining()
    expect(state().groupId).toBeNull()
    state().stopJoining()

    state().showGroup('p')
    state().toggleSearch()
    expect(state()).toMatchObject({ groupId: null, searchOpen: true })
  })

  it('highlighting a group closes search', () => {
    state().toggleSearch()
    state().setQuery('pan')
    state().showGroup('p')
    expect(state()).toMatchObject({ groupId: 'p', searchOpen: false, query: '' })
    state().clearGroup()
    expect(state().groupId).toBeNull()
  })

  it('search opens and closes with the chosen Cards kept', () => {
    state().startJoining()
    state().toggleChosen('c1')
    state().toggleSearch()
    state().toggleSearch()
    expect(state().chosen).toEqual(['c1'])
  })
})

describe('deskStore lifted (#37)', () => {
  beforeEach(() => {
    useDeskStore.setState(useDeskStore.getInitialState(), true)
  })

  it('starts with nothing lifted and follows the Desk', () => {
    expect(useDeskStore.getState().lifted).toBe(false)
    useDeskStore.getState().setLifted(true)
    expect(useDeskStore.getState().lifted).toBe(true)
    useDeskStore.getState().setLifted(false)
    expect(useDeskStore.getState().lifted).toBe(false)
  })
})
