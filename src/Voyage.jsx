import { memo, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { ShipWheel } from 'lucide-react'

const sequence = (n) => Array.from({ length: n }, (_, i) => i)

const Face = memo(function Face() {
  return (
    <svg className="w-rose" viewBox="-250 -250 500 500" aria-hidden="true">
      <defs>
        <linearGradient id="am-brass" x2="85%" y2="62%">
          {['#54240b', '#ffca54', '#fffada', '#edac36', '#7a3810', '#f9a62f', '#fff4a5', '#7f4213'].map(
            (c, i) => (
              <stop key={i} offset={i / 7} stopColor={c} />
            ),
          )}
        </linearGradient>
        <radialGradient id="am-parchment">
          <stop stopColor="#eaba65" />
          <stop offset=".52" stopColor="#fff6ce" />
          <stop offset=".9" stopColor="#f7d98f" />
          <stop offset="1" stopColor="#ad682d" />
        </radialGradient>
        <radialGradient id="am-rivet" cx="30%" cy="24%" r="78%">
          <stop stopColor="white" />
          <stop offset=".32" stopColor="#ffda6d" />
          <stop offset=".74" stopColor="#c97820" />
          <stop offset="1" stopColor="#65300b" />
        </radialGradient>
      </defs>
      <g stroke="#502410" strokeWidth="3">
        <circle r="247" fill="url(#am-brass)" />
        <circle r="236" fill="#142e3f" />
        <circle r="197" fill="url(#am-brass)" />
        <circle r="186" fill="url(#am-parchment)" />
      </g>
      <g fill="none" stroke="#ffdd82">
        <circle r="231" />
        <circle r="202" />
        {sequence(36).map((i) => (
          <g key={i} transform={`rotate(${10 * i})`}>
            <path d="M-17 -216H17 M0 -220L5 -216 0 -212 -5 -216Z" />
            {i % 6 === 3 && <circle cy="-216" r="9" fill="url(#am-rivet)" />}
          </g>
        ))}
      </g>
      <g stroke="#673514" fill="none">
        {sequence(120).map((i) => (
          <path
            key={i}
            transform={`rotate(${i * 3})`}
            d={`M0 -181V${i % 5 ? -174 : -164}`}
            strokeWidth={i % 5 ? 1 : 2}
          />
        ))}
        <circle r="164" />
        <circle r="160" />
        <circle r="111" />
        <circle r="99" strokeDasharray="2 4" />
        <circle r="73" />
        {sequence(12).map((i) => (
          <path
            key={i}
            transform={`rotate(${i * 30})`}
            d="M0 -159V-112"
            strokeDasharray="2 3"
            opacity=".65"
          />
        ))}
      </g>
      <g textAnchor="middle" fill="#183549" fontFamily="AM Pirata, serif">
        {['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((d, i) => (
          <text
            key={d}
            x={i === 0 ? -21 : Math.sin((i * Math.PI) / 4) * 139}
            y={-Math.cos((i * Math.PI) / 4) * 139 + (i % 2 ? 7 : 11)}
            fontSize={i % 2 ? 19 : 34}
            fill={i === 0 ? '#982c13' : undefined}
          >
            {d}
          </text>
        ))}
      </g>
      {sequence(16).map((i) => {
        const y = i < 8 ? -74 : i % 2 ? -96 : -114
        return (
          <g
            key={i}
            transform={`rotate(${i * 45 + (i < 8 ? 22.5 : 0)})`}
            stroke="#142f40"
            strokeWidth="1"
            strokeLinejoin="round"
          >
            <path d={`M0 0L-17 -27 0 ${y}Z`} fill={i < 8 ? '#b8742b' : '#14364b'} />
            <path d={`M0 0L17 -27 0 ${y}Z`} fill="#fff3c0" />
          </g>
        )
      })}
      <circle r="31" fill="url(#am-brass)" stroke="#492610" strokeWidth="3" />
      <circle r="24" fill="#142e3f" />
    </svg>
  )
})

const nearest = (from, to) => from + ((((to - from) % 360) + 540) % 360) - 180

export function CompassDial({ items, index, select, children, ref }) {
  const needle = useRef(null),
    angle = useRef(0),
    pointer = useRef(null),
    startPoint = useRef(null)
  const step = 360 / items.length
  const motion = useRef(null)
  const [landed, setLanded] = useState(index)
  function rotate(degrees) {
    angle.current = degrees
    needle.current.style.transform = `rotate(${degrees}deg)`
  }
  function settle(target, turns = 0) {
    if (motion.current || pointer.current !== null) return
    const from = angle.current
    const to = nearest(from, target * step) + turns * 360
    rotate(to)
    function land() {
      motion.current = null
      setLanded(target)
      select(target)
    }
    if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      land()
      return
    }
    setLanded(null)
    const animation = needle.current.animate(
      [{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }],
      { duration: turns ? 1650 : 380, easing: turns ? 'cubic-bezier(.14,.63,.19,1)' : 'ease-out' },
    )
    motion.current = animation
    animation.onfinish = land
  }
  useImperativeHandle(ref, () => ({ settle }))
  useLayoutEffect(() => () => motion.current?.cancel(), [])
  function drive(e) {
    if (pointer.current !== e.pointerId) return
    if (startPoint.current) {
      if (Math.hypot(e.clientX - startPoint.current.x, e.clientY - startPoint.current.y) < 6) return
      startPoint.current = null
      setLanded(null)
    }
    const box = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - box.left - box.width / 2,
      dy = e.clientY - box.top - box.height / 2
    if (Math.hypot(dx, dy) < box.width * 0.06) return
    rotate(nearest(angle.current, (Math.atan2(dx, -dy) * 180) / Math.PI))
  }
  function release(e) {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    if (startPoint.current && e.type === 'pointerup') {
      spin()
      return
    }
    const slot = Math.round(angle.current / step)
    settle(((slot % items.length) + items.length) % items.length)
  }
  function start(e) {
    if (e.button !== 0 || pointer.current !== null || motion.current) return
    pointer.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    startPoint.current = { x: e.clientX, y: e.clientY }
  }
  function spin() {
    settle((index + 1 + Math.floor(Math.random() * (items.length - 1))) % items.length, 3)
  }
  function key(e) {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) spin()
      return
    }
    const next = {
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      Home: 0,
      End: items.length - 1,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    settle((next + items.length) % items.length)
  }
  return (
    <div className="w-instrument">
      <Face />
      <svg className="w-needle" ref={needle} viewBox="-250 -250 500 500" aria-hidden="true">
        <g stroke="#642213" strokeWidth="2" strokeLinejoin="round">
          <path d="M-15 0L0 -190 15 0Z" fill="#ac1e0f" />
          <path d="M0 0L0 -190 15 0Z" fill="#ff4822" stroke="none" />
          <path d="M-15 0L0 115 15 0Z" fill="#214658" />
          <path d="M0 0L0 115 15 0Z" fill="#a4c9d8" stroke="none" />
          <circle r="17" fill="url(#am-rivet)" />
        </g>
        <path d="M-9 0H9" stroke="#67370c" strokeWidth="3" />
      </svg>
      <div
        className="w-drag"
        role="slider"
        tabIndex={0}
        aria-label="Skill compass"
        aria-valuemin={1}
        aria-valuemax={items.length}
        aria-valuenow={index + 1}
        aria-valuetext={items[index].name}
        onPointerDown={start}
        onPointerMove={drive}
        onLostPointerCapture={release}
        onPointerCancel={release}
        onPointerUp={release}
        onKeyDown={key}
      />
      {children({ items, index: landed, select: settle })}
      <div className="w-heading-strip">
        Tap to spin or drag <b>{String(index * step).padStart(3, '0')}°</b>
      </div>
    </div>
  )
}

const notes = [
  ['Nami · Navigator', 'Even a Log Pose needs good data.'],
  ['Luffy · Captain', 'From East Blue to the Grand Line!'],
  ['Franky · Shipwright', 'Eight builds. Pick an island.'],
  ['Zoro · Swordsman', 'Three swords. Still lost on campus.'],
  ['Usopp · Lookout', 'Observation Haki comes in handy.'],
  ['Robin · Archaeologist', 'No Poneglyph left unread.'],
  ['Sanji · Cook', 'Shore leave? I’ll pack the meat.'],
]
export function CrewNote({ n }) {
  const [by, line] = notes[n]
  return (
    <aside className="w-crew">
      <svg
        viewBox="0 0 80 80"
        fill="none"
        stroke="#392317"
        strokeWidth="2.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <g transform="rotate(-10 40 40)">
          <path d="M38 12V58M39 16Q54 7 67 19L57 23 67 31Q54 23 38 31Z" fill="#c43820" />
          <path d="M33 20Q19 31 13 49Q24 45 33 48ZM43 33Q56 35 63 48L43 48Z" fill="#fff7ca" />
          <path d="M8 52Q40 60 72 50L62 65H20Z" fill="#bd6922" />
          <path
            d="M5 64Q12 70 20 64Q27 70 35 64Q42 70 50 64Q57 70 65 64Q71 70 76 64M14 71Q21 76 28 71M45 71Q52 76 59 71"
            stroke="#07577a"
          />
          <path d="M18 11L20 18 26 20 20 22 18 29 16 22 9 20 16 18Z" fill="#fac547" />
        </g>
      </svg>
      <div>
        <b>{by}</b>
        {line}
      </div>
      <ShipWheel aria-hidden="true" className="w-wheel" size={40} />
    </aside>
  )
}

export function RollingTitle({ title, id }) {
  return (
    <h2 id={id} aria-label={title}>
      {title.split(' ').map((word, i) => (
        <span key={i} aria-hidden="true">
          {[...word].map((letter, j) => (
            <i style={{ '--beat': j + i * 5 }} key={j}>
              {letter}
            </i>
          ))}
        </span>
      ))}
    </h2>
  )
}

export function Swell() {
  return (
    <svg className="w-swell" viewBox="0 0 1400 150" preserveAspectRatio="none" aria-hidden="true">
      {['#fffcdf', '#69d5d4', '#279abd', '#146688'].map((color, i) => (
        <path
          key={color}
          style={{ '--tide': 12 - i * 1.8 + 's', '--direction': i % 2 ? 'reverse' : 'normal' }}
          fill={color}
          stroke="#155778"
          strokeWidth="2"
          d={
            `M${-400 + i * 48} ${47 + i * 29} ` +
            'q55 28 100 -18 q-4 15 -13 18 q74 32 113 0 '.repeat(11) +
            ' v200 h-2200Z'
          }
        />
      ))}
    </svg>
  )
}
