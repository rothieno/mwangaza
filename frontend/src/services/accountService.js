import api from './api'

export const login = (payload) => api.post('/token/', payload)
export const refreshToken = (refresh) =>
  api.post('/token/refresh/', { refresh })
export const register = (payload) => api.post('/accounts/register/', payload)
export const getProfile = () => api.get('/accounts/profile/')
export const updateProfile = (payload) =>
  api.patch('/accounts/profile/', payload)
