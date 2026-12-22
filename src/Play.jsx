import { Effects, unlock, motor, cue } from './gameAudio'
import { Maximize, Minimize, ChevronsUp, Disc3 } from 'lucide-react'
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  Play as Start,
  Pause,
  RotateCcw,
  Trophy,
  Gem,
  Flag,
  Wrench,
  Zap,
  Gamepad2,
  Rocket,
  Crown,
  Swords,
  Bot,
  Atom,
  Shield,
  Star,
} from 'lucide-react'
import {
  ALL_SKILLS,
  SKILL_CATEGORIES,
  PROJECTS,
  EXPERIENCES,
  EDUCATION_CIRCUIT as edu,
  ACHIEVEMENTS,
  CERTIFICATIONS,
} from './data/portfolioData.js'
import Interests from './Interests.jsx'
import { grid, raceFrame, loadCars } from './summit'
import { Circuit, StartLights, PixelEffects } from './PlayExtras'
import Pocket from './Pocket'
import './play.css'

const num = (n) => String(n).padStart(2, '0')
const icons = [Zap, Gem, Gamepad2, Rocket, Crown, Swords, Bot, Atom, Shield, Star]
const ship = [
  '....1....',
  '....1....',
  '...121...',
  '.1.131.1.',
  '.1112111.',
  '121222121',
  '1..414..1',
  '...4.4...',
]
const drone = [
  '..1...1..',
  '...111...',
  '.1111111.',
  '112111211',
  '112111211',
  '.1111111.',
  '..1...1..',
  '.11...11.',
]

function sprite(c, matrix, x, y, color) {
  const inks = [null, color, '#271743', '#fff', '#ff668a']
  matrix.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      if (row[j] === '.') continue
      c.fillStyle = inks[row[j]]
      c.fillRect(Math.floor(x) + j * 6 - 27, Math.floor(y) + i * 6 - 24, 6, 6)
    }
  })
}

function initRun(race) {
  if (race) return grid()
  return {
    x: 300,
    dir: 0,
    aim: null,
    dist: 0,
    clock: 0,
    cool: 0,
    bullets: [],
    particles: [],
    targets: ALL_SKILLS.map((skill, i) => ({
      skill,
      lane: [0, -1, 1, 0, 1, -1, -1, 0, 1, 0][i % 10],
      y: 240 - i * 179,
    })),
  }
}

// Coordinates are independent of layout. Only discoveries and game state enter React.
function renderFrame(c, g, race, dt, collect) {
  if (race) return raceFrame(c, g, dt, collect)
  const speed = 124 + g.dist / 150
  g.dist += speed * dt
  g.clock += dt
  c.clearRect(0, 0, 600, 480)
  const delta = g.aim === null ? g.dir * 422 * dt : (g.aim - g.x) * Math.min(dt * 13, 1)
  g.x = Math.min(565, Math.max(35, g.x + delta))
  g.cool -= dt
  if (g.cool <= 0) {
    g.bullets.push({ x: g.x, y: 370 })
    g.cool = 0.19
  }
  c.fillStyle = '#ffc957'
  g.bullets = g.bullets.filter((b) => {
    b.y -= dt * 610
    c.fillRect(b.x - 3, b.y, 6, 19)
    return b.y > 0
  })
  for (let i = 0; i < g.targets.length; i++) {
    const target = g.targets[i]
    const { skill, lane } = target
    const y = (target.y += dt * speed)
    if (y < -120 || y > 560) continue
    const x = 300 + lane * 179 + Math.sin(g.clock * 1.8 + i) * 41
    if (target.hit) continue
    sprite(c, drone, x, y, skill.color)
    const ty = y - 47
    c.font = 'bold 23px Arial'
    const width = c.measureText(skill.name).width + 23
    c.fillStyle = '#101323'
    c.strokeStyle = skill.color
    c.lineWidth = 3
    c.beginPath()
    c.roundRect(x - width / 2, ty - 21, width, 42, 2)
    c.fill()
    c.stroke()
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.fillText(skill.name, x, ty + 8)
    const hit = g.bullets.find((b) => Math.abs(b.x - x) < 34 && Math.abs(b.y - y) < 29)
    if (hit) {
      hit.y = -1
      target.hit = true
      collect(skill.name)
      for (let j = 0; j < 20; j++) {
        const a = (j * Math.PI) / 10
        g.particles.push({
          x,
          y,
          vx: Math.cos(a) * 159,
          vy: Math.sin(a) * 159,
          life: 0.52,
          ink: skill.color,
        })
      }
    }
  }
  sprite(c, ship, g.x, 394, '#83fdf4')
  g.particles = g.particles.filter((p) => {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.life -= dt
    c.fillStyle = p.ink
    c.fillRect(p.x, p.y, p.life * 16, p.life * 16)
    return p.life > 0
  })
  c.fillStyle = '#090916de'
  c.fillRect(0, 0, 600, 42)
  c.fillStyle = '#fff'
  c.font = 'bold 22px monospace'
  c.textAlign = 'left'
  c.fillText('WAVE ' + Math.min(6, 1 + Math.floor(g.dist / 716)) + ' / 6', 16, 29)
  c.textAlign = 'right'
  c.fillText(g.clock.toFixed(2) + ' s', 583, 29)
  c.fillStyle = '#6ceae4'
  c.fillRect(0, 42, 600 * Math.min(1, g.dist / 4397), 4)
  return g.targets.at(-1).y > 520
}

const sidewaysPhone = '(orientation: landscape) and (pointer: coarse)'

function Skills({ race }) {
  const [phase, setPhase] = useState('ready')
  const [found, setFound] = useState([])
  const [finish, setFinish] = useState(null)
  const canvas = useRef(null)
  const game = useRef(null)
  const running = phase === 'go'
  const [wide, expand] = useState(false)
  const thumbs = useRef({})
  // Rotation doesn't provide a user gesture for native fullscreen. The same
  // edge-to-edge layout also works in browsers without element fullscreen.
  useEffect(() => {
    if (!race || !running) return
    const landscape = matchMedia(sidewaysPhone)
    const rotate = () => {
      if (landscape.matches) expand((mode) => mode || 'viewport')
    }
    landscape.addEventListener('change', rotate)
    return () => landscape.removeEventListener('change', rotate)
  }, [race, running])
  useLayoutEffect(() => {
    if (!race) return
    const el = canvas.current
    const resize = () => {
      const { width, height } = el.getBoundingClientRect()
      if (!width || !height) return
      const ratio = wide ? width / height : 960 / 550
      const w = wide ? Math.min(2048, Math.round(width * Math.min(2, devicePixelRatio))) : 1200
      const h = Math.round(w / ratio)
      if (el.width !== w || el.height !== h) {
        el.width = w
        el.height = h
      }
      if (game.current) raceFrame(el.getContext('2d'), game.current, 0, () => {})
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    return () => observer.disconnect()
  }, [race, wide])
  const [best, record] = useState(() => {
    try {
      return race ? Number(localStorage.getItem('summit-pb')) : 0
    } catch {
      return 0
    }
  })
  useEffect(() => {
    if (!race) return
    return loadCars(() => {
      const c = canvas.current?.getContext('2d')
      if (c && game.current) raceFrame(c, game.current, 0, () => {})
    })
  }, [race])
  function full() {
    unlock()
    const box = canvas.current.closest('.pg-machine')
    if (wide) {
      if (document.fullscreenElement === box) document.exitFullscreen().catch(() => {})
      expand(false)
    } else {
      expand(box.requestFullscreen ? 'native' : 'viewport')
      box.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {
        expand((mode) => (mode === 'native' ? 'viewport' : mode))
      })
    }
  }
  useEffect(() => {
    if (!wide) return
    function sync() {
      // A pending native exit can complete after rotation has opened the
      // viewport layout. Only close the session that actually exited.
      if (!document.fullscreenElement) expand((mode) => (mode === 'native' ? false : mode))
    }
    function close(e) {
      if (e.key === 'Escape') expand(false)
    }
    document.addEventListener('fullscreenchange', sync)
    window.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      window.removeEventListener('keydown', close)
    }
  }, [wide])
  useEffect(() => {
    const el = canvas.current
    const c = el.getContext('2d')
    if (!race) c.setTransform(1.5, 0, 0, 1.5, 0, 0)
    if (!game.current) game.current = initRun(race)
    const g = game.current
    if (!running) {
      g.dir = 0
      g.aim = null
      g.turbo = false
      g.brake = false
      renderFrame(c, g, race, 0, () => {})
      return
    }
    let frame,
      engine,
      last = performance.now()
    function tick(now) {
      if (el.closest('[inert]') || document.querySelector('dialog[open]')) {
        setPhase('pause')
        return
      }
      const complete = renderFrame(c, g, race, Math.min(0.04, Math.max(0, (now - last) / 1000)), (name) => {
        if (race) cue('pickup')
        setFound((old) => [...old, name])
      })
      if (race) {
        engine ??= motor()
        engine?.update(g)
        if (complete) cue('finish')
      }
      last = now
      if (complete) {
        if (race && (!best || g.clock < best)) {
          record(g.clock)
          try {
            localStorage.setItem('summit-pb', String(g.clock))
          } catch {}
        }
        setFinish(g.clock.toFixed(2))
        setPhase('end')
      } else frame = requestAnimationFrame(tick)
    }
    const pressed = new Set()
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select,dialog')) return
      if (e.key === 'Escape') setPhase('pause')
      if (race && e.key === 'ArrowDown') {
        e.preventDefault()
        g.brake = e.type === 'keydown'
        return
      }
      if (race && e.key === 'ArrowUp') {
        e.preventDefault()
        g.turbo = e.type === 'keydown'
        return
      }
      if (!['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) return
      e.preventDefault()
      g.aim = null
      const name = e.key.toLowerCase()
      if (e.type === 'keyup') pressed.delete(name)
      else pressed.add(name)
      g.dir =
        Number(pressed.has('arrowright') || pressed.has('d')) -
        Number(pressed.has('arrowleft') || pressed.has('a'))
    }
    const pause = () => setPhase('pause')
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].intersectionRatio < 0.4) pause()
      },
      { threshold: 0.4 },
    )
    obs.observe(el)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', pause)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      engine?.stop()
      for (const pad of Object.values(thumbs.current))
        pad.buttons.forEach((el) => el.removeAttribute('data-held'))
      thumbs.current = {}
      g.dir = 0
      g.aim = null
      g.brake = false
      g.turbo = false
      obs.disconnect()
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', pause)
    }
  }, [race, running, wide])
  // Track each thumb separately. A slide between buttons switches directions
  // without requiring a lift, even while the other thumb holds a pedal.
  function controls(side, value) {
    function press(next) {
      const g = game.current
      if (side === 'steer') {
        g.aim = null
        g.dir = next
      } else {
        g.brake = next === -1
        g.turbo = next === 1
      }
    }
    function setPad(pad, next) {
      if (pad.value === next) return
      pad.value = next
      pad.buttons.forEach((el, i) => el.toggleAttribute('data-held', next === (i ? 1 : -1)))
      press(next)
    }
    function release(e) {
      const pad = thumbs.current[side]
      if (pad?.id !== e.pointerId) return
      setPad(pad, 0)
      delete thumbs.current[side]
    }
    return {
      disabled: !running,
      onPointerDown(e) {
        if (e.button !== 0 || thumbs.current[side]) return
        if (e.pointerType === 'touch') e.preventDefault()
        const button = e.currentTarget
        button.setPointerCapture(e.pointerId)
        const buttons = [...button.parentElement.querySelectorAll('button')]
        const [left, right] = buttons.map((el) => el.getBoundingClientRect())
        const pad = { buttons, id: e.pointerId, center: (left.right + right.left) / 2 }
        thumbs.current[side] = pad
        setPad(pad, value)
      },
      onPointerMove(e) {
        const pad = thumbs.current[side]
        if (!pad || pad.id !== e.pointerId) return
        const offset = e.clientX - pad.center
        if (Math.abs(offset) > 3) setPad(pad, Math.sign(offset))
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onKeyDown(e) {
        if (['Enter', ' '].includes(e.key)) press(value)
      },
      onKeyUp(e) {
        if (['Enter', ' '].includes(e.key)) press(0)
      },
      onBlur() {
        if (!thumbs.current[side]) press(0)
      },
    }
  }
  const steer = (e) => {
    if (!running || thumbs.current.steer || (race && e.pointerType === 'mouse' && !e.buttons)) return
    const box = canvas.current.getBoundingClientRect()
    game.current.aim = ((e.clientX - box.left) / box.width) * 600
  }
  function toggle() {
    if (race) unlock()
    if (race && !running && !wide) {
      if (matchMedia(sidewaysPhone).matches) full()
      else canvas.current.closest('.pg-machine').scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    if (phase === 'end') {
      game.current = initRun(race)
      setFound([])
    }
    setPhase(running ? 'pause' : 'go')
  }
  return (
    <div className="pg-split">
      <div className={'pg-machine' + (wide ? ' race-wide' : '')}>
        {race && (
          <div className="race-title">
            <span>
              <i /> Summit <strong>Sprint</strong>
            </span>
            <div>
              <Effects />
              <button
                className="race-expand"
                aria-label={wide ? 'Exit large race' : 'Expand race'}
                onClick={full}
              >
                {wide ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
            </div>
          </div>
        )}
        {race && (
          <div className="race-pad">
            {[-1, 1].map((dir) => (
              <button
                key={dir}
                aria-label={dir < 0 ? 'Steer left' : 'Steer right'}
                {...controls('steer', dir)}
              >
                {dir < 0 ? '←' : '→'}
              </button>
            ))}
          </div>
        )}
        <div className="pg-readout">
          <span>
            {phase === 'end' ? 'Final score' : race ? 'Pickups' : 'Hits'} {num(found.length)} /{' '}
            {ALL_SKILLS.length}
          </span>
          <button onClick={toggle}>
            {running ? <Pause /> : phase === 'end' ? <RotateCcw /> : <Start />}
            {running
              ? 'Pause'
              : phase === 'pause'
                ? 'Resume'
                : phase === 'end'
                  ? 'Replay'
                  : race
                    ? 'Race'
                    : 'Start'}
          </button>
        </div>
        <div className="pg-screen">
          <canvas
            ref={canvas}
            width={race ? 1200 : 900}
            height={race ? 688 : 720}
            aria-label={race ? 'Skill race' : 'Skill shooter'}
            style={{ touchAction: running ? 'none' : 'pan-y' }}
            onPointerDown={(e) => {
              if (running) {
                e.currentTarget.setPointerCapture(e.pointerId)
                steer(e)
              }
            }}
            onPointerMove={(e) => {
              if (e.buttons || e.pointerType === 'mouse') steer(e)
            }}
          />
          {phase === 'end' && (
            <div className="pg-finish" role="status">
              <Trophy color={found.length >= 20 ? '#ffd464' : found.length >= 14 ? '#dadcef' : '#df9857'} />
              {race ? 'Finish line · P' + game.current.rank + ' / 6' : 'Mission complete'}
              <span>
                {found.length} / {ALL_SKILLS.length} · {finish} s{' '}
                {race && best > 0 && ' · Best ' + best.toFixed(2) + ' s'}
              </span>
            </div>
          )}
        </div>
        <div className="pg-help">
          <span>
            {race ? (
              <>
                <b>← →</b> or drag to steer <em>·</em> <b>↓</b> Brake <em>·</em> <b>↑</b> Boost
              </>
            ) : (
              '← → or drag to aim. Your ship fires automatically.'
            )}
          </span>
          {race && (
            <>
              <button className="race-brake" {...controls('pedals', -1)}>
                <Disc3 size={17} /> Brake
              </button>
              <button {...controls('pedals', 1)}>
                <ChevronsUp size={18} /> Boost
              </button>
            </>
          )}
        </div>
      </div>
      <div className="pg-loadout">
        {SKILL_CATEGORIES.map((cat) => (
          <div key={cat.id}>
            <strong>{cat.name}</strong>
            <p>
              {cat.skills.map((s) => (
                <span className={found.includes(s) ? 'pg-hit' : ''} key={s}>
                  {s}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

function External({ href, children }) {
  return href ? (
    <a className="pg-link" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight />
    </a>
  ) : null
}

function Career({ race }) {
  const [i, set] = useState(0)
  const job = EXPERIENCES[i]
  const emblem = icons[i + 3]
  return (
    <div className="pg-split">
      <div>
        {race && <Circuit index={i} select={set} jobs={EXPERIENCES} />}
        <div className="pg-saves">
          {EXPERIENCES.map((item, j) => (
            <button key={item.id} onClick={() => set(j)} aria-pressed={j === i}>
              {race ? num(j + 1) : React.createElement(icons[j + 3])} {item.role}
              <ChevronRight />
            </button>
          ))}
        </div>
      </div>
      <article key={job.id} className="pg-detail">
        <small>
          {race ? <Flag /> : React.createElement(emblem)}
          {job.period}
        </small>
        <h3>{job.role}</h3>
        <strong>{job.company}</strong>
        {job.highlights.map((h) => (
          <p key={h}>{h}</p>
        ))}
        <div className="pg-tags">{job.stack.join('  /  ')}</div>
      </article>
    </div>
  )
}

function shuffled() {
  const deck = PROJECTS.flatMap((_, i) => [i, i])
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

function Memory({ select }) {
  const [deck, setDeck] = useState(shuffled)
  const [flips, setFlips] = useState([])
  const [matches, setMatches] = useState([])
  const [turns, setTurns] = useState(0)
  useEffect(() => {
    if (flips.length < 2) return
    const timer = setTimeout(() => setFlips([]), 770)
    return () => clearTimeout(timer)
  }, [flips])
  function flip(pos) {
    const id = deck[pos]
    if (matches.includes(id)) {
      select(id)
      return
    }
    if (flips.length === 2 || flips.includes(pos)) return
    if (!flips.length) {
      setFlips([pos])
      return
    }
    setTurns((t) => t + 1)
    if (id === deck[flips[0]]) {
      setMatches([...matches, id])
      setFlips([])
      select(id)
    } else setFlips([...flips, pos])
  }
  return (
    <div className="pg-memory">
      <div className="pg-readout">
        {matches.length === PROJECTS.length ? 'Cleared!' : `Pairs ${matches.length}/${PROJECTS.length}`} ·{' '}
        {turns} turns
        <button
          aria-label="Shuffle cards"
          onClick={() => {
            setDeck(shuffled())
            setMatches([])
            setFlips([])
            setTurns(0)
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <div>
        {deck.map((id, pos) => {
          const won = matches.includes(id)
          const open = won || flips.includes(pos)
          const Icon = icons[id]
          return (
            <button
              key={pos}
              className={won ? 'pg-won' : ''}
              onClick={() => flip(pos)}
              aria-label={open ? PROJECTS[id].shortTitle : 'Flip card ' + (pos + 1)}
            >
              {open ? <Icon /> : '?'}
            </button>
          )
        })}
      </div>
      <p>Match two symbols to open a project, or browse the list.</p>
    </div>
  )
}

function Builds({ race }) {
  const [index, set] = useState(0)
  const p = PROJECTS[index]
  return (
    <div className="pg-split">
      {race ? (
        <div className="pg-saves">
          {PROJECTS.map((item, i) => (
            <button key={item.id} onClick={() => set(i)} aria-pressed={index === i}>
              {num(i + 1)} {item.shortTitle} <ChevronRight />
            </button>
          ))}
        </div>
      ) : (
        <Memory select={set} />
      )}
      <div>
        {!race && (
          <select
            aria-label="Browse all projects"
            value={index}
            onChange={(e) => set(Number(e.target.value))}
          >
            {PROJECTS.map((project, i) => (
              <option key={project.id} value={i}>
                {project.shortTitle}
              </option>
            ))}
          </select>
        )}
        <article className="pg-detail" key={p.id}>
          <small>
            {race ? <Wrench /> : React.createElement(icons[index])} {p.category} · {p.year}
          </small>
          <h3>{p.shortTitle}</h3>
          <p>{p.summary}</p>
          <div className="pg-tags">{p.tech.join('  /  ')}</div>
          <details>
            <summary>Build notes</summary>
            {p.details.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </details>
          <External href={p.github}>GitHub</External>
          <External href={p.liveDemo}>Live demo</External>
          {p.privateNote && <p>{p.privateNote}</p>}
        </article>
      </div>
    </div>
  )
}

function Education({ race }) {
  return (
    <article className="pg-school">
      <div>
        <small>
          {race ? <Flag /> : <Star />} {race ? 'Driver academy' : 'Level complete'} · {edu.graduation}
        </small>
        <h3>{edu.degree}</h3>
        <p>
          {edu.institution}, {edu.location}
        </p>
      </div>
      <div className="pg-stats">
        <div>
          {edu.cgpa}
          <small>CGPA</small>
        </div>
        <div>
          {edu.sgpa}
          <small>Final SGPA</small>
        </div>
      </div>
    </article>
  )
}

function Awards({ race }) {
  return (
    <div className="pg-prizes">
      {ACHIEVEMENTS.map((a) => (
        <article key={a.id}>
          {race ? (
            <Trophy />
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                fillRule="evenodd"
                d="M5 2H19V4H23V10H21V12H18V14H16V16H14V19H18V21H20V23H4V21H6V19H10V16H8V14H6V12H3V10H1V4H5ZM5 6H3V9H5ZM19 6V9H21V6ZM8 4V10H10V4Z"
              />
            </svg>
          )}
          <div>
            <small>
              {a.year} · {a.badge}
            </small>
            <h3>{a.title}</h3>
            <p>{a.summary}</p>
            <External href={a.link}>Finalist certificate</External>
          </div>
        </article>
      ))}
    </div>
  )
}

function Rewards({ race }) {
  const [index, set] = useState(0)
  const cert = CERTIFICATIONS[index]
  return (
    <div className="pg-split">
      <div className="pg-badges">
        {CERTIFICATIONS.map((item, i) => {
          const Icon = icons[i]
          return (
            <button
              key={item.id}
              aria-label={item.title + ' ' + item.subtitle}
              aria-pressed={index === i}
              onClick={() => set(i)}
            >
              <Icon />
              {item.shortCode}
            </button>
          )
        })}
      </div>
      <article className="pg-detail" key={cert.id}>
        <small>{cert.issuer}</small>
        <h3>{cert.title}</h3>
        <strong>{cert.subtitle}</strong>
        <p>{cert.summary}</p>
        <External href={cert.link}>Verify credential</External>
      </article>
    </div>
  )
}

function OffTrack({ race }) {
  return (
    <div className="pg-split">
      <div>
        <Interests />
      </div>
      {race ? <StartLights /> : <Pocket />}
    </div>
  )
}

const chapters = [
  ['skills', 'Skills', 'Skill sprint', 'Skill blaster', Skills],
  ['experience', 'Experience', 'Career circuit', 'Save files', Career],
  ['projects', 'Projects', 'The garage', 'Memory quest', Builds],
  ['education', 'Education', 'Qualifying', 'Academy', Education],
  ['awards', 'Achievements', 'Podium', 'High scores', Awards],
  ['credentials', 'Certifications', 'Race licences', 'Power-ups', Rewards],
  ['interests', 'Interests', 'Off track', 'Side quests', OffTrack],
]

export default function Play({ theme }) {
  const race = theme === 'race'
  return (
    <div className={race ? 'pg pg-race' : 'pg pg-arcade'} key={theme}>
      {!race && <PixelEffects />}
      {chapters.map(([id, label, title, alt, Component], i) => (
        <section id={id} key={id} aria-label={label}>
          <div className="pg-inner">
            <div className="pg-title">
              <h2>{race ? title : alt}</h2>
              <small>
                {num(i + 1)} / {label}
              </small>
            </div>
            <Component race={race} />
          </div>
        </section>
      ))}
    </div>
  )
}
