import {
  ArrowRight,
  BriefcaseBusiness,
  GraduationCap,
  Handshake,
  HeartHandshake,
  Landmark,
  Lightbulb,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ErrorState from '../components/ErrorState'
import Loading from '../components/Loading'
import OpportunityCard from '../components/OpportunityCard'
import SearchBar from '../components/SearchBar'
import { getOpportunities } from '../services/opportunityService'

const categories = [
  { icon: BriefcaseBusiness, name: 'Employment', value: 'employment' },
  { icon: GraduationCap, name: 'Scholarships', value: 'scholarship' },
  { icon: Lightbulb, name: 'Skills & training', value: 'training' },
  { icon: Handshake, name: 'Mentorship', value: 'mentorship' },
  { icon: Landmark, name: 'Entrepreneurship', value: 'entrepreneurship' },
  { icon: Users, name: 'Volunteering', value: 'volunteering' },
]

export default function Home() {
  const navigate = useNavigate()
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOpportunities = async () => {
    try {
      const response = await getOpportunities()
      setOpportunities(response.data.results || response.data.slice(0, 3))
    } catch (requestError) {
      setError(requestError.userMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadOpportunities()
  }, [])

  const search = (value) => {
    navigate(`/opportunities${value ? `?search=${encodeURIComponent(value)}` : ''}`)
  }

  return (
    <>
      <section className="hero-section">
        <div className="container hero-section__grid">
          <div className="hero-section__content">
            <span className="eyebrow">For every young Kenyan dreamer</span>
            <h1>Your future begins with an <em>opportunity.</em></h1>
            <p>
              Discover opportunities, build your skills and unlock your potential.
              Mwangaza connects young people across Kenya to pathways that can transform their futures.
            </p>
            <SearchBar onSearch={search} />
            <div className="hero-section__actions">
              <Link className="button button--gold" to="/opportunities">
                Explore opportunities <ArrowRight size={18} />
              </Link>
              <Link className="button button--ghost" to="/register">Join Mwangaza</Link>
            </div>
          </div>
          <div className="hero-visual" aria-label="Young people collaborating">
            <div className="hero-visual__image">
              <div className="hero-visual__people">
                <span>Talent</span>
                <span>Skills</span>
                <span>Growth</span>
              </div>
            </div>
            <div className="hero-visual__card hero-visual__card--top">
              <strong>47K+</strong>
              <span>Opportunities explored</span>
            </div>
            <div className="hero-visual__card hero-visual__card--bottom">
              <HeartHandshake />
              <span>Built for community impact</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading section-heading--row">
            <div>
              <span className="eyebrow eyebrow--green">Featured pathways</span>
              <h2>Opportunities worth pursuing</h2>
            </div>
            <Link className="text-link" to="/opportunities">View all opportunities <ArrowRight size={16} /></Link>
          </div>
          {loading && <Loading label="Finding opportunities..." />}
          {error && <ErrorState message={error} onRetry={loadOpportunities} />}
          {!loading && !error && (
            <div className="card-grid card-grid--3">
              {opportunities.length ? opportunities.slice(0, 3).map((opportunity) => (
                <OpportunityCard key={opportunity.id} opportunity={opportunity} />
              )) : (
                <div className="empty-state">No approved opportunities are available yet.</div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="section section--ivory">
        <div className="container">
          <div className="section-heading section-heading--center">
            <span className="eyebrow eyebrow--green">Explore your direction</span>
            <h2>Find an opportunity that fits your ambition</h2>
            <p>From first jobs to scholarships and mentorship, take the next step with confidence.</p>
          </div>
          <div className="category-grid">
            {categories.map(({ icon: Icon, name, value }) => (
              <Link key={value} to={`/opportunities?category=${value}`}>
                <Icon size={28} />
                <strong>{name}</strong>
                <span>Explore opportunities <ArrowRight size={15} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="skills" className="section">
        <div className="container split-feature">
          <div className="split-feature__visual">
            <div className="split-feature__quote">
              <GraduationCap size={34} />
              <blockquote>
                “Skills open doors. Community helps you walk through them.”
              </blockquote>
            </div>
          </div>
          <div>
            <span className="eyebrow eyebrow--green">Skills for tomorrow</span>
            <h2>Grow beyond the opportunity</h2>
            <p>
              Mwangaza brings opportunity discovery and skills development together, helping young people
              prepare for meaningful work and long-term growth.
            </p>
            <ul className="check-list">
              <li>Practical skills and career guidance</li>
              <li>Mentorship from experienced professionals</li>
              <li>Pathways for entrepreneurship and community leadership</li>
            </ul>
            <Link className="button button--primary" to="/opportunities?category=training">
              Explore skills programmes <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--green">
        <div className="container">
          <div className="section-heading section-heading--center section-heading--light">
            <span className="eyebrow">How Mwangaza works</span>
            <h2>A clearer path from discovery to growth</h2>
          </div>
          <div className="steps-grid">
            {[
              ['01', 'Discover', 'Browse trusted opportunities across Kenya.'],
              ['02', 'Apply', 'Save pathways and submit applications with ease.'],
              ['03', 'Grow', 'Build skills, gain experience and give back.'],
            ].map(([number, title, text]) => (
              <div key={number}>
                <span>{number}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container community-banner">
          <div>
            <span className="eyebrow eyebrow--green">The Mwangaza cycle</span>
            <h2>Benefit today. Empower someone tomorrow.</h2>
            <p>
              Our vision is a growing cycle of opportunity where every success strengthens the next
              generation of Kenyan talent.
            </p>
          </div>
          <Link className="button button--primary" to="/about">
            Read our story <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <section className="section section--ivory">
        <div className="container testimonial-grid">
          <div className="section-heading">
            <span className="eyebrow eyebrow--green">Community voices</span>
            <h2>Designed around real ambition</h2>
          </div>
          <blockquote>
            “Mwangaza makes opportunity discovery feel possible, personal and connected to a bigger future.”
            <footer>— Young person, Nairobi</footer>
          </blockquote>
          <blockquote>
            “A trusted platform can help organizations reach talent they might otherwise never meet.”
            <footer>— Community partner, Kisumu</footer>
          </blockquote>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-section__inner">
          <div>
            <span className="eyebrow">Your next chapter starts here</span>
            <h2>Ready to discover what’s possible?</h2>
          </div>
          <div>
            <Link className="button button--gold" to="/register">Join Mwangaza</Link>
            <Link className="button button--ghost" to="/opportunities">Explore opportunities</Link>
          </div>
        </div>
      </section>
    </>
  )
}
