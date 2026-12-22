import { useParallax } from '../hooks/useParallax'

function ParallaxGlow({ speed = 0.2, className = '' }) {
  const offsetY = useParallax()

  return (
    <div
      className={`absolute rounded-full blur-3xl -z-10 ${className}`}
      style={{ transform: `translateY(${offsetY * speed}px)` }}
    />
  )
}

export default ParallaxGlow
