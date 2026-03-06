import { useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { getMe, logout as apiLogout } from '../api/auth'

export function useAuth() {
  const { user, token, setUser, clearAuth } = useAuthStore()

  useEffect(() => {
    if (token && !user) {
      getMe()
        .then(setUser)
        .catch(() => clearAuth())
    }
  }, [token, user, setUser, clearAuth])

  async function logout() {
    try {
      await apiLogout()
    } finally {
      clearAuth()
    }
  }

  return {
    user,
    isAuthenticated: !!user,
    isAdmin: user?.is_admin ?? false,
    logout,
  }
}
