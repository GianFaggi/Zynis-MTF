import { useEffect } from 'react'
import { useDeskStore } from './deskStore'

/** `Esc` on the Desk, one thing per press: search, then joining, then the highlighted group. An open sheet owns it. */
export function useDeskEscape() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('[aria-modal="true"]')) return
      const { searchOpen, chosen, toggleSearch, stopJoining, clearGroup } = useDeskStore.getState()
      if (searchOpen) toggleSearch()
      else if (chosen) stopJoining()
      else clearGroup()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
}
