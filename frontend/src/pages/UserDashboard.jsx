import { Bookmark, Briefcase, CheckCircle2, Clock3, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import { getProfile, getYouthDocuments, uploadYouthDocument, deleteYouthDocument } from '../services/accountService'
import {
  deleteSavedOpportunity,
  getApplications,
  getSavedOpportunities,
} from '../services/applicationService'
import { getOpportunities } from '../services/opportunityService'
import { formatDate, titleCase } from '../utils/format'
import useAuth from '../context/useAuth'

export default function UserDashboard() {
  const { user, saveProfile } = useAuth()
  const [data, setData] = useState({
    profile: null,
    applications: [],
    saved: [],
    opportunities: [],
    documents: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({})
  const [profileMessage, setProfileMessage] = useState('')
  const [documentForm, setDocumentForm] = useState({ title: '', document_type: 'cv', file: null })
  const [documentBusy, setDocumentBusy] = useState(false)
  const [documentMessage, setDocumentMessage] = useState('')

  const load = async () => {
    try {
      const [profile, applications, saved, opportunities, documents] = await Promise.all([
        getProfile(),
        getApplications(),
        getSavedOpportunities(),
        getOpportunities(),
        getYouthDocuments(),
      ])
      setData({
        profile: profile.data,
        applications: applications.data.results || applications.data,
        saved: saved.data.results || saved.data,
        opportunities: (opportunities.data.results || opportunities.data).slice(0, 3),
        documents: documents.data.results || documents.data,
      })
      setProfileForm(profile.data)
    } catch (requestError) {
      setError(requestError.userMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const submitProfile = async (event) => {
    event.preventDefault()
    setProfileMessage('')
    try {
      const profile = await saveProfile(profileForm)
      setData((current) => ({ ...current, profile }))
      setProfileMessage('Profile updated.')
      setEditingProfile(false)
    } catch (requestError) {
      setProfileMessage(requestError.userMessage)
    }
  }

  const uploadDocument = async (event) => {
    event.preventDefault()
    if (!documentForm.file) { setDocumentMessage('Choose a document to upload.'); return }
    setDocumentBusy(true)
    setDocumentMessage('')
    const payload = new FormData()
    payload.append('title', documentForm.title.trim() || documentForm.file.name)
    payload.append('document_type', documentForm.document_type)
    payload.append('file', documentForm.file)
    try {
      await uploadYouthDocument(payload)
      setDocumentForm({ title: '', document_type: 'cv', file: null })
      const response = await getYouthDocuments()
      setData((current) => ({ ...current, documents: response.data.results || response.data }))
      setDocumentMessage('Document uploaded successfully.')
      event.target.reset()
    } catch (requestError) {
      setDocumentMessage(requestError.response?.data?.file?.[0] || requestError.response?.data?.detail || requestError.userMessage || 'Unable to upload document.')
    } finally { setDocumentBusy(false) }
  }

  const removeDocument = async (id) => {
    try {
      await deleteYouthDocument(id)
      setData((current) => ({ ...current, documents: current.documents.filter((item) => item.id !== id) }))
      setDocumentMessage('Document removed.')
    } catch (requestError) { setDocumentMessage(requestError.userMessage || 'Unable to remove document.') }
  }

  const removeSaved = async (id) => {
    try {
      await deleteSavedOpportunity(id)
      setData((current) => ({
        ...current,
        saved: current.saved.filter((item) => item.id !== id),
      }))
    } catch (requestError) {
      setProfileMessage(requestError.userMessage)
    }
  }

  if (loading) return <div className="dashboard-page"><Loading label="Loading your dashboard..." /></div>
  if (error) return <div className="dashboard-page"><ErrorState message={error} onRetry={load} /></div>

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow eyebrow--green">Young person workspace</span>
          <h1>Welcome to Mwangaza</h1>
          <p>Your opportunity journey, applications and saved pathways in one place.</p>
        </div>
        <Link className="button button--primary" to="/opportunities">Explore opportunities</Link>
      </div>

      <div className="stats-grid">
        <article>
          <Briefcase />
          <div><strong>{data.applications.length}</strong><span>Applications</span></div>
        </article>
        <article>
          <Bookmark />
          <div><strong>{data.saved.length}</strong><span>Saved opportunities</span></div>
        </article>
        <article>
          <CheckCircle2 />
          <div><strong>{data.applications.filter((item) => item.status === 'accepted').length}</strong><span>Accepted</span></div>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-panel dashboard-panel--wide">
          <div className="panel-heading">
            <div><h2>My applications</h2><p>Track your current application statuses.</p></div>
          </div>
          {data.applications.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Opportunity</th><th>Status</th><th>Feedback</th><th>Applied</th></tr></thead>
                <tbody>
                  {data.applications.map((application) => (
                    <tr key={application.id}>
                      <td>
                        <Link to={`/opportunities/${application.opportunity}`}>
                          {application.opportunity_title || `Opportunity #${application.opportunity}`}
                        </Link>
                      </td>
                      <td><span className={`status status--${application.status}`}>{titleCase(application.status)}</span></td>
                      <td>{application.decision_reason || '—'}</td>
                      <td>{formatDate(application.applied_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state empty-state--small">
              <p>You have not submitted an application yet.</p>
              <Link className="text-link" to="/opportunities">Find an opportunity</Link>
            </div>
          )}
        </section>

        <aside className="dashboard-panel profile-panel">
          <div className="profile-panel__icon"><UserRound /></div>
          <h2>Profile summary</h2>
          {editingProfile ? (
            <form className="profile-form" onSubmit={submitProfile}>
              <label>
                County
                <input
                  value={profileForm.county || ''}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, county: event.target.value })
                  }
                />
              </label>
              <label>
                Education level
                <input
                  value={profileForm.education_level || ''}
                  onChange={(event) =>
                    setProfileForm({
                      ...profileForm,
                      education_level: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                Institution
                <input
                  value={profileForm.institution || ''}
                  onChange={(event) =>
                    setProfileForm({
                      ...profileForm,
                      institution: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                Career interests
                <textarea
                  rows="3"
                  value={profileForm.career_interests || ''}
                  onChange={(event) =>
                    setProfileForm({
                      ...profileForm,
                      career_interests: event.target.value,
                    })
                  }
                />
              </label>
              <button className="button button--primary button--full" type="submit">
                Save profile
              </button>
              <button
                className="button button--outline button--full"
                type="button"
                onClick={() => setEditingProfile(false)}
              >
                Cancel
              </button>
            </form>
          ) : (
            <>
              <p>{data.profile.county || 'County not added'}</p>
              <p>{data.profile.education_level || 'Education level not added'}</p>
              <p>{data.profile.career_interests || 'Add your career interests to complete your profile.'}</p>
              <span className="profile-email">{user?.email || 'Signed-in account'}</span>
              <button
                className="button button--outline button--full"
                type="button"
                onClick={() => setEditingProfile(true)}
              >
                Edit profile
              </button>
            </>
          )}
          {profileMessage && <p className="form-feedback">{profileMessage}</p>}
        </aside>

        <section className="dashboard-panel dashboard-panel--wide">
          <div className="panel-heading"><div><h2>My documents</h2><p>Keep your CV, certificates and academic records ready for applications.</p></div></div>
          <form className="dashboard-form" onSubmit={uploadDocument}>
            <label>Document type<select value={documentForm.document_type} onChange={(event) => setDocumentForm((current) => ({ ...current, document_type: event.target.value }))}><option value="cv">CV / Resume</option><option value="certificate">Certificate</option><option value="transcript">Academic transcript</option><option value="identification">Identification document</option><option value="other">Other supporting document</option></select></label>
            <label>Document title<input value={documentForm.title} onChange={(event) => setDocumentForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. KCSE certificate" /></label>
            <label className="form-span">Choose file<input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" required onChange={(event) => setDocumentForm((current) => ({ ...current, file: event.target.files?.[0] || null }))} /><small>PDF, Word, JPG or PNG · maximum 10 MB per file.</small></label>
            <div className="form-span"><button className="button button--primary" type="submit" disabled={documentBusy}>{documentBusy ? 'Uploading...' : 'Upload document'}</button>{documentMessage && <p className="form-feedback" role="status">{documentMessage}</p>}</div>
          </form>
          {data.profile.cv && <p><a href={data.profile.cv} target="_blank" rel="noreferrer">View existing profile CV</a></p>}
          {data.documents.length ? <div className="compact-list">{data.documents.map((document) => <div className="saved-item" key={document.id}><a href={document.file_url} target="_blank" rel="noreferrer"><span>{document.title}</span><span>{titleCase(document.document_type)} · {formatDate(document.uploaded_at)}</span></a><button className="table-action" type="button" onClick={() => removeDocument(document.id)}>Remove</button></div>)}</div> : !data.profile.cv && <p className="empty-state empty-state--small">No documents uploaded yet. Upload your CV and relevant certificates here.</p>}
        </section>

        <section className="dashboard-panel dashboard-panel--wide">
          <div className="panel-heading">
            <div><h2>Saved opportunities</h2><p>Opportunities you want to revisit.</p></div>
          </div>
          {data.saved.length ? (
            <div className="compact-list">
              {data.saved.map((item) => (
                <div className="saved-item" key={item.id}>
                  <Link to={`/opportunities/${item.opportunity}`}>
                    <span><Bookmark size={18} /> {item.opportunity_title || `Opportunity #${item.opportunity}`}</span>
                    <span>{formatDate(item.saved_at)}</span>
                  </Link>
                  <button
                    className="table-action"
                    type="button"
                    onClick={() => removeSaved(item.id)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state empty-state--small">
              <p>Your saved opportunities will appear here.</p>
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading"><div><h2>Available now</h2><p>Recently approved opportunities.</p></div></div>
          <div className="compact-list">
            {data.opportunities.map((opportunity) => (
              <Link key={opportunity.id} to={`/opportunities/${opportunity.id}`}>
                <span><Clock3 size={18} /> {opportunity.title}</span>
                <span>{formatDate(opportunity.deadline)}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
