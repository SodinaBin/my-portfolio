import ParallaxGlow from './ParallaxGlow'

const projects = [
  { title: "Project One", desc: "Short description of what it does and the stack used.", link: "#" },
  { title: "Project Two", desc: "Short description of what it does and the stack used.", link: "#" },
  { title: "Project Three", desc: "Short description of what it does and the stack used.", link: "#" },
]

function Projects() {
  return (
    <section id="projects" className="max-w-5xl mx-auto px-6 py-32 relative">
      <ParallaxGlow speed={-0.1} className="w-72 h-72 top-0 -left-10 bg-space-glow/10" />
      <h2 data-reveal className="font-display text-3xl font-bold mb-10 text-space-text">Projects</h2>
      <div className="grid md:grid-cols-3 gap-6">
        {projects.map((project, i) => (
          // the reveal sits on a wrapper so it doesn't override the card's hover transition
          <div key={project.title} data-reveal style={{ '--reveal-i': i + 1 }}>
            <a
              href={project.link}
              className="block p-6 rounded-xl bg-space-navy/50 border border-white/5 hover:border-space-accent hover:shadow-[0_0_20px_rgba(99,102,241,0.2)] transition"
            >
              <h3 className="font-display font-semibold text-lg mb-2 text-space-text">{project.title}</h3>
              <p className="font-body text-space-muted text-sm">{project.desc}</p>
            </a>
          </div>
        ))}
      </div>
    </section>
  )
}

export default Projects
