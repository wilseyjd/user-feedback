import { useEffect, useState } from 'react'
import { apiClient } from '../../api/client'
import { AdminSidebar } from '../../components/layout/AdminSidebar'
import { AdminRoute } from '../../components/common/AdminRoute'

interface Stats {
  status_counts: Record<string, number>
  total_users: number
  apps: Array<{
    id: string; name: string; slug: string
    total_items: number; open_items: number
    total_votes: number; newest_submission: string | null
  }>
}

interface NeedsAttentionItem {
  id: string; title: string; vote_count: number
  status: string; updated_at: string
}

export function AdminDashboardPage() {
  return (
    <AdminRoute>
      <AdminDashboardContent />
    </AdminRoute>
  )
}

function AdminDashboardContent() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [attention, setAttention] = useState<NeedsAttentionItem[]>([])

  useEffect(() => {
    apiClient.get('/admin/stats').then((r) => setStats(r.data))
    apiClient.get('/admin/needs-attention').then((r) => setAttention(r.data))
  }, [])

  const statLabels: Record<string, string> = {
    backlog: 'Backlog', under_review: 'Under Review', planned: 'Planned',
    in_progress: 'In Progress', completed: 'Completed', wont_fix: "Won't Fix",
  }

  return (
    <div className="flex gap-6 max-w-6xl mx-auto px-4 py-8">
      <AdminSidebar />
      <main className="flex-1 min-w-0 space-y-6">
        <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>

        {/* Status counts */}
        {stats && (
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {Object.entries(stats.status_counts).map(([status, count]) => (
              <div key={status} className="bg-white border border-gray-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-gray-900">{count}</div>
                <div className="text-xs text-gray-500 mt-1">{statLabels[status]}</div>
              </div>
            ))}
          </div>
        )}

        {/* Needs attention */}
        {attention.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
            <h2 className="font-semibold text-amber-900 mb-3">
              Needs Attention ({attention.length})
            </h2>
            <p className="text-xs text-amber-700 mb-3">
              Items with &gt;3 votes and no status change in the last 14 days.
            </p>
            <ul className="space-y-2">
              {attention.map((item) => (
                <li key={item.id} className="flex items-center justify-between text-sm">
                  <a
                    href={`/admin/feedback/${item.id}/edit`}
                    className="text-brand-700 hover:underline truncate flex-1"
                  >
                    {item.title}
                  </a>
                  <span className="shrink-0 ml-3 text-gray-500">{item.vote_count} votes</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Per-app breakdown */}
        {stats && stats.apps.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <h2 className="font-semibold text-gray-800 p-4 border-b border-gray-100">Apps</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                  <th className="text-left px-4 py-2">App</th>
                  <th className="text-right px-4 py-2">Total</th>
                  <th className="text-right px-4 py-2">Open</th>
                  <th className="text-right px-4 py-2">Votes</th>
                </tr>
              </thead>
              <tbody>
                {stats.apps.map((app) => (
                  <tr key={app.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium">
                      <a href={`/apps/${app.slug}`} className="text-brand-700 hover:underline">
                        {app.name}
                      </a>
                    </td>
                    <td className="px-4 py-2 text-right text-gray-600">{app.total_items}</td>
                    <td className="px-4 py-2 text-right text-gray-600">{app.open_items}</td>
                    <td className="px-4 py-2 text-right text-gray-600">{app.total_votes}</td>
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
