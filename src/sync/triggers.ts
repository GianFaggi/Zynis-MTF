import { useAccountStore } from '../account/accountStore'
import { wakeApi } from '../account/api'
import { arrive, initSync, leave, pushPending } from './engine'
import { useSyncStore } from './syncStore'

// When sync runs (#37, design D6; #57). Arriving: launch, MTF visible again, the first input after
// 2.5 minutes with none. Leaving: hidden, closing, 2.5 minutes with no input. Back online: send.
// Coming back is noticed by comparing times, so nothing runs while MTF is just open. No polling: the
// only timers are the idle send and the keep-awake, both only while something waits to be sent and
// the user is there, and neither reads data. Nothing fires with no session.

/** No input for this long while visible counts as leaving, and the next input as arriving. */
export const IDLE_AFTER = 150_000
/** While something waits to be sent and the user is there, Render is kept awake this often (`/health`). */
export const KEEP_AWAKE_EVERY = 10 * 60 * 1000

/** Input besides `pointermove` and the window's own `focus`, which have rules of their own below. */
const INPUTS = ['pointerdown', 'keydown', 'wheel'] as const

/**
 * Starts sync and its triggers; returns a function that stops them. The launch sync runs after the
 * first render (a macrotask after the caller mounts React), never before it.
 */
export function startSyncTriggers(): () => void {
  initSync()
  let lastInput = Date.now()
  let lastMove: { x: number; y: number } | undefined
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let keepAwake: ReturnType<typeof setInterval> | undefined

  const signedIn = () => useAccountStore.getState().email !== null
  const pending = () => useSyncStore.getState().pendingCount > 0
  const visible = () => document.visibilityState === 'visible'

  const stopTimers = () => {
    clearTimeout(idleTimer)
    clearInterval(keepAwake)
    idleTimer = undefined
    keepAwake = undefined
  }

  const armIdleTimer = () => {
    idleTimer = setTimeout(onIdleTimer, Math.max(0, lastInput + IDLE_AFTER - Date.now()))
  }

  /** Inputs do not restart the timer (`pointermove` fires every frame): it looks at the last one when it fires. */
  const onIdleTimer = () => {
    if (Date.now() - lastInput < IDLE_AFTER) return armIdleTimer()
    // The user is gone: after this send there is nothing left to keep the server awake for.
    stopTimers()
    void leave()
  }

  /** The idle timer and the keep-awake run only while something waits, MTF is visible and signed in. */
  const schedule = () => {
    if (!pending() || !visible() || !signedIn()) return stopTimers()
    if (idleTimer === undefined) armIdleTimer()
    keepAwake ??= setInterval(() => void wakeApi(), KEEP_AWAKE_EVERY)
  }

  const onInput = () => {
    // A window coming back can get the focus just before it is visible: `visibilitychange` arrives then.
    if (!visible()) return
    const wasGone = Date.now() - lastInput >= IDLE_AFTER
    lastInput = Date.now()
    if (!wasGone) return
    if (signedIn()) void arrive()
    schedule()
  }
  /** Browsers can fire a move when the page changes under a still mouse: that is not the user. */
  const onMove = ({ screenX: x, screenY: y }: PointerEvent) => {
    if (lastMove?.x === x && lastMove.y === y) return
    lastMove = { x, y }
    onInput()
  }
  const onVisibility = () => {
    if (visible()) {
      lastInput = Date.now()
      if (signedIn()) void arrive()
    } else void leave()
    schedule()
  }
  const onPageHide = () => void leave({ closing: true })
  const onOnline = () => void pushPending()

  for (const input of INPUTS) window.addEventListener(input, onInput, { capture: true, passive: true })
  window.addEventListener('pointermove', onMove, { capture: true, passive: true })
  // Not captured, so an element getting the focus inside the page does not count.
  window.addEventListener('focus', onInput)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('online', onOnline)
  const stopWatching = [
    useSyncStore.subscribe((current, previous) => {
      if ((current.pendingCount > 0) !== (previous.pendingCount > 0)) schedule()
    }),
    useAccountStore.subscribe((current, previous) => {
      if (current.email !== previous.email) schedule()
    }),
  ]
  const launch = setTimeout(() => {
    if (visible() && signedIn()) void arrive()
    schedule()
  }, 0)

  return () => {
    clearTimeout(launch)
    stopTimers()
    for (const input of INPUTS) window.removeEventListener(input, onInput, { capture: true })
    window.removeEventListener('pointermove', onMove, { capture: true })
    window.removeEventListener('focus', onInput)
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('online', onOnline)
    for (const stop of stopWatching) stop()
  }
}
