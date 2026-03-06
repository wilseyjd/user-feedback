import { useEffect, useState } from 'react'
import { getVoteBalance } from '../api/votes'
import { useAuthStore } from '../store/authStore'

export function useVoteBalance() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const [balance, setBalance] = useState<{ total: number; available: number } | null>(null)

  useEffect(() => {
    if (!user) return
    getVoteBalance().then((data) => {
      setBalance({ total: data.total_votes_allocated, available: data.votes_available })
      // Keep user store in sync
      setUser({ ...user, votes_available: data.votes_available })
    })
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return balance
}
