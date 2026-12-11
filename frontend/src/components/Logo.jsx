import { Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Logo({ inverse = false }) {
  return (
    <Link className={`logo ${inverse ? 'logo--inverse' : ''}`} to="/">
      <span className="logo__mark">
        <Sparkles size={19} strokeWidth={2.2} />
      </span>
      <span>Mwangaza</span>
    </Link>
  )
}
