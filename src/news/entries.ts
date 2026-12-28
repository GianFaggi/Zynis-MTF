import type { Language } from '../types/index.ts'

/** One piece of News: what a version brought, in plain words. */
export interface NewsEntry {
  /** 1, 2, 3… in the order they reach `main`; never reused. */
  id: number
  /** One or two sentences, at most `NEWS_MAX_LENGTH` characters each. */
  text: Record<Language, string>
  /** Only makes sense with an Account: shown only where there is a session. */
  needsAccount?: true
}

export const NEWS_MAX_LENGTH = 160

/** Everything "Lo nuevo en MTF" can tell, oldest first. New News goes at the end. */
export const NEWS: readonly NewsEntry[] = [
  {
    id: 1, // #57
    needsAccount: true,
    text: {
      es: 'Volvés a tu otro dispositivo y lo que escribiste ya está ahí, sin tocar nada.',
      en: 'Go back to your other device and what you wrote is already there, with nothing to tap.',
    },
  },
  {
    id: 2, // #56
    text: {
      es: 'Ahora podés unir notas que van juntas, aunque estén en áreas distintas. Tocá el clip de abajo, elegí las notas y ponele un nombre.',
      en: 'You can now join notes that go together, even in different areas. Tap the clip below, choose the notes and give them a name.',
    },
  },
]
