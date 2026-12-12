import { useCallback, useEffect, useMemo, useState } from 'react'
import { getProfile, login, updateProfile } from '../services/accountService'
import AuthContext from './authContext'

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('mwangaza_user'))
  } catch {
    return null
  }
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('mwangaza_access')))

  useEffect(() => {
    const access = localStorage.getItem('mwangaza_access')
    if (!access) {
      setLoading(false)
      return
    }

    let active = true
    getProfile()
      .then((response) => {
        if (!active) return
        const storedUser = readStoredUser()
        const nextUser = {
          email: storedUser?.email || '',
          role: storedUser?.role || '',
          is_staff: storedUser?.is_staff || false,
          profile: response.data,
        }
        localStorage.setItem('mwangaza_user', JSON.stringify(nextUser))
        setUser(nextUser)
      })
      .catch(() => {
        if (!active) return
        localStorage.removeItem('mwangaza_access')
        localStorage.removeItem('mwangaza_refresh')
        localStorage.removeItem('mwangaza_user')
        setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const expire = () => {
      setUser(null)
      setLoading(false)
    }
    window.addEventListener('mwangaza-session-expired', expire)
    return () => window.removeEventListener('mwangaza-session-expired', expire)
  }, [])

  const authenticate = useCallback(async ({ email, password }) => {
    const response = await login({ email, password })
    localStorage.setItem('mwangaza_access', response.data.access)
    localStorage.setItem('mwangaza_refresh', response.data.refresh)

    const profile = await getProfile()
    const nextUser = {
      email,
      role: response.data.role || '',
      is_staff: Boolean(response.data.is_staff),
      profile: profile.data,
    }
    localStorage.setItem('mwangaza_user', JSON.stringify(nextUser))
    setUser(nextUser)
    return nextUser
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('mwangaza_access')
    localStorage.removeItem('mwangaza_refresh')
    localStorage.removeItem('mwangaza_user')
    setUser(null)
  }, [])

  const saveProfile = useCallback(async (payload) => {
    const response = await updateProfile(payload)
    const nextUser = {
      ...user,
      profile: response.data,
    }
    localStorage.setItem('mwangaza_user', JSON.stringify(nextUser))
    setUser(nextUser)
    return response.data
  }, [user])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      authenticate,
      logout,
      saveProfile,
    }),
    [user, loading, authenticate, logout, saveProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

