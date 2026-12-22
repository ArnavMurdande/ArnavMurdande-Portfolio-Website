import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  ChartNoAxesCombined,
  ChevronRight,
  Cloud,
  CloudCog,
  CodeXml,
  CornerDownLeft,
  Database,
  Folder,
  Landmark,
  MoveHorizontal,
  Network,
  X,
} from 'lucide-react'
import {
  ACHIEVEMENTS,
  CERTIFICATIONS,
  EDUCATION_CIRCUIT as degree,
  EXPERIENCES,
  PROFILE,
  PROJECTS,
  SKILL_CATEGORIES as categories,
} from './data/portfolioData'
import { clamp, reduced } from './themes'
import Interests from './Interests'
import './studio.css'

const wrap = (n, length) => ((n % length) + length) % length
const illustration = (name) => '/studio/' + name + '.webp'

function Exhibit({ id, title, intro, notes, children }) {
  return (
    <section id={id} className="am-exhibit" aria-labelledby={'am-' + id}>
      <div className="am-layout">
        <div className="am-caption">
          <h2 id={'am-' + id}>
            <span>{title}</span>
          </h2>
          <p>{intro}</p>
          {notes}
        </div>
        <div className="am-object">{children}</div>
      </div>
    </section>
  )
}

function Pager({ label, index, length, move }) {
  return (
    <div className="am-pager">
      <button aria-label={'Previous ' + label} onClick={() => move(-1)}>
        <ArrowLeft size={19} />
      </button>
      <span aria-live="polite">
        {index === null
          ? length + ' photos'
          : String(index + 1).padStart(2, '0') + ' / ' + String(length).padStart(2, '0')}
      </span>
      <button aria-label={'Next ' + label} onClick={() => move(1)}>
        <ArrowRight size={19} />
      </button>
    </div>
  )
}

function Lightbox({ label, dismiss, children, type }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      className={'am-overlay am-' + type}
      ref={ref}
      aria-label={label}
      onCancel={dismiss}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
    >
      <div className="am-sheet">
        <button className="am-dismiss" aria-label="Close" onClick={dismiss}>
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

function Skills() {
  const [selected, select] = useState(null)
  // Scatter within six separate slots so no photo becomes unreachable.
  const [scatter] = useState(() =>
    categories.map(() => ({
      '--shift-x': (Math.random() - 0.5) * 9 + '%',
      '--shift-y': (Math.random() - 0.5) * 8 + '%',
      '--twist': (Math.random() - 0.5) * 7 + 'deg',
    })),
  )
  const move = (step) => select(wrap((selected ?? (step > 0 ? -1 : 0)) + step, categories.length))
  return (
    <Exhibit id="skills" title="Skills" intro="Tools I use to build data pipelines, AI systems and web apps.">
      <div className="am-prints">
        {categories.map(({ id, name, skills }, i) => {
          return (
            <button
              className="am-print"
              key={id}
              onClick={() => select(selected === i ? null : i)}
              aria-label={'Flip ' + name + ' photo'}
              aria-pressed={selected === i}
              data-flipped={selected === i}
              style={{
                ...scatter[i],
                '--x': (i % 3) * 50 + '%',
                '--y': Math.floor(i / 3) * 100 + '%',
              }}
            >
              <span className="am-print-front">
                <span />
                {name}
              </span>
              <span className="am-print-back">
                <b>{name}</b>
                {skills.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <p className="am-kit" aria-live="polite">
        {selected === null ? 'Flip a photo to see my tools' : categories[selected].skills.join(' · ')}
      </p>
      <Pager label="skill group" index={selected} length={categories.length} move={move} />
    </Exhibit>
  )
}

function JobIndex({ index, jump }) {
  const Item = jump ? 'button' : 'span'
  return (
    <div className="am-index">
      <div className="am-note-title">
        Work notes
        <svg
          aria-hidden="true"
          viewBox="0 0 112 48"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.4"
        >
          <path d="M4 35C30 41 59 21 44 17C29 13 34 54 100 14M83 13L101 12L94 30" />
          <path d="M14 5L19 17L12 13L4 19L8 10L3 6L11 8Z" fill="#ffdb57" />
        </svg>
      </div>
      {EXPERIENCES.map((job, i) => (
        <Item
          key={job.id}
          className="am-index-item"
          aria-pressed={jump && index === i}
          data-selected={index === i}
          onClick={jump && (() => jump(i))}
        >
          <small>{job.period}</small>
          <b>{job.role}</b>
        </Item>
      ))}
      <svg
        className="am-sketch"
        viewBox="0 0 152 56"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 43Q41 51 54 29C60 11 35 18 47 35Q58 47 82 31" strokeDasharray="4 6" />
        <path d="M78 17L142 5L110 47L100 31Z" fill="#b5e8ff" />
        <path d="M99 30L142 5L104 35L96 45L99 30Z" fill="#fff" />
      </svg>
    </div>
  )
}

function JobNotes({ job }) {
  return (
    <div className="am-notes">
      <small>{job.period}</small>
      <h3>{job.role}</h3>
      <strong>{job.company}</strong>
      {job.highlights.map((s) => (
        <p key={s}>{s}</p>
      ))}
    </div>
  )
}

function Experience() {
  const [{ index, previous, direction }, turn] = useState({ index: 0, direction: 0 })
  const jump = (next, step = next - index) => {
    if (step) turn({ index: next, previous: index, direction: reduced() ? 0 : step })
  }
  const move = (step) => jump(wrap(index + step, EXPERIENCES.length), step)
  return (
    <Exhibit id="experience" title="Experience" intro="From distribution software to cloud data engineering.">
      <div className="am-journal">
        {EXPERIENCES.map((job, i) => (
          <button
            key={job.id}
            className="am-tab"
            aria-label={'Go to ' + job.role}
            aria-pressed={index === i}
            onClick={() => jump(i)}
          />
        ))}
        <div className="am-binding" aria-hidden="true" />
        <JobIndex index={index} jump={jump} />
        <div className="am-entry" aria-live="polite">
          <JobNotes job={EXPERIENCES[direction < 0 ? previous : index]} />
        </div>
        {/* Keep both pages mounted. The turning sheet carries its own ink on each face. */}
        {direction !== 0 && (
          <div
            className="am-page"
            key={index}
            data-back={direction < 0}
            aria-hidden="true"
            onAnimationEnd={() => turn({ index, direction: 0 })}
          >
            <JobNotes job={EXPERIENCES[direction > 0 ? previous : index]} />
            <JobIndex index={direction > 0 ? index : previous} />
          </div>
        )}
        <button className="am-corner" aria-label="Turn page" onClick={() => move(1)}>
          <ArrowRight size={18} />
        </button>
      </div>
      <Pager label="entry" index={index} length={EXPERIENCES.length} move={move} />
    </Exhibit>
  )
}

function ProjectFile({ project, dismiss, reader }) {
  useEffect(() => {
    const el = reader.current
    el.focus({ preventScroll: true })
    const update = () => {
      const max = el.scrollHeight - el.clientHeight
      el.dataset.more = max - el.scrollTop > 1
      // iOS rubber-band scrolling can report offsets beyond both ends.
      el.parentElement.style.setProperty('--read', max > 0 ? clamp(el.scrollTop / max) : 1)
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [reader])
  return (
    <>
      <div className="am-file-bar">
        <button aria-label="Back to projects" onClick={dismiss}>
          <ArrowLeft size="1em" /> Projects
        </button>
        <span>
          {project.year} / {project.category}
        </span>
      </div>
      <article ref={reader} className="am-file-body" tabIndex={0} aria-label={project.title}>
        <h3>{project.title}</h3>
        <p>{project.summary}</p>
        <ul>
          {project.details.map((s) => (
            <li key={s}>{s.replaceAll('`', '')}</li>
          ))}
        </ul>
        <p className="am-architecture">{project.architecture}</p>
        <dl className="am-metrics">
          {project.metrics.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <strong>{project.tech.join(' · ')}</strong>
        <div className="am-actions">
          {project.github && (
            <a target="_blank" rel="noreferrer" href={project.github}>
              GitHub <ArrowUpRight size={18} />
            </a>
          )}
          {project.liveDemo && (
            <a target="_blank" rel="noreferrer" href={project.liveDemo}>
              Live demo <ArrowUpRight size={18} />
            </a>
          )}
          {project.altDemo && (
            <a target="_blank" rel="noreferrer" href={project.altDemo}>
              Alternate demo <ArrowUpRight size={18} />
            </a>
          )}
          {project.privateNote && <small>{project.privateNote}</small>}
        </div>
      </article>
    </>
  )
}

function Projects() {
  const [index, select] = useState(0)
  const [reading, setReading] = useState(false)
  const monitor = useRef(null)
  const reader = useRef(null)
  const dismiss = () => {
    setReading(false)
    monitor.current.focus({ preventScroll: true })
  }
  const scrollFile = (step) => {
    const el = reader.current
    el.focus({ preventScroll: true })
    el.scrollBy({ top: step * el.clientHeight * 0.78 })
  }
  const move = (step) => {
    select((n) => wrap(n + step, PROJECTS.length))
    monitor.current.focus({ preventScroll: true })
  }
  // Start keyboard browsing as soon as the monitor is fully in view. Once focused,
  // the local handler takes over. Leave every other interactive control alone.
  useEffect(() => {
    if (reading) return
    const start = (e) => {
      if (
        !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key) ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      if (monitor.current.closest('[inert]') || document.querySelector('dialog[open],.music-pane,.jump-list'))
        return
      if (
        e.target !== document.body &&
        (e.key === 'Enter' || e.target.closest('input,select,textarea,.am-screen'))
      )
        return
      const { top, bottom } = monitor.current.getBoundingClientRect()
      if (top < 64 || bottom > window.innerHeight * 0.84) return
      e.preventDefault()
      monitor.current.focus({ preventScroll: true })
      if (e.key === 'Enter') setReading(true)
      else select((n) => wrap(n + (e.key === 'ArrowDown' ? 1 : -1), PROJECTS.length))
    }
    window.addEventListener('keydown', start)
    return () => window.removeEventListener('keydown', start)
  }, [index, reading])
  const pageSize = 4
  const page = Math.floor(index / pageSize) * pageSize
  const nextPage = () => {
    select(page + pageSize < PROJECTS.length ? page + pageSize : 0)
    monitor.current.focus({ preventScroll: true })
  }
  return (
    <Exhibit
      id="projects"
      title="Projects"
      intro="Browse my builds, from healthcare data to AI coding tools."
    >
      <div className="am-mac" data-reading={reading}>
        <div className="am-stand" aria-hidden="true" />
        <div className="am-bezel" aria-hidden="true">
          <span className="mark">AM</span>
        </div>
        <div
          ref={monitor}
          className="am-screen"
          tabIndex={0}
          role="group"
          aria-label={
            reading
              ? 'Project details. Scroll to read. Escape to return.'
              : 'Project menu. Use up, down and Enter.'
          }
          onKeyDown={(e) => {
            if (reading) {
              if (e.key === 'Escape') {
                e.preventDefault()
                dismiss()
              } else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) {
                e.preventDefault()
                const el = reader.current
                if (e.key === 'Home' || e.key === 'End') el.scrollTop = e.key === 'Home' ? 0 : el.scrollHeight
                else if (e.key.startsWith('Page')) scrollFile(e.key === 'PageDown' ? 1 : -1)
                else el.scrollBy({ top: e.key === 'ArrowDown' ? 44 : -44 })
              }
              return
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              move(e.key === 'ArrowDown' ? 1 : -1)
            } else if (e.key === 'Enter' && e.target === monitor.current) {
              e.preventDefault()
              setReading(true)
            }
          }}
        >
          {reading ? (
            <ProjectFile reader={reader} project={PROJECTS[index]} dismiss={dismiss} />
          ) : (
            <>
              <div className="am-prompt">
                <strong>Projects</strong>
                <button
                  className="am-next-page"
                  title="Next project page"
                  aria-label="Next project page"
                  onClick={nextPage}
                >
                  {page / pageSize + 1}/{Math.ceil(PROJECTS.length / pageSize)} <ChevronRight size="1em" />
                </button>
              </div>
              {PROJECTS.slice(page, page + pageSize).map((p, i) => (
                <button
                  key={p.id}
                  aria-current={index === i + page}
                  onFocus={() => select(i + page)}
                  onClick={() => {
                    select(i + page)
                    setReading(true)
                  }}
                >
                  <Folder aria-hidden="true" />
                  {p.shortTitle}
                  <ArrowUpRight aria-hidden="true" />
                </button>
              ))}
              <div className="am-legend">
                <kbd>
                  <ArrowUp />
                </kbd>
                <kbd>
                  <ArrowDown />
                </kbd>{' '}
                Select
                <kbd>
                  <CornerDownLeft />
                </kbd>{' '}
                Open
              </div>
            </>
          )}
        </div>
      </div>
      <div className="am-keys">
        <button
          aria-label={reading ? 'Scroll project up' : 'Previous project'}
          onClick={() => (reading ? scrollFile(-1) : move(-1))}
        >
          <ArrowUp size={19} />
        </button>
        <button
          aria-label={reading ? 'Scroll project down' : 'Next project'}
          onClick={() => (reading ? scrollFile(1) : move(1))}
        >
          <ArrowDown size={19} />
        </button>
        <button onClick={reading ? dismiss : () => setReading(true)}>{reading ? 'Back' : 'Enter ↵'}</button>
      </div>
    </Exhibit>
  )
}

function Diploma() {
  return (
    <div className="am-diploma">
      <img loading="lazy" src={illustration('frame')} alt="" />
      <div>
        <strong>{degree.institution}</strong>
        <small>{degree.location}</small>
        <Landmark strokeWidth={1} />
        <em>{PROFILE.fullName}</em>
        <b>{degree.degree}</b>
        <span>
          {degree.laps[0].period} — {degree.graduation}
        </span>
        <small>
          CGPA {degree.cgpa} · Final semester SGPA {degree.sgpa}
        </small>
      </div>
    </div>
  )
}

function Education() {
  const [zoom, enlarge] = useState(false)
  return (
    <Exhibit id="education" title="Education" intro="Computer engineering at RAIT, Navi Mumbai.">
      <button className="am-framed" aria-label="Enlarge degree details" onClick={() => enlarge(true)}>
        <Diploma />
      </button>
      {zoom && (
        <Lightbox label="Degree details" type="enlarged" dismiss={() => enlarge(false)}>
          <Diploma />
        </Lightbox>
      )}
    </Exhibit>
  )
}

function Awards() {
  const [index, select] = useState(0)
  const award = ACHIEVEMENTS[index]
  return (
    <Exhibit id="awards" title="Awards" intro="Hackathons and recognition.">
      <div className="am-shelf">
        <img loading="lazy" src={illustration('awards')} alt="" />
        {ACHIEVEMENTS.map((a, i) => (
          <button key={a.id} aria-label={a.title} aria-pressed={i === index} onClick={() => select(i)}>
            <span>{a.rank}</span>
          </button>
        ))}
      </div>
      <div className="am-inscription" aria-live="polite">
        <h3>
          {award.title} · {award.year}
        </h3>
        <p>{award.summary}</p>
        {award.link && (
          <a href={award.link} target="_blank" rel="noreferrer">
            View certificate <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      <Pager
        label="achievement"
        index={index}
        length={ACHIEVEMENTS.length}
        move={(n) => select(wrap(index + n, ACHIEVEMENTS.length))}
      />
    </Exhibit>
  )
}

const emblems = [ChartNoAxesCombined, Network, Database, Cloud, CloudCog, CodeXml]

function Coin({ index, spin = 0 }) {
  const Icon = emblems[index]
  return (
    <span
      className="am-coin"
      data-metal={['silver', 'gold', 'bronze'][index % 3]}
      aria-hidden="true"
      style={{ transform: 'rotateY(' + spin + 'deg)' }}
    >
      <span>
        <Icon strokeWidth={1.8} />
      </span>
      <span>{CERTIFICATIONS[index].shortCode}</span>
    </span>
  )
}

function MedalDetail({ index, dismiss }) {
  const [spin, rotate] = useState(0)
  const grip = useRef(null)
  const dragged = useRef(false)
  const medal = CERTIFICATIONS[index]
  return (
    <Lightbox label={medal.title} type="medal" dismiss={dismiss}>
      <button
        className="am-spin"
        aria-label="Rotate medal"
        onPointerDown={(e) => {
          dragged.current = false
          grip.current = { start: e.clientX, angle: spin }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (grip.current) {
            const dx = e.clientX - grip.current.start
            if (Math.abs(dx) > 5) dragged.current = true
            rotate(grip.current.angle + dx * 1.6)
          }
        }}
        onLostPointerCapture={() => {
          grip.current = null
          rotate((s) => Math.round(s / 180) * 180)
        }}
        onClick={(e) => {
          if (!e.detail || !dragged.current) rotate((s) => s + 180)
        }}
      >
        <Coin index={index} spin={spin} />
        <span>
          <MoveHorizontal size={16} /> Drag or tap to rotate
        </span>
      </button>
      <h3>{medal.title}</h3>
      <strong>{medal.subtitle}</strong>
      <p>{medal.summary}</p>
      <a href={medal.link} target="_blank" rel="noreferrer">
        Verify on {medal.issuer.split(' · ').pop()} <ArrowUpRight size={16} />
      </a>
    </Lightbox>
  )
}

function Credentials() {
  const [opened, setOpened] = useState(false)
  const [index, inspect] = useState(null)
  const first = useRef(null)
  useEffect(() => {
    if (opened) first.current?.focus({ preventScroll: true })
  }, [opened])
  return (
    <Exhibit
      id="credentials"
      title="Credentials"
      intro="Six certifications across data, cloud and full-stack development."
    >
      <div className="am-case" data-open={opened}>
        <img src={illustration('tray')} alt="" loading="lazy" />
        <div className="am-medals">
          {CERTIFICATIONS.map((cert, i) => (
            <button
              key={cert.id}
              ref={i === 0 ? first : null}
              style={{ '--ribbon': cert.accent }}
              disabled={!opened}
              aria-label={cert.title + ' ' + cert.subtitle}
              onClick={() => inspect(i)}
            >
              <Coin index={i} />
            </button>
          ))}
        </div>
        <button
          className="am-glass"
          aria-label={opened ? 'Lower glass lid' : 'Lift glass lid'}
          aria-expanded={opened}
          tabIndex={opened ? -1 : 0}
          onClick={() => setOpened(!opened)}
        />
      </div>
      <button className="am-latch" aria-expanded={opened} onClick={() => setOpened(!opened)}>
        {opened ? 'Close case' : 'Open case'} <ArrowUp className={opened ? 'am-inverted' : ''} size={17} />
      </button>
      {index !== null && <MedalDetail index={index} dismiss={() => inspect(null)} />}
    </Exhibit>
  )
}

export default function Studio() {
  return (
    <div className="am-studio">
      <Skills />
      <Experience />
      <Projects />
      <Education />
      <Awards />
      <Credentials />
      <Exhibit id="interests" title="Interests" intro="What I’m up to after work." notes={<Interests />}>
        <img
          className="am-still"
          src={illustration('modern')}
          loading="lazy"
          alt="Silver headphones on two books beside a glass chessboard and a game controller"
        />
      </Exhibit>
    </div>
  )
}
