import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from '../components/Logo'

export default function NotFound() {
  return (
    <section className="not-found">
      <Logo />
      <span>404</span>
      <h1>This path doesn’t lead to an opportunity.</h1>
      <p>The page may have moved or no longer exists.</p>
      <Link className="button button--primary" to="/">
        <ArrowLeft size={17} /> Back to home
      </Link>
    </section>
  )
}
