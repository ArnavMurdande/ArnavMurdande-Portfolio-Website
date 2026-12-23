import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { ArrowDown, Grid2X2 } from 'lucide-react'
import { PROFILE } from './data/portfolioData'
import { moveTo, jump, clamp, reduced, artwork } from './themes'
import Glints from './Glints'
import Hardware from './Hardware'
import { lazy, Suspense } from 'react'
const Bloom = lazy(() => import('./Bloom'))
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  minute: '2-digit',
})
function Time() {
  const [time, set] = useState(() => clock.format(new Date()))
  useEffect(() => {
    const timer = setInterval(() => set(clock.format(new Date())), 10000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="local-time">
      <i /> Mumbai, IN <time>{time}</time>
    </div>
  )
}
export function Cover({ theme, device = false }) {
  const art = useRef()
  useLayoutEffect(() => {
    if (theme !== 'lily') return
    const cover = document.getElementById('hero')
    const stage = cover.closest('.entrance') || cover
    const main = stage.closest('main')
    const touch = matchMedia('(pointer: coarse)')
    let width, initialHeight, portrait
    // Browser controls opening mid-swipe must not resize every previous section.
    function sizeStudio() {
      const vertical = innerHeight >= innerWidth
      if (
        innerWidth === width &&
        portrait === vertical &&
        (initialHeight === innerHeight ||
          (touch.matches && Math.abs(innerHeight - initialHeight) < initialHeight * 0.27))
      )
        return
      width = innerWidth
      initialHeight = innerHeight
      portrait = vertical
      const probe = document.createElement('div')
      probe.style.cssText = 'position:fixed;visibility:hidden;width:100svh;height:100lvh'
      main.append(probe)
      const { width: small, height: large } = probe.getBoundingClientRect()
      probe.remove()
      main.style.setProperty('--studio-unit', small / 100 + 'px')
      main.style.setProperty('--studio-screen', large + 'px')
      main.toggleAttribute('data-compact', small <= 700)
      main.toggleAttribute('data-short', small <= 684)
    }
    sizeStudio()
    let start, last, offset, frame, height
    const mobile = matchMedia('(max-aspect-ratio:1/1)')
    const update = () => {
      const progress = clamp((scrollY - start) / (height * (mobile.matches ? 0.35 : 0.38)))
      const fade = reduced() ? +(progress > 0.5) : progress * progress * (3 - 2 * progress)
      // Move only the background after the screen fills the viewport.
      const distance = reduced() ? 0 : Math.max(0, scrollY - start) / height
      if (distance !== offset) {
        offset = distance
        const arc = (1 - Math.cos(distance * 1.6)) / 2
        stage.style.setProperty('--arc', arc.toFixed(4))
        stage.style.setProperty('--drift', Math.sin(distance * 2.4).toFixed(4))
      }
      if (last === fade) return
      last = fade
      stage.style.setProperty('--fade', fade)
      stage.classList.toggle('past-hero', fade === 1)
    }
    const measure = () => {
      sizeStudio()
      height = device ? stage.firstElementChild.offsetHeight : stage.offsetHeight
      const zoomDistance = device ? stage.offsetHeight - stage.firstElementChild.offsetHeight : 0
      start = zoomDistance + parseFloat(getComputedStyle(stage).marginBottom)
      update()
    }
    measure()
    function schedule() {
      if (!frame && (last || scrollY >= start))
        frame = requestAnimationFrame(() => {
          frame = 0
          update()
        })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      removeEventListener('scroll', schedule)
      removeEventListener('resize', measure)
    }
  }, [theme, device])
  return (
    <div id="hero" className={'cover cover-' + theme}>
      <img src={artwork(theme)} ref={art} alt="" draggable="false" fetchPriority="high" />
      {theme === 'impasto' && <Glints image={art} />}
      {theme === 'lily' && (
        <Suspense fallback={null}>
          <Bloom />
        </Suspense>
      )}
      {device && <span className="mark inner-logo">AM</span>}
      <div className="typeset">
        <h1 aria-label={PROFILE.fullName}>
          {['Arnav', 'Murdande'].map((word, row) => (
            <span key={word} aria-hidden="true">
              {theme === 'voyage'
                ? Array.from(word, (letter, i) => (
                    <i key={i} style={{ '--n': i + row * 5 }}>
                      {letter}
                    </i>
                  ))
                : word}
              {row === 1 && <b>.</b>}
            </span>
          ))}
        </h1>
        <p>{PROFILE.role}</p>
      </div>
      <button className="down-hint" onClick={() => jump('skills')}>
        <ArrowDown size={20} /> Explore
      </button>
    </div>
  )
}
export function Entrance({ showDock, openGrid }) {
  const wrap = useRef(),
    device = useRef(),
    controller = useRef(),
    drag = useRef(null)
  useLayoutEffect(() => {
    const el = wrap.current
    const stage = el.firstElementChild
    const machine = device.current
    const screen = machine.querySelector('.cover')
    const portrait = matchMedia('(max-aspect-ratio: 1/1)')
    const quiet = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0,
      last = -1,
      time = 0,
      travel,
      startX,
      startY,
      lift,
      docked
    const update = (now = performance.now(), restore) => {
      frame = 0
      const target = clamp(scrollY / travel)
      if (target === last) return
      const delta = Math.min(32, Math.max(10, now - time))
      time = now
      const instant =
        last < 0 ||
        quiet.matches ||
        scrollY > travel + innerHeight * (portrait.matches ? 0.93 : 0.5) ||
        scrollY <= 0 ||
        Math.abs(target - last) < 0.001
      const smoothing = portrait.matches ? 82 : 48
      const p = restore ?? (instant ? target : last + (target - last) * (1 - Math.exp(-delta / smoothing)))
      if (p !== target) frame = requestAnimationFrame(update)
      const prev = last
      last = p
      const zoom = quiet.matches ? +(p > 0.45) : p * p * (3 - 2 * p)
      if (portrait.matches) {
        // One compositor transform for the shell, type and flower. Never resize
        // the container that defines the typography while a finger is scrolling.
        const gap = 1 - zoom
        machine.style.transform =
          'translate3d(0,' +
          lift * clamp(1 - p * 3) +
          'px,0) scale(' +
          (zoom + startX * gap) +
          ',' +
          (zoom + startY * gap) +
          ')'
        // Keep the glass inside the curved bezel until it reaches the edges.
        const curve = clamp(gap * 5)
        screen.style.borderRadius = 13 * curve + '% / ' + 6 * curve + '%'
      } else el.style.setProperty('--zoom', zoom)
      if (p <= 0.25 || prev <= 0.25) el.style.setProperty('--hint', clamp(1 - p * 4))
      if (p >= 0.78 || prev >= 0.78 || prev < 0) el.style.setProperty('--enter', clamp((p - 0.78) * 5))
      el.classList.toggle('immersed', p > 0.9)
      if (docked !== p > 0.82) {
        docked = p > 0.82
        showDock(docked)
      }
      if (p > 0) release()
    }
    const schedule = () => {
      if (!frame && (last < 1 || scrollY < travel)) frame = requestAnimationFrame(update)
    }
    function measure() {
      const h = stage.offsetHeight,
        w = stage.offsetWidth
      const previousTravel = travel
      travel = Math.max(1, el.offsetHeight - h)
      if (portrait.matches) {
        const small = travel / (quiet.matches ? 1 : 2.25)
        const width = Math.min(0.7 * w, 0.305 * small)
        startX = width / w
        startY = (width * 2.16) / h
        lift = small * 0.47 - h * 0.5
      } else {
        machine.style.transform = ''
        screen.style.borderRadius = ''
      }
      cancelAnimationFrame(frame)
      // A toolbar resize should reapply the current transform without skipping the zoom.
      if (portrait.matches && last >= 0 && Math.abs(previousTravel - travel) <= 1) {
        const current = last
        last = -1
        update(performance.now(), current)
      } else {
        last = -1
        update()
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    observer.observe(stage)
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
    }
  }, [showDock])
  function release() {
    if (!drag.current) return
    drag.current = null
    controller.current?.(0, 0, scrollY > 0)
  }
  function tilt(e) {
    if (!drag.current || scrollY > 1) return
    const x = (clamp(0.5 + (e.clientX - drag.current.x) / 520) - 0.5) * 18
    const y = (clamp(0.5 + (e.clientY - drag.current.y) / 480) - 0.5) * -4
    controller.current?.(x * 0.017453, y * 0.017453)
  }
  return (
    <section ref={wrap} className="entrance">
      <div className="studio-stage">
        <span className="mark outer-logo">AM</span>
        <button className="themes-link" onClick={openGrid}>
          <Grid2X2 size={20} /> Themes
        </button>
        <div
          className="machine"
          ref={device}
          onPointerDown={(e) => {
            if (scrollY > 1 || reduced() || e.pointerType === 'touch') return
            drag.current = { x: e.clientX, y: e.clientY }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={tilt}
          onPointerUp={release}
          onLostPointerCapture={release}
          onPointerCancel={release}
        >
          <Hardware device={device} controller={controller} />
          <div className="rim">
            <i />
          </div>
          <Cover theme="lily" device />
          <div className="base">
            <i />
          </div>
        </div>
        <Time />
        <button
          className="scroll-enter"
          onClick={() => moveTo(wrap.current.offsetHeight - wrap.current.firstChild.offsetHeight)}
        >
          <span>
            <ArrowDown size={20} />
          </span>
          Scroll to enter
        </button>
      </div>
    </section>
  )
}
