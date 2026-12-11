import api from './api'

export const getPayments = () => api.get('/payments/')
export const initiatePayment = (payload) =>
  api.post('/payments/initiate/', payload)
