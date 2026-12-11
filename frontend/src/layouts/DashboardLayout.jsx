import { Briefcase, LayoutDashboard, LogOut, Menu, WalletCards, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import Logo from '../components/Logo'
import useAuth from '../context/useAuth'

export default function DashboardLayout() {
  const [open, setOpen] = useState(false)
  const { logout } = useAuth()

  return (
    <div className="dashboard-shell">
      <aside className={`dashboard-sidebar ${open ? 'is-open' : ''}`}>
        <div className="dashboard-sidebar__head">
          <Logo inverse />
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>
        <nav>
          <NavLink end to="/dashboard" onClick={() => setOpen(false)}>
            <LayoutDashboard size={19} /> My dashboard
          </NavLink>
          <NavLink to="/opportunities" onClick={() => setOpen(false)}>
            <Briefcase size={19} /> Opportunities
          </NavLink>
          <NavLink to="/dashboard/organization" onClick={() => setOpen(false)}>
            <WalletCards size={19} /> Organization
          </NavLink>
          <NavLink to="/payments" onClick={() => setOpen(false)}>
            <WalletCards size={19} /> Payments
          </NavLink>
        </nav>
        <button
          className="dashboard-sidebar__logout"
          type="button"
          onClick={() => {
            logout()
            setOpen(false)
          }}
        >
          <LogOut size={18} /> Sign out
        </button>
      </aside>
      <div className="dashboard-main">
        <div className="dashboard-topbar">
          <button type="button" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <span>Demo workspace</span>
        </div>
        <Outlet />
      </div>
    </div>
  )
}
