import { useEffect, useRef } from 'react'

function StarField() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let stars = []
    let scrollY = window.scrollY
    let frame = 0
    let rafId

    function resize() {
      // match the canvas to the viewport so stars aren't stretched
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      stars = Array.from({ length: 200 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.5 + 0.3,
        depth: Math.random() * 0.5 + 0.1,             // 0.1 = far/slow, 0.6 = close/fast
        twinkleSpeed: Math.random() * 0.02 + 0.005,   // how fast it pulses
        twinklePhase: Math.random() * Math.PI * 2,    // offsets so they're not synced
        baseAlpha: Math.random() * 0.4 + 0.3,         // average brightness
      }))
      // with reduced motion there's no animation loop, so redraw once here
      if (reduceMotion) drawStars()
    }

    function drawStars() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      stars.forEach((s) => {
        const parallaxY = (s.y - scrollY * s.depth) % canvas.height
        const y = parallaxY < 0 ? parallaxY + canvas.height : parallaxY

        const twinkle = reduceMotion ? 0 : Math.sin(frame * s.twinkleSpeed + s.twinklePhase)
        const alpha = s.baseAlpha + twinkle * 0.3

        ctx.globalAlpha = Math.max(0.1, Math.min(1, alpha))
        ctx.fillStyle = '#e2e8f0'
        ctx.beginPath()
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2)
        ctx.fill()
      })
    }

    function animate() {
      frame++
      drawStars()
      rafId = requestAnimationFrame(animate)
    }

    function handleScroll() {
      scrollY = window.scrollY
    }

    if (reduceMotion) scrollY = 0 // static sky, no parallax
    resize()
    window.addEventListener('resize', resize)
    if (!reduceMotion) {
      window.addEventListener('scroll', handleScroll, { passive: true })
      animate()
    }

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed top-0 left-0 w-full h-full -z-10 pointer-events-none"
    />
  )
}

export default StarField
