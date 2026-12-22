import { useEffect, useRef, useState } from 'react'
import { Anchor, Shell, Gem, Star, Fish, Sailboat, Lightbulb, Award, LockKeyhole } from 'lucide-react'
import './sea.css'
import { Effects, unlock, cue } from './gameAudio'
import { setup, scenery, drawScene, step, input } from './seaEngine'

export function Ship() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" stroke="#43221c" strokeWidth="3" strokeLinejoin="round">
      <path d="M39 5V62M40 6Q53 1 66 12L54 15 62 22 40 17" fill="#e34424" />
      <path d="M35 15Q22 36 8 43H34ZM44 22Q67 32 70 48L44 45Q52 35 44 22Z" fill="#fffbe5" />
      <path d="M4 48Q40 58 76 49L62 64Q35 74 15 63Z" fill="#ce702e" />
      <path d="M13 56Q37 63 66 56" stroke="#ffdc78" />
      <path d="M4 66Q14 75 23 66Q32 75 41 66Q50 75 59 66Q68 75 77 66" fill="#1aa9ca" stroke="#124567" />
    </svg>
  )
}

export function Captain() {
  const actor = useRef()
  useEffect(() => {
    const el = actor.current
    const observer = new IntersectionObserver(([entry]) => el.classList.toggle('reach', entry.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <div
      className="deckhand"
      ref={actor}
      role="img"
      aria-label="Luffy gives a thumbs up, then reaches for a roast"
    >
      <img src="/worlds/captain.webp" alt="" loading="lazy" />
      <div className="arm">
        <svg className="sleeve" viewBox="0 0 100 60" preserveAspectRatio="none">
          <path fill="#fcc294" d="M0 1L100 7V58L0 56Z" />
          <path fill="#bd7953" d="M0 45Q30 52 100 47V58L0 56Z" />
          <path stroke="#2b1816" strokeWidth="2" d="M0 1L100 7M0 56L100 58" />
        </svg>
        <svg
          className="fist"
          viewBox="0 0 198 250"
          stroke="#2b1816"
          fill="#fcc294"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <g className="roast" transform="rotate(14 96 186)">
            <path
              fill="#fff2cf"
              d="M86 222L86 32C68 27 77 3 95 13C112 0 125 25 105 32V222C126 222 119 249 99 240C81 252 67 231 86 222Z"
            />
            <path fill="#dcb893" stroke="none" d="M97 31L103 28V223L111 225L97 231Z" />
            <path
              fill="#9d3116"
              d="M54 42Q98 30 136 44C165 48 171 70 168 102Q167 142 128 143Q92 150 54 140Q23 132 24 90Q20 56 54 42Z"
            />
            <path fill="#e06420" stroke="none" d="M32 87Q23 47 84 43T158 72Q103 110 32 87Z" />
            <path fill="#772412" d="M55 43C35 52 26 112 56 139M136 44Q167 90 128 143" strokeWidth="4" />
            <path stroke="#ffc471" strokeWidth="6" fill="none" d="M64 55Q82 47 104 50M115 51L122 53" />
            <path
              stroke="#601808"
              fill="none"
              strokeWidth="4"
              d="M64 94Q91 112 123 110M66 111Q85 125 119 126"
            />
          </g>
          <path d="M1 153Q23 155 38 140L58 126Q68 119 84 124L128 141Q142 149 135 163Q146 174 136 186Q141 201 129 208Q128 224 108 225L67 219Q53 218 41 211Q26 202 1 204" />
          <path
            stroke="none"
            fill="#bd7953"
            d="M0 193Q35 189 56 203Q68 209 105 213Q113 215 127 208Q125 226 106 223L67 217Q53 217 41 209Q28 201 0 203Z"
          />
          <path
            fill="none"
            d="M135 163L98 153M136 186L99 178M129 208L92 201M45 164Q72 141 83 149L107 160Q113 171 99 175L84 173Q83 187 75 191"
          />
          <path
            stroke="#935337"
            strokeWidth="1.5"
            fill="none"
            d="M92 168L96 161Q104 161 106 168M85 185L81 191M53 154L61 150"
          />
        </svg>
      </div>
    </div>
  )
}

const jewels = [Shell, Anchor, Gem, Star, Fish, Sailboat]
const shades = ['#d73853', '#0868cc', '#0a936b', '#db8111', '#9b46bf', '#1387a9']
const adjacent = (a, b) => Math.abs((a % 6) - (b % 6)) + Math.abs(Math.floor(a / 6) - Math.floor(b / 6)) === 1
function swap(b, i, j) {
  const n = b.slice()
  n[i] = b[j]
  n[j] = b[i]
  return n
}
function matches(b) {
  const hits = new Set()
  for (let i = 0; i < 36; i++)
    for (const d of [1, 6]) {
      if (d === 1 && i % 6 > 3) continue
      if (b[i] === b[i + d] && b[i] === b[i + 2 * d]) {
        hits.add(i)
        hits.add(i + d)
        hits.add(i + 2 * d)
      }
    }
  return [...hits]
}
function hint(b) {
  for (let i = 0; i < 36; i++)
    for (const j of [i + 1, i + 6])
      if (j < 36 && adjacent(i, j) && matches(swap(b, i, j)).length) return [i, j]
  return []
}
function fresh() {
  let b = []
  do {
    b = []
    for (let i = 0; i < 36; i++) {
      let n
      do {
        n = Math.floor(Math.random() * 6)
      } while ((i % 6 >= 2 && b[i - 1] === n && b[i - 2] === n) || (b[i - 6] === n && b[i - 12] === n))
      b.push(n)
    }
  } while (!hint(b).length)
  return b
}
// Pack each column from the bottom. Track how far each survivor falls.
function refill(board, hits) {
  const next = [],
    drops = []
  for (let col = 0; col < 6; col++) {
    let dest = 30 + col
    for (let j = dest; j >= 0; j -= 6) {
      if (hits.includes(j)) continue
      next[dest] = board[j]
      drops[dest] = (dest - j) / 6
      dest -= 6
    }
    const gap = (dest - col) / 6 + 1
    for (; dest >= 0; dest -= 6) {
      next[dest] = Math.floor(Math.random() * 6)
      drops[dest] = gap
    }
  }
  return { next, drops }
}
const collectionKey = 'voyage-medals-v1'
export function Pearls({ items, select }) {
  const [board, set] = useState(fresh),
    [picked, pick] = useState(-1),
    [flash, light] = useState([]),
    [hits, breakTiles] = useState([]),
    [drops, fall] = useState([]),
    [busy, lock] = useState(false),
    [won, prize] = useState(() => {
      try {
        return Math.min(items.length, Math.max(0, parseInt(localStorage.getItem(collectionKey)) || 0))
      } catch {
        return 0
      }
    }),
    [message, say] = useState('Swap neighbours to line up three.'),
    timer = useRef(),
    grid = useRef(),
    tray = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  function choose(i) {
    if (busy) return
    unlock()
    light([])
    if (picked === i) {
      pick(-1)
      return
    }
    if (picked < 0 || !adjacent(i, picked)) {
      pick(i)
      return
    }
    pick(-1)
    const next = swap(board, i, picked)
    if (!matches(next).length) {
      say('No match. Try another pair.')
      return
    }
    lock(true)
    say('Swap neighbours to line up three.')
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    function resolve(b, depth) {
      const broken = matches(b)
      fall([])
      if (!broken.length) {
        if (!hint(b).length) {
          set(fresh())
          say('No moves left. Board shuffled.')
        }
        lock(false)
        return
      }
      set(b)
      breakTiles(broken)
      cue('pop')
      if (depth === 0 && won < items.length) {
        const from = grid.current.children[broken[Math.floor(broken.length / 2)]].getBoundingClientRect()
        const slot = tray.current.children[won].firstElementChild,
          to = slot.getBoundingClientRect()
        if (!still)
          slot.animate(
            [
              {
                transform:
                  'translate(' +
                  (from.x - to.x + (from.width - to.width) / 2) +
                  'px,' +
                  (from.y - to.y + (from.height - to.height) / 2) +
                  'px) scale(0)',
                opacity: 0,
              },
              {
                transform:
                  'translate(' +
                  (from.x - to.x) +
                  'px,' +
                  (from.y - to.y - 12) +
                  'px) scale(1.7) rotate(-24deg)',
                opacity: 1,
                offset: 0.37,
              },
              { transform: 'translate(0,0) scale(.9) rotate(9deg)', offset: 0.9 },
              { transform: 'none' },
            ],
            { duration: 690, easing: 'ease-in-out' },
          )
        select(won)
        prize(won + 1)
        try {
          localStorage.setItem(collectionKey, String(won + 1))
        } catch {}
      }
      timer.current = setTimeout(
        () => {
          const { next, drops } = refill(b, broken)
          set(next)
          breakTiles([])
          fall(drops)
          timer.current = setTimeout(
            () => {
              if (depth === 0 && won < items.length) cue('medal')
              resolve(next, depth + 1)
            },
            still ? 35 : 345,
          )
        },
        still ? 55 : 350,
      )
    }
    resolve(next, 0)
  }
  return (
    <div className="sea-box pearls">
      <div className="sea-bar">
        <b>Pearl diver</b>
        <Effects />
        <button
          disabled={busy}
          onClick={() => {
            light(hint(board))
            pick(-1)
            say('Swap the two glowing tiles.')
          }}
        >
          <Lightbulb size={16} /> Hint
        </button>
      </div>
      <div className="pearl-grid" ref={grid}>
        {board.map((n, i) => {
          const Icon = jewels[n]
          return (
            <button
              key={i}
              className={
                hits.includes(i) ? 'shatter' : drops[i] ? 'tumble' : flash.includes(i) ? 'gleam' : ''
              }
              aria-label={['Shell', 'Anchor', 'Gem', 'Star', 'Fish', 'Ship'][n] + ' ' + (i + 1)}
              aria-pressed={picked === i}
              aria-disabled={busy}
              onClick={() => choose(i)}
              style={{ '--gem': shades[n], '--fall': drops[i] || 0 }}
            >
              <Icon />
              {hits.includes(i) && <i aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <div className="medal-tray" ref={tray} role="group" aria-label="Collected medals">
        {items.map(({ shortCode }, i) => (
          <button
            key={shortCode}
            disabled={i >= won}
            aria-label={shortCode + (i >= won ? ' locked' : ' medal')}
            onClick={() => select(i)}
          >
            <span>{i < won ? <Award /> : <LockKeyhole />}</span>
            {shortCode}
          </button>
        ))}
      </div>
      <div role="status">{message}</div>
    </div>
  )
}
export function SeaGame({ siege }) {
  const ref = useRef(),
    game = useRef(),
    art = useRef()
  const [state, set] = useState('Play'),
    running = state === 'Pause'
  const [ready, loaded] = useState(false)
  const [failed, fail] = useState(false)
  useEffect(() => {
    let alive = true
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || failed) return
        watch.disconnect()
        Promise.all(
          ['coasts', 'loot', 'fighters'].map(async (name) => {
            const im = new Image()
            im.src = '/worlds/' + name + '.webp'
            await im.decode()
            return im
          }),
        )
          .then(([image, loot, fighters]) => {
            if (!alive) return
            art.current = { back: scenery(image, siege), loot, fighters }
            loaded(true)
          })
          .catch(() => {
            if (alive) fail(true)
          })
      },
      { rootMargin: '600px' },
    )
    watch.observe(ref.current)
    return () => {
      alive = false
      watch.disconnect()
    }
  }, [siege, failed])
  useEffect(() => {
    if (!ready) return
    const el = ref.current,
      c = el.getContext('2d')
    c.setTransform(1.5, 0, 0, 1.5, 0, 0)
    const g = (game.current ??= setup(siege, true))
    drawScene(c, g, art.current)
    if (!running) return
    let frame,
      last = performance.now()
    const pause = () => {
      if (!g.done) set('Resume')
    }
    function tick(t) {
      if (document.hidden || el.closest('[inert]') || document.querySelector('dialog[open]')) return pause()
      step(g, Math.max(0, Math.min(0.045, (t - last) / 1000)))
      drawScene(c, g, art.current)
      last = t
      if (g.done) set('Replay')
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.4) pause()
      },
      { threshold: 0.4 },
    )
    watch.observe(el)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', pause)
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
      g.aim = null
      g.anchor = null
      g.trail = []
    }
  }, [state, siege, ready])
  function act(e, action) {
    if (!ready || !running || !e.isPrimary || game.current.done) return
    const el = ref.current,
      r = el.getBoundingClientRect()
    if (action === 'down') el.setPointerCapture(e.pointerId)
    else if (!el.hasPointerCapture(e.pointerId)) return
    input(
      game.current,
      ((e.clientX - r.left) * 600) / r.width,
      ((e.clientY - r.top) * 480) / r.height,
      action,
    )
  }
  return (
    <div className="sea-box">
      <div className="sea-bar">
        <b>{siege ? 'Fleet breaker' : 'Orchard rush'}</b>
        <Effects />
        <button
          onClick={() => {
            if (failed) {
              fail(false)
              return
            }
            unlock()
            if (!running) ref.current.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' })
            if (state === 'Play' || state === 'Replay') game.current = setup(siege)
            set(running ? 'Resume' : 'Pause')
          }}
        >
          {failed ? 'Retry' : state}
        </button>
      </div>
      <canvas
        ref={ref}
        width="900"
        height="720"
        aria-label={siege ? 'Aim Usopp’s slingshot' : 'Slice fruit with Zoro'}
        style={{ touchAction: running ? 'none' : 'pan-y' }}
        onPointerDown={(e) => act(e, 'down')}
        onPointerMove={(e) => act(e, 'move')}
        onPointerUp={(e) => act(e, 'up')}
        onPointerCancel={() => {
          if (game.current) game.current.aim = null
        }}
      />
      <div role="status">
        {failed
          ? 'Art could not load. Tap Retry.'
          : state === 'Replay'
            ? (game.current.won ? 'Victory! ' : 'Try again. ') +
              game.current.score +
              ' / ' +
              game.current.goal
            : siege
              ? 'Aim ahead. Hit red sails twice. Spare green boats.'
              : 'Swipe to slice. Avoid bombs. Three misses end the run.'}
      </div>
    </div>
  )
}
