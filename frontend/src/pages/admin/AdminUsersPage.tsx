import { useEffect, useState } from 'react'
import { apiClient } from '../../api/client'
import type { User } from '../../types/user'
import { AdminSidebar } from '../../components/layout/AdminSidebar'
import { AdminRoute } from '../../components/common/AdminRoute'
import { formatDistanceToNow } from 'date-fns'

export function AdminUsersPage() {
  return (
    <AdminRoute>
      <AdminUsersContent />
    </AdminRoute>
  )
}

function AdminUsersContent() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient.get('/admin/users').then((r) => setUsers(r.data)).finally(() => setLoading(false))
  }, [])

  async function handleUpdate(userId: string, updates: { total_votes_allocated?: number; is_admin?: boolean }) {
    const res = await apiClient.patch(`/admin/users/${userId}`, updates)
    setUsers((prev) => prev.map((u) => u.id === userId ? res.data : u))
  }

  return (
    <div className="flex gap-6 max-w-7xl mx-auto px-4 py-8">
      <AdminSidebar />
      <main className="flex-1 min-w-0">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Users ({users.length})</h1>

        {loading ? <p className="text-gray-400 text-sm">Loading…</p> : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="text-xs text-gray-500 uppercase border-b border-gray-100">
                  <th className="text-left px-4 py-3">User</th>
                  <th className="text-right px-4 py-3">Votes</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="text-left px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{user.display_name || '—'}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        defaultValue={user.total_votes_allocated}
                        min={0}
                        max={100}
                        onBlur={(e) => {
                          const val = parseInt(e.target.value)
                          if (!isNaN(val) && val !== user.total_votes_allocated) {
                            handleUpdate(user.id, { total_votes_allocated: val })
                          }
                        }}
                        className="w-16 border border-gray-200 rounded px-1 py-0.5 text-xs text-right"
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        defaultChecked={user.is_admin}
                        onChange={(e) => handleUpdate(user.id, { is_admin: e.target.checked })}
                        className="rounded"
                        aria-label={`Grant admin to ${user.display_name}`}
                      />
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {formatDistanceToNow(new Date(user.created_at), { addSuffix: true })}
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
