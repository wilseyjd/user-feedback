import { useEffect, useState } from 'react'
import { useDebounce } from './useDebounce'
import { getSimilarItems } from '../api/feedback'
import type { SimilarItem } from '../types/feedback'

export function useSimilarItems(title: string, appId: string) {
  const [items, setItems] = useState<SimilarItem[]>([])
  const debouncedTitle = useDebounce(title, 300)

  useEffect(() => {
    if (debouncedTitle.length < 5 || !appId) {
      setItems([])
      return
    }
    getSimilarItems(debouncedTitle, appId)
      .then(setItems)
      .catch(() => setItems([]))
  }, [debouncedTitle, appId])

  return items
}
