import { useEffect, useRef, useState } from 'react'
import { PLANETS } from '../data/beyond'
import Globe from './Globe'
import { useWheelLimit } from '../hooks/useWheelLimit'
// planet maps (equirectangular) for the visited sphere: Solar System Scope,
// CC BY 4.0 (credited under the map). Earth and the Moon are left out on
// purpose: they're the About story's and the hero's.
import mercuryMap from '../assets/images/resource/planet_mercury.jpg'
import venusMap from '../assets/images/resource/planet_venus_surface.jpg'
import jupiterMap from '../assets/images/resource/planet_jupiter.jpg'
import neptuneMap from '../assets/images/resource/planet_neptune.jpg'
import marsMap from '../assets/images/resource/planet_mars.jpg'

// Two views of one scene. The system: orbits seen at a tilt, planets moving.
// Visiting a planet: the orbits freeze and a "camera" (one transform on the
// whole system) flies to the planet until it fills one side, with a briefing
// beside it. Moving between planets flies the camera across the frozen system.
//
// Orbit radii are a share of half the stage's width, innermost first; each
// planet takes the next one. The asteroid belt sits between the last two.
// Planet sizes are a share of the stage width (CSS --s, bigger on narrow
// stages; see .solar-planet).
const RADII = [0.27, 0.4, 0.53, 0.66, 0.93]
const BELT = { inner: 0.73, outer: 0.85, count: 150, period: 260 } // period: seconds per turn
const SIZES = { lumen: 0.054, verdant: 0.066, aurum: 0.058, gemma: 0.06, montes: 0.05 }
// size when visited, relative to the others (Aurum's ring makes it wide)
const VISIT_SIZE = { lumen: 1, verdant: 1, aurum: 0.6, gemma: 1, montes: 1 }
// The visited planet as a real sphere (Globe.jsx), per look. In the system
// view the planets are simpler, cartoon-like CSS drawings (index.css,
// "Beyond: planet looks"). start: the longitude facing us on arrival.
const GLOBE = {
  // a dim indigo world, lit by its cities
  lumen: {
    map: mercuryMap,
    tint: [0.42, 0.44, 0.78],
    atmosphere: [0.62, 0.55, 1],
    ambient: 0.4,
    start: 40,
    lights: { color: [1, 0.82, 0.5], density: 0.5, strength: 1.6, night: 0.85, twinkle: 0.15 },
  },
  // Venus's landforms, recoloured as seas, forests and ice
  verdant: { map: venusMap, terrain: { sea: 0.53 }, atmosphere: [0.38, 0.62, 1], ambient: 0.06, start: 120 },
  aurum: { map: jupiterMap, atmosphere: [1, 0.82, 0.55], ambient: 0.08, start: 20 },
  // a sapphire world, glinting with hidden gems
  gemma: {
    map: neptuneMap,
    atmosphere: [0.45, 0.7, 1],
    ambient: 0.1,
    start: 0,
    lights: { color: [0.75, 0.95, 1], density: 0.22, strength: 2.2, night: 0, twinkle: 0.85 },
  },
  montes: { map: marsMap, atmosphere: [1, 0.62, 0.45], ambient: 0.06, start: 60 },
}
const ARRIVE_MS = 1250 // the camera's flight time, after which the sphere fades in
const INNER_PERIOD = 34 // seconds for the innermost orbit; outer ones are slower
const HOVER_SLOWDOWN = 0.15 // orbit speed while the pointer is over the system
const COMPACT_BELOW = 640 // stage px: narrower stages draw the system squarer
const shape = (compact) => (compact ? { aspect: 1, tilt: 0.62 } : { aspect: 16 / 9, tilt: 0.4 })

// the belt's rocks, the same on every visit: [angle, orbit radius, size], in
// the orbit drawing's units (it's 160 wide). The orbit loop moves them.
function makeBelt() {
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  return Array.from({ length: BELT.count }, () => [
    random() * Math.PI * 2,
    // more rocks in the middle of the band than at its edges
    80 * (BELT.inner + ((BELT.outer - BELT.inner) * (random() + random())) / 2),
    0.12 + random() * random() * 0.32,
  ])
}
const ROCKS = makeBelt()

// the briefing's photo; opens bigger in a dialog
function BriefPhoto({ planet }) {
  const dialogRef = useRef(null)
  return (
    <>
      <button
        type="button"
        className="brief-photo"
        onClick={() => dialogRef.current?.showModal()}
        aria-label={`Enlarge photo: ${planet.photoAlt}`}
      >
        <img src={planet.photo} alt={planet.photoAlt} style={{ objectPosition: planet.photoPosition }} />
      </button>
      {/* a click anywhere closes it, as does Esc (the browser's own) */}
      <dialog ref={dialogRef} className="photo-dialog" onClick={() => dialogRef.current?.close()}>
        <img src={planet.photo} alt={planet.photoAlt} />
        <p className="mono-label">{planet.title} · click or Esc to close</p>
      </dialog>
    </>
  )
}

function PlanetBody({ look, className = '' }) {
  return (
    <span className={`planet-body look-${look} ${className}`}>
      {look === 'aurum' && (
        <>
          <span className="planet-ring ring-back" />
          <span className="planet-ring ring-front" />
        </>
      )}
    </span>
  )
}

function Beyond() {
  const [visitingId, setVisitingId] = useState(null)
  const [compact, setCompact] = useState(false)
  const [warp, setWarp] = useState(0) // bumps to replay the warp streaks
  const [arrivedId, setArrivedId] = useState(null) // the planet the camera last reached
  const [globeOn, setGlobeOn] = useState(false) // mounted on the first trip, then kept
  const [globeReady, setGlobeReady] = useState(false)
  const stageRef = useRef(null)
  const sectionRef = useRef(null)
  useWheelLimit(sectionRef)
  const cameraRef = useRef(null)
  const planetRefs = useRef([])
  const beltRef = useRef(null)
  const visitingRef = useRef(null)
  const sim = useRef(null) // the orbit loop's controls, for the camera effect

  useEffect(() => {
    const stage = stageRef.current
    const camera = cameraRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const wideLayout = window.matchMedia('(min-width: 1024px)')
    const orbits = PLANETS.map((_, i) => ({
      angle: 0.6 + i * 2.15, // spread them around
      speed: (Math.PI * 2) / (INNER_PERIOD * Math.pow(RADII[i] / RADII[0], 1.2)),
    }))
    let width = 0
    let height = 0
    let tilt = 0.4
    let sizes = []
    let rafId = null
    let last = 0
    let visible = false
    let hovered = false
    let frozen = false
    let pace = 1
    let beltTurn = 0
    let aspect = 16 / 9

    function measure() {
      width = stage.clientWidth
      const isCompact = width < COMPACT_BELOW
      const s = shape(isCompact)
      height = width / s.aspect
      tilt = s.tilt
      aspect = s.aspect
      sizes = planetRefs.current.map((el) => el?.offsetWidth ?? 0)
      setCompact(isCompact)
    }

    function orbitPoint(i) {
      const rx = (width / 2) * RADII[i]
      const sin = Math.sin(orbits[i].angle)
      const dx = rx * Math.cos(orbits[i].angle)
      const dy = rx * tilt * sin
      // nearer (lower half of the orbit) = in front of the sun, a bit bigger
      return { dx, dy, sin, scale: 1 + 0.14 * sin }
    }

    // the belt's rocks, drawn round (not squashed by the tilt) as they turn
    function placeBelt() {
      const rocks = beltRef.current?.children ?? []
      const cy = 80 / aspect
      for (let i = 0; i < rocks.length; i++) {
        const [angle, radius] = ROCKS[i]
        const a = angle + beltTurn
        rocks[i].setAttribute('cx', (80 + radius * Math.cos(a)).toFixed(2))
        rocks[i].setAttribute('cy', (cy + radius * tilt * Math.sin(a)).toFixed(2))
      }
    }

    function place() {
      placeBelt()
      orbits.forEach((_, i) => {
        const el = planetRefs.current[i]
        if (!el) return
        const { dx, dy, sin, scale } = orbitPoint(i)
        el.style.transform = `translate(${width / 2 + dx}px, ${height / 2 + dy}px) translate(-50%, -50%) scale(${scale})`
        el.style.zIndex = sin > 0 ? 3 : 1
        el.style.setProperty('--depth', sin > 0 ? 1 : 0.78 + 0.22 * (1 + sin))
        // sunlight comes from the sun's side
        const len = Math.hypot(dx, dy) || 1
        el.style.setProperty('--lx', `${50 - (dx / len) * 24}%`)
        el.style.setProperty('--ly', `${50 - (dy / len) * 24}%`)
        el.style.setProperty('--shade', (0.62 + 0.25 * Math.max(0, sin)).toFixed(3))
      })
    }

    // point the camera: at the visited planet, or back at the whole system
    function aim() {
      const index = PLANETS.findIndex((p) => p.id === visitingRef.current)
      if (index < 0) {
        camera.style.transform = ''
        return
      }
      const { dx, dy, scale } = orbitPoint(index)
      const x = width / 2 + dx
      const y = height / 2 + dy
      const wide = wideLayout.matches
      // where the planet ends up, and how big: left of the briefing on wide
      // screens, in the middle otherwise
      const fx = wide ? width * 0.3 : width / 2
      const fy = height / 2
      const big = (wide ? Math.min(width * 0.3, height * 0.6) : Math.min(width, height) * 0.5) * VISIT_SIZE[PLANETS[index].look]
      const k = big / (sizes[index] * scale || 1)
      camera.style.setProperty('--k', k)
      camera.style.transform = `translate(${fx - x * k}px, ${fy - y * k}px) scale(${k})`
      stage.style.setProperty('--fx', `${fx}px`)
      stage.style.setProperty('--fy', `${fy}px`)
      stage.style.setProperty('--big', `${big}px`)
    }

    function frame(now) {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      pace += ((hovered ? HOVER_SLOWDOWN : 1) - pace) * Math.min(1, dt * 4)
      for (const orbit of orbits) orbit.angle += orbit.speed * pace * dt
      beltTurn += ((Math.PI * 2) / BELT.period) * pace * dt
      place()
      rafId = visible && !frozen ? requestAnimationFrame(frame) : null
      if (!rafId) last = 0
    }
    function run() {
      if (!rafId && visible && !frozen && !reduceMotion) rafId = requestAnimationFrame(frame)
    }

    sim.current = {
      // called when the visited planet changes
      update() {
        frozen = visitingRef.current !== null
        if (frozen) {
          cancelAnimationFrame(rafId)
          rafId = null
          last = 0
        }
        aim()
        run()
      },
    }

    const resizeObserver = new ResizeObserver(() => {
      measure()
      place()
      aim()
    })
    resizeObserver.observe(stage)
    measure()
    place()

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      run()
    })
    intersectionObserver.observe(stage)
    const onEnter = () => (hovered = true)
    const onLeave = () => (hovered = false)
    stage.addEventListener('pointerenter', onEnter)
    stage.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      stage.removeEventListener('pointerenter', onEnter)
      stage.removeEventListener('pointerleave', onLeave)
      sim.current = null
    }
  }, [])

  // fly the camera whenever the destination changes; once there, the real
  // sphere takes over from the zoomed-in CSS planet
  useEffect(() => {
    visitingRef.current = visitingId
    sim.current?.update()
    if (!visitingId) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(() => setArrivedId(visitingId), reduceMotion ? 0 : ARRIVE_MS)
    return () => clearTimeout(timer)
  }, [visitingId])

  // Esc returns to the system; arrows move between worlds while visiting
  useEffect(() => {
    if (!visitingId) return
    const onKey = (e) => {
      if (document.querySelector('.photo-dialog[open]')) return
      if (e.key === 'Escape') {
        setVisitingId(null)
        setArrivedId(null)
      }
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      // not while typing in a field
      if (by && !e.target.closest?.('input, textarea')) {
        const i = PLANETS.findIndex((p) => p.id === visitingId)
        setVisitingId(PLANETS[(i + by + PLANETS.length) % PLANETS.length].id)
        setWarp((n) => n + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visitingId])

  const goHome = () => {
    setVisitingId(null)
    setArrivedId(null)
  }
  const travel = (id) => {
    if (id === visitingId) return
    setGlobeOn(true)
    setVisitingId(id)
    setWarp((n) => n + 1)
  }
  // from the buttons under the map: bring the map into view for the trip
  const travelFromPicker = (id) => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    stageRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' })
    travel(id)
  }
  const arrived = visitingId !== null && arrivedId === visitingId
  const index = PLANETS.findIndex((p) => p.id === visitingId)
  const visiting = index >= 0 ? PLANETS[index] : null
  const step = (by) => travel(PLANETS[(index + by + PLANETS.length) % PLANETS.length].id)
  const { aspect, tilt } = shape(compact)
  const viewH = 160 / aspect

  return (
    <section id="beyond" ref={sectionRef} className="relative mx-auto max-w-7xl px-6 py-32" aria-labelledby="beyond-heading">
      <header data-reveal>
        <p className="mono-label text-[0.72rem]">Beyond the code</p>
        <h2 id="beyond-heading" className="mt-3 text-3xl font-bold text-white md:text-4xl">
          A small solar system
        </h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-white/70">
          The things that shape me outside of work, each one its own little world. Pick a planet to
          travel there.
        </p>
      </header>

      <div className="mt-10" data-reveal style={{ '--reveal-i': 1 }}>
        <div
          className={`beyond-map ${visiting ? 'is-visiting' : ''} ${visiting && arrived && globeReady ? 'is-arrived' : ''}`}
        >
          <div ref={stageRef} className="beyond-stage" style={{ aspectRatio: aspect }}>
            <div className="beyond-viewport">
              <div ref={cameraRef} className="solar-camera">
                <svg className="orbit-lines" viewBox={`0 0 160 ${viewH}`} aria-hidden="true">
                  {PLANETS.map((planet, i) => (
                    <ellipse
                      key={planet.id}
                      cx="80"
                      cy={viewH / 2}
                      rx={80 * RADII[i]}
                      ry={80 * RADII[i] * tilt}
                      className={planet.id === visitingId ? 'is-selected' : ''}
                    />
                  ))}
                  {/* the asteroid belt: everything else, too small to be its own world */}
                  <g ref={beltRef} className="belt">
                    {ROCKS.map(([, , r], i) => (
                      <circle key={i} r={r} />
                    ))}
                  </g>
                </svg>
                <p
                  className="belt-label"
                  style={{ top: `${50 - BELT.inner * tilt * 50 * aspect}%` }}
                  aria-hidden="true"
                >
                  Asteroid belt · more volunteering, events &amp; competitions
                </p>
                <span className="solar-sun" aria-hidden="true" />
                {PLANETS.map((planet, i) => (
                  <button
                    key={planet.id}
                    ref={(el) => (planetRefs.current[i] = el)}
                    type="button"
                    className={`solar-planet ${planet.id === visitingId ? 'is-selected' : ''}`}
                    style={{ '--s': SIZES[planet.look] }}
                    aria-label={`Travel to ${planet.planet}: ${planet.title}`}
                    aria-pressed={planet.id === visitingId}
                    tabIndex={visiting ? -1 : 0}
                    onClick={() => travel(planet.id)}
                  >
                    <span className="planet-fade">
                      <PlanetBody look={planet.look} />
                    </span>
                    <span className="planet-label" aria-hidden="true">
                      {planet.planet}
                    </span>
                  </button>
                ))}
              </div>
              {warp > 0 && <span key={warp} className="beyond-warp" aria-hidden="true" />}
            </div>

            {/* the visited planet as a real, turning sphere */}
            {globeOn && (
              <div className="beyond-globe" aria-hidden="true">
                {visiting?.look === 'aurum' && <span className="planet-ring ring-back" />}
                <div className="beyond-globe-ball">
                  <Globe
                    {...GLOBE[(visiting ?? PLANETS[0]).look]}
                    paused={!(visiting && arrived)}
                    onReady={() => setGlobeReady(true)}
                  />
                </div>
                {visiting?.look === 'aurum' && <span className="planet-ring ring-front" />}
              </div>
            )}

            {/* the lock-on reticle around the visited planet */}
            <span className="beyond-reticle" aria-hidden="true" />

            {visiting ? (
              <button type="button" className="beyond-back" onClick={() => goHome()}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
                System
              </button>
            ) : (
              <p className="beyond-hint mono-label" aria-hidden="true">
                Select a world to travel
              </p>
            )}
          </div>

          {/* the briefing: over the stage on wide screens, under it otherwise */}
          {visiting && (
            <div className="beyond-brief" aria-live="polite">
              <article className="mission-panel beyond-brief-card" key={visiting.id}>
                {visiting.photo && <BriefPhoto planet={visiting} />}
                <p className="mono-label">
                  Planet · {visiting.planet} · {String(index + 1).padStart(2, '0')}/
                  {String(PLANETS.length).padStart(2, '0')}
                </p>
                <h3 className="mt-2 text-xl font-bold leading-snug text-white md:text-2xl">{visiting.title}</h3>
                {(visiting.role || visiting.org || visiting.dates) && (
                  <p className="mt-1 text-sm text-white/65">
                    {[visiting.role, visiting.org, visiting.dates].filter(Boolean).join(' · ')}
                  </p>
                )}
                <p className="mt-5 leading-relaxed text-white/80">{visiting.description}</p>
                {visiting.highlights.length > 0 && (
                  <ul className="mission-list is-outcomes mt-5">
                    {visiting.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-7 flex justify-between gap-3">
                  <button type="button" className="tech-chip" onClick={() => step(-1)}>
                    ← Previous world
                  </button>
                  <button type="button" className="tech-chip" onClick={() => step(1)}>
                    Next world →
                  </button>
                </div>
              </article>
            </div>
          )}
        </div>

        {/* the same planets as a row of buttons: easy on phones and keyboards */}
        <div className="planet-picker" role="group" aria-label="Choose a planet">
          {PLANETS.map((planet) => (
            <button
              key={planet.id}
              type="button"
              className="mission-filter planet-chip"
              aria-pressed={planet.id === visitingId}
              onClick={() => travelFromPicker(planet.id)}
            >
              <PlanetBody look={planet.look} className="planet-chip-body" />
              {planet.planet}
            </button>
          ))}
        </div>
        <p className="beyond-note">
          The asteroid belt between the outer worlds: the many other volunteering, entrepreneurial
          events and competitions along the way.
        </p>
        <p className="beyond-credit">
          Planet maps:{' '}
          <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">
            Solar System Scope
          </a>
          , CC BY 4.0
        </p>
      </div>
    </section>
  )
}

export default Beyond
