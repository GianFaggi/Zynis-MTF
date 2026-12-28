import { describe, expect, it } from 'vitest'
import { makeCard } from '../test/fixtures'
import type { Card } from '../types'
import { jarEntries } from './jarEntries'

const viaje = makeCard({ id: 'viaje', areaId: 'a3', jarredAt: 30 })
const pasajes = makeCard({ id: 'pasajes', areaId: 'a1', purposeId: 'viaje', jarredAt: 10 })
const hotel = makeCard({ id: 'hotel', areaId: 'a2', purposeId: 'viaje', jarredAt: 20 })
const auto = makeCard({ id: 'auto', areaId: 'a1', jarredAt: 25 })

/** The list as ids: each entry with the Cards under it. */
const outline = (cards: readonly Card[], areaId: string | null = null) =>
  jarEntries(cards, areaId).map(({ card, joined }) => [card.id, ...joined.map((one) => one.id)])

describe('jarEntries', () => {
  it('lists the Cards in the Jar newest first, each Purpose with its own under it', () => {
    expect(outline([auto, pasajes, viaje, hotel, makeCard({ id: 'desk' })])).toEqual([['viaje', 'hotel', 'pasajes'], ['auto']])
  })

  it('a Card that went in alone is its own entry and names its Purpose on the Desk', () => {
    const onDesk = { ...viaje, jarredAt: null }
    const [entry] = jarEntries([onDesk, hotel], null)
    expect(entry).toEqual({ card: hotel, joined: [], purposeOnDesk: onDesk })
  })

  it('leaves the Cards still on the Desk out of the group', () => {
    expect(outline([viaje, { ...pasajes, jarredAt: null }, hotel])).toEqual([['viaje', 'hotel']])
  })

  it('under an Area, a group shows whole when any of its Cards is there', () => {
    const cards = [auto, pasajes, viaje, hotel]
    expect(outline(cards, 'a2')).toEqual([['viaje', 'hotel', 'pasajes']])
    expect(outline(cards, 'a1')).toEqual([['viaje', 'hotel', 'pasajes'], ['auto']])
    expect(outline(cards, 'a4')).toEqual([])
  })
})
