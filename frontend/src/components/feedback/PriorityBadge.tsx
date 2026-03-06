import clsx from 'clsx'
import type { Priority } from '../../types/feedback'

const PRIORITY_CONFIG: Record<Priority, { label: string; className: string }> = {
  none: { label: '', className: '' },
  low: { label: 'Low', className: 'bg-gray-100 text-gray-600' },
  medium: { label: 'Medium', className: 'bg-yellow-100 text-yellow-700' },
  high: { label: 'High', className: 'bg-orange-100 text-orange-700' },
  critical: { label: 'Critical', className: 'bg-red-100 text-red-700' },
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const config = PRIORITY_CONFIG[priority]
  if (!config.label) return null
  return (
    <span className={clsx('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium', config.className)}>
      {config.label} priority
    </span>
  )
}
