import { Navigate, Route, Routes } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getAuthorizedOrganizations } from './services/organizationService'
import MainLayout from './layouts/MainLayout'
import useAuth from './context/useAuth'
import Loading from './components/Loading'
import DashboardLayout from './layouts/DashboardLayout'
import Home from './pages/Home'
import About from './pages/About'
import Login from './pages/Login'
import Register from './pages/Register'
import Opportunities from './pages/Opportunities'
import OpportunityDetails from './pages/OpportunityDetails'
import SkillsDevelopment from './pages/SkillsDevelopment'
import UserDashboard from './pages/UserDashboard'
import OrganizationDashboard from './pages/OrganizationDashboard'
import Payments from './pages/Payments'
import NotFound from './pages/NotFound'
import ProtectedRoute from './components/ProtectedRoute'
import AdminVerification from './pages/AdminVerification'
import AdminYouthVerification from './pages/AdminYouthVerification'
import AdminPayments from './pages/AdminPayments'
import PublisherOnboarding from './pages/PublisherOnboarding'
import Notifications from './pages/Notifications'
import AdminRoute from './components/AdminRoute'

function DashboardIndex() {
  const { user, loading } = useAuth()
  const [hasOrganizationAccess, setHasOrganizationAccess] = useState(false)
  const [checkingOrganizationAccess, setCheckingOrganizationAccess] = useState(true)

  useEffect(() => {
    if (loading || !user || user.is_staff ||
      user.role === 'organization' ||
      user.role === 'individual') {
      return
    }

    let active = true

    getAuthorizedOrganizations()
      .then((response) => {
        const organizations = response.data.results || response.data

        if (active) {
          setHasOrganizationAccess(organizations.length > 0)
        }
      })
      .catch(() => {
        if (active) {
          setHasOrganizationAccess(false)
        }
      })
      .finally(() => {
        if (active) {
          setCheckingOrganizationAccess(false)
        }
      })

    return () => {
      active = false
    }
  }, [loading, user])

  if (loading) {
    return <Loading label="Loading your dashboard..." />
  }

  if (user?.is_staff) {
    return <Navigate to="/dashboard/admin" replace />
  }

  if (
    user?.role === 'organization' ||
    user?.role === 'individual'
  ) {
    return <Navigate to="/dashboard/organization" replace />
  }

  if (checkingOrganizationAccess) {
    return <Loading label="Checking your workspace access..." />
  }

  if (hasOrganizationAccess) {
    return <Navigate to="/dashboard/organization" replace />
  }

  return <UserDashboard />
}

function PublisherWorkspaceRoute() {
  const { user } = useAuth()
  return user?.is_staff ? <Navigate to="/dashboard/admin/publishers" replace /> : <OrganizationDashboard />
}

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="opportunities" element={<Opportunities />} />
        <Route path="opportunities/:id" element={<OpportunityDetails />} />
        <Route path="skills" element={<SkillsDevelopment />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="payments" element={<DashboardLayout />}>
          <Route index element={<Payments />} />
        </Route>

        <Route path="dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardIndex />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="organization" element={<PublisherWorkspaceRoute />} />

          <Route element={<AdminRoute />}>
            <Route path="admin" element={<Navigate to="/dashboard/admin/publishers" replace />} />
            <Route path="admin/youth" element={<AdminYouthVerification />} />
            <Route path="admin/publishers" element={<AdminVerification />} />
            <Route path="admin/payments" element={<AdminPayments />} />
          </Route>

          <Route path="publisher" element={<PublisherOnboarding />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
