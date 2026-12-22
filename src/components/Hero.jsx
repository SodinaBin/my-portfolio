import { useEffect, useRef } from 'react'
import mountainImg from '../assets/images/resource/Mountain_Fg.png'
import lakeImg from '../assets/images/resource/Lake_Fg.png'
import cometImg from '../assets/images/resource/comet.png'
import Moon from './Moon'

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
// progress of p through [start, end], as 0..1
const range = (p, start, end) => clamp((p - start) / (end - start))
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (t) => t * t * (3 - 2 * t)

// Direction the comet's head points in comet.png (tail up-right, head down-left)
const COMET_IMAGE_ANGLE = 180 - 17.7

// Scroll tuning: everything is driven by p (0 = top of page, 1 = end of the hero)
// How far below its final spot the name starts, in viewport heights, comes
// from --name-rise on .hero-scene (index.css), since phones need a longer rise.
const MOON_DROP = 0.35 // how far above its final spot the moon starts, in viewport heights
const NAME_DONE_AT = 0.85 // name + moon finish here, then the button/navbar settle in

function Hero() {
  const sectionRef = useRef(null)
  const mountainRef = useRef(null)
  const lakeRef = useRef(null)
  const nameRef = useRef(null)
  const moonRef = useRef(null)
  const cometRef = useRef(null)
  const ctaRef = useRef(null)
  const sceneRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    const root = document.documentElement
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let target = 0
    let current = 0
    let rafId = null
    let lastFrame = 0

    // The comet only ever moves forward. It follows the scroll down; if you scroll
    // back up mid-flight it finishes its pass on its own instead of reversing, then
    // stays gone until you're back at the top, where it resets off-screen.
    let cometP = 0
    let cometFlyingOut = false
    const COMET_FLY_OUT_SPEED = 0.5 // progress per second while finishing on its own

    function updateComet(p, dt) {
      if (p <= 0.02 && !cometFlyingOut) {
        cometP = p // back at the top: reset (the comet is still off-screen up here)
      } else if (cometFlyingOut) {
        cometP = Math.min(1, cometP + dt * COMET_FLY_OUT_SPEED)
        if (cometP === 1) cometFlyingOut = false
      } else if (p >= cometP) {
        cometP = p
      } else if (cometP < 1) {
        cometFlyingOut = true // scrolling back up: keep going forward instead
      }
    }

    let nameRise = 0.5
    function readNameRise() {
      nameRise = parseFloat(getComputedStyle(sceneRef.current).getPropertyValue('--name-rise')) || 0.5
    }
    readNameRise()

    function readTarget() {
      const rect = section.getBoundingClientRect()
      const distance = rect.height - window.innerHeight
      target = distance > 0 ? clamp(-rect.top / distance) : 1
    }

    function render(p, dt = 0) {
      const vw = window.innerWidth
      const vh = window.innerHeight

      // Camera zooms out: the lake is closer, so it shrinks more than the mountains.
      // Each layer zooms around a point on itself (see their origin-[] classes), so
      // the two keep the mockup's arrangement on any screen shape.
      mountainRef.current.style.scale = lerp(1.21, 1, p)
      lakeRef.current.style.scale = lerp(1.27, 1, p)

      // Name rises from behind the mountains; the moon (inside the name)
      // drops from above the screen and lands in the "O" slot
      const t = smoothstep(range(p, 0, NAME_DONE_AT))
      const nameShift = (1 - t) * nameRise * vh
      nameRef.current.style.transform = `translateY(${nameShift}px)`
      moonRef.current.style.transform = `translateY(${-nameShift - (1 - t) * MOON_DROP * vh}px)`

      // Comet: drops in through the top edge on the right, exits past the left edge.
      // Path and pacing (fast at first, then slowing) were picked so it never
      // lines up with the falling moon or the empty "O" slot, on desktop or phone.
      // It starts fully above the screen, so it's hidden at the top of the page.
      updateComet(p, dt)
      const comet = cometRef.current
      const cw = comet.offsetWidth
      const ch = comet.offsetHeight
      const startX = vw * 0.7
      const startY = -ch * 1.5
      const endX = -cw * 1.2
      const endY = vh * 0.3
      const q = cometP ** 0.6
      const travelAngle = (Math.atan2(endY - startY, endX - startX) * 180) / Math.PI
      comet.style.transform =
        `translate(${lerp(startX, endX, q)}px, ${lerp(startY, endY, q)}px) ` +
        `rotate(${travelAngle - COMET_IMAGE_ANGLE}deg)`

      ctaRef.current.style.opacity = range(p, NAME_DONE_AT, 1)
      ctaRef.current.style.pointerEvents = p > NAME_DONE_AT ? 'auto' : 'none'

      // Navbar reads these (see .site-nav in index.css)
      const navOpacity = range(p, 0.7, 1)
      root.style.setProperty('--nav-opacity', navOpacity)
      root.toggleAttribute('data-nav-hidden', navOpacity < 0.05)
    }

    // Ease toward the scroll position so wheel steps feel smooth
    // (keeps running while the comet finishes a pass on its own)
    function tick(now) {
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0
      lastFrame = now
      current += (target - current) * 0.15
      if (Math.abs(target - current) < 0.0005) current = target
      render(current, dt)
      if (current === target && !cometFlyingOut) {
        rafId = null
        lastFrame = 0
      } else {
        rafId = requestAnimationFrame(tick)
      }
    }

    // Lock after the first full play: once the intro has finished, the hero stays
    // in its finished state for the rest of the visit (a reload plays it again).
    // The scroll room the animation used is removed and the scroll position is
    // shifted by the same amount in the same moment, so nothing visibly moves.
    // We wait for scrolling to pause first so an in-progress scroll (like the
    // smooth scroll from the Explore link) isn't interrupted.
    let locked = false
    let lockTimer = null

    function scheduleLock() {
      clearTimeout(lockTimer)
      if (target >= 1) lockTimer = setTimeout(lock, 200)
    }

    function lock() {
      readTarget()
      if (locked || target < 1) return
      // still easing into the end state (or the comet is finishing a pass): wait,
      // so locking doesn't snap anything
      if (current < 1 || cometFlyingOut) {
        lockTimer = setTimeout(lock, 100)
        return
      }
      locked = true
      cancelAnimationFrame(rafId)
      rafId = null
      window.removeEventListener('scroll', onScroll)

      current = 1
      cometFlyingOut = false
      render(1)

      const removed = section.offsetHeight - window.innerHeight
      const y = window.scrollY
      section.style.height = '100vh'
      window.scrollTo({ top: Math.max(0, y - removed), behavior: 'instant' })
    }

    function onScroll() {
      readTarget()
      if (!rafId) rafId = requestAnimationFrame(tick)
      scheduleLock()
    }

    function onResize() {
      readNameRise()
      if (locked) {
        render(1)
        return
      }
      readTarget()
      render(current)
      if (cometFlyingOut && !rafId) rafId = requestAnimationFrame(tick)
    }

    function cleanup() {
      cancelAnimationFrame(rafId)
      clearTimeout(lockTimer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      root.style.removeProperty('--nav-opacity')
      root.removeAttribute('data-nav-hidden')
    }

    if (reduceMotion) {
      // Show the finished scene, no scroll room, and skip all motion
      cometRef.current.style.display = 'none'
      locked = true
      section.style.height = '100vh'
      render(1)
      window.addEventListener('resize', onResize)
      return cleanup
    }

    readTarget()
    current = target
    render(current)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    scheduleLock() // e.g. the page was reloaded while scrolled past the hero

    return cleanup
  }, [])

  return (
    // Tall section = scroll room; the inner scene stays pinned while it plays
    <section id="home" ref={sectionRef} className="relative h-[220vh]">
      <div ref={sceneRef} className="hero-scene sticky top-0 h-screen overflow-hidden">
        {/* faint purple milky-way haze behind the peaks */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_62%_42%,rgba(126,58,150,0.14),transparent_55%)]" />

        <img
          ref={cometRef}
          src={cometImg}
          alt=""
          draggable="false"
          className="absolute left-0 top-0 w-[clamp(90px,11vw,210px)] max-w-none select-none will-change-transform"
        />

        {/* Name + tagline: sits behind the mountains so they can hide it */}
        <div
          ref={nameRef}
          className="absolute inset-x-0 top-(--name-top) flex flex-col items-center px-6 text-center will-change-transform"
        >
          <h1 className="hero-name" aria-label="Sodina">
            <span aria-hidden="true">S</span>
            <span className="moon-slot" aria-hidden="true">
              <span ref={moonRef} className="moon-body will-change-transform">
                <Moon />
              </span>
            </span>
            <span aria-hidden="true">DINA</span>
          </h1>
          <p className="mt-[2.5vh] max-w-[28rem] text-[clamp(0.95rem,0.55rem+0.9vh,1.15rem)] font-medium leading-snug text-white">
            Engineering software with precision and style, one elegant solution at a time.
          </p>
        </div>

        {/* Landscape, sized per layer (the sizes are in .hero-scene in index.css):
            - mountains: at least full width, and tall (175vh wide) so the peaks feel big;
              --mtn-top sets where their tops sit. Zooms around a point just below the peaks.
            - lake: sized by screen height (150vh wide) to keep the mockup's proportions,
              pinned by its shoreline (~78% down the image) at --shore. Its sides fade out
              (see .lake-layer) for windows wider than it. Zooms around its middle. */}
        <img
          ref={mountainRef}
          src={mountainImg}
          alt=""
          draggable="false"
          className="mountain-layer absolute left-1/2 top-(--mtn-top) w-(--mtn-w) max-w-none origin-[50%_22.6%] -translate-x-1/2 select-none will-change-transform"
        />

        <img
          ref={lakeRef}
          src={lakeImg}
          alt=""
          draggable="false"
          className="lake-layer absolute bottom-[calc(100%-var(--shore))] left-1/2 w-(--lake-w) max-w-none origin-[50%_52%] -translate-x-1/2 translate-y-[22%] select-none will-change-transform"
        />

        {/* only shown on wide windows (see index.css): darkens the sides */}
        <div className="hero-vignette pointer-events-none absolute inset-0 hidden" />

        {/* Scroll cue: a little star falls down a thin line and lands on the lake
            with a ripple (animation in index.css). Clicking it goes to About Me. */}
        <a
          ref={ctaRef}
          href="#about"
          aria-label="Scroll to About Me"
          className="scroll-cue absolute bottom-[3vh] left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 px-6 pt-2 text-[0.7rem] font-medium uppercase tracking-[0.35em] text-white/75 opacity-0 transition-colors hover:text-white"
        >
          <span className="pl-[0.35em]">Explore</span>
          <span className="scroll-cue-track" aria-hidden="true">
            <span className="scroll-cue-star" />
          </span>
          <span className="scroll-cue-ripple" aria-hidden="true" />
        </a>
      </div>
    </section>
  )
}

export default Hero
