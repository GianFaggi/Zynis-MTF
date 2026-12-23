import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initialAccountState, useAccountStore } from '../account/accountStore'
import { wakeApi } from '../account/api'
import { arrive, leave, pushPending } from './engine'
import { initialSyncUiState, useSyncStore } from './syncStore'
import { IDLE_AFTER, KEEP_AWAKE_EVERY, startSyncTriggers } from './triggers'

vi.mock('./engine', () => ({
  arrive: vi.fn(async () => {}),
  initSync: vi.fn(),
  leave: vi.fn(async () => {}),
  pushPending: vi.fn(async () => {}),
}))
vi.mock('../account/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../account/api')>()),
  wakeApi: vi.fn(async () => true),
}))

let visibility: DocumentVisibilityState = 'visible'

function setVisibility(value: DocumentVisibilityState) {
  visibility = value
  document.dispatchEvent(new Event('visibilitychange'))
}

const signIn = () => useAccountStore.setState({ email: 'ana@example.com' })
const setPending = (pendingCount: number) => useSyncStore.setState({ pendingCount })
const input = () => window.dispatchEvent(new Event('pointerdown'))
const move = (screenX: number, screenY: number) =>
  document.body.dispatchEvent(new MouseEvent('pointermove', { screenX, screenY, bubbles: true }))

describe('sync triggers', () => {
  let stop: () => void

  beforeEach(() => {
    vi.useFakeTimers()
    visibility = 'visible'
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })
    useAccountStore.setState(initialAccountState(), true)
    useSyncStore.setState(initialSyncUiState(), true)
    vi.mocked(arrive).mockClear()
    vi.mocked(leave).mockClear()
    vi.mocked(pushPending).mockClear()
    vi.mocked(wakeApi).mockClear()
  })

  afterEach(() => {
    stop?.()
    vi.useRealTimers()
  })

  it('arrives after the first render, not before', async () => {
    signIn()
    stop = startSyncTriggers()
    expect(arrive).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(0)
    expect(arrive).toHaveBeenCalledTimes(1)
  })

  it('does nothing at launch with no session', async () => {
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
    expect(arrive).not.toHaveBeenCalled()
    expect(wakeApi).not.toHaveBeenCalled()
  })

  it('leaves when hidden and arrives when visible again', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)

    setVisibility('hidden')
    expect(leave).toHaveBeenCalledWith()

    setVisibility('visible')
    expect(arrive).toHaveBeenCalledTimes(2)
  })

  it('sends with no time to renew when the page closes', () => {
    signIn()
    stop = startSyncTriggers()
    window.dispatchEvent(new Event('pagehide'))
    expect(leave).toHaveBeenCalledWith({ closing: true })
  })

  it('sends what is pending when the connection comes back', () => {
    signIn()
    stop = startSyncTriggers()
    window.dispatchEvent(new Event('online'))
    expect(pushPending).toHaveBeenCalled()
  })

  it('counts 2.5 minutes with no input as leaving, and the next input as arriving', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    setPending(2)

    await vi.advanceTimersByTimeAsync(IDLE_AFTER - 1000)
    input()
    await vi.advanceTimersByTimeAsync(IDLE_AFTER - 1000)
    expect(leave).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1000)
    expect(leave).toHaveBeenCalledTimes(1)
    setPending(0)

    input()
    expect(arrive).toHaveBeenCalledTimes(2)
  })

  it('arrives on the first input after 2.5 idle minutes with nothing pending (#57)', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(arrive).mockClear()

    await vi.advanceTimersByTimeAsync(IDLE_AFTER + 1000)
    expect(arrive).not.toHaveBeenCalled()

    input()
    expect(arrive).toHaveBeenCalledTimes(1)
    input()
    expect(arrive).toHaveBeenCalledTimes(1)
  })

  it('makes no request in an hour visible with no input and nothing pending', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(arrive).mockClear()

    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000)

    expect(arrive).not.toHaveBeenCalled()
    expect(leave).not.toHaveBeenCalled()
    expect(wakeApi).not.toHaveBeenCalled()
  })

  it('stops waking the server once the idle send failed, until the next input arrives', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(arrive).mockClear()
    setPending(1)

    // The mocked leave sends nothing, so the change stays pending.
    await vi.advanceTimersByTimeAsync(IDLE_AFTER + 3 * KEEP_AWAKE_EVERY)
    expect(leave).toHaveBeenCalledTimes(1)
    expect(wakeApi).not.toHaveBeenCalled()

    input()
    expect(arrive).toHaveBeenCalledTimes(1)
    for (let second = 0; second < 10 * 60; second += 20) {
      await vi.advanceTimersByTimeAsync(20_000)
      input()
    }
    expect(wakeApi).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(IDLE_AFTER)
    expect(leave).toHaveBeenCalledTimes(2)
  })

  it('arrives once when MTF becomes visible and then gets an input', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    setVisibility('hidden')
    await vi.advanceTimersByTimeAsync(2 * IDLE_AFTER)
    vi.mocked(arrive).mockClear()

    // The window can get the focus before or after the page becomes visible.
    window.dispatchEvent(new Event('focus'))
    setVisibility('visible')
    window.dispatchEvent(new Event('focus'))
    input()

    expect(arrive).toHaveBeenCalledTimes(1)
  })

  it('arrives when the pointer moves after idling, not when it reports the same position', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    move(100, 200)
    vi.mocked(arrive).mockClear()
    await vi.advanceTimersByTimeAsync(IDLE_AFTER)

    move(100, 200)
    expect(arrive).not.toHaveBeenCalled()

    move(101, 200)
    expect(arrive).toHaveBeenCalledTimes(1)
  })

  it('counts moving the pointer as using MTF: no idle send meanwhile', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    setPending(1)

    for (let x = 0; x < 10; x++) {
      move(x, 0)
      await vi.advanceTimersByTimeAsync(60_000)
    }

    expect(leave).not.toHaveBeenCalled()
  })

  it('arrives when the window gets the focus back after idling, not after a short pause', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(arrive).mockClear()

    await vi.advanceTimersByTimeAsync(IDLE_AFTER - 1000)
    window.dispatchEvent(new Event('focus'))
    expect(arrive).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(IDLE_AFTER)
    window.dispatchEvent(new Event('focus'))
    expect(arrive).toHaveBeenCalledTimes(1)
  })

  it('does not count an element getting the focus as input', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(arrive).mockClear()
    await vi.advanceTimersByTimeAsync(IDLE_AFTER)

    const button = document.body.appendChild(document.createElement('button'))
    button.focus()
    expect(button).toHaveFocus()
    button.remove()

    expect(arrive).not.toHaveBeenCalled()
  })

  it('makes no request in an hour of use with nothing pending', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(arrive).mockClear()

    for (let minute = 0; minute < 60; minute++) {
      input()
      await vi.advanceTimersByTimeAsync(60_000)
    }

    expect(arrive).not.toHaveBeenCalled()
    expect(leave).not.toHaveBeenCalled()
    expect(wakeApi).not.toHaveBeenCalled()
  })

  it('wakes the server at most once every 10 minutes during 40 minutes of edits', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    setPending(1)

    for (let second = 0; second < 40 * 60; second += 20) {
      input()
      await vi.advanceTimersByTimeAsync(20_000)
    }

    expect(vi.mocked(wakeApi).mock.calls.length).toBeLessThanOrEqual((40 * 60 * 1000) / KEEP_AWAKE_EVERY)
    expect(wakeApi).toHaveBeenCalled()
    expect(leave).not.toHaveBeenCalled()
  })

  it('stops the keep-awake once nothing is pending or MTF is hidden', async () => {
    signIn()
    stop = startSyncTriggers()
    await vi.advanceTimersByTimeAsync(0)
    setPending(1)
    setVisibility('hidden')

    await vi.advanceTimersByTimeAsync(3 * KEEP_AWAKE_EVERY)
    expect(wakeApi).not.toHaveBeenCalled()
  })
})
