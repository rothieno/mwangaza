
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

export default function AdminVerification() {
  const [organizations, setOrganizations] = useState([])
  const [individuals, setIndividuals] = useState([])
  const [opportunities, setOpportunities] = useState([])
  const [status, setStatus] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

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

    setLoading(false)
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
          <h1>Publisher verification</h1>
          <p>
            Review and approve organization and individual publisher applications, and moderate submitted opportunities.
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

      


    </div>
  )
}
