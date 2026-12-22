import { useEffect, useRef, useState } from 'react'
import { reduced } from './themes'

export function Circuit({ index, select, jobs }) {
  const path =
    'M363 51 Q435 33 448 58 Q455 73 435 91 L365 148 Q357 156 339 154 L288 149 Q262 148 267 168 Q269 177 284 186 L346 221 Q364 232 348 246 Q336 255 310 244 L196 192 Q178 185 169 202 L156 224 Q147 242 124 234 L51 207 Q32 200 41 179 L89 65 Q94 53 110 56 L131 60 Q147 64 151 84 L155 107 Q158 127 174 118 L237 81 Q254 71 268 72 L295 75 Q308 76 314 67 Q317 60 333 57 Z'
  return (
    <svg className="pg-track" viewBox="0 0 480 285" aria-label="Career circuit">
      <defs>
        <path id="pg-circuit" d={path} fill="none" pathLength="100" />
      </defs>
      <use href="#pg-circuit" stroke="#16171b" strokeWidth="17" />
      <use href="#pg-circuit" stroke="#fbfaf2" strokeWidth="1.3" strokeDasharray=".6 .5" />
      <use
        href="#pg-circuit"
        stroke="#ef3828"
        strokeWidth="3"
        strokeDasharray="6 11"
        transform="translate(0 -7)"
      />
      <g transform="translate(385,17) rotate(-12)">
        {Array.from({ length: 18 }, (_, i) => (
          <rect
            key={i}
            width="5"
            height="5"
            x={5 * (i % 6)}
            y={Math.floor(i / 6) * 5}
            fill={(i + Math.floor(i / 6)) % 2 ? 'white' : '#111'}
          />
        ))}
      </g>
      {[
        [436, 91],
        [284, 186],
        [89, 65],
      ].map(([x, y], i) => (
        <g
          key={i}
          role="button"
          tabIndex="0"
          aria-label={jobs[i].role}
          aria-pressed={index === i}
          onClick={() => select(i)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              select(i)
            }
          }}
        >
          <circle
            cx={x}
            cy={y}
            r="23"
            fill={index === i ? '#da211b' : '#18191d'}
            stroke="#f3f3ed"
            strokeWidth="4"
          />
          <text x={x} y={y + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="white">
            0{i + 1}
          </text>
        </g>
      ))}
      <g className="pg-tracer" aria-hidden="true" pointerEvents="none">
        <circle r="12" fill="#ff392440" />
        <circle r="6" fill="#ff3026" stroke="#fff" strokeWidth="2" />
        <animateMotion dur="8s" repeatCount="indefinite" path={path} />
      </g>
    </svg>
  )
}

export function StartLights() {
  const [phase, set] = useState('ready')
  const [lights, light] = useState(0)
  const [best, record] = useState(null)
  const [time, result] = useState(null)
  const start = useRef()
  const waiting = phase === 'wait'
  useEffect(() => {
    if (!waiting) return
    const timers = [1, 2, 3, 4, 5].map((i) => setTimeout(() => light(i), i * 480))
    timers.push(
      setTimeout(
        () => {
          start.current = performance.now()
          set('go')
          light(0)
        },
        3200 + Math.random() * 2000,
      ),
    )
    return () => timers.forEach(clearTimeout)
  }, [waiting])
  function tap() {
    if (waiting) {
      set('early')
      light(0)
      return
    }
    if (phase !== 'go') {
      set('wait')
      return
    }
    const ms = Math.round(performance.now() - start.current)
    result(ms)
    record(Math.min(ms, best ?? Infinity))
    set('done')
  }
  return (
    <div className="pg-lights">
      <small>
        Reaction test <span>Best {best === null ? '—' : best + ' ms'}</span>
      </small>
      <div className="pg-tower" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} className={lights > i ? 'on' : ''} />
        ))}
      </div>
      <strong role="status">
        {
          { ready: 'Lights out', wait: 'Hold steady', go: 'Go!', early: 'Jump start', done: time + ' ms' }[
            phase
          ]
        }
      </strong>
      <p>Tap when all five red lights go out.</p>
      <button className="pg-link" onClick={tap}>
        {waiting || phase === 'go' ? 'Launch' : phase === 'ready' ? 'Start test' : 'Try again'}
      </button>
    </div>
  )
}

export function PixelEffects() {
  useEffect(() => {
    function burst(e) {
      if (reduced() || !e.target.closest('.theme-arcade') || e.target.closest('.field')) return
      for (let i = 0; i < 10; i++) {
        const el = document.createElement('i')
        el.className = 'pg-spark'
        el.style.cssText =
          'left:' +
          e.clientX +
          'px;top:' +
          e.clientY +
          'px;background:' +
          ['#69fff4', '#ffe04a', '#ff78b8'][i % 3]
        ;(e.target.closest('dialog') || document.body).append(el)
        const angle = i * 0.628,
          r = 24 + Math.random() * 29
        const anim = el.animate(
          [
            { transform: 'translate(0,0)' },
            {
              transform:
                'translate(' + Math.cos(angle) * r + 'px,' + (Math.sin(angle) * r + 12) + 'px) scale(.3)',
              opacity: 0,
            },
          ],
          { duration: 470, easing: 'steps(9)' },
        )
        anim.onfinish = () => el.remove()
      }
    }
    window.addEventListener('pointerdown', burst)
    return () => window.removeEventListener('pointerdown', burst)
  }, [])
}
