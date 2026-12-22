import ParallaxGlow from './ParallaxGlow'

function About() {
  return (
    <section id="about" className="max-w-3xl mx-auto px-6 py-32 relative overflow-hidden">
      <ParallaxGlow speed={0.2} className="w-56 h-56 -top-10 right-0 bg-space-accent/15" />
      <h2 className="font-display text-3xl font-bold mb-6 text-space-text">About Me</h2>
      <p className="font-body text-space-muted leading-relaxed">
        Write a couple sentences about your background — where you started,
        what you've worked on, and what kind of engineering you enjoy most.
      </p>
    </section>
  )
}

export default About
