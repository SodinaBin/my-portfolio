import khemraQr from '../assets/images/resource/khemra_owner_session_qr.jpg'
import khemraAttendance from '../assets/images/resource/khemra_my_attendance_page.jpg'
import umamiMain from '../assets/images/resource/umami_main.jpg'
import umamiShop from '../assets/images/resource/umami_shop_detail.jpg'
import umamiMap from '../assets/images/resource/umami_map.jpg'
import umamiCheckout from '../assets/images/resource/umami_order_screen.jpg'

// Mission Control content: every project, logged as a mission. Newest first.
//
// To add or update one, edit this list:
//   code        mission number, in the order they started
//   type        'Work' | 'Internship' | 'School' (the filter tabs)
//   status      'orbit' (live) | 'complete' | 'delivered'
//   statusNote  one short line under the status
//   icon        'qr' | 'bowl' | 'chat' | 'scan' | 'car' (the patch; see MissionPatch.jsx)
//   objectives  what the mission set out to do (your responsibilities); kept
//               for reference, not shown on the site at the moment
//   outcomes    what it achieved
//   screens     optional app screenshots for the "visual feed" phone view:
//               { src, caption, position? } (position = CSS object-position,
//               to crop e.g. a phone status bar; screens are shown at 627x1280)
//   tech        skill ids from techTree.js; they light up in the tech tree
export const MISSIONS = [
  {
    id: 'khemra',
    code: 'MSN-05',
    name: 'Khemra Attendance',
    role: 'Mobile Developer',
    org: 'Khemra Nexus',
    dates: 'Sep 2026 – present',
    type: 'Work',
    status: 'orbit',
    statusNote: 'Live in the Khemra app',
    icon: 'qr',
    summary:
      'The Attendance module of Khemra, a super app that brings together chat, e-commerce and financial management. Hosts create sessions and track check-ins, protected by geofencing and device verification.',
    objectives: [
      'Build the Flutter frontend for configurable sessions: ongoing or fixed-duration, shifts, capacity and group linking.',
      'Build QR-based check-in and check-out with static and dynamic codes.',
      'Build the security and management screens: geofence, device lock, approval roster and co-managers.',
      'Write the API requirements for the backend team.',
    ],
    outcomes: ['Launched: the Attendance module is live in the Khemra app.'],
    tech: ['dart', 'flutter', 'rest', 'qr'],
    screens: [
      { src: khemraQr, caption: 'Session QR code: hosts switch between static and dynamic check-in codes.' },
      { src: khemraAttendance, caption: 'My Attendance: every check-in and check-out, with late arrivals flagged.' },
    ],
  },
  {
    id: 'umami',
    code: 'MSN-04',
    name: 'Umami: Save Food, Save Money',
    role: 'Mobile Developer',
    org: 'Dojology Tech & Ventures',
    dates: 'Nov 2025 – Sep 2026',
    type: 'Work',
    status: 'orbit',
    statusNote: 'Live on Google Play and the App Store',
    icon: 'bowl',
    summary:
      'A food-surplus app that sells high-quality unsold food at a discount to cut waste, available to users across Cambodia.',
    objectives: [
      'Build the Flutter frontend (GetX, Dio, Firebase) from approved UI/UX designs and requirements.',
      'Integrate RESTful APIs, plus ABA PayWay and KHQR for secure in-app payments.',
      'Implement and validate functional and non-functional requirements for quality and reliability.',
      'Prepare and deploy releases to Google Play and the App Store, and keep improving the app from market research and client feedback.',
    ],
    outcomes: [
      'Launched Umami on both Google Play and the App Store.',
      'Shipped end-to-end ABA PayWay and KHQR payments, so users pay directly in the app.',
      'Delivered and kept improving the core features: food discovery, Surprise Bag reservations, location-based services, notifications and user engagement.',
    ],
    tech: ['dart', 'flutter', 'getx', 'rest', 'firebase', 'payments', 'git'],
    screens: [
      { src: umamiMain, caption: 'Discover: surplus food bags from shops nearby, at a discount.' },
      { src: umamiShop, caption: 'Store page: rescue a Surprise Bag before closing time.' },
      { src: umamiMap, caption: 'Explore: partner stores across Phnom Penh on the map.' },
      // this one has the phone's status bar and buttons: crop them out
      { src: umamiCheckout, caption: 'Checkout: self pickup or delivery, in a scheduled time slot.', position: '50% 37%' },
    ],
  },
  {
    id: 'bnow',
    code: 'MSN-03',
    name: 'HR Management System / bNow',
    role: 'Mobile Developer Intern',
    org: 'Suntel Technology',
    dates: 'Jul – Oct 2025',
    type: 'Internship',
    status: 'complete',
    statusNote: 'Internship complete',
    icon: 'chat',
    summary:
      'Two Flutter apps built by one team: an internal HR Management System for employee management, and bNow, a social communication platform.',
    objectives: [
      'Develop and refine Flutter UI screens from the provided UI/UX designs.',
      'Integrate REST APIs with Dio for profile, settings, employee management and notifications.',
      'Deliver UI improvements, bug fixes and code cleanup in an existing codebase, working with developers and designers through Git.',
    ],
    outcomes: [
      'Contributed to two production apps, with hands-on experience in Flutter, API integration, debugging and team development.',
      'Delivered the assigned UI features and API integrations within the existing team and codebase.',
    ],
    tech: ['dart', 'flutter', 'rest', 'git'],
  },
  {
    id: 'carbooking',
    code: 'MSN-02',
    name: 'Car Booking System',
    role: 'Software Engineering Intern',
    org: 'ISI Steel Co., Ltd.',
    dates: 'Jan – Apr 2024',
    type: 'Internship',
    status: 'delivered',
    statusNote: 'MVP handed over',
    icon: 'car',
    summary:
      'An internal system that lets employees request and schedule company vehicles, with availability checks and approval workflows.',
    objectives: [
      'Independently build the booking interface and workflows in Microsoft Power Apps, from management’s requirements.',
      'Design the SharePoint data structure, and the Power Automate approval and email notification workflows.',
      'Validate availability and time slots to prevent scheduling conflicts, refining the system in weekly reviews with management.',
    ],
    outcomes: [
      'Delivered a working MVP, from requirements to prototype demo, giving the senior team a foundation for the production system.',
    ],
    tech: ['o365', 'powerapps', 'sharepoint', 'automate'],
  },
  {
    id: 'crowd',
    code: 'MSN-01',
    name: 'AI Crowd Monitoring',
    role: 'School Project',
    org: 'CamTech University',
    dates: '2023 – 2025',
    type: 'School',
    status: 'complete',
    statusNote: 'Real-time detection demonstrated',
    icon: 'scan',
    summary:
      'A computer-vision system that detects and counts people in video footage, to support business analytics and decision-making.',
    objectives: [
      'Annotate and preprocess datasets from Kaggle and school video footage with Roboflow.',
      'Train and evaluate YOLOv8 crowd-detection models, and compare them with other computer-vision approaches.',
      'Store crowd counts and timestamps in MySQL for analysis and reporting.',
    ],
    outcomes: [
      'Demonstrated a system that detects and counts people in real-time video.',
      'Worked in a six-person team with rotating development and project-management roles.',
    ],
    tech: ['python', 'pandas', 'roboflow', 'opencv', 'pytorch', 'yolo', 'sql', 'mysql'],
  },
]

export const MISSION_TYPES = ['All', 'Work', 'Internship', 'School']

export const STATUS_LABEL = {
  orbit: 'In orbit',
  complete: 'Mission complete',
  delivered: 'MVP delivered',
}
