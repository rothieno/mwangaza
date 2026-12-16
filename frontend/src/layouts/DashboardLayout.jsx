import { Bell, Briefcase, LayoutDashboard, LogOut, Menu, ShieldCheck, WalletCards, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import Logo from '../components/Logo'
import ZukaAssistant from '../components/ZukaAssistant'
import useAuth from '../context/useAuth'
import { getUnreadNotificationCount } from '../services/notificationService'
import { getAuthorizedOrganizations } from '../services/organizationService'

export default function DashboardLayout() {
  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [hasOrganizationAccess, setHasOrganizationAccess] = useState(false)
  const { logout, user } = useAuth()

  const refreshUnreadCount = useCallback(async () => {
    try {
      const response = await getUnreadNotificationCount()
      setUnreadCount(response.data.unread_count || 0)
    } catch {
      setUnreadCount(0)
    }
  }, [])

  useEffect(() => {
    refreshUnreadCount()
    getAuthorizedOrganizations()
      .then((response) => {
        const organizations = response.data.results || response.data
        setHasOrganizationAccess(organizations.length > 0)
      })
      .catch(() => setHasOrganizationAccess(false))
    window.addEventListener('mwangaza-notifications-updated', refreshUnreadCount)
    return () => window.removeEventListener('mwangaza-notifications-updated', refreshUnreadCount)
  }, [refreshUnreadCount])

  const signOut = () => {
    logout()
    setOpen(false)
  }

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
          <NavLink to="/dashboard/notifications" onClick={() => setOpen(false)}>
            <Bell size={19} /> Notifications
            {unreadCount > 0 && <span className="sidebar-notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </NavLink>
          {(!user?.is_staff && (user?.role === 'organization' || user?.role === 'individual' || hasOrganizationAccess)) && (
            <>
              <NavLink to="/dashboard/organization" onClick={() => setOpen(false)}>
                <Briefcase size={19} /> Publisher workspace
              </NavLink>
              <NavLink to="/dashboard/publisher" onClick={() => setOpen(false)}>
                <WalletCards size={19} /> Publisher verification
              </NavLink>
            </>
          )}
          {user?.is_staff ? (
            <>
              <NavLink to="/dashboard/admin/youth" onClick={() => setOpen(false)}>
                <ShieldCheck size={19} /> Youth verification
              </NavLink>
              <NavLink to="/dashboard/admin/publishers" onClick={() => setOpen(false)}>
                <Briefcase size={19} /> Publisher verification
              </NavLink>
              <NavLink to="/dashboard/admin/payments" onClick={() => setOpen(false)}>
                <WalletCards size={19} /> Payments review
              </NavLink>
            </>
          ) : ['individual', 'organization'].includes(user?.role) && (
            <NavLink to="/payments" onClick={() => setOpen(false)}>
              <WalletCards size={19} /> Payments
            </NavLink>
          )}
        </nav>
        <button className="dashboard-sidebar__logout" type="button" onClick={signOut}>
          <LogOut size={18} /> Sign out
        </button>
      </aside>
      <div className="dashboard-main">
        <div className="dashboard-topbar">
          <button className="dashboard-topbar__menu" type="button" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <span>Account workspace</span>
          <button className="dashboard-topbar__logout" type="button" onClick={signOut}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
        <Outlet />
      </div>
      <ZukaAssistant />
    </div>
  )
}
