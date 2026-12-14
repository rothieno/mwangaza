import { Briefcase, Plus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import {
  getPublisherApplications,
  updateApplicationStatus,
} from '../services/applicationService'
import {
  createOpportunity,
  getMyOpportunities,
  updateOpportunity,
  closeOpportunity,
} from '../services/opportunityService'
import { formatDate, titleCase } from '../utils/format'
import { getOpportunityTitle } from '../utils/opportunityImages'
import {
  getAuthorizedOrganizations,
  getOrganizationMemberships,
  inviteOrganizationMember,
  updateOrganizationMembership,
  removeOrganizationMembership,
} from '../services/organizationService'

const createReviewDraft = (application) => ({
  status: application.status === 'submitted' ? 'under_review' : application.status,
  eligibility_score: application.eligibility_score ?? '',
  skills_score: application.skills_score ?? '',
  motivation_score: application.motivation_score ?? '',
  experience_score: application.experience_score ?? '',
  completeness_score: application.completeness_score ?? '',
  review_notes: application.review_notes || '',
  decision_reason: application.decision_reason || '',
})

const initialForm = {
  title: '',
  description: '',
  category: 'employment',
  opportunity_type: 'other',
  organization: '',
  county: '',
  is_remote: false,
  eligibility: '',
  application_url: '',
  deadline: '',
}

export default function OrganizationDashboard() {
  const [opportunities, setOpportunities] = useState([])
  const [applications, setApplications] = useState([])
  const [reviewDrafts, setReviewDrafts] = useState({})
  const [reviewSavingId, setReviewSavingId] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [organizations, setOrganizations] = useState([])
  const [memberships, setMemberships] = useState([])
  const [memberEmail, setMemberEmail] = useState('')
  const [memberRole, setMemberRole] = useState('publisher')
  const [selectedOrganizationId, setSelectedOrganizationId] = useState('')
  const [memberBusy, setMemberBusy] = useState(false)
  const [memberMessage, setMemberMessage] = useState('')

  const load = async () => {
    try {
      const [myOpportunities, publisherApplications, organizationResponse, membershipResponse] = await Promise.all([
        getMyOpportunities(),
        getPublisherApplications(),
        getAuthorizedOrganizations(),
        getOrganizationMemberships(),
      ])
      setOpportunities(myOpportunities.data.results || myOpportunities.data)
      const receivedApplications = publisherApplications.data.results || publisherApplications.data
      setApplications(receivedApplications)
      setReviewDrafts((current) => Object.fromEntries(receivedApplications.map((application) => [
        application.id,
        current[application.id] || createReviewDraft(application),
      ])))
      const authorizedOrganizations = organizationResponse.data.results || organizationResponse.data
      setOrganizations(authorizedOrganizations)
      setSelectedOrganizationId((current) => current || String(authorizedOrganizations[0]?.id || ''))
      const organizationMemberships = membershipResponse.data.results || membershipResponse.data
      setMemberships(organizationMemberships)
      const ownedOrganizations = authorizedOrganizations.filter((organization) =>
        organizationMemberships.some((membership) => membership.organization === organization.id && membership.role === 'owner'),
      )
      setSelectedOrganizationId(String(ownedOrganizations[0]?.id || ''))
    } catch (requestError) {
      setError(requestError.userMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setMessage('')
    try {
      const payload = {
        ...form,
        organization: form.organization ? Number(form.organization) : null,
        deadline: form.deadline || null,
      }
      await createOpportunity(payload)
      setForm(initialForm)
      setMessage('Opportunity created. It will remain pending until approved.')
      load()
    } catch (requestError) {
      setMessage(requestError.response?.data?.detail || requestError.userMessage)
    } finally {
      setSubmitting(false)
    }
  }

  const inviteMember = async (event) => {
    event.preventDefault()
    if (!organizations.length || !selectedOrganizationId) {
      setMemberMessage('You need an active organization membership before inviting publishers.')
      return
    }
    setMemberBusy(true)
    setMemberMessage('')
    try {
      await inviteOrganizationMember({
        organization: Number(selectedOrganizationId),
        user_email: memberEmail.trim(),
        role: memberRole,
      })
      setMemberEmail('')
      setMemberMessage('Invitation created. The member will remain pending until you activate them.')
      const response = await getOrganizationMemberships()
      setMemberships(response.data.results || response.data)
    } catch (requestError) {
      setMemberMessage(requestError.response?.data?.user_email?.[0]
        || requestError.response?.data?.detail
        || requestError.userMessage
        || 'Unable to invite this member.')
    } finally {
      setMemberBusy(false)
    }
  }

  const changeMembership = async (id, payload) => {
    setMemberMessage('')
    try {
      await updateOrganizationMembership(id, payload)
      const response = await getOrganizationMemberships()
      setMemberships(response.data.results || response.data)
      setMemberMessage('Membership updated.')
    } catch (requestError) {
      setMemberMessage(requestError.response?.data?.detail || requestError.userMessage || 'Unable to update membership.')
    }
  }

  const removeMember = async (id) => {
    if (!window.confirm('Remove this person from the organization?')) return
    try {
      await removeOrganizationMembership(id)
      setMemberships((items) => items.filter((item) => item.id !== id))
      setMemberMessage('Organization membership removed.')
    } catch (requestError) {
      setMemberMessage(requestError.response?.data?.detail || requestError.userMessage || 'Unable to remove member.')
    }
  }

  const ownedOrganizations = organizations.filter((organization) =>
    memberships.some((membership) => membership.organization === organization.id && membership.role === 'owner'),
  )
  const isOrganizationOwner = ownedOrganizations.length > 0

  const updateReviewDraft = (id, changes) => {
    setReviewDrafts((current) => ({
      ...current,
      [id]: { ...current[id], ...changes },
    }))
  }

  const submitApplicationReview = async (application) => {
    const draft = reviewDrafts[application.id]
    if (!draft) return
    if (['rejected', 'additional_info_required'].includes(draft.status) && !draft.decision_reason.trim()) {
      setMessage('Please provide an explanation for the applicant before saving this decision.')
      return
    }

    setReviewSavingId(application.id)
    setMessage('')
    const payload = {
      ...draft,
      eligibility_score: draft.eligibility_score === '' ? null : Number(draft.eligibility_score),
      skills_score: draft.skills_score === '' ? null : Number(draft.skills_score),
      motivation_score: draft.motivation_score === '' ? null : Number(draft.motivation_score),
      experience_score: draft.experience_score === '' ? null : Number(draft.experience_score),
      completeness_score: draft.completeness_score === '' ? null : Number(draft.completeness_score),
    }

    try {
      const response = await updateApplicationStatus(application.id, payload)
      setApplications((items) => items.map((item) =>
        item.id === application.id ? { ...item, ...response.data } : item
      ))
      setMessage('Application assessment saved and applicant notified of the status change.')
      await load()
    } catch (requestError) {
      const detail = requestError.response?.data
      setMessage(
        detail?.decision_reason?.[0] ||
        detail?.detail ||
        requestError.userMessage ||
        'Unable to save this application assessment.'
      )
    } finally {
      setReviewSavingId(null)
    }
  }

  const editOpportunity = (opportunity) => {
    setEditingId(opportunity.id)
    setForm({
      ...initialForm,
      title: opportunity.title,
      description: opportunity.description,
      category: opportunity.category,
      opportunity_type: opportunity.opportunity_type,
      organization: opportunity.organization || '',
      county: opportunity.county || '',
      is_remote: opportunity.is_remote,
      eligibility: opportunity.eligibility || '',
      application_url: opportunity.application_url || '',
      deadline: opportunity.deadline || '',
    })
  }

  const saveOpportunity = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setMessage('')
    try {
      await updateOpportunity(editingId, {
        title: form.title,
        description: form.description,
        category: form.category,
        opportunity_type: form.opportunity_type,
        county: form.county,
        is_remote: form.is_remote,
        eligibility: form.eligibility,
        application_url: form.application_url,
        deadline: form.deadline || null,
      })
      setEditingId(null)
      setForm(initialForm)
      setMessage('Opportunity updated.')
      await load()
    } catch (requestError) {
      setMessage(requestError.response?.data?.detail || requestError.userMessage)
    } finally {
      setSubmitting(false)
    }

  }

  const closeListing = async (id) => {
    try {
      await closeOpportunity(id)
      setMessage('Opportunity closed.')
      await load()
    } catch (requestError) {
      setMessage(requestError.response?.data?.detail || requestError.userMessage)
    }
  }

  if (loading) return <div className="dashboard-page"><Loading label="Loading organization workspace..." /></div>
  if (error) return <div className="dashboard-page"><ErrorState message={error} onRetry={load} /></div>

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow eyebrow--green">Publisher workspace</span>
          <h1>Publish and manage opportunities</h1>
          <p>Submit opportunities for administrator approval and manage applications from your publisher account.</p>
        </div>
      </div>

      <div className="stats-grid">
        <article><Briefcase /><div><strong>{opportunities.length}</strong><span>Published</span></div></article>
        <article><Users /><div><strong>{applications.length}</strong><span>Applicants</span></div></article>
      </div>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div><h2>Publish an opportunity</h2><p>New opportunities start with pending approval status.</p></div>
          <Plus />
        </div>
        <form className="dashboard-form" onSubmit={editingId ? saveOpportunity : submit}>
          <label>Title<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label>Organization<select disabled={Boolean(editingId)} value={form.organization} onChange={(event) => setForm({ ...form, organization: event.target.value })}><option value="">Individual publisher / none</option>{ownedOrganizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}</select></label>
          <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
            <option value="employment">Employment</option><option value="internship">Internship</option>
            <option value="attachment">Attachment</option>
            <option value="scholarship">Scholarship</option><option value="training">Training</option>
            <option value="entrepreneurship">Entrepreneurship</option><option value="mentorship">Mentorship</option>
            <option value="volunteering">Volunteering</option>
          </select></label>
          <label>Opportunity type<select value={form.opportunity_type} onChange={(event) => setForm({ ...form, opportunity_type: event.target.value })}>
            <option value="other">Other</option><option value="full_time">Full time</option>
            <option value="part_time">Part time</option><option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option><option value="physical">Physical</option>
          </select></label>
          <label>County<input value={form.county} onChange={(event) => setForm({ ...form, county: event.target.value })} /></label>
          <label>Deadline<input type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} /></label>
          <label className="form-span">Description<textarea required rows="4" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label className="form-span">Eligibility<textarea rows="3" value={form.eligibility} onChange={(event) => setForm({ ...form, eligibility: event.target.value })} /></label>
          <label className="form-span">Application URL<input type="url" value={form.application_url} onChange={(event) => setForm({ ...form, application_url: event.target.value })} /></label>
          <label className="checkbox-field"><input type="checkbox" checked={form.is_remote} onChange={(event) => setForm({ ...form, is_remote: event.target.checked })} /> This is a remote opportunity</label>
          <div className="form-span">
            {message && <p className="form-feedback">{message}</p>}
            <button className="button button--primary" type="submit" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : editingId
                  ? 'Save changes'
                  : 'Publish opportunity'}
            </button>
            {editingId && (
              <button
                className="button button--outline"
                type="button"
                onClick={() => {
                  setEditingId(null)
                  setForm(initialForm)
                }}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      {isOrganizationOwner && (
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div><h2>Organization members</h2><p>Invite existing Mwangaza accounts, activate pending members and manage access.</p></div>
            <Users />
          </div>
          <form className="dashboard-form" onSubmit={inviteMember}>
            {ownedOrganizations.length > 1 && <label>Organization
              <select value={selectedOrganizationId} onChange={(event) => setSelectedOrganizationId(event.target.value)}>
                {organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
              </select>
            </label>}
            <label className="form-span">Member email
              <input type="email" required value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} placeholder="person@example.com" />
            </label>
            <label>Access role
              <select value={memberRole} onChange={(event) => setMemberRole(event.target.value)}>
                <option value="publisher">Publisher</option>
                <option value="editor">Editor</option>
              </select>
            </label>
            <div className="form-span">
              <button className="button button--primary" type="submit" disabled={memberBusy || !memberEmail.trim()}>
                {memberBusy ? 'Sending invitation...' : 'Invite member'}
              </button>
            </div>
          </form>
          {memberMessage && <p className="form-feedback" role="status">{memberMessage}</p>}
          {memberships.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {memberships.map((member) => (
                    <tr key={member.id}>
                      <td><strong>{member.member_name || member.user_email_display}</strong><br /><small>{member.user_email_display}</small></td>
                      <td>{titleCase(member.role)}</td>
                      <td><span className={`status status--${member.status}`}>{titleCase(member.status)}</span></td>
                      <td>
                        {member.role !== 'owner' ? (
                          <>
                            <select
                              aria-label={`Membership status for ${member.user_email_display}`}
                              value={member.status}
                              onChange={(event) => changeMembership(member.id, { status: event.target.value })}
                            >
                              {member.status === 'pending' && <option value="pending">Pending</option>}
                              <option value="active">Active</option>
                              <option value="suspended">Suspended</option>
                            </select>
                            <select
                              aria-label={`Membership role for ${member.user_email_display}`}
                              value={member.role}
                              onChange={(event) => changeMembership(member.id, { role: event.target.value })}
                            >
                              <option value="publisher">Publisher</option>
                              <option value="editor">Editor</option>
                            </select>
                            <button className="table-action" type="button" onClick={() => removeMember(member.id)}>Remove</button>
                          </>
                        ) : <span>Organization owner</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state empty-state--small">No organization members yet.</div>}
        </section>
      )}
      <div className="dashboard-grid dashboard-grid--single">
        <section className="dashboard-panel">
          <div className="panel-heading"><div><h2>My opportunities</h2><p>Opportunities linked to your authorized memberships.</p></div></div>
          {opportunities.length ? (
            <div className="table-wrap"><table><thead><tr><th>Title</th><th>Status</th><th>Created</th><th>Action</th></tr></thead><tbody>
              {opportunities.map((item) => (
                <tr key={item.id}>
                  <td>{getOpportunityTitle(item)}</td>
                  <td><span className={`status status--${item.status}`}>{titleCase(item.status)}</span></td>
                  <td>{formatDate(item.created_at)}</td>
                  <td>
                    <button
                      className="table-action"
                      type="button"
                      onClick={() => editOpportunity(item)}
                    >
                      Edit
                    </button>
                    {(item.status === 'approved' || item.status === 'pending') && (
                      <button
                        className="table-action"
                        type="button"
                        onClick={() => closeListing(item.id)}
                      >
                        Close
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody></table></div>
          ) : <div className="empty-state empty-state--small">No opportunities have been published yet.</div>}
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div><h2>Applicant management</h2><p>Assess each application fairly against the opportunity requirements. The publisher makes the selection decision.</p></div>
          </div>
          {applications.length ? (
            <div className="application-review-list">
              {applications.map((item) => {
                const draft = reviewDrafts[item.id] || createReviewDraft(item)
                const scores = [
                  Number(draft.eligibility_score || 0),
                  Number(draft.skills_score || 0),
                  Number(draft.motivation_score || 0),
                  Number(draft.experience_score || 0),
                  Number(draft.completeness_score || 0),
                ]
                const totalScore = scores.reduce((sum, score) => sum + score, 0)
                return (
                  <article className="application-review-card" key={item.id}>
                    <div className="application-review-card__heading">
                      <div>
                        <strong>{item.applicant_name || item.applicant_email || 'Applicant'}</strong>
                        <span>{item.applicant_email}</span>
                        <span>{item.opportunity_title || `Opportunity #${item.opportunity}`}</span>
                      </div>
                      <span className={`status status--${item.status}`}>{titleCase(item.status)}</span>
                    </div>
                    {item.cover_letter && <p className="application-review-card__letter">{item.cover_letter}</p>}
                    <div className="application-review-card__documents">
                      {item.cv && <a href={item.cv} target="_blank" rel="noreferrer">View CV</a>}
                      {item.supporting_document && <a href={item.supporting_document} target="_blank" rel="noreferrer">View supporting document</a>}
                    </div>
                    <details className="application-review-card__details">
                      <summary>Assess application and record decision</summary>
                      <p className="form-hint">Use the same published criteria for every applicant. Do not penalise an entry-level applicant simply for having limited work experience.</p>
                      <div className="application-assessment-grid">
                        {[
                          ['eligibility_score', 'Eligibility', 25],
                          ['skills_score', 'Skills and qualifications', 25],
                          ['motivation_score', 'Motivation', 20],
                          ['experience_score', 'Relevant experience', 15],
                          ['completeness_score', 'Application completeness', 15],
                        ].map(([field, label, max]) => (
                          <label key={field}>{label} (/{max})
                            <input
                              type="number"
                              min="0"
                              max={max}
                              value={draft[field]}
                              onChange={(event) => updateReviewDraft(item.id, { [field]: event.target.value })}
                            />
                          </label>
                        ))}
                        <div className="application-assessment-total">
                          <strong>Assessment score</strong>
                          <strong>{totalScore}/100</strong>
                        </div>
                      </div>
                      <label>Reviewer comments
                        <textarea rows="3" value={draft.review_notes} onChange={(event) => updateReviewDraft(item.id, { review_notes: event.target.value })} placeholder="Record strengths, gaps or interview recommendations." />
                      </label>
                      <label>Decision
                        <select value={draft.status} onChange={(event) => updateReviewDraft(item.id, { status: event.target.value })}>
                          <option value="under_review">Under review</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="additional_info_required">Additional information required</option>
                          <option value="accepted">Accepted</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </label>
                      {['rejected', 'additional_info_required'].includes(draft.status) && (
                        <label>{draft.status === 'rejected' ? 'Reason for rejection (required)' : 'Information the applicant should provide (required)'}
                          <textarea rows="2" required value={draft.decision_reason} onChange={(event) => updateReviewDraft(item.id, { decision_reason: event.target.value })} placeholder="Explain the opportunity-related reason or the additional information needed." />
                        </label>
                      )}
                      <button className="button button--primary" type="button" disabled={reviewSavingId === item.id} onClick={() => submitApplicationReview(item)}>
                        {reviewSavingId === item.id ? 'Saving assessment...' : 'Save assessment and decision'}
                      </button>
                    </details>
                    {item.reviewed_at && <small>Last reviewed: {formatDate(item.reviewed_at)}</small>}
                  </article>
                )
              })}
            </div>
          ) : <div className="empty-state empty-state--small">No applications are available for review.</div>}
        </section>
      </div>
    </div>
  )
}
