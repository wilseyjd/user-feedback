import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'
import type { Comment } from '../../types/comment'
import { updateComment, deleteComment } from '../../api/comments'

interface CommentItemProps {
  comment: Comment
  onDeleted: (id: string) => void
  onUpdated: (updated: Comment) => void
}

export function CommentItem({ comment, onDeleted, onUpdated }: CommentItemProps) {
  const [editing, setEditing] = useState(false)
  const [editBody, setEditBody] = useState(comment.body)
  const [loading, setLoading] = useState(false)

  async function handleSave() {
    setLoading(true)
    try {
      const updated = await updateComment(comment.id, editBody)
      onUpdated(updated)
      setEditing(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this comment?')) return
    setLoading(true)
    try {
      await deleteComment(comment.id)
      onDeleted(comment.id)
    } finally {
      setLoading(false)
    }
  }

  const authorName = comment.author.display_name || 'Anonymous'

  return (
    <div
      className={clsx('rounded-lg p-4 border', {
        'bg-brand-50 border-brand-200': comment.is_admin_question,
        'bg-gray-50 border-gray-200': comment.is_admin_comment && !comment.is_admin_question,
        'bg-white border-gray-100': !comment.is_admin_comment,
      })}
    >
      {comment.is_admin_question && (
        <p className="text-xs font-semibold text-brand-700 mb-2 flex items-center gap-1">
          <span aria-hidden>❓</span> {authorName} wants your input:
        </p>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          {editing ? (
            <div className="space-y-2">
              <textarea
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                rows={3}
                className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                maxLength={2000}
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="text-xs px-3 py-1 bg-brand-600 text-white rounded hover:bg-brand-700 disabled:opacity-50"
                >
                  Save
                </button>
                <button onClick={() => setEditing(false)} className="text-xs px-3 py-1 border border-gray-300 rounded text-gray-600">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-800 whitespace-pre-wrap">{comment.body}</p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-400">
            <span className="font-medium text-gray-600">
              {authorName}
              {comment.author.is_admin && (
                <span className="ml-1 px-1.5 py-0.5 bg-brand-100 text-brand-700 rounded text-xs font-semibold">Team</span>
              )}
            </span>
            <span>{formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}</span>
            {comment.edited_at && <span>(edited)</span>}
          </div>
        </div>

        {comment.can_edit && !editing && (
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => setEditing(true)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              className="text-xs text-red-400 hover:text-red-600 ml-1"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
