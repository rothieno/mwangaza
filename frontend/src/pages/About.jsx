import { ArrowRight, HeartHandshake, Lightbulb, Target, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function About() {
  return (
    <>
      <section className="page-hero page-hero--about">
        <div className="container page-hero__content">
          <span className="eyebrow">About Mwangaza</span>
          <h1>Opportunity should be accessible to every young person.</h1>
          <p>
            We connect ambition with pathways for work, learning, mentorship and community impact.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container prose-grid">
          <div>
            <span className="eyebrow eyebrow--green">The challenge</span>
            <h2>Talent exists. Access does not always.</h2>
          </div>
          <div>
            <p>
              Many young people in Kenya face unemployment, limited access to information and fragmented
              pathways to skills development. Opportunities can be difficult to find, compare and trust.
            </p>
            <p>
              Mwangaza responds with a focused discovery platform that makes opportunity information easier
              to access and helps organizations connect with emerging talent.
            </p>
          </div>
        </div>
      </section>
      <section className="section section--ivory">
        <div className="container value-grid">
          {[
            [Target, 'Our mission', 'Make meaningful opportunities visible, understandable and accessible.'],
            [Lightbulb, 'Skills first', 'Support practical growth alongside work and education pathways.'],
            [Users, 'Community powered', 'Connect youth, organizations and mentors across Kenya.'],
            [HeartHandshake, 'Give back', 'Build a cycle where today’s beneficiaries empower tomorrow’s talent.'],
          ].map(([Icon, title, text]) => (
            <article key={title}>
              <Icon size={28} />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="container story-panel">
          <div>
            <span className="eyebrow eyebrow--green">Our long-term vision</span>
            <h2>A cycle of empowerment</h2>
            <p>
              Mwangaza imagines a future where young people who gain skills and opportunities return to
              mentor, employ and uplift others. The platform is designed to support that growing network.
            </p>
            <Link className="button button--primary" to="/opportunities">
              Explore opportunities <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
