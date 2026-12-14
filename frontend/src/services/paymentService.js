
import api from './api'

export const getPayments = () => api.get('/payments/')

export const getPayment = (id) =>
  api.get(`/payments/${id}/`)

export const getPaymentRecipients = () =>
  api.get('/payments/recipients/')

export const initiatePayment = (payload) =>
  api.post('/payments/initiate/', payload)

export const getAdminPayments = () =>
  api.get('/payments/admin/')

export const reviewPayment = (id, payload) =>
  api.post(`/payments/admin/${id}/review/`, payload)
