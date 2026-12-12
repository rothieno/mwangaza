import api from './api'

export const getOpportunities = (params = {}) =>
  api.get('/opportunities/', { params })
export const getOpportunity = (id) => api.get(`/opportunities/${id}/`)
export const getMyOpportunities = () => api.get('/opportunities/my/')
export const createOpportunity = (payload) =>
  api.post('/opportunities/', payload)
export const updateOpportunity = (id, payload) =>
  api.patch(`/opportunities/${id}/`, payload)
export const closeOpportunity = (id) =>
  api.patch(`/opportunities/${id}/close/`)
