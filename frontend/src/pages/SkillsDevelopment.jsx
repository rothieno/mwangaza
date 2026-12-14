import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Code2,
  GraduationCap,
  Handshake,
  Lightbulb,
  Monitor,
  Users,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const pathways = [
  {
    icon: Code2,
    title: 'Digital and technology skills',
    description: 'Build confidence with computers, digital tools, data, coding and online work.',
    topics: ['Digital literacy', 'Web and software basics', 'Data and online work'],
    category: 'training',
  },
  {
    icon: BriefcaseBusiness,
    title: 'Professional readiness',
    description: 'Prepare for the workplace and present your strengths clearly to employers.',
    topics: ['CV and applications', 'Interview preparation', 'Communication and teamwork'],
    category: 'employment',
  },
  {
    icon: Lightbulb,
    title: 'Entrepreneurship and enterprise',
    description: 'Turn an idea into a practical plan and learn how to grow a sustainable venture.',
    topics: ['Business planning', 'Financial basics', 'Marketing and customer care'],
    category: 'entrepreneurship',
  },
  {
    icon: Wrench,
    title: 'Technical and vocational skills',
    description: 'Explore practical, hands-on learning that can lead to self-employment or skilled work.',
    topics: ['Technical trades', 'Practical workshops', 'Work-based learning'],
    category: 'training',
  },
]

const steps = [
  ['01', 'Choose a direction', 'Think about the kind of work, business or contribution you want to pursue.'],
  ['02', 'Find a learning pathway', 'Explore training, mentorship, attachments and other opportunities listed on Mwangaza.'],
  ['03', 'Practise and build evidence', 'Apply what you learn through projects, volunteering or workplace experience.'],
  ['04', 'Take your next step', 'Use your growing skills to apply for opportunities or develop your own idea.'],
]

export default function SkillsDevelopment() {
  return (
    <main className="skills-page">
      <section className="skills-hero">
        <div className="container skills-hero__grid">
          <div className="skills-hero__content">
            <span className="eyebrow">Learn with purpose</span>
            <h1>Build skills. Create possibilities.</h1>
            <p>
              Opportunities help you take the next step. Skills help you make the most of it.
              Explore practical learning directions and find programmes, mentors and experience
              that can help you move forward.
            </p>
            <div className="skills-hero__actions">
              <Link className="button button--gold" to="/opportunities?category=training">
                Find training opportunities <ArrowRight size={17} />
              </Link>
              <a className="button button--ghost" href="#learning-pathways">Explore learning paths</a>
            </div>
          </div>
          <div className="skills-hero__image">
            <img
              src="https://images.pexels.com/photos/5940715/pexels-photo-5940715.jpeg?auto=compress&cs=tinysrgb&w=1400"
              alt="Young adults learning and collaborating around a laptop"
              loading="lazy"
            />
            <div className="skills-hero__image-note">
              <GraduationCap size={22} />
              <span>Learning that leads to action</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="learning-pathways">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow eyebrow--green">Explore your options</span>
            <h2>Four directions to grow your skills</h2>
            <p>Start with an area that matches your interests. You do not need to master everything at once.</p>
          </div>
          <div className="skills-pathway-grid">
            {pathways.map(({ icon: Icon, title, description, topics, category }) => (
              <article className="skills-pathway-card" key={title}>
                <span className="skills-pathway-card__icon"><Icon size={25} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
                <ul>
                  {topics.map((topic) => <li key={topic}><CheckCircle2 size={15} />{topic}</li>)}
                </ul>
                <Link className="text-link" to={`/opportunities?category=${category}`}>
                  Explore related opportunities <ArrowRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ivory">
        <div className="container skills-feature-grid">
          <div className="skills-feature-grid__image">
            <img
              src="https://images.pexels.com/photos/11597971/pexels-photo-11597971.jpeg?auto=compress&cs=tinysrgb&w=1200"
              alt="Young professionals sharing ideas during a team workshop"
              loading="lazy"
            />
          </div>
          <div className="skills-feature-grid__content">
            <span className="eyebrow eyebrow--green">Learning beyond the classroom</span>
            <h2>Skills grow when you put them into practice.</h2>
            <p>
              A course is one way to learn. Mentorship, volunteering, attachments and real projects
              also help you gain confidence, build a portfolio and understand the world of work.
            </p>
            <div className="skills-benefit">
              <Monitor size={20} />
              <div><strong>Practise</strong><span>Apply what you learn to a real task or project.</span></div>
            </div>
            <div className="skills-benefit">
              <Handshake size={20} />
              <div><strong>Learn with others</strong><span>Seek feedback, guidance and professional connections.</span></div>
            </div>
            <div className="skills-benefit">
              <Users size={20} />
              <div><strong>Give back</strong><span>Share your knowledge and help someone else take a step forward.</span></div>
            </div>
            <Link className="button button--primary" to="/opportunities?category=mentorship">
              Explore mentorship <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading section-heading--center">
            <span className="eyebrow eyebrow--green">A practical way forward</span>
            <h2>Turn learning into progress</h2>
            <p>Use Mwangaza to connect what you want to learn with opportunities to practise and grow.</p>
          </div>
          <div className="skills-steps">
            {steps.map(([number, title, description]) => (
              <article key={number}>
                <span>{number}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ivory">
        <div className="container">
          <div className="section-heading section-heading--center">
            <span className="eyebrow eyebrow--green">Learning in action</span>
            <h2>Different ways to build confidence</h2>
            <p>Learn with peers, practise in a team and connect your skills to real work.</p>
          </div>
          <div className="skills-photo-grid">
            <figure>
              <img src="https://images.pexels.com/photos/5940828/pexels-photo-5940828.jpeg?auto=compress&cs=tinysrgb&w=900" alt="Young adults collaborating on a learning project around a laptop" loading="lazy" />
              <figcaption>Peer learning and digital confidence</figcaption>
            </figure>
            <figure>
              <img src="https://images.pexels.com/photos/11597971/pexels-photo-11597971.jpeg?auto=compress&cs=tinysrgb&w=900" alt="African tailors developing practical sewing and vocational skills" loading="lazy" />
              <figcaption>Vocational skills and practical training</figcaption>
            </figure>
            <figure>
              <img src="https://images.pexels.com/photos/33569521/pexels-photo-33569521.jpeg?auto=compress&cs=tinysrgb&w=900" alt="A young Kenyan entrepreneur working at a Nairobi market stall" loading="lazy" />
              <figcaption>Entrepreneurship and local enterprise</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="skills-cta">
        <div className="container skills-cta__inner">
          <div>
            <span className="eyebrow">Your next step</span>
            <h2>Ready to put your potential into practice?</h2>
            <p>Explore current training, mentorship and experience opportunities from publishers across Kenya.</p>
          </div>
          <Link className="button button--gold" to="/opportunities">
            Explore opportunities <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </main>
  )
}
