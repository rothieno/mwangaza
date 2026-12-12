import api from './api'

export const getNotifications = () => api.get('/notifications/')
export const getUnreadNotificationCount = () => api.get('/notifications/unread-count/')
export const markNotificationRead = (id) =>
  api.patch(`/notifications/${id}/read/`, {})
export const markAllNotificationsRead = () =>
  api.post('/notifications/read-all/')
