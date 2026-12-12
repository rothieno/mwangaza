import { AlertCircle, CreditCard, Landmark } from 'lucide-react'
import { useEffect, useState } from 'react'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import { getPayments, getPayment, initiatePayment } from '../services/paymentService'
import { getAuthorizedOrganizations } from '../services/organizationService'
import { formatCurrency, formatDate, titleCase } from '../utils/format'

const initialForm = {
  organization: '',
  purpose: '',
  amount: '',
  phone_number: '',
}

export default function Payments() {
  const [payments, setPayments] = useState([])
  const [organizations, setOrganizations] = useState([])
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = async () => {
    try {
      const [paymentResponse, organizationResponse] = await Promise.all([
        getPayments(),
        getAuthorizedOrganizations(),
      ])
      setPayments(paymentResponse.data.results || paymentResponse.data)
      setOrganizations(
        organizationResponse.data.results || organizationResponse.data,
      )
    } catch (requestError) {
      setError(requestError.userMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const refreshStatus = async (paymentId) => {
    try {
      const response = await getPayment(paymentId)
      setPayments((current) =>
        current.map((payment) =>
          payment.id === paymentId ? response.data : payment,
        ),
      )
    } catch (requestError) {
      setError(requestError.userMessage)
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setMessage('')
    try {
      const response = await initiatePayment({
        organization: Number(form.organization),
        purpose: form.purpose,
        amount: Number(form.amount),
        phone_number: form.phone_number,
      })
      setMessage(response.data.message)
      setForm(initialForm)
      load()
    } catch (requestError) {
      setMessage(requestError.response?.data?.error || requestError.userMessage)
    } finally {
      setSubmitting(false)
    }

  }

  return (
    <section className="payment-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow eyebrow--green">M-Pesa Sandbox</span>
          <h1>Organization payments</h1>
          <p>Initiate a demonstration payment and review its status. No real payment is guaranteed.</p>
        </div>
        <div className="sandbox-note">
          <AlertCircle size={22} />
          <div><strong>Sandbox demonstration only</strong><p>Use Daraja Sandbox test details. Never enter real credentials or confidential payment information.</p></div>
        </div>
        <div className="payment-grid">
          <form className="payment-form" onSubmit={submit}>
            <div className="payment-form__title"><CreditCard /><div><h2>Initiate payment</h2><p>Payments are assigned to your signed-in account.</p></div></div>
            <label>Organization<select required value={form.organization} onChange={(event) => setForm({ ...form, organization: event.target.value })}><option value="">Select an organization</option>{organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}</select></label>
            <label>Payment purpose<input required value={form.purpose} onChange={(event) => setForm({ ...form, purpose: event.target.value })} /></label>
            <label>Amount (KES)<input required type="number" min="1" step="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
            <label>Kenyan phone number<input required placeholder="0712 345 678" value={form.phone_number} onChange={(event) => setForm({ ...form, phone_number: event.target.value })} /></label>
            {message && <p className="form-feedback">{message}</p>}
            <button className="button button--primary button--full" type="submit" disabled={submitting}>{submitting ? 'Submitting...' : 'Initiate M-Pesa request'}</button>
          </form>
          <div className="payment-history">
            <div className="payment-form__title"><Landmark /><div><h2>Payment history</h2><p>Requests associated with your account.</p></div></div>
            {loading && <Loading label="Loading payments..." />}
            {error && <ErrorState message={error} onRetry={load} />}
            {!loading && !error && (payments.length ? (
              <div className="payment-list">
                {payments.map((payment) => (
                  <article key={payment.id}>
                    <div><strong>{formatCurrency(payment.amount)}</strong><span>Organization #{payment.organization}</span></div>
                    <div><span className={`status status--${payment.status}`}>{titleCase(payment.status)}</span><small>{formatDate(payment.created_at)}</small>{payment.status === 'pending' && <button type="button" className="text-link" onClick={() => refreshStatus(payment.id)}>Refresh status</button>}</div>
                  </article>
                ))}
              </div>
            ) : <div className="empty-state empty-state--small">No payment requests have been made.</div>)}
          </div>
        </div>
      </div>
    </section>
  )
}
