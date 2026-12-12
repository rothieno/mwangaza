import { Navigate, Outlet } from 'react-router-dom'
import useAuth from '../context/useAuth'
import Loading from './Loading'

export default function AdminRoute() {
  const { user, loading } = useAuth()
  if (loading) return <Loading label="Checking administrator access..." />
  if (!user?.is_staff) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
