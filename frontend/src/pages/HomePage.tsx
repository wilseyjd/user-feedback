import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listApps } from '../api/apps'
import type { App } from '../types/app'
import { LoadingSkeleton } from '../components/common/LoadingSkeleton'
import { EmptyState } from '../components/common/EmptyState'
import { useAuth } from '../hooks/useAuth'

export function HomePage() {
  const [apps, setApps] = useState<App[]>([])
  const [loading, setLoading] = useState(true)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    listApps().then(setApps).finally(() => setLoading(false))
  }, [])

  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Feedback Hub</h1>
        <p className="mt-2 text-gray-600">
          Share ideas, vote on what matters, and track progress across all your apps.
        </p>
        {!isAuthenticated && (
          <Link
            to="/login"
            className="mt-4 inline-flex items-center px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-md hover:bg-brand-700"
          >
            Sign in to vote and submit
          </Link>
        )}
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : apps.length === 0 ? (
        <EmptyState
          title="No apps yet"
          description="The admin hasn't added any apps yet. Check back soon."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {apps.map((app) => (
            <Link
              key={app.id}
              to={`/apps/${app.slug}`}
              className="bg-white border border-gray-200 rounded-xl p-5 hover:border-brand-400 hover:shadow-sm transition-all"
            >
              <div className="flex items-start gap-3">
                {app.icon_url ? (
                  <img
                    src={app.icon_url}
                    alt=""
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-sm shrink-0">
                    {app.name[0].toUpperCase()}
                  </div>
                )}
                <div>
                  <h2 className="font-semibold text-gray-900">{app.name}</h2>
                  {app.description && (
                    <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{app.description}</p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
