import { useEffect, useRef } from 'react'

const rand = (min, max) => min + Math.random() * (max - min)
// roughly bell-shaped random number in about -1..1 (most values near 0)
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5

// ---- Tuning ----
const STAR_COUNT = 200
const MILKY_WAY_ANGLE = -22 // degrees; the band rises toward the right
const METEOR_EVERY = [3, 8] // seconds between small shooting stars (random in range)
const TRAVELER_FIRST = [8, 15] // seconds before the first satellite/plane
const TRAVELER_EVERY = [25, 50] // seconds between satellites/planes after that

function StarField() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let stars = []
    let milkyWay = null // pre-rendered band, redrawn only on resize
    let scrollY = window.scrollY
    let rafId
    let lastNow = 0
    let time = 0 // our own clock in seconds; pauses while the tab is hidden

    let meteors = []
    let nextMeteor = rand(...METEOR_EVERY) * 0.5
    let traveler = null
    let nextTraveler = rand(...TRAVELER_FIRST)

    function resize() {
      // match the canvas to the viewport so stars aren't stretched
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      stars = Array.from({ length: STAR_COUNT }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.5 + 0.3,
        depth: Math.random() * 0.5 + 0.1,             // 0.1 = far/slow, 0.6 = close/fast
        twinkleSpeed: Math.random() * 1.2 + 0.3,      // how fast it pulses
        twinklePhase: Math.random() * Math.PI * 2,    // offsets so they're not synced
        baseAlpha: Math.random() * 0.4 + 0.3,         // average brightness
      }))
      milkyWay = buildMilkyWay(canvas.width, canvas.height)
      // with reduced motion there's no animation loop, so redraw once here
      if (reduceMotion) draw()
    }

    // A faint diagonal band: soft blue/purple haze, a darker dust lane down the
    // middle, and a dense sprinkle of tiny dim stars.
    function buildMilkyWay(w, h) {
      const layer = document.createElement('canvas')
      layer.width = w
      layer.height = h
      const m = layer.getContext('2d')
      const length = Math.hypot(w, h)
      const half = Math.min(w, h) * 0.13 // half-thickness of the band

      m.translate(w * 0.5, h * 0.45)
      m.rotate((MILKY_WAY_ANGLE * Math.PI) / 180)

      // haze clouds
      m.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 70; i++) {
        const x = (Math.random() - 0.5) * length
        const y = gauss() * half * 0.6
        const r = half * rand(0.5, 1.6)
        const purple = Math.random() < 0.35
        const rgb = purple ? '140, 90, 200' : '170, 185, 255'
        const a = purple ? 0.035 : 0.03
        const g = m.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, `rgba(${rgb}, ${a})`)
        g.addColorStop(1, `rgba(${rgb}, 0)`)
        m.fillStyle = g
        m.fillRect(x - r, y - r, r * 2, r * 2)
      }

      // dust lane: carve a patchy darker streak through the haze
      m.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 28; i++) {
        const x = (Math.random() - 0.5) * length
        const y = gauss() * half * 0.15 + half * 0.05
        const r = half * rand(0.2, 0.5)
        const g = m.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, 'rgba(0, 0, 0, 0.3)')
        g.addColorStop(1, 'rgba(0, 0, 0, 0)')
        m.fillStyle = g
        m.fillRect(x - r, y - r, r * 2, r * 2)
      }

      // dense tiny stars, thickest along the middle of the band
      m.globalCompositeOperation = 'source-over'
      const count = Math.round(length * 1.1)
      for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * length
        const y = gauss() * half * 0.8
        const s = rand(0.4, 1.3)
        m.fillStyle = `rgba(226, 232, 240, ${rand(0.12, 0.5)})`
        m.fillRect(x, y, s, s)
      }
      return layer
    }

    function spawnMeteor() {
      const w = canvas.width
      const h = canvas.height
      // mostly falling down-left like the hero comet, sometimes down-right
      const angle = ((Math.random() < 0.7 ? rand(140, 165) : rand(15, 40)) * Math.PI) / 180
      const speed = rand(650, 1000)
      meteors.push({
        x: rand(0.1, 0.9) * w,
        y: rand(0.04, 0.45) * h,
        dx: Math.cos(angle),
        dy: Math.sin(angle),
        speed,
        length: rand(50, 110),
        life: rand(0.45, 0.8),
        age: 0,
      })
    }

    function spawnTraveler() {
      const w = canvas.width
      const h = canvas.height
      const type = Math.random() < 0.5 ? 'satellite' : 'plane'
      const leftToRight = Math.random() < 0.5
      const y0 = rand(0.06, 0.35) * h
      traveler = {
        type,
        x0: leftToRight ? -20 : w + 20,
        x1: leftToRight ? w + 20 : -20,
        y0,
        y1: y0 + rand(-0.08, 0.08) * h,
        duration: type === 'satellite' ? rand(28, 40) : rand(40, 55),
        age: 0,
      }
    }

    function drawMeteors(dt) {
      meteors = meteors.filter((m) => (m.age += dt) < m.life)
      for (const m of meteors) {
        const t = m.age / m.life
        const alpha = Math.sin(Math.PI * t) // fade in, then out
        const hx = m.x + m.dx * m.speed * m.age
        const hy = m.y + m.dy * m.speed * m.age
        const tail = m.length * Math.min(1, t * 3) // trail grows as it gets going
        const tx = hx - m.dx * tail
        const ty = hy - m.dy * tail
        const g = ctx.createLinearGradient(tx, ty, hx, hy)
        g.addColorStop(0, 'rgba(226, 240, 255, 0)')
        g.addColorStop(1, `rgba(226, 240, 255, ${0.85 * alpha})`)
        ctx.globalAlpha = 1
        ctx.strokeStyle = g
        ctx.lineWidth = 1.2
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(hx, hy)
        ctx.stroke()
      }
    }

    function drawTraveler(dt) {
      if (!traveler) return
      const tr = traveler
      tr.age += dt
      const t = tr.age / tr.duration
      if (t >= 1) {
        traveler = null
        nextTraveler = time + rand(...TRAVELER_EVERY)
        return
      }
      const x = tr.x0 + (tr.x1 - tr.x0) * t
      const y = tr.y0 + (tr.y1 - tr.y0) * t
      const edgeFade = Math.min(1, t / 0.08, (1 - t) / 0.08)

      if (tr.type === 'satellite') {
        // steady, slightly brighter than most stars
        ctx.globalAlpha = 0.8 * edgeFade
        ctx.fillStyle = '#f1f5f9'
        ctx.beginPath()
        ctx.arc(x, y, 1.1, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // plane: dim steady white light with a blinking red one just behind it
        const back = tr.x1 > tr.x0 ? -3 : 3
        ctx.globalAlpha = 0.7 * edgeFade
        ctx.fillStyle = '#f8fafc'
        ctx.beginPath()
        ctx.arc(x, y, 0.9, 0, Math.PI * 2)
        ctx.fill()
        if (tr.age % 1.1 < 0.13) {
          ctx.globalAlpha = 0.95 * edgeFade
          ctx.fillStyle = '#f87171'
          ctx.beginPath()
          ctx.arc(x + back, y + 0.5, 1.2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    function draw(dt = 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Milky Way barely drifts with scroll (it's the farthest thing in the sky)
      ctx.globalAlpha = 1
      ctx.drawImage(milkyWay, 0, -scrollY * 0.03)

      ctx.fillStyle = '#e2e8f0'
      stars.forEach((s) => {
        const parallaxY = (s.y - scrollY * s.depth) % canvas.height
        const y = parallaxY < 0 ? parallaxY + canvas.height : parallaxY

        const twinkle = reduceMotion ? 0 : Math.sin(time * s.twinkleSpeed + s.twinklePhase)
        const alpha = s.baseAlpha + twinkle * 0.3

        ctx.globalAlpha = Math.max(0.1, Math.min(1, alpha))
        ctx.beginPath()
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2)
        ctx.fill()
      })

      if (reduceMotion) return

      if (time >= nextMeteor) {
        spawnMeteor()
        nextMeteor = time + rand(...METEOR_EVERY)
      }
      if (!traveler && time >= nextTraveler) spawnTraveler()

      drawTraveler(dt)
      drawMeteors(dt)
    }

    function animate(now) {
      // cap the step so nothing jumps after the tab was in the background
      const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.1) : 0
      lastNow = now
      time += dt
      draw(dt)
      rafId = requestAnimationFrame(animate)
    }

    function handleScroll() {
      scrollY = window.scrollY
    }

    if (reduceMotion) scrollY = 0 // static sky, no parallax
    resize()
    window.addEventListener('resize', resize)
    if (!reduceMotion) {
      window.addEventListener('scroll', handleScroll, { passive: true })
      rafId = requestAnimationFrame(animate)
    }

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed top-0 left-0 w-full h-full -z-10 pointer-events-none"
    />
  )
}

export default StarField
