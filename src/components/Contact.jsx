import ParallaxGlow from './ParallaxGlow'

function Contact() {
  return (
    <section id="contact" className="max-w-3xl mx-auto px-6 py-32 text-center relative">
      <ParallaxGlow speed={0.25} className="w-56 h-56 top-0 left-1/2 -translate-x-1/2 bg-space-glow/15" />
      <h2 data-reveal className="font-display text-3xl font-bold mb-4 text-space-text">Get In Touch</h2>
      <p data-reveal style={{ '--reveal-i': 1 }} className="font-body text-space-muted mb-6">
        Feel free to reach out — I'm open to opportunities and collaborations.
      </p>

      <div data-reveal style={{ '--reveal-i': 2 }}>
        <a
          href="mailto:you@example.com"
          className="px-6 py-3 border border-space-accent text-space-text rounded-lg hover:bg-space-accent hover:shadow-[0_0_20px_rgba(99,102,241,0.5)] transition inline-block"
        >
          Say Hello
        </a>
      </div>
    </section>
  )
}

export default Contact
