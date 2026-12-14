const categoryImages = {
  employment: 'https://images.pexels.com/photos/5273651/pexels-photo-5273651.jpeg?auto=compress&cs=tinysrgb&w=1000',
  internship: 'https://images.pexels.com/photos/4560164/pexels-photo-4560164.jpeg?auto=compress&cs=tinysrgb&w=1000',
  attachment: 'https://images.pexels.com/photos/4069288/pexels-photo-4069288.jpeg?auto=compress&cs=tinysrgb&w=1000',
  scholarship: 'https://images.pexels.com/photos/4069289/pexels-photo-4069289.jpeg?auto=compress&cs=tinysrgb&w=1000',
  training: 'https://images.pexels.com/photos/5940708/pexels-photo-5940708.jpeg?auto=compress&cs=tinysrgb&w=1000',
  entrepreneurship: 'https://images.pexels.com/photos/5965553/pexels-photo-5965553.jpeg?auto=compress&cs=tinysrgb&w=1000',
  mentorship: 'https://images.pexels.com/photos/5965557/pexels-photo-5965557.jpeg?auto=compress&cs=tinysrgb&w=1000',
  volunteering: 'https://images.pexels.com/photos/4560163/pexels-photo-4560163.jpeg?auto=compress&cs=tinysrgb&w=1000',
}

export const defaultOpportunityImage =
  'https://images.pexels.com/photos/5273651/pexels-photo-5273651.jpeg?auto=compress&cs=tinysrgb&w=1000'

// Opportunity images are curated by category until publisher-uploaded images can be reviewed.
export function getOpportunityImage(opportunity) {
  return categoryImages[opportunity.category] || defaultOpportunityImage
}

export function getOpportunityTitle(opportunity) {
  return (opportunity.title || '').replace(/^\[DEMO\]\s*/i, '')
}

export function getOpportunityPublisher(opportunity) {
  const publisher = opportunity.organization_name || opportunity.publisher_name || 'Mwangaza publisher'
  return publisher.replace(/Mwangaza Demo Listings/gi, 'Mwangaza Community Partner')
}
