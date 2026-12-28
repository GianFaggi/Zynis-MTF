import { useMemo, useState } from 'react'
import { Button } from '../components/ui/Button'
import { ChoiceRow } from '../components/ui/ChoiceRow'
import { Sheet } from '../components/ui/Sheet'
import { useT } from '../i18n'
import { useAppStore } from '../store/appStore'
import type { Card } from '../types'
import { cardName } from './cardText'
import { resolveJoins } from './joins'

type JoinSheetProps = {
  /** Asks what the Cards go together for, a name or one of them; otherwise, which Purpose to keep. */
  naming: boolean
  options: readonly Card[]
  onJoin: (target: { id: string } | { name: string }) => void
  onClose: () => void
}

/** The question before joining Cards (#56). Typing a name and picking a Card replace each other. */
export function JoinSheet({ naming, options, onJoin, onClose }: JoinSheetProps) {
  const t = useT()
  const cards = useAppStore((state) => state.data.cards)
  const { joinedTo } = useMemo(() => resolveJoins(cards), [cards])
  const [name, setName] = useState('')
  const [pickedId, setPickedId] = useState<string | null>(null)
  // A sync may take the picked Card away while the question is open.
  const picked = options.some((card) => card.id === pickedId) ? pickedId : null
  const title = t(naming ? 'joinQuestion' : 'joinWhich')

  const pick = (id: string) => {
    setName('')
    setPickedId(picked === id ? null : id)
  }

  return (
    <Sheet open onClose={onClose} title={title} closeLabel={t('close')}>
      <form
        className="flex flex-col gap-2.5"
        onSubmit={(event) => {
          event.preventDefault()
          if (picked) onJoin({ id: picked })
          else if (name.trim()) onJoin({ name: name.trim() })
        }}
      >
        {naming && (
          <>
            <input
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setPickedId(null)
              }}
              placeholder={t('joinExample')}
              aria-label={title}
              autoComplete="off"
              enterKeyHint="done"
              className="h-11 w-full rounded-xl border border-rule bg-sheet px-3.5 text-base outline-none placeholder:text-pencil focus:border-ink"
            />
            <p className="text-sm text-pencil">{t('joinPick')}</p>
          </>
        )}
        {options.map((card) => (
          <ChoiceRow
            key={card.id}
            label={cardName(card, t)}
            detail={naming ? undefined : t('noteCount', joinedTo.get(card.id)?.length ?? 0)}
            chosen={card.id === picked}
            onClick={() => pick(card.id)}
          />
        ))}
        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={!picked && !name.trim()}>
            {t('join')}
          </Button>
        </div>
      </form>
    </Sheet>
  )
}
