import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '../types/user'

interface AuthState {
  user: User | null
  token: string | null
  hasSeenWelcome: boolean
  setAuth: (user: User, token: string) => void
  setUser: (user: User) => void
  setHasSeenWelcome: () => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      hasSeenWelcome: false,

      setAuth: (user, token) => {
        localStorage.setItem('access_token', token)
        set({ user, token })
      },

      setUser: (user) => set({ user }),

      setHasSeenWelcome: () => set({ hasSeenWelcome: true }),

      clearAuth: () => {
        localStorage.removeItem('access_token')
        set({ user: null, token: null })
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        hasSeenWelcome: state.hasSeenWelcome,
      }),
    }
  )
)
