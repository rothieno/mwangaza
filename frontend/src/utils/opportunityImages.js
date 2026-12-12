const categoryImages = {
  employment: 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=1000',
  internship: 'https://images.pexels.com/photos/3184436/pexels-photo-3184436.jpeg?auto=compress&cs=tinysrgb&w=1000',
  attachment: 'https://images.pexels.com/photos/1181406/pexels-photo-1181406.jpeg?auto=compress&cs=tinysrgb&w=1000',
  scholarship: 'https://images.pexels.com/photos/8199562/pexels-photo-8199562.jpeg?auto=compress&cs=tinysrgb&w=1000',
  training: 'https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?auto=compress&cs=tinysrgb&w=1000',
  entrepreneurship: 'https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=1000',
  mentorship: 'https://images.pexels.com/photos/3184339/pexels-photo-3184339.jpeg?auto=compress&cs=tinysrgb&w=1000',
  volunteering: 'https://images.pexels.com/photos/6646918/pexels-photo-6646918.jpeg?auto=compress&cs=tinysrgb&w=1000',
}

export const defaultOpportunityImage =
  'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=1000'

export function getOpportunityImage(opportunity) {
  return opportunity.image_url || opportunity.image || categoryImages[opportunity.category] || defaultOpportunityImage
}

export function getOpportunityTitle(opportunity) {
  return (opportunity.title || '').replace(/^\[DEMO\]\s*/i, '')
}

export function getOpportunityPublisher(opportunity) {
  const publisher = opportunity.organization_name || opportunity.publisher_name || 'Mwangaza publisher'
  return publisher.replace(/Mwangaza Demo Listings/gi, 'Mwangaza Community Partner')
}
