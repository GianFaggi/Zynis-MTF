import { useDeskStore } from '../desk/deskStore'
import { cardName } from '../desk/cardText'
import { jarElement, prefersReducedMotion } from '../desk/dom'
import { useT } from '../i18n'
import { useAppStore, type ToggleOutcome } from '../store/appStore'
import type { Card } from '../types'
import { burst } from './sparks'
import { winStats } from './stats'

// Store actions return what happened; components turn that into feedback here, so the
// saved-data store never knows about toasts, sparks or the DOM.

/** The finished Card's pop (0.6 s) and seal stamp (0.12 s + 0.45 s), plus a little slack. */
const CELEBRATE_MS = 700
/** A Card's name in a toast is cut here (characters). */
const NAME_MAX = 30

/**
 * Plays the finished Card's one-time pop and stamp: `data-celebrate` on the Card for a
 * moment. Set from here, on the `'finished'` outcome, and not from a CSS rule keyed on
 * "finished", which would also play for every finished Card on load. React never
 * renders this attribute, so a re-render leaves it alone.
 */
function celebrate(cardId: string) {
  if (prefersReducedMotion()) return
  const card = document.querySelector<HTMLElement>(`[data-card-id="${cardId}"]`)
  if (!card) return
  card.setAttribute('data-celebrate', '')
  setTimeout(() => card.removeAttribute('data-celebrate'), CELEBRATE_MS)
}

function shortened(name: string) {
  return name.length > NAME_MAX ? `${name.slice(0, NAME_MAX).trimEnd()}…` : name
}

export interface WinFeedback {
  /** After `toggleItem`: a check bumps the counter; a check that finished the Card also celebrates it, with sparks from `box`. */
  itemToggled: (outcome: ToggleOutcome | undefined, cardId: string, box?: Element | null) => void
  /** After `jarCard` accepted a Card: sparks over the Jar that took it (an Area's, #19, or the Desk's), bump, toast with the week's count. */
  jarred: (areaId?: string | null) => void
  /** The Jar refused a Card: how many Items are still to check and, for a Purpose, in which other Cards (`groupVerdict`). */
  refused: (pending: number, elsewhere?: readonly Card[]) => void
}

export function useWinFeedback(): WinFeedback {
  const t = useT()
  const { showToast, bumpWins } = useDeskStore.getState()
  return {
    itemToggled: (outcome, cardId, box) => {
      if (outcome !== 'checked' && outcome !== 'finished') return
      bumpWins()
      if (outcome === 'finished') {
        celebrate(cardId)
        burst(box?.getBoundingClientRect())
        showToast(t('cardDone'), t('cardDoneDetail'))
      }
    },
    jarred: (areaId = null) => {
      burst(jarElement(areaId)?.getBoundingClientRect())
      bumpWins()
      const { done } = winStats(useAppStore.getState().data.events, Date.now()).week
      showToast(t('jarred'), t('jarredDetail', done))
    },
    refused: (pending, elsewhere = []) => {
      if (elsewhere.length === 0) return showToast(t('notYet'), t('pending', pending))
      const where = elsewhere.length === 1 ? shortened(cardName(elsewhere[0], t)) : t('noteCount', elsewhere.length)
      showToast(t('notYet'), t('pendingIn', pending, where))
    },
  }
}
