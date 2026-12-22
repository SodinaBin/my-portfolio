import ParallaxGlow from './ParallaxGlow'
import ParallaxImage from './ParallaxImage'
import moonImg from '../assets/graphics/moon.svg'
import mountainFarImg from '../assets/graphics/mountain-far.svg'
import mountainNearImg from '../assets/graphics/mountain-near.svg'

function Hero() {
  return (
    <section className="min-h-screen flex flex-col justify-center items-center text-center px-6 relative overflow-hidden">
      {/* Glows: drift at different speeds for depth */}
      <ParallaxGlow speed={0.3} className="w-64 h-64 top-10 left-10 bg-space-accent/20" />
      <ParallaxGlow speed={-0.15} className="w-48 h-48 bottom-10 right-10 bg-space-glow/10" />

      {/* Moon: far away, moves slowly */}
      <ParallaxImage
        src={moonImg}
        speed={0.25}
        className="top-24 right-[12%] w-24 md:w-36 -z-10 opacity-90"
      />

      {/* Mountains: far layer moves a little, near layer moves less (anchored to the ground) */}
      <ParallaxImage
        src={mountainFarImg}
        speed={0.12}
        className="bottom-0 left-0 w-full h-auto -z-10 opacity-70"
      />
      <ParallaxImage
        src={mountainNearImg}
        speed={0.04}
        className="bottom-0 left-0 w-full h-auto -z-10"
      />

      <p className="font-body text-space-glow text-sm tracking-widest uppercase mb-4">
        Software Engineer
      </p>
      <h1 className="font-display text-5xl md:text-6xl font-bold mb-4 text-space-text">
        Hi, I'm Your Name
      </h1>
      <p className="font-body text-lg text-space-muted max-w-xl">
        Building clean, reliable products across web and mobile.
      </p>

      <a
        href="#projects"
        className="mt-8 px-6 py-3 border border-space-accent text-space-text rounded-lg hover:bg-space-accent hover:shadow-[0_0_20px_rgba(99,102,241,0.5)] transition"
      >
        View My Work
      </a>
    </section>
  )
}

export default Hero
