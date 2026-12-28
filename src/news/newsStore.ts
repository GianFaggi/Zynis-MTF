import { create } from 'zustand'
import type { NewsEntry } from './entries'

export interface NewsState {
  /** What the notice tells, newest first; empty = no notice. */
  notice: readonly NewsEntry[]
}

/** The News on screen, decided once at launch by `startNews()`. */
export const useNewsStore = create<NewsState>()(() => ({ notice: [] }))
