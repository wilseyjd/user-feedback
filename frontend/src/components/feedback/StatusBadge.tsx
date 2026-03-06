import clsx from 'clsx'
import type { Status } from '../../types/feedback'

const STATUS_CONFIG: Record<Status, { label: string; className: string }> = {
  backlog: { label: 'Backlog', className: 'bg-gray-100 text-gray-700' },
  under_review: { label: 'Under Review', className: 'bg-yellow-100 text-yellow-800' },
  planned: { label: 'Planned', className: 'bg-blue-100 text-blue-800' },
  in_progress: { label: 'In Progress', className: 'bg-purple-100 text-purple-800' },
  completed: { label: 'Completed', className: 'bg-green-100 text-green-800' },
  wont_fix: { label: "Won't Fix", className: 'bg-red-100 text-red-700' },
}

export function StatusBadge({ status }: { status: Status }) {
  const config = STATUS_CONFIG[status] ?? { label: status, className: 'bg-gray-100 text-gray-700' }
  return (
    <span className={clsx('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium', config.className)}>
      {config.label}
    </span>
  )
}
