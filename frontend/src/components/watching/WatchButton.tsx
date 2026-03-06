import { useState } from 'react'
import clsx from 'clsx'
import { watchItem, unwatchItem } from '../../api/watches'
import { useAuthStore } from '../../store/authStore'

interface WatchButtonProps {
  itemId: string
  isWatching: boolean
  watcherCount: number
  onWatchChange: (isWatching: boolean) => void
}

export function WatchButton({ itemId, isWatching, watcherCount, onWatchChange }: WatchButtonProps) {
  const user = useAuthStore((s) => s.user)
  const [loading, setLoading] = useState(false)

  if (!user) return null

  async function handleClick() {
    if (loading) return
    setLoading(true)
    try {
      if (isWatching) {
        await unwatchItem(itemId)
        onWatchChange(false)
      } else {
        await watchItem(itemId)
        onWatchChange(true)
      }
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      title={isWatching ? 'Stop watching this item' : 'Watch for status updates (no vote required)'}
      aria-label={isWatching ? 'Stop watching' : 'Watch this item'}
      className={clsx(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm border transition-colors focus-visible:ring-2 focus-visible:ring-brand-500',
        isWatching
          ? 'bg-gray-100 border-gray-300 text-gray-700'
          : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
      )}
    >
      <svg className="w-3.5 h-3.5" fill={isWatching ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
      {isWatching ? 'Watching' : 'Watch'}
      {watcherCount > 0 && <span className="text-xs text-gray-400">({watcherCount})</span>}
    </button>
  )
}
