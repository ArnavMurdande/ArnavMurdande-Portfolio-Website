import { useEffect, useRef, useState } from 'react'

const ink = '#142f31'
const tau = Math.PI * 2
// Wait 1 minute before each ride on the Mumbai theme.
export const POSTMAN_FIRST_DELAY_MS = 60_000
export const POSTMAN_REPEAT_DELAY_MS = 60_000

function Wheel({ x }) {
  return (
    <g transform={`translate(${x} 119)`}>
      <circle r="29" strokeWidth="5" fill="#fff4cd" fillOpacity=".6" />
      <circle r="26" stroke="#d6a55d" strokeWidth="1.5" />
      <g className="w-spokes">
        {[0, 30, 60, 90, 120, 150].map((angle) => (
          <path key={angle} transform={`rotate(${angle})`} strokeWidth="1.2" d="M-26 0H26" />
        ))}
        <circle cy="-22" r="3" fill="#f39826" stroke="none" />
      </g>
      <circle r="4" fill="#ffc34d" />
    </g>
  )
}

function Leg({ near = false }) {
  return (
    <g>
      <path className="crank" strokeWidth="4" />
      <path className="trouser" strokeWidth="13" />
      <path className="trouser" stroke={near ? '#cf9045' : '#765233'} strokeWidth="8" />
      <g className="shoe">
        <path d="M-7 -9H0L2 -6L9 -4Q12 -1 9 0H-7Z" fill={ink} strokeWidth="2" />
        <path d="M-6 1H9" stroke="#ffdc89" strokeWidth="1.6" />
        <path d="M-5 3H6" strokeWidth="3" />
      </g>
    </g>
  )
}

// Solve the knee from the fixed hip and the ankle just behind each pedal.
// Both leg segments stay the same length, even at the top of the stroke.
function fitLeg(group) {
  const trousers = group.querySelectorAll('.trouser')
  const shoe = group.querySelector('.shoe')
  const crank = group.querySelector('.crank')
  return (angle) => {
    const x = 91 + 13 * Math.cos(angle)
    const y = 118 + 13 * Math.sin(angle)
    const dx = x - 4 - 83,
      dy = y - 8 - 75
    const bend = Math.sqrt(27 ** 2 / (dx * dx + dy * dy) - 0.25)
    const kneeX = 83 + dx / 2 + dy * bend
    const kneeY = 75 + dy / 2 - dx * bend
    const line = `M83 75L${kneeX} ${kneeY}L${x - 4} ${y - 8}`
    for (const path of trousers) path.setAttribute('d', line)
    crank.setAttribute('d', `M91 118L${x} ${y}`)
    shoe.setAttribute('transform', `translate(${x} ${y - 3})`)
  }
}

export default function Postman() {
  const bike = useRef()
  const hasRiddenRef = useRef(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (visible) return
    const delay = hasRiddenRef.current ? POSTMAN_REPEAT_DELAY_MS : POSTMAN_FIRST_DELAY_MS
    const timer = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(timer)
  }, [visible])

  useEffect(() => {
    const svg = bike.current
    if (!svg) return
    if (!visible) {
      svg.style.transform = 'translateX(-200%)'
      svg.style.visibility = 'hidden'
      return
    }
    svg.style.visibility = 'visible'
    const wheels = svg.querySelectorAll('.w-spokes')
    const legs = Array.from(svg.querySelectorAll('.crank'), (path) => fitLeg(path.parentNode))
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame,
      last,
      width,
      scale,
      distance = 0,
      progress = 0

    const resize = new ResizeObserver(() => {
      if (!svg.parentNode) return
      width = svg.parentNode.clientWidth
      scale = svg.getBoundingClientRect().width / 182
    })
    resize.observe(svg.parentNode)

    function pose() {
      const rotation = distance / 29
      wheels.forEach((wheel) => wheel.setAttribute('transform', `rotate(${(rotation * 360) / tau})`))
      const angle = rotation / 1.5 + 0.55
      legs[0](angle + Math.PI)
      legs[1](angle)
    }

    function ride(time) {
      if (scale && width) {
        const step = Math.min(time - (last ?? time), 50) * 0.115
        distance += step
        progress += (step * scale) / (width + 182 * scale)
        if (progress >= 1) {
          cancelAnimationFrame(frame)
          hasRiddenRef.current = true
          setVisible(false)
          return
        }
        svg.style.transform = `translateX(${progress * (width + 182 * scale) - 182 * scale}px)`
        pose()
      }
      last = time
      frame = requestAnimationFrame(ride)
    }

    function start() {
      cancelAnimationFrame(frame)
      last = undefined
      if (motion.matches) svg.style.transform = 'translateX(8px)'
      else if (!document.hidden) frame = requestAnimationFrame(ride)
    }

    svg.style.transform = 'translateX(-182px)'
    pose()
    start()
    document.addEventListener('visibilitychange', start)
    motion.addEventListener('change', start)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      document.removeEventListener('visibilitychange', start)
      motion.removeEventListener('change', start)
    }
  }, [visible])

  // Keep .w-road permanently mounted so sibling :nth-child section colors
  // and browser scroll anchoring never shift when the postman hides or returns.
  return (
    <div className="w-road" aria-hidden="true" style={{ overflowAnchor: 'none' }}>
      <svg
        ref={bike}
        viewBox="0 0 182 152"
        stroke={ink}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ visibility: 'hidden', transform: 'translateX(-200%)' }}
      >
        <ellipse cx="94" cy="149" rx="82" ry="3" fill="#142f313b" stroke="none" />
        <path d="M3 67H11M7 76H14M3 95H9" stroke="#b73720" />
        <Wheel x={44} />
        <Wheel x={145} />
        <Leg />
        {/* Rear rack and a lidded postal case, clear of the saddle and rear tyre. */}
        <path d="M21 85H76M26 85L44 119 60 85" strokeWidth="3.5" />
        <rect x="18" y="53" width="45" height="30" rx="4" fill="#cf3921" />
        <rect x="16" y="51" width="49" height="8" rx="3" fill="#ec5831" />
        <path d="M23 60V81M58 60V81" stroke="#89311e" strokeWidth="2" />
        <path d="M28 63H53V78H28Z" fill="#fff1c2" strokeWidth="1.8" />
        <path d="M29 64L40.5 72 52 64" strokeWidth="2" />
        <path d="M44 119L80 80 91 118 44 119M91 118L132 88 83 88M145 119L125 66H136" strokeWidth="4.5" />
        <path d="M84 88H130" stroke="#f4af2a" strokeWidth="1.6" />
        <path d="M70 80H91" strokeWidth="7" />
        <circle cx="91" cy="118" r="8" fill="#de482d" />
        <Leg near />
        <circle cx="91" cy="118" r="3" fill="#f5bb57" strokeWidth="1.5" />
        {/* Steering arm with clean cuff and gripped hand */}
        <path d="M97 46L112 66H132" strokeWidth="13" />
        <path d="M97 46L112 66H132" stroke="#c77943" strokeWidth="8" />
        <path d="M97 46L106 58" stroke="#efb960" strokeWidth="10" />
        <path d="M102 61L110 55" strokeWidth="2.4" />
        <path d="M128 64.5H133.5" stroke="#8e4e24" strokeWidth="1.6" />
        {/* Uniform torso */}
        <path d="M71 74L79 44Q90 34 101 45L97 78Z" fill="#efb960" />
        <path d="M97 44L73 73" strokeWidth="5" />
        <path d="M90 59H96M74 70L96 73" strokeWidth="2" />
        {/* Raised waving arm and anatomically balanced open palm (2-pass seamless outline + fill) */}
        <g className="w-wave">
          {/* Pass 1: Unified outer ink silhouette for forearm + open hand */}
          <path d="M71 55Q60 48 54 34" strokeWidth="10.8" />
          <g transform="translate(54 34) rotate(-20)">
            <path
              d="M-3.4 2.6C-4.2-0.8-5.4-2.8-6.4-5.2L-9.0-9.5C-9.9-11.2-7.5-12.5-6.6-10.7L-4.3-6.2L-5.4-13.5C-5.8-15.4-3.1-16.0-2.6-14.0L-1.8-7.2L-1.3-14.9C-1.3-17.0 1.6-17.0 1.6-14.9L1.6-7.2L3.0-13.4C3.4-15.3 6.0-14.6 5.5-12.7L4.0-5.4C5.1-5.2 6.0-5.7 7.9-7.9C9.4-9.6 11.4-7.7 9.8-5.9C7.8-3.6 6.5-1.5 5.4-0.1C4.5 1.0 3.7 1.8 3.2 2.6Z"
              fill={ink}
              strokeWidth="4.4"
            />
          </g>
          {/* Pass 2: Seamless skin fill spanning forearm -> wrist -> palm -> fingers */}
          <path d="M71 55Q60 48 54 34" stroke="#c77943" strokeWidth="6.4" />
          <g transform="translate(54 34) rotate(-20)">
            <path
              d="M-3.4 2.6C-4.2-0.8-5.4-2.8-6.4-5.2L-9.0-9.5C-9.9-11.2-7.5-12.5-6.6-10.7L-4.3-6.2L-5.4-13.5C-5.8-15.4-3.1-16.0-2.6-14.0L-1.8-7.2L-1.3-14.9C-1.3-17.0 1.6-17.0 1.6-14.9L1.6-7.2L3.0-13.4C3.4-15.3 6.0-14.6 5.5-12.7L4.0-5.4C5.1-5.2 6.0-5.7 7.9-7.9C9.4-9.6 11.4-7.7 9.8-5.9C7.8-3.6 6.5-1.5 5.4-0.1C4.5 1.0 3.7 1.8 3.2 2.6Z"
              fill="#c77943"
              stroke="none"
            />
            {/* Delicate inner finger separation lines */}
            <path
              d="M-4.3-6.2L-3.8-4.5M-1.8-7.2L-1.7-5.0M1.6-7.2L1.5-5.0M4.0-5.4L3.7-3.6"
              strokeWidth="1.5"
            />
            <path d="M-12.5 -8L-16.5 -10.5M-5.5 -19L-6.5 -23" stroke="#b73720" strokeWidth="2.4" />
          </g>
        </g>
        {/* Near sleeve drawn over wave pivot so the elbow stays sealed during rotation */}
        <path d="M83 46L71 55" strokeWidth="15" />
        <path d="M83 46L71 55" stroke="#efb960" strokeWidth="10" />
        <path d="M68.2 51L73.6 59" strokeWidth="2.4" />
        {/* Head and postman cap */}
        <circle cx="94" cy="29" r="15" fill="#c77943" />
        <path d="M79 24Q77 31 86 35L90 24Z" fill={ink} />
        <path d="M79 25Q68 10 94 10Q109 9 109 24Z" fill="#edbc6e" />
        <path d="M83 24H117" strokeWidth="5" />
        <path
          d="M95 30V31M104 30V31M94 37Q98 33 100 36Q104 33 107 37Q104 39 100 37Q96 39 94 37Z"
          fill={ink}
          strokeWidth="2"
        />
      </svg>
    </div>
  )
}
