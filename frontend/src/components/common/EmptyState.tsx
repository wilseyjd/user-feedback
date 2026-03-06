import { Link } from 'react-router-dom'

interface EmptyStateProps {
  title: string
  description?: string
  action?: { label: string; to: string }
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="text-center py-16 px-4">
      <p className="text-lg font-medium text-gray-700">{title}</p>
      {description && <p className="mt-2 text-gray-500">{description}</p>}
      {action && (
        <Link
          to={action.to}
          className="mt-6 inline-flex items-center px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-md hover:bg-brand-700"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}
