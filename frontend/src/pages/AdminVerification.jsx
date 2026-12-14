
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
import { formatDate, titleCase } from '../utils/format'
import { getAdminEligibilityApplications, saveAdminEligibilityReview } from '../services/applicationService'

export default function AdminVerification() {
  const [organizations, setOrganizations] = useState([])
  const [individuals, setIndividuals] = useState([])
  const [opportunities, setOpportunities] = useState([])
  const [applicationReviews, setApplicationReviews] = useState([])
  const [applicationReviewError, setApplicationReviewError] = useState('')
  const [status, setStatus] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [eligibilityDrafts, setEligibilityDrafts] = useState({})
  const [eligibilitySavingId, setEligibilitySavingId] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')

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
      const applicationResponse = await getAdminEligibilityApplications()
      const rows = applicationResponse.data.results || applicationResponse.data
      setApplicationReviews(rows)
      setEligibilityDrafts((current) => {
        const next = { ...current }
        rows.forEach((item) => {
          if (!next[item.id]) next[item.id] = { ...(item.eligibility_report || {}), notes: item.eligibility_report_notes || '' }
        })
        return next
      })
      setApplicationReviewError('')
    } catch (requestError) {
      setApplicationReviewError(requestError.response?.data?.detail || requestError.userMessage || 'Unable to load application eligibility records.')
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
          <h1>Eligibility and publisher verification</h1>
          <p>
            Verify applicant eligibility and review publisher and opportunity submissions.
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
        <div className="panel-heading"><div><h2>Application eligibility checks</h2><p>Check the opportunity's published eligibility criteria and the applicant's documents. You do not select the successful applicant.</p></div></div>
        {applicationReviewError && <p className="form-feedback">{applicationReviewError}</p>}
        {!applicationReviewError && applicationReviews.length === 0 && <p className="empty-state empty-state--small">No applications have been submitted.</p>}
        {applicationReviews.map((application) => {
          const requirementText = [application.opportunity_eligibility, application.opportunity_required_qualifications].filter(Boolean).join('\n')
          const requirements = requirementText.split(/\n|[;•]/).map((value) => value.trim()).filter(Boolean)
          const checklist = requirements.length ? requirements : ['CV or relevant profile document submitted', 'Required supporting documents attached']
          const draft = eligibilityDrafts[application.id] || {}
          const documentList = application.applicant_documents || []
          return <article className="application-review-card" key={application.id}>
            <div className="application-review-card__heading"><div><strong>{application.applicant_name}</strong><span>{application.applicant_email}</span><span>{application.opportunity_title}</span></div><span className={`status status--${application.eligibility_reviewed_at ? 'approved' : 'pending'}`}>{application.eligibility_reviewed_at ? 'Report submitted' : 'Pending eligibility check'}</span></div>
            <h3>Published eligibility criteria</h3>
            {checklist.map((criterion) => <label className="checkbox-field" key={criterion}><input type="checkbox" checked={typeof draft[criterion] === 'boolean' ? draft[criterion] : false} onChange={(event) => setEligibilityDrafts((current) => ({ ...current, [application.id]: { ...(current[application.id] || {}), [criterion]: event.target.checked } }))} /> Applicant meets: {criterion}</label>)}
            <h3>Applicant documents</h3>
            <div className="application-review-card__documents">
              {documentList.map((document, index) => <a key={index} href={document.url} target="_blank" rel="noreferrer">{document.label || titleCase(document.document_type)}</a>)}
              {application.cv && <a href={application.cv} target="_blank" rel="noreferrer">Application CV</a>}
              {application.supporting_document && <a href={application.supporting_document} target="_blank" rel="noreferrer">Application supporting document</a>}
              {!documentList.length && !application.cv && !application.supporting_document && <span>No documents uploaded.</span>}
            </div>
            <label>Eligibility report notes<textarea rows="3" value={draft.notes || ''} onChange={(event) => setEligibilityDrafts((current) => ({ ...current, [application.id]: { ...(current[application.id] || {}), notes: event.target.value } }))} placeholder="List the documents checked and explain any unmet requirement." /></label>
            {application.eligibility_reviewed_at && <p>Previous report: {application.eligibility_passed ? 'All criteria met' : 'One or more criteria not met'} · {formatDate(application.eligibility_reviewed_at)}</p>}
            <button className="button button--primary" type="button" disabled={eligibilitySavingId === application.id || !checklist.every((criterion) => typeof draft[criterion] === 'boolean')} onClick={async () => {
              setEligibilitySavingId(application.id)
              setMessage('')
              try {
                const report = Object.fromEntries(checklist.map((criterion) => [criterion, Boolean(draft[criterion])]))
                await saveAdminEligibilityReview(application.id, { eligibility_report: report, eligibility_report_notes: draft.notes || '', eligibility_passed: Object.values(report).every(Boolean) })
                setMessage('Eligibility report saved. The publisher has been notified.')
                await load()
              } catch (requestError) {
                setMessage(requestError.response?.data?.detail || requestError.userMessage || 'Unable to save eligibility report.')
              } finally { setEligibilitySavingId(null) }
            }}>{eligibilitySavingId === application.id ? 'Saving report...' : 'Save eligibility report and notify publisher'}</button>
          </article>
        })}
      </section>
    </div>
  )
}
