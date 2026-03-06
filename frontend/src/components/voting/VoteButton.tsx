import { useState } from 'react'
import clsx from 'clsx'
import { castVote, retractVote } from '../../api/votes'
import { useAuthStore } from '../../store/authStore'

interface VoteButtonProps {
  itemId: string
  voteCount: number
  hasVoted: boolean
  onVoteChange: (newCount: number, hasVoted: boolean, newBalance: number) => void
}

export function VoteButton({ itemId, voteCount, hasVoted, onVoteChange }: VoteButtonProps) {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const [loading, setLoading] = useState(false)

  const hasBalance = (user?.votes_available ?? 0) > 0 || hasVoted
  const noBalance = !hasVoted && (user?.votes_available ?? 0) === 0

  async function handleClick() {
    if (!user || loading) return
    setLoading(true)
    try {
      if (hasVoted) {
        const result = await retractVote(itemId)
        setUser({ ...user, votes_available: result.votes_available })
        onVoteChange(voteCount - 1, false, result.votes_available)
      } else {
        if (noBalance) return
        const result = await castVote(itemId)
        setUser({ ...user, votes_available: result.votes_available })
        onVoteChange(voteCount + 1, true, result.votes_available)
      }
    } catch {
      // error handled silently; user sees no change
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-1 w-12">
        <svg className="w-5 h-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
          <path d="M10 17l-7-7h4V3h6v7h4l-7 7z" />
        </svg>
        <span className="text-sm font-medium text-gray-500">{voteCount}</span>
      </div>
    )
  }

  const tooltip = noBalance
    ? "You've used all your votes. Retract a vote from another item to reassign it."
    : hasVoted
    ? 'Click to retract your vote. You can reassign it elsewhere.'
    : `Vote for this idea (${user.votes_available} votes available)`

  return (
    <button
      onClick={handleClick}
      disabled={loading || (noBalance && !hasVoted)}
      title={tooltip}
      aria-label={`${hasVoted ? 'Retract vote' : 'Cast vote'} — ${voteCount} votes`}
      className={clsx(
        'flex flex-col items-center gap-1 w-12 py-1.5 rounded-lg border transition-colors focus-visible:ring-2 focus-visible:ring-brand-500',
        hasVoted
          ? 'bg-brand-600 border-brand-600 text-white hover:bg-brand-700'
          : noBalance
          ? 'bg-gray-50 border-gray-200 text-gray-300 cursor-not-allowed'
          : 'bg-white border-gray-200 text-gray-600 hover:border-brand-400 hover:text-brand-600'
      )}
    >
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
        <path d="M10 17l-7-7h4V3h6v7h4l-7 7z" />
      </svg>
      <span className="text-sm font-semibold" aria-live="polite">{voteCount}</span>
    </button>
  )
}
