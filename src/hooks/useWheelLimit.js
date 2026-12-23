import { useEffect } from 'react'

// The wheel's speed limit (the owner asked for it): inside the sections that
// use this hook, mouse-wheel scrolling glides at most MAX screens per second,
// so the scroll stories (About, Launch) keep up and the sections after them
// don't fly past. Wheel input runs at most BACKLOG screens ahead of the page.
// Touch, keys and the scrollbar stay native, and any of them ends the glide.
//
// One governor for the whole page: the sections only register themselves.
//   mode 'pinned'  while a pinned (sticky) scene fills the screen
//   mode 'center'  while the section crosses the middle of the screen
const MAX = 1.2
const BACKLOG = 1

const sections = new Map() // element -> mode
let goal = null // where the wheel wants the page; null = not governing
let pos = 0 // our own fractional scroll position
let rafId = null
let last = 0

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

function inside() {
  const h = window.innerHeight
  for (const [el, mode] of sections) {
    const rect = el.getBoundingClientRect()
    if (mode === 'pinned' ? rect.top <= 1 && rect.bottom >= h - 1 : rect.top <= h / 2 && rect.bottom >= h / 2) {
      return true
    }
  }
  return false
}

// a box of its own that can still scroll this way: leave the wheel to it
function scrollsItself(target, dy) {
  for (let el = target; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1) {
      const overflow = getComputedStyle(el).overflowY
      if (overflow === 'auto' || overflow === 'scroll') {
        if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true
      }
    }
  }
  return false
}

function stop() {
  cancelAnimationFrame(rafId)
  rafId = null
  goal = null
  last = 0
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60
  last = now
  // something else moved the page (scrollbar, keys, a link): let go
  if (Math.abs(window.scrollY - Math.round(pos)) > 2) return stop()
  const diff = goal - pos
  if (Math.abs(diff) < 0.5) return stop()
  const maxStep = MAX * window.innerHeight * dt
  pos += clamp(diff * (1 - Math.pow(0.85, dt * 60)), -maxStep, maxStep)
  window.scrollTo({ top: pos, behavior: 'instant' })
  rafId = requestAnimationFrame(tick)
}

function onWheel(e) {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return // zoom, sideways
  if (goal === null && (!inside() || scrollsItself(e.target, e.deltaY))) return
  e.preventDefault()
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1
  if (goal === null) pos = window.scrollY
  const room = window.innerHeight * BACKLOG
  const bottom = document.documentElement.scrollHeight - window.innerHeight
  goal = clamp((goal ?? pos) + e.deltaY * unit, pos - room, pos + room)
  goal = clamp(goal, 0, bottom)
  if (!rafId) rafId = requestAnimationFrame(tick)
}

// the hero removing its intro room moves everything up by that much
function onHeroLock(e) {
  if (goal === null) return
  pos -= e.detail.removed
  goal -= e.detail.removed
}

export function useWheelLimit(ref, mode = 'center') {
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (sections.size === 0) {
      window.addEventListener('wheel', onWheel, { passive: false })
      window.addEventListener('hero-lock', onHeroLock)
    }
    sections.set(el, mode)
    return () => {
      sections.delete(el)
      if (sections.size === 0) {
        stop()
        window.removeEventListener('wheel', onWheel)
        window.removeEventListener('hero-lock', onHeroLock)
      }
    }
  }, [ref, mode])
}
