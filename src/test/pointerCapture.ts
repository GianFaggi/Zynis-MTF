import { vi } from 'vitest'

// jsdom has no pointer capture, which the Desk's gestures and the handwriting box call on every press.

const METHODS = ['setPointerCapture', 'hasPointerCapture', 'releasePointerCapture'] as const

/** Makes pointer capture a no-op that always succeeds; `restorePointerCapture()` removes it. */
export function stubPointerCapture() {
  Element.prototype.setPointerCapture = vi.fn()
  Element.prototype.hasPointerCapture = vi.fn(() => true)
  Element.prototype.releasePointerCapture = vi.fn()
}

export function restorePointerCapture() {
  for (const method of METHODS) Reflect.deleteProperty(Element.prototype, method)
}
