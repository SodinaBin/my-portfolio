import { useEffect } from 'react'

// Adds .is-visible to every [data-reveal] element the first time it scrolls
// into view; the rise-and-fade itself is CSS (see "Section reveal" in
// index.css). Call once, from App. Elements added after mount aren't watched.
export function useReveal() {
  useEffect(() => {
    const elements = document.querySelectorAll('[data-reveal]')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      },
      // trigger a little before the element is fully on screen
      { rootMargin: '0px 0px -12% 0px' },
    )
    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}
