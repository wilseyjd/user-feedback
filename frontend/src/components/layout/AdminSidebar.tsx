import { NavLink } from 'react-router-dom'
import clsx from 'clsx'

const links = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/feedback', label: 'Feedback' },
  { to: '/admin/apps', label: 'Apps' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/audit-log', label: 'Audit Log' },
]

export function AdminSidebar() {
  return (
    <aside className="w-48 shrink-0">
      <nav className="space-y-1">
        {links.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(
                'block px-3 py-2 rounded-md text-sm font-medium',
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-700 hover:bg-gray-100'
              )
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
