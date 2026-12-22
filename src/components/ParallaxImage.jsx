import { useParallax } from '../hooks/useParallax'

// speed > 0 drifts down with scroll (feels distant),
// speed < 0 moves up faster than the page (feels close).
function ParallaxImage({ src, speed = 0.2, className = '', alt = '' }) {
  const offsetY = useParallax()

  return (
    <img
      src={src}
      alt={alt}
      draggable="false"
      className={`absolute pointer-events-none select-none ${className}`}
      style={{ transform: `translateY(${offsetY * speed}px)` }}
    />
  )
}

export default ParallaxImage
