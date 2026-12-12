import api from './api'

export const getOrganizationVerifications = (status) =>
  api.get('/organizations/admin/organizations/', {
    params: status ? { status } : undefined,
  })
export const decideOrganizationVerification = (id, payload) =>
  api.patch(`/organizations/${id}/verify/`, payload)
export const getIndividualVerifications = (status) =>
  api.get('/organizations/admin/individuals/', {
    params: status ? { status } : undefined,
  })
export const decideIndividualVerification = (id, payload) =>
  api.patch(`/organizations/admin/individuals/${id}/verify/`, payload)
export const getOpportunityModeration = (status) =>
  api.get('/opportunities/admin/moderation/', {
    params: status ? { status } : undefined,
  })
export const decideOpportunityModeration = (id, payload) =>
  api.patch(`/opportunities/${id}/moderate/`, payload)
