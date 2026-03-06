import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createFeedback } from '../../api/feedback'
import { useSimilarItems } from '../../hooks/useSimilarItems'
import { SimilarItemsAlert } from './SimilarItemsAlert'
import type { Category } from '../../types/feedback'

interface FeedbackFormProps {
  appId: string
  appSlug: string
}

export function FeedbackForm({ appId, appSlug }: FeedbackFormProps) {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<Category>('feature_request')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dismissedSimilar, setDismissedSimilar] = useState(false)

  const similarItems = useSimilarItems(title, appId)
  const showSimilar = similarItems.length > 0 && !dismissedSimilar && title.length >= 5

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (showSimilar) {
      // Prompt user to confirm they want to proceed despite similar items
    }
    setLoading(true)
    setError(null)
    try {
      const item = await createFeedback({ app_id: appId, title, description: description || undefined, category })
      navigate(`/apps/${appSlug}/feedback/${item.id}`)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg || 'Failed to submit. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
          Title <span aria-hidden>*</span>
        </label>
        <input
          id="title"
          type="text"
          required
          minLength={10}
          maxLength={150}
          value={title}
          onChange={(e) => { setTitle(e.target.value); setDismissedSimilar(false) }}
          placeholder="Describe your idea in one sentence"
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <p className="mt-1 text-xs text-gray-400">{title.length}/150 characters</p>

        {showSimilar && (
          <SimilarItemsAlert
            items={similarItems}
            appSlug={appSlug}
            onDismiss={() => setDismissedSimilar(true)}
          />
        )}
      </div>

      <div>
        <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
          Category <span aria-hidden>*</span>
        </label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="feature_request">Feature Request</option>
          <option value="enhancement">Enhancement</option>
          <option value="bug">Bug</option>
        </select>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description <span className="text-gray-400">(optional)</span>
        </label>
        <textarea
          id="description"
          rows={5}
          maxLength={5000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Provide more context, use cases, or examples…"
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-vertical"
        />
        <p className="mt-1 text-xs text-gray-400">{description.length}/5000 characters · Markdown supported</p>
      </div>

      <button
        type="submit"
        disabled={loading || title.length < 10}
        className="w-full py-2.5 px-4 bg-brand-600 text-white text-sm font-medium rounded-md hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        {loading ? 'Submitting…' : 'Submit Idea'}
      </button>

      <p className="text-xs text-gray-400 text-center">
        Submitting counts as 1 vote from your balance.
      </p>
    </form>
  )
}
