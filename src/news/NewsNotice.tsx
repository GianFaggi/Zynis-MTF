import { useId } from 'react'
import { Button } from '../components/ui/Button'
import { useDeskStore } from '../desk/deskStore'
import { useT } from '../i18n'
import { closeNews } from './news'
import { NewsList } from './NewsList'
import { useNewsStore } from './newsStore'

/**
 * "Lo nuevo en MTF" after an update (#58): a sheet of paper under the wordmark, never modal.
 * Its button stays visible while the News scrolls, fading at the foot; it steps aside for the search field.
 */
export function NewsNotice() {
  const t = useT()
  const titleId = useId()
  const notice = useNewsStore((state) => state.notice)
  const searchOpen = useDeskStore((state) => state.searchOpen)

  if (notice.length === 0 || searchOpen) return null

  return (
    <section
      aria-labelledby={titleId}
      className="fixed top-[calc(64px+env(safe-area-inset-top,0px))] left-[calc(14px+env(safe-area-inset-left,0px))] z-10 flex max-h-[min(45dvh,calc(100dvh-224px-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)))] w-[min(360px,calc(100vw-28px))] animate-rise flex-col gap-1.5 rounded-2xl border border-rule bg-sheet pt-2.5 pr-2.5 pl-4 shadow-paper [@media(max-height:480px)]:w-[min(560px,calc(100vw-28px))]"
    >
      <div className="flex flex-none items-center justify-between gap-2">
        <h2 id={titleId} className="font-display text-[17px] leading-tight font-semibold">
          {t('newsTitle')}
        </h2>
        <Button variant="primary" onClick={() => closeNews()}>
          {t('newsClose')}
        </Button>
      </div>
      <div className="min-h-0 overflow-y-auto pr-1.5 pb-3 [mask-image:linear-gradient(to_bottom,black_calc(100%-12px),transparent)]">
        <NewsList news={notice} />
      </div>
    </section>
  )
}
