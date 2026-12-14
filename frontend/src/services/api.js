import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete?.('Content-Type')
  }
  const accessToken = localStorage.getItem('mwangaza_access')
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

let refreshPromise

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/token/')
    ) {
      const refresh = localStorage.getItem('mwangaza_refresh')
      if (refresh) {
        originalRequest._retry = true
        try {
          refreshPromise ||= axios.post(
            `${api.defaults.baseURL}/token/refresh/`,
            { refresh },
          )
          const response = await refreshPromise
          refreshPromise = undefined
          localStorage.setItem('mwangaza_access', response.data.access)
          originalRequest.headers.Authorization = `Bearer ${response.data.access}`
          return api(originalRequest)
        } catch (refreshError) {
          refreshPromise = undefined
          localStorage.removeItem('mwangaza_access')
          localStorage.removeItem('mwangaza_refresh')
          localStorage.removeItem('mwangaza_user')
          window.dispatchEvent(new Event('mwangaza-session-expired'))
          return Promise.reject(refreshError)
        }
      }
    }

    if (!error.response) {
      error.userMessage =
        'Unable to reach Mwangaza. Check your connection and try again.'
    } else {
      error.userMessage =
        error.response.data?.detail ||
        error.response.data?.error ||
        'The request could not be completed.'
    }
    return Promise.reject(error)
  },
)

export const getApiErrors = (error) => {
  const data = error?.response?.data
  if (!data || typeof data !== 'object') return {}

  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.join(' ') : String(value),
    ]),
  )
}

export default api
