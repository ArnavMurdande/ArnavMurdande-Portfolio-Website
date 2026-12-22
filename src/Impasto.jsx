import Glints from './Glints'
import { useRef, useState, useLayoutEffect } from 'react'
import { Brush, Eraser, Expand, X, Pencil, PaintbrushVertical, Undo2, Redo2, Trash2 } from 'lucide-react'

export const pigments = [
  '#e52c15',
  '#063ec5',
  '#ffbf00',
  '#00a39b',
  '#8e329b',
  '#70a014',
  '#fffbee',
  '#152333',
]
const tools = [
  ['Brush', Brush, 22],
  ['Pencil', Pencil, 3],
  ['Flat brush', PaintbrushVertical, 44],
  ['Eraser', Eraser, 36],
]
const edge = 1280
const memory = new Map()
function read(src) {
  if (memory.has(src)) return memory.get(src)
  try {
    return JSON.parse(localStorage.getItem('easel:' + src)) || []
  } catch {
    return []
  }
}
function segment(c, stroke, i) {
  const { points: p, color, width, tool } = stroke
  const [x, y] = p[i],
    [a, b] = p[i - 1] || [x - 0.1, y - 0.1]
  c.globalCompositeOperation = tool === 3 ? 'destination-out' : 'source-over'
  c.strokeStyle = color
  c.lineCap = 'round'
  function line(offset, thickness, alpha) {
    c.lineWidth = thickness
    c.globalAlpha = alpha
    c.beginPath()
    c.moveTo(a + offset, b + offset * 0.32)
    c.lineTo(x + offset, y + offset * 0.32)
    c.stroke()
  }
  if (tool === 2 || tool === 0) {
    const bristles = Math.max(3, Math.round(width * 0.65))
    if (tool === 0) line(0, width * 0.78, 1)
    for (let j = 0; j < bristles; j++)
      line(
        width * ((j + 0.5) / bristles - 0.5),
        (width / bristles) * (tool === 0 ? 0.85 : 1.3),
        0.6 + 0.4 * Math.sin(17 * j) ** 2,
      )
  } else line(0, width, 1)
}
function Layer({ lines, add, config, drawing }) {
  const ref = useRef(),
    current = useRef(),
    rendered = useRef(null)
  useLayoutEffect(() => {
    // The last pointer stroke is already on the canvas. Replay only for undo, redo or mount.
    if (rendered.current && rendered.current === lines.at(-1)) {
      rendered.current = null
      return
    }
    const c = ref.current.getContext('2d')
    c.clearRect(0, 0, edge, edge)
    for (const stroke of lines) stroke.points.forEach((_, i) => segment(c, stroke, i))
  }, [lines])
  function move(e) {
    const line = current.current
    if (!line || line.id !== e.pointerId) return
    const r = ref.current.getBoundingClientRect(),
      c = ref.current.getContext('2d')
    const events = e.nativeEvent.getCoalescedEvents?.()
    for (const point of events?.length ? events : [e]) {
      const x = Math.round((edge * (point.clientX - r.left)) / r.width),
        y = Math.round((edge * (point.clientY - r.top)) / r.height)
      const last = line.points.at(-1)
      if (last && last[0] === x && last[1] === y) continue
      line.points.push([x, y])
      segment(c, line, line.points.length - 1)
    }
  }
  function end(e) {
    if (current.current?.id !== e.pointerId) return
    const line = current.current
    current.current = null
    rendered.current = line
    add(line)
  }
  return (
    <canvas
      ref={ref}
      width={edge}
      height={edge}
      className="w-scribble"
      aria-label="Drawing layer"
      style={{ pointerEvents: drawing ? 'auto' : 'none' }}
      onPointerDown={(e) => {
        if (e.button || current.current) return
        e.currentTarget.setPointerCapture(e.pointerId)
        current.current = { ...config, id: e.pointerId, points: [] }
        move(e)
      }}
      onPointerMove={move}
      onLostPointerCapture={end}
    />
  )
}
function Desk({ src, title, image, large, drawing, config, change }) {
  const [lines, set] = useState(() => read(src)),
    [redo, stash] = useState([])
  const [temporary, warn] = useState(false)
  const patch = (values) => change({ ...config, ...values })
  function save(next, history = []) {
    set(next)
    stash(history)
    memory.set(src, next)
    try {
      localStorage.setItem('easel:' + src, JSON.stringify(next))
      warn(false)
    } catch {
      warn(true)
    }
  }
  return (
    <>
      <div className={large ? 'w-canvas' : 'w-art'}>
        <img ref={image} src={src} alt={title} loading="lazy" />
        {!drawing && <Glints image={image} />}
        {(drawing || lines.length > 0) && (
          <Layer config={config} lines={lines} drawing={drawing} add={(stroke) => save([...lines, stroke])} />
        )}
      </div>
      {drawing && (
        <section className="w-pens" aria-label="Painting tools">
          <div>
            {pigments.map((color, i) => (
              <button
                key={color}
                aria-label={['Scarlet', 'Cobalt', 'Yellow', 'Turquoise', 'Violet', 'Leaf', 'Ivory', 'Ink'][i]}
                style={{ '--pigment': color }}
                aria-pressed={color === config.color}
                onClick={() => patch({ color, ...(config.tool === 3 ? { tool: 0 } : {}) })}
              />
            ))}
            <input
              aria-label="Custom pigment"
              type="color"
              value={config.color}
              onChange={(e) => patch({ color: e.target.value, tool: config.tool === 3 ? 0 : config.tool })}
            />
          </div>
          <div>
            {tools.map(([name, Icon, width], i) => (
              <button
                key={name}
                title={name}
                aria-label={name}
                aria-pressed={config.tool === i}
                onClick={() => patch({ tool: i, width })}
              >
                <Icon />
              </button>
            ))}
            <button
              aria-label="Undo"
              disabled={!lines.length}
              onClick={() => save(lines.slice(0, -1), [lines.at(-1), ...redo])}
            >
              <Undo2 />
            </button>
            <button
              aria-label="Redo"
              disabled={!redo.length}
              onClick={() => save([...lines, redo[0]], redo.slice(1))}
            >
              <Redo2 />
            </button>
            <button aria-label="Clear strokes" disabled={!lines.length} onClick={() => save([], lines)}>
              <Trash2 />
            </button>
          </div>
          <label>
            Size{' '}
            <input
              type="range"
              min="1"
              max="85"
              value={config.width}
              onChange={(e) => patch({ width: +e.target.value })}
            />
            {config.width}
          </label>
          {temporary && <small>Storage full. Saved for this session.</small>}
        </section>
      )}
    </>
  )
}
export function Painting({ src, title, turn }) {
  const [drawing, draw] = useState(false),
    [large, zoom] = useState(false)
  const image = useRef(),
    dialog = useRef()
  const [config, change] = useState({ tool: 0, color: pigments[0], width: 22 })
  const desk = (
    <Desk
      config={config}
      change={change}
      key={src}
      title={title}
      image={image}
      src={src}
      large={large}
      drawing={drawing}
    />
  )
  const paint = (
    <button aria-pressed={drawing} onClick={() => draw(!drawing)}>
      <Brush size={16} />
      {drawing ? 'Finish' : 'Paint'}
    </button>
  )
  return (
    <>
      {large ? (
        <div className="w-art">
          <img src={src} alt={title} />
        </div>
      ) : (
        desk
      )}
      <div className="w-tools">
        {paint}
        <button
          onClick={() => {
            zoom(true)
            dialog.current.showModal()
          }}
        >
          <Expand size={15} />
          Enlarge
        </button>
      </div>
      <dialog
        className="w-salon"
        aria-label="Painting detail"
        ref={dialog}
        onClose={() => zoom(false)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        {large && (
          <>
            {desk}
            <div>
              <span>{title}</span>
              {turn}
              {paint}
              <button onClick={() => dialog.current.close()} aria-label="Close painting">
                <X />
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
