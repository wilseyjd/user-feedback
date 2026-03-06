import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import type { FeedbackItem } from '../../types/feedback'
import { StatusBadge } from './StatusBadge'
import { CategoryBadge } from './CategoryBadge'
import { VoteButton } from '../voting/VoteButton'
import { WatchButton } from '../watching/WatchButton'
import { useAuthStore } from '../../store/authStore'

interface FeedbackCardProps {
  item: FeedbackItem
  appSlug: string
}

export function FeedbackCard({ item, appSlug }: FeedbackCardProps) {
  const user = useAuthStore((s) => s.user)
  const [voteCount, setVoteCount] = useState(item.vote_count)
  const [hasVoted, setHasVoted] = useState(item.user_has_voted)
  const [isWatching, setIsWatching] = useState(item.user_is_watching)

  const isMerged = !!item.merged_into_id

  return (
    <article
      className="bg-white border border-gray-200 rounded-lg p-4 flex gap-4 hover:border-gray-300 transition-colors"
      aria-label={item.title}
    >
      {/* Vote button */}
      <div className="shrink-0">
        <VoteButton
          itemId={item.id}
          voteCount={voteCount}
          hasVoted={hasVoted}
          onVoteChange={(newCount, voted) => {
            setVoteCount(newCount)
            setHasVoted(voted)
          }}
        />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-start gap-2">
          {item.is_pinned && (
            <span className="text-xs font-medium text-brand-600" aria-label="Pinned">📌 Pinned</span>
          )}
          <Link
            to={`/apps/${appSlug}/feedback/${item.id}`}
            className="text-sm font-semibold text-gray-900 hover:text-brand-700 leading-snug"
          >
            {item.title}
          </Link>
          {isMerged && (
            <span className="text-xs text-gray-400 italic">Merged</span>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={item.status} />
          <CategoryBadge category={item.category} />
          {item.milestone && (
            <span className="text-xs text-gray-500 border border-gray-200 px-1.5 py-0.5 rounded">
              {item.milestone}
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-400">
          <span>by {item.author.display_name || 'Anonymous'}</span>
          <span>{formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}</span>
          {item.comment_count > 0 && (
            <span>{item.comment_count} comment{item.comment_count !== 1 ? 's' : ''}</span>
          )}
          {user && (
            <WatchButton
              itemId={item.id}
              isWatching={isWatching}
              watcherCount={item.watcher_count}
              onWatchChange={setIsWatching}
            />
          )}
        </div>
      </div>
    </article>
  )
}
