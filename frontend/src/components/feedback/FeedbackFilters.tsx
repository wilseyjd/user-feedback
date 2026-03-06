import clsx from 'clsx'
import type { Status, Category } from '../../types/feedback'
import { useFilterStore } from '../../store/filterStore'
import { useAuthStore } from '../../store/authStore'

const STATUSES: Status[] = ['backlog', 'under_review', 'planned', 'in_progress', 'completed', 'wont_fix']
const STATUS_LABELS: Record<Status, string> = {
  backlog: 'Backlog', under_review: 'Under Review', planned: 'Planned',
  in_progress: 'In Progress', completed: 'Completed', wont_fix: "Won't Fix",
}
const CATEGORIES: Category[] = ['bug', 'feature_request', 'enhancement']
const CATEGORY_LABELS: Record<Category, string> = {
  bug: 'Bug', feature_request: 'Feature', enhancement: 'Enhancement',
}

export function FeedbackFilters() {
  const { statuses, categories, setStatuses, setCategories } = useFilterStore()
  const user = useAuthStore((s) => s.user)

  function toggleStatus(s: Status) {
    setStatuses(statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s])
  }
  function toggleCategory(c: Category) {
    setCategories(categories.includes(c) ? categories.filter((x) => x !== c) : [...categories, c])
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Status</p>
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => toggleStatus(s)}
              aria-pressed={statuses.includes(s)}
              className={clsx(
                'px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                statuses.includes(s)
                  ? 'bg-brand-600 border-brand-600 text-white'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              )}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Category</p>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => toggleCategory(c)}
              aria-pressed={categories.includes(c)}
              className={clsx(
                'px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                categories.includes(c)
                  ? 'bg-brand-600 border-brand-600 text-white'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              )}
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
