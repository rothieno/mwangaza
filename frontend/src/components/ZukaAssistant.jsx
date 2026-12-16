import { useMemo, useState } from 'react'
import { Bot, ChevronDown, Compass, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import useAuth from '../context/useAuth'

const guides = [
  { id: 'opportunities', label: 'Find opportunities', keywords: ['opportunity', 'opportunities', 'jobs', 'internship', 'work', 'apply'], answer: 'Explore current opportunities, open a listing to read its requirements, then use the application button to apply. You can also save opportunities to revisit them.', links: [{ label: 'Explore opportunities', to: '/opportunities' }] },
  { id: 'application', label: 'Track my application', keywords: ['application', 'status', 'pending', 'rejected', 'accepted', 'decision'], answer: 'Your dashboard is the place to follow your applications and notifications. An application may be awaiting eligibility review, awaiting the publisher’s decision, accepted or rejected. If an administrator finds that a published requirement is not met, the application is rejected and an explanation is sent to you.', links: [{ label: 'Open my dashboard', to: '/dashboard' }, { label: 'View notifications', to: '/dashboard/notifications' }] },
  { id: 'documents', label: 'Upload documents', keywords: ['document', 'documents', 'cv', 'resume', 'certificate', 'upload'], answer: 'Keep your CV and relevant supporting documents up to date in your youth workspace. Check the specific opportunity requirements before applying so you submit the right documents.', links: [{ label: 'Open my dashboard', to: '/dashboard' }] },
  { id: 'skills', label: 'Build my skills', keywords: ['skill', 'skills', 'training', 'learn', 'course', 'development'], answer: 'Visit Skills Development to explore learning pathways and build skills that can strengthen your applications.', links: [{ label: 'Skills development', to: '/skills' }] },
  { id: 'publisher', label: 'Publish an opportunity', keywords: ['publisher', 'publish', 'post', 'organization', 'employer'], answer: 'Publishers can use the publisher workspace to manage opportunities and applications. Publisher access is subject to Mwangaza verification and approval.', links: [{ label: 'Publisher information', to: '/dashboard/publisher' }, { label: 'Publisher workspace', to: '/dashboard/organization' }] },
  { id: 'payments', label: 'Payments and contributions', keywords: ['payment', 'payments', 'mpesa', 'm-pesa', 'contribution', 'donate'], answer: 'Payment information and available payment actions are shown in the Payments area for eligible publisher accounts. Always check the amount and recipient before confirming a payment.', links: [{ label: 'Payments', to: '/payments' }] },
  { id: 'account', label: 'Account and sign in', keywords: ['account', 'register', 'sign in', 'login', 'password', 'profile'], answer: 'You can create an account or sign in using the links in the main navigation. Once signed in, your dashboard provides the workspace available to your account role.', links: [{ label: 'Sign in', to: '/login' }, { label: 'Create an account', to: '/register' }] },
]

function answerFor(message) {
  const normalized = message.toLowerCase()
  const match = guides
    .map((guide) => ({ guide, score: guide.keywords.reduce((score, keyword) => score + (normalized.includes(keyword) ? keyword.length : 0), 0) }))
    .sort((a, b) => b.score - a.score)[0]
  if (match?.score) return match.guide
  return {
    answer: 'I can help you find opportunities, understand application updates, prepare documents, explore skills development, and navigate publisher or payment features. Try one of the suggested topics below. For account-specific decisions, check your dashboard notifications or contact the Mwangaza support team.',
    links: [{ label: 'Explore opportunities', to: '/opportunities' }, { label: 'About Mwangaza', to: '/about' }],
  }
}

export default function ZukaAssistant() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const role = useMemo(() => user?.is_staff ? 'administrator' : ['organization', 'individual'].includes(user?.role) ? 'publisher' : user ? 'young person' : 'visitor', [user])

  const ask = (question) => {
    const result = answerFor(question)
    setMessages((current) => [...current, { from: 'you', text: question }, { from: 'zuka', text: result.answer, links: result.links || [] }])
    setMessage('')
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
          </div>
          <form className="zuka-panel__composer" onSubmit={(event) => { event.preventDefault(); if (message.trim()) ask(message.trim()) }}>
            <input aria-label="Ask Zuka a question" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask me how to get started..." />
            <button type="submit" disabled={!message.trim()} aria-label="Send message"><Send size={18} /></button>
          </form>
          <p className="zuka-disclaimer">Zuka’s starter guide uses prepared answers. AI-powered conversations can be connected next.</p>
        </section>
      )}
    </>
  )
}
