import { useRef, useState } from 'react'
import { MISSIONS, MISSION_TYPES, STATUS_LABEL } from '../data/missions'
import { SKILL_BY_ID } from '../data/techTree'
import MissionPatch from './MissionPatch'
import TechTree from './TechTree'
import { useWheelLimit } from '../hooks/useWheelLimit'

const MISSIONS_BY_SKILL = {}
for (const mission of MISSIONS) {
  for (const id of mission.tech) (MISSIONS_BY_SKILL[id] ??= []).push(mission)
}
const IN_ORBIT = MISSIONS.filter((m) => m.status === 'orbit').length

function StatusBadge({ status, note }) {
  return (
    <span className={`mission-status status-${status}`}>
      <span className="status-light" aria-hidden="true" />
      <span>
        {STATUS_LABEL[status]}
        {note && <span className="status-note"> · {note}</span>}
      </span>
    </span>
  )
}

// App screenshots in a phone, inside the hologram: arrows, swipe, or pick a
// frame from the list.
function VisualFeed({ screens }) {
  const [index, setIndex] = useState(0)
  const swipeStart = useRef(null)
  const step = (by) => setIndex((i) => (i + by + screens.length) % screens.length)
  const current = screens[index]

  return (
    <div className="feed mt-6">
      <div className="feed-device">
        <div
          className="feed-phone"
          onPointerDown={(e) => (swipeStart.current = e.clientX)}
          onPointerUp={(e) => {
            const dx = e.clientX - (swipeStart.current ?? e.clientX)
            swipeStart.current = null
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1)
          }}
        >
          <div className="feed-screen">
            <div className="feed-track" style={{ transform: `translateX(-${index * 100}%)` }}>
              {screens.map((screen, i) => (
                <img
                  key={screen.src}
                  src={screen.src}
                  alt={screen.caption}
                  aria-hidden={i !== index}
                  draggable="false"
                  decoding="async"
                  style={screen.position ? { objectPosition: screen.position } : undefined}
                />
              ))}
            </div>
          </div>
        </div>
        {screens.length > 1 && (
          <>
            <button type="button" className="feed-arrow is-prev" onClick={() => step(-1)} aria-label="Previous screen">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button type="button" className="feed-arrow is-next" onClick={() => step(1)} aria-label="Next screen">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}
      </div>

      <div className="feed-side">
        <p className="mono-label holo-label" aria-live="polite">
          Frame {String(index + 1).padStart(2, '0')} / {String(screens.length).padStart(2, '0')}
        </p>
        <p className="feed-caption mt-2">{current.caption}</p>
        <ol className="feed-list mt-5">
          {screens.map((screen, i) => (
            <li key={screen.src}>
              <button type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
                <span className="feed-num">{String(i + 1).padStart(2, '0')}</span>
                <span>{screen.caption.split(':')[0]}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="feed-dots mt-4" aria-hidden="true">
          {screens.map((screen, i) => (
            <span key={screen.src} className={i === index ? 'is-on' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}

// The selected mission, projected as a hologram above a projector pad. Keyed
// on the mission, so each pick re-materializes it.
function Hologram({ mission, activeSkill, onPickSkill }) {
  const [view, setView] = useState('file') // 'file' | 'feed'
  const hasFeed = Boolean(mission.screens?.length)
  const showFeed = hasFeed && view === 'feed'

  return (
    <div className="holo-stage">
      <div className="holo-beam" aria-hidden="true" />
      <div className="holo-motes" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} style={{ '--p': i }} />
        ))}
      </div>

      <article className="holo" key={view}>
        <div className="holo-sweep" aria-hidden="true" />
        <div className="holo-content">
          <header className="flex items-start gap-5">
            <div className="holo-model" aria-hidden="true">
              <MissionPatch icon={mission.icon} status={mission.status} className="h-full w-full" />
            </div>
            <div className="min-w-0 pt-1">
              <p className="mono-label holo-label">
                {mission.code} · {mission.type}
              </p>
              <h3 className="holo-title mt-1 text-xl font-bold leading-snug md:text-2xl">{mission.name}</h3>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <StatusBadge status={mission.status} note={mission.statusNote} />
                {hasFeed && (
                  <button
                    type="button"
                    className="feed-toggle"
                    aria-pressed={showFeed}
                    onClick={() => setView(showFeed ? 'file' : 'feed')}
                  >
                    {showFeed ? (
                      <>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M15 5l-7 7 7 7" />
                        </svg>
                        Mission file
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <rect x="7" y="2.5" width="10" height="19" rx="2.2" />
                          <path d="M11 18.5h2" />
                        </svg>
                        Open visual feed
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </header>

          {showFeed ? (
            <VisualFeed screens={mission.screens} />
          ) : (
            <>
              <dl className="holo-dossier mt-6">
                <div>
                  <dt>Class</dt>
                  <dd>{mission.type}</dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd>{mission.role}</dd>
                </div>
                <div>
                  <dt>Base</dt>
                  <dd>{mission.org}</dd>
                </div>
                <div>
                  <dt>Flight window</dt>
                  <dd>{mission.dates}</dd>
                </div>
              </dl>

              <p className="mt-6 leading-relaxed text-white/85">{mission.summary}</p>

              <section className="mt-7">
                <h4 className="mono-label holo-label">Outcomes</h4>
                <ul className="mission-list is-outcomes mt-3">
                  {mission.outcomes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="mt-7">
                <h4 className="mono-label holo-label">Telemetry · tech stack</h4>
                <div className="mt-3 flex flex-wrap gap-2">
                  {mission.tech.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={`tech-chip ${activeSkill === id ? 'is-active' : ''}`}
                      onClick={() => onPickSkill(id)}
                      aria-pressed={activeSkill === id}
                    >
                      {SKILL_BY_ID[id].label}
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </article>

      {/* the projector pad on the floor */}
      <svg className="holo-pad" viewBox="0 0 400 70" aria-hidden="true">
        <defs>
          <radialGradient id="holo-pad-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="rgb(204 240 255)" stopOpacity="0.9" />
            <stop offset="0.45" stopColor="rgb(140 225 255)" stopOpacity="0.35" />
            <stop offset="1" stopColor="rgb(140 225 255)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="holo-pad-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(30 44 70)" />
            <stop offset="1" stopColor="rgb(10 14 23)" />
          </linearGradient>
        </defs>
        <path d="M40 26 L360 26 L340 52 Q200 66 60 52 Z" fill="url(#holo-pad-body)" />
        <ellipse cx="200" cy="26" rx="160" ry="18" className="pad-top" />
        <ellipse cx="200" cy="26" rx="130" ry="13" className="pad-ring" />
        <ellipse cx="200" cy="26" rx="96" ry="9.5" className="pad-ring pad-ring-2" />
        <ellipse cx="200" cy="26" rx="120" ry="12" fill="url(#holo-pad-glow)" className="pad-glow" />
      </svg>
    </div>
  )
}

function MissionControl() {
  const [filter, setFilter] = useState('All')
  const [selectedId, setSelectedId] = useState(MISSIONS[0].id)
  const [hoverSkill, setHoverSkill] = useState(null)
  const [pinnedSkill, setPinnedSkill] = useState(null)

  const visible = filter === 'All' ? MISSIONS : MISSIONS.filter((m) => m.type === filter)
  const selected = visible.find((m) => m.id === selectedId) ?? visible[0]
  const activeSkill = hoverSkill ?? pinnedSkill
  const litSkills = new Set(selected.tech)
  const usedBy = activeSkill ? (MISSIONS_BY_SKILL[activeSkill] ?? []) : []

  // arrow keys move through the roster
  const rosterRefs = useRef({})
  const sectionRef = useRef(null)
  useWheelLimit(sectionRef)
  const onRosterKey = (e) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const i = visible.findIndex((m) => m.id === selected.id)
    const next = visible[(i + by + visible.length) % visible.length]
    setSelectedId(next.id)
    rosterRefs.current[next.id]?.focus()
    rosterRefs.current[next.id]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const pickSkill = (id) => setPinnedSkill((current) => (current === id ? null : id))
  const pickMission = (id) => {
    setFilter((f) => (MISSIONS.find((m) => m.id === id).type === f ? f : 'All'))
    setSelectedId(id)
  }

  return (
    <section id="missions" ref={sectionRef} className="relative mx-auto max-w-6xl px-6 py-32" aria-labelledby="missions-heading">
      <header data-reveal>
        <p className="mono-label flex items-center gap-2.5 text-[0.72rem]">
          <span className="status-light status-orbit" aria-hidden="true" />
          Mission Control
        </p>
        <h2 id="missions-heading" className="mt-3 text-3xl font-bold text-white md:text-4xl">
          Missions so far
        </h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-white/70">
          Everything I’ve built, logged like a space mission: what it set out to do, what it achieved,
          and the tech that flew it.
        </p>
        <p className="mono-label mt-5 text-white/45">
          {MISSIONS.length} missions · {IN_ORBIT} in orbit · since 2023
        </p>
      </header>

      <div
        className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.85fr)] lg:gap-8"
        data-reveal
        style={{ '--reveal-i': 1 }}
      >
        {/* the roster: pick a mission like picking a character */}
        <div>
          <p className="mono-label mb-3 text-[0.66rem]">Select mission</p>
          <div className="mission-filters" role="group" aria-label="Filter missions">
            {MISSION_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className="mission-filter"
                aria-pressed={filter === type}
                onClick={() => setFilter(type)}
              >
                {type}
              </button>
            ))}
          </div>

          <ul className="roster mt-4" aria-label="Missions" onKeyDown={onRosterKey}>
            {visible.map((mission, i) => {
              const isSelected = mission.id === selected.id
              const usesActive = activeSkill && mission.tech.includes(activeSkill)
              return (
                <li key={mission.id} style={{ '--i': i }}>
                  <button
                    ref={(el) => (rosterRefs.current[mission.id] = el)}
                    type="button"
                    className={`roster-slot ${isSelected ? 'is-selected' : ''} ${usesActive ? 'uses-skill' : ''}`}
                    aria-pressed={isSelected}
                    aria-label={`${mission.code}: ${mission.name}`}
                    onClick={() => setSelectedId(mission.id)}
                  >
                    <span className="roster-portrait">
                      <MissionPatch icon={mission.icon} status={mission.status} className="h-full w-full" />
                    </span>
                    <span className="roster-text min-w-0 flex-1 text-left">
                      <span className="mono-label block text-[0.62rem]">{mission.code}</span>
                      <span className="roster-name line-clamp-2 font-semibold leading-snug text-white">{mission.name}</span>
                      <span className="roster-meta block truncate text-xs text-white/55">
                        {mission.org} · {mission.dates}
                      </span>
                    </span>
                    <span className={`status-light status-${mission.status}`} title={STATUS_LABEL[mission.status]} />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="holo-wrap" aria-live="polite">
          <Hologram key={selected.id} mission={selected} activeSkill={activeSkill} onPickSkill={pickSkill} />
        </div>
      </div>

      {/* tech tree */}
      <div className="mt-20" data-reveal style={{ '--reveal-i': 2 }}>
        <h3 className="mono-label text-[0.72rem]">Tech tree</h3>
        <p className="mt-3 max-w-2xl text-white/70">
          The skills behind the missions. Pick a mission to light up its stack, or hover or tap a
          skill to trace what it unlocked from.
        </p>
        <p className="mono-label mt-4 text-white/40 md:hidden" aria-hidden="true">
          Swipe the tree sideways to explore →
        </p>
        <div className="mission-panel tree-panel mt-3 md:mt-6">
          <TechTree litSkills={litSkills} activeSkill={activeSkill} onHover={setHoverSkill} onPick={pickSkill} />
          <div className="tree-info" aria-live="polite">
            {activeSkill ? (
              <>
                <span className="font-semibold text-white">{SKILL_BY_ID[activeSkill].label}</span>
                {usedBy.length ? (
                  <>
                    <span className="text-white/55">flew on</span>
                    {usedBy.map((m) => (
                      <button key={m.id} type="button" className="tech-chip" onClick={() => pickMission(m.id)}>
                        {m.code} · {m.name}
                      </button>
                    ))}
                  </>
                ) : (
                  <span className="text-white/55">learned in class, waiting for its first mission</span>
                )}
              </>
            ) : (
              <span className="text-white/50">
                Lit up: the stack of {selected.code} · {selected.name}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default MissionControl
