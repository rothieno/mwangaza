import { useEffect, useState } from 'react'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import { getAdminEligibilityApplications, saveAdminEligibilityReview } from '../services/applicationService'
import { formatDate, titleCase } from '../utils/format'

export default function AdminYouthVerification() {
  const [applications, setApplications] = useState([])
  const [drafts, setDrafts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [savingId, setSavingId] = useState(null)

  const getRequestMessage = (requestError) => {
    const data = requestError.response?.data
    if (typeof data === 'string') return data
    if (data && typeof data === 'object') {
      return Object.entries(data)
        .map(([field, value]) => {
          const detail = Array.isArray(value) ? value.join(' ') : typeof value === 'string' ? value : JSON.stringify(value)
          return field === 'detail' ? detail : `${field}: ${detail}`
        })
        .join(' · ')
    }
    return requestError.userMessage || 'The assessment could not be saved. Please try again.'
  }

  const getChecklist = (application) => {
    const requirementText = [application.opportunity_eligibility, application.opportunity_required_qualifications].filter(Boolean).join('\\n')
    const requirements = requirementText.split(/\\n|[;•]/).map((value) => value.trim()).filter(Boolean)
    return requirements.length ? requirements : ['CV or relevant profile document submitted', 'Required supporting documents attached']
  }

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await getAdminEligibilityApplications()
      const rows = response.data.results || response.data
      setApplications(rows)
      setDrafts((current) => {
        const next = { ...current }
        rows.forEach((item) => {
          if (!next[item.id]) {
            const checklist = getChecklist(item)
            next[item.id] = {
              ...Object.fromEntries(checklist.map((criterion) => [criterion, item.eligibility_report?.[criterion] ?? null])),
              notes: item.eligibility_report_notes || '',
            }
          }
        })
        return next
      })
    } catch (requestError) {
      setError(requestError.response?.data?.detail || requestError.userMessage || 'Unable to load youth eligibility records.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const saveReport = async (application, checklist, draft) => {
    setSavingId(application.id)
    setMessage('')
    try {
      const report = Object.fromEntries(checklist.map((criterion) => [criterion, Boolean(draft[criterion])]))
      await saveAdminEligibilityReview(application.id, {
        eligibility_report: report,
        eligibility_report_notes: draft.notes || '',
        eligibility_passed: Object.values(report).every(Boolean),
      })
      setMessage('Eligibility assessment saved. Applicants who meet every requirement have been referred to the publisher; applicants who do not meet the requirements have been rejected and notified automatically.')
      await load()
    } catch (requestError) {
      setMessage(getRequestMessage(requestError))
    } finally {
      setSavingId(null)
    }
  }

  if (loading) return <div className="dashboard-page"><Loading label="Loading youth verification..." /></div>
  if (error) return <div className="dashboard-page"><ErrorState message={error} onRetry={load} /></div>

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow eyebrow--green">Administrator workspace</span>
          <h1>Youth verification</h1>
          <p>Assess each applicant against the opportunity's published criteria and review their uploaded documents. Applicants who fail any requirement are rejected immediately and receive an explanation. Eligible applicants proceed to the publisher's final decision.</p>
        </div>
      </div>
      {message && <p className="form-feedback" role="status">{message}</p>}
      {!applications.length && <p className="empty-state empty-state--small">No applications are awaiting eligibility review.</p>}
      {applications.map((application) => {
        const requirementText = [application.opportunity_eligibility, application.opportunity_required_qualifications].filter(Boolean).join('\n')
        const requirements = requirementText.split(/\n|[;•]/).map((value) => value.trim()).filter(Boolean)
        const checklist = requirements.length ? requirements : ['CV or relevant profile document submitted', 'Required supporting documents attached']
        const draft = drafts[application.id] || {}
        const documents = application.applicant_documents || []
        return (
          <article className="application-review-card" key={application.id}>
            <div className="application-review-card__heading">
              <div><strong>{application.applicant_name}</strong><span>{application.applicant_email}</span><span>{application.opportunity_title}</span></div>
              <span className={`status status--${application.eligibility_reviewed_at ? 'approved' : 'pending'}`}>{application.eligibility_reviewed_at ? 'Report submitted' : 'Pending eligibility check'}</span>
            </div>
            <h3>Published eligibility criteria</h3>
            <div className="eligibility-checklist">
              {checklist.map((criterion, index) => (
                <div className="eligibility-check" key={criterion}>
                  <span className="eligibility-check__criterion"><strong>{String(index + 1).padStart(2, '0')}</strong>{criterion}</span>
                  <div className="eligibility-check__choices" role="group" aria-label={`Assessment for ${criterion}`}>
                    <label className={draft[criterion] === true ? 'is-selected is-met' : ''}>
                      <input type="radio" name={`eligibility-${application.id}-${index}`} checked={draft[criterion] === true} onChange={() => setDrafts((current) => ({ ...current, [application.id]: { ...(current[application.id] || {}), [criterion]: true } }))} />
                      Meets
                    </label>
                    <label className={draft[criterion] === false ? 'is-selected is-unmet' : ''}>
                      <input type="radio" name={`eligibility-${application.id}-${index}`} checked={draft[criterion] === false} onChange={() => setDrafts((current) => ({ ...current, [application.id]: { ...(current[application.id] || {}), [criterion]: false } }))} />
                      Does not meet
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <h3>Applicant documents</h3>
            <div className="application-review-card__documents">
              {documents.map((document, index) => <a key={index} href={document.url} target="_blank" rel="noreferrer">{document.label || titleCase(document.document_type)}</a>)}
              {application.cv && <a href={application.cv} target="_blank" rel="noreferrer">Application CV</a>}
              {application.supporting_document && <a href={application.supporting_document} target="_blank" rel="noreferrer">Application supporting document</a>}
              {!documents.length && !application.cv && !application.supporting_document && <span>No documents uploaded.</span>}
            </div>
            <label>Eligibility report notes<textarea rows="3" value={draft.notes || ''} onChange={(event) => setDrafts((current) => ({ ...current, [application.id]: { ...(current[application.id] || {}), notes: event.target.value } }))} placeholder="List the documents checked and explain any unmet requirement." /></label>
            {application.eligibility_reviewed_at && <p>Previous report: {application.eligibility_passed ? 'All criteria met' : 'One or more criteria not met'} · {formatDate(application.eligibility_reviewed_at)}</p>}
            <button className="button button--primary" type="button" disabled={savingId === application.id || !checklist.every((criterion) => typeof draft[criterion] === 'boolean')} onClick={() => saveReport(application, checklist, draft)}>{savingId === application.id ? 'Saving report...' : 'Submit eligibility assessment'}</button>
          </article>
        )
      })}
    </div>
  )
}
