import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { verifyMagicLink, getMe } from '../api/auth'
import { useAuthStore } from '../store/authStore'

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const token = searchParams.get('token')
    if (!token) {
      setError('Invalid link. Please request a new one.')
      return
    }

    async function verify() {
      try {
        const { access_token } = await verifyMagicLink(token!)
        // Set token before calling getMe so the auth interceptor picks it up
        localStorage.setItem('access_token', access_token)
        const me = await getMe()
        setAuth(me, access_token)
        navigate('/', { replace: true })
      } catch (err: unknown) {
        const detail =
          (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || ''
        if (detail.toLowerCase().includes('expired')) {
          setError('This link has expired. Links are valid for 15 minutes.')
        } else if (detail.toLowerCase().includes('used')) {
          setError('This link has already been used. Request a new one.')
        } else {
          setError('Invalid link. Please request a new one.')
        }
      }
    }

    verify()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className="max-w-md mx-auto mt-20 px-4 text-center">
        <div className="bg-white border border-red-200 rounded-xl p-8">
          <div className="text-3xl mb-4">⚠️</div>
          <h1 className="text-lg font-bold text-gray-900 mb-2">Sign-in failed</h1>
          <p className="text-gray-600 text-sm mb-6">{error}</p>
          <Link
            to="/login"
            className="inline-block px-4 py-2 bg-brand-600 text-white rounded-md text-sm font-medium hover:bg-brand-700"
          >
            Request a new link
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto mt-20 px-4 text-center">
      <p className="text-gray-600">Signing you in…</p>
    </div>
  )
}
