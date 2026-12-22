import { useEffect, useRef, useState } from 'react'
import { COLUMNS, LANES, SKILLS, SKILL_BY_ID, withPrerequisites } from '../data/techTree'

// Layout (the tree is drawn in a 1000-wide coordinate space; x stretches to
// the container's width, y is in pixels)
const ROW_H = 54
const PAD = 22
const GUTTER = 11 // % of the width kept for the lane labels on the left
const xPct = (col) => GUTTER + ((col + 0.5) * (100 - GUTTER)) / COLUMNS
const yPx = (row) => PAD + row * ROW_H + ROW_H / 2
const LAST_ROW = Math.max(...LANES.map((lane) => lane.rows[1]))
const HEIGHT = yPx(LAST_ROW) + ROW_H / 2 + PAD

const EDGES = SKILLS.flatMap((skill) => skill.requires.map((from) => ({ from, to: skill.id })))

function edgePath({ from, to }) {
  const a = SKILL_BY_ID[from]
  const b = SKILL_BY_ID[to]
  const x1 = xPct(a.col) * 10
  const x2 = xPct(b.col) * 10
  const y1 = yPx(a.row)
  const y2 = yPx(b.row)
  const mid = (x1 + x2) / 2
  return `M${x1} ${y1} C${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
}

// litSkills: the selected mission's stack. activeSkill: the one being
// hovered/focused/tapped, shown with everything that leads up to it.
function TechTree({ litSkills, activeSkill, onHover, onPick }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  // the lines draw themselves in, branch by branch, the first time it's seen
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setShown(true)
        observer.disconnect()
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  const path = activeSkill ? withPrerequisites(activeSkill) : null
  const state = (id) => {
    if (path) return path.has(id) ? (id === activeSkill ? 'is-active' : 'is-path') : 'is-dim'
    return litSkills.has(id) ? 'is-lit' : ''
  }
  const edgeState = ({ from, to }) => {
    if (path) return path.has(from) && path.has(to) ? 'is-path' : 'is-dim'
    return litSkills.has(from) && litSkills.has(to) ? 'is-lit' : ''
  }

  return (
    <div className="tree-scroll">
      <div ref={ref} className={`tech-tree ${shown ? 'is-shown' : ''}`} style={{ height: HEIGHT }}>
        <svg className="tree-lines" viewBox={`0 0 1000 ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          {LANES.slice(1).map((lane, i) => {
            // halfway between the previous lane's last row and this lane's first
            const y = (yPx(LANES[i].rows[1]) + yPx(lane.rows[0])) / 2
            return <line key={lane.id} x1="0" x2="1000" y1={y} y2={y} className="lane-divider" />
          })}
          {EDGES.map((edge) => (
            <path
              key={`${edge.from}-${edge.to}`}
              d={edgePath(edge)}
              pathLength="1"
              className={`tree-edge ${edgeState(edge)}`}
              style={{ '--col': SKILL_BY_ID[edge.from].col }}
            />
          ))}
        </svg>

        {LANES.map((lane) => (
          <span
            key={lane.id}
            className="lane-label"
            style={{ top: (yPx(lane.rows[0]) + yPx(lane.rows[1])) / 2 }}
          >
            {lane.label}
          </span>
        ))}

        {SKILLS.map((skill) => (
          <button
            key={skill.id}
            type="button"
            className={`tree-node ${state(skill.id)}`}
            style={{ left: `${xPct(skill.col)}%`, top: yPx(skill.row), '--col': skill.col }}
            aria-pressed={activeSkill === skill.id}
            onMouseEnter={() => onHover(skill.id)}
            onMouseLeave={() => onHover(null)}
            onFocus={() => onHover(skill.id)}
            onBlur={() => onHover(null)}
            onClick={() => onPick(skill.id)}
          >
            <span className="node-dot" aria-hidden="true" />
            {skill.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default TechTree
