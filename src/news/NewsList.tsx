import { useAppStore } from '../store/appStore'
import type { NewsEntry } from './entries'

/** Messages in the current language, in the order given. Shared by the notice and Settings. */
export function NewsList({ news }: { news: readonly NewsEntry[] }) {
  const language = useAppStore((state) => state.language)

  return (
    <ul className="flex max-w-[52ch] flex-col gap-2 text-sm text-ink-2">
      {news.map((entry) => (
        <li key={entry.id}>{entry.text[language]}</li>
      ))}
    </ul>
  )
}
