import { useEffect, useRef, useState } from 'react'
import { Anchor, Shell, Gem, Star, Fish, Sailboat, Lightbulb } from 'lucide-react'
import './sea.css'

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
    const watch = new IntersectionObserver(([entry]) => el.classList.toggle('reach', entry.isIntersecting))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return (
    <div className="deckhand" aria-hidden="true" ref={actor}>
      <svg
        viewBox="0 0 145 113"
        stroke="#391f20"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#ffb479"
      >
        <path d="M29 80Q59 66 82 73L98 108H11Z" fill="#176487" />
        <path d="M14 104L33 80 54 109H20M78 78L70 108H99Z" fill="#fff0ba" />
        <path d="M18 42Q-4 40 12 26Q17 8 36 15Q57 -6 74 13Q92 6 98 26Q109 41 91 60L31 78Z" fill="#89321b" />
        <path d="M23 49C8 41 4 65 25 64Q38 93 68 84Q97 81 91 43L86 31 67 25 38 30Z" />
        <path d="M16 41Q48 19 98 36L93 18Q53 5 13 26L4 19 1 33Z" fill="#177570" />
        <path d="M26 28Q57 16 85 23" stroke="#71e5bb" fill="none" />
        <path d="M36 52Q42 41 50 50M69 47Q76 38 82 47" fill="none" />
        <path d="M36 61Q56 65 81 55Q75 79 60 78T36 61Z" fill="#fffbde" />
        <path d="M47 70L74 66" strokeWidth="2" />
        <path d="M20 90C2 82 0 98 5 106L25 109Q37 100 22 95L30 91Q29 83 20 90Z" />
        <path d="M86 79Q99 74 105 88L104 101 82 95Z" fill="#176487" />
      </svg>
      <div className="arm">
        <svg viewBox="0 0 70 90" fill="#ffb479" stroke="#391f20" strokeWidth="3" strokeLinejoin="round">
          <g className="roast" transform="rotate(25 37 40)">
            <path d="M30 80V11C20 8 25 -1 35 5C42 -2 52 5 40 12V79Q55 84 37 89Q21 89 30 80Z" fill="#fff7d9" />
            <rect x="5" y="17" width="60" height="49" rx="20" fill="#b83e17" />
            <path d="M17 34Q20 19 47 25" fill="none" stroke="#ffac47" strokeWidth="6" />
          </g>
          <path d="M1 66Q13 62 17 48Q19 36 25 43Q30 47 25 56L42 55Q53 56 48 63L46 74Q45 85 31 84L1 80" />
          <path d="M35 62L47 63M34 69L47 70M33 76L44 77" strokeWidth="2" />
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
export function Pearls({ items, select }) {
  const [board, set] = useState(fresh),
    [picked, pick] = useState(-1),
    [flash, light] = useState([]),
    [won, prize] = useState(0),
    [message, say] = useState('Swap neighbours to line up three.'),
    timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  function choose(i) {
    if (timer.current) return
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
    let next = swap(board, i, picked),
      hits = matches(next)
    if (!hits.length) {
      say('Try another pair or tap Hint.')
      return
    }
    set(next.slice())
    light(hits)
    const award = won % items.length
    select(award)
    prize(won + 1)
    say('Found ' + items[award].shortCode + ' · ' + (award + 1) + ' / ' + items.length)
    timer.current = setTimeout(() => {
      while (hits.length) {
        for (let col = 0; col < 6; col++) {
          const keep = next.filter((_, k) => k % 6 === col && !hits.includes(k))
          for (let row = 5; row >= 0; row--) next[row * 6 + col] = keep.pop() ?? Math.floor(Math.random() * 6)
        }
        hits = matches(next)
      }
      set(hint(next).length ? next.slice() : fresh())
      light([])
      timer.current = null
    }, 360)
  }
  return (
    <div className="sea-box pearls">
      <div className="sea-bar">
        <b>Pearl diver</b>
        <button
          disabled={!!timer.current}
          onClick={() => {
            light(hint(board))
            pick(-1)
            say('Swap the two glowing tiles.')
          }}
        >
          <Lightbulb size={16} /> Hint
        </button>
      </div>
      <div className="pearl-grid">
        {board.map((n, i) => {
          const Icon = jewels[n]
          return (
            <button
              key={i}
              className={flash.includes(i) ? 'gleam' : ''}
              aria-label={['Shell', 'Anchor', 'Gem', 'Star', 'Fish', 'Ship'][n] + ' ' + (i + 1)}
              aria-pressed={picked === i}
              onClick={() => choose(i)}
              style={{ '--gem': shades[n] }}
            >
              <Icon />
            </button>
          )
        })}
      </div>
      <div role="status">{message}</div>
    </div>
  )
}

// A small fixed-coordinate sea stage. Only score and play state enter React.
function harbour() {
  const layer = document.createElement('canvas')
  layer.width = 600
  layer.height = 480
  const c = layer.getContext('2d'),
    sky = c.createLinearGradient(0, 0, 0, 480)
  ;['#257cc8', '#8aeaff', '#fff6ba', '#17a9c3', '#035581'].forEach((hex, i) =>
    sky.addColorStop([0, 0.23, 0.385, 0.39, 1][i], hex),
  )
  c.fillStyle = sky
  c.fillRect(0, 0, 600, 480)
  c.fillStyle = '#fff9cd'
  c.beginPath()
  c.arc(433, 110, 55, 0, 7)
  c.fill()
  for (let i = 0; i < 23; i++) {
    c.fillStyle = '#fffdecaa'
    c.beginPath()
    c.ellipse((i * 129) % 650, 51 + (i % 4) * 23, 37 + 16 * (i % 5), 7 + (i % 7), 0, 0, 7)
    c.fill()
  }
  for (let i = 0; i < 13; i++) {
    const x = ((i * 184) % 697) - 48
    c.fillStyle = i % 2 ? '#326b7b' : '#48938e'
    c.beginPath()
    c.moveTo(x - 88, 188)
    c.quadraticCurveTo(x, 104 - (i % 4) * 18, x + 85, 188)
    c.fill()
  }
  for (let i = 0; i < 150; i++) {
    c.fillStyle = '#a8fff555'
    c.fillRect((i * 141) % 600, 191 + ((i * 51) % 287), 5 + (i % 34), 2)
  }
  return layer
}
function disc(c, x, y, r, color) {
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fillStyle = color
  c.fill()
}
function boat(c) {
  c.lineWidth = 3
  c.strokeStyle = '#3c1c20'
  function path(d, color) {
    const p = new Path2D(d)
    c.fillStyle = color
    c.fill(p)
    c.stroke(p)
  }
  path('M0 13V-70L29 -65 13 -60 0 -59', '#c9331a')
  path('M-6 -52Q-35 -40 -31 -13L-5 -16Z M5 -52L30 -17 6 -15Z', '#fffadc')
  path('M-52 -10Q0 -2 55 -12L32 16H-32Z', '#9a4c23')
  path('M-42 -3H45L40 3H-37Z', '#f9b942')
  for (let i = -2; i <= 2; i++) disc(c, i * 12, 9, 3, '#371913')
  path('M-59 16Q-34 9 -20 17Q-4 9 13 17Q28 8 59 16Q20 24 -59 16', '#aeffff')
}
function fruit(c, f) {
  const [shadow, mid, light] = [
    ['#561531', '#f32c54', '#ff9287'],
    ['#a1390b', '#ff9a00', '#ffeb7b'],
    ['#064738', '#52b641', '#e7fa71'],
  ][f.type]
  const grad = c.createRadialGradient(-12, -13, 1, 0, 0, 35)
  grad.addColorStop(0, light)
  grad.addColorStop(0.48, mid)
  grad.addColorStop(1, shadow)
  disc(c, 0, 0, 35, grad)
  c.strokeStyle = '#421e20'
  c.lineWidth = 3
  c.stroke()
  if (f.type === 2) {
    c.strokeStyle = '#176336'
    c.lineWidth = 4
    for (let i = -1; i <= 1; i++) {
      c.beginPath()
      c.moveTo(i * 12, -30)
      c.quadraticCurveTo(i * 36, 0, i * 12, 30)
      c.stroke()
    }
  }
  c.beginPath()
  c.ellipse(-14, -17, 9, 4, -0.6, 0, 7)
  c.fillStyle = '#fff9'
  c.fill()
  c.beginPath()
  c.ellipse(7, -37, 15, 6, -0.55, 0, 7)
  c.fillStyle = '#218e42'
  c.fill()
  c.lineWidth = 2
  c.strokeStyle = '#164330'
  c.stroke()
}
function setup(siege) {
  return {
    siege,
    time: 0,
    score: 0,
    spawn: 0,
    trail: [],
    shots: [],
    bits: [],
    targets: [],
    sky: harbour(),
    cool: 0,
    combo: 0,
    last: -1,
  }
}
function hit(g, f) {
  f.dead = true
  g.combo = g.time - g.last < 0.6 ? g.combo + 1 : 1
  g.last = g.time
  g.score += g.combo * 10
  for (let i = 0; i < 22; i++)
    g.bits.push({
      x: f.x,
      y: f.y,
      vx: Math.random() * 420 - 210,
      vy: -Math.random() * 330,
      life: 0.35 + Math.random() * 0.4,
      color: g.siege ? ['#ffdb52', '#fffad7', '#fc5727'][i % 3] : ['#ff3d50', '#ffcc19', '#aacc37'][f.type],
    })
  if (!g.siege)
    for (const sign of [-1, 1]) g.bits.push({ ...f, part: sign, vx: sign * 135, vy: -120, life: 0.85 })
}
function cut(g, x, y) {
  const a = g.trail.at(-1) || { x, y },
    dx = x - a.x,
    dy = y - a.y
  g.trail.push({ x, y, t: g.time })
  for (const f of g.targets) {
    const t = Math.min(1, Math.max(0, ((f.x - a.x) * dx + (f.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
    if (!f.dead && Math.hypot(a.x + dx * t - f.x, a.y + dy * t - f.y) < 38) hit(g, f)
  }
}
function paintSea(c, g, dt) {
  const { siege } = g
  g.time += dt
  g.cool -= dt
  g.spawn -= dt
  c.drawImage(g.sky, 0, 0)
  if (g.spawn <= 0) {
    const sign = Math.random() < 0.5 ? 1 : -1
    g.targets.push(
      siege
        ? { x: sign > 0 ? -35 : 635, y: 208 + Math.random() * 126, vx: sign * (65 + g.time * 3), vy: 0 }
        : {
            x: 300 - sign * (60 + Math.random() * 148),
            y: 512,
            vx: sign * (60 + Math.random() * 145),
            vy: -635 - Math.random() * 151,
            type: Math.floor(Math.random() * 3),
          },
    )
    g.spawn = siege ? 1.65 - g.time * 0.031 : 0.67 - g.time * 0.014
  }
  for (let k = 0; k < 5; k++) {
    c.beginPath()
    for (let x = -10; x <= 620; x += 5) c.lineTo(x, 215 + 61 * k + Math.sin(x * 0.038 + k + g.time * 2) * 4)
    c.strokeStyle = '#9cefff99'
    c.lineWidth = 2
    c.stroke()
  }
  for (const f of g.targets) {
    f.x += f.vx * dt
    f.y += f.vy * dt
    if (!siege) f.vy += 740 * dt
    c.save()
    c.translate(f.x, f.y)
    c.rotate(siege ? 0.09 * Math.sin(g.time * 4 + f.x * 0.01) : f.x * 0.016)
    if (siege) boat(c)
    else fruit(c, f)
    c.restore()
  }
  if (siege) {
    c.lineWidth = 15
    c.lineCap = 'round'
    c.strokeStyle = '#432422'
    const stretch = Math.max(0, g.cool * 80)
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(300, 489)
      c.lineTo(300, 449)
      c.lineTo(300 + 39 * s, 402)
      c.strokeStyle = '#432422'
      c.lineWidth = 17
      c.stroke()
      c.strokeStyle = '#ca792e'
      c.lineWidth = 9
      c.stroke()
      c.beginPath()
      c.moveTo(300 + 39 * s, 402)
      c.lineTo(300, 411 + stretch)
      c.lineWidth = 5
      c.strokeStyle = '#49241c'
      c.stroke()
    }
    disc(c, 300, 411 + stretch, 15, '#202e3f')
    for (const ball of g.shots) {
      ball.t += dt / 0.32
      const x = 300 + (ball.x - 300) * ball.t,
        y = 411 + (ball.y - 411) * ball.t - Math.sin(ball.t * Math.PI) * 113
      disc(c, x, y, 14 - 5 * ball.t, '#182032')
      disc(c, x - 3, y - 3, 4, '#d3e5ef')
      if (ball.t >= 1) {
        const f = g.targets.find((o) => !o.dead && Math.hypot(o.x - ball.x, o.y - 18 - ball.y) < 55)
        if (f) hit(g, f)
        else
          for (let j = 0; j < 9; j++)
            g.bits.push({
              ...ball,
              vx: Math.random() * 120 - 60,
              vy: -Math.random() * 150,
              life: 0.37,
              color: '#fff',
            })
      }
    }
    g.shots = g.shots.filter((o) => o.t < 1)
  } else {
    g.trail = g.trail.filter((o) => g.time - o.t < 0.13)
    for (const [j, p] of g.trail.entries())
      if (j) {
        c.beginPath()
        c.moveTo(g.trail[j - 1].x, g.trail[j - 1].y)
        c.lineTo(p.x, p.y)
        c.strokeStyle = 'white'
        c.lineWidth = (11 * j) / g.trail.length
        c.stroke()
      }
  }
  g.targets = g.targets.filter((f) => !f.dead && f.y < 530 && f.x > -65 && f.x < 665)
  for (const b of g.bits) {
    b.x += dt * b.vx
    b.y += dt * b.vy
    b.life -= dt
    b.vy += dt * 740
    c.save()
    c.translate(b.x, b.y)
    if (b.part) {
      c.rotate(b.part * (1 - b.life) * 4)
      c.beginPath()
      c.rect(b.part < 0 ? -43 : 0, -49, 43, 96)
      c.clip()
      fruit(c, b)
      c.fillStyle = '#fff5ae'
      c.fillRect(-4, -33, 8, 66)
    } else disc(c, 0, 0, Math.max(0.1, b.life * 10), b.color)
    c.restore()
  }
  g.bits = g.bits.filter((b) => b.life > 0)
  c.font = 'bold 23px monospace'
  c.fillStyle = '#112d47'
  c.fillRect(0, 0, 600, 43)
  c.fillStyle = '#ffedaf'
  c.fillText('SCORE ' + String(g.score).padStart(4, '0'), 16, 29)
  c.fillText(Math.max(0, Math.ceil(25 - g.time)) + ' s', 515, 29)
  if (g.combo > 1 && g.time - g.last < 0.65) c.fillText('COMBO ×' + g.combo, 239, 29)
}

export function SeaGame({ siege }) {
  const ref = useRef(),
    game = useRef(),
    [state, set] = useState('Play'),
    running = state === 'Pause'
  useEffect(() => {
    const c = ref.current.getContext('2d')
    const g = (game.current ??= setup(siege))
    if (!running) {
      if (state === 'Play') {
        g.targets = siege
          ? [
              { x: 180, y: 285 },
              { x: 396, y: 234 },
            ].map((f) => ({ ...f, vx: 0, vy: 0 }))
          : [0, 1, 2].map((type) => ({ type, x: 148 + type * 149, y: type === 1 ? 138 : 235, vx: 0, vy: 0 }))
        g.spawn = 1
        paintSea(c, g, 0)
      }
      return
    }
    let frame,
      last = performance.now()
    function tick(t) {
      if (ref.current.closest('[inert]') || document.querySelector('dialog[open]')) {
        set('Resume')
        return
      }
      paintSea(c, g, Math.max(0, Math.min(0.04, (t - last) * 0.001)))
      last = t
      if (g.time >= 25) set('Replay')
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const pause = () => set('Resume')
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.4) pause()
      },
      { threshold: 0.4 },
    )
    watch.observe(ref.current)
    window.addEventListener('blur', pause)
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      window.removeEventListener('blur', pause)
    }
  }, [state, siege])
  function act(e) {
    if (!running) return
    const g = game.current,
      r = ref.current.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 600) / r.width,
      y = ((e.clientY - r.top) * 480) / r.height
    if (!siege) cut(g, x, y)
    else if (g.cool <= 0) {
      g.shots.push({ x, y, t: 0 })
      g.cool = 0.22
    }
  }
  return (
    <div className="sea-box">
      <div className="sea-bar">
        <b>{siege ? 'Fleet breaker' : 'Orchard rush'}</b>
        <button
          onClick={() => {
            if (!running) ref.current.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' })
            if (state === 'Play' || state === 'Replay') game.current = setup(siege)
            set(running ? 'Resume' : 'Pause')
          }}
        >
          {state}
        </button>
      </div>
      <canvas
        width="600"
        height="480"
        ref={ref}
        aria-label={siege ? 'Aim the slingshot' : 'Slice fruit'}
        style={{ touchAction: running ? 'none' : 'pan-y' }}
        onPointerDown={(e) => {
          if (!running) return
          e.currentTarget.setPointerCapture(e.pointerId)
          game.current.trail = []
          act(e)
        }}
        onPointerMove={(e) => {
          if (!siege && e.currentTarget.hasPointerCapture(e.pointerId)) act(e)
        }}
      />
      <div role="status">
        {state === 'Replay'
          ? 'Time’s up · ' + game.current.score + ' points'
          : siege
            ? 'Tap ahead of a ship to fire.'
            : 'Swipe through fruit to chain cuts.'}
      </div>
    </div>
  )
}
