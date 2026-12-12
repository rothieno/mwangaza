import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Logo from '../components/Logo'
import { getApiErrors } from '../services/api'
import { register } from '../services/accountService'
import useAuth from '../context/useAuth'

const initialForm = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  confirm_password: '',
  role: 'youth',
}

export default function Register() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { authenticate } = useAuth()
  const [form, setForm] = useState(() => ({
    ...initialForm,
    role: ['youth', 'organization', 'individual'].includes(searchParams.get('role'))
      ? searchParams.get('role')
      : 'youth',
  }))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setErrors({})

    if (form.password !== form.confirm_password) {
      setErrors({ confirm_password: 'Passwords do not match.' })
      return
    }

    setSubmitting(true)
    try {
      await register({
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        password: form.password,
        role: form.role,
      })
      await authenticate({ email: form.email, password: form.password })
      navigate('/dashboard')
    } catch (error) {
      setErrors(getApiErrors(error))
    } finally {
      setSubmitting(false)
    }
  }

  const field = (name) => ({
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  })

  return (
    <section className="auth-page">
      <div className="auth-page__intro">
        <Logo inverse />
        <div>
          <span className="eyebrow">Join Mwangaza</span>
          <h1>Build a future full of possibility.</h1>
          <p>Create an account to apply, save opportunities and track your progress. Publishers can register as individuals or organizations.</p>
        </div>
      </div>
      <div className="auth-page__form-wrap">
        <form className="auth-card" onSubmit={submit}>
          <h2>Create your account</h2>
          <div className="form-grid">
            <label>
              First name
              <input required {...field('first_name')} />
              {errors.first_name && <small>{errors.first_name}</small>}
            </label>
            <label>
              Last name
              <input required {...field('last_name')} />
              {errors.last_name && <small>{errors.last_name}</small>}
            </label>
          </div>
          <label>
            Email address
            <input type="email" required {...field('email')} />
            {errors.email && <small>{errors.email}</small>}
          </label>
          <label>
            Account type
            <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
              <option value="youth">Youth</option>
              <option value="organization">Organization publisher</option>
              <option value="individual">Individual publisher</option>
            </select>
          </label>
          <label>
            Password
            <input type="password" minLength={8} required {...field('password')} />
            {errors.password && <small>{errors.password}</small>}
          </label>
          <label>
            Confirm password
            <input type="password" required {...field('confirm_password')} />
            {errors.confirm_password && <small>{errors.confirm_password}</small>}
          </label>
          {errors.detail && <p className="form-error">{errors.detail}</p>}
          <button className="button button--primary button--full" type="submit" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'} <ArrowRight size={17} />
          </button>
          <p className="auth-card__switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </div>
    </section>
  )
}
