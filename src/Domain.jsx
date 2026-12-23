import { useRef, useState, useLayoutEffect, useEffect } from 'react'
import { ArrowLeft, ArrowRight, ArrowDown, VolumeX, Volume2 } from 'lucide-react'
import { PROFILE } from './data/portfolioData'
import { jump, clamp, reduced } from './themes'
import { Slashes, Fragments, useDismantle, Fire } from './domainEffects'
import './domain.css'

const titles = [
  'Hand seals',
  'Limitless',
  'Ten Shadows',
  'The Academy',
  'King of Curses',
  'The challengers',
  'Divine Flame',
]
const script = ['掌印', '無下限', '十種影法術', '呪術高専', '呪いの王', '決戦', '竈']
const names = {
  experience: ['Cursed technique · Blue', 'Reversal · Red', 'Hollow Purple'],
  projects: [
    'Divine Dog',
    'Nue',
    'Great Serpent',
    'Max Elephant',
    'Rabbit Escape',
    'Round Deer',
    'Piercing Ox',
    'Mahoraga',
  ],
  education: ['Tokyo Jujutsu High'],
  awards: ['Sukuna · Shibuya', 'Sukuna · Heian era'],
  credentials: [
    'Hajime Kashimo',
    'Yuji Itadori',
    'Yuta Okkotsu',
    'Maki Zenin',
    'Hiromi Higuruma',
    'Mahoraga',
  ],
  interests: ['Sukuna · Fūga'],
}
const number = (i) => String(i + 1).padStart(2, '0')
const sheets = {
  experience: ['limitless', 2, 0],
  education: ['limitless', 2, 3],
  projects: ['shadows', 4, 0],
  awards: ['rivals', 4, 0],
  credentials: ['rivals', 4, 2],
}
function Portrait({ id, index }) {
  const [sheet, cols, offset] = sheets[id] || ['furnace', 1, 0]
  const slot = offset + index
  return (
    <span
      className={'jj-portrait jj-' + sheet}
      role="img"
      aria-label={names[id][index]}
      style={{
        backgroundImage: 'url(/domain/' + sheet + '.webp)',
        backgroundSize: cols > 1 ? cols * 100 + '% 200%' : 'cover',
        backgroundPosition:
          cols > 1
            ? ((slot % cols) / (cols - 1)) * 100 + '% ' + Math.floor(slot / cols) * 100 + '%'
            : 'center 82%',
      }}
    />
  )
}

function Score({ score, screening, blocked }) {
  const offset = score?.seconds ?? 0
  const handled = useRef(null)
  const player = useRef()
  const [playing, set] = useState(false)
  function silence() {
    const audio = player.current
    if (!audio) return
    audio.muted = true
    audio.pause()
    set(false)
  }
  useLayoutEffect(() => {
    const audio = player.current
    const hide = () => {
      if (document.hidden) silence()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', silence)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', silence)
      audio.muted = true
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [])
  useLayoutEffect(() => {
    if (blocked) silence()
  }, [blocked])
  // Buffer the continuation during the film. A completed intro can start it
  // only once, even if the gallery is later opened and closed.
  useLayoutEffect(() => {
    const audio = player.current
    if (screening) {
      audio.preload = 'auto'
      audio.src = '/domain/score.m4a'
      return
    }
    if (!score || handled.current === score) return
    handled.current = score
    if (audio.readyState) audio.currentTime = score.seconds
    if (score.continueMusic && !blocked && !document.hidden) toggle()
  }, [screening, score])
  function toggle() {
    const audio = player.current
    if (blocked || document.hidden || !audio.paused) return silence()
    if (!audio.src) audio.src = '/domain/score.m4a'
    // WebKit can discard an early seek if the user pauses during the first request.
    if (audio.readyState && audio.currentTime < offset) audio.currentTime = offset
    audio.muted = false
    set(true)
    audio.play().catch(() => {
      if (audio.paused) silence()
    })
  }
  return (
    <>
      <audio
        ref={player}
        preload="none"
        muted={!playing}
        onLoadedMetadata={({ currentTarget }) => {
          const start = screening ? 12.1 : offset
          if (start) currentTarget.currentTime = start
        }}
        onPause={(event) => {
          if (event.currentTarget.paused) silence()
        }}
      />
      <button
        aria-label={playing ? 'Mute shrine music' : 'Unmute shrine music'}
        title={playing ? 'Mute shrine music' : 'Unmute shrine music'}
        className="jj-audio"
        onClick={toggle}
      >
        {playing ? <Volume2 /> : <VolumeX />}
      </button>
    </>
  )
}

function Shrine() {
  return (
    <section id="hero" className="jj-hero cover-sorcery">
      <div className="jj-stage">
        <div className="jj-temple" />
        <div className="jj-inscription" aria-hidden="true">
          <span>領域展開</span>
          <span>伏魔御廚子</span>
        </div>
        <div className="jj-name">
          <h1>{PROFILE.fullName}</h1>
          <p>{PROFILE.role}</p>
          <Fragments />
        </div>
        <button className="down-hint" onClick={() => jump('skills')} aria-label="Explore skills">
          <span>Enter the shrine</span>
          <ArrowDown size={17} />
        </button>
      </div>
    </section>
  )
}

function Chapter({ chapter, n, Record }) {
  const [id, name, items] = chapter
  const [index, pick] = useState(0)
  const item = items[index]
  const count = items.length
  const color =
    id === 'experience'
      ? ['#75bdff', '#ff4c40', '#b88aff'][index]
      : id === 'interests'
        ? '#ffa152'
        : '#ff493f'
  const step = (by) => pick((index + by + count) % count)
  const title = (
    <header>
      <div className="jj-label">
        <b>{number(n)}</b>
        <i />
        {name}
      </div>
      <h2>{titles[n]}</h2>
    </header>
  )
  const controls = count > 1 && (
    <div className="jj-change">
      <button aria-label={'Previous · ' + name} onClick={() => step(-1)}>
        <ArrowLeft />
      </button>
      <div className="jj-dots">
        {items.map((it, i) => (
          <button
            key={it.id}
            aria-label={it.name || names[id][i]}
            aria-pressed={i === index}
            onClick={() => pick(i)}
          >
            {number(i)}
          </button>
        ))}
      </div>
      <button aria-label={'Next · ' + name} onClick={() => step(1)}>
        <ArrowRight />
      </button>
    </div>
  )
  return (
    <section className="jj-chapter" id={id} aria-label={name} style={{ '--accent': color }}>
      <div className="jj-spread">
        {id === 'skills' ? (
          <>
            <div className="jj-ink">
              {title}
              <h3 aria-live="polite">{item.name}</h3>
              {controls}
              <p className="jj-guide">Hold a seal to dismantle it</p>
            </div>
            <div className="jj-seals" key={index}>
              {item.skills.map((skill, i) => (
                <div className="jj-sign" key={skill}>
                  <i
                    aria-hidden="true"
                    style={{
                      backgroundPosition:
                        ((index * 4 + i) % 6) * 20 + '% ' + (Math.floor((index * 4 + i) / 6) * 100) / 3 + '%',
                    }}
                  />
                  <strong>{skill}</strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <figure key={index} className="jj-art">
              <div className="jj-mask">
                <Portrait id={id} index={index} />
              </div>
              <figcaption>
                <b>{script[n]}</b>
                {names[id][index]}
              </figcaption>
            </figure>
            <div className="jj-ink">
              {title}
              <article key={index} aria-live="polite">
                <Record item={item} id={id} />
              </article>
              {controls}
              {id === 'interests' && (
                <p className="jj-guide">
                  Scroll to open the furnace <ArrowDown size={15} />
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

export default function Domain({ chapters, Record, ending, setEnding, blocked, score, screening }) {
  const root = useRef(),
    rail = useRef()
  const live = ending === 'ready'
  const lost = ending === 'ash' || ending === 'reveal'
  useDismantle(root, live && !blocked)
  useLayoutEffect(() => {
    const el = root.current
    if (ending === 'reveal') window.scrollTo({ top: el.offsetHeight, behavior: 'instant' })
    let frame
    function update() {
      frame = 0
      const h = innerHeight
      const bottom = el.offsetHeight - h
      if (rail.current)
        rail.current.style.transform = 'translateY(' + clamp(scrollY / Math.max(1, bottom)) * 400 + '%)'
      if (!live || blocked) return
      for (const node of el.querySelectorAll('.jj-spread')) {
        const box = node.getBoundingClientRect()
        if (box.top > h || box.bottom < 0) continue
        const reveal = clamp((h - box.top) / (h * 0.63))
        node.style.setProperty('--mask', reduced() ? 0 : (1 - reveal) ** 2)
      }
      if (scrollY >= bottom - 2 && !document.querySelector('dialog[open]')) setEnding('burn')
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [ending, blocked])
  useEffect(() => {
    if (ending !== 'reveal') return
    const timer = setTimeout(() => setEnding('ash'), reduced() ? 250 : 1900)
    return () => clearTimeout(timer)
  }, [ending])
  return (
    <>
      <div className="jj-domain" ref={root} inert={!live} data-lost={lost}>
        {live && !blocked && <Slashes />}
        <Shrine />
        {chapters.map((chapter, n) => (
          <Chapter key={chapter[0]} chapter={chapter} n={n} Record={Record} />
        ))}
        <div className="jj-fuse" />
      </div>
      {!blocked && (
        <div className="jj-rail" aria-hidden="true">
          <i ref={rail} />
        </div>
      )}
      {live && (
        <div hidden={blocked}>
          <Score score={score} screening={screening} blocked={blocked} />
        </div>
      )}
      {ending === 'burn' && <Fire onWhite={() => setEnding('reveal')} />}
      {ending === 'reveal' && <div className="jj-white" />}
    </>
  )
}
