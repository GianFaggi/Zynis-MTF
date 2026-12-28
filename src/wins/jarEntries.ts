import { resolveJoins } from '../desk/joins'
import type { Card } from '../types'

/** One entry of the Jar list in Mis logros. */
export interface JarEntry {
  card: Card
  /** The Cards in the Jar joined to it (#56), newest first. */
  joined: Card[]
  /** The Purpose it is joined to, when that one is still on the Desk. */
  purposeOnDesk?: Card
}

/**
 * The Jar list, newest first: a Card whose Purpose is also in the Jar goes under it. With an Area,
 * the entries with any Card of that Area, always whole, since Devolver brings all of an entry back.
 */
export function jarEntries(cards: readonly Card[], areaId: string | null): JarEntry[] {
  const { purposeOf, joinedTo } = resolveJoins(cards)
  const byId = new Map(cards.map((card) => [card.id, card]))
  const newestFirst = cards.filter((card) => card.jarredAt !== null).sort((a, b) => b.jarredAt! - a.jarredAt!)
  const joinedIn = (id: string) => (joinedTo.has(id) ? newestFirst.filter((card) => purposeOf.get(card.id) === id) : [])
  return newestFirst.flatMap((card) => {
    const purpose = byId.get(purposeOf.get(card.id) ?? '')
    if (purpose && purpose.jarredAt !== null) return []
    const entry: JarEntry = { card, joined: joinedIn(card.id), ...(purpose && { purposeOnDesk: purpose }) }
    const inArea = areaId === null || [card, ...entry.joined].some((one) => one.areaId === areaId)
    return inArea ? [entry] : []
  })
}
