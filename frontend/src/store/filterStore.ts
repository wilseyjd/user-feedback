import { create } from 'zustand'
import type { Status, Category } from '../types/feedback'

interface FilterState {
  statuses: Status[]
  categories: Category[]
  sort: 'votes' | 'newest' | 'updated' | 'comments'
  tab: 'all' | 'recent' | 'my_votes' | 'my_watches' | 'my_submissions'
  setStatuses: (s: Status[]) => void
  setCategories: (c: Category[]) => void
  setSort: (s: FilterState['sort']) => void
  setTab: (t: FilterState['tab']) => void
  reset: () => void
}

export const useFilterStore = create<FilterState>()((set) => ({
  statuses: [],
  categories: [],
  sort: 'votes',
  tab: 'all',
  setStatuses: (statuses) => set({ statuses }),
  setCategories: (categories) => set({ categories }),
  setSort: (sort) => set({ sort }),
  setTab: (tab) => set({ tab }),
  reset: () => set({ statuses: [], categories: [], sort: 'votes', tab: 'all' }),
}))
