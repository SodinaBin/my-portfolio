import ParallaxGlow from './ParallaxGlow'

// Placeholder so the navbar's "Experience" link has somewhere to go
function Experience() {
  return (
    <section id="experience" className="max-w-3xl mx-auto px-6 py-32 relative">
      <ParallaxGlow speed={0.15} className="w-56 h-56 top-0 left-0 bg-space-glow/10" />
      <h2 data-reveal className="font-display text-3xl font-bold mb-6 text-space-text">Experience</h2>
      <p data-reveal style={{ '--reveal-i': 1 }} className="font-body text-space-muted leading-relaxed">
        Your roles, companies and highlights will go here.
      </p>
    </section>
  )
}

export default Experience
