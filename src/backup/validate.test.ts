import { describe, expect, it } from 'vitest'
import { makeCard, makeData, makeItem, rowOfAreas } from '../test/fixtures'
import type { MtfData } from '../types'
import { isValidData } from './validate'

/** Handwriting with two strokes, one of them a single dot; new each time, since cases mutate it. */
const newInk = () => ({ height: 650, strokes: [[10, 20, 50, 14, 26, 61], [500, 300, 50]] })
const red = { color: '#d0443a', size: 12 }

function valid(): MtfData {
  return makeData({
    areas: rowOfAreas(),
    cards: [
      makeCard({ id: 'c1', areaId: 'a1', title: 'Compras', items: [makeItem({ id: 'i1', text: 'Pan', done: true })], ink: newInk() }),
      makeCard({ id: 'c2', areaId: 'a2', title: 'Viaje', items: [makeItem({ id: 'i2', text: 'Pasajes' })], jarredAt: 9 }),
    ],
    events: [
      { id: 'e1', type: 'item', at: 3, cardId: 'c1', itemId: 'i1', title: 'Pan', areaId: 'a1' },
      { id: 'e2', type: 'card', at: 4, cardId: 'c2' },
      { id: 'e3', type: 'note', at: 5 },
    ],
  })
}

/** `valid()` changed by `change`, which may mutate it freely. */
function broken(change: (doc: MtfData & Record<string, unknown>) => void): unknown {
  const doc = valid() as MtfData & Record<string, unknown>
  change(doc)
  return doc
}

describe('isValidData', () => {
  it('accepts a valid document', () => {
    expect(isValidData(valid())).toBe(true)
  })

  it('accepts extra fields and an event whose Card is gone', () => {
    const doc = broken((doc) => {
      doc.extra = { from: 'the future' }
      Object.assign(doc.cards[0], { color: 'blue' })
      doc.events.push({ id: 'e4', type: 'card', at: 6, cardId: 'deleted' })
    })
    expect(isValidData(doc)).toBe(true)
  })

  it.each<[string, (doc: MtfData & Record<string, unknown>) => void]>([
    ['a Card without an id', (doc) => Reflect.deleteProperty(doc.cards[0], 'id')],
    ['an empty Area id', (doc) => (doc.areas[0].id = '')],
    ['a duplicated Card id', (doc) => (doc.cards[1].id = 'c1')],
    ['a duplicated Area id', (doc) => (doc.areas[1].id = 'a1')],
    ['a duplicated Item id across Cards', (doc) => (doc.cards[1].items[0].id = 'i1')],
    ['a duplicated event id', (doc) => (doc.events[1].id = 'e1')],
    ['an unknown Area color', (doc) => Object.assign(doc.areas[0], { color: 'blue' })],
    ['an unknown Area key', (doc) => Object.assign(doc.areas[0], { key: 'home' })],
    ['an Area name that is not text', (doc) => Object.assign(doc.areas[0], { name: 3 })],
    ['a rect with a missing side', (doc) => Reflect.deleteProperty(doc.areas[0].rect, 'h')],
    ['a rect with no width', (doc) => (doc.areas[0].rect.w = 0)],
    ['a rect with a string coordinate', (doc) => Object.assign(doc.areas[0].rect, { x: '80' })],
    ['an Area without updatedAt', (doc) => Reflect.deleteProperty(doc.areas[0], 'updatedAt')],
    ['a Card in a missing Area', (doc) => (doc.cards[0].areaId = 'gone')],
    ['a Card title that is not text', (doc) => Object.assign(doc.cards[0], { title: null })],
    ['a Card without a body', (doc) => Reflect.deleteProperty(doc.cards[0], 'body')],
    ['pinned as a string', (doc) => Object.assign(doc.cards[0], { pinned: 'false' })],
    ['a position with an infinite coordinate', (doc) => (doc.cards[0].position.z = Infinity)],
    ['jarredAt a string', (doc) => Object.assign(doc.cards[1], { jarredAt: '9' })],
    ['items not a list', (doc) => Object.assign(doc.cards[0], { items: {} })],
    ['an Item that is not an object', (doc) => Object.assign(doc.cards[0], { items: ['Pan'] })],
    ['an Item done as a number', (doc) => Object.assign(doc.cards[0].items[0], { done: 1 })],
    ['an Item without createdAt', (doc) => Reflect.deleteProperty(doc.cards[0].items[0], 'createdAt')],
    ['an unknown event type', (doc) => Object.assign(doc.events[0], { type: 'streak' })],
    ['an event without a time', (doc) => Reflect.deleteProperty(doc.events[0], 'at')],
    ['an event cardId that is not text', (doc) => Object.assign(doc.events[0], { cardId: 7 })],
    ['a null entity', (doc) => Object.assign(doc, { events: [null] })],
    ['no Areas', (doc) => Object.assign(doc, { areas: [], cards: [] })],
    ['handwriting that is not an object', (doc) => Object.assign(doc.cards[0], { ink: [] })],
    ['handwriting without a height', (doc) => Reflect.deleteProperty(doc.cards[0].ink!, 'height')],
    ['a handwriting height that is not whole', (doc) => (doc.cards[0].ink!.height = 400.5)],
    ['a handwriting height of 0', (doc) => (doc.cards[0].ink!.height = 0)],
    ['a handwriting height above the maximum', (doc) => (doc.cards[0].ink!.height = 2501)],
    ['handwriting strokes not a list', (doc) => Object.assign(doc.cards[0].ink!, { strokes: {} })],
    ['a stroke that is not a list', (doc) => Object.assign(doc.cards[0].ink!, { strokes: [7] })],
    ['a stroke whose length is not a multiple of 3', (doc) => doc.cards[0].ink!.strokes[0].push(9)],
    ['an empty stroke', (doc) => doc.cards[0].ink!.strokes.push([])],
    ['a stroke with a string', (doc) => Object.assign(doc.cards[0].ink!.strokes, { 1: ['500', 300, 50] })],
    ['a stroke with a non-finite number', (doc) => (doc.cards[0].ink!.strokes[1][0] = NaN)],
    ['stroke styles that are not a list', (doc) => Object.assign(doc.cards[0].ink!, { styles: { 0: red } })],
    ['a stroke style that is not an object', (doc) => Object.assign(doc.cards[0].ink!, { styles: [red, null] })],
    ['a stroke color that is a name', (doc) => Object.assign(doc.cards[0].ink!, { styles: [red, { color: 'red', size: 7 }] })],
    ['a stroke color with five digits', (doc) => Object.assign(doc.cards[0].ink!, { styles: [red, { color: '#12345', size: 7 }] })],
    ['a stroke without a color', (doc) => Object.assign(doc.cards[0].ink!, { styles: [red, { size: 7 }] })],
    ['a stroke width that is not whole', (doc) => Object.assign(doc.cards[0].ink!, { styles: [red, { color: null, size: 7.5 }] })],
    ['a stroke width of 0', (doc) => Object.assign(doc.cards[0].ink!, { styles: [red, { color: null, size: 0 }] })],
    ['a stroke width above 40', (doc) => Object.assign(doc.cards[0].ink!, { styles: [red, { color: null, size: 41 }] })],
    ['a stroke width as text', (doc) => Object.assign(doc.cards[0].ink!, { styles: [red, { color: null, size: '7' }] })],
    ['a join that is not an id', (doc) => Object.assign(doc.cards[0], { purposeId: 7 })],
    ['a join with an empty id', (doc) => (doc.cards[0].purposeId = '')],
    ['a clip color MTF does not know', (doc) => Object.assign(doc.cards[0], { clipColor: 'neon' })],
  ])('refuses %s', (_, change) => {
    expect(isValidData(broken(change))).toBe(false)
  })

  it('accepts a Card with handwriting, a Card without, and an empty box', () => {
    expect(valid().cards[0].ink).toBeDefined()
    expect(valid().cards[1]).not.toHaveProperty('ink')
    expect(isValidData(broken((doc) => (doc.cards[0].ink = { height: 400, strokes: [] })))).toBe(true)
    expect(isValidData(broken((doc) => (doc.cards[0].ink!.strokes[1] = [-20, 9999, 50])))).toBe(true)
  })

  it('accepts handwriting with stroke styles, in either case, and without them (#51)', () => {
    expect(valid().cards[0].ink).not.toHaveProperty('styles')
    expect(isValidData(broken((doc) => (doc.cards[0].ink!.styles = [red, { color: null, size: 4 }])))).toBe(true)
    expect(isValidData(broken((doc) => (doc.cards[0].ink!.styles = [{ color: '#D0443A', size: 1 }, { color: null, size: 40 }])))).toBe(true)
  })

  it('accepts stroke styles of another length than the strokes: a version without pens leaves them so', () => {
    expect(isValidData(broken((doc) => (doc.cards[0].ink!.styles = [red])))).toBe(true)
    expect(isValidData(broken((doc) => (doc.cards[0].ink!.styles = [red, red, red])))).toBe(true)
  })

  it('accepts joined Cards, also when the Purpose is not in the file (#56)', () => {
    expect(isValidData(broken((doc) => Object.assign(doc.cards[0], { purposeId: 'c2' })))).toBe(true)
    expect(isValidData(broken((doc) => Object.assign(doc.cards[0], { purposeId: 'gone' })))).toBe(true)
    expect(isValidData(broken((doc) => Object.assign(doc.cards[1], { clipColor: 'plum' })))).toBe(true)
  })

  it('accepts every Area color, the three added in #7 included, and nothing else', () => {
    expect(isValidData(broken((doc) => (doc.areas[0].color = 'teal')))).toBe(true)
    expect(isValidData(broken((doc) => Object.assign(doc.areas[0], { color: 'neon' })))).toBe(false)
  })

  it('refuses something that is not a document', () => {
    expect(isValidData(null)).toBe(false)
    expect(isValidData([])).toBe(false)
    expect(isValidData({ areas: rowOfAreas() })).toBe(false)
  })
})
