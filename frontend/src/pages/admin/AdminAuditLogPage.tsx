import { useEffect, useState } from 'react'
import { apiClient } from '../../api/client'
import { AdminSidebar } from '../../components/layout/AdminSidebar'
import { AdminRoute } from '../../components/common/AdminRoute'
import { formatDistanceToNow } from 'date-fns'

interface LogEntry {
  id: string; actor_id: string; action_type: string
  target_type: string; target_id: string
  before_value: unknown; after_value: unknown; created_at: string
}

export function AdminAuditLogPage() {
  return (
    <AdminRoute>
      <AdminAuditLogContent />
    </AdminRoute>
  )
}

function AdminAuditLogContent() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    apiClient.get('/admin/audit-log', { params: { page, page_size: 50 } })
      .then((r) => { setLogs(r.data.items); setTotal(r.data.total) })
      .finally(() => setLoading(false))
  }, [page])

  const pages = Math.ceil(total / 50) || 1

  return (
    <div className="flex gap-6 max-w-7xl mx-auto px-4 py-8">
      <AdminSidebar />
      <main className="flex-1 min-w-0">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Audit Log ({total})</h1>
        <p className="text-xs text-gray-400 mb-4">Append-only record of all admin actions. Cannot be edited or deleted.</p>

        {loading ? <p className="text-gray-400 text-sm">Loading…</p> : (
          <>
            <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
              <table className="w-full text-sm min-w-[700px]">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase border-b border-gray-100">
                    <th className="text-left px-4 py-3">When</th>
                    <th className="text-left px-4 py-3">Action</th>
                    <th className="text-left px-4 py-3">Target</th>
                    <th className="text-left px-4 py-3">Before → After</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-50 hover:bg-gray-50 align-top">
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-gray-100 rounded text-xs font-mono">{log.action_type}</span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="text-gray-500">{log.target_type}</span>
                        <p className="font-mono text-gray-400 text-xs truncate max-w-[140px]">{log.target_id}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 max-w-xs">
                        {log.before_value && <div className="mb-1 text-red-500 line-through">{JSON.stringify(log.before_value)}</div>}
                        {log.after_value && <div className="text-green-700">{JSON.stringify(log.after_value)}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pages > 1 && (
              <div className="mt-4 flex items-center gap-2 justify-center">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-50">Prev</button>
                <span className="text-sm text-gray-500">Page {page} of {pages}</span>
                <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages}
                  className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-50">Next</button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
