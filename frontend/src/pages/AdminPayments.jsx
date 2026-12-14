import { useEffect, useState } from 'react'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import { getAdminPayments, reviewPayment } from '../services/paymentService'
import { formatCurrency, formatDate, titleCase } from '../utils/format'

export default function AdminPayments() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reviewingId, setReviewingId] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await getAdminPayments()
      setPayments(response.data.results || response.data)
    } catch (requestError) {
      setError(requestError.response?.data?.detail || requestError.userMessage || 'Unable to load payment transactions.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const review = async (payment, decision) => {
    const notes = window.prompt(`Add review notes for payment #${payment.id}:`, payment.review_notes || '')
    if (notes === null) return
    setReviewingId(payment.id)
    setMessage('')
    try {
      const response = await reviewPayment(payment.id, { review_status: decision, review_notes: notes })
      const updated = response.data.payment
      setPayments((items) => items.map((item) => item.id === payment.id ? updated : item))
      setMessage(`Payment #${payment.id} marked ${decision}.`)
    } catch (requestError) {
      setMessage(requestError.response?.data?.error || requestError.response?.data?.detail || requestError.userMessage || 'Unable to save payment review.')
    } finally {
      setReviewingId(null)
    }
  }

  if (loading) return <div className="dashboard-page"><Loading label="Loading payment review workspace..." /></div>
  if (error) return <div className="dashboard-page"><ErrorState message={error} onRetry={load} /></div>

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading"><div><span className="eyebrow eyebrow--green">Administrator workspace</span><h1>Payment review</h1><p>Review M-Pesa transactions and record reconciliation decisions. This workspace is separate from eligibility and publisher verification.</p></div></div>
      {message && <p className="form-feedback" role="status">{message}</p>}
      {!payments.length && <p className="empty-state empty-state--small">No payment transactions have been recorded.</p>}
      {payments.map((payment) => (
        <article key={payment.id} className="dashboard-panel admin-review-row">
          <div>
            <strong>Payment #{payment.id} · {payment.recipient_name}</strong>
            <span>Publisher: {payment.user ? `Account #${payment.user}` : 'Account unavailable'}</span>
            <span>Purpose: {payment.purpose}</span>
            <span>Amount: {formatCurrency(payment.amount)}</span>
            <span>Phone: {payment.phone_number}</span>
            <span>M-Pesa receipt: {payment.mpesa_receipt_number || 'Not received'}</span>
            <span>Transaction: {titleCase(payment.status)} · Review: {titleCase(payment.review_status)}</span>
            <span>Created: {formatDate(payment.created_at)}</span>
            {payment.result_description && <span>Result: {payment.result_description}</span>}
            {payment.review_notes && <span>Review notes: {payment.review_notes}</span>}
          </div>
          <div>
            <button type="button" className="button button--primary" disabled={reviewingId === payment.id} onClick={() => review(payment, 'verified')}>Approve / Verify Payment</button>
            <button type="button" className="button button--outline" disabled={reviewingId === payment.id} onClick={() => review(payment, 'flagged')}>Flag</button>
          </div>
        </article>
      ))}
    </div>
  )
}
