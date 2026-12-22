// A round mission patch: a dashed outer ring, a solid inner ring and an icon.
// Icons are simple 24x24 line drawings.
const ICONS = {
  // QR code (attendance check-in)
  qr: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17 20h4v-3" />
    </>
  ),
  // bowl with steam (food app)
  bowl: (
    <>
      <path d="M3 12h18a9 9 0 0 1-18 0z" />
      <path d="M9 8.5c0-1.6 1.6-1.6 1.6-3.3M13.4 8.5c0-1.6 1.6-1.6 1.6-3.3" />
    </>
  ),
  // speech bubbles (HR / social app)
  chat: (
    <>
      <path d="M15 9.5a6 6 0 0 1-8.7 5.4L3 16l1-3.2A6 6 0 1 1 15 9.5z" />
      <path d="M17.6 8.3A5.5 5.5 0 0 1 20 13a5.4 5.4 0 0 1-.9 3l.9 3-3-.9a5.5 5.5 0 0 1-6.4-.4" />
    </>
  ),
  // a person inside a scanner frame (crowd detection)
  scan: (
    <>
      <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
      <circle cx="12" cy="9.5" r="2.5" />
      <path d="M7.5 17a4.5 4.5 0 0 1 9 0" />
    </>
  ),
  // car (vehicle booking)
  car: (
    <>
      <path d="M5 16H3.5v-3.5L5.6 7.4A2 2 0 0 1 7.4 6h9.2a2 2 0 0 1 1.8 1.4l2.1 5.1V16H19" />
      <path d="M3.5 12.5h17M9 16h6" />
      <circle cx="7" cy="16.5" r="2" />
      <circle cx="17" cy="16.5" r="2" />
    </>
  ),
}

function MissionPatch({ icon, status, className = '' }) {
  return (
    <svg viewBox="0 0 64 64" className={`mission-patch status-${status} ${className}`} aria-hidden="true">
      <circle cx="32" cy="32" r="30" className="patch-outer" />
      <circle cx="32" cy="32" r="24.5" className="patch-inner" />
      <g transform="translate(19 19) scale(1.08)" className="patch-icon">
        {ICONS[icon]}
      </g>
    </svg>
  )
}

export default MissionPatch
