import { useEffect, useRef, useState } from 'react'
import moon from '../assets/images/resource/Moon.png'

const links = [
  { label: 'Home', href: '#home' },
  { label: 'About Me', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'My Work', href: '#projects' },
]

// Slim and see-through over the hero. Hidden at the top of the page; the Hero
// fades it in as its scroll animation ends. Once the hero has scrolled away it
// picks up a night-sky blur so the links stay readable over the page content.
// The link for the section on screen gets a small glowing star under it.
// Below md the links move into a full-screen menu behind a toggle button.
function Navbar() {
  const [pastHero, setPastHero] = useState(false)
  const [active, setActive] = useState('#home')
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    const hero = document.getElementById('home')
    if (!hero) return
    const sections = links
      .map((link) => document.querySelector(link.href))
      .filter(Boolean)

    const update = () => {
      setPastHero(hero.getBoundingClientRect().bottom < 64)
      // the last section whose top has passed just under the bar
      const line = 120
      let current = sections[0]
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= line) current = section
      }
      if (current) setActive(`#${current.id}`)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  // While the menu is open: the page behind can't scroll, Escape closes it,
  // and it closes itself if the window grows past the phone layout.
  useEffect(() => {
    if (!menuOpen) return
    const root = document.documentElement
    root.style.overflow = 'hidden'
    menuRef.current?.querySelector('a')?.focus()

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        toggleRef.current?.focus()
      }
    }
    const wide = window.matchMedia('(min-width: 768px)')
    const onWide = () => wide.matches && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => {
      root.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    }
  }, [menuOpen])

  return (
    <>
      <nav className={`site-nav fixed inset-x-0 top-0 z-50 ${pastHero || menuOpen ? 'is-solid' : ''}`}>
        <div className="flex items-center justify-between px-6 py-3 lg:px-[7%]">
          <a
            href="#home"
            className="nav-brand group flex items-center gap-3"
            aria-label="Sodina, back to top"
            onClick={() => setMenuOpen(false)}
          >
            <img src={moon} alt="" draggable="false" className="nav-moon h-8 w-8" />
            <span className="text-lg font-black tracking-[0.08em] text-white">SODINA</span>
          </a>

          <div className="flex items-center gap-5 md:gap-9">
            <div className="hidden gap-9 md:flex">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="nav-link"
                  aria-current={active === link.href ? 'page' : undefined}
                >
                  {link.label}
                </a>
              ))}
            </div>
            <a href="#contact" className="nav-cta max-[379px]:hidden" onClick={() => setMenuOpen(false)}>
              Get In Touch
            </a>
            <button
              ref={toggleRef}
              type="button"
              className="nav-toggle md:hidden"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </nav>

      {/* Lives outside <nav>: the nav is transformed, which would trap a
          fixed-position child inside the bar instead of the whole screen. */}
      <div
        id="mobile-menu"
        ref={menuRef}
        className={`mobile-menu md:hidden ${menuOpen ? 'is-open' : ''}`}
        inert={!menuOpen}
      >
        <ul className="flex flex-col items-center gap-9">
          {links.map((link, i) => (
            <li key={link.href} style={{ '--i': i }}>
              <a
                href={link.href}
                className="mobile-link"
                aria-current={active === link.href ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href="#contact"
          className="nav-cta mobile-cta mt-14"
          style={{ '--i': links.length }}
          onClick={() => setMenuOpen(false)}
        >
          Get In Touch
        </a>
      </div>
    </>
  )
}

export default Navbar
