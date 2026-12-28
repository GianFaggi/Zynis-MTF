import { useMemo } from 'react'
import { translate } from '../i18n'
import { useAppStore } from '../store/appStore'
import type { AreaColor, Card, Language } from '../types'
import { cardName } from './cardText'
import { useDeskStore } from './deskStore'
import { clipColorOf, resolveJoins, type Joins } from './joins'

// What the Desk shows of the joins (#56): each Card's clip and the highlighted group.

/** The clip of one Card, in primitives, so a memoized `DeskCard` only re-renders when its own clip changes. */
export interface CardClipInfo {
  purposeId: string
  clipColor: AreaColor
  /** On a joined Card: its Purpose's name. */
  purposeName?: string
  /** On a Purpose: how many Cards are joined to it, in the Jar included. */
  joinedCount?: number
}

function clipsOf(cards: readonly Card[], { joinedTo }: Joins, language: Language): Map<string, CardClipInfo> {
  const clips = new Map<string, CardClipInfo>()
  for (const purpose of cards) {
    const joined = joinedTo.get(purpose.id)
    if (!joined) continue
    const group = { purposeId: purpose.id, clipColor: clipColorOf(purpose) }
    clips.set(purpose.id, { ...group, joinedCount: joined.length })
    const purposeName = cardName(purpose, (key) => translate(language, key))
    for (const card of joined) clips.set(card.id, { ...group, purposeName })
  }
  return clips
}

/** The clip of every Card in a group, by Card id. */
export function useClips(): ReadonlyMap<string, CardClipInfo> {
  const language = useAppStore((state) => state.language)
  const cards = useAppStore((state) => state.data.cards)
  return useMemo(() => clipsOf(cards, resolveJoins(cards), language), [cards, language])
}

export interface ActiveGroup {
  purpose: Card
  /** The Purpose first, then its Cards, those on the Desk only. */
  onDesk: Card[]
  inJar: number
}

/** The highlighted group; `null` with none, or when its Purpose or its last Card is gone. */
export function useActiveGroup(): ActiveGroup | null {
  const groupId = useDeskStore((state) => state.groupId)
  const cards = useAppStore((state) => state.data.cards)
  return useMemo(() => {
    const joined = groupId === null ? undefined : resolveJoins(cards).joinedTo.get(groupId)
    const purpose = joined && cards.find((card) => card.id === groupId)
    if (!purpose) return null
    const all = [purpose, ...joined]
    const onDesk = all.filter((card) => card.jarredAt === null)
    return { purpose, onDesk, inJar: all.length - onDesk.length }
  }, [groupId, cards])
}

/** Whether the joining bar or the group bar is over the Dock: the toast moves up and the install note waits. */
export function useBarShown(): boolean {
  const joining = useDeskStore((state) => state.chosen !== null)
  return useActiveGroup() !== null || joining
}
