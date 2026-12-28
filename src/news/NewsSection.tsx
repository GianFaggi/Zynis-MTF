import { useAccountStore } from '../account/accountStore'
import { useT } from '../i18n'
import { NEWS, type NewsEntry } from './entries'
import { lastNews } from './news'
import { NewsList } from './NewsList'

/** The last messages of "Lo nuevo en MTF", to read again in Settings (#58). `entries` is only passed by tests. */
export function NewsSection({ entries = NEWS }: { entries?: readonly NewsEntry[] }) {
  const t = useT()
  const signedIn = useAccountStore((state) => state.email !== null)
  const news = lastNews(entries, signedIn)

  if (news.length === 0) return null

  return (
    <div className="flex flex-col gap-2 py-2">
      <span className="text-xs font-semibold tracking-[0.08em] text-pencil uppercase">{t('newsTitle')}</span>
      <NewsList news={news} />
    </div>
  )
}
