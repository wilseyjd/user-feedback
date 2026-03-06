import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useAuthStore } from '../../store/authStore'
import clsx from 'clsx'

export function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <Link to="/" className="font-bold text-lg text-brand-700 shrink-0">
          Feedback Hub
        </Link>

        <nav className="flex items-center gap-4">
          {isAdmin && (
            <Link
              to="/admin"
              className="text-sm text-gray-600 hover:text-gray-900 font-medium"
            >
              Admin
            </Link>
          )}

          {isAuthenticated ? (
            <>
              {/* Vote balance pill */}
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 text-sm font-medium"
                title={`${user?.votes_available} of ${user?.total_votes_allocated} votes available`}
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                  <path d="M10 17l-7-7h4V3h6v7h4l-7 7z" />
                </svg>
                <span aria-label={`${user?.votes_available} votes available`}>
                  {user?.votes_available}/{user?.total_votes_allocated}
                </span>
              </span>

              <Link to="/profile" className="text-sm text-gray-700 hover:text-gray-900">
                {user?.display_name || 'Profile'}
              </Link>

              <button
                onClick={handleLogout}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="text-sm font-medium bg-brand-600 text-white px-3 py-1.5 rounded-md hover:bg-brand-700"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
