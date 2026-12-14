import { Bookmark, Briefcase, CheckCircle2, Clock3, LogOut, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import { getProfile } from '../services/accountService'
import {
  deleteSavedOpportunity,
  getApplications,
  getSavedOpportunities,
} from '../services/applicationService'
import { getOpportunities } from '../services/opportunityService'
import { formatDate, titleCase } from '../utils/format'
import useAuth from '../context/useAuth'

export default function UserDashboard() {
  const { user, saveProfile, logout } = useAuth()
  const [data, setData] = useState({
    profile: null,
    applications: [],
    saved: [],
    opportunities: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({})
  const [profileMessage, setProfileMessage] = useState('')

  const load = async () => {
    try {
      const [profile, applications, saved, opportunities] = await Promise.all([
        getProfile(),
        getApplications(),
        getSavedOpportunities(),
        getOpportunities(),
      ])
      setData({
        profile: profile.data,
        applications: applications.data.results || applications.data,
        saved: saved.data.results || saved.data,
        opportunities: (opportunities.data.results || opportunities.data).slice(0, 3),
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
        <div className="dashboard-heading__actions">
          <Link className="button button--primary" to="/opportunities">Explore opportunities</Link>
          <button className="button button--outline" type="button" onClick={logout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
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
                <thead><tr><th>Opportunity</th><th>Status</th><th>Applied</th></tr></thead>
                <tbody>
                  {data.applications.map((application) => (
                    <tr key={application.id}>
                      <td>
                        <Link to={`/opportunities/${application.opportunity}`}>
                          {application.opportunity_title || `Opportunity #${application.opportunity}`}
                        </Link>
                      </td>
                      <td><span className={`status status--${application.status}`}>{titleCase(application.status)}</span></td>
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
