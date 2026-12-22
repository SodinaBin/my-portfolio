import { useEffect, useRef } from 'react'
import mountainImg from '../assets/images/resource/Mountain_Fg.png'
import lakeImg from '../assets/images/resource/Lake_Fg.png'
import moonImg from '../assets/images/resource/Moon.png'
import cometImg from '../assets/images/resource/comet.png'

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
// progress of p through [start, end], as 0..1
const range = (p, start, end) => clamp((p - start) / (end - start))
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (t) => t * t * (3 - 2 * t)

// Direction the comet's head points in comet.png (tail up-right, head down-left)
const COMET_IMAGE_ANGLE = 180 - 17.7

// Scroll tuning: everything is driven by p (0 = top of page, 1 = end of the hero)
const NAME_RISE = 0.5 // how far below its final spot the name starts, in viewport heights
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

  useEffect(() => {
    const section = sectionRef.current
    const root = document.documentElement
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let target = 0
    let current = 0
    let rafId = null

    function readTarget() {
      const rect = section.getBoundingClientRect()
      const distance = rect.height - window.innerHeight
      target = distance > 0 ? clamp(-rect.top / distance) : 1
    }

    function render(p) {
      const vw = window.innerWidth
      const vh = window.innerHeight

      // Camera zooms out: the lake is closer, so it moves more than the mountains
      mountainRef.current.style.transform = `scale(${lerp(1.21, 1, p)})`
      lakeRef.current.style.transform = `scale(${lerp(1.27, 1, p)})`

      // Name rises from behind the mountains; the moon (inside the name)
      // drops from above the screen and lands in the "O" slot
      const t = smoothstep(range(p, 0, NAME_DONE_AT))
      const nameShift = (1 - t) * NAME_RISE * vh
      nameRef.current.style.transform = `translateY(${nameShift}px)`
      moonRef.current.style.transform = `translateY(${-nameShift - (1 - t) * MOON_DROP * vh}px)`

      // Comet: drops in through the top edge on the right, exits past the left edge.
      // Path and pacing (fast at first, then slowing) were picked so it never
      // lines up with the falling moon or the empty "O" slot, on desktop or phone.
      const comet = cometRef.current
      const cw = comet.offsetWidth
      const ch = comet.offsetHeight
      const startX = vw * 0.7
      const startY = -ch * 0.5
      const endX = -cw * 1.2
      const endY = vh * 0.3
      const q = p ** 0.6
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
    function tick() {
      current += (target - current) * 0.15
      if (Math.abs(target - current) < 0.0005) current = target
      render(current)
      rafId = current === target ? null : requestAnimationFrame(tick)
    }

    function onScroll() {
      readTarget()
      if (!rafId) rafId = requestAnimationFrame(tick)
    }

    function onResize() {
      readTarget()
      render(current)
    }

    if (reduceMotion) {
      // Show the finished scene and skip all motion
      cometRef.current.style.display = 'none'
      current = 1
      render(1)
      window.addEventListener('resize', () => render(1))
      return () => {
        root.style.removeProperty('--nav-opacity')
        root.removeAttribute('data-nav-hidden')
      }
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
      root.style.removeProperty('--nav-opacity')
      root.removeAttribute('data-nav-hidden')
    }
  }, [])

  return (
    // Tall section = scroll room; the inner scene stays pinned while it plays
    <section id="home" ref={sectionRef} className="relative h-[220vh]">
      <div className="sticky top-0 h-screen overflow-hidden [--land-top:40%] [--land-w:max(100vw,140vh)]">
        {/* faint purple milky-way haze behind the peaks */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_62%_42%,rgba(126,58,150,0.14),transparent_55%)]" />

        <img
          ref={cometRef}
          src={cometImg}
          alt=""
          draggable="false"
          className="absolute left-0 top-0 w-[clamp(160px,22vw,420px)] max-w-none select-none will-change-transform"
        />

        {/* Name + tagline: sits behind the mountains so they can hide it */}
        <div
          ref={nameRef}
          className="absolute inset-x-0 top-[15vh] flex flex-col items-center px-6 text-center will-change-transform"
        >
          <h1 className="hero-name" aria-label="Sodina">
            <span aria-hidden="true">S</span>
            <span className="moon-slot" aria-hidden="true">
              <img ref={moonRef} src={moonImg} alt="" draggable="false" className="will-change-transform" />
            </span>
            <span aria-hidden="true">DINA</span>
          </h1>
          <p className="mt-[2.5vh] max-w-[28rem] text-[clamp(0.95rem,0.55rem+0.9vh,1.15rem)] font-medium leading-snug text-white">
            Engineering software with precision and style, one elegant solution at a time.
          </p>
        </div>

        {/* Landscape: both layers share one width, and the lake always sits 11.2% of
            that width below the mountains, so they keep the same arrangement on every
            screen. --land-top moves the whole landscape up or down. */}
        <div ref={mountainRef} className="absolute inset-0 origin-[50%_53%] will-change-transform">
          <img
            src={mountainImg}
            alt=""
            draggable="false"
            className="absolute left-1/2 top-(--land-top) w-(--land-w) max-w-none -translate-x-1/2 select-none"
          />
        </div>

        <div ref={lakeRef} className="absolute inset-0 origin-[50%_82%] will-change-transform">
          <img
            src={lakeImg}
            alt=""
            draggable="false"
            className="absolute left-1/2 top-[calc(var(--land-top)+var(--land-w)*0.112)] w-(--land-w) max-w-none -translate-x-1/2 select-none"
          />
        </div>

        <a
          ref={ctaRef}
          href="#about"
          className="absolute bottom-[5vh] left-1/2 -translate-x-1/2 rounded-lg bg-black px-8 py-4 text-lg font-semibold text-white opacity-0 transition-colors hover:bg-neutral-800"
        >
          Learn more
        </a>
      </div>
    </section>
  )
}

export default Hero
