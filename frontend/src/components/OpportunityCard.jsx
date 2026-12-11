import { ArrowUpRight, Building2, CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate, titleCase } from '../utils/format'

export default function OpportunityCard({ opportunity }) {
  const publisher =
    opportunity.organization_name ||
    opportunity.publisher_name ||
    'Mwangaza publisher'

  return (
    <article className="opportunity-card">
      <div className="opportunity-card__top">
        <span className="tag">{titleCase(opportunity.category)}</span>
        <span className="opportunity-card__type">
          {titleCase(opportunity.opportunity_type)}
        </span>
      </div>
      <h3>{opportunity.title}</h3>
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
    </article>
  )
}
