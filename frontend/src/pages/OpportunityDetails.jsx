import { Bookmark, Briefcase, CalendarDays, MapPin, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import {
  applyForOpportunity,
  saveOpportunity,
} from '../services/applicationService'
import { getOpportunity } from '../services/opportunityService'
import { formatDate, titleCase } from '../utils/format'
import { defaultOpportunityImage, getOpportunityImage, getOpportunityPublisher, getOpportunityTitle } from '../utils/opportunityImages'

export default function OpportunityDetails() {
  const { id } = useParams()
  const [opportunity, setOpportunity] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [action, setAction] = useState('')
  const opportunityTitle = opportunity ? getOpportunityTitle(opportunity) : ''

  const loadOpportunity = async () => {
    try {
      const response = await getOpportunity(id)
      setOpportunity(response.data)
    } catch (requestError) {
      setError(requestError.userMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadOpportunity()
  }, [id])

  const act = async (type) => {
    setAction(type)
    setFeedback('')
    try {
      if (type === 'apply') {
        await applyForOpportunity({ opportunity: id, cover_letter: '' })
        setFeedback('Your application was submitted successfully.')
      } else {
        await saveOpportunity(id)
        setFeedback('This opportunity was added to your saved list.')
      }
    } catch (requestError) {
      const data = requestError.response?.data
      setFeedback(
        data?.opportunity?.[0] ||
          data?.non_field_errors?.[0] ||
          requestError.userMessage,
      )
    } finally {
      setAction('')
    }
  }

  if (loading) return <div className="page-loading"><Loading label="Loading opportunity..." /></div>
  if (error) return <div className="page-loading"><ErrorState message={error} onRetry={loadOpportunity} /></div>

  return (
    <section className="details-page">
      <div className="container details-page__grid">
        <article>
          <img
            className="details-page__image"
            src={getOpportunityImage(opportunity)}
            alt={`African professionals representing ${titleCase(opportunity.category)} opportunities`}
            onError={(event) => {
              event.currentTarget.onerror = null
              event.currentTarget.src = defaultOpportunityImage
            }}
          />
          <span className="tag">{titleCase(opportunity.category)}</span>
          <h1>{opportunityTitle}</h1>
          <p className="details-page__publisher">
            {getOpportunityPublisher(opportunity)}
          </p>
          <div className="details-meta">
            <span><MapPin size={17} /> {opportunity.is_remote ? 'Remote' : opportunity.county || 'Kenya'}</span>
            <span><Briefcase size={17} /> {titleCase(opportunity.opportunity_type)}</span>
            <span><CalendarDays size={17} /> Deadline {formatDate(opportunity.deadline)}</span>
          </div>
          <div className="details-content">
            <h2>About this opportunity</h2>
            <p>{opportunity.description}</p>
            <h2>Eligibility</h2>
            <p>{opportunity.eligibility || 'Review the opportunity details and application instructions before applying.'}</p>
            {opportunity.application_url && (
              <>
                <h2>Application instructions</h2>
                <a href={opportunity.application_url} target="_blank" rel="noreferrer">
                  Visit the publisher’s application page
                </a>
              </>
            )}
          </div>
        </article>
        <aside className="details-sidebar">
          <h3>Interested in this opportunity?</h3>
          <p>Submit your application or save this opportunity for later.</p>
          <button
            className="button button--primary button--full"
            type="button"
            disabled={Boolean(action)}
            onClick={() => act('apply')}
          >
            <Send size={17} /> {action === 'apply' ? 'Submitting...' : 'Apply now'}
          </button>
          <button
            className="button button--outline button--full"
            type="button"
            disabled={Boolean(action)}
            onClick={() => act('save')}
          >
            <Bookmark size={17} /> {action === 'save' ? 'Saving...' : 'Save opportunity'}
          </button>
          {feedback && <p className="form-feedback">{feedback}</p>}
        </aside>
      </div>
    </section>
  )
}
