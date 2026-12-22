import { useEffect, useState } from 'react'

const links = [
  { label: 'Home', href: '#home' },
  { label: 'About Me', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'My Work', href: '#projects' },
]

// Slim and see-through over the hero. Hidden at the top of the page; the Hero
// fades it in as its scroll animation ends. Once the hero has scrolled away it
// picks up a light blur so the links stay readable over the page content.
function Navbar() {
  const [pastHero, setPastHero] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('home')
    if (!hero) return
    const update = () => setPastHero(hero.getBoundingClientRect().bottom < 64)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <nav
      className={`site-nav fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter] duration-300 ${
        pastHero ? 'bg-space-black/60 backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <div className="flex items-center justify-between px-6 py-3 lg:px-[7%]">
        <a href="#home" className="flex items-center gap-2.5">
          {/* profile photo placeholder */}
          <span className="h-8 w-8 rounded-full bg-white/20 ring-1 ring-white/30" />
          <span className="text-lg font-black tracking-tight text-white">SODINA</span>
        </a>

        <div className="flex items-center gap-8">
          <div className="hidden gap-8 text-[0.95rem] text-white/70 md:flex">
            {links.map((link) => (
              <a key={link.href} href={link.href} className="transition-colors hover:text-white">
                {link.label}
              </a>
            ))}
          </div>
          <a
            href="#contact"
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black transition-colors hover:bg-white/85"
          >
            Get In Touch
          </a>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
