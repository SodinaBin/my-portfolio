function Navbar() {
  return (
    <nav className="fixed top-0 w-full bg-space-black/70 backdrop-blur-md z-50 border-b border-white/5">
      <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
        <span className="font-display font-bold text-lg text-space-text">Your Name</span>
        <div className="flex gap-6 text-sm font-medium text-space-muted">
          <a href="#about" className="hover:text-space-glow transition">About</a>
          <a href="#projects" className="hover:text-space-glow transition">Projects</a>
          <a href="#skills" className="hover:text-space-glow transition">Skills</a>
          <a href="#contact" className="hover:text-space-glow transition">Contact</a>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
