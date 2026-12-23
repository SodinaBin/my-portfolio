import dygitalkPhoto from '../assets/images/resource/digitalk_web.jpg'
import climateGenPhoto from '../assets/images/resource/climate_gen_web.jpg'
import ctbPhoto from '../assets/images/resource/CTB.jpg'
import ecoHikePhoto from '../assets/images/resource/stem_eco.jpg'

// Beyond the code: the solar system section. One planet per activity,
// innermost orbit first. Smaller things (other volunteering, events and
// competitions) aren't listed: they're the asteroid belt.
//
// Fields:
//   planet      the planet's name (shown as a small label)
//   look        'lumen' (night side with city lights), 'verdant' (green and
//               blue), 'aurum' (gold, ringed), 'gemma' (deep blue, glinting),
//               'montes' (red, mountainous). A look is a flat CSS planet in
//               the system view (index.css, "Beyond: planet looks") and a
//               real sphere when visited (GLOBE in Beyond.jsx)
//   highlights  short lines shown as a list
//   photo       optional, shown at the top of the briefing; photoAlt describes
//               it, photoPosition picks the part a wide crop keeps
export const PLANETS = [
  {
    id: 'dygitalk',
    planet: 'Lumen',
    look: 'lumen',
    title: 'Dygitalk (ឌីជីថក)',
    role: 'Co-founder · Technical member',
    org: 'Self-initiated',
    dates: 'Jun 2024 – Jul 2025',
    description:
      'A social program my friends and I started to bring digital literacy to high-school students, especially in rural areas.',
    highlights: [
      'Teaching the digital skills students need in the 21st century, and especially for university.',
      'Took care of the technical side of the program as a core member.',
    ],
    photo: dygitalkPhoto,
    photoAlt: 'The Dygitalk team with a hall full of students at Preah Reach Samphea High School',
    photoPosition: '50% 62%',
  },
  {
    id: 'climategen',
    planet: 'Verdant',
    look: 'verdant',
    title: 'Climate Gen Program',
    role: 'Volunteer · Member',
    org: 'Young Eco Ambassador',
    dates: 'Jun 2024 – Apr 2025',
    description: 'A training and volunteering program about the environment and sustainable growth.',
    highlights: [
      'Five months of training with local and international experts from different environmental fields.',
      'Five months running our own team campaign to raise environmental awareness and encourage eco-friendly habits.',
    ],
    photo: climateGenPhoto,
    photoAlt: 'The Climate Gen cohort holding their certificates in a garden',
    photoPosition: '50% 58%',
  },
  {
    id: 'achievements',
    planet: 'Aurum',
    look: 'aurum',
    title: 'Academic excellence',
    role: 'Student',
    org: 'CamTech University',
    dates: '',
    description: 'Recognised for academic excellence at CamTech University in several years of my studies.',
    highlights: [],
  },
  {
    id: 'ctb',
    planet: 'Gemma',
    look: 'gemma',
    title: 'Cambodia Tourism Board',
    role: 'Volunteer',
    org: 'Cambodia Tourism Board',
    dates: 'Mar – Sep 2026',
    description:
      'Six months in a team of five volunteers, researching 100 hidden gems in Phnom Penh to promote tourism in the city.',
    highlights: [
      'Found and researched places worth exploring that most visitors would walk past.',
      'Helping tourists know what to do and where to go in Phnom Penh.',
    ],
    photo: ctbPhoto,
    photoAlt: 'The volunteers with their certificates of completion at the Cambodia Tourism Board',
    photoPosition: '50% 38%',
  },
  {
    id: 'ecohike',
    planet: 'Montes',
    look: 'montes',
    title: 'STEM Eco Hike',
    role: 'Participant',
    org: 'ECO STEM',
    dates: '5–6 Dec 2026',
    description:
      'A hike to Khnong Phsar, the mountain trail in Kampong Speu, with conversations along the way about tourism and the environment.',
    highlights: [],
    photo: ecoHikePhoto,
    photoAlt: 'The hikers with a banner under the gate of the Khnong Phsar trail',
    photoPosition: '50% 72%',
  },
]
