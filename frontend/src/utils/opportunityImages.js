const imageUrl = (photoId) =>
  `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=1000`

// Each opportunity category has a small image collection. The opportunity ID
// selects the image, so separate listings in the same category do not all look alike.
const categoryImages = {
  employment: ['5999869', '6281833'].map(imageUrl),
  internship: ['3865843', '5965559'].map(imageUrl),
  attachment: ['3865845', '6238003'].map(imageUrl),
  scholarship: ['9829305', '5965690'].map(imageUrl),
  training: ['5905560', '6281831'].map(imageUrl),
  entrepreneurship: ['9430881', '5999849'].map(imageUrl),
  mentorship: ['3865834', '5965532'].map(imageUrl),
  volunteering: ['6147045', '6238003'].map(imageUrl),
  digital_skills: ['5749145', '5965690'].map(imageUrl),
  vocational_training: ['5905560', '6238003'].map(imageUrl),
  professional_development: ['6000120', '5965559'].map(imageUrl),
  business_support: ['5999849', '9430881'].map(imageUrl),
  career_development: ['6000120', '6281833'].map(imageUrl),
  student_support: ['5537492', '9829305'].map(imageUrl),
}

const fallbackImages = ['5999869', '6281833', '3865843', '5965559'].map(imageUrl)
export const defaultOpportunityImage = fallbackImages[0]

export function getOpportunityImage(opportunity = {}) {
  const category = String(opportunity.category || '').toLowerCase().trim()
  const images = categoryImages[category] || fallbackImages
  const identity = Number(opportunity.id)
  const index = Number.isFinite(identity) && identity > 0
    ? (identity - 1) % images.length
    : Array.from(String(opportunity.title || '')).reduce((sum, character) => sum + character.charCodeAt(0), 0) % images.length

  return images[index]
}

export function getOpportunityTitle(opportunity) {
  return (opportunity.title || '').replace(/^\\[DEMO\\]\\s*/i, '')
}

export function getOpportunityPublisher(opportunity) {
  const publisher = opportunity.organization_name || opportunity.publisher_name || 'Mwangaza publisher'
  return publisher.replace(/Mwangaza Demo Listings/gi, 'Mwangaza Community Partner')
}
