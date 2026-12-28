import { describe, expect, it } from 'vitest'
import { makeArea, makeCard, rowOfAreas } from '../test/fixtures'
import type { Card } from '../types'
import { AREA_COLORS } from './areas'
import { chosenOnDesk, clipColorOf, joinPlan, nextClipColor, resolveJoins, withJoined, withUnjoined } from './joins'

/** A Card with its id as title, joined to `purposeId` when given. */
function note(id: string, purposeId?: string, overrides: Partial<Omit<Card, 'position'>> = {}): Card {
  return makeCard({ id, title: id, ...(purposeId !== undefined && { purposeId }), ...overrides })
}

/** Every join as plain data: each joined Card with its Purpose. */
const links = (cards: readonly Card[]) => Object.fromEntries(resolveJoins(cards).purposeOf)
const joinedIds = (cards: readonly Card[], purposeId: string) => (resolveJoins(cards).joinedTo.get(purposeId) ?? []).map((card) => card.id)

describe('resolveJoins', () => {
  it('has nothing to say when no Card is joined', () => {
    const { purposeOf, joinedTo } = resolveJoins([note('a'), note('b')])
    expect(purposeOf.size).toBe(0)
    expect(joinedTo.size).toBe(0)
  })

  it('groups the Cards under their Purpose, those in the Jar included', () => {
    const cards = [note('pasajes', 'viaje'), note('viaje'), note('valija', 'viaje', { jarredAt: 5 }), note('auto')]
    expect(links(cards)).toEqual({ pasajes: 'viaje', valija: 'viaje' })
    expect(joinedIds(cards, 'viaje')).toEqual(['pasajes', 'valija'])
  })

  it('ignores a link to a Card that is gone, or to itself', () => {
    expect(links([note('a', 'gone'), note('b', 'b')])).toEqual({})
  })

  it('a chain ends in one Purpose', () => {
    expect(links([note('seguro', 'navidad'), note('navidad', 'viaje'), note('viaje')])).toEqual({ seguro: 'viaje', navidad: 'viaje' })
  })

  it('a chain broken by a deleted Card ends where it breaks', () => {
    expect(links([note('seguro', 'navidad'), note('navidad', 'gone')])).toEqual({ seguro: 'navidad' })
  })

  it('a cycle has the smallest id as Purpose, also for a Card hanging from it', () => {
    expect(links([note('b', 'a'), note('a', 'b'), note('c', 'b')])).toEqual({ b: 'a', c: 'a' })
  })

  it('answers the same whatever the order of the Cards', () => {
    const cards = [note('b', 'a'), note('a', 'b'), note('c', 'b'), note('d', 'e'), note('e', 'f'), note('f')]
    expect(links(cards.toReversed())).toEqual(links(cards))
  })
})

describe('chosenOnDesk', () => {
  it('keeps the order they were chosen in, without the ones gone or in the Jar', () => {
    const cards = [note('a'), note('b'), note('c', undefined, { jarredAt: 5 })]
    expect(chosenOnDesk(cards, ['b', 'gone', 'c', 'a']).map((card) => card.id)).toEqual(['b', 'a'])
  })
})

describe('joinPlan', () => {
  const cards = [note('viaje'), note('pasajes', 'viaje'), note('navidad'), note('regalos', 'navidad'), note('auto'), note('seguro')]

  it('asks for a name when no chosen Card has a Purpose', () => {
    expect(joinPlan(cards, ['auto', 'seguro'])).toEqual({ kind: 'name' })
  })

  it('joins to the one Purpose involved, chosen itself or through a joined Card', () => {
    expect(joinPlan(cards, ['viaje', 'auto'])).toEqual({ kind: 'join', purposeId: 'viaje' })
    expect(joinPlan(cards, ['auto', 'pasajes'])).toEqual({ kind: 'join', purposeId: 'viaje' })
  })

  it('asks which one to keep between two Purposes', () => {
    expect(joinPlan(cards, ['pasajes', 'navidad'])).toEqual({ kind: 'which', purposeIds: ['viaje', 'navidad'] })
  })

  it('says so when they are all together already', () => {
    expect(joinPlan(cards, ['pasajes', 'viaje'])).toEqual({ kind: 'together', purposeId: 'viaje' })
  })

  it('a Purpose in the Jar counts as none', () => {
    const jarred = [note('viaje', undefined, { jarredAt: 5 }), note('pasajes', 'viaje'), note('auto')]
    expect(joinPlan(jarred, ['pasajes', 'auto'])).toEqual({ kind: 'name' })
  })
})

describe('withJoined', () => {
  it('joins the chosen Cards and leaves the ones already right untouched', () => {
    const cards = [note('viaje'), note('pasajes', 'viaje'), note('auto')]
    const next = withJoined(cards, ['pasajes', 'auto', 'viaje'], 'viaje', 9)
    expect(next[0]).toBe(cards[0])
    expect(next[1]).toBe(cards[1])
    expect(next[2]).toMatchObject({ purposeId: 'viaje', updatedAt: 9 })
  })

  it('a chosen Purpose brings its Cards along, in the Jar included', () => {
    const cards = [note('viaje'), note('navidad'), note('regalos', 'navidad'), note('brindis', 'navidad', { jarredAt: 5 }), note('valija', 'viaje')]
    const next = withJoined(cards, ['viaje', 'navidad'], 'viaje', 9)
    expect(next.map((card) => card.purposeId)).toEqual([undefined, 'viaje', 'viaje', 'viaje', 'viaje'])
    expect(next[3].jarredAt).toBe(5)
  })

  it('clears a leftover link on the Purpose', () => {
    const next = withJoined([note('viaje', 'gone'), note('auto')], ['viaje', 'auto'], 'viaje', 9)
    expect(next[0]).not.toHaveProperty('purposeId')
  })
})

describe('withUnjoined', () => {
  it('takes one Card out, with no field left behind', () => {
    const next = withUnjoined([note('viaje'), note('pasajes', 'viaje'), note('valija', 'viaje')], 'pasajes', 9)
    expect(next[1]).not.toHaveProperty('purposeId')
    expect(next[1].updatedAt).toBe(9)
    expect(links(next)).toEqual({ valija: 'viaje' })
  })

  it('the Cards linked through it stay with the Purpose', () => {
    const next = withUnjoined([note('seguro', 'navidad'), note('navidad', 'viaje'), note('viaje')], 'navidad', 9)
    expect(links(next)).toEqual({ seguro: 'viaje' })
  })

  it('takes a Card out of a cycle', () => {
    const next = withUnjoined([note('a', 'b'), note('b', 'a'), note('c', 'b')], 'b', 9)
    expect(links(next)).toEqual({ c: 'a' })
  })

  it('changes nothing for a loose Card', () => {
    const cards = [note('a'), note('b', 'gone')]
    expect(withUnjoined(cards, 'b', 9)).toEqual(cards)
  })
})

describe('clip colors', () => {
  /** `count` groups, each with the next color `nextClipColor` gives. */
  function groups(count: number, areas = rowOfAreas()): Card[] {
    let cards: Card[] = []
    for (let n = 0; n < count; n++) {
      cards = [...cards, note(`p${n}`, undefined, { clipColor: nextClipColor(cards, areas) }), note(`j${n}`, `p${n}`)]
    }
    return cards
  }
  const colors = (cards: readonly Card[]) => cards.flatMap((card) => card.clipColor ?? [])

  it('gives every group its own color while one is free, those of the Areas last', () => {
    const all = colors(groups(AREA_COLORS.length))
    expect(new Set(all).size).toBe(AREA_COLORS.length)
    expect(new Set(all.slice(-3))).toEqual(new Set(['sage', 'sand', 'sky']))
  })

  it('shares a color once every one is taken', () => {
    const last = colors(groups(AREA_COLORS.length + 1)).at(-1)!
    expect(AREA_COLORS).toContain(last)
    expect(['sage', 'sand', 'sky']).not.toContain(last)
  })

  it('still prefers a color of an Area to one another group has', () => {
    const areas = AREA_COLORS.filter((color) => color !== 'plum').map((color, n) => makeArea({ id: `a${n}`, color }))
    const [first, second] = colors(groups(2, areas))
    expect(first).toBe('plum')
    expect(second).not.toBe('plum')
  })

  it('a group in the Jar and a Card that is no longer a Purpose hold no color', () => {
    const first = nextClipColor([], [])
    const loose = note('was', undefined, { clipColor: first })
    const jarred = [note('p', undefined, { clipColor: first, jarredAt: 5 }), note('j', 'p')]
    expect(nextClipColor([loose, ...jarred], [])).toBe(first)
  })

  it('reads the stored color, or one derived from the id when it is missing or unknown', () => {
    expect(clipColorOf(note('p', undefined, { clipColor: 'rose' }))).toBe('rose')
    const derived = clipColorOf(note('p'))
    expect(AREA_COLORS).toContain(derived)
    expect(clipColorOf(note('p', undefined, { title: 'Otro' }))).toBe(derived)
    expect(clipColorOf({ ...note('p'), clipColor: 'neon' as never })).toBe(derived)
  })
})
