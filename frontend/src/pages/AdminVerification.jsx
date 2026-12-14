
import { useEffect, useState } from 'react'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import {
  decideIndividualVerification,
  decideOrganizationVerification,
  decideOpportunityModeration,
  getIndividualVerifications,
  getOpportunityModeration,
  getOrganizationVerifications,
} from '../services/adminService'
import {
  getAdminPayments,
  reviewPayment,
} from '../services/paymentService'
import { formatCurrency, formatDate, titleCase } from '../utils/format'
import { getPublisherApplications } from '../services/applicationService'

export default function AdminVerification() {
  const [organizations, setOrganizations] = useState([])
  const [individuals, setIndividuals] = useState([])
  const [opportunities, setOpportunities] = useState([])
  const [payments, setPayments] = useState([])
  const [applicationReviews, setApplicationReviews] = useState([])
  const [applicationReviewError, setApplicationReviewError] = useState('')
  const [status, setStatus] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [paymentError, setPaymentError] = useState('')
  const [message, setMessage] = useState('')
  const [reviewingId, setReviewingId] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    setPaymentError('')

    try {
      const [
        orgResponse,
        individualResponse,
        opportunityResponse,
      ] = await Promise.all([
        getOrganizationVerifications(status),
        getIndividualVerifications(status),
        getOpportunityModeration(status),
      ])

      setOrganizations(orgResponse.data.results || orgResponse.data)
      setIndividuals(individualResponse.data.results || individualResponse.data)
      setOpportunities(opportunityResponse.data.results || opportunityResponse.data)
    } catch (requestError) {
      setError(requestError.userMessage || 'Unable to load verification records.')
    }

    try {
      const [paymentResponse, applicationResponse] = await Promise.all([
        getAdminPayments(),
        getPublisherApplications(),
      ])
      setPayments(paymentResponse.data.results || paymentResponse.data)
      setApplicationReviews(applicationResponse.data.results || applicationResponse.data)
      setApplicationReviewError('')
    } catch (requestError) {
      setPaymentError(
        requestError.response?.data?.detail ||
        requestError.userMessage ||
        'Unable to load payment transactions.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [status])

  const decide = async (kind, id, decision) => {
    setMessage('')

    try {
      const feedback =
        decision === 'rejected'
          ? window.prompt('Record a rejection reason:') || ''
          : ''

      if (kind === 'organization') {
        await decideOrganizationVerification(id, {
          verification_status: decision,
          verification_feedback: feedback,
        })
      } else if (kind === 'individual') {
        await decideIndividualVerification(id, {
          verification_status: decision,
          verification_feedback: feedback,
        })
      } else {
        await decideOpportunityModeration(id, {
          status: decision,
          moderation_feedback: feedback,
        })
      }

      setMessage(`${titleCase(decision)} successfully.`)
      await load()
    } catch (requestError) {
      setMessage(
        requestError.response?.data?.detail ||
        requestError.userMessage ||
        'The decision could not be saved.'
      )
    }
  }

  const reviewTransaction = async (payment, decision) => {
    const notes = window.prompt(
      `Add review notes for payment #${payment.id}:`,
      payment.review_notes || ''
    )

    if (notes === null) return

    setReviewingId(payment.id)
    setMessage('')

    try {
      const response = await reviewPayment(payment.id, {
        review_status: decision,
        review_notes: notes,
      })

      const updatedPayment = response.data.payment

      setPayments((current) =>
        current.map((item) =>
          item.id === payment.id ? updatedPayment : item
        )
      )

      setMessage(`Payment #${payment.id} marked ${decision}.`)
    } catch (requestError) {
      setMessage(
        requestError.response?.data?.error ||
        requestError.response?.data?.detail ||
        requestError.userMessage ||
        'Unable to save payment review.'
      )
    } finally {
      setReviewingId(null)
    }
  }

  if (loading) {
    return (
      <div className="dashboard-page">
        <Loading label="Loading administrator workspace..." />
      </div>
    )
  }

  if (error) {
    return (
      <div className="dashboard-page">
        <ErrorState message={error} onRetry={load} />
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow eyebrow--green">
            Administrator workspace
          </span>
          <h1>Verification and moderation</h1>
          <p>
            Review publisher applications, submitted opportunities,
            and M-Pesa transactions.
          </p>
        </div>
      </div>

      <label>
        Queue status
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="pending">Pending</option>
          <option value="under_review">Under review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </label>

      {message && <p className="form-feedback">{message}</p>}

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div><h2>Organization applications</h2></div>
        </div>

        {organizations.length ? organizations.map((organization) => (
          <article key={organization.id} className="admin-review-row">
            <div>
              <strong>{organization.name}</strong>
              <span>{organization.organization_type}</span>
            </div>
            <div>
              <button
                type="button"
                className="button button--primary"
                onClick={() => decide('organization', organization.id, 'approved')}
              >
                Approve
              </button>
              <button
                type="button"
                className="button button--outline"
                onClick={() => decide('organization', organization.id, 'rejected')}
              >
                Reject
              </button>
            </div>
          </article>
        )) : (
          <p className="empty-state empty-state--small">
            No organization applications in this queue.
          </p>
        )}
      </section>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div><h2>Individual publishers</h2></div>
        </div>

        {individuals.length ? individuals.map((individual) => (
          <article key={individual.id} className="admin-review-row">
            <div>
              <strong>
                {individual.full_name ||
                  individual.professional_title ||
                  'Individual publisher'}
              </strong>
              <span>{individual.occupation}</span>
            </div>
            <div>
              <button
                type="button"
                className="button button--primary"
                onClick={() => decide('individual', individual.id, 'approved')}
              >
                Approve
              </button>
              <button
                type="button"
                className="button button--outline"
                onClick={() => decide('individual', individual.id, 'rejected')}
              >
                Reject
              </button>
            </div>
          </article>
        )) : (
          <p className="empty-state empty-state--small">
            No individual publishers in this queue.
          </p>
        )}
      </section>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div><h2>Opportunity submissions</h2></div>
        </div>

        {opportunities.length ? opportunities.map((opportunity) => (
          <article key={opportunity.id} className="admin-review-row">
            <div>
              <strong>{opportunity.title}</strong>
              <span>{titleCase(opportunity.category)}</span>
            </div>
            <div>
              <button
                type="button"
                className="button button--primary"
                onClick={() => decide('opportunity', opportunity.id, 'approved')}
              >
                Approve
              </button>
              <button
                type="button"
                className="button button--outline"
                onClick={() => decide('opportunity', opportunity.id, 'rejected')}
              >
                Reject
              </button>
            </div>
          </article>
        )) : (
          <p className="empty-state empty-state--small">
            No opportunity submissions in this queue.
          </p>
        )}
      </section>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <h2>Application oversight</h2>
            <p>Monitor decisions made by opportunity publishers. Administrators can review records but cannot change publisher selections.</p>
          </div>
        </div>
        {applicationReviewError && <p className="form-feedback">{applicationReviewError}</p>}
        {!applicationReviewError && applicationReviews.length === 0 && (
          <p className="empty-state empty-state--small">No applications have been submitted.</p>
        )}
        {applicationReviews.map((application) => {
          const scoreFields = [
            application.eligibility_score,
            application.skills_score,
            application.motivation_score,
            application.experience_score,
            application.completeness_score,
          ]
          const hasScore = scoreFields.some((score) => score !== null && score !== undefined)
          const totalScore = scoreFields.reduce((sum, score) => sum + (Number(score) || 0), 0)
          return (
            <article key={application.id} className="admin-review-row">
              <div>
                <strong>{application.applicant_name} · {application.opportunity_title}</strong>
                <span>{application.applicant_email}</span>
                <span>Status: {titleCase(application.status)}</span>
                <span>Assessment: {hasScore ? `${totalScore}/100` : 'Not yet scored'}</span>
                <span>Reviewed by: {application.reviewed_by_email || 'Not yet reviewed'}</span>
                {application.review_notes && <span>Reviewer comments: {application.review_notes}</span>}
                {application.decision_reason && <span>Decision reason: {application.decision_reason}</span>}
                {application.review_history?.length > 0 && (
                  <details>
                    <summary>Decision history ({application.review_history.length})</summary>
                    {application.review_history.map((review, index) => (
                      <div key={`${application.id}-review-${index}`}>
                        <span>{titleCase(review.status)} · {formatDate(review.reviewed_at)}</span>
                        <span>Reviewer: {review.reviewer_email || 'Account unavailable'}</span>
                        {review.decision_reason && <span>Reason: {review.decision_reason}</span>}
                        {review.review_notes && <span>Comments: {review.review_notes}</span>}
                      </div>
                    ))}
                  </details>
                )}
                {application.cv && <a href={application.cv} target="_blank" rel="noreferrer">View CV</a>}
                {application.supporting_document && <a href={application.supporting_document} target="_blank" rel="noreferrer">View supporting document</a>}
              </div>
              <span>{formatDate(application.updated_at)}</span>
            </article>
          )
        })}
      </section>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <h2>Payment transactions</h2>
            <p>Review M-Pesa transactions and record reconciliation decisions.</p>
          </div>
        </div>

        {paymentError && (
          <div>
            <p className="form-feedback">{paymentError}</p>
            <button
              type="button"
              className="button button--outline"
              onClick={load}
            >
              Retry
            </button>
          </div>
        )}

        {!paymentError && payments.length === 0 && (
          <p className="empty-state empty-state--small">
            No payment transactions have been recorded.
          </p>
        )}

        {payments.map((payment) => (
          <article key={payment.id} className="admin-review-row">
            <div>
              <strong>
                Payment #{payment.id} · {payment.recipient_name}
              </strong>
              <span>
                Publisher: {payment.user ? `Account #${payment.user}` : 'Account unavailable'}
              </span>
              <span>Purpose: {payment.purpose}</span>
              <span>Amount: {formatCurrency(payment.amount)}</span>
              <span>Phone: {payment.phone_number}</span>
              <span>
                M-Pesa receipt: {payment.mpesa_receipt_number || 'Not received'}
              </span>
              <span>
                Transaction: {titleCase(payment.status)}
                {' · '}
                Review: {titleCase(payment.review_status)}
              </span>
              <span>Created: {formatDate(payment.created_at)}</span>

              {payment.result_description && (
                <span>Result: {payment.result_description}</span>
              )}

              {payment.review_notes && (
                <span>Review notes: {payment.review_notes}</span>
              )}
            </div>

            <div>
              <button
                type="button"
                className="button button--primary"
                disabled={reviewingId === payment.id}
                onClick={() => reviewTransaction(payment, 'verified')}
              >
                Verify
              </button>
              <button
                type="button"
                className="button button--outline"
                disabled={reviewingId === payment.id}
                onClick={() => reviewTransaction(payment, 'flagged')}
              >
                Flag
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
