import { Paperclip, X } from 'lucide-react'
import type { CSSProperties } from 'react'
import { FloatingBar } from '../components/ui/FloatingBar'
import { IconButton } from '../components/ui/IconButton'
import { useT } from '../i18n'
import type { Card } from '../types'
import { cardName } from './cardText'
import { useDeskStore } from './deskStore'
import { measureCardHeights, viewport } from './dom'
import { cardView } from './geometry'
import { useActiveGroup } from './groups'
import { clipColorOf } from './joins'

function flyToCard(card: Card) {
  useDeskStore.getState().flyTo(cardView(card, measureCardHeights().get(card.id), viewport()))
}

/** The highlighted group by name (#56): on a phone its other Cards are usually off screen, so each name flies to its Card. */
export function GroupBar() {
  const t = useT()
  const group = useActiveGroup()
  const joining = useDeskStore((state) => state.chosen !== null)
  if (!group || joining) return null
  const { purpose, onDesk, inJar } = group

  return (
    <FloatingBar label={cardName(purpose, t)}>
      <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {onDesk.map((card) => {
          const isPurpose = card.id === purpose.id
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => flyToCard(card)}
              className={`flex h-[38px] max-w-60 flex-none cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-sm whitespace-nowrap ${isPurpose ? 'bg-hover font-bold' : 'font-medium text-ink-2 hover:bg-hover'}`}
            >
              {isPurpose && (
                <span
                  aria-hidden="true"
                  style={{ '--clip': `var(--color-${clipColorOf(purpose)})` } as CSSProperties}
                  className="grid size-5 flex-none place-items-center rounded-full bg-(--clip) text-sheet"
                >
                  <Paperclip size={14} strokeWidth={2.25} />
                </span>
              )}
              <span className="truncate">{cardName(card, t)}</span>
            </button>
          )
        })}
        {inJar > 0 && <span className="flex-none px-2 text-[13px] whitespace-nowrap text-pencil">{t('groupInJar', inJar)}</span>}
      </div>
      <IconButton label={t('closeGroup')} icon={X} onClick={useDeskStore.getState().clearGroup} />
    </FloatingBar>
  )
}
