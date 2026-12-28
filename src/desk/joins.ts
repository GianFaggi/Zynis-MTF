import type { Area, AreaColor, Card } from '../types'
import { AREA_COLORS } from './areas'

// Which Cards go together (#56, ADR 0015). Links are resolved when read and never repaired,
// so every device answers the same after a sync. Pure.

export interface Joins {
  /** The Purpose of each joined Card, by id. */
  purposeOf: ReadonlyMap<string, string>
  /** The Cards joined to each Purpose, on the Desk and in the Jar, in Desk order. */
  joinedTo: ReadonlyMap<string, readonly Card[]>
}

/** Every join on the Desk: links to a missing Card or to itself are ignored, chains and cycles end in one Purpose. */
export function resolveJoins(cards: readonly Card[]): Joins {
  const byId = new Map(cards.map((card) => [card.id, card]))
  const purposeOf = new Map<string, string>()
  const joinedTo = new Map<string, Card[]>()
  for (const card of cards) {
    const purposeId = rootOf(card.id, byId)
    if (purposeId === card.id) continue
    purposeOf.set(card.id, purposeId)
    const group = joinedTo.get(purposeId)
    if (group) group.push(card)
    else joinedTo.set(purposeId, [card])
  }
  return { purposeOf, joinedTo }
}

/** Follows the links from `id` to the Card with none; on a cycle, the smallest id in it, so every device picks the same. */
function rootOf(id: string, byId: ReadonlyMap<string, Card>): string {
  const path = [id]
  for (;;) {
    const current = path[path.length - 1]
    const target = byId.get(current)?.purposeId
    if (target === undefined || target === current || !byId.has(target)) return current
    const seenAt = path.indexOf(target)
    if (seenAt !== -1) return path.slice(seenAt).reduce((least, other) => (other < least ? other : least))
    path.push(target)
  }
}

/** The chosen Cards still on the Desk, in the order they were chosen: a sync may have taken one away. */
export function chosenOnDesk(cards: readonly Card[], chosenIds: readonly string[]): Card[] {
  const onDesk = new Map(cards.filter((card) => card.jarredAt === null).map((card) => [card.id, card]))
  return chosenIds.flatMap((id) => onDesk.get(id) ?? [])
}

/** What "Unir" does with the chosen Cards: ask for a name, ask which Purpose, join, or nothing to do. */
export type JoinPlan =
  | { kind: 'name' }
  | { kind: 'which'; purposeIds: string[] }
  | { kind: 'join'; purposeId: string }
  | { kind: 'together'; purposeId: string }

/** Decides what "Unir" does. Only Purposes on the Desk count: one in the Jar is apart until Devolver. */
export function joinPlan(cards: readonly Card[], chosenIds: readonly string[]): JoinPlan {
  const { purposeOf, joinedTo } = resolveJoins(cards)
  const onDesk = new Set(cards.filter((card) => card.jarredAt === null).map((card) => card.id))
  const purposes = chosenIds.map((id) => {
    const purposeId = joinedTo.has(id) ? id : purposeOf.get(id)
    return purposeId !== undefined && onDesk.has(purposeId) ? purposeId : undefined
  })
  const purposeIds = [...new Set(purposes.filter((id) => id !== undefined))]
  if (purposeIds.length === 0) return { kind: 'name' }
  if (purposeIds.length > 1) return { kind: 'which', purposeIds }
  return { kind: purposes.includes(undefined) ? 'join' : 'together', purposeId: purposeIds[0] }
}

/** `cards` with the chosen ones joined to `purposeId`; a chosen Purpose brings its Cards along. Cards already right stay untouched. */
export function withJoined(cards: readonly Card[], chosenIds: readonly string[], purposeId: string, now: number): Card[] {
  const { joinedTo } = resolveJoins(cards)
  const joining = new Set(chosenIds.flatMap((id) => (id === purposeId ? [] : [id, ...(joinedTo.get(id) ?? []).map((card) => card.id)])))
  return cards.map((card) => {
    if (card.id === purposeId) return withoutJoin(card, now)
    if (!joining.has(card.id) || card.purposeId === purposeId) return card
    return { ...card, purposeId, updatedAt: now }
  })
}

/** `cards` with one Card out of its group. Cards linked through it (a synced chain) stay with the Purpose. */
export function withUnjoined(cards: readonly Card[], id: string, now: number): Card[] {
  const purposeId = resolveJoins(cards).purposeOf.get(id)
  if (purposeId === undefined) return [...cards]
  return cards.map((card) => {
    if (card.id === id || (card.id === purposeId && card.purposeId === id)) return withoutJoin(card, now)
    return card.purposeId === id ? { ...card, purposeId, updatedAt: now } : card
  })
}

/** The Card with no `purposeId` field at all, so it matches one that was never joined. */
function withoutJoin(card: Card, now: number): Card {
  if (card.purposeId === undefined) return card
  const next = { ...card, updatedAt: now }
  delete next.purposeId
  return next
}

/** Every Area color, ordered so the first groups look clearly different in a small circle. */
const CLIP_COLORS = [
  'plum',
  'teal',
  'rose',
  'olive',
  'indigo',
  'sand',
  'turquoise',
  'berry',
  'sage',
  'slate',
  'pine',
  'sky',
] as const satisfies readonly AreaColor[]

/** The clip color for a new group: the one fewest groups on the Desk use, and of those, one no Area has. */
export function nextClipColor(cards: readonly Card[], areas: readonly Area[]): AreaColor {
  const { joinedTo } = resolveJoins(cards)
  const inGroups = cards.filter((card) => card.jarredAt === null && joinedTo.has(card.id)).map(clipColorOf)
  const inAreas = new Set(areas.map((area) => area.color))
  // One more group always outweighs an Area's use.
  const use = (color: AreaColor) => inGroups.filter((used) => used === color).length * 2 + (inAreas.has(color) ? 1 : 0)
  return CLIP_COLORS.reduce<AreaColor>((best, color) => (use(color) < use(best) ? color : best), CLIP_COLORS[0])
}

/** A Purpose's clip color; without a stored one (only after a sync), one derived from its id, the same on every device. */
export function clipColorOf(purpose: Card): AreaColor {
  if (purpose.clipColor && AREA_COLORS.includes(purpose.clipColor)) return purpose.clipColor
  const sum = [...purpose.id].reduce((total, letter) => total + letter.charCodeAt(0), 0)
  return AREA_COLORS[sum % AREA_COLORS.length]
}
