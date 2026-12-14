import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import Logo from './Logo'
import useAuth from '../context/useAuth'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { isAuthenticated, logout } = useAuth()

  const close = () => setOpen(false)

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Logo />
        <button
          className="navbar__toggle"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={`navbar__links ${open ? 'is-open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" onClick={close}>Home</NavLink>
          <NavLink to="/opportunities" onClick={close}>Explore opportunities</NavLink>
          <NavLink to="/skills" onClick={close}>Skills development</NavLink>
          <NavLink to="/about" onClick={close}>About us</NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" onClick={close}>Dashboard</NavLink>
              <button
                className="button button--primary"
                type="button"
                onClick={() => {
                  logout()
                  close()
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Sign in</NavLink>
              <NavLink className="button button--primary" to="/register" onClick={close}>
                Join Mwangaza
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
