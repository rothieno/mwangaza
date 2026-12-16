import { useMemo, useState } from 'react'
import { Bot, ChevronDown, Compass, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import useAuth from '../context/useAuth'
import api from '../services/api'

const guides = [
  { id: 'opportunities', label: 'Find opportunities', keywords: ['opportunity', 'opportunities', 'jobs', 'internship', 'work', 'apply'], answer: 'Explore current opportunities, open a listing to read its requirements, then use the application button to apply. You can also save opportunities to revisit them.', links: [{ label: 'Explore opportunities', to: '/opportunities' }] },
  { id: 'application', label: 'Track my application', keywords: ['application', 'status', 'pending', 'rejected', 'accepted', 'decision'], answer: 'Your dashboard is the place to follow your applications and notifications. An application may be awaiting eligibility review, awaiting the publisher’s decision, accepted or rejected. If an administrator finds that a published requirement is not met, the application is rejected and an explanation is sent to you.', links: [{ label: 'Open my dashboard', to: '/dashboard' }, { label: 'View notifications', to: '/dashboard/notifications' }] },
  { id: 'documents', label: 'Upload documents', keywords: ['document', 'documents', 'cv', 'resume', 'certificate', 'upload'], answer: 'Keep your CV and relevant supporting documents up to date in your youth workspace. Check the specific opportunity requirements before applying so you submit the right documents.', links: [{ label: 'Open my dashboard', to: '/dashboard' }] },
  { id: 'skills', label: 'Build my skills', keywords: ['skill', 'skills', 'training', 'learn', 'course', 'development'], answer: 'Visit Skills Development to explore learning pathways and build skills that can strengthen your applications.', links: [{ label: 'Skills development', to: '/skills' }] },
  { id: 'publisher', label: 'Publish an opportunity', keywords: ['publisher', 'publish', 'post', 'organization', 'employer'], answer: 'Publishers can use the publisher workspace to manage opportunities and applications. Publisher access is subject to Mwangaza verification and approval.', links: [{ label: 'Publisher information', to: '/dashboard/publisher' }, { label: 'Publisher workspace', to: '/dashboard/organization' }] },
  { id: 'payments', label: 'Payments and contributions', keywords: ['payment', 'payments', 'mpesa', 'm-pesa', 'contribution', 'donate'], answer: 'Payment information and available payment actions are shown in the Payments area for eligible publisher accounts. Always check the amount and recipient before confirming a payment.', links: [{ label: 'Payments', to: '/payments' }] },
  { id: 'account', label: 'Account and sign in', keywords: ['account', 'register', 'sign in', 'login', 'password', 'profile'], answer: 'You can create an account or sign in using the links in the main navigation. Once signed in, your dashboard provides the workspace available to your account role.', links: [{ label: 'Sign in', to: '/login' }, { label: 'Create an account', to: '/register' }] },
]

export default function ZukaAssistant() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const role = useMemo(() => user?.is_staff ? 'administrator' : ['organization', 'individual'].includes(user?.role) ? 'publisher' : user ? 'young person' : 'visitor', [user])

  const ask = async (question) => {
    const cleanQuestion = question.trim()
    if (!cleanQuestion || loading) return

    const previousMessages = messages.map((item) => ({
      role: item.from === 'you' ? 'user' : 'assistant',
      content: item.text,
    }))
    setMessages((current) => [...current, { from: 'you', text: cleanQuestion }])
    setMessage('')
    setLoading(true)

    try {
      const response = await api.post('/zuka/chat/', {
        message: cleanQuestion,
        history: previousMessages,
      })
      setMessages((current) => [...current, { from: 'zuka', text: response.data.answer }])
    } catch (error) {
      const explanation = error.response?.data?.error || error.userMessage || 'Zuka is temporarily unavailable. Please try again shortly.'
      setMessages((current) => [...current, { from: 'zuka', text: explanation }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button className={`zuka-launcher ${open ? 'is-open' : ''}`} type="button" aria-label={open ? 'Close Zuka assistant' : 'Chat with Zuka'} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? <X size={22} /> : <><span className="zuka-launcher__spark"><Sparkles size={15} /></span><MessageCircle size={22} /><span className="zuka-launcher__label">Ask Zuka</span></>}
      </button>
      {open && (
        <section className="zuka-panel" aria-label="Zuka assistant">
          <header className="zuka-panel__header">
            <span className="zuka-avatar"><Bot size={23} /></span>
            <div><strong>Zuka</strong><small>Your Mwangaza guide · Here to help</small></div>
            <button type="button" aria-label="Minimise Zuka" onClick={() => setOpen(false)}><ChevronDown size={20} /></button>
          </header>
          <div className="zuka-panel__body" aria-live="polite">
            {!messages.length ? (
              <div className="zuka-welcome">
                <span className="zuka-welcome__icon"><Sparkles size={22} /></span>
                <h3>Habari! I’m Zuka.</h3>
                <p>I can help you navigate Mwangaza, understand how things work and find the right place to get started.</p>
                <small>Helping you as a {role}.</small>
                <div className="zuka-prompts">{guides.slice(0, 4).map((guide) => <button type="button" key={guide.id} onClick={() => ask(guide.label)}>{guide.label}</button>)}</div>
              </div>
            ) : messages.map((item, index) => (
              <div className={`zuka-message zuka-message--${item.from}`} key={index}>
                <p>{item.text}</p>
                {item.links?.length > 0 && <div className="zuka-message__links">{item.links.map((link) => <Link key={link.to} to={link.to} onClick={() => setOpen(false)}>{link.label} <Compass size={13} /></Link>)}</div>}
              </div>
            ))}
            {loading && <div className="zuka-message zuka-message--zuka"><p>Zuka is thinking…</p></div>}
          </div>
          <form className="zuka-panel__composer" onSubmit={(event) => { event.preventDefault(); if (message.trim()) ask(message.trim()) }}>
            <input aria-label="Ask Zuka a question" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask me how to get started..." disabled={loading} />
            <button type="submit" disabled={!message.trim() || loading} aria-label="Send message"><Send size={18} /></button>
          </form>
          <p className="zuka-disclaimer">Zuka is powered by AI. Please don't share passwords or sensitive personal information.</p>
        </section>
      )}
    </>
  )
}
