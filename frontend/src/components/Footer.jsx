import { ArrowRight, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from './Logo'

const currentYear = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Logo inverse />
          <p>Illuminating opportunities and empowering futures across Kenya.</p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link to="/opportunities">Opportunities</Link>
          <Link to="/about">About Mwangaza</Link>
          <Link to="/register">Join the community</Link>
        </div>
        <div>
          <h3>For organizations</h3>
          <Link to="/dashboard/organization">Organization dashboard</Link>
          <Link to="/payments">M-Pesa payments</Link>
        </div>
        <div>
          <h3>Stay connected</h3>
          <p>Discover new opportunities and skills programmes.</p>
          <a className="footer__contact" href="mailto:hello@mwangaza.co.ke">
            <Mail size={16} /> hello@mwangaza.co.ke
          </a>
          <Link className="text-link text-link--light" to="/register">
            Join Mwangaza <ArrowRight size={16} />
          </Link>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {currentYear} Mwangaza. Built for Kenyan youth.</span>
        <span>Demo environment · M-Pesa Sandbox</span>
      </div>
    </footer>
  )
}
