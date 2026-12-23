import { useEffect, useRef, useState } from 'react'

// The ground station above the contact form: a modern observatory site at
// night. A big radio dish and an array of smaller ones sweep the sky together,
// an optical telescope's dome shines a laser guide star, satellites drift over
// pulsing signals, and now and then a UFO drops by: every dish turns to it.
// Easter eggs: click the UFO to decode its message; ping the big dish three
// times to call it.
//
// Drawn in one SVG, 1000 × 320 units, cropped to the box (centre kept, so the
// important things sit between x 250 and 750 for phones).
//   status   'idle' | 'sending' | 'sent' | 'error': the big dish transmits
//   onSky    called with 'ufo', 'decoded' or null as the sky changes
const W = 1000
const UFO_AT = { x: 495, y: 100 } // where the UFO hovers
const UFO_MS = 11000 // its flight (matches .obs-ufo-path in index.css)
const FIRST_UFO = [9000, 16000] // ms after the station comes into view
const NEXT_UFO = [38000, 65000]
const PINGS_TO_CALL = 3

// [x, ground y, scale]; the big one is separate
const ARRAY = [
  [120, 264, 0.78],
  [200, 268, 0.86],
  [282, 274, 0.95],
  [590, 274, 0.95],
  [668, 270, 0.86],
  [850, 264, 0.78],
  [930, 268, 0.86],
]
const BIG = [430, 318, 2.25]
const DISH_HEAD = 30 // pedestal height, before scaling

// the angle that points a dish at the hovering UFO
function aimAtUfo([x, y, s]) {
  const hx = x
  const hy = y - DISH_HEAD * s
  return (Math.atan2(UFO_AT.x - hx, hy - UFO_AT.y) * 180) / Math.PI
}

function makeStars() {
  let seed = 11
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  return Array.from({ length: 70 }, () => [random() * W, random() * 210, 0.5 + random() * random() * 1.4, random()])
}
const STARS = makeStars()
const between = ([a, b]) => a + Math.random() * (b - a)

function Dish({ dish, big = false, onPing, pings }) {
  const [x, y, s] = dish
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className={big ? 'obs-dish is-big' : 'obs-dish'}>
      <path className="obs-pedestal" d="M-6 0 L-2.6 -30 L2.6 -30 L6 0 Z" />
      <rect className="obs-pedestal" x="-11" y="-2.5" width="22" height="2.5" />
      <g transform={`translate(0 ${-DISH_HEAD})`}>
        <g className="obs-tilt" style={{ '--ufo-angle': `${aimAtUfo(dish).toFixed(1)}deg` }}>
          {big && (
            <g className="obs-waves">
              {[0, 1, 2].map((i) => (
                <path key={i} style={{ '--w': i }} d="M-16 -24 A 22 22 0 0 1 16 -24" />
              ))}
            </g>
          )}
          {/* a ping: one quick, bright burst */}
          {big && pings > 0 && (
            <g className="obs-ping" key={pings}>
              {[0, 1, 2].map((i) => (
                <path key={i} style={{ '--w': i }} d="M-16 -24 A 22 22 0 0 1 16 -24" />
              ))}
            </g>
          )}
          <path className="obs-strut" d="M-15 3 L0 -18 L15 3" />
          <path className="obs-bowl" d="M-24 -2 Q0 15 24 -2 Q0 5 -24 -2 Z" />
          <circle className="obs-feed" cx="0" cy="-18" r="1.9" />
          {/* a bigger, invisible target for the ping easter egg */}
          {big && <circle className="obs-hit" cx="0" cy="-4" r="26" onClick={onPing} />}
        </g>
      </g>
    </g>
  )
}

function Observatory({ status, onSky }) {
  const boxRef = useRef(null)
  const [ufo, setUfo] = useState(0) // > 0 while one is flying (a new number per flight)
  const [decoded, setDecoded] = useState(false)
  const [pings, setPings] = useState(0)
  const ufoTimer = useRef(null)
  const onSkyRef = useRef(onSky)
  useEffect(() => {
    onSkyRef.current = onSky
  })

  const callUfo = () => setUfo((n) => (n > 0 ? n : Date.now()))

  // a UFO now and then, only while the station is on screen
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    let visible = false
    let next = between(FIRST_UFO)
    let shown = 0
    let last = 0
    let raf = null
    // counts on-screen time only, so it never fires while nobody is looking
    function loop(now) {
      if (last) shown += now - last
      last = now
      if (shown >= next) {
        shown = 0
        next = between(NEXT_UFO)
        callUfo()
      }
      raf = visible ? requestAnimationFrame(loop) : null
      if (!raf) last = 0
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(loop)
    })
    observer.observe(boxRef.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])

  // the flight's lifetime, and what the station reports meanwhile
  useEffect(() => {
    if (!ufo) return
    onSkyRef.current?.('ufo')
    ufoTimer.current = setTimeout(() => {
      setUfo(0)
      setDecoded(false)
      onSkyRef.current?.(null)
    }, UFO_MS)
    return () => clearTimeout(ufoTimer.current)
  }, [ufo])

  const decode = () => {
    if (decoded) return
    setDecoded(true)
    onSkyRef.current?.('decoded')
  }
  const ping = () => {
    const n = pings + 1
    setPings(n)
    if (n % PINGS_TO_CALL === 0) callUfo()
  }

  const sending = status === 'sending'
  return (
    <div
      ref={boxRef}
      className={`observatory ${sending ? 'is-sending' : ''} ${ufo ? 'is-ufo' : ''}`}
      aria-hidden="true"
    >
      <svg viewBox={`0 0 ${W} 320`} preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="obs-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0a0e17" stopOpacity="0" />
            <stop offset="0.72" stopColor="#13233a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#1d3552" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient id="obs-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(160 235 255)" stopOpacity="0.5" />
            <stop offset="1" stopColor="rgb(160 235 255)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="obs-laser" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ffc56b" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffb04a" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width={W} height="320" fill="url(#obs-sky)" />
        <g className="obs-stars">
          {STARS.map(([x, y, r, t], i) => (
            <circle key={i} cx={x} cy={y} r={r * 0.9} style={{ '--t': t }} className={t > 0.7 ? 'is-twinkle' : ''} />
          ))}
        </g>

        {/* satellites: [start x, start y, end x, end y, seconds, delay] */}
        {[
          [-60, 72, 1060, 46, 38, -6],
          [1060, 150, -60, 118, 52, -31],
        ].map(([x0, y0, x1, y1, secs, delay], i) => (
          <g
            key={i}
            className="obs-sat-path"
            style={{
              '--x0': `${x0}px`,
              '--y0': `${y0}px`,
              '--x1': `${x1}px`,
              '--y1': `${y1}px`,
              '--xm': `${(x0 + x1) / 2 + (i ? 180 : -220)}px`,
              '--ym': `${(y0 + y1) / 2}px`,
              animationDuration: `${secs}s`,
              animationDelay: `${delay}s`,
            }}
          >
            <circle className="obs-sat-ring" r="5" style={{ animationDelay: `${i * 1.1}s` }} />
            <rect className="obs-sat-wing" x="-11" y="-1.6" width="7" height="3.2" />
            <rect className="obs-sat-wing" x="4" y="-1.6" width="7" height="3.2" />
            <rect className="obs-sat-body" x="-3" y="-2.4" width="6" height="4.8" rx="0.8" />
            <circle className="obs-sat-light" cx="0" cy="0" r="1" />
          </g>
        ))}

        {/* the optical telescope: its laser guide star, behind the ridge */}
        <g className="obs-laser">
          <path d="M700 212 L770 -20" stroke="url(#obs-laser)" strokeWidth="5" className="obs-laser-glow" />
          <path d="M700 212 L770 -20" stroke="url(#obs-laser)" strokeWidth="1.1" />
        </g>

        <path
          className="obs-ridge"
          d="M0 240 L60 226 L120 232 L190 214 L260 228 L330 222 L400 236 L470 226 L540 238 L620 230 L700 222 L770 232 L850 218 L930 230 L1000 226 L1000 320 L0 320 Z"
        />
        {/* the domes on the ridge */}
        <g className="obs-dome">
          <rect x="684" y="212" width="32" height="12" />
          <path d="M684 212 A16 15 0 0 1 716 212 Z" />
          <path className="obs-slit" d="M697 198 L703 198 L703 212 L697 212 Z" />
          <rect x="736" y="220" width="18" height="10" />
          <path d="M736 220 A9 8.5 0 0 1 754 220 Z" />
        </g>
        <path className="obs-ground" d="M0 268 Q 210 256 420 266 T 1000 262 L1000 320 L0 320 Z" />

        {ARRAY.map((dish, i) => (
          <Dish key={i} dish={dish} />
        ))}

        {/* the UFO: drops in, hovers with its beam on, then shoots off */}
        {ufo > 0 && (
          <g key={ufo} className="obs-ufo-path" style={{ '--hx': `${UFO_AT.x}px`, '--hy': `${UFO_AT.y}px` }}>
            <g className={`obs-ufo ${decoded ? 'is-decoded' : ''}`} onClick={decode}>
              <path className="obs-ufo-beam" d="M-9 5 L9 5 L40 175 L-40 175 Z" fill="url(#obs-beam)" />
              <ellipse className="obs-ufo-hit" cx="0" cy="0" rx="34" ry="20" />
              <path className="obs-ufo-dome" d="M-9 -2 A9 8.5 0 0 1 9 -2 Z" />
              <ellipse className="obs-ufo-body" cx="0" cy="0" rx="22" ry="5.5" />
              {[-13, 0, 13].map((x, i) => (
                <circle key={x} className="obs-ufo-light" cx={x} cy="1.4" r="1.4" style={{ '--i': i }} />
              ))}
            </g>
          </g>
        )}

        <Dish dish={BIG} big onPing={ping} pings={pings} />
      </svg>

      {decoded && <p className="obs-decoded mono-label">Decoded: “we come in peace”</p>}
    </div>
  )
}

export default Observatory
