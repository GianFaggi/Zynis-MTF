import type { ReactNode } from 'react'

/** A small bar of controls above the Dock, at most as wide as the screen. Never the accent. */
export function FloatingBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="fixed bottom-[calc(84px+env(safe-area-inset-bottom,0px))] left-1/2 z-10 flex w-max max-w-[calc(100vw-20px)] -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-rule bg-sheet p-2 shadow-paper"
    >
      {children}
    </div>
  )
}
