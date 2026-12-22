const links = [
  { label: 'Home', href: '#home' },
  { label: 'About Me', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'My Work', href: '#projects' },
]

// Hidden at the top of the page; the Hero fades it in as its scroll animation ends
function Navbar() {
  return (
    <nav className="site-nav fixed inset-x-0 top-0 z-50 bg-neutral-200/90 backdrop-blur-md">
      <div className="flex items-center justify-between px-6 py-4 lg:px-[7%]">
        <a href="#home" className="flex items-center gap-3">
          {/* profile photo placeholder */}
          <span className="h-12 w-12 rounded-full bg-neutral-400/70" />
          <span className="text-2xl font-black tracking-tight text-black">SODINA</span>
        </a>

        <div className="flex items-center gap-10">
          <div className="hidden gap-14 text-xl text-neutral-600 md:flex">
            {links.map((link) => (
              <a key={link.href} href={link.href} className="transition-colors hover:text-black">
                {link.label}
              </a>
            ))}
          </div>
          <a
            href="#contact"
            className="rounded-xl bg-black px-5 py-3 text-lg font-medium md:px-7 md:py-3.5 md:text-xl text-white transition-colors hover:bg-neutral-800"
          >
            Get In Touch
          </a>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
