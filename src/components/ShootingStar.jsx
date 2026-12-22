import { useEffect, useState } from 'react'

function ShootingStar() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    // slight delay so it doesn't fire before paint
    const timer = setTimeout(() => setShow(true), 400)
    // remove from DOM after animation finishes
    const cleanup = setTimeout(() => setShow(false), 2200)
    return () => {
      clearTimeout(timer)
      clearTimeout(cleanup)
    }
  }, [])

  if (!show) return null

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
      <div className="shooting-star" />
    </div>
  )
}

export default ShootingStar
