import { SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import OpportunityCard from '../components/OpportunityCard'
import SearchBar from '../components/SearchBar'
import { getOpportunities } from '../services/opportunityService'

const categories = ['', 'employment', 'internship', 'attachment', 'scholarship', 'training', 'entrepreneurship', 'mentorship', 'volunteering']
const types = ['', 'full_time', 'part_time', 'remote', 'hybrid', 'physical', 'other']

export default function Opportunities() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ count: 0, next: null, previous: null })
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
        type: filters.opportunity_type || undefined,
        page,
      })
      setOpportunities(response.data.results || response.data)
      setPagination({
        count: response.data.count ?? (response.data.results || response.data).length,
        next: response.data.next,
        previous: response.data.previous,
      })
    } catch (requestError) {
      setError(requestError.userMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadOpportunities()
  }, [filters.search, filters.category, filters.county, filters.remote, filters.opportunity_type, page])

  const filtered = opportunities

  const updateFilter = (name, value) => {
    setPage(1)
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
                <strong>{pagination.count} opportunities</strong>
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
              {(pagination.previous || pagination.next) && (
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="button button--outline"
                    disabled={!pagination.previous}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="button button--outline"
                    disabled={!pagination.next}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
