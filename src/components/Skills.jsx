import ParallaxGlow from './ParallaxGlow'

const skills = ["React", "JavaScript", "TypeScript", "Swift", "Kotlin", "Node.js", "Git"]

function Skills() {
  return (
    <section id="skills" className="max-w-3xl mx-auto px-6 py-32 relative">
      <ParallaxGlow speed={0.15} className="w-52 h-52 top-10 right-0 bg-space-accent/15" />
      <h2 data-reveal className="font-display text-3xl font-bold mb-6 text-space-text">Skills</h2>
      <div data-reveal style={{ '--reveal-i': 1 }} className="flex flex-wrap gap-3">
        {skills.map((skill) => (
          <span
            key={skill}
            className="font-body px-4 py-2 bg-space-navy/60 border border-white/5 rounded-full text-sm text-space-muted"
          >
            {skill}
          </span>
        ))}
      </div>
    </section>
  )
}

export default Skills
