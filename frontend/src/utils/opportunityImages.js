const imageUrl = (photoId) =>
  `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=1000`

// Curated Pexels images: each category has its own photograph, featuring
// Black students and young professionals in work, learning and enterprise settings.
const categoryImages = {
  employment: imageUrl('5999869'),
  internship: imageUrl('3865843'),
  attachment: imageUrl('3865845'),
  scholarship: imageUrl('9829305'),
  training: imageUrl('5905560'),
  entrepreneurship: imageUrl('9430881'),
  mentorship: imageUrl('3865834'),
  volunteering: imageUrl('6147045'),
  digital_skills: imageUrl('5749145'),
  vocational_training: imageUrl('5905560'),
  professional_development: imageUrl('6000120'),
  business_support: imageUrl('5999849'),
  career_development: imageUrl('6000120'),
  student_support: imageUrl('5537492'),
}

export const defaultOpportunityImage = imageUrl('5999869')

// Opportunity images are curated by category rather than relying on unrelated
// publisher uploads or repeating a generic fallback across every listing.
export function getOpportunityImage(opportunity = {}) {
  const category = String(opportunity.category || '').toLowerCase().trim()
  return categoryImages[category] || defaultOpportunityImage
}

export function getOpportunityTitle(opportunity) {
  return (opportunity.title || '').replace(/^\\[DEMO\\]\\s*/i, '')
}

export function getOpportunityPublisher(opportunity) {
  const publisher = opportunity.organization_name || opportunity.publisher_name || 'Mwangaza publisher'
  return publisher.replace(/Mwangaza Demo Listings/gi, 'Mwangaza Community Partner')
}
