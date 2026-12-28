import type { Card } from '../types'
import { measureCardHeights } from './dom'
import { CARD_WIDTH, FALLBACK_CARD_HEIGHT, type Rect } from './geometry'

/** Where a Card shrinks to: the middle of `jar`. */
export interface JarFlight {
  card: Card
  jar: Rect
}

/** Shrinks each Card on the Desk into its Jar, all at once (CSS times it). Returns what undoes it, for a Card still there afterwards. */
export function shrinkIntoJars(flights: readonly JarFlight[]): () => void {
  const heights = measureCardHeights()
  const elements = flights.flatMap(({ card, jar }) => {
    const element = document.querySelector<HTMLElement>(`[data-card-id="${card.id}"]`)
    if (!element) return []
    // From where the Card rests (its stored place) to the middle of the Jar.
    const dx = jar.x + jar.w / 2 - (card.position.x + CARD_WIDTH / 2)
    const dy = jar.y + jar.h / 2 - (card.position.y + (heights.get(card.id) ?? FALLBACK_CARD_HEIGHT) / 2)
    element.setAttribute('data-into-jar', '')
    element.style.translate = `${dx}px ${dy}px`
    return [element]
  })
  return () => {
    for (const element of elements) {
      element.removeAttribute('data-into-jar')
      element.style.translate = ''
    }
  }
}
