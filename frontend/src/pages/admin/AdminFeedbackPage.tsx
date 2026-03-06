import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { listFeedback, updateFeedback, archiveItem } from '../../api/feedback'
import type { FeedbackItem } from '../../types/feedback'
import { AdminSidebar } from '../../components/layout/AdminSidebar'
import { AdminRoute } from '../../components/common/AdminRoute'
import { StatusBadge } from '../../components/feedback/StatusBadge'
import { listApps } from '../../api/apps'
import type { App } from '../../types/app'

type StatusType = 'backlog' | 'under_review' | 'planned' | 'in_progress' | 'completed' | 'wont_fix'

export function AdminFeedbackPage() {
  return (
    <AdminRoute>
      <AdminFeedbackContent />
    </AdminRoute>
  )
}

function AdminFeedbackContent() {
  const [items, setItems] = useState<FeedbackItem[]>([])
  const [apps, setApps] = useState<App[]>([])
  const [selectedApp, setSelectedApp] = useState<string | undefined>()
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    listApps().then(setApps)
  }, [])

  useEffect(() => {
    setLoading(true)
    listFeedback({
      app_id: selectedApp,
      page,
      page_size: 50,
      sort: 'votes',
    }).then((data) => {
      setItems(data.items)
      setTotal(data.total)
    }).finally(() => setLoading(false))
  }, [selectedApp, page])

  async function handleStatusChange(itemId: string, status: StatusType) {
    await updateFeedback(itemId, { status })
    setItems((prev) => prev.map((i) => i.id === itemId ? { ...i, status } : i))
  }

  async function handleArchive(itemId: string) {
    if (!confirm('Archive this item? It will be hidden from the public board.')) return
    await archiveItem(itemId)
    setItems((prev) => prev.filter((i) => i.id !== itemId))
  }

  return (
    <div className="flex gap-6 max-w-7xl mx-auto px-4 py-8">
      <AdminSidebar />
      <main className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">Feedback ({total})</h1>
          <select
            value={selectedApp || ''}
            onChange={(e) => { setSelectedApp(e.target.value || undefined); setPage(1) }}
            className="border border-gray-300 rounded px-2 py-1.5 text-sm"
          >
            <option value="">All apps</option>
            {apps.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-gray-400 text-sm">Loading…</p>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="text-xs text-gray-500 uppercase border-b border-gray-100">
                  <th className="text-left px-4 py-3">Title</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Votes</th>
                  <th className="text-right px-4 py-3">Comments</th>
                  <th className="text-left px-4 py-3">Submitted</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/feedback/${item.id}/edit`}
                        className="font-medium text-gray-900 hover:text-brand-700 line-clamp-2"
                      >
                        {item.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value as StatusType)}
                        className="border border-gray-200 rounded px-2 py-1 text-xs"
                      >
                        {['backlog', 'under_review', 'planned', 'in_progress', 'completed', 'wont_fix'].map((s) => (
                          <option key={s} value={s}>{s.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">{item.vote_count}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{item.comment_count}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleArchive(item.id)}
                        className="text-xs text-gray-400 hover:text-red-500"
                      >
                        Archive
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  )
}
