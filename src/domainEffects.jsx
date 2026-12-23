import { useRef, useEffect, useLayoutEffect } from 'react'
import { clamp, reduced } from './themes'

// One background layer, independent of the number of chapters.
export function Slashes() {
  const ref = useRef()
  useEffect(() => {
    if (reduced()) return
    const layer = ref.current
    function strike() {
      if (document.hidden) return
      const stroke = document.createElement('i')
      stroke.style.top = Math.random() * 100 + '%'
      stroke.style.left = Math.random() * 100 + '%'
      stroke.style.width = 6 + Math.random() * 20 + 'vmax'
      stroke.style.animationDuration = 280 + Math.random() * 245 + 'ms'
      stroke.style.setProperty('--cut', (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 51) + 'deg')
      stroke.style.setProperty(
        '--ink',
        ['#ffeae3', '#020102', '#fa2612', '#b20d0d'][Math.floor(Math.random() * 4)],
      )
      stroke.onanimationend = () => stroke.remove()
      layer.append(stroke)
    }
    // Scatter short cuts in small bursts. Only the current half-second stays mounted.
    const burst = () => {
      strike()
      strike()
      strike()
    }
    burst()
    const id = setInterval(burst, 55)
    return () => clearInterval(id)
  }, [])
  return <div className="jj-streaks" aria-hidden="true" ref={ref} />
}

export function Fragments() {
  const ref = useRef()
  useLayoutEffect(() => {
    const el = ref.current,
      name = el.parentElement
    const ink = document.createElement('canvas'),
      pen = ink.getContext('2d'),
      ctx = el.getContext('2d')
    let pieces = [],
      frame,
      last = -1
    function measure() {
      const box = name.getBoundingClientRect()
      const w = (ink.width = Math.ceil(box.width * 2)),
        h = (ink.height = Math.ceil(box.height * 2))
      el.width = w
      el.height = h * 3
      pen.scale(2, 2)
      pen.textAlign = 'center'
      pen.textBaseline = 'middle'
      for (const line of name.querySelectorAll('h1,p')) {
        const style = getComputedStyle(line),
          bounds = line.getBoundingClientRect()
        pen.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
        pen.fillStyle = style.color
        pen.fillText(line.textContent, box.width / 2, bounds.top - box.top + bounds.height / 2)
      }
      const pixels = pen.getImageData(0, 0, w, h).data
      pieces = []
      // Slice the actual lettering into fine strips. Skip transparent tiles.
      for (let y = 0; y < h; y += 3)
        for (let x = 0; x < w; x += 5) {
          let inked = false
          for (let j = 0; j < 3 && !inked; j++)
            for (let k = 0; k < 5; k++)
              if (pixels[((y + j) * w + x + k) * 4 + 3] > 15) {
                inked = true
                break
              }
          if (inked)
            pieces.push({
              x,
              y,
              delay: (0.19 * x) / w + 0.12 * Math.random(),
              vx: (Math.random() - 0.5) * w * 0.7,
              vy: (Math.random() - 0.66) * h * 2,
            })
        }
      last = -1
      paint()
    }
    function paint() {
      frame = 0
      const p = clamp(scrollY / (innerHeight * 0.52))
      if (last === p) return
      last = p
      const still = p === 0 || reduced()
      name.style.setProperty('--text', still ? 1 - p : 0)
      ctx.clearRect(0, 0, el.width, el.height)
      if (still || p === 1) return
      for (const { x, y, delay, vx, vy } of pieces) {
        const t = clamp((p - delay) * 1.5)
        ctx.globalAlpha = 1 - t
        ctx.drawImage(ink, x, y, 5, 3, x + vx * t, ink.height + y + vy * t + 100 * t * t, 5, 3)
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(name)
    document.fonts.ready.then(() => {
      if (el.isConnected) measure()
    })
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
    }
  }, [])
  return <canvas aria-hidden="true" ref={ref} />
}

function dismantle(target) {
  const rect = target.getBoundingClientRect()
  if (!reduced()) {
    for (let i = 0; i < 14; i++) {
      const piece = target.cloneNode(true)
      piece.inert = true
      piece.setAttribute('aria-hidden', 'true')
      piece.removeAttribute('id')
      const a = i * 10 - 20,
        b = a + 10
      Object.assign(piece.style, {
        position: 'fixed',
        left: rect.left + 'px',
        top: rect.top + 'px',
        margin: 0,
        width: rect.width + 'px',
        height: rect.height + 'px',
        zIndex: 20,
        pointerEvents: 'none',
        animation: 'none',
        clipPath: `polygon(0 ${a + 20}%,100% ${a}%,100% ${b}%,0 ${b + 20}%)`,
      })
      target.after(piece)
      const anim = piece.animate(
        [
          { transform: 'none', opacity: 1 },
          {
            transform: `translate(${(i % 2 ? 1 : -1) * (45 + Math.random() * 125)}px,${15 + Math.random() * 55}px) rotate(${i - 7}deg)`,
            opacity: 0,
          },
        ],
        { duration: 480 + i * 13, easing: 'ease-out', fill: 'both' },
      )
      anim.onfinish = () => piece.remove()
    }
    const line = document.createElement('i')
    line.className = 'jj-blade'
    line.style.top = rect.top + rect.height / 2 + 'px'
    target.after(line)
    line.onanimationend = () => line.remove()
  }
  target.dataset.cleaved = 'true'
  target.inert = true
}
export function useDismantle(ref, enabled) {
  useEffect(() => {
    if (!enabled) return
    const root = ref.current
    let timer, origin
    function cancel() {
      clearTimeout(timer)
      origin = null
    }
    function down(e) {
      if (e.button !== 0 || !e.isPrimary || e.target.closest('dialog')) return
      const target = e.target.closest(
        'h2,h3,.jj-label,.jj-sign,.jj-art,.jj-guide,article p,article strong,article a,article button,article summary,.w-meta,.w-grades,article,.jj-change button',
      )
      if (!target || target.dataset.cleaved) return
      cancel()
      origin = e
      timer = setTimeout(() => {
        if (target.isConnected) dismantle(target)
        cancel()
      }, 570)
    }
    const move = (e) => {
      if (origin && Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) > 9) cancel()
    }
    const menu = (e) => {
      if (origin) e.preventDefault()
    }
    root.addEventListener('pointerdown', down)
    root.addEventListener('contextmenu', menu)
    window.addEventListener('pointermove', move)
    const stops = ['pointerup', 'pointercancel', 'scroll', 'blur']
    stops.forEach((type) => window.addEventListener(type, cancel))
    return () => {
      cancel()
      root.removeEventListener('pointerdown', down)
      root.removeEventListener('contextmenu', menu)
      window.removeEventListener('pointermove', move)
      stops.forEach((type) => window.removeEventListener(type, cancel))
    }
  }, [enabled])
}

// A small procedural flame texture expands inward while the core blooms out.
export function Fire({ onWhite }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext('2d')
    const w = (canvas.width = innerWidth > innerHeight ? 384 : 202),
      h = (canvas.height = innerWidth > innerHeight ? 210 : 380)
    const image = ctx.createImageData(w, h),
      data = image.data
    const field = new Float32Array(w * h),
      noise = new Float32Array(w * h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x,
          u = (2 * x) / w - 1,
          v = (2 * y) / h - 1
        field[i] = Math.max(Math.abs(u), Math.abs(v)) * 0.67 + Math.hypot(u, v) * 0.33
        noise[i] =
          Math.sin(x * 0.12 + Math.sin(y * 0.13)) * 0.04 +
          Math.sin(y * 0.14 + x * 0.17) * 0.025 +
          Math.random() * 0.022
      }
    let frame,
      last = 0
    const start = performance.now(),
      quiet = reduced()
    function draw(now) {
      const t = clamp((now - start) / (quiet ? 300 : 2050))
      if (t === 1) {
        onWhite()
        return
      }
      frame = requestAnimationFrame(draw)
      if (now - last < 32) return
      last = now
      const shift = Math.floor(t * 150) * w
      for (let i = 0; i < field.length; i++) {
        const burn = field[i] + noise[(i + shift) % field.length] + noise[i] - 1.3 + t * 1.48
        const light = quiet ? t : clamp((t - 0.43) * 3.7 - field[i] * 1.45)
        const j = i * 4
        data[j] = 255 * Math.max(light, clamp(burn * 9))
        data[j + 1] = 255 * Math.max(light, clamp((burn - 0.07) * 5))
        data[j + 2] = 255 * Math.max(light, clamp((burn - 0.19) * 3.4))
        data[j + 3] = 255 * Math.max(light, quiet ? 0 : clamp(burn * 11))
      }
      ctx.putImageData(image, 0, 0)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])
  return <canvas className="jj-fire" aria-hidden="true" ref={ref} />
}
