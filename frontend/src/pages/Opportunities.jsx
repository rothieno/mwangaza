import { SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import OpportunityCard from '../components/OpportunityCard'
import SearchBar from '../components/SearchBar'
import { getOpportunities } from '../services/opportunityService'

const categories = ['', 'employment', 'internship', 'scholarship', 'training', 'entrepreneurship', 'mentorship', 'volunteering']
const types = ['', 'full_time', 'part_time', 'remote', 'hybrid', 'physical', 'other']

export default function Opportunities() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    opportunity_type: searchParams.get('type') || '',
    county: searchParams.get('county') || '',
    remote: searchParams.get('remote') || '',
  })

  const loadOpportunities = async () => {
    try {
      const response = await getOpportunities({
        search: filters.search || undefined,
        category: filters.category || undefined,
        county: filters.county || undefined,
        remote: filters.remote || undefined,
      })
      setOpportunities(response.data.results || response.data)
    } catch (requestError) {
      setError(requestError.userMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadOpportunities()
  }, [filters.search, filters.category, filters.county, filters.remote])

  const filtered = useMemo(() => {
    if (!filters.opportunity_type) return opportunities
    return opportunities.filter(
      (opportunity) => opportunity.opportunity_type === filters.opportunity_type,
    )
  }, [opportunities, filters.opportunity_type])

  const updateFilter = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }))
    const next = new URLSearchParams(searchParams)
    if (value) next.set(name === 'opportunity_type' ? 'type' : name, value)
    else next.delete(name === 'opportunity_type' ? 'type' : name)
    setSearchParams(next)
  }

  return (
    <>
      <section className="page-hero page-hero--compact">
        <div className="container page-hero__content">
          <span className="eyebrow">Discover your next step</span>
          <h1>Opportunities for every ambition</h1>
          <p>Search verified pathways for work, learning, skills and community impact.</p>
          <SearchBar
            compact
            initialValue={filters.search}
            onSearch={(value) => updateFilter('search', value)}
          />
        </div>
      </section>
      <section className="section section--list">
        <div className="container">
          <div className="filter-bar">
            <div className="filter-bar__title">
              <SlidersHorizontal size={19} /> Filter opportunities
            </div>
            <select
              aria-label="Category"
              value={filters.category}
              onChange={(event) => updateFilter('category', event.target.value)}
            >
              {categories.map((category) => (
                <option key={category || 'all'} value={category}>
                  {category ? category.replace('_', ' ') : 'All categories'}
                </option>
              ))}
            </select>
            <select
              aria-label="Opportunity type"
              value={filters.opportunity_type}
              onChange={(event) => updateFilter('opportunity_type', event.target.value)}
            >
              {types.map((type) => (
                <option key={type || 'all'} value={type}>
                  {type ? type.replace('_', ' ') : 'All types'}
                </option>
              ))}
            </select>
            <input
              aria-label="County"
              placeholder="County"
              value={filters.county}
              onChange={(event) => updateFilter('county', event.target.value)}
            />
            <select
              aria-label="Location"
              value={filters.remote}
              onChange={(event) => updateFilter('remote', event.target.value)}
            >
              <option value="">All locations</option>
              <option value="true">Remote</option>
              <option value="false">On-site</option>
            </select>
          </div>
          {loading && <Loading label="Loading opportunities..." />}
          {error && <ErrorState message={error} onRetry={loadOpportunities} />}
          {!loading && !error && (
            <>
              <div className="results-heading">
                <strong>{filtered.length} opportunities</strong>
                <span>Approved opportunities from the Mwangaza community</span>
              </div>
              {filtered.length ? (
                <div className="card-grid card-grid--3">
                  {filtered.map((opportunity) => (
                    <OpportunityCard key={opportunity.id} opportunity={opportunity} />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <h3>No opportunities match your filters</h3>
                  <p>Try broadening your search or clearing one of the filters.</p>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
