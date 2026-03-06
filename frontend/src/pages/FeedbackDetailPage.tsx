import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { getFeedback } from '../api/feedback'
import type { FeedbackItem } from '../types/feedback'
import { StatusBadge } from '../components/feedback/StatusBadge'
import { CategoryBadge } from '../components/feedback/CategoryBadge'
import { PriorityBadge } from '../components/feedback/PriorityBadge'
import { VoteButton } from '../components/voting/VoteButton'
import { WatchButton } from '../components/watching/WatchButton'
import { CommentList } from '../components/comments/CommentList'
import { MarkdownRenderer } from '../components/common/MarkdownRenderer'
import { useAuthStore } from '../store/authStore'
import { formatDistanceToNow } from 'date-fns'

export function FeedbackDetailPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>()
  const [item, setItem] = useState<FeedbackItem | null>(null)
  const [voteCount, setVoteCount] = useState(0)
  const [hasVoted, setHasVoted] = useState(false)
  const [isWatching, setIsWatching] = useState(false)
  const [loading, setLoading] = useState(true)
  const user = useAuthStore((s) => s.user)

  useEffect(() => {
    if (!id) return
    getFeedback(id)
      .then((data) => {
        setItem(data)
        setVoteCount(data.vote_count)
        setHasVoted(data.user_has_voted)
        setIsWatching(data.user_is_watching)
      })
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-10 text-gray-400">Loading…</div>
  }

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-center">
        <p className="text-gray-500">Feedback item not found.</p>
        <Link to={`/apps/${slug}`} className="mt-4 text-brand-600 hover:underline text-sm">
          ← Back to board
        </Link>
      </div>
    )
  }

  const isMerged = !!item.merged_into_id

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <Helmet>
        <title>{item.title} — Feedback Hub</title>
        <meta property="og:title" content={item.title} />
        <meta property="og:description" content={item.description?.slice(0, 150) || `Feedback for ${slug}`} />
        <meta property="og:url" content={window.location.href} />
      </Helmet>

      <Link to={`/apps/${slug}`} className="text-sm text-brand-600 hover:underline mb-4 inline-block">
        ← Back to board
      </Link>

      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
        {isMerged && (
          <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
            This item has been merged into another. Votes have been consolidated.
          </div>
        )}

        <div className="flex gap-4">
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

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start gap-2 mb-3">
              {item.is_pinned && <span className="text-xs text-brand-600">📌</span>}
              <h1 className="text-lg font-bold text-gray-900 leading-snug">{item.title}</h1>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <StatusBadge status={item.status} />
              <CategoryBadge category={item.category} />
              <PriorityBadge priority={item.priority} />
              {item.milestone && (
                <span className="text-xs text-gray-500 border border-gray-200 px-2 py-0.5 rounded">
                  {item.milestone}
                </span>
              )}
            </div>

            {item.description && (
              <MarkdownRenderer content={item.description} className="text-gray-700 mb-4" />
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400">
              <span>by {item.author.display_name || 'Anonymous'}</span>
              <span>{formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}</span>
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
        </div>
      </div>

      <CommentList itemId={item.id} />
    </main>
  )
}
