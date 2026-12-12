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
import { getAuthorizedOrganizations } from '../services/organizationService'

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
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [organizations, setOrganizations] = useState([])

  const load = async () => {
    try {
      const [myOpportunities, publisherApplications, organizationResponse] = await Promise.all([
        getMyOpportunities(),
        getPublisherApplications(),
        getAuthorizedOrganizations(),
      ])
      setOpportunities(myOpportunities.data.results || myOpportunities.data)
      setApplications(publisherApplications.data.results || publisherApplications.data)
      setOrganizations(organizationResponse.data.results || organizationResponse.data)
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

  const changeStatus = async (id, status) => {
    try {
      await updateApplicationStatus(id, status)
      setApplications((items) =>
        items.map((item) => (item.id === id ? { ...item, status } : item)),
      )
    } catch (requestError) {
      setMessage(requestError.userMessage)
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
          <label>Organization<select disabled={Boolean(editingId)} value={form.organization} onChange={(event) => setForm({ ...form, organization: event.target.value })}><option value="">Individual publisher / none</option>{organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}</select></label>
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
          <div className="panel-heading"><div><h2>Applicant management</h2><p>Update only statuses supported by the API.</p></div></div>
          {applications.length ? (
            <div className="table-wrap"><table><thead><tr><th>Applicant</th><th>Opportunity</th><th>Status</th><th>Action</th></tr></thead><tbody>
              {applications.map((item) => <tr key={item.id}><td><div>{item.applicant_name || item.applicant_email || 'Applicant'}</div><small>{item.applicant_email}</small></td><td>{item.opportunity_title || `Opportunity #${item.opportunity}`}</td><td>{titleCase(item.status)}</td><td>
                <select aria-label={`Update application ${item.id}`} value={item.status} onChange={(event) => changeStatus(item.id, event.target.value)}>
                  <option value="submitted">Submitted</option><option value="under_review">Under review</option>
                  <option value="shortlisted">Shortlisted</option><option value="rejected">Rejected</option><option value="accepted">Accepted</option>
                </select>
              </td></tr>)}
            </tbody></table></div>
          ) : <div className="empty-state empty-state--small">No applications are available for review.</div>}
        </section>
      </div>
    </div>
  )
}
