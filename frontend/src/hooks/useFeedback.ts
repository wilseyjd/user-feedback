import { useEffect, useState } from 'react'
import { listFeedback } from '../api/feedback'
import type { FeedbackListParams } from '../api/feedback'
import type { PaginatedFeedback } from '../types/feedback'

export function useFeedback(params: FeedbackListParams) {
  const [data, setData] = useState<PaginatedFeedback | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const key = JSON.stringify(params)

  useEffect(() => {
    setLoading(true)
    setError(null)
    listFeedback(params)
      .then(setData)
      .catch((e) => setError(e.message || 'Failed to load'))
      .finally(() => setLoading(false))
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  return { data, loading, error, refetch: () => listFeedback(params).then(setData) }
}
