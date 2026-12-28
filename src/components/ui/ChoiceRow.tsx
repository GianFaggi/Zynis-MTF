type ChoiceRowProps = {
  label: string
  /** A short quiet text at the end of the row. */
  detail?: string
  chosen: boolean
  onClick: () => void
}

/** One option of a short list, as a full-width toggle; chosen is an ink outline, never the accent. */
export function ChoiceRow({ label, detail, chosen, onClick }: ChoiceRowProps) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onClick}
      className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl bg-hover px-3 py-2 text-left font-medium aria-pressed:inset-ring-2 aria-pressed:inset-ring-ink"
    >
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{label}</span>
      {detail && <small className="flex-none text-[13px] font-normal text-pencil">{detail}</small>}
    </button>
  )
}
