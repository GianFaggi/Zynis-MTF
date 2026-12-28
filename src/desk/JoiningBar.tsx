import { useState } from 'react'
import { Button } from '../components/ui/Button'
import { FloatingBar } from '../components/ui/FloatingBar'
import { useT } from '../i18n'
import { useAppStore } from '../store/appStore'
import { cardName } from './cardText'
import { useDeskStore } from './deskStore'
import { chosenOnDesk, joinPlan } from './joins'
import { JoinSheet } from './JoinSheet'
import { viewCenter } from './view'

/** The bar while joining Cards (#56): how many are chosen, Cancelar and Unir. Asks only when `joinPlan` needs an answer. */
export function JoiningBar() {
  const t = useT()
  const cards = useAppStore((state) => state.data.cards)
  const chosenIds = useDeskStore((state) => state.chosen)
  const [asking, setAsking] = useState(false)
  if (chosenIds === null) return null

  const chosen = chosenOnDesk(cards, chosenIds)
  const ids = chosen.map((card) => card.id)
  const plan = joinPlan(cards, ids)
  const ready = chosen.length >= 2
  const { showToast, stopJoining, showGroup } = useDeskStore.getState()

  /** Joins them to `target`, a Card's id or a new name, and shows the group. */
  const joinTo = (target: { id: string } | { name: string }) => {
    setAsking(false)
    const purposeId = useAppStore.getState().joinCards(ids, 'id' in target ? target.id : { title: target.name, point: viewCenter() })
    const purpose = useAppStore.getState().data.cards.find((card) => card.id === purposeId)
    if (!purpose) return
    stopJoining()
    showGroup(purpose.id)
    showToast(t('joined'), cardName(purpose, t))
  }

  const unite = () => {
    if (plan.kind === 'join') return joinTo({ id: plan.purposeId })
    if (plan.kind === 'together') return showToast(t('alreadyTogether'))
    setAsking(true)
  }

  return (
    <>
      <FloatingBar label={t('joinCards')}>
        <b aria-live="polite" className="px-2 font-semibold whitespace-nowrap tabular-nums">
          {chosen.length === 0 ? t('joinHint') : t('chosenCount', chosen.length)}
        </b>
        <Button onClick={stopJoining}>{t('cancel')}</Button>
        <Button variant="primary" onClick={unite} disabled={!ready}>
          {t('join')}
        </Button>
      </FloatingBar>
      {asking && ready && (plan.kind === 'name' || plan.kind === 'which') && (
        <JoinSheet
          naming={plan.kind === 'name'}
          options={plan.kind === 'name' ? chosen : cards.filter((card) => plan.purposeIds.includes(card.id))}
          onJoin={joinTo}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  )
}
