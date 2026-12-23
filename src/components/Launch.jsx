import { useEffect, useRef } from 'react'
import { useWheelLimit } from '../hooks/useWheelLimit'

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const lerp = (a, b, t) => a + (b - a) * t
const range = (t, start, end) => clamp((t - start) / (end - start))
const smoothstep = (t) => t * t * (3 - 2 * t)
const inOut = (t, a, b, c, d) => smoothstep(range(t, a, b)) * (1 - smoothstep(range(t, c, d)))

// Liftoff: the handoff from About Me (the Earth, Cambodia) to Mission Control.
// A short pinned scene driven by scroll progress t (0..1, reversible):
//   0    – 0.2   countdown on the pad, engines light, smoke billows
//   0.2  – 0.92  the rocket climbs and leans into a gravity turn, the Earth
//                falls away below, the ISS drifts across
//   0.7  – 1     "Next stop: Mission Control"
// Like the hero and About, every frame writes styles straight to refs.
const ROOM = 1.4 // pinned scroll length, in screen heights
const EASE = 0.12 // how fast the scene glides to the scroll position, per 60fps frame
const PAD = { x: 0.5, y: 0.8 } // the launch pad, as a share of the scene
const TURN = 0.2 // how far right the gravity turn carries the rocket, share of the width
const COUNT = [
  [0, 'T-minus 03'],
  [0.06, 'T-minus 02'],
  [0.12, 'T-minus 01'],
  [0.19, 'Liftoff'],
]
const STILL = 0.55 // the frame shown with reduced motion

function Launch() {
  const sectionRef = useRef(null)
  const sceneRef = useRef(null)
  const rocketRef = useRef(null)
  const earthRef = useRef(null)
  const smokeRef = useRef(null)
  const trailRef = useRef(null)
  const trailCoreRef = useRef(null)
  const gradientRef = useRef(null)
  const issRef = useRef(null)
  const countRef = useRef(null)
  const countWrapRef = useRef(null)
  const nextRef = useRef(null)
  useWheelLimit(sectionRef, 'pinned')

  useEffect(() => {
    const section = sectionRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let target = 0
    let current = 0
    let rafId = null
    let lastCount = ''

    function measure() {
      width = sceneRef.current.clientWidth
      height = sceneRef.current.clientHeight
      const svg = trailRef.current.ownerSVGElement
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
    }

    // the flight path, h = 0 (on the pad) to 1 (off the top of the screen)
    const padY = () => height * PAD.y
    const pathX = (h) => width * PAD.x + width * TURN * h * h
    const pathY = (h) => lerp(padY(), -height * 0.2, h)

    function readTarget() {
      const rect = section.getBoundingClientRect()
      const distance = rect.height - window.innerHeight
      target = distance > 0 ? clamp(-rect.top / distance) : 1
      if (distance - -rect.top < 1 && -rect.top > 0) target = 1
    }

    function render(t) {
      // countdown and liftoff label
      const label = COUNT.reduce((found, [at, text]) => (t >= at ? text : found), COUNT[0][1])
      if (label !== lastCount) {
        countRef.current.textContent = label
        lastCount = label
      }
      countWrapRef.current.style.opacity = 1 - smoothstep(range(t, 0.36, 0.48))
      const next = smoothstep(range(t, 0.68, 0.84))
      nextRef.current.style.opacity = next
      nextRef.current.style.transform = `translateY(${(1 - next) * 14}px)`

      // engines and smoke at the pad (a short flame until it leaves the ground)
      const flame = smoothstep(range(t, 0.1, 0.2))
      const smoke = inOut(t, 0.1, 0.32, 0.55, 0.85)

      // the climb: slow off the pad, faster and faster
      const h = Math.pow(range(t, 0.19, 0.92), 1.7)
      const x = pathX(h)
      const y = pathY(h)
      // lean along the path
      const dx = 2 * width * TURN * h
      const dy = padY() + height * 0.2
      const angle = (Math.atan2(dx, dy) * 180) / Math.PI
      const rocket = rocketRef.current
      rocket.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg)`
      rocket.style.setProperty('--flame', (flame * (0.4 + 1.1 * smoothstep(range(t, 0.19, 0.45)))).toFixed(3))

      // the Earth falls away as we climb
      const fall = smoothstep(range(t, 0.2, 1))
      earthRef.current.style.transform = `translate(-50%, ${fall * height * 0.32}px)`
      smokeRef.current.style.transform = `translate(${width * PAD.x}px, ${padY() + fall * height * 0.32}px)`
      smokeRef.current.style.setProperty('--smoke', smoke.toFixed(3))
      smokeRef.current.style.opacity = smoke

      // the exhaust trail from the pad (falling with the Earth) to the rocket
      const points = []
      const steps = 24
      for (let i = 0; i <= steps; i++) {
        const k = (h * i) / steps
        // older parts of the trail sink with the Earth, newer ones less
        const sink = fall * height * 0.32 * (1 - k / Math.max(h, 0.001)) ** 2
        points.push(`${pathX(k).toFixed(1)},${(pathY(k) + sink).toFixed(1)}`)
      }
      const d = h > 0.001 ? `M${points.join(' L')}` : ''
      trailRef.current.setAttribute('d', d)
      trailCoreRef.current.setAttribute('d', d)
      const gradient = gradientRef.current
      gradient.setAttribute('x1', width * PAD.x)
      gradient.setAttribute('y1', padY() + fall * height * 0.32)
      gradient.setAttribute('x2', x)
      gradient.setAttribute('y2', y)
      trailRef.current.parentNode.style.opacity = 1 - smoothstep(range(t, 0.8, 1))

      // the ISS drifts across, high up
      const iss = range(t, 0.3, 1)
      issRef.current.style.transform = `translate(${lerp(width * 1.08, -width * 0.12, iss)}px, ${height * (0.24 + 0.05 * iss)}px)`
      issRef.current.style.opacity = inOut(t, 0.3, 0.4, 0.9, 1)
    }

    function tick() {
      current += (target - current) * EASE
      if (Math.abs(target - current) < 0.0005) current = target
      render(current)
      rafId = current === target ? null : requestAnimationFrame(tick)
    }
    function onScroll() {
      readTarget()
      if (!rafId) rafId = requestAnimationFrame(tick)
    }
    function onResize() {
      measure()
      if (!reduceMotion) readTarget()
      render(reduceMotion ? STILL : current)
    }

    measure()
    window.addEventListener('resize', onResize)
    if (reduceMotion) {
      // no pinned flight: one still frame of the rocket on its way up
      section.style.height = '100vh'
      render(STILL)
      return () => window.removeEventListener('resize', onResize)
    }
    readTarget()
    current = target
    render(current)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      className="relative"
      style={{ height: `${(1 + ROOM) * 100}vh` }}
      aria-label="Liftoff, on to Mission Control"
    >
      <div ref={sceneRef} className="launch-scene sticky top-0 h-screen overflow-hidden">
        <div ref={earthRef} className="launch-earth" aria-hidden="true" />

        <svg className="launch-trail" aria-hidden="true">
          <defs>
            <linearGradient ref={gradientRef} id="launch-trail-fade" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="rgb(204 227 237)" stopOpacity="0.05" />
              <stop offset="0.7" stopColor="rgb(204 227 237)" stopOpacity="0.3" />
              <stop offset="1" stopColor="#ffe9c2" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <g>
            <path ref={trailRef} className="launch-trail-smoke" stroke="url(#launch-trail-fade)" />
            <path ref={trailCoreRef} className="launch-trail-core" stroke="url(#launch-trail-fade)" />
          </g>
        </svg>

        <div ref={smokeRef} className="launch-smoke" aria-hidden="true">
          {[
            [-1, -0.2, 1],
            [1, -0.25, 0.9],
            [-2.2, 0.05, 0.8],
            [2.3, 0, 0.85],
            [-3.4, 0.25, 0.6],
            [3.3, 0.2, 0.65],
            [0, -0.5, 0.7],
          ].map(([dx, dy, size], i) => (
            <span key={i} style={{ '--dx': dx, '--dy': dy, '--size': size }} />
          ))}
        </div>

        {/* the ISS: a truss, solar wings and the modules in the middle */}
        <svg ref={issRef} className="launch-iss" viewBox="0 0 64 26" aria-hidden="true">
          <rect className="iss-truss" x="3" y="12" width="58" height="2" />
          {[5, 13, 44, 52].map((x) => (
            <g key={x}>
              <rect className="iss-wing" x={x} y="1" width="6" height="10" />
              <rect className="iss-wing" x={x} y="15" width="6" height="10" />
            </g>
          ))}
          <rect className="iss-module" x="25" y="9" width="14" height="8" rx="1.5" />
          <rect className="iss-module" x="30" y="5" width="4" height="16" rx="1" />
        </svg>

        <div ref={rocketRef} className="launch-rocket" aria-hidden="true">
          <span className="launch-flame">
            <span />
          </span>
          <svg viewBox="0 0 40 104">
            <path className="rocket-fin" d="M10 66 L1 94 L10 90 Z M30 66 L39 94 L30 90 Z" />
            <path className="rocket-body" d="M20 2 C28 14 30 28 30 44 L30 92 L10 92 L10 44 C10 28 12 14 20 2 Z" />
            <path className="rocket-nose" d="M20 2 C25 9 27.6 16 28.6 23 L11.4 23 C12.4 16 15 9 20 2 Z" />
            <rect className="rocket-band" x="10" y="70" width="20" height="3" />
            <circle className="rocket-window" cx="20" cy="38" r="4.2" />
            <path className="rocket-nozzle" d="M13 92 L27 92 L29 100 L11 100 Z" />
          </svg>
        </div>

        <div ref={countWrapRef} className="launch-count">
          <p ref={countRef} className="launch-count-main">
            T-minus 03
          </p>
          <p className="mono-label">Launch site · Cambodia</p>
        </div>

        <div ref={nextRef} className="launch-next">
          <p className="mono-label">Next stop</p>
          <p className="launch-next-main">Mission Control</p>
        </div>
      </div>
    </section>
  )
}

export default Launch
