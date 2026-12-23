import { useEffect, useRef } from 'react'
import Earth from './Earth'
import { useWheelLimit } from '../hooks/useWheelLimit'

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const lerp = (a, b, t) => a + (b - a) * t
const range = (q, start, end) => clamp((q - start) / (end - start))
const smoothstep = (t) => t * t * (3 - 2 * t)
// fades in over [a, b] and out over [c, d]
const inOut = (q, a, b, c, d) => smoothstep(range(q, a, b)) * (1 - smoothstep(range(q, c, d)))

// Scroll story, driven by q (0 = section top reaches the top of the screen,
// 1 = the end of the story; the hold comes after):
//   1. "Somewhere in a quiet arm of the Milky Way…"
//   2. a beam of sunlight with a tiny blue speck in it: "…on a pale blue dot…"
//   3. the speck grows into the Earth, which turns until Cambodia faces us and
//      a small light comes on there: "…calling Cambodia home."
//   4. the Earth moves aside (up on phones) and the bio appears.
const SCROLL_ROOM = 4.5 // pinned scroll length, in screen heights (more = each scroll step moves the story less)
// After the story, the finished bio stays pinned for this much more scroll
// (in screen heights), so it can be read without it sliding away; like the hero's.
const HOLD_ROOM = 1
// Pacing: the story glides toward the scroll position (EASE, per 60fps frame)
// and never plays faster than MAX_SPEED (story per second), so a fast flick
// still gives each line its moment.
const EASE = 0.1
const MAX_SPEED = 0.3
// While the story is pinned, the wheel's speed limit (useWheelLimit) keeps
// scrolling a little under the story's own top speed.
const DOT_SCALE = 0.014 // the Earth's size while it's still a speck
const HOME = { lon: 105, lat: 10 } // what faces us at the end: Cambodia (a little north of center)
const SPIN = 150 // degrees the Earth turns on its way to Cambodia
// The warp jump: while the speck grows into the Earth, stars streak past from
// the Earth's position, like a jump to light speed. It's tied to the scroll
// story (scrolling back reverses it), strongest mid-zoom.
const WARP = { start: 0.37, end: 0.63, stars: 240, distance: 2.6 }

// fixed random star field for the warp: a direction and a starting depth each
function makeWarpStars() {
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: WARP.stars }, () => {
    const angle = rand() * Math.PI * 2
    const spread = 0.04 + rand() * 0.5 // how far off-centre, as a share of the screen
    return { dx: Math.cos(angle) * spread, dy: Math.sin(angle) * spread, z: rand(), glow: 0.5 + rand() * 0.5 }
  })
}

function About() {
  const sectionRef = useRef(null)
  const sceneRef = useRef(null)
  const line1Ref = useRef(null)
  const line2Ref = useRef(null)
  const line3Ref = useRef(null)
  const beamRef = useRef(null)
  const dotRef = useRef(null)
  const earthRef = useRef(null)
  const bioRef = useRef(null)
  const warpRef = useRef(null)
  const earthControl = useRef({ lon: HOME.lon + SPIN, lat: 0, marker: 0 })
  useWheelLimit(sectionRef, 'pinned')

  useEffect(() => {
    const section = sectionRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let target = 0
    let current = 0
    let rafId = null
    let end = { x: 0, y: 0, scale: 1 }
    const warpCanvas = warpRef.current
    const warpCtx = warpCanvas.getContext('2d')
    const warpStars = makeWarpStars()
    let warpCenterY = 0.46
    let warpDrawn = false

    // where the Earth ends up (beside the bio, or above it on phones): CSS vars
    // on .about-scene, read once and again on resize
    function readSceneVars() {
      const style = getComputedStyle(sceneRef.current)
      end = {
        x: parseFloat(style.getPropertyValue('--earth-end-x')) || 0,
        y: parseFloat(style.getPropertyValue('--earth-end-y')) || 0,
        scale: parseFloat(style.getPropertyValue('--earth-end-scale')) || 1,
      }
      warpCenterY = (parseFloat(style.getPropertyValue('--earth-y')) || 46) / 100
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      warpCanvas.width = Math.round(sceneRef.current.clientWidth * dpr)
      warpCanvas.height = Math.round(sceneRef.current.clientHeight * dpr)
      warpDrawn = true // force a redraw at the new size
    }

    // stars fly toward us as the zoom runs; each is a streak from where it was
    // a moment ago to where it is now, longer the faster we go
    function drawWarp(q) {
      const span = range(q, WARP.start, WARP.end)
      const strength = Math.sin(Math.PI * span) // 0 at the ends, 1 mid-jump
      if (strength <= 0.001) {
        if (warpDrawn) warpCtx.clearRect(0, 0, warpCanvas.width, warpCanvas.height)
        warpDrawn = false
        return
      }
      const w = warpCanvas.width
      const h = warpCanvas.height
      const cx = w / 2
      const cy = h * warpCenterY
      const size = Math.max(w, h)
      const travel = smoothstep(span) * WARP.distance
      const tail = 0.05 + 0.22 * strength // streak length, in depth
      warpCtx.clearRect(0, 0, w, h)
      warpCtx.lineCap = 'round'
      for (const star of warpStars) {
        // depth goes 1 (far) -> 0 (here), then wraps back to far
        const z = 1 - ((((star.z + travel) % 1) + 1) % 1)
        if (z < 0.02) continue
        const far = Math.min(1, z + tail)
        const x1 = cx + (star.dx * size * 0.12) / z
        const y1 = cy + (star.dy * size * 0.12) / z
        const x0 = cx + (star.dx * size * 0.12) / far
        const y0 = cy + (star.dy * size * 0.12) / far
        const near = 1 - z
        warpCtx.globalAlpha = Math.min(1, strength * star.glow * (0.25 + near))
        warpCtx.strokeStyle = near > 0.7 ? '#ffffff' : 'rgb(204, 227, 237)'
        warpCtx.lineWidth = (0.6 + near * 1.8) * (w / sceneRef.current.clientWidth)
        warpCtx.beginPath()
        warpCtx.moveTo(x0, y0)
        warpCtx.lineTo(x1, y1)
        warpCtx.stroke()
      }
      warpCtx.globalAlpha = 1
      warpDrawn = true
    }

    function readTarget() {
      const rect = section.getBoundingClientRect()
      // the story plays over the pinned scroll minus the hold at the end
      const distance = rect.height - window.innerHeight * (1 + HOLD_ROOM)
      const scrolled = -rect.top
      target = distance > 0 ? (distance - scrolled < 1 ? 1 : clamp(scrolled / distance)) : 1
    }

    const fade = (el, o, rise = 0) => {
      el.style.opacity = o
      el.style.transform = rise ? `translateY(${(1 - o) * rise}px)` : ''
      el.style.visibility = o > 0.001 ? 'visible' : 'hidden'
    }

    function render(q) {
      const vw = window.innerWidth / 100
      const vh = window.innerHeight / 100

      // already showing as the section scrolls in, so it rises into view with it
      fade(line1Ref.current, inOut(q, -1, 0, 0.16, 0.21))
      fade(line2Ref.current, inOut(q, 0.25, 0.31, 0.37, 0.42), 14)
      fade(line3Ref.current, inOut(q, 0.58, 0.64, 0.7, 0.75), 14)
      fade(beamRef.current, inOut(q, 0.18, 0.28, 0.44, 0.56))
      fade(dotRef.current, inOut(q, 0.22, 0.3, 0.41, 0.47))

      // grow from a speck to full size; even-feeling zoom (each step multiplies)
      const grow = smoothstep(range(q, 0.4, 0.6))
      let scale = DOT_SCALE * Math.pow(1 / DOT_SCALE, grow)
      // then move aside for the bio
      const move = smoothstep(range(q, 0.68, 0.84))
      scale *= lerp(1, end.scale, move)
      const earth = earthRef.current
      earth.style.transform = `translate(${end.x * vw * move}px, ${end.y * vh * move}px) scale(${scale})`
      earth.style.opacity = smoothstep(range(q, 0.38, 0.44))

      // turn to Cambodia while growing, slowing as it arrives
      const spin = 1 - Math.pow(1 - range(q, 0.4, 0.64), 3)
      earthControl.current.lon = HOME.lon + SPIN * (1 - spin)
      earthControl.current.lat = HOME.lat * spin
      earthControl.current.marker = smoothstep(range(q, 0.6, 0.66))

      drawWarp(q)

      const bio = range(q, 0.74, 0.9)
      bioRef.current.style.visibility = bio > 0 ? 'visible' : 'hidden'
      bioRef.current.style.setProperty('--bio', bio)
    }

    let lastFrame = 0
    function tick(now) {
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 1 / 60
      lastFrame = now
      const maxStep = MAX_SPEED * dt
      const step = (target - current) * (1 - Math.pow(1 - EASE, dt * 60))
      current += clamp(step, -maxStep, maxStep)
      if (Math.abs(target - current) < 0.0005) current = target
      render(current)
      if (current === target) {
        rafId = null
        lastFrame = 0
      } else {
        rafId = requestAnimationFrame(tick)
      }
    }

    function onScroll() {
      readTarget()
      if (!rafId) rafId = requestAnimationFrame(tick)
    }

    function onResize() {
      readSceneVars()
      if (reduceMotion) {
        render(1)
        return
      }
      readTarget()
      render(current)
    }

    readSceneVars()
    if (reduceMotion) {
      // no pinned story: just the finished scene
      section.style.height = '100vh'
      render(1)
      window.addEventListener('resize', onResize)
      return () => window.removeEventListener('resize', onResize)
    }

    readTarget()
    current = target
    render(current)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative"
      style={{ height: `${(1 + SCROLL_ROOM + HOLD_ROOM) * 100}vh` }}
      aria-labelledby="about-heading"
    >
      <div ref={sceneRef} className="about-scene sticky top-0 h-screen overflow-hidden">
        {/* sunlight scattered in the camera, like the Voyager "Pale Blue Dot" photo */}
        <div ref={beamRef} className="about-beam" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div ref={dotRef} className="about-dot" aria-hidden="true" />

        <canvas ref={warpRef} className="about-warp" aria-hidden="true" />

        <div ref={earthRef} className="about-earth" aria-hidden="true">
          <Earth control={earthControl} />
        </div>

        <p ref={line1Ref} className="about-line about-line-1">
          Somewhere in a quiet arm of the Milky Way…
        </p>
        <p ref={line2Ref} className="about-line about-line-2">
          …on a pale blue dot…
        </p>
        <p ref={line3Ref} className="about-line about-line-3">
          …calling Cambodia home.
        </p>

        <div ref={bioRef} className="about-bio">
          <h2 id="about-heading" className="about-eyebrow" style={{ '--i': 0 }}>
            About Me
          </h2>
          <p className="about-hello" style={{ '--i': 1 }}>
            Hello, I'm Sodina.
          </p>
          <p className="about-text" style={{ '--i': 2 }}>
            I'm curious about almost everything: how things work, why people do what they do, what's
            out there past the stars. I don't have it all figured out, and I'm at peace with that.
            I'd rather keep asking good questions than pretend to have every answer.
          </p>
          <p className="about-text about-text-soft" style={{ '--i': 3 }}>
            Just one small speck in a very big universe, trying to make it a little better, one
            line of code at a time.
          </p>
          <dl className="about-facts" style={{ '--i': 4 }}>
            <div>
              <dt>Coordinates</dt>
              <dd>Cambodia</dd>
            </div>
            <div>
              <dt>Off-duty</dt>
              <dd>History and philosophy videos, and the odd game</dd>
            </div>
            <div>
              <dt>Fuelled by</dt>
              <dd>Coffee, hot pot and, of course, love</dd>
            </div>
            <div>
              <dt>Believes in</dt>
              <dd>Change, the only constant in the universe</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}

export default About
