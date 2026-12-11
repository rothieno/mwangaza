# Mwangaza Frontend

React + Vite frontend for the Mwangaza youth opportunity platform.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `VITE_API_BASE_URL` to the Django API base URL.
3. Install dependencies with `npm install`.
4. Start the frontend with `npm run dev`.

The Django backend should be running at `http://127.0.0.1:8000`.

## Demo authentication

The frontend intentionally does not request JWT tokens while the backend runs in
`DEBUG=True`. The backend resolves requests to the configured development user.
The Axios interceptor retains optional JWT support for when authentication is
restored later.

## Available integrations

- Registration and profile
- Approved opportunity discovery and detail views
- Applications and saved opportunities
- Publisher application management
- Opportunity publishing
- M-Pesa payment initiation and payment history

The backend currently has no organization list/profile API, so organization
selection requires an existing organization ID and organization profile editing
is not exposed.

## Photography credits

The following images are downloaded from Unsplash and used under the Unsplash
License. They are illustrative and do not imply endorsement by the photographed
people or organizations.

- `public/images/hero-students.jpg` —
  https://images.unsplash.com/photo-1523240795612-9a054b0db644
- `public/images/community-team.jpg` —
  https://images.unsplash.com/photo-1521737711867-e3b97375f902
- `public/images/skills-workshop.jpg` —
  https://images.unsplash.com/photo-1522202176988-66273c2fd55f
- `public/images/mentorship.jpg` —
  https://images.unsplash.com/photo-1531482615713-2afd69097998
