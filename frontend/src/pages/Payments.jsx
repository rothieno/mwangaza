
import { AlertCircle, CreditCard, Landmark } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import useAuth from '../context/useAuth'
import {
  getPayments,
  getPayment,
  getPaymentRecipients,
  initiatePayment,
} from '../services/paymentService'
import {
  formatCurrency,
  formatDate,
  titleCase,
} from '../utils/format'

const initialForm = {
  recipient_type: '',
  organization: '',
  purpose: '',
  amount: '',
  phone_number: '',
}

export default function Payments() {
  const { user } = useAuth()

  const isAdmin = user?.is_staff
  const isPublisher = ['individual', 'organization'].includes(user?.role)

  const [payments, setPayments] = useState([])
  const [recipients, setRecipients] = useState([])
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')

    try {
      const [paymentResponse, recipientResponse] = await Promise.all([
        getPayments(),
        getPaymentRecipients(),
      ])

      setPayments(
        paymentResponse.data.results || paymentResponse.data
      )

      setRecipients(
        recipientResponse.data.recipients || []
      )
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail ||
        requestError.userMessage ||
        'Unable to load payment information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isPublisher) {
      void load()
    } else {
      setLoading(false)
    }
  }, [isPublisher])

  const selectedRecipient = recipients.find(
    (recipient) =>
      recipient.recipient_type === form.recipient_type &&
      (
        recipient.recipient_type === 'platform' ||
        String(recipient.organization) === form.organization
      )
  )

  const handleRecipientChange = (event) => {
    const recipient = recipients.find(
      (item) =>
        item.recipient_type === event.target.value
    )

    setForm((current) => ({
      ...current,
      recipient_type: recipient?.recipient_type || '',
      organization:
        recipient?.recipient_type === 'organization'
          ? String(recipient.organization)
          : '',
    }))
  }

  const refreshStatus = async (paymentId) => {
    try {
      const response = await getPayment(paymentId)

      setPayments((current) =>
        current.map((payment) =>
          payment.id === paymentId ? response.data : payment
        )
      )
    } catch (requestError) {
      setError(
        requestError.userMessage ||
        'Unable to refresh payment status.'
      )
    }
  }

  const submit = async (event) => {
    event.preventDefault()

    if (!selectedRecipient) {
      setMessage('Please select a valid payment recipient.')
      return
    }

    setSubmitting(true)
    setMessage('')

    try {
      const response = await initiatePayment({
        recipient_type: form.recipient_type,
        organization:
          form.recipient_type === 'organization'
            ? Number(form.organization)
            : null,
        purpose: form.purpose,
        amount: Number(form.amount),
        phone_number: form.phone_number,
      })

      setMessage(response.data.message || 'Payment request submitted.')
      setForm(initialForm)
      await load()
    } catch (requestError) {
      const errors = requestError.response?.data

      setMessage(
        errors?.error ||
        errors?.detail ||
        errors?.phone_number?.[0] ||
        errors?.amount?.[0] ||
        requestError.userMessage ||
        'Unable to initiate payment.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (isAdmin) {
    return <Navigate to="/dashboard/admin" replace />
  }

  if (!isPublisher) {
    return (
      <section className="payment-page">
        <div className="container">
          <div className="page-heading">
            <span className="eyebrow eyebrow--green">
              Publisher services
            </span>
            <h1>Payments are for publishers</h1>
            <p>
              Mwangaza payment services are available to verified
              individual and organization publishers.
              Young people can continue accessing opportunities
              without making payments.
            </p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="payment-page">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow eyebrow--green">
            M-Pesa Sandbox
          </span>
          <h1>Payments</h1>
          <p>
            Support Mwangaza or eligible organizations offering
            scholarships, mentorship, attachments and volunteering.
          </p>
        </div>

        <div className="sandbox-note">
          <AlertCircle size={22} />
          <div>
            <strong>Sandbox demonstration only</strong>
            <p>
              Use Daraja Sandbox test details. Never enter real
              credentials or confidential payment information.
            </p>
          </div>
        </div>

        {loading ? (
          <Loading label="Loading payment information..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <div className="payment-grid">
            <form className="payment-form" onSubmit={submit}>
              <div className="payment-form__title">
                <CreditCard />
                <div>
                  <h2>Initiate payment</h2>
                  <p>
                    Payments are assigned to your signed-in account.
                  </p>
                </div>
              </div>

              <label>
                Payment recipient
                <select
                  required
                  value={
                    selectedRecipient
                      ? form.recipient_type === 'platform'
                        ? 'platform'
                        : `organization-${form.organization}`
                      : ''
                  }
                  onChange={(event) => {
                    const value = event.target.value

                    if (value === 'platform') {
                      setForm((current) => ({
                        ...current,
                        recipient_type: 'platform',
                        organization: '',
                      }))
                    } else {
                      const organization = recipients.find(
                        (item) =>
                          item.recipient_type === 'organization' &&
                          `organization-${item.organization}` === value
                      )

                      setForm((current) => ({
                        ...current,
                        recipient_type: 'organization',
                        organization: organization
                          ? String(organization.organization)
                          : '',
                      }))
                    }
                  }}
                >
                  <option value="">Select a recipient</option>
                  {recipients.map((recipient) => (
                    <option
                      key={
                        recipient.recipient_type === 'platform'
                          ? 'platform'
                          : `organization-${recipient.organization}`
                      }
                      value={
                        recipient.recipient_type === 'platform'
                          ? 'platform'
                          : `organization-${recipient.organization}`
                      }
                    >
                      {recipient.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Payment purpose
                <input
                  required
                  value={form.purpose}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      purpose: event.target.value,
                    })
                  }
                />
              </label>

              <label>
                Amount (KES)
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      amount: event.target.value,
                    })
                  }
                />
              </label>

              <label>
                Kenyan phone number
                <input
                  required
                  placeholder="0712 345 678"
                  value={form.phone_number}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      phone_number: event.target.value,
                    })
                  }
                />
              </label>

              {message && (
                <p className="form-feedback">{message}</p>
              )}

              <button
                className="button button--primary button--full"
                type="submit"
                disabled={submitting || recipients.length === 0}
              >
                {submitting
                  ? 'Submitting...'
                  : 'Initiate M-Pesa request'}
              </button>

              {recipients.length === 0 && (
                <p className="empty-state empty-state--small">
                  No eligible payment recipients are currently available.
                </p>
              )}
            </form>

            <div className="payment-history">
              <div className="payment-form__title">
                <Landmark />
                <div>
                  <h2>Payment history</h2>
                  <p>
                    Requests associated with your account.
                  </p>
                </div>
              </div>

              {payments.length ? (
                <div className="payment-list">
                  {payments.map((payment) => (
                    <article key={payment.id}>
                      <div>
                        <strong>
                          {formatCurrency(payment.amount)}
                        </strong>
                        <span>
                          {payment.recipient_name ||
                            'Unknown recipient'}
                        </span>
                        <small>{payment.purpose}</small>
                        {payment.mpesa_receipt_number && (
                          <small>
                            Receipt: {payment.mpesa_receipt_number}
                          </small>
                        )}
                      </div>

                      <div>
                        <span
                          className={`status status--${payment.status}`}
                        >
                          {titleCase(payment.status)}
                        </span>
                        <small>
                          {formatDate(payment.created_at)}
                        </small>

                        {payment.status === 'pending' && (
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => refreshStatus(payment.id)}
                          >
                            Refresh status
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state empty-state--small">
                  No payment requests have been made.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
