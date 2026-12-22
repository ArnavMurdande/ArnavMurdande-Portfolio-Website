import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, Move, ArrowUpRight } from 'lucide-react'
import Glints from './Glints'
import { artwork, themes, clamp, reduced, jump } from './themes'
import './gallery.css'
const ids = Object.keys(themes)
const wrap = (n) => ((n % ids.length) + ids.length) % ids.length
function Field({ select, current, enabled }) {
  const field = useRef(),
    drag = useRef(),
    moved = useRef(false)
  const [size, resize] = useState(() => [innerWidth, innerHeight])
  const [origin, shift] = useState([0, 0])
  const [w, h] = size
  const width = Math.min(415, Math.max(w < 700 ? 186 : 255, Math.min(w * 0.244, h * 0.41)))
  const dx = width * 1.19,
    dy = width * 0.92
  const cx = Math.ceil(w / dx / 2) + 1,
    cy = Math.ceil(h / dy / 2) + 1
  const state = useRef({ x: 0, y: 0, tx: 0, ty: 0 })
  useLayoutEffect(() => {
    const el = field.current,
      s = state.current
    const onResize = () => resize([innerWidth, innerHeight])
    let frame,
      prev = 0,
      bx = origin[0],
      by = origin[1]
    function render(now) {
      const t = clamp((now - prev) / 110)
      prev = now
      const k = reduced() ? 1 : drag.current ? 0.68 : 1 - Math.pow(0.28, t)
      s.x += (s.tx - s.x) * k
      s.y += (s.ty - s.y) * k
      const a = Math.round(s.x / dx),
        b = Math.round(s.y / dy)
      if (a !== bx || b !== by) {
        bx = a
        by = b
        // Recycle cards in the same frame as the transform to avoid a one-frame jump.
        flushSync(() => shift([a, b]))
      }
      el.style.backgroundPosition = s.x + 'px ' + s.y + 'px, center'
      const x = s.x - a * dx,
        y = s.y - b * dy
      const plane = el.firstChild
      plane.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
      // Project the prints onto a curved wall even when recycling rows and columns.
      const motion = !reduced()
      const yaw = motion ? Math.tanh((s.tx - s.x) / dx) * 11 : 0
      const pitch = motion ? Math.tanh((s.ty - s.y) / dy) * 9 : 0
      for (const card of plane.children) {
        const u = (x + parseFloat(card.style.left)) / (w * 0.54)
        const v = (y + parseFloat(card.style.top)) / (h * 0.62)
        const z = -Math.min(1.6, u * u + v * v * 0.6) * Math.min(w * 0.095, 165)
        card.style.transform = motion
          ? `translate3d(-50%, -50%, ${z}px) rotateY(${u * 38 + yaw}deg) rotateX(${-v * 23 - pitch}deg) rotateZ(var(--lean))`
          : ''
      }
      if (Math.max(Math.abs(s.x - s.tx), Math.abs(s.y - s.ty)) > 0.1) frame = requestAnimationFrame(render)
      else frame = 0
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(render)
    }
    function wheel(e) {
      if (e.ctrlKey) return
      e.preventDefault()
      const scale = e.deltaMode === 1 ? 18 : 1
      s.tx -= (e.deltaX || e.deltaY * 0.18) * scale
      s.ty -= e.deltaY * scale
      queue()
    }
    function key(e) {
      if (e.key.startsWith('Arrow') && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        s.tx += dx * ((e.key === 'ArrowLeft') - (e.key === 'ArrowRight'))
        s.ty += dy * ((e.key === 'ArrowUp') - (e.key === 'ArrowDown'))
        queue()
      }
    }
    function move(e) {
      const d = drag.current
      if (!d) return
      const x = e.clientX - d.x,
        y = e.clientY - d.y
      if (Math.hypot(x, y) > 5) moved.current = true
      if (moved.current) {
        s.tx = d.left + x
        s.ty = d.top + y
        queue()
      }
    }
    window.addEventListener('resize', onResize)
    if (!enabled) {
      queue()
      return () => {
        cancelAnimationFrame(frame)
        window.removeEventListener('resize', onResize)
      }
    }
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointermove', move)
    window.addEventListener('keydown', key)
    queue()
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointermove', move)
      window.removeEventListener('keydown', key)
      window.removeEventListener('resize', onResize)
    }
  }, [dx, dy, enabled, w, h])
  function start(e) {
    if (e.button !== 0) return
    const el = e.target.closest('button') || field.current
    el.setPointerCapture(e.pointerId)
    moved.current = false
    const s = state.current
    drag.current = { left: s.x, top: s.y, x: e.clientX, y: e.clientY }
    s.tx = s.x
    s.ty = s.y
  }
  function enter(e, id) {
    if (e.detail && moved.current) return
    const img = e.currentTarget.querySelector('img')
    if (id === 'sorcery') {
      select(id, img.getBoundingClientRect())
      return
    }
    if (!reduced()) {
      const ghost = img.cloneNode(),
        r = img.getBoundingClientRect()
      Object.assign(ghost.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100vw',
        height: '100dvh',
        objectFit: id === 'lily' ? 'contain' : 'cover',
        zIndex: 120,
        pointerEvents: 'none',
        transformOrigin: '0 0',
      })
      document.body.append(ghost)
      const effect = ghost.animate(
        [
          {
            transform:
              'translate(' +
              r.left +
              'px,' +
              r.top +
              'px) scale(' +
              r.width / innerWidth +
              ',' +
              r.height / innerHeight +
              ')',
          },
          { transform: 'none', opacity: 1, offset: 0.76 },
          { transform: 'none', opacity: 0 },
        ],
        { duration: 810, easing: 'cubic-bezier(.62,.02,.14,1)' },
      )
      effect.finished.finally(() => ghost.remove())
    }
    select(id)
  }
  const cards = []
  for (let row = -cy; row <= cy; row++)
    for (let col = -cx; col <= cx; col++) {
      const i = col - origin[0],
        j = row - origin[1]
      const index = wrap(ids.indexOf(current) + i + j * 3)
      const id = ids[index]
      const angle = [-4, 3, -2, 5, -3, 2, -5, 4][index]
      cards.push(
        <button
          key={i + '_' + j}
          aria-label={themes[id]}
          className="postcard"
          tabIndex={Math.abs(col) <= 1 && Math.abs(row) <= 1 ? 0 : -1}
          style={{
            left: col * dx + Math.sin(j * 2) * dx * 0.1,
            top: row * dy + Math.sin(i * 7) * width * 0.045,
            width,
            '--lean': angle + 'deg',
            '--delay': -index * 0.7 + 's',
          }}
          onClick={(e) => enter(e, id)}
        >
          <span>
            <img
              draggable="false"
              alt=""
              className={id === 'lily' ? 'lily-tile' : undefined}
              src={artwork(id)}
            />
            <em>
              {themes[id]} <ArrowUpRight size={19} />
            </em>
          </span>
        </button>,
      )
    }
  return (
    <div
      className="field"
      ref={field}
      inert={!enabled}
      onPointerDown={start}
      onLostPointerCapture={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <div>{cards}</div>
    </div>
  )
}

export default function Gallery({ current, direct, close, select, revision, atEnd }) {
  const [near, setNear] = useState(false)
  const area = useRef(),
    art = useRef()
  const [active, set] = useState(false)
  useLayoutEffect(() => {
    const el = area.current
    let previous
    const update = () => {
      const { top, height } = el.getBoundingClientRect()
      if (top > innerHeight * 0.25 && previous === 0) return
      previous = top > innerHeight * 0.25 ? 0 : 1
      const p = clamp(-top / Math.max(1, height - el.firstChild.offsetHeight))
      el.style.setProperty('--out', reduced() ? Number(p > 0.5) : p * p * (3 - 2 * p))
      setNear(top < innerHeight * 0.25)
      atEnd(p > 0.67)
      set(p >= 0.995)
    }
    const observer = new ResizeObserver(update)
    observer.observe(document.querySelector('main'))
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      observer.disconnect()
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [revision])
  const visible = active || direct
  useEffect(() => {
    if (!visible) return
    function back(e) {
      if (e.key === 'Escape') {
        if (direct) close()
        else jump('interests')
      }
    }
    addEventListener('keydown', back)
    if (direct) document.documentElement.style.overflow = 'hidden'
    return () => {
      removeEventListener('keydown', back)
      if (direct) document.documentElement.style.overflow = ''
    }
  }, [direct, active, close])
  return (
    <footer ref={area} className={'atlas' + (direct ? ' summoned' : '') + (visible ? ' browsing' : '')}>
      <div className="atlas-view">
        {(near || direct) && <Field enabled={visible} select={select} current={current} />}
        {!visible && (
          <div className={'exit-print' + (current === 'lily' ? ' exit-lily' : '')}>
            <img loading="lazy" ref={art} src={artwork(current, true)} alt="" />
            {current === 'impasto' && <Glints image={art} />}
            <div>
              <a href="mailto:arnavmurdande@gmail.com">
                Get in touch <ArrowUpRight />
              </a>
              <button
                onClick={() =>
                  area.current.scrollIntoView({
                    behavior: reduced() ? 'instant' : 'smooth',
                    block: 'end',
                  })
                }
              >
                Explore themes ↓
              </button>
            </div>
          </div>
        )}
        {visible && (
          <>
            <button className="grid-back" onClick={() => (direct ? close() : jump('interests'))}>
              <ArrowLeft size={17} /> Back
            </button>
            <div className="grid-help">
              <Move size={17} /> Drag or scroll to explore
            </div>
          </>
        )}
      </div>
    </footer>
  )
}
