import { useEffect, useState } from 'react'

export function useParallax() {
  const [offsetY, setOffsetY] = useState(0)

  useEffect(() => {
    // respect the OS "reduce motion" setting: keep everything still
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setOffsetY(window.scrollY)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return offsetY
}
