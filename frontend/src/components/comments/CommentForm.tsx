import { useState } from 'react'
import { createComment } from '../../api/comments'
import type { Comment } from '../../types/comment'
import { useAuthStore } from '../../store/authStore'
import { Link } from 'react-router-dom'

interface CommentFormProps {
  itemId: string
  isAdmin?: boolean
  onCreated: (comment: Comment) => void
}

export function CommentForm({ itemId, isAdmin, onCreated }: CommentFormProps) {
  const user = useAuthStore((s) => s.user)
  const [body, setBody] = useState('')
  const [isQuestion, setIsQuestion] = useState(false)
  const [loading, setLoading] = useState(false)

  if (!user) {
    return (
      <p className="text-sm text-gray-500">
        <Link to="/login" className="text-brand-600 hover:underline">Sign in</Link> to comment.
      </p>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!body.trim()) return
    setLoading(true)
    try {
      const comment = await createComment(itemId, body.trim(), isAdmin ? isQuestion : false)
      onCreated(comment)
      setBody('')
      setIsQuestion(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Add a comment…"
        rows={3}
        maxLength={2000}
        required
        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-vertical"
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isAdmin && (
            <label className="flex items-center gap-1.5 text-sm text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={isQuestion}
                onChange={(e) => setIsQuestion(e.target.checked)}
                className="rounded border-gray-300"
              />
              Ask the community a question
            </label>
          )}
        </div>
        <button
          type="submit"
          disabled={loading || !body.trim()}
          className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-md hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? 'Posting…' : 'Post comment'}
        </button>
      </div>
    </form>
  )
}
