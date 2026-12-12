import { useEffect, useState } from 'react'
import Loading from '../components/Loading'
import ErrorState from '../components/ErrorState'
import useAuth from '../context/useAuth'
import {
  getAuthorizedOrganizations,
  getOrganization,
  getPublisherProfile,
  registerOrganization,
  updateOrganization,
  updatePublisherProfile,
} from '../services/organizationService'

export default function PublisherOnboarding() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [organization, setOrganization] = useState(null)
  const [individual, setIndividual] = useState(null)
  const [organizationForm, setOrganizationForm] = useState({
    name: '',
    registration_number: '',
    organization_type: 'ngo',
    description: '',
    physical_address: '',
    county: '',
    email: '',
    phone: '',
    website: '',
  })
  const [organizationFiles, setOrganizationFiles] = useState({
    logo: null,
    verification_document: null,
  })
  const [individualForm, setIndividualForm] = useState({
    full_name: '',
    phone: '',
    county: '',
    professional_title: '',
    professional_background: '',
    occupation: '',
    publishing_reason: '',
    biography: '',
  })
  const [individualDocument, setIndividualDocument] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      if (user?.role === 'organization') {
        const response = await getAuthorizedOrganizations()
        const organizations = response.data.results || response.data
        if (organizations.length) {
          const detail = await getOrganization(organizations[0].id)
          setOrganization(detail.data)
          setOrganizationForm({
            name: detail.data.name || '',
            registration_number: detail.data.registration_number || '',
            organization_type: detail.data.organization_type || 'ngo',
            description: detail.data.description || '',
            physical_address: detail.data.physical_address || '',
            county: detail.data.county || '',
            email: detail.data.email || '',
            phone: detail.data.phone || '',
            website: detail.data.website || '',
          })
        }
      } else if (user?.role === 'individual') {
        const response = await getPublisherProfile()
        setIndividual(response.data)
        setIndividualForm({
          full_name: response.data.full_name || '',
          phone: response.data.phone || '',
          county: response.data.county || '',
          professional_title: response.data.professional_title || '',
          professional_background: response.data.professional_background || '',
          occupation: response.data.occupation || '',
          publishing_reason: response.data.publishing_reason || '',
          biography: response.data.biography || '',
        })
      }
    } catch (requestError) {
      setError(requestError.userMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [user?.role])

  const submitOrganization = async (event) => {
    event.preventDefault()
    setMessage('')
    try {
      const payload = new FormData()
      Object.entries(organizationForm).forEach(([key, value]) => payload.append(key, value))
      if (organizationFiles.logo) payload.append('logo', organizationFiles.logo)
      if (organizationFiles.verification_document) payload.append('verification_document', organizationFiles.verification_document)
      if (organization) {
        await updateOrganization(organization.id, payload)
      } else {
        await registerOrganization(payload)
      }
      setMessage('Verification application submitted.')
      await load()
    } catch (requestError) {
      setMessage(requestError.response?.data?.detail || requestError.userMessage)
    }
  }

  const submitIndividual = async (event) => {
    event.preventDefault()
    setMessage('')
    try {
      const payload = new FormData()
      Object.entries(individualForm).forEach(([key, value]) => payload.append(key, value))
      if (individualDocument) payload.append('verification_document', individualDocument)
      await updatePublisherProfile(payload)
      setMessage('Verification application submitted.')
      await load()
    } catch (requestError) {
      setMessage(requestError.response?.data?.detail || requestError.userMessage)
    }
  }

  if (loading) return <div className="dashboard-page"><Loading label="Loading publisher onboarding..." /></div>
  if (error) return <div className="dashboard-page"><ErrorState message={error} onRetry={load} /></div>

  if (user?.role === 'individual') {
    return (
      <div className="dashboard-page">
        <div className="dashboard-heading"><div><span className="eyebrow eyebrow--green">Publisher verification</span><h1>Individual publisher onboarding</h1></div></div>
        {individual && <p className={`status status--${individual.verification_status}`}>Status: {individual.verification_status.replace('_', ' ')}</p>}
        {individual?.verification_feedback && <p className="form-error">Administrator feedback: {individual.verification_feedback}</p>}
        <form className="dashboard-form" onSubmit={submitIndividual}>
          <label>Full name<input required value={individualForm.full_name} onChange={(event) => setIndividualForm({ ...individualForm, full_name: event.target.value })} /></label>
          <label>Phone<input required value={individualForm.phone} onChange={(event) => setIndividualForm({ ...individualForm, phone: event.target.value })} /></label>
          <label>County<input required value={individualForm.county} onChange={(event) => setIndividualForm({ ...individualForm, county: event.target.value })} /></label>
          <label>Professional title<input value={individualForm.professional_title} onChange={(event) => setIndividualForm({ ...individualForm, professional_title: event.target.value })} /></label>
          <label className="form-span">Professional background<textarea rows="4" value={individualForm.professional_background} onChange={(event) => setIndividualForm({ ...individualForm, professional_background: event.target.value })} /></label>
          <label className="form-span">Occupation or expertise<input value={individualForm.occupation} onChange={(event) => setIndividualForm({ ...individualForm, occupation: event.target.value })} /></label>
          <label className="form-span">Reason for publishing<textarea rows="4" value={individualForm.publishing_reason} onChange={(event) => setIndividualForm({ ...individualForm, publishing_reason: event.target.value })} /></label>
          <label className="form-span">Supporting document<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setIndividualDocument(event.target.files?.[0] || null)} /></label>
          <div className="form-span"><button className="button button--primary" type="submit">Submit verification application</button>{message && <p className="form-feedback">{message}</p>}</div>
        </form>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading"><div><span className="eyebrow eyebrow--green">Publisher verification</span><h1>Organization onboarding</h1></div></div>
      {organization && <p className={`status status--${organization.verification_status}`}>Status: {organization.verification_status.replace('_', ' ')}</p>}
      {organization?.verification_feedback && <p className="form-error">Administrator feedback: {organization.verification_feedback}</p>}
      <form className="dashboard-form" onSubmit={submitOrganization}>
        <label>Organization name<input required value={organizationForm.name} onChange={(event) => setOrganizationForm({ ...organizationForm, name: event.target.value })} /></label>
        <label>Registration number<input required value={organizationForm.registration_number} onChange={(event) => setOrganizationForm({ ...organizationForm, registration_number: event.target.value })} /></label>
        <label>Organization type<select value={organizationForm.organization_type} onChange={(event) => setOrganizationForm({ ...organizationForm, organization_type: event.target.value })}><option value="company">Company</option><option value="ngo">NGO</option><option value="government">Government</option><option value="educational">Educational</option><option value="community">Community</option><option value="other">Other</option></select></label>
        <label>County<input required value={organizationForm.county} onChange={(event) => setOrganizationForm({ ...organizationForm, county: event.target.value })} /></label>
        <label>Official email<input required type="email" value={organizationForm.email} onChange={(event) => setOrganizationForm({ ...organizationForm, email: event.target.value })} /></label>
        <label>Phone<input required value={organizationForm.phone} onChange={(event) => setOrganizationForm({ ...organizationForm, phone: event.target.value })} /></label>
        <label className="form-span">Physical address<textarea rows="3" value={organizationForm.physical_address} onChange={(event) => setOrganizationForm({ ...organizationForm, physical_address: event.target.value })} /></label>
        <label className="form-span">Description<textarea rows="4" value={organizationForm.description} onChange={(event) => setOrganizationForm({ ...organizationForm, description: event.target.value })} /></label>
        <label className="form-span">Website<input type="url" value={organizationForm.website} onChange={(event) => setOrganizationForm({ ...organizationForm, website: event.target.value })} /></label>
        <label>Organization logo<input type="file" accept=".jpg,.jpeg,.png" onChange={(event) => setOrganizationFiles((current) => ({ ...current, logo: event.target.files?.[0] || null }))} /></label>
        <label>Verification document<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setOrganizationFiles((current) => ({ ...current, verification_document: event.target.files?.[0] || null }))} /></label>
        <div className="form-span"><button className="button button--primary" type="submit">Submit verification application</button>{message && <p className="form-feedback">{message}</p>}</div>
      </form>
    </div>
  )
}
