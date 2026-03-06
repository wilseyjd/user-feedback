import { useEffect, useRef } from 'react'
import { useAuthStore } from '../../store/authStore'

export function WelcomeModal() {
  const { user, hasSeenWelcome, setHasSeenWelcome } = useAuthStore()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const shouldShow = user && !hasSeenWelcome

  useEffect(() => {
    if (shouldShow) {
      dialogRef.current?.showModal()
    }
  }, [shouldShow])

  function handleDismiss() {
    setHasSeenWelcome()
    dialogRef.current?.close()
  }

  if (!shouldShow) return null

  return (
    <dialog
      ref={dialogRef}
      className="rounded-xl shadow-2xl p-8 max-w-md w-full backdrop:bg-black/40"
      aria-labelledby="welcome-title"
    >
      <h2 id="welcome-title" className="text-xl font-bold text-gray-900 mb-3">
        Welcome to Feedback Hub!
      </h2>
      <p className="text-gray-700 mb-4">
        You have <strong className="text-brand-700">{user.total_votes_allocated} votes</strong> to spend on ideas that matter most to you.
      </p>
      <ul className="text-sm text-gray-600 space-y-2 mb-6">
        <li className="flex items-start gap-2">
          <span className="text-brand-600 mt-0.5">→</span>
          Each feedback item can receive max 1 vote from you.
        </li>
        <li className="flex items-start gap-2">
          <span className="text-brand-600 mt-0.5">→</span>
          Votes are returned when an idea ships or is declined — so you're never stuck.
        </li>
        <li className="flex items-start gap-2">
          <span className="text-brand-600 mt-0.5">→</span>
          You can also "Watch" items for updates without spending a vote.
        </li>
      </ul>
      <p className="text-xs text-gray-400 mb-6">
        By continuing, you agree to the{' '}
        <a href="/terms" target="_blank" className="text-brand-600 hover:underline">Terms of Service</a>
        {' '}and{' '}
        <a href="/privacy" target="_blank" className="text-brand-600 hover:underline">Privacy Policy</a>.
      </p>
      <button
        onClick={handleDismiss}
        className="w-full py-2.5 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500"
        autoFocus
      >
        Got it, let's go →
      </button>
    </dialog>
  )
}
