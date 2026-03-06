import { useEffect, useState } from 'react'
import { listComments } from '../../api/comments'
import type { Comment } from '../../types/comment'
import { CommentItem } from './CommentItem'
import { CommentForm } from './CommentForm'
import { useAuthStore } from '../../store/authStore'

interface CommentListProps {
  itemId: string
}

export function CommentList({ itemId }: CommentListProps) {
  const user = useAuthStore((s) => s.user)
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listComments(itemId)
      .then(setComments)
      .finally(() => setLoading(false))
  }, [itemId])

  return (
    <section aria-label="Comments">
      <h2 className="text-base font-semibold text-gray-800 mb-4">
        Comments {comments.length > 0 && `(${comments.length})`}
      </h2>

      {loading ? (
        <p className="text-sm text-gray-400">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-gray-400">No comments yet. Be the first to share your thoughts.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              onDeleted={(id) => setComments((prev) => prev.filter((x) => x.id !== id))}
              onUpdated={(updated) => setComments((prev) => prev.map((x) => x.id === updated.id ? updated : x))}
            />
          ))}
        </div>
      )}

      <div className="mt-6">
        <CommentForm
          itemId={itemId}
          isAdmin={user?.is_admin}
          onCreated={(c) => setComments((prev) => [...prev, c])}
        />
      </div>
    </section>
  )
}
