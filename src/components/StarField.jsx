import { useEffect, useRef } from 'react'

const rand = (min, max) => min + Math.random() * (max - min)
// roughly bell-shaped random number in about -1..1 (most values near 0)
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (t) => t * t * (3 - 2 * t)

// ---- Tuning ----
const STAR_COUNT = 200
const MILKY_WAY_ANGLE = -22 // degrees; the band rises toward the right
const METEOR_EVERY = [3, 8] // seconds between small shooting stars (random in range)
const TRAVELER_FIRST = [8, 15] // seconds before the first satellite/plane
const TRAVELER_EVERY = [25, 50] // seconds between satellites/planes after that
// Deep space (once the hero has scrolled away)
const SUPERNOVA_FIRST = [3, 7] // seconds after entering deep space
const SUPERNOVA_EVERY = [14, 28] // seconds between supernovae
const SUPERNOVA_LIFE = 8 // seconds from flare to gone
const SPACE_FADE = 1.2 // how quickly the sky crossfades between the two views (per second)

function StarField() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let stars = []
    let milkyWay = null // pre-rendered band, redrawn only on resize
    // Scroll position the sky follows. The hero removes its intro scroll room once
    // it has played (see lock() in Hero.jsx), jumping scrollY back by that much;
    // adding it back here keeps the sky from jumping with it.
    let skipped = 0
    let scrollY = 0
    let rafId
    let lastNow = 0
    let time = 0 // our own clock in seconds; pauses while the tab is hidden

    let meteors = []
    let nextMeteor = rand(...METEOR_EVERY) * 0.5
    let traveler = null
    let nextTraveler = rand(...TRAVELER_FIRST)

    // Two skies. Over the hero we're on the ground: stars twinkle (that's the
    // atmosphere), with shooting stars, satellites and planes. Past it we're out
    // in space: no twinkle and none of those, but distant galaxies, nebulae, a
    // pulsar and the occasional supernova. `space` crossfades 0 (ground) -> 1.
    const hero = document.getElementById('home')
    let space = 0
    let galaxies = []
    let nebulae = []
    let pulsar = null
    let nova = null
    let nextNova = Infinity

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
      buildDeepSpace(canvas.width, canvas.height)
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

    // Distant galaxies, nebulae and a pulsar, placed once per resize. Each sits
    // at a slow parallax depth (they're very far away) and wraps like the stars.
    function buildDeepSpace(w, h) {
      const unit = Math.min(w, h) / 900
      // near the left and right edges (the middle is where the content is),
      // staggered in height; the small elliptical one goes on the less busy side
      const left = Math.random() < 0.5
      const edge = (onLeft) => (onLeft ? rand(0.04, 0.24) : rand(0.76, 0.96)) * w
      galaxies = [
        { kind: 'spiral', x: edge(left), y: rand(0.12, 0.4) * h, size: rand(90, 150) },
        { kind: 'spiral', x: edge(!left), y: rand(0.55, 0.85) * h, size: rand(80, 130) },
        { kind: 'elliptical', x: edge(left), y: rand(0.62, 0.9) * h, size: rand(40, 60) },
      ].map((gx) => ({
        sprite: buildGalaxy(gx.kind, Math.round(gx.size * unit) * 2),
        x: gx.x,
        y: gx.y,
        depth: rand(0.02, 0.05),
        alpha: gx.kind === 'elliptical' ? rand(0.3, 0.42) : rand(0.45, 0.7),
      }))
      const big = Math.max(w, h) * 0.55
      nebulae = [
        { sprite: buildNebula(big, ['120, 70, 190', '70, 150, 210', '190, 80, 150']), x: w * 0.82, y: h * 0.25 },
        { sprite: buildNebula(big * 0.8, ['60, 170, 190', '110, 80, 200']), x: w * 0.15, y: h * 0.78 },
      ].map((n) => ({ ...n, depth: 0.015, phase: rand(0, Math.PI * 2) }))
      pulsar = { x: rand(0.6, 0.9) * w, y: rand(0.55, 0.85) * h, depth: 0.05 }
    }

    function buildGalaxy(kind, size) {
      const layer = document.createElement('canvas')
      layer.width = size
      layer.height = size
      const g = layer.getContext('2d')
      g.translate(size / 2, size / 2)
      g.rotate(rand(0, Math.PI))
      g.globalCompositeOperation = 'lighter'
      const r = size * 0.45
      if (kind === 'spiral') {
        g.scale(1, rand(0.32, 0.65)) // seen at a tilt
        const disk = g.createRadialGradient(0, 0, 0, 0, 0, r)
        disk.addColorStop(0, 'rgba(170, 185, 255, 0.16)')
        disk.addColorStop(1, 'rgba(170, 185, 255, 0)')
        g.fillStyle = disk
        g.fillRect(-r, -r, r * 2, r * 2)
        // two arms of scattered stars, winding outward
        for (let i = 0; i < 1400; i++) {
          const t = Math.random() ** 0.8
          const d = t * r
          const angle = (i % 2) * Math.PI + t * 7.5 + gauss() * 0.45
          const warm = t < 0.25
          g.fillStyle = `rgba(${warm ? '255, 226, 190' : '185, 205, 255'}, ${(1 - t) * 0.55})`
          g.fillRect(Math.cos(angle) * d, Math.sin(angle) * d, 1, 1)
        }
      } else {
        g.scale(1, rand(0.5, 0.8))
      }
      const core = g.createRadialGradient(0, 0, 0, 0, 0, kind === 'spiral' ? r * 0.28 : r)
      core.addColorStop(0, 'rgba(255, 238, 212, 0.9)')
      core.addColorStop(kind === 'spiral' ? 0.4 : 0.15, 'rgba(255, 226, 190, 0.35)')
      core.addColorStop(1, 'rgba(255, 226, 190, 0)')
      g.fillStyle = core
      g.fillRect(-r, -r, r * 2, r * 2)
      return layer
    }

    // a soft cloud of a few colors, built from many faint blobs
    function buildNebula(size, colors) {
      const layer = document.createElement('canvas')
      layer.width = size
      layer.height = size
      const n = layer.getContext('2d')
      n.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 46; i++) {
        const x = size / 2 + gauss() * size * 0.28
        const y = size / 2 + gauss() * size * 0.2
        const r = size * rand(0.08, 0.24)
        const rgb = colors[i % colors.length]
        const g = n.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, `rgba(${rgb}, 0.03)`)
        g.addColorStop(1, `rgba(${rgb}, 0)`)
        n.fillStyle = g
        n.fillRect(x - r, y - r, r * 2, r * 2)
      }
      return layer
    }

    // where something at a parallax depth sits on screen, wrapping vertically
    // with a margin so big things don't pop at the edges
    function skyY(y0, depth, margin) {
      const span = canvas.height + margin * 2
      const y = (((y0 + margin - scrollY * depth) % span) + span) % span
      return y - margin
    }

    function drawDeepSpace(dt) {
      if (space <= 0.001) return
      for (const n of nebulae) {
        const breathe = 0.65 + 0.2 * Math.sin(time * 0.12 + n.phase)
        ctx.globalAlpha = space * breathe
        const size = n.sprite.width
        ctx.drawImage(n.sprite, n.x - size / 2, skyY(n.y, n.depth, size / 2) - size / 2)
      }
      for (const gx of galaxies) {
        ctx.globalAlpha = space * gx.alpha
        const size = gx.sprite.width
        ctx.drawImage(gx.sprite, gx.x - size / 2, skyY(gx.y, gx.depth, size / 2) - size / 2)
      }

      // pulsar: a steady faint star with a quick regular flash
      const py = skyY(pulsar.y, pulsar.depth, 20)
      const phase = (time * 1.4) % 1
      const flash = phase < 0.1 ? 1 - phase / 0.1 : 0
      ctx.globalAlpha = space * (0.35 + 0.65 * flash)
      ctx.fillStyle = '#dbeafe'
      ctx.beginPath()
      ctx.arc(pulsar.x, py, 1.3, 0, Math.PI * 2)
      ctx.fill()
      if (flash > 0) {
        const glow = ctx.createRadialGradient(pulsar.x, py, 0, pulsar.x, py, 9)
        glow.addColorStop(0, `rgba(190, 220, 255, ${0.5 * flash * space})`)
        glow.addColorStop(1, 'rgba(190, 220, 255, 0)')
        ctx.globalAlpha = 1
        ctx.fillStyle = glow
        ctx.fillRect(pulsar.x - 9, py - 9, 18, 18)
      }

      drawNova(dt)
    }

    // Supernova: a star flares to many times its brightness in a moment, then
    // fades over several seconds while a glowing shell expands from it.
    function spawnNova() {
      const w = canvas.width
      const h = canvas.height
      const x = (Math.random() < 0.5 ? rand(0.05, 0.3) : rand(0.7, 0.95)) * w // keep clear of the middle
      const screenY = rand(0.12, 0.88) * h
      const depth = 0.05
      nova = { x, y: screenY + scrollY * depth, depth, age: 0 }
    }

    function drawNova(dt) {
      if (!nova) return
      const n = nova
      n.age += dt
      if (n.age >= SUPERNOVA_LIFE) {
        nova = null
        nextNova = time + rand(...SUPERNOVA_EVERY)
        return
      }
      const t = n.age
      const y = n.y - scrollY * n.depth
      const peak = 0.35
      const bright = t < peak ? t / peak : Math.exp(-(t - peak) / 1.5)
      const fadeOut = 1 - smooth(clamp01((t - SUPERNOVA_LIFE + 2) / 2)) // last 2s
      const a = space * fadeOut

      // expanding shell of glowing gas: a soft cyan band shading to pink at its
      // outer edge, thickening as it spreads
      const shell = 4 + 70 * (1 - Math.exp(-t / 2.2))
      const shellAlpha = 0.32 * Math.min(1, t / 0.6) * (1 - t / SUPERNOVA_LIFE) * a
      const outer = shell * 1.35
      const band = Math.max(0.12, 0.3 * Math.min(1, t / 3)) // band width, as a share of the radius
      const at = (k) => clamp01((shell * k) / outer)
      const ring = ctx.createRadialGradient(n.x, y, 0, n.x, y, outer)
      ring.addColorStop(0, 'rgba(140, 225, 255, 0)')
      ring.addColorStop(at(1 - band), 'rgba(140, 225, 255, 0)')
      ring.addColorStop(at(1 - band * 0.25), `rgba(140, 225, 255, ${shellAlpha * 0.5})`)
      ring.addColorStop(at(1), `rgba(170, 225, 255, ${shellAlpha})`)
      ring.addColorStop(at(1 + band * 0.4), `rgba(255, 150, 205, ${shellAlpha * 0.45})`)
      ring.addColorStop(1, 'rgba(255, 150, 205, 0)')
      ctx.globalAlpha = 1
      ctx.fillStyle = ring
      ctx.fillRect(n.x - outer, y - outer, outer * 2, outer * 2)

      // glow and core
      const glowR = 8 + 24 * bright
      const glow = ctx.createRadialGradient(n.x, y, 0, n.x, y, glowR)
      glow.addColorStop(0, `rgba(235, 242, 255, ${0.85 * bright * a})`)
      glow.addColorStop(0.3, `rgba(170, 210, 255, ${0.35 * bright * a})`)
      glow.addColorStop(1, 'rgba(170, 210, 255, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(n.x - glowR, y - glowR, glowR * 2, glowR * 2)

      // four thin light spikes at the peak
      const spike = 36 * bright
      if (spike > 2) {
        ctx.lineWidth = 1
        ctx.strokeStyle = `rgba(235, 242, 255, ${0.55 * bright * a})`
        ctx.beginPath()
        ctx.moveTo(n.x - spike, y)
        ctx.lineTo(n.x + spike, y)
        ctx.moveTo(n.x, y - spike)
        ctx.lineTo(n.x, y + spike)
        ctx.stroke()
      }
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
        g.addColorStop(1, `rgba(226, 240, 255, ${0.85 * alpha * (1 - space)})`)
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
      const edgeFade = Math.min(1, t / 0.08, (1 - t) / 0.08) * (1 - space)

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
      // read every frame (no layout cost), so the jump and its correction land together
      scrollY = reduceMotion ? 0 : window.scrollY + skipped

      // Milky Way barely drifts with scroll (it's the farthest thing in the sky)
      ctx.globalAlpha = 1
      ctx.drawImage(milkyWay, 0, -scrollY * 0.03)

      if (!reduceMotion) {
        // ground view while the hero is on screen, deep space once it has mostly gone
        const inSpace = hero ? hero.getBoundingClientRect().bottom < canvas.height * 0.35 : false
        space += ((inSpace ? 1 : 0) - space) * Math.min(1, dt * SPACE_FADE * 3)
        if (Math.abs((inSpace ? 1 : 0) - space) < 0.002) space = inSpace ? 1 : 0
        drawDeepSpace(dt)
      }

      ctx.fillStyle = '#e2e8f0'
      stars.forEach((s) => {
        const parallaxY = (s.y - scrollY * s.depth) % canvas.height
        const y = parallaxY < 0 ? parallaxY + canvas.height : parallaxY

        const twinkle = reduceMotion ? 0 : Math.sin(time * s.twinkleSpeed + s.twinklePhase)
        // twinkling comes from Earth's air: it calms down out in space
        const alpha = s.baseAlpha + twinkle * 0.3 * (1 - 0.8 * space)

        ctx.globalAlpha = Math.max(0.1, Math.min(1, alpha))
        ctx.beginPath()
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2)
        ctx.fill()
      })

      if (reduceMotion) return

      // ground-view events only start while we're on the ground
      const onGround = space < 0.3
      if (time >= nextMeteor) {
        if (onGround) spawnMeteor()
        nextMeteor = time + rand(...METEOR_EVERY)
      }
      if (!traveler && time >= nextTraveler) {
        if (onGround) spawnTraveler()
        else nextTraveler = time + rand(...TRAVELER_EVERY)
      }

      // supernovae only out in space; the first comes a few seconds after arriving
      if (space < 0.2) nextNova = time + rand(...SUPERNOVA_FIRST)
      else if (!nova && space > 0.85 && time >= nextNova) spawnNova()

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

    function onHeroLock(e) {
      skipped += e.detail.removed
    }

    resize()
    window.addEventListener('resize', resize)
    if (!reduceMotion) {
      window.addEventListener('hero-lock', onHeroLock)
      rafId = requestAnimationFrame(animate)
    }

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('hero-lock', onHeroLock)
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
