import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getApp } from '../api/apps'
import type { App } from '../types/app'
import { FeedbackForm } from '../components/feedback/FeedbackForm'
import { ProtectedRoute } from '../components/common/ProtectedRoute'

export function SubmitFeedbackPage() {
  const { slug } = useParams<{ slug: string }>()
  const [app, setApp] = useState<App | null>(null)

  useEffect(() => {
    if (slug) getApp(slug).then(setApp)
  }, [slug])

  return (
    <ProtectedRoute>
      <main className="max-w-2xl mx-auto px-4 py-8">
        <Link to={`/apps/${slug}`} className="text-sm text-brand-600 hover:underline mb-4 inline-block">
          ← Back to board
        </Link>

        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h1 className="text-lg font-bold text-gray-900 mb-1">
            Submit an idea for {app?.name ?? slug}
          </h1>
          <p className="text-sm text-gray-500 mb-6">
            Submitting automatically casts 1 vote from your balance.
          </p>

          {app && <FeedbackForm appId={app.id} appSlug={slug!} />}
        </div>
      </main>
    </ProtectedRoute>
  )
}
