import { useEffect, useState } from 'react'
import { Bell, CheckCheck, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService'

export default function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadNotifications = async () => {
    try {
      setError('')
      const response = await getNotifications()
      const data = response.data
      setNotifications(Array.isArray(data) ? data : data.results || [])
      const countResponse = await getUnreadNotificationCount()
      setUnreadCount(countResponse.data.unread_count || 0)
    } catch (requestError) {
      setError(requestError.userMessage || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const handleRead = async (id) => {
    try {
      await markNotificationRead(id)
      setNotifications((current) =>
        current.map((item) => item.id === id ? { ...item, is_read: true } : item),
      )
      setUnreadCount((count) => Math.max(0, count - 1))
      window.dispatchEvent(new Event('mwangaza-notifications-updated'))
    } catch (requestError) {
      setError(requestError.userMessage || 'Could not update this notification.')
    }
  }

  const handleReadAll = async () => {
    setSaving(true)
    try {
      await markAllNotificationsRead()
      setNotifications((current) => current.map((item) => ({ ...item, is_read: true })))
      setUnreadCount(0)
      window.dispatchEvent(new Event('mwangaza-notifications-updated'))
    } catch (requestError) {
      setError(requestError.userMessage || 'Could not update notifications.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="dashboard-page notifications-page">
      <header className="dashboard-heading">
        <div>
          <span className="eyebrow eyebrow--green">Your updates</span>
          <h1>Notifications</h1>
          <p>Stay informed about your applications and publisher activity.</p>
        </div>
        <button
          className="button button--outline"
          type="button"
          onClick={handleReadAll}
          disabled={!unreadCount || saving}
        >
          <CheckCheck size={17} />
          {saving ? 'Updating…' : 'Mark all as read'}
        </button>
      </header>

      <section className="dashboard-panel" aria-label="Your notifications">
        <div className="panel-heading">
          <div>
            <h2>Recent activity</h2>
            <p>{unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}</p>
          </div>
        </div>

        {error && <div className="error-state" role="alert"><p>{error}</p></div>}
        {loading ? (
          <div className="loading-state"><span className="spinner" /> Loading notifications…</div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">
            <Bell size={30} />
            <h3>You’re all caught up</h3>
            <p>Important updates will appear here.</p>
          </div>
        ) : (
          <div className="notification-list">
            {notifications.map((notification) => (
              <article
                className={`notification-item ${notification.is_read ? '' : 'notification-item--unread'}`}
                key={notification.id}
              >
                <span className="notification-item__icon"><Bell size={18} /></span>
                <div className="notification-item__content">
                  <div className="notification-item__title">
                    <h3>{notification.title}</h3>
                    {!notification.is_read && <span className="notification-unread-dot" aria-label="Unread" />}
                  </div>
                  <p>{notification.message}</p>
                  <time dateTime={notification.created_at}>
                    {new Date(notification.created_at).toLocaleString()}
                  </time>
                  <div className="notification-item__actions">
                    {notification.link && (
                      <Link to={notification.link} onClick={() => !notification.is_read && handleRead(notification.id)}>
                        Open update <ExternalLink size={14} />
                      </Link>
                    )}
                    {!notification.is_read && (
                      <button type="button" onClick={() => handleRead(notification.id)}>
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
