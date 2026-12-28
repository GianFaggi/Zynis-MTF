import { Check, Pin } from 'lucide-react'
import { memo, type CSSProperties, type KeyboardEvent } from 'react'
import { useT } from '../i18n'
import { InkView } from '../ink/InkView'
import { useAppStore } from '../store/appStore'
import type { AreaColor, Card } from '../types'
import { useWinFeedback } from '../wins/feedback'
import { JarIcon } from '../wins/JarIcon'
import { CardClip, FarCardClip } from './CardClip'
import { cardName, displayTitle, hasInk, isFinished, usableItems } from './cardText'
import { useDeskStore } from './deskStore'
import type { CardClipInfo } from './groups'
import { ItemCheck } from './ItemCheck'
import { matchesQuery } from './search'

const SHOWN_ITEMS = 5
/** Handwriting taller than this (px) is cut off and faded on the Card; the editor shows all of it. */
const INK_MAX_HEIGHT_PX = 180
/** In the far look, a Card with only handwriting shows it up to this height (px). */
const FAR_INK_MAX_HEIGHT_PX = 260

type DeskCardProps = {
  card: Card
  color: AreaColor
  /** While a group is highlighted (#56): whether this Card is in it. */
  groupMark?: 'in' | 'dim'
} & Partial<CardClipInfo>

/**
 * One Card on the Desk. Its position, tilt and stacking order are CSS variables, so a
 * drag can add a `translate` and a `--b-preview` color on top without touching any
 * style React owns. The Desk's `data-far` / `data-tidying` reach it through `group-data-*`.
 * A finished Card wears the accent (`card-won`, the title, the chip, a seal) and nothing
 * on it fades; `data-celebrate` (set by `useWinFeedback`) plays its one-time pop and stamp.
 * While joining (#56) its content is `inert` and the Card itself is a checkbox: every press chooses it.
 * The Desk's Jar drop writes `data-returning` (slide back) or `data-into-jar` (shrink in).
 */
export const DeskCard = memo(function DeskCard({ card, color, groupMark, purposeId, clipColor, purposeName, joinedCount }: DeskCardProps) {
  const t = useT()
  const toggleItem = useAppStore((state) => state.toggleItem)
  const openEditor = useDeskStore((state) => state.openEditor)
  const joining = useDeskStore((state) => state.chosen !== null)
  const chosen = useDeskStore((state) => state.chosen?.includes(card.id) ?? false)
  const found = useDeskStore((state) => (state.query.trim() ? (matchesQuery(card, state.query) ? 'hit' : 'dim') : undefined))
  // Search never dims a chosen Card.
  const search = chosen && found === 'dim' ? undefined : found
  const feedback = useWinFeedback()

  const items = usableItems(card)
  const title = displayTitle(card)
  const ink = hasInk(card) ? card.ink : undefined
  const shown = items.slice(0, SHOWN_ITEMS)
  const checked = items.filter((item) => item.done).length
  const finished = isFinished(card)
  // The seal takes the top-right corner, so a pinned finished Card moves its pin left of it.
  const pinBesideSeal = finished && card.pinned
  const clip = purposeId && clipColor ? { purposeId, color: clipColor, label: purposeName ?? t('noteCount', joinedCount ?? 0) } : null

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return
    if (joining && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      useDeskStore.getState().toggleChosen(card.id)
    } else if (event.key === 'Enter') openEditor(card.id)
  }

  const { x, y, tilt, z } = card.position
  const style = {
    '--x': `${x}px`,
    '--y': `${y}px`,
    '--tilt': `${tilt}deg`,
    '--z': z,
    '--b': `var(--b-preview, var(--color-${color}))`,
    // A Purpose is outlined in its group's color.
    ...(joinedCount && clipColor && { '--clip': `var(--color-${clipColor})` }),
  } as CSSProperties

  return (
    <article
      data-card-id={card.id}
      data-search={search}
      data-finished={finished ? '' : undefined}
      data-group={groupMark}
      data-purpose={joinedCount ? '' : undefined}
      data-chosen={chosen ? '' : undefined}
      role={joining ? 'checkbox' : undefined}
      aria-checked={joining ? chosen : undefined}
      tabIndex={0}
      aria-label={cardName(card, t)}
      onKeyDown={onKeyDown}
      style={style}
      className="group/card card-tint absolute top-0 left-0 z-(--z) w-[236px] cursor-pointer rounded-[14px] border border-[color:color-mix(in_oklab,var(--b)_18%,transparent)] px-[15px] pt-3.5 pb-3 card-shadow [transform:translate(var(--x),var(--y))_rotate(var(--tilt))] group-data-far:p-[22px] group-data-tidying:transition-transform group-data-tidying:duration-500 group-data-tidying:ease-[cubic-bezier(.3,.7,.2,1)] data-lifted:z-[100000] data-lifted:cursor-grabbing data-lifted:[--card-drop:var(--shadow-lift)] data-lifted:[transform:translate(var(--x),var(--y))_scale(1.04)] data-purpose:card-stack group-data-far:data-purpose:border-[5px] data-[group=dim]:opacity-[.18] data-[group=in]:[--card-ring:0_0_0_3px_var(--color-ink)] data-[search=dim]:opacity-[.18] data-[search=hit]:[--card-ring:0_0_0_3px_var(--color-ink)] data-chosen:[--card-ring:0_0_0_4px_var(--color-ink)] data-finished:card-won data-celebrate:animate-pop data-returning:pointer-events-none data-returning:z-[100000] data-returning:[transition:translate_.35s_ease,transform_.35s_ease] data-into-jar:pointer-events-none data-into-jar:z-[100000] data-into-jar:[transform:translate(var(--x),var(--y))_rotate(24deg)_scale(.12)] data-into-jar:opacity-0 data-into-jar:[transition:translate_.45s_cubic-bezier(.5,0,.8,.4),transform_.45s_ease,opacity_.45s_ease]"
    >
      {/* The far look: a large title; a Card with nothing but handwriting shows its handwriting instead. */}
      {!title && ink ? (
        <div data-far-ink="" aria-hidden="true" className="hidden group-data-far:block">
          <InkView ink={ink} maxHeight={FAR_INK_MAX_HEIGHT_PX} />
        </div>
      ) : (
        <p
          aria-hidden="true"
          className={`hidden font-display text-[34px] leading-[1.2] font-semibold text-balance [overflow-wrap:anywhere] group-data-far:line-clamp-3 ${finished ? 'text-accent-ink' : ''}`}
        >
          {title}
        </p>
      )}

      {/* Outside the near-look block, so the seal also marks the Card when zoomed out. */}
      {finished && (
        <span
          data-seal=""
          aria-hidden="true"
          className="absolute -top-3 -right-2.5 grid size-[34px] rotate-[-12deg] place-items-center rounded-full bg-accent text-on-accent shadow-[0_0_0_3px_var(--color-paper),0_4px_10px_rgb(0_0_0/0.18)] group-data-celebrate/card:animate-stamp"
        >
          <Check size={18} strokeWidth={3} />
        </span>
      )}

      {/* Top left: the seal has the other corner. */}
      {chosen && (
        <span
          data-chosen-mark=""
          aria-hidden="true"
          className="absolute -top-[13px] -left-[13px] grid size-[34px] place-items-center rounded-full bg-ink text-paper shadow-[0_0_0_3px_var(--color-paper)] group-data-far:-top-[22px] group-data-far:-left-[22px] group-data-far:size-[60px]"
        >
          <Check strokeWidth={3} className="size-[18px] group-data-far:size-[34px]" />
        </span>
      )}

      {clip && <FarCardClip color={clip.color} count={joinedCount} />}

      <div inert={joining} className="flex flex-col gap-2 group-data-far:hidden">
        {card.pinned && (
          <Pin
            size={14}
            role="img"
            aria-label={t('pinned')}
            className={`absolute top-[13px] fill-current text-pencil ${pinBesideSeal ? 'right-[38px]' : 'right-3'}`}
          />
        )}
        {card.title && (
          <h3
            className={`font-display text-[16.5px] leading-[1.3] font-semibold text-balance [overflow-wrap:anywhere] ${pinBesideSeal ? 'pr-10' : 'pr-[18px]'} ${finished ? 'text-accent-ink' : ''}`}
          >
            {card.title}
          </h3>
        )}
        {card.body && (
          <p className="line-clamp-7 text-[14.5px] whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">{card.body}</p>
        )}
        {ink && <InkView ink={ink} maxHeight={INK_MAX_HEIGHT_PX} />}
        {shown.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {shown.map((item) => (
              <li key={item.id} className="flex items-start gap-[9px] text-[14.5px] leading-[1.4] [overflow-wrap:anywhere]">
                <span className="mt-px">
                  <ItemCheck
                    done={item.done}
                    label={item.text}
                    onToggle={(box) => feedback.itemToggled(toggleItem(card.id, item.id), card.id, box)}
                  />
                </span>
                <span className={item.done ? 'text-pencil line-through decoration-[color-mix(in_oklab,var(--color-pencil)_60%,transparent)]' : undefined}>
                  {item.text}
                </span>
              </li>
            ))}
          </ul>
        )}
        {items.length > shown.length && <p className="text-[13px] text-pencil">{t('more', items.length - shown.length)}</p>}
        {items.length > 0 && (
          <footer className="text-[12.5px] text-pencil tabular-nums">
            {finished ? (
              <span className="inline-flex items-center gap-[5px] rounded-full bg-accent py-0.5 pr-2.5 pl-2 font-semibold text-on-accent">
                <JarIcon size={15} strokeWidth={2} aria-hidden="true" />
                {t('toJar')}
              </span>
            ) : (
              `${checked}/${items.length}`
            )}
          </footer>
        )}
        {clip && <CardClip {...clip} highlighted={groupMark === 'in'} />}
      </div>
    </article>
  )
})
