import { Paperclip } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useT } from '../i18n'
import type { AreaColor } from '../types'
import { useDeskStore } from './deskStore'

type CardClipProps = {
  purposeId: string
  color: AreaColor
  /** The Purpose's name on a joined Card; how many notes on the Purpose. */
  label: string
  /** The Card's group is the highlighted one. */
  highlighted: boolean
}

const colorVariable = (color: AreaColor) => ({ '--clip': `var(--color-${color})` }) as CSSProperties

/** The clip of a Card in a group (#56), near look: highlights the group, or ends the highlight. */
export function CardClip({ purposeId, color, label, highlighted }: CardClipProps) {
  const t = useT()
  const { showGroup, clearGroup } = useDeskStore.getState()
  return (
    <button
      type="button"
      data-clip={color}
      aria-label={t('clipName', label)}
      aria-pressed={highlighted}
      onClick={() => (highlighted ? clearGroup() : showGroup(purposeId))}
      style={colorVariable(color)}
      className="relative flex h-7 max-w-full cursor-pointer items-center gap-1.5 self-start rounded-full bg-[color-mix(in_oklab,var(--b)_24%,var(--color-sheet))] pr-[11px] pl-1 text-[13px] font-semibold text-ink-2 after:absolute after:-inset-1.5"
    >
      <span className="grid size-5 flex-none place-items-center rounded-full bg-(--clip) text-sheet">
        <Paperclip size={14} strokeWidth={2.25} aria-hidden="true" />
      </span>
      <span className="truncate">{label}</span>
    </button>
  )
}

/** The clip in the far look: only a mark, since it would be too small to tap. */
export function FarCardClip({ color, count }: { color: AreaColor; count?: number }) {
  return (
    <span
      aria-hidden="true"
      data-far-clip={color}
      style={colorVariable(color)}
      className="mt-2 hidden items-center gap-2.5 text-2xl font-semibold text-ink-2 tabular-nums group-data-far:flex"
    >
      <span className="grid size-[46px] flex-none place-items-center rounded-full bg-(--clip) text-sheet">
        <Paperclip size={30} strokeWidth={2.25} />
      </span>
      {count}
    </span>
  )
}
