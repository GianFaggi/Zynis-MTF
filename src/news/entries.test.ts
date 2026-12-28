import { describe, expect, it } from 'vitest'
import { NEWS, NEWS_MAX_LENGTH } from './entries'

describe('NEWS', () => {
  it('has whole ids that only go up', () => {
    NEWS.forEach((entry, index) => {
      expect(Number.isInteger(entry.id)).toBe(true)
      expect(entry.id).toBeGreaterThan(index === 0 ? 0 : NEWS[index - 1].id)
    })
  })

  it.each(NEWS.map((entry) => [entry.id, entry.text] as const))('News %i is short and written in both languages', (_id, text) => {
    for (const message of [text.es, text.en]) {
      expect(message.trim()).not.toBe('')
      expect(message.length).toBeLessThanOrEqual(NEWS_MAX_LENGTH)
    }
  })
})
