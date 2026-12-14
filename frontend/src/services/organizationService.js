import api from './api'

export const getAuthorizedOrganizations = () =>
  api.get('/organizations/')
export const registerOrganization = (payload) =>
  api.post('/organizations/register/', payload)
export const getOrganization = (id) =>
  api.get(`/organizations/${id}/`)
export const updateOrganization = (id, payload) =>
  api.patch(`/organizations/${id}/`, payload)
export const getPublisherProfile = () =>
  api.get('/organizations/publisher/profile/')
export const updatePublisherProfile = (payload) =>
  api.patch('/organizations/publisher/profile/', payload)

export const getOrganizationMemberships = () =>
  api.get('/organizations/memberships/')
export const inviteOrganizationMember = (payload) =>
  api.post('/organizations/memberships/', payload)
export const updateOrganizationMembership = (id, payload) =>
  api.patch(`/organizations/memberships/${id}/`, payload)
export const removeOrganizationMembership = (id) =>
  api.delete(`/organizations/memberships/${id}/`)
