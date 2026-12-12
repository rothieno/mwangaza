import { ArrowUpRight, Building2, CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate, titleCase } from '../utils/format'
import { defaultOpportunityImage, getOpportunityImage, getOpportunityPublisher, getOpportunityTitle } from '../utils/opportunityImages'

export default function OpportunityCard({ opportunity }) {
  const publisher = getOpportunityPublisher(opportunity)
  const title = getOpportunityTitle(opportunity)

  return (
    <article className="opportunity-card">
      <Link className="opportunity-card__image-link" to={`/opportunities/${opportunity.id}`} aria-label={`View ${title}`}>
        <img
          className="opportunity-card__image"
          src={getOpportunityImage(opportunity)}
          alt={`African professionals representing ${titleCase(opportunity.category)} opportunities`}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null
            event.currentTarget.src = defaultOpportunityImage
          }}
        />
      </Link>
      <div className="opportunity-card__body">
        <div className="opportunity-card__top">
          <span className="tag">{titleCase(opportunity.category)}</span>
          <span className="opportunity-card__type">
            {titleCase(opportunity.opportunity_type)}
          </span>
        </div>
        <h3>{title}</h3>
        <p className="opportunity-card__publisher">
          <Building2 size={16} /> {publisher}
        </p>
        <p className="opportunity-card__description">{opportunity.description}</p>
        <div className="opportunity-card__meta">
          <span>
            <MapPin size={15} /> {opportunity.is_remote ? 'Remote' : opportunity.county || 'Kenya'}
          </span>
          <span>
            <CalendarDays size={15} /> {formatDate(opportunity.deadline)}
          </span>
        </div>
        <Link className="text-link" to={`/opportunities/${opportunity.id}`}>
          View opportunity <ArrowUpRight size={16} />
        </Link>
      </div>
    </article>
  )
}
