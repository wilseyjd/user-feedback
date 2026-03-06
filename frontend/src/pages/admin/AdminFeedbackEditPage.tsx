import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getFeedback, updateFeedback, archiveItem, mergeItems } from '../../api/feedback'
import type { FeedbackItem } from '../../types/feedback'
import { AdminSidebar } from '../../components/layout/AdminSidebar'
import { AdminRoute } from '../../components/common/AdminRoute'
import { CommentList } from '../../components/comments/CommentList'
import { StatusBadge } from '../../components/feedback/StatusBadge'

export function AdminFeedbackEditPage() {
  return (
    <AdminRoute>
      <AdminFeedbackEditContent />
    </AdminRoute>
  )
}

function AdminFeedbackEditContent() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [item, setItem] = useState<FeedbackItem | null>(null)
  const [saving, setSaving] = useState(false)
  const [mergeTargetId, setMergeTargetId] = useState('')

  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [milestone, setMilestone] = useState('')
  const [isPinned, setIsPinned] = useState(false)

  useEffect(() => {
    if (!id) return
    getFeedback(id).then((data) => {
      setItem(data)
      setStatus(data.status)
      setPriority(data.priority)
      setMilestone(data.milestone || '')
      setIsPinned(data.is_pinned)
    })
  }, [id])

  async function handleSave() {
    if (!id) return
    setSaving(true)
    try {
      const updated = await updateFeedback(id, {
        status: status as FeedbackItem['status'],
        priority: priority as FeedbackItem['priority'],
        milestone: milestone || undefined,
        is_pinned: isPinned,
      })
      setItem(updated)
    } finally {
      setSaving(false)
    }
  }

  async function handleArchive() {
    if (!id || !confirm('Archive this item?')) return
    await archiveItem(id)
    navigate('/admin/feedback')
  }

  async function handleMerge() {
    if (!id || !mergeTargetId.trim()) return
    if (!confirm(`Merge this item into ${mergeTargetId}?`)) return
    await mergeItems(id, mergeTargetId.trim())
    navigate('/admin/feedback')
  }

  if (!item) return <div className="p-8 text-gray-400">Loading…</div>

  return (
    <div className="flex gap-6 max-w-6xl mx-auto px-4 py-8">
      <AdminSidebar />
      <main className="flex-1 min-w-0 space-y-6">
        <div className="flex items-center gap-3">
          <Link to="/admin/feedback" className="text-sm text-brand-600 hover:underline">← Back</Link>
          <h1 className="text-xl font-bold text-gray-900 truncate">{item.title}</h1>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <h2 className="font-semibold text-gray-800">Status & Priority</h2>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
              >
                {['backlog', 'under_review', 'planned', 'in_progress', 'completed', 'wont_fix'].map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
              >
                {['none', 'low', 'medium', 'high', 'critical'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Milestone</label>
              <input
                type="text"
                value={milestone}
                onChange={(e) => setMilestone(e.target.value)}
                maxLength={100}
                placeholder="e.g. Q2 2026, v2.0"
                className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm text-gray-700">Pin to top of board</span>
            </label>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-2 bg-brand-600 text-white text-sm font-medium rounded-md hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <h2 className="font-semibold text-gray-800">Moderation</h2>

            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Merge into another item</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={mergeTargetId}
                  onChange={(e) => setMergeTargetId(e.target.value)}
                  placeholder="Target item ID"
                  className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-xs"
                />
                <button
                  onClick={handleMerge}
                  disabled={!mergeTargetId}
                  className="px-3 py-1.5 bg-gray-700 text-white text-xs rounded hover:bg-gray-800 disabled:opacity-50"
                >
                  Merge
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Votes from this item will be moved to the target.
              </p>
            </div>

            <button
              onClick={handleArchive}
              className="text-sm text-red-600 hover:underline"
            >
              Archive this item
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Comments</h2>
          <CommentList itemId={item.id} />
        </div>
      </main>
    </div>
  )
}
