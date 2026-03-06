import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useAuthStore } from '../store/authStore'
import { updateNotifications, deleteAccount, exportMyData } from '../api/auth'
import { ProtectedRoute } from '../components/common/ProtectedRoute'

export function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfilePageContent />
    </ProtectedRoute>
  )
}

function ProfilePageContent() {
  const { user, logout } = useAuth()
  const setUser = useAuthStore((s) => s.setUser)
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [exported, setExported] = useState(false)

  if (!user) return null

  async function handleToggleNotif(field: 'notifications_enabled' | 'comment_notifications') {
    setSaving(true)
    try {
      const updated = await updateNotifications({ [field]: !user![field] })
      setUser(updated)
    } finally {
      setSaving(false)
    }
  }

  async function handleExport() {
    const data = await exportMyData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'my-feedback-hub-data.json'
    a.click()
    URL.revokeObjectURL(url)
    setExported(true)
  }

  async function handleDelete() {
    if (!confirm('Delete your account? This will anonymize your data and sign you out. This cannot be undone.')) return
    setDeleting(true)
    try {
      await deleteAccount()
      clearAuth()
      navigate('/')
    } finally {
      setDeleting(false)
    }
  }

  const voteUsed = user.total_votes_allocated - user.votes_available
  const votePercent = Math.round((voteUsed / user.total_votes_allocated) * 100)

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Profile</h1>

      {/* Vote balance */}
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="font-semibold text-gray-800 mb-3">Vote Balance</h2>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl font-bold text-brand-700">{user.votes_available}</span>
          <span className="text-gray-500">/ {user.total_votes_allocated} votes available</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2" aria-label={`${votePercent}% of votes used`}>
          <div
            className="bg-brand-600 h-2 rounded-full transition-all"
            style={{ width: `${votePercent}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Votes are returned when items you voted on are completed or declined.
        </p>
      </div>

      {/* Notification preferences */}
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Email Notifications</h2>
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-sm font-medium text-gray-700">Status updates</p>
              <p className="text-xs text-gray-400">Receive emails when items you voted or watch change status</p>
            </div>
            <button
              role="switch"
              aria-checked={user.notifications_enabled}
              onClick={() => handleToggleNotif('notifications_enabled')}
              disabled={saving}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 ${user.notifications_enabled ? 'bg-brand-600' : 'bg-gray-200'}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${user.notifications_enabled ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-sm font-medium text-gray-700">Comment notifications</p>
              <p className="text-xs text-gray-400">Receive emails when someone comments on your submissions</p>
            </div>
            <button
              role="switch"
              aria-checked={user.comment_notifications}
              onClick={() => handleToggleNotif('comment_notifications')}
              disabled={saving}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 ${user.comment_notifications ? 'bg-brand-600' : 'bg-gray-200'}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${user.comment_notifications ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </label>
        </div>
      </div>

      {/* Account */}
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Account</h2>
        <p className="text-sm text-gray-600 mb-4">Signed in as <strong>{user.email}</strong></p>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExport}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
          >
            {exported ? '✓ Downloaded' : 'Download my data'}
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="px-4 py-2 border border-red-200 rounded-md text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? 'Deleting…' : 'Delete account'}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          Deleting your account anonymizes your email but retains your votes and comments as "Deleted User".
        </p>
      </div>
    </main>
  )
}
