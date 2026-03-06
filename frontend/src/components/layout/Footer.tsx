import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="border-t border-gray-200 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-6 flex flex-wrap gap-4 text-sm text-gray-500">
        <span>© {new Date().getFullYear()} Feedback Hub</span>
        <Link to="/privacy" className="hover:text-gray-700">Privacy Policy</Link>
        <Link to="/terms" className="hover:text-gray-700">Terms of Service</Link>
      </div>
    </footer>
  )
}
