import { useAccountStore } from '../account/accountStore'
import { loadNewsSeen, loadWelcomePlaced, saveNewsSeen } from '../lib/storage'
import { NEWS, type NewsEntry } from './entries'
import { useNewsStore } from './newsStore'

// Which News this device is told (KB/frontend/pwa.md#lo-nuevo-58). The marker is the highest id seen.

const LAST_IN_SETTINGS = 3

const isSignedIn = () => useAccountStore.getState().email !== null

/** The News this device can use, newest first. */
function newestFirst(entries: readonly NewsEntry[], signedIn: boolean): NewsEntry[] {
  return entries.filter((entry) => signedIn || !entry.needsAccount).sort((a, b) => b.id - a.id)
}

/** The News above the marker, newest first. */
export function unseenNews(entries: readonly NewsEntry[], seen: number, signedIn: boolean): NewsEntry[] {
  return newestFirst(entries, signedIn).filter((entry) => entry.id > seen)
}

/** The last messages, seen or not, for Settings. */
export function lastNews(entries: readonly NewsEntry[], signedIn: boolean): NewsEntry[] {
  return newestFirst(entries, signedIn).slice(0, LAST_IN_SETTINGS)
}

function markAllSeen(entries: readonly NewsEntry[]): void {
  saveNewsSeen(Math.max(0, ...entries.map((entry) => entry.id)))
}

/**
 * Decides the notice of this launch. Called once from `main.tsx`, before `placeWelcomeOnce()`: a
 * device with no Welcome Card yet is new, and starts with all the News seen. `entries` is only
 * passed by tests.
 */
export function startNews(entries: readonly NewsEntry[] = NEWS): void {
  const seen = loadNewsSeen()
  const isNewDevice = seen === null && !loadWelcomePlaced()
  const notice = isNewDevice ? [] : unseenNews(entries, seen ?? 0, isSignedIn())
  useNewsStore.setState({ notice })
  // Nothing to tell here (Account News with no session included): it never comes back as new.
  if (notice.length === 0) markAllSeen(entries)
}

/** "Entendido": closes the notice for good on this device. */
export function closeNews(entries: readonly NewsEntry[] = NEWS): void {
  markAllSeen(entries)
  useNewsStore.setState({ notice: [] })
}
