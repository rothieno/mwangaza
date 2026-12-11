import { ArrowRight, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import useAuth from '../context/useAuth'
import { getApiErrors } from '../services/api'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { authenticate } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setErrors({})
    setSubmitting(true)
    try {
      await authenticate(form)
      navigate(location.state?.from || '/dashboard', { replace: true })
    } catch (error) {
      setErrors(getApiErrors(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-page__intro">
        <Logo inverse />
        <div>
          <span className="eyebrow">Welcome back</span>
          <h1>Your next opportunity is waiting.</h1>
          <p>Sign in to manage applications, saved opportunities and your profile.</p>
        </div>
      </div>
      <div className="auth-page__form-wrap">
        <form className="auth-card" onSubmit={submit}>
          <h2>Sign in to Mwangaza</h2>
          <p>Use your Mwangaza account credentials.</p>
          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              placeholder="Enter your password"
            />
          </label>
          <div className="demo-note">
            <LockKeyhole size={18} />
            Demo mode uses the configured development user after valid login.
          </div>
          {(errors.detail || errors.non_field_errors) && (
            <p className="form-error">{errors.detail || errors.non_field_errors}</p>
          )}
          <button className="button button--primary button--full" type="submit" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'} <ArrowRight size={17} />
          </button>
          <p className="auth-card__switch">
            New to Mwangaza? <Link to="/register">Create an account</Link>
          </p>
        </form>
      </div>
    </section>
  )
}
