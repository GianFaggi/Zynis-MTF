import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAccountStore } from '../account/accountStore'
import { loadNewsSeen, saveNewsSeen, saveWelcomePlaced } from '../lib/storage'
import { useAppStore } from '../store/appStore'
import { resetStores } from '../test/stores'
import { placeWelcomeOnce } from '../welcome/welcome'
import type { NewsEntry } from './entries'
import { closeNews, lastNews, startNews, unseenNews } from './news'
import { useNewsStore } from './newsStore'

const entry = (id: number, needsAccount?: true): NewsEntry => ({ id, text: { es: `Novedad ${id}`, en: `News ${id}` }, needsAccount })
const entries = [entry(1, true), entry(2), entry(3)]

const ids = (news: readonly NewsEntry[]) => news.map((one) => one.id)
const shown = () => ids(useNewsStore.getState().notice)
const signIn = () => useAccountStore.setState({ email: 'ana@example.com' })

beforeEach(() => {
  resetStores()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('unseenNews and lastNews', () => {
  it('gives the News above the marker, newest first', () => {
    expect(ids(unseenNews(entries, 0, true))).toEqual([3, 2, 1])
    expect(ids(unseenNews(entries, 2, true))).toEqual([3])
    expect(ids(unseenNews(entries, 3, true))).toEqual([])
  })

  it('leaves the Account News out with no session', () => {
    expect(ids(unseenNews(entries, 0, false))).toEqual([3, 2])
    expect(ids(lastNews(entries, false))).toEqual([3, 2])
  })

  it('keeps the three newest for Settings', () => {
    expect(ids(lastNews([...entries, entry(4), entry(5)], true))).toEqual([5, 4, 3])
  })
})

describe('startNews', () => {
  it('on a new device shows nothing and takes it all as seen', () => {
    startNews(entries)
    expect(shown()).toEqual([])
    expect(loadNewsSeen()).toBe(3)
  })

  it('runs before the Welcome Card: a first launch shows no notice, and neither does the second', () => {
    for (let launch = 1; launch <= 2; launch++) {
      startNews(entries)
      placeWelcomeOnce()
      expect(shown()).toEqual([])
    }
    expect(useAppStore.getState().data.cards).toHaveLength(1)
  })

  it('on a device in use before News existed shows it all, and marks nothing until it is closed', () => {
    saveWelcomePlaced()
    startNews(entries)
    expect(shown()).toEqual([3, 2])
    expect(loadNewsSeen()).toBeNull()

    startNews(entries)
    expect(shown()).toEqual([3, 2])
  })

  it('with a session also tells the Account News', () => {
    saveWelcomePlaced()
    signIn()
    startNews(entries)
    expect(shown()).toEqual([3, 2, 1])
  })

  it('shows only what came after the marker', () => {
    saveWelcomePlaced()
    saveNewsSeen(2)
    startNews(entries)
    expect(shown()).toEqual([3])
  })

  it('with only Account News left and no session shows nothing, now or after signing in', () => {
    saveWelcomePlaced()
    saveNewsSeen(3)
    const withAccountNews = [...entries, entry(4, true)]
    startNews(withAccountNews)
    expect(shown()).toEqual([])

    signIn()
    startNews(withAccountNews)
    expect(shown()).toEqual([])
  })

  it('an earlier version shows nothing and does not lower the marker', () => {
    saveWelcomePlaced()
    saveNewsSeen(9)
    startNews(entries)
    expect(shown()).toEqual([])
    expect(loadNewsSeen()).toBe(9)
  })

  it('shows nothing when storage refuses to read', () => {
    saveWelcomePlaced()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    startNews(entries)
    expect(shown()).toEqual([])
  })
})

describe('closeNews', () => {
  it('closes the notice for good, the hidden Account News included', () => {
    saveWelcomePlaced()
    startNews(entries)
    closeNews(entries)
    expect(shown()).toEqual([])
    expect(loadNewsSeen()).toBe(3)

    signIn()
    startNews(entries)
    expect(shown()).toEqual([])
  })
})
