import { Paperclip } from 'lucide-react'
import { useT } from '../i18n'
import { useDeskStore } from './deskStore'

/** The clip button of the Dock (#56): turns joining on and off. Pressed is ink, never the accent. */
export function JoinButton() {
  const t = useT()
  const joining = useDeskStore((state) => state.chosen !== null)
  const { startJoining, stopJoining } = useDeskStore.getState()
  return (
    <button
      type="button"
      aria-label={t('joinCards')}
      title={t('joinCards')}
      aria-pressed={joining}
      onClick={joining ? stopJoining : startJoining}
      className="grid size-[38px] flex-none cursor-pointer place-items-center rounded-full text-ink-2 not-aria-pressed:hover:bg-hover aria-pressed:bg-ink aria-pressed:text-paper"
    >
      <Paperclip size={20} strokeWidth={1.75} aria-hidden="true" />
    </button>
  )
}
