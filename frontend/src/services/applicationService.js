import api from './api'

export const getApplications = () =>
  api.get('/applications/applications/')
export const applyForOpportunity = (payload) =>
  api.post('/applications/applications/', payload)
export const getPublisherApplications = () =>
  api.get('/applications/publisher/')
export const getAdminEligibilityApplications = () =>
  api.get('/applications/admin-eligibility/')
export const saveAdminEligibilityReview = (id, payload) =>
  api.patch(`/applications/${id}/eligibility-review/`, payload)
export const updateApplicationStatus = (id, payload) =>
  api.patch(`/applications/${id}/status/`, typeof payload === 'string' ? { status: payload } : payload)
export const getSavedOpportunities = () => api.get('/applications/saved/')
export const saveOpportunity = (opportunity) =>
  api.post('/applications/saved/', { opportunity })
export const deleteSavedOpportunity = (id) =>
  api.delete(`/applications/saved/${id}/`)
