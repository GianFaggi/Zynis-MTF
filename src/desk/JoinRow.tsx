import { Paperclip } from 'lucide-react'
import { useMemo } from 'react'
import { Button } from '../components/ui/Button'
import { useT } from '../i18n'
import { useAppStore } from '../store/appStore'
import type { Card } from '../types'
import { cardName } from './cardText'
import { resolveJoins } from './joins'

/** The editor's row about a Card's group (#56): its Purpose, with Quitar, or how many Cards go with it. Nothing for a loose Card. */
export function JoinRow({ card }: { card: Card }) {
  const t = useT()
  const cards = useAppStore((state) => state.data.cards)
  const unjoinCard = useAppStore((state) => state.unjoinCard)
  const { purposeOf, joinedTo } = useMemo(() => resolveJoins(cards), [cards])
  const purpose = cards.find((candidate) => candidate.id === purposeOf.get(card.id))
  const joined = joinedTo.get(card.id)?.length ?? 0
  if (!purpose && joined === 0) return null

  return (
    <div className="flex min-h-[50px] items-center gap-2 rounded-xl bg-hover py-1.5 pr-1.5 pl-3 text-[15px] text-ink-2">
      <Paperclip size={16} strokeWidth={1.75} aria-hidden="true" className="flex-none" />
      {purpose ? (
        <>
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            {t('goesWith')} <b className="font-semibold text-ink">{cardName(purpose, t)}</b>
          </span>
          <Button onClick={() => unjoinCard(card.id)}>{t('unjoin')}</Button>
        </>
      ) : (
        t('goWithThis', joined)
      )}
    </div>
  )
}
