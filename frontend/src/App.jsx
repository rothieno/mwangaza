import { Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import DashboardLayout from './layouts/DashboardLayout'
import Home from './pages/Home'
import About from './pages/About'
import Login from './pages/Login'
import Register from './pages/Register'
import Opportunities from './pages/Opportunities'
import OpportunityDetails from './pages/OpportunityDetails'
import UserDashboard from './pages/UserDashboard'
import OrganizationDashboard from './pages/OrganizationDashboard'
import Payments from './pages/Payments'
import NotFound from './pages/NotFound'
import ProtectedRoute from './components/ProtectedRoute'
import AdminVerification from './pages/AdminVerification'
import PublisherOnboarding from './pages/PublisherOnboarding'
import Notifications from './pages/Notifications'
import AdminRoute from './components/AdminRoute'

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
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="payments" element={<Payments />} />
        </Route>
        <Route path="dashboard" element={<DashboardLayout />}>
          <Route index element={<UserDashboard />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="organization" element={<OrganizationDashboard />} />
          <Route element={<AdminRoute />}>
            <Route path="admin" element={<AdminVerification />} />
          </Route>
          <Route path="publisher" element={<PublisherOnboarding />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
