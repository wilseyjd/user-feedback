import { useEffect, useState } from 'react'
import { listApps, createApp, updateApp, deactivateApp } from '../../api/apps'
import type { App } from '../../types/app'
import { AdminSidebar } from '../../components/layout/AdminSidebar'
import { AdminRoute } from '../../components/common/AdminRoute'

export function AdminAppsPage() {
  return (
    <AdminRoute>
      <AdminAppsContent />
    </AdminRoute>
  )
}

function AdminAppsContent() {
  const [apps, setApps] = useState<App[]>([])
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Load all apps (including inactive for admin)
    listApps().then(setApps)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const app = await createApp({ name, slug, description: description || undefined })
      setApps((prev) => [...prev, app])
      setShowForm(false)
      setName(''); setSlug(''); setDescription('')
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail || 'Failed to create app')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeactivate(appId: string) {
    if (!confirm('Deactivate this app? It will be hidden from the public.')) return
    const updated = await deactivateApp(appId)
    setApps((prev) => prev.map((a) => a.id === appId ? updated : a))
  }

  return (
    <div className="flex gap-6 max-w-6xl mx-auto px-4 py-8">
      <AdminSidebar />
      <main className="flex-1 min-w-0 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Apps</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-md hover:bg-brand-700"
          >
            {showForm ? 'Cancel' : 'Add App'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <h2 className="font-semibold text-gray-800">New App</h2>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Slug * (immutable)</label>
                <input required value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                  pattern="[a-z0-9-]+"
                  placeholder="my-app"
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
                <input value={description} onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm" />
              </div>
            </div>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-md hover:bg-brand-700 disabled:opacity-50">
              {saving ? 'Creating…' : 'Create App'}
            </button>
          </form>
        )}

        <div className="space-y-3">
          {apps.map((app) => (
            <div key={app.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900">{app.name}</span>
                  {!app.is_active && <span className="text-xs text-gray-400 border border-gray-200 px-1.5 rounded">Inactive</span>}
                </div>
                <p className="text-xs text-gray-400 mt-0.5">/{app.slug}</p>
                {app.description && <p className="text-sm text-gray-600 mt-1">{app.description}</p>}
              </div>
              <div className="flex gap-2 shrink-0">
                <a href={`/apps/${app.slug}`} target="_blank" className="text-xs text-brand-600 hover:underline">
                  View
                </a>
                {app.is_active && (
                  <button onClick={() => handleDeactivate(app.id)} className="text-xs text-red-500 hover:underline">
                    Deactivate
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
