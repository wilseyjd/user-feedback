import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { getApp } from '../api/apps'
import type { App } from '../types/app'
import type { FeedbackItem } from '../types/feedback'
import { useFeedback } from '../hooks/useFeedback'
import { useFilterStore } from '../store/filterStore'
import { useAuthStore } from '../store/authStore'
import { FeedbackCard } from '../components/feedback/FeedbackCard'
import { FeedbackFilters } from '../components/feedback/FeedbackFilters'
import { LoadingSkeleton } from '../components/common/LoadingSkeleton'
import { EmptyState } from '../components/common/EmptyState'
import clsx from 'clsx'

type Tab = 'all' | 'recent' | 'my_votes' | 'my_watches' | 'my_submissions'

const TAB_LABELS: Record<Tab, string> = {
  all: 'All',
  recent: 'Recent Updates',
  my_votes: 'My Votes',
  my_watches: 'My Watches',
  my_submissions: 'My Submissions',
}

export function AppBoardPage() {
  const { slug } = useParams<{ slug: string }>()
  const [app, setApp] = useState<App | null>(null)
  const user = useAuthStore((s) => s.user)
  const { statuses, categories, sort, setSort } = useFilterStore()
  const [activeTab, setActiveTab] = useState<Tab>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (slug) getApp(slug).then(setApp)
  }, [slug])

  useEffect(() => {
    setPage(1)
  }, [activeTab, statuses, categories, sort])

  const feedbackParams = {
    app_slug: slug,
    status: statuses.length > 0 ? statuses : undefined,
    category: categories.length > 0 ? categories : undefined,
    sort,
    page,
    page_size: 20,
    recent_updates: activeTab === 'recent',
    my_votes: activeTab === 'my_votes',
    my_watches: activeTab === 'my_watches',
    my_submissions: activeTab === 'my_submissions',
  }

  const { data, loading } = useFeedback(feedbackParams)
  const tabs: Tab[] = user
    ? ['all', 'recent', 'my_votes', 'my_watches', 'my_submissions']
    : ['all', 'recent']

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      {app && (
        <Helmet>
          <title>{app.name} Feedback — Feedback Hub</title>
          <meta property="og:title" content={`${app.name} Feedback`} />
          <meta property="og:description" content={app.description || `Share and vote on feedback for ${app.name}`} />
        </Helmet>
      )}

      <div className="flex items-start justify-between mb-6 gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{app?.name ?? slug} Feedback</h1>
          {app?.description && <p className="text-sm text-gray-500 mt-1">{app.description}</p>}
        </div>
        {user && (
          <Link
            to={`/apps/${slug}/submit`}
            className="shrink-0 px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-md hover:bg-brand-700"
          >
            Submit Idea
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6 overflow-x-auto">
        <nav className="flex gap-0 -mb-px" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={clsx(
                'px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors',
                activeTab === tab
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              )}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex gap-6">
        {/* Sidebar filters */}
        <aside className="hidden md:block w-48 shrink-0">
          <div className="sticky top-20">
            <div className="mb-4">
              <label htmlFor="sort" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Sort by
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-sm focus:ring-brand-500"
              >
                <option value="votes">Most Votes</option>
                <option value="newest">Newest</option>
                <option value="updated">Recently Updated</option>
                <option value="comments">Most Comments</option>
              </select>
            </div>
            <FeedbackFilters />
          </div>
        </aside>

        {/* Feed */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <LoadingSkeleton />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title={activeTab === 'all' && (!data || data.total === 0)
                ? `Be the first to share an idea for ${app?.name ?? 'this app'}.`
                : 'No items match your filters.'
              }
              description={activeTab === 'all' && (!data || data.total === 0)
                ? `Feature request? Bug? Enhancement? All feedback helps make ${app?.name ?? 'this app'} better.`
                : undefined
              }
              action={user && activeTab === 'all' ? { label: 'Submit an Idea', to: `/apps/${slug}/submit` } : undefined}
            />
          ) : (
            <div className="space-y-3">
              {data.items.map((item: FeedbackItem) => (
                <FeedbackCard key={item.id} item={item} appSlug={slug!} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {data && data.pages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-500">Page {page} of {data.pages}</span>
              <button
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                disabled={page === data.pages}
                className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
