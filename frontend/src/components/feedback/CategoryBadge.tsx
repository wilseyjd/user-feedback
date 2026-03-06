import clsx from 'clsx'
import type { Category } from '../../types/feedback'

const CATEGORY_CONFIG: Record<Category, { label: string; className: string }> = {
  bug: { label: 'Bug', className: 'bg-red-50 text-red-700' },
  feature_request: { label: 'Feature', className: 'bg-brand-50 text-brand-700' },
  enhancement: { label: 'Enhancement', className: 'bg-teal-50 text-teal-700' },
}

export function CategoryBadge({ category }: { category: Category }) {
  const config = CATEGORY_CONFIG[category] ?? { label: category, className: 'bg-gray-100 text-gray-700' }
  return (
    <span className={clsx('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium', config.className)}>
      {config.label}
    </span>
  )
}
