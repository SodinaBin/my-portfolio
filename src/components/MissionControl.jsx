import { useState } from 'react'
import { MISSIONS, MISSION_TYPES, STATUS_LABEL } from '../data/missions'
import { SKILL_BY_ID } from '../data/techTree'
import MissionPatch from './MissionPatch'
import TechTree from './TechTree'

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

// The full mission file: shown beside the list on wide screens, and under the
// selected mission in the list on phones.
function MissionDetail({ mission, activeSkill, onPickSkill }) {
  return (
    <article className="mission-detail" key={mission.id}>
      <header className="flex items-start gap-5">
        <MissionPatch icon={mission.icon} status={mission.status} className="h-16 w-16 shrink-0 md:h-20 md:w-20" />
        <div className="min-w-0">
          <p className="mono-label">
            {mission.code} · {mission.type}
          </p>
          <h3 className="mt-1 text-xl font-bold leading-snug text-white md:text-2xl">{mission.name}</h3>
          <p className="mt-1 text-sm text-white/65">
            {mission.role} · {mission.org} · {mission.dates}
          </p>
        </div>
      </header>

      <div className="mt-5">
        <StatusBadge status={mission.status} note={mission.statusNote} />
      </div>

      <p className="mt-5 leading-relaxed text-white/80">{mission.summary}</p>

      <div className="mt-7 grid gap-7 lg:grid-cols-2">
        <section>
          <h4 className="mono-label">Objectives</h4>
          <ul className="mission-list mt-3">
            {mission.objectives.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section>
          <h4 className="mono-label">Outcomes</h4>
          <ul className="mission-list is-outcomes mt-3">
            {mission.outcomes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-7">
        <h4 className="mono-label">Telemetry · tech stack</h4>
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
    </article>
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

  const pickSkill = (id) => setPinnedSkill((current) => (current === id ? null : id))
  const pickMission = (id) => {
    setFilter((f) => (MISSIONS.find((m) => m.id === id).type === f ? f : 'All'))
    setSelectedId(id)
  }

  return (
    <section id="missions" className="relative mx-auto max-w-6xl px-6 py-32" aria-labelledby="missions-heading">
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

      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.75fr)]" data-reveal style={{ '--reveal-i': 1 }}>
        {/* mission list */}
        <div>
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

          <ul className="mt-4 space-y-2.5">
            {visible.map((mission) => {
              const isSelected = mission.id === selected.id
              const usesActive = activeSkill && mission.tech.includes(activeSkill)
              return (
                <li key={mission.id}>
                  <button
                    type="button"
                    className={`mission-item ${isSelected ? 'is-selected' : ''} ${usesActive ? 'uses-skill' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(mission.id)}
                  >
                    <MissionPatch icon={mission.icon} status={mission.status} className="h-11 w-11 shrink-0" />
                    <span className="min-w-0 flex-1 text-left">
                      <span className="mono-label block text-[0.62rem]">{mission.code}</span>
                      <span className="block truncate font-semibold text-white">{mission.name}</span>
                      <span className="block truncate text-xs text-white/55">
                        {mission.org} · {mission.dates}
                      </span>
                    </span>
                    <span className={`status-light status-${mission.status}`} title={STATUS_LABEL[mission.status]} />
                  </button>
                  {/* phones: the file opens right under its mission */}
                  {isSelected && (
                    <div className="mission-panel mt-2.5 md:hidden">
                      <MissionDetail mission={mission} activeSkill={activeSkill} onPickSkill={pickSkill} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        {/* wide screens: the selected mission's file */}
        <div className="mission-panel hidden md:block" aria-live="polite">
          <MissionDetail mission={selected} activeSkill={activeSkill} onPickSkill={pickSkill} />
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
