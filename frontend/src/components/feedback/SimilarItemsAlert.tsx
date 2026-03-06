import { Link } from 'react-router-dom'
import type { SimilarItem } from '../../types/feedback'
import { StatusBadge } from './StatusBadge'

interface SimilarItemsAlertProps {
  items: SimilarItem[]
  appSlug: string
  onDismiss: () => void
}

export function SimilarItemsAlert({ items, appSlug, onDismiss }: SimilarItemsAlertProps) {
  if (items.length === 0) return null

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 mt-3" role="alert">
      <p className="text-sm font-medium text-amber-900 mb-2">
        Great minds think alike! These ideas are similar to yours. If one matches, vote on it instead — your vote will carry more weight there.
      </p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between text-sm">
            <Link
              to={`/apps/${appSlug}/feedback/${item.id}`}
              className="text-brand-700 hover:underline font-medium truncate flex-1 mr-3"
            >
              {item.title}
            </Link>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-gray-500">{item.vote_count} votes</span>
              <StatusBadge status={item.status} />
            </div>
          </li>
        ))}
      </ul>
      <button
        onClick={onDismiss}
        className="mt-3 text-xs text-amber-700 hover:text-amber-900 underline"
      >
        None match — continue with my submission
      </button>
    </div>
  )
}
